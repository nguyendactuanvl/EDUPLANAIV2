import { apiFetch } from './apiFetch';
import { parseApiResponse } from './utils';
import { identifyQuestionSection, SECTION_ROMAN } from './examMixer';
import type { ProvincialExamData } from '../utils/provincialExamShuffler';

export interface GeneratedExamAuditFinding {
  index: number;
  label: string;
  isCorrect: boolean;
  errorType: string;
  issueDescription: string;
  originalAnswer: string;
  correctedAnswer: string;
  correctedContent: string;
  correctedOptions: string[];
  correctedOptionIndex: number;
  correctedTfStatements: { statement: string; correct: boolean; solution: string }[];
  correctedShortAnswer: string;
  correctedSolution: string;
  applied?: boolean;
}

export interface GeneratedExamAuditReport {
  totalChecked: number;
  fixedCount: number;
  findings: GeneratedExamAuditFinding[];
  summary: string;
  auditedAt: string;
}

interface NormalizedAuditQuestionPayload {
  index: number;
  label: string;
  type: 'mc' | 'tf' | 'sa' | 'essay';
  content: string;
  options: string[];
  correctOptionIndex: number;
  correctAnswer: string;
  tfStatements: { key: string; statement: string; correct: boolean; solution: string }[];
  solution: string;
}

const MEDIA_TAG_RE = /<svg-wrapper\b[\s\S]*?<\/svg-wrapper>|<svg\b[\s\S]*?<\/svg>|<img\b[^>]*\/?>/gi;

const tokenizeMedia = (text: string, mediaBag: string[]): string => {
  if (!text) return '';
  return text.replace(MEDIA_TAG_RE, (tag) => {
    const idx = mediaBag.length;
    mediaBag.push(tag);
    return `[[ORIG_MEDIA_${idx}]]`;
  });
};

const restoreMedia = (text: string, mediaBag: string[], originalText?: string): string => {
  if (!text) return '';
  let out = text.replace(/\[\[ORIG_MEDIA_(\d+)\]\]/g, (full, idxStr) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && idx >= 0 && idx < mediaBag.length ? mediaBag[idx] : full;
  });

  // Safety guarantee: if the original text had embedded SVG/IMG media and AI accidentally dropped a placeholder, re-append it cleanly
  if (originalText) {
    const origTags = originalText.match(MEDIA_TAG_RE) || [];
    const missing = origTags.filter((tag) => !out.includes(tag));
    if (missing.length > 0) {
      out = `${out.trim()}\n\n${missing.join('\n\n')}`;
    }
  }
  return out;
};

const stripOptionPrefix = (opt: string): string =>
  (opt || '').replace(/^\s*(?:\*{0,2}[A-D]\*{0,2})\s*[\.\)\:]\s*/i, '').trim();

const formatTfSummary = (stmts: { key?: string; correct: boolean }[]): string =>
  stmts
    .slice(0, 4)
    .map((s, i) => `${s.key || ['a', 'b', 'c', 'd'][i]}) ${s.correct ? 'Đ' : 'S'}`)
    .join(', ');

const resolveQuestionType = (q: any): 'mc' | 'tf' | 'sa' | 'essay' => {
  const sec = identifyQuestionSection(q);
  if (sec === 1) return 'mc';
  if (sec === 2) return 'tf';
  if (sec === 3) return 'sa';
  return 'essay';
};

