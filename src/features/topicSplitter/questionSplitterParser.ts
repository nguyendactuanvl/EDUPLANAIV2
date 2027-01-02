import {
  parseDocxToShufflerExam,
  parsePdfToShufflerExam,
  parseRawTextToShufflerExam,
  type ShufflerExam,
  type ShufflerQuestion,
} from '../../services/examShufflerService';
import type {
  QuestionItem,
  QuestionOption,
  QuestionTfStatement,
  SourceDocumentSummary,
} from './types';
import { repairBrokenTablesInTopicText } from './topicTableHelper';

export interface ParsedSourceBatchResult {
  summary: SourceDocumentSummary;
  questions: QuestionItem[];
  imageStore: Record<string, string>;
}

const IMAGE_TOKEN_RE = /\[\[(IMG_[A-Za-z0-9_]+)\]\]/g;

function extractImageTokens(text: string): string[] {
  const found = new Set<string>();
  let m: RegExpExecArray | null;
  IMAGE_TOKEN_RE.lastIndex = 0;
  while ((m = IMAGE_TOKEN_RE.exec(text)) !== null) {
    found.add(m[1]);
  }
  return Array.from(found);
}

/**
 * Namespace image tokens per source file (`IMG_0` -> `IMG_0_D1`) so 10+ uploaded
 * exams never collide in the shared image store.
 */
function namespaceImageStore(
  sourceCode: string,
  localStore: Record<string, string>
): { remappedStore: Record<string, string>; remapText: (txt: string) => string } {
  const entries = Object.entries(localStore || {});
  if (entries.length === 0) {
    return { remappedStore: {}, remapText: (t) => t };
  }
  const keyMap = new Map<string, string>();
  const remappedStore: Record<string, string> = {};
  for (const [origKey, dataUrl] of entries) {
    const newKey = `${origKey}_${sourceCode}`;
    keyMap.set(origKey, newKey);
    remappedStore[newKey] = dataUrl;
  }
  const remapText = (txt: string): string => {
    if (!txt || !txt.includes('[[IMG_')) return txt;
    return txt.replace(/\[\[(IMG_[A-Za-z0-9_]+)\]\]/g, (full, key) => {
      const mapped = keyMap.get(key);
      return mapped ? `[[${mapped}]]` : full;
    });
  };
  return { remappedStore, remapText };
}

function buildRawContentFromShufflerQuestion(q: ShufflerQuestion): string {
  const parts: string[] = [];
  if (q.stem?.trim()) {
    parts.push(q.stem.trim());
  }
  if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
    const optLines = q.options.map(
      (opt) => `${opt.isCorrect ? '*' : ''}${opt.label}. ${opt.text.trim()}`
    );
    parts.push(optLines.join('\n'));
  } else if (q.type === 'tf' && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
    const stmtLines = q.tfStatements.map(
      (st) => `${st.label}) ${st.text.trim()} ${st.isCorrect ? '[Đ]' : '[S]'}`
    );
    parts.push(stmtLines.join('\n'));
  } else if (q.type === 'sa' && q.shortAnswer) {
    parts.push(`Đáp án: ${q.shortAnswer.trim()}`);
  }
  const sol = q.solution || q.explanation;
  if (sol?.trim()) {
    parts.push(`Lời giải:\n${sol.trim()}`);
  }
  return parts.join('\n');
}