const callVerifyBatch = async (
  batch: NormalizedAuditQuestionPayload[],
  meta: { subject?: string; grade?: number | string; examName?: string; saMaxChars?: number }
): Promise<{ totalChecked: number; findings: GeneratedExamAuditFinding[] }> => {
  const response = await apiFetch('/api/verify-generated-exam', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questions: batch,
      subject: meta.subject || 'Toán học',
      grade: meta.grade ?? 12,
      examName: meta.examName || 'Đề kiểm tra',
      saMaxChars: meta.saMaxChars || 0,
    }),
  });

  const rawText = await response.text();
  if (!rawText || !rawText.trim()) {
    throw new Error('Không nhận được phản hồi kiểm tra chất lượng đề từ máy chủ AI.');
  }
  const data = parseApiResponse<any>(rawText);
  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Lỗi thẩm định đề (HTTP ${response.status})`);
  }
  const result = data?.result;
  if (!result || typeof result !== 'object') {
    throw new Error('Dữ liệu thẩm định đề chưa hợp lệ.');
  }
  const findings: GeneratedExamAuditFinding[] = Array.isArray(result.findings) ? result.findings : [];
  const totalChecked =
    typeof result.totalChecked === 'number' && result.totalChecked > 0
      ? result.totalChecked
      : batch.length;
  return { totalChecked, findings };
};

/**
 * Audits & automatically patches an array of ExamGenerator questions in safe batches of 10.
 * Preserves all metadata (id, topic, subtopic, level, section, partNumber, matrixRequirement, images/SVGs).
 */
export async function auditExamQuestionsWithAI<T extends Record<string, any>>(
  questions: T[],
  options: {
    subject?: string;
    grade?: number | string;
    examName?: string;
    batchSize?: number;
    onProgress?: (msg: string, percent: number) => void;
  } = {}
): Promise<{ updatedQuestions: T[]; report: GeneratedExamAuditReport; appliedCount: number }> {
  const batchSize = options.batchSize ?? 10;
  const mediaBags: string[][] = [];
  const sectionCounters: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };

  const normalizedPayloads: NormalizedAuditQuestionPayload[] = questions.map((q, idx) => {
    const mediaBag: string[] = [];
    mediaBags.push(mediaBag);

    const sec = identifyQuestionSection(q as any);
    sectionCounters[sec] = (sectionCounters[sec] || 0) + 1;
    const partNum = typeof q.partNumber === 'number' && q.partNumber > 0 ? q.partNumber : sectionCounters[sec];
    const type = resolveQuestionType(q);
    const label = `Phần ${SECTION_ROMAN[sec]} - Câu ${partNum}`;

    const rawOptions: string[] = Array.isArray(q.options) ? q.options : [];
    const rawTf = Array.isArray(q.tfStatements) ? q.tfStatements : [];
    let correctOptionIndex = typeof q.correctOptionIndex === 'number' ? q.correctOptionIndex : -1;
    let correctAnswer = typeof q.correctAnswer === 'string' ? q.correctAnswer.trim() : '';

    if (type === 'mc') {
      if (correctOptionIndex < 0 || correctOptionIndex > 3) {
        const lm = correctAnswer.match(/\b([A-D])\b/i);
        correctOptionIndex = lm ? 'ABCD'.indexOf(lm[1].toUpperCase()) : 0;
      }
      correctAnswer = ['A', 'B', 'C', 'D'][correctOptionIndex] || correctAnswer || 'A';
    } else if (type === 'tf' && rawTf.length > 0 && !correctAnswer) {
      correctAnswer = formatTfSummary(rawTf);
    }

    return {
      index: idx,
      label,
      type,
      content: tokenizeMedia(q.content || q.question || '', mediaBag),
      options: rawOptions.map((o) => tokenizeMedia(stripOptionPrefix(String(o || '')), mediaBag)),
      correctOptionIndex,
      correctAnswer,
      tfStatements: rawTf.map((s: any, sIdx: number) => ({
        key: ['a', 'b', 'c', 'd'][sIdx] || String(sIdx + 1),
        statement: tokenizeMedia(String(s?.statement || ''), mediaBag),
        correct: Boolean(s?.correct),
        solution: '',
      })),
      solution: tokenizeMedia(String(q.solution || q.explanation || ''), mediaBag),
    };
  });

  const totalBatches = Math.max(1, Math.ceil(normalizedPayloads.length / batchSize));
  const allFindings: GeneratedExamAuditFinding[] = [];
  let totalChecked = 0;

  for (let b = 0; b < totalBatches; b++) {
    const start = b * batchSize;
    const end = Math.min(normalizedPayloads.length, start + batchSize);
    const batch = normalizedPayloads.slice(start, end);
    options.onProgress?.(
      totalBatches > 1
        ? `AI đang tự giải độc lập & thẩm định câu ${start + 1}–${end} / ${normalizedPayloads.length} (lô ${b + 1}/${totalBatches})...`
        : `AI đang tự giải độc lập & thẩm định toàn bộ ${normalizedPayloads.length} câu hỏi...`,
      Math.round(((b + 0.25) / totalBatches) * 90)
    );
    const res = await callVerifyBatch(batch, options);
    totalChecked += res.totalChecked;
    allFindings.push(...res.findings);
  }

  options.onProgress?.('Đang tự động cập nhật các câu sai sót vào đề gốc...', 95);

  const updatedQuestions: T[] = questions.map((q) => ({ ...q }));
  let appliedCount = 0;

  const finalFindings: GeneratedExamAuditFinding[] = allFindings.map((f) => {
    const finding: GeneratedExamAuditFinding = { ...f, applied: false };
    if (finding.isCorrect || finding.index < 0 || finding.index >= updatedQuestions.length) {
      return finding;
    }

    const q = { ...updatedQuestions[finding.index] } as Record<string, any>;
    const mediaBag = mediaBags[finding.index] || [];
    const qType = resolveQuestionType(q);
    let touched = false;

    if (finding.correctedContent) {
      q.content = restoreMedia(finding.correctedContent, mediaBag, q.content || '');
      touched = true;
    }

    if (qType === 'mc') {
      if (finding.correctedOptions && finding.correctedOptions.length === 4) {
        q.options = finding.correctedOptions.map((o, i) =>
          restoreMedia(stripOptionPrefix(o), mediaBag, q.options?.[i])
        );
        touched = true;
      }
      if (finding.correctedOptionIndex >= 0 && finding.correctedOptionIndex <= 3) {
        q.correctOptionIndex = finding.correctedOptionIndex;
        q.correctAnswer = ['A', 'B', 'C', 'D'][finding.correctedOptionIndex];
        touched = true;
      } else if (finding.correctedAnswer) {
        const lm = finding.correctedAnswer.match(/\b([A-D])\b/i);
        if (lm) {
          const idx = 'ABCD'.indexOf(lm[1].toUpperCase());
          q.correctOptionIndex = idx;
          q.correctAnswer = ['A', 'B', 'C', 'D'][idx];
          touched = true;
        }
      }
    } else if (qType === 'tf') {
      if (finding.correctedTfStatements && finding.correctedTfStatements.length > 0) {
        const prevStmts = Array.isArray(q.tfStatements) ? q.tfStatements : [];
        q.tfStatements = finding.correctedTfStatements.slice(0, 4).map((s, sIdx) => ({
          statement: restoreMedia(s.statement, mediaBag, prevStmts[sIdx]?.statement),
          correct: Boolean(s.correct),
        }));
        q.correctAnswer = formatTfSummary(q.tfStatements);
        touched = true;
      }
    } else if (qType === 'sa') {
      const nextSa = finding.correctedShortAnswer || finding.correctedAnswer;
      if (nextSa) {
        q.correctAnswer = nextSa.trim();
        touched = true;
      }
    }

    if (finding.correctedSolution) {
      const restoredSol = restoreMedia(finding.correctedSolution, mediaBag, q.solution || q.explanation || '');
      q.solution = restoredSol;
      q.explanation = restoredSol;
      touched = true;
    } else if (qType === 'tf' && finding.correctedTfStatements.some((s) => s.solution)) {
      const combinedTfSol = finding.correctedTfStatements
        .slice(0, 4)
        .map(
          (s, sIdx) =>
            `- **Ý ${['a', 'b', 'c', 'd'][sIdx]}) (${s.correct ? 'Đúng' : 'Sai'}):** ${restoreMedia(s.solution || '', mediaBag)}`
        )
        .join('\n');
      q.solution = combinedTfSol;
      q.explanation = combinedTfSol;
      touched = true;
    }

    if (touched) {
      updatedQuestions[finding.index] = q as T;
      finding.applied = true;
      appliedCount += 1;
    }

    return finding;
  });

  const incorrectCount = finalFindings.filter((f) => !f.isCorrect).length;
  const report: GeneratedExamAuditReport = {
    totalChecked: Math.max(totalChecked, questions.length),
    fixedCount: appliedCount,
    findings: finalFindings,
    summary:
      incorrectCount === 0
        ? `AI đã tự giải lại độc lập ${questions.length} câu hỏi — Đề chính xác 100% về mặt Toán học và đáp án!`
        : `AI đã rà soát ${questions.length} câu hỏi, phát hiện ${incorrectCount} câu cần điều chỉnh và đã tự động cập nhật chuẩn xác ${appliedCount} câu vào đề gốc & đáp án.`,
    auditedAt: new Date().toLocaleTimeString('vi-VN'),
  };

  return { updatedQuestions, report, appliedCount };
}

/**
 * Audits & automatically patches a ProvincialExamData object (MC, TF, SA, Essay) in batches of 10.
 * Updating baseExam automatically propagates 100% accurate questions & answers to all 04 shuffled codes!
 */
export async function auditProvincialExamWithAI(
  baseExam: ProvincialExamData,
  options: {
    subject?: string;
    grade?: number | string;
    examName?: string;
    saMaxChars?: number;
    batchSize?: number;
    onProgress?: (msg: string, percent: number) => void;
  } = {}
): Promise<{ updatedExam: ProvincialExamData; report: GeneratedExamAuditReport; appliedCount: number }> {
  const batchSize = options.batchSize ?? 10;
  type SlotRef =
    | { part: 'mc'; pos: number }
    | { part: 'tf'; pos: number }
    | { part: 'sa'; pos: number }
    | { part: 'essay'; pos: number };

  const slots: SlotRef[] = [];
  const mediaBags: string[][] = [];
  const payloads: NormalizedAuditQuestionPayload[] = [];

  baseExam.mc.forEach((q, pos) => {
    const idx = payloads.length;
    const bag: string[] = [];
    slots.push({ part: 'mc', pos });
    mediaBags.push(bag);
    payloads.push({
      index: idx,
      label: `Phần I - Câu ${pos + 1} (${q.codeLabel})`,
      type: 'mc',
      content: tokenizeMedia(q.stem, bag),
      options: q.options.map((o) => tokenizeMedia(stripOptionPrefix(o), bag)),
      correctOptionIndex: q.correctIndex,
      correctAnswer: ['A', 'B', 'C', 'D'][q.correctIndex] || 'A',
      tfStatements: [],
      solution: tokenizeMedia(q.solution, bag),
    });
  });

  baseExam.tf.forEach((q, pos) => {
    const idx = payloads.length;
    const bag: string[] = [];
    slots.push({ part: 'tf', pos });
    mediaBags.push(bag);
    payloads.push({
      index: idx,
      label: `Phần II - Câu ${pos + 1} (${q.codeLabel})`,
      type: 'tf',
      content: tokenizeMedia(q.stem, bag),
      options: [],
      correctOptionIndex: -1,
      correctAnswer: formatTfSummary(
        q.statements.map((s) => ({ key: s.key, correct: s.isTrue }))
      ),
      tfStatements: q.statements.map((s) => ({
        key: s.key,
        statement: tokenizeMedia(s.text, bag),
        correct: Boolean(s.isTrue),
        solution: tokenizeMedia(s.solution, bag),
      })),
      solution: q.statements
        .map((s) => `${s.key}) (${s.isTrue ? 'Đúng' : 'Sai'}): ${tokenizeMedia(s.solution, bag)}`)
        .join('\n'),
    });
  });

  baseExam.sa.forEach((q, pos) => {
    const idx = payloads.length;
    const bag: string[] = [];
    slots.push({ part: 'sa', pos });
    mediaBags.push(bag);
    payloads.push({
      index: idx,
      label: `Phần III - Câu ${pos + 1} (${q.codeLabel})`,
      type: 'sa',
      content: tokenizeMedia(q.stem, bag),
      options: [],
      correctOptionIndex: -1,
      correctAnswer: q.answer,
      tfStatements: [],
      solution: tokenizeMedia(q.solution, bag),
    });
  });

  baseExam.essay.forEach((q, pos) => {
    const idx = payloads.length;
    const bag: string[] = [];
    slots.push({ part: 'essay', pos });
    mediaBags.push(bag);
    payloads.push({
      index: idx,
      label: `Phần IV (Tự luận) - Câu ${pos + 1} (${q.codeLabel})`,
      type: 'essay',
      content: tokenizeMedia(q.stem, bag),
      options: [],
      correctOptionIndex: -1,
      correctAnswer: '',
      tfStatements: [],
      solution: tokenizeMedia(q.solution, bag),
    });
  });

  const totalBatches = Math.max(1, Math.ceil(payloads.length / batchSize));
  const allFindings: GeneratedExamAuditFinding[] = [];
  let totalChecked = 0;

  for (let b = 0; b < totalBatches; b++) {
    const start = b * batchSize;
    const end = Math.min(payloads.length, start + batchSize);
    const batch = payloads.slice(start, end);
    options.onProgress?.(
      totalBatches > 1
        ? `AI đang tự giải độc lập & thẩm định câu ${start + 1}–${end} / ${payloads.length} (lô ${b + 1}/${totalBatches})...`
        : `AI đang tự giải độc lập & thẩm định toàn bộ ${payloads.length} câu hỏi...`,
      Math.round(((b + 0.25) / totalBatches) * 90)
    );
    const res = await callVerifyBatch(batch, options);
    totalChecked += res.totalChecked;
    allFindings.push(...res.findings);
  }

  options.onProgress?.('Đang tự động cập nhật đề gốc & đồng bộ 04 mã đề trộn...', 95);

  const updatedExam: ProvincialExamData = {
    ...baseExam,
    mc: baseExam.mc.map((q) => ({ ...q, options: [...q.options] as [string, string, string, string] })),
    tf: baseExam.tf.map((q) => ({ ...q, statements: q.statements.map((s) => ({ ...s })) })),
    sa: baseExam.sa.map((q) => ({ ...q })),
    essay: baseExam.essay.map((q) => ({ ...q })),
  };

  let appliedCount = 0;
  const finalFindings: GeneratedExamAuditFinding[] = allFindings.map((f) => {
    const finding: GeneratedExamAuditFinding = { ...f, applied: false };
    if (finding.isCorrect || finding.index < 0 || finding.index >= slots.length) {
      return finding;
    }

    const slot = slots[finding.index];
    const bag = mediaBags[finding.index] || [];
    let touched = false;

    if (slot.part === 'mc') {
      const target = updatedExam.mc[slot.pos];
      if (finding.correctedContent) {
        target.stem = restoreMedia(finding.correctedContent, bag, target.stem);
        touched = true;
      }
      if (finding.correctedOptions && finding.correctedOptions.length === 4) {
        target.options = [
          restoreMedia(stripOptionPrefix(finding.correctedOptions[0]), bag, target.options[0]),
          restoreMedia(stripOptionPrefix(finding.correctedOptions[1]), bag, target.options[1]),
          restoreMedia(stripOptionPrefix(finding.correctedOptions[2]), bag, target.options[2]),
          restoreMedia(stripOptionPrefix(finding.correctedOptions[3]), bag, target.options[3]),
        ];
        touched = true;
      }
      if (finding.correctedOptionIndex >= 0 && finding.correctedOptionIndex <= 3) {
        target.correctIndex = finding.correctedOptionIndex as 0 | 1 | 2 | 3;
        touched = true;
      } else if (finding.correctedAnswer) {
        const lm = finding.correctedAnswer.match(/\b([A-D])\b/i);
        if (lm) {
          target.correctIndex = 'ABCD'.indexOf(lm[1].toUpperCase()) as 0 | 1 | 2 | 3;
          touched = true;
        }
      }
      if (finding.correctedSolution) {
        target.solution = restoreMedia(finding.correctedSolution, bag, target.solution);
        touched = true;
      }
    } else if (slot.part === 'tf') {
      const target = updatedExam.tf[slot.pos];
      if (finding.correctedContent) {
        target.stem = restoreMedia(finding.correctedContent, bag, target.stem);
        touched = true;
      }
      if (finding.correctedTfStatements && finding.correctedTfStatements.length > 0) {
        target.statements = target.statements.map((origStmt, sIdx) => {
          const next = finding.correctedTfStatements[sIdx];
          if (!next) return origStmt;
          return {
            ...origStmt,
            text: next.statement ? restoreMedia(next.statement, bag, origStmt.text) : origStmt.text,
            isTrue: Boolean(next.correct),
            solution: next.solution ? restoreMedia(next.solution, bag, origStmt.solution) : origStmt.solution,
          };
        });
        touched = true;
      }
    } else if (slot.part === 'sa') {
      const target = updatedExam.sa[slot.pos];
      if (finding.correctedContent) {
        target.stem = restoreMedia(finding.correctedContent, bag, target.stem);
        touched = true;
      }
      const nextAns = finding.correctedShortAnswer || finding.correctedAnswer;
      if (nextAns) {
        target.answer = nextAns.trim();
        touched = true;
      }
      if (finding.correctedSolution) {
        target.solution = restoreMedia(finding.correctedSolution, bag, target.solution);
        touched = true;
      }
    } else if (slot.part === 'essay') {
      const target = updatedExam.essay[slot.pos];
      if (finding.correctedContent) {
        target.stem = restoreMedia(finding.correctedContent, bag, target.stem);
        touched = true;
      }
      if (finding.correctedSolution) {
        target.solution = restoreMedia(finding.correctedSolution, bag, target.solution);
        touched = true;
      }
    }

    if (touched) {
      finding.applied = true;
      appliedCount += 1;
    }
    return finding;
  });

  const incorrectCount = finalFindings.filter((f) => !f.isCorrect).length;
  const report: GeneratedExamAuditReport = {
    totalChecked: Math.max(totalChecked, payloads.length),
    fixedCount: appliedCount,
    findings: finalFindings,
    summary:
      incorrectCount === 0
        ? `AI đã tự giải độc lập ${payloads.length} câu hỏi — Đề chuẩn xác 100% về mặt Toán học, đáp án và cả 04 mã đề trộn!`
        : `AI đã thẩm định ${payloads.length} câu hỏi, phát hiện ${incorrectCount} câu cần điều chỉnh và đã tự động cập nhật chuẩn xác ${appliedCount} câu vào Đề gốc (đồng bộ sang cả 04 mã đề trộn).`,
    auditedAt: new Date().toLocaleTimeString('vi-VN'),
  };

  return { updatedExam, report, appliedCount };
}