function convertShufflerExamToQuestions(
  exam: ShufflerExam,
  sourceIndex: number,
  sourceCode: string,
  fileName: string,
  format: 'docx' | 'pdf' | 'txt' | 'tex' | 'paste'
): ParsedSourceBatchResult {
  const { remappedStore, remapText } = namespaceImageStore(sourceCode, exam.imageStore || {});

  const questions: QuestionItem[] = (exam.questions || []).map((q, idx) => {
    const origNum = q.originalIndex || idx + 1;
    const stem = repairBrokenTablesInTopicText(remapText((q.stem || '').trim()));
    const options: QuestionOption[] | undefined = q.options?.map((o) => ({
      label: o.label,
      text: repairBrokenTablesInTopicText(remapText((o.text || '').trim())),
      isCorrect: Boolean(o.isCorrect),
    }));
    const tfStatements: QuestionTfStatement[] | undefined = q.tfStatements?.map((s) => ({
      label: s.label,
      text: repairBrokenTablesInTopicText(remapText((s.text || '').trim())),
      isCorrect: Boolean(s.isCorrect),
    }));
    const solutionRaw = q.solution || q.explanation || '';
    const solution = solutionRaw.trim()
      ? repairBrokenTablesInTopicText(remapText(solutionRaw.trim()))
      : undefined;

    let correctAnswer: string | undefined;
    if (q.type === 'mcq' && options) {
      const hit = options.find((o) => o.isCorrect);
      if (hit) correctAnswer = hit.label;
    } else if (q.type === 'sa' && q.shortAnswer) {
      correctAnswer = q.shortAnswer.trim();
    } else if (q.type === 'tf' && tfStatements) {
      correctAnswer = tfStatements.map((s) => `${s.label}:${s.isCorrect ? 'Đ' : 'S'}`).join(', ');
    }

    const rawContent = remapText(buildRawContentFromShufflerQuestion(q));
    const imageTokens = extractImageTokens(rawContent);

    return {
      id: `${sourceCode}_C${idx + 1}`,
      sourceIndex,
      sourceCode,
      sourceFile: fileName,
      originalNumber: origNum,
      kind: q.type,
      rawContent,
      stem,
      options,
      tfStatements,
      correctAnswer,
      solution,
      imageTokens,
    };
  });

  return {
    summary: {
      sourceIndex,
      sourceCode,
      fileName,
      format,
      questionCount: questions.length,
      imageCount: Object.keys(remappedStore).length,
      mathTypeFormulaCount: exam.mathTypeFormulaCount || 0,
      notice: exam.parseNotice,
    },
    questions,
    imageStore: remappedStore,
  };
}

/**
 * Helper to read a balanced `{...}` group starting at `openBraceIdx`.
 */
function readBalancedBrace(text: string, openBraceIdx: number): { content: string; endIdx: number } | null {
  if (text[openBraceIdx] !== '{') return null;
  let depth = 0;
  for (let i = openBraceIdx; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\') {
      i++; // skip escaped brace
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return {
          content: text.slice(openBraceIdx + 1, i),
          endIdx: i,
        };
      }
    }
  }
  return null;
}

/**
 * Extract multiple consecutive `{...}` arguments after a macro name (e.g. `\choice{...}{...}{...}{...}`).
 */
function extractBraceArgs(
  text: string,
  startIdx: number,
  maxArgs = 4
): { args: string[]; endIdx: number } {
  const args: string[] = [];
  let cursor = startIdx;
  while (args.length < maxArgs) {
    while (cursor < text.length && /\s/.test(text[cursor])) cursor++;
    if (text[cursor] === '[') {
      const closeBracket = text.indexOf(']', cursor);
      if (closeBracket !== -1) {
        cursor = closeBracket + 1;
        while (cursor < text.length && /\s/.test(text[cursor])) cursor++;
      }
    }
    if (text[cursor] !== '{') break;
    const grp = readBalancedBrace(text, cursor);
    if (!grp) break;
    args.push(grp.content.trim());
    cursor = grp.endIdx + 1;
  }
  return { args, endIdx: cursor };
}

function stripLatexComments(tex: string): string {
  return tex
    .split(/\r?\n/)
    .map((line) => {
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join('\n');
}

function cleanTexFragment(raw: string): string {
  return raw
    .replace(/\\True\b/g, '')
    .replace(/\\immini(?:\[[^\]]*\])?\s*/g, '')
    .replace(/\\begin\{center\}|\\end\{center\}/g, '')
    .replace(/\\begin\{minipage\}(?:\[[^\]]*\])?\{[^}]*\}|\\end\{minipage\}/g, '')
    .replace(/\\newline|\\par\b/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Client-side parser for Vietnamese LaTeX exams (`.tex` — `ex_test` / `exam` / standard `Câu \d+.`).
 */
export function parseTexExamToQuestions(
  rawTex: string,
  sourceIndex: number,
  sourceCode: string,
  fileName: string
): ParsedSourceBatchResult {
  const withoutComments = stripLatexComments(rawTex.replace(/\r\n/g, '\n'));
  const docMatch = withoutComments.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  const body = docMatch ? docMatch[1] : withoutComments;

  const envRegex = /\\begin\{(ex|bt|vd|cauhoi)\}([\s\S]*?)\\end\{\1\}/g;
  const envBlocks: string[] = [];
  let em: RegExpExecArray | null;
  while ((em = envRegex.exec(body)) !== null) {
    envBlocks.push(em[2].trim());
  }

  if (envBlocks.length > 0) {
    const questions: QuestionItem[] = envBlocks.map((block, idx) => {
      let working = block;
      let solution: string | undefined;

      const lgIdx = working.search(/\\loigiai\s*\{/);
      if (lgIdx !== -1) {
        const braceStart = working.indexOf('{', lgIdx);
        const grp = readBalancedBrace(working, braceStart);
        if (grp) {
          solution = cleanTexFragment(grp.content);
          working = (working.slice(0, lgIdx) + '\n' + working.slice(grp.endIdx + 1)).trim();
        }
      }

      let kind: QuestionItem['kind'] = 'essay';
      let options: QuestionOption[] | undefined;
      let tfStatements: QuestionTfStatement[] | undefined;
      let correctAnswer: string | undefined;

      const tfIdx = working.search(/\\choiceTF(?:t|\[[^\]]*\])?\s*(?:\{|\[)/);
      const chIdx = tfIdx === -1 ? working.search(/\\choice(?:\s*\[[^\]]*\]|\s*\{)/) : -1;
      const saIdx = working.search(/\\shortans(?:\s*\[[^\]]*\])?\s*\{/);

      if (tfIdx !== -1) {
        kind = 'tf';
        const macroEnd = working.indexOf('}', tfIdx);
        const startScan = working.slice(tfIdx).match(/^\\choiceTF(?:t)?/)?.[0].length || 9;
        const { args, endIdx } = extractBraceArgs(working, tfIdx + startScan, 4);
        if (args.length > 0 && (macroEnd === -1 || endIdx > tfIdx)) {
          const labels = ['a', 'b', 'c', 'd'];
          tfStatements = args.map((arg, i) => ({
            label: labels[i] || String.fromCharCode(97 + i),
            isCorrect: /\\True\b/.test(arg),
            text: cleanTexFragment(arg),
          }));
          correctAnswer = tfStatements.map((s) => `${s.label}:${s.isCorrect ? 'Đ' : 'S'}`).join(', ');
          working = (working.slice(0, tfIdx) + '\n' + working.slice(endIdx)).trim();
        }
      } else if (chIdx !== -1) {
        kind = 'mcq';
        const startScan = working.slice(chIdx).match(/^\\choice/)?.[0].length || 7;
        const { args, endIdx } = extractBraceArgs(working, chIdx + startScan, 4);
        if (args.length > 0) {
          const labels = ['A', 'B', 'C', 'D'];
          options = args.map((arg, i) => ({
            label: labels[i] || String.fromCharCode(65 + i),
            isCorrect: /\\True\b/.test(arg),
            text: cleanTexFragment(arg),
          }));
          const hit = options.find((o) => o.isCorrect);
          if (hit) correctAnswer = hit.label;
          working = (working.slice(0, chIdx) + '\n' + working.slice(endIdx)).trim();
        }
      } else if (saIdx !== -1) {
        kind = 'sa';
        const startScan = working.slice(saIdx).match(/^\\shortans/)?.[0].length || 9;
        const { args, endIdx } = extractBraceArgs(working, saIdx + startScan, 1);
        if (args.length > 0) {
          correctAnswer = cleanTexFragment(args[0]);
          working = (working.slice(0, saIdx) + '\n' + working.slice(endIdx)).trim();
        }
      }

      const stem = cleanTexFragment(working);
      const rawParts: string[] = [stem];
      if (options) {
        rawParts.push(
          options.map((o) => `${o.isCorrect ? '*' : ''}${o.label}. ${o.text}`).join('\n')
        );
      } else if (tfStatements) {
        rawParts.push(
          tfStatements.map((s) => `${s.label}) ${s.text} ${s.isCorrect ? '[Đ]' : '[S]'}`).join('\n')
        );
      } else if (kind === 'sa' && correctAnswer) {
        rawParts.push(`Đáp án: ${correctAnswer}`);
      }
      if (solution) {
        rawParts.push(`Lời giải:\n${solution}`);
      }

      return {
        id: `${sourceCode}_C${idx + 1}`,
        sourceIndex,
        sourceCode,
        sourceFile: fileName,
        originalNumber: idx + 1,
        kind,
        rawContent: rawParts.join('\n'),
        stem,
        options,
        tfStatements,
        correctAnswer,
        solution,
        imageTokens: [],
      };
    });

    return {
      summary: {
        sourceIndex,
        sourceCode,
        fileName,
        format: 'tex',
        questionCount: questions.length,
        imageCount: 0,
      },
      questions,
      imageStore: {},
    };
  }

  const exam = parseRawTextToShufflerExam(body);
  return convertShufflerExamToQuestions(exam, sourceIndex, sourceCode, fileName, 'tex');
}

function stripHtmlToPlainText(html: string): string {
  return String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function fallbackSplitPlainQuestions(
  rawText: string,
  sourceIndex: number,
  sourceCode: string,
  fileName: string,
  format: 'txt' | 'paste' | 'tex' | 'docx' | 'pdf'
): ParsedSourceBatchResult {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return {
      summary: {
        sourceIndex,
        sourceCode,
        fileName,
        format: format === 'docx' || format === 'pdf' ? 'txt' : format,
        questionCount: 0,
        imageCount: 0,
      },
      questions: [],
      imageStore: {},
    };
  }

  let blocks = normalized
    .split(/(?:^|\n)\s*(?=(?:\*\*|<b>|\[)?(?:Câu|Bài|Question|Q)\s*\d+[\.:\)\-\s])/i)
    .map((b) => b.trim())
    .filter((b) => b.length > 8);

  if (blocks.length <= 1) {
    const numbered = normalized
      .split(/(?:^|\n)\s*(?=\d{1,3}[\.:\)]\s+\S)/)
      .map((b) => b.trim())
      .filter((b) => b.length > 8 && /^\d{1,3}[\.:\)]\s+/.test(b));
    if (numbered.length > 1) {
      blocks = numbered;
    }
  }

  const questions: QuestionItem[] = blocks.map((block, idx) => {
    const numMatch =
      block.match(/^(?:\*\*|<b>|\[)?(?:Câu|Bài|Question|Q)\s*(\d+)[\.:\)\-\s]*/i) ||
      block.match(/^(\d{1,3})[\.:\)]\s+/);
    const originalNumber = numMatch ? parseInt(numMatch[1], 10) : idx + 1;
    const body = numMatch ? block.slice(numMatch[0].length).trim() : block;
    return {
      id: `${sourceCode}_C${idx + 1}`,
      sourceIndex,
      sourceCode,
      sourceFile: fileName,
      originalNumber,
      kind: 'essay',
      rawContent: body,
      stem: body,
      imageTokens: [],
    };
  });

  return {
    summary: {
      sourceIndex,
      sourceCode,
      fileName,
      format: format === 'docx' || format === 'pdf' ? 'txt' : format,
      questionCount: questions.length,
      imageCount: 0,
    },
    questions,
    imageStore: {},
  };
}

async function extractRawTextFromDocxFallback(buffer: ArrayBuffer): Promise<string> {
  const mammothMod: any = await import('mammoth');
  const mammoth = mammothMod?.default || mammothMod;
  if (typeof mammoth?.extractRawText === 'function') {
    const res = await mammoth.extractRawText({ arrayBuffer: buffer });
    if (res?.value && String(res.value).trim()) {
      return String(res.value).trim();
    }
  }
  if (typeof mammoth?.convertToHtml === 'function') {
    const res = await mammoth.convertToHtml({ arrayBuffer: buffer });
    if (res?.value && String(res.value).trim()) {
      return stripHtmlToPlainText(String(res.value));
    }
  }
  return '';
}

export async function parseSingleExamFile(
  file: File,
  sourceIndex: number,
  options?: { onProgress?: (status: string) => void }
): Promise<ParsedSourceBatchResult> {
  const sourceCode = `D${sourceIndex}`;
  const lowerName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  // Reject legacy binary Word .doc with clear actionable message
  if (lowerName.endsWith('.doc') && !lowerName.endsWith('.docx')) {
    throw new Error(
      'Định dạng Word cũ (.doc) chưa đọc trực tiếp được. Vui lòng mở bằng Word → Lưu thành (.docx) rồi tải lại.'
    );
  }

  // PDF support reusing EduPlan AI's existing PDF exam parser
  if (lowerName.endsWith('.pdf') || mime === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const exam = await parsePdfToShufflerExam(buffer, {
      onProgress: options?.onProgress,
      preferCropStatTables: true,
    });
    const converted = convertShufflerExamToQuestions(exam, sourceIndex, sourceCode, file.name, 'pdf');
    if (converted.questions.length === 0) {
      throw new Error(
        'Không nhận diện được câu hỏi trong file PDF. Nếu là PDF scan mờ, hãy kiểm tra API Key hoặc dán văn bản trực tiếp.'
      );
    }
    return converted;
  }

  // DOCX support with automatic fallback if primary parser throws or returns 0 questions
  if (
    lowerName.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const buffer = await file.arrayBuffer();
    let primaryErr: any = null;
    try {
      const exam = await parseDocxToShufflerExam(buffer);
      const converted = convertShufflerExamToQuestions(exam, sourceIndex, sourceCode, file.name, 'docx');
      if (converted.questions.length > 0) {
        return converted;
      }
    } catch (err: any) {
      primaryErr = err;
      console.warn('[TopicSplitter] Primary DOCX parser failed, trying mammoth raw fallback:', err);
    }

    // Fallback: extract raw text from DOCX directly via dynamic mammoth import
    try {
      const rawText = await extractRawTextFromDocxFallback(buffer);
      if (rawText.trim().length > 0) {
        const examFallback = parseRawTextToShufflerExam(rawText);
        if (examFallback.questions && examFallback.questions.length > 0) {
          const res = convertShufflerExamToQuestions(examFallback, sourceIndex, sourceCode, file.name, 'docx');
          res.summary.notice = 'Đã bóc tách bằng chế độ dự phòng (văn bản thuần từ .docx).';
          return res;
        }
        const plainRes = fallbackSplitPlainQuestions(rawText, sourceIndex, sourceCode, file.name, 'docx');
        if (plainRes.questions.length > 0) {
          plainRes.summary.format = 'docx';
          plainRes.summary.notice = 'Đã tách nhanh theo đánh số câu từ file .docx.';
          return plainRes;
        }
      }
    } catch (fallbackErr: any) {
      console.warn('[TopicSplitter] Fallback DOCX parser failed:', fallbackErr);
      if (!primaryErr) primaryErr = fallbackErr;
    }

    throw new Error(
      primaryErr?.message
        ? `Không đọc được file .docx (${primaryErr.message}). Hãy kiểm tra file có bị đặt mật khẩu hoặc bị lỗi không.`
        : 'Không tìm thấy câu hỏi nào trong file .docx. Hãy đảm bảo có nhãn "Câu 1.", "Bài 1." hoặc đánh số "1.", "2.".'
    );
  }

  // Plain text / LaTeX / Markdown / HTML
  let text = await file.text();
  if (lowerName.endsWith('.html') || lowerName.endsWith('.htm') || mime === 'text/html') {
    text = stripHtmlToPlainText(text);
  }

  if (!text.trim()) {
    throw new Error('File không có nội dung văn bản.');
  }

  if (lowerName.endsWith('.tex') || /\\begin\{(ex|bt|vd|cauhoi)\}/.test(text)) {
    const texRes = parseTexExamToQuestions(text, sourceIndex, sourceCode, file.name);
    if (texRes.questions.length > 0) return texRes;
  }

  const exam = parseRawTextToShufflerExam(text);
  if (exam.questions && exam.questions.length > 0) {
    return convertShufflerExamToQuestions(exam, sourceIndex, sourceCode, file.name, 'txt');
  }
  const plainRes = fallbackSplitPlainQuestions(text, sourceIndex, sourceCode, file.name, 'txt');
  if (plainRes.questions.length === 0) {
    throw new Error(
      'Không nhận diện được cấu trúc câu hỏi trong file. Hãy đảm bảo có "Câu 1.", "Bài 1." hoặc \\begin{ex}...'
    );
  }
  return plainRes;
}

export function parsePastedExamText(
  rawText: string,
  sourceIndex: number,
  label?: string
): ParsedSourceBatchResult {
  const sourceCode = `D${sourceIndex}`;
  const fileName = label?.trim() || `Văn bản dán #${sourceIndex}`;
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      summary: {
        sourceIndex,
        sourceCode,
        fileName,
        format: 'paste',
        questionCount: 0,
        imageCount: 0,
      },
      questions: [],
      imageStore: {},
    };
  }

  if (/\\begin\{(ex|bt|vd|cauhoi)\}/.test(trimmed)) {
    const res = parseTexExamToQuestions(trimmed, sourceIndex, sourceCode, fileName);
    res.summary.format = 'paste';
    return res;
  }

  const exam = parseRawTextToShufflerExam(trimmed);
  if (exam.questions && exam.questions.length > 0) {
    return convertShufflerExamToQuestions(exam, sourceIndex, sourceCode, fileName, 'paste');
  }
  return fallbackSplitPlainQuestions(trimmed, sourceIndex, sourceCode, fileName, 'paste');
}
