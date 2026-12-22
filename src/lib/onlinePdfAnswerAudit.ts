import { Part1KeyItem, Part2KeyItem, Part3KeyItem } from "./onlinePdfScoring";

export type AnswerSource = "manual" | "ai_solved" | "answer_file";
export type AuditSeverity = "error" | "warning";
export type AuditIssueCategory =
  | "missing"
  | "invalid_format"
  | "wrong_answer"
  | "mismatch_key_file"
  | "ambiguous";

export interface AnswerAuditIssue {
  id: string;
  part: 1 | 2 | 3;
  question: number; // Always 1-based within its part
  subItem?: "a" | "b" | "c" | "d";
  severity: AuditSeverity;
  category: AuditIssueCategory;
  currentValue: string;
  suggestedValue?: string;
  reason: string;
  source: "deterministic" | "ai";
  applied?: boolean;
}

export interface AutoFixRecord {
  part: 1 | 2 | 3;
  question: number;
  subItem?: "a" | "b" | "c" | "d";
  fromValue: string;
  toValue: string;
  reason: string;
}

export interface AnswerAuditReport {
  status: "idle" | "verified_clean" | "issues_found" | "stale";
  checkedAt: string;
  checkedMode: "solve_auto_verify" | "key_file_verify" | "manual_ai_verify";
  examPdfContainsAnswerKey?: boolean;
  matchedExamCode?: string;
  detectedCounts?: { part1?: number; part2?: number; part3?: number };
  summary: string;
  totalChecked: number;
  autoFixedCount: number;
  autoFixedLog: AutoFixRecord[];
  issues: AnswerAuditIssue[];
}

export const ALLOWED_ANSWER_KEY_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export function normalizePart1Choice(raw: unknown): "A" | "B" | "C" | "D" | "" {
  if (raw === null || raw === undefined) return "";
  const s = String(raw).trim().toUpperCase();
  if (!s) return "";
  if (s === "A" || s === "B" || s === "C" || s === "D") return s;

  // Match patterns like "A.", "(B)", "Chọn C", "Đáp án: D"
  const explicitMatch = s.match(/(?:CHỌN|ĐÁP ÁN|DAP AN|ANSWER|KEY)?\s*[:\.\-\(\[\s]*([ABCD])[\.\)\]\s]*$/i);
  if (explicitMatch && explicitMatch[1]) {
    const ch = explicitMatch[1].toUpperCase();
    if (ch === "A" || ch === "B" || ch === "C" || ch === "D") return ch;
  }

  const singleLetter = s.match(/^([ABCD])[\.\)\s,:;\-]/);
  if (singleLetter && singleLetter[1]) {
    return singleLetter[1] as "A" | "B" | "C" | "D";
  }

  return "";
}

export function normalizePart2Boolean(raw: unknown): boolean | null {
  if (typeof raw === "boolean") return raw;
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    if (raw === 1) return true;
    if (raw === 0) return false;
    return null;
  }
  const s = String(raw)
    .trim()
    .toLowerCase()
    .replace(/[\.\)\(\[\]:;,]/g, "")
    .trim();
  if (!s) return null;

  if (
    s === "true" ||
    s === "đ" ||
    s === "d" ||
    s === "đúng" ||
    s === "dung" ||
    s === "t" ||
    s === "yes" ||
    s === "✓" ||
    s === "✔" ||
    s === "1"
  ) {
    return true;
  }
  if (
    s === "false" ||
    s === "s" ||
    s === "sai" ||
    s === "f" ||
    s === "no" ||
    s === "✗" ||
    s === "✘" ||
    s === "0"
  ) {
    return false;
  }
  return null;
}

export function formatPart2Display(val: boolean | null | undefined): string {
  if (val === true) return "Đ";
  if (val === false) return "S";
  return "(Trống)";
}

export function normalizePart3Answer(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  let s = String(raw).trim();
  if (!s) return "";

  // Strip surrounding LaTeX $...$ or quotes
  s = s.replace(/^\$+|\$+$/g, "").replace(/^["'`]+|["'`]+$/g, "").trim();
  // Normalize unicode minus / en-dash / em-dash to ASCII hyphen-minus
  s = s.replace(/[−–—]/g, "-");
  // Remove spaces around minus sign or decimal separators: "- 3,5" -> "-3,5"
  s = s.replace(/^-\s+/, "-").replace(/\s*([,\.])\s*/g, "$1");
  // Collapse remaining whitespace
  s = s.replace(/\s+/g, " ").trim();

  // If the AI wrote "Đáp số: 12,5" or "x = 12,5", extract the trailing numeric value
  const labeledMatch = s.match(/^(?:đáp\s*số|đáp\s*án|kết\s*quả|kq|ans|[a-zA-Z])\s*[:=]\s*([-+]?\d+(?:[,\.]\d+)?(?:\/\d+)?)$/i);
  if (labeledMatch && labeledMatch[1]) {
    s = labeledMatch[1];
  }

  // Strip leading '+' sign for positive numbers
  if (/^\+\d/.test(s)) {
    s = s.slice(1);
  }

  return s;
}

export function arePart3AnswersEquivalent(a: string, b: string): boolean {
  const na = normalizePart3Answer(a);
  const nb = normalizePart3Answer(b);
  if (na === nb) return true;
  if (!na || !nb) return false;
  const numA = Number(na.replace(",", "."));
  const numB = Number(nb.replace(",", "."));
  if (Number.isFinite(numA) && Number.isFinite(numB)) {
    return Math.abs(numA - numB) < 1e-9;
  }
  return na.toLowerCase() === nb.toLowerCase();
}

export interface NormalizedExtractionResult {
  part1: Array<{ question: number; correct: "A" | "B" | "C" | "D" | ""; work?: string }>;
  part2: Array<{
    question: number;
    statements: { a: boolean | null; b: boolean | null; c: boolean | null; d: boolean | null };
    work?: string;
  }>;
  part3: Array<{ question: number; correct: string; work?: string }>;
  examPdfContainsAnswerKey: boolean;
  matchedExamCode?: string;
  detectedCounts?: { part1?: number; part2?: number; part3?: number };
  notes?: string;
}

function parseStatementsObject(rawStatements: any): {
  a: boolean | null;
  b: boolean | null;
  c: boolean | null;
  d: boolean | null;
} {
  if (typeof rawStatements === "string") {
    // Support compact strings like "Đ S Đ S", "ĐĐSS", "T F T F", "a-Đ, b-S, c-Đ, d-S"
    const keyedMatches = {
      a: rawStatements.match(/a[\)\.\-:\s]+(đúng|dung|sai|đ|d|s|t|f|true|false)/i)?.[1],
      b: rawStatements.match(/b[\)\.\-:\s]+(đúng|dung|sai|đ|d|s|t|f|true|false)/i)?.[1],
      c: rawStatements.match(/c[\)\.\-:\s]+(đúng|dung|sai|đ|d|s|t|f|true|false)/i)?.[1],
      d: rawStatements.match(/d[\)\.\-:\s]+(đúng|dung|sai|đ|d|s|t|f|true|false)/i)?.[1],
    };
    if (keyedMatches.a || keyedMatches.b || keyedMatches.c || keyedMatches.d) {
      return {
        a: normalizePart2Boolean(keyedMatches.a),
        b: normalizePart2Boolean(keyedMatches.b),
        c: normalizePart2Boolean(keyedMatches.c),
        d: normalizePart2Boolean(keyedMatches.d),
      };
    }
    const tokens = rawStatements
      .trim()
      .match(/(?:đúng|dung|sai|true|false|[đdstfĐDSTF])/gi) || [];
    if (tokens.length >= 4) {
      return {
        a: normalizePart2Boolean(tokens[0]),
        b: normalizePart2Boolean(tokens[1]),
        c: normalizePart2Boolean(tokens[2]),
        d: normalizePart2Boolean(tokens[3]),
      };
    }
  }

  if (Array.isArray(rawStatements)) {
    return {
      a: normalizePart2Boolean(rawStatements[0]),
      b: normalizePart2Boolean(rawStatements[1]),
      c: normalizePart2Boolean(rawStatements[2]),
      d: normalizePart2Boolean(rawStatements[3]),
    };
  }

  const obj = rawStatements && typeof rawStatements === "object" ? rawStatements : {};
  return {
    a: normalizePart2Boolean(obj.a ?? obj.A),
    b: normalizePart2Boolean(obj.b ?? obj.B),
    c: normalizePart2Boolean(obj.c ?? obj.C),
    d: normalizePart2Boolean(obj.d ?? obj.D),
  };
}

export function normalizeExtractedPayload(
  rawData: any,
  numPart1: number,
  numPart2: number,
  numPart3: number
): NormalizedExtractionResult {
  const rawP1 = Array.isArray(rawData?.part1) ? rawData.part1 : [];
  const rawP2 = Array.isArray(rawData?.part2) ? rawData.part2 : [];
  const rawP3 = Array.isArray(rawData?.part3) ? rawData.part3 : [];

  const part1 = Array.from({ length: numPart1 }, (_, idx) => {
    const qNum = idx + 1;
    const match =
      rawP1.find((p: any) => Number(p?.question) === qNum) ||
      rawP1[idx];
    return {
      question: qNum,
      correct: normalizePart1Choice(match?.correct ?? match?.answer),
      ...(typeof match?.work === "string" && match.work.trim() ? { work: match.work.trim() } : {}),
    };
  });

  const part2 = Array.from({ length: numPart2 }, (_, idx) => {
    const qNum = idx + 1;
    const match =
      rawP2.find((p: any) => Number(p?.question) === qNum) ||
      rawP2.find((p: any) => Number(p?.question) === qNum + numPart1) ||
      rawP2[idx];
    const parsed = parseStatementsObject(match?.statements ?? match?.answers ?? match?.correct ?? match);
    return {
      question: qNum,
      statements: parsed,
      ...(typeof match?.work === "string" && match.work.trim() ? { work: match.work.trim() } : {}),
    };
  });

  const part3 = Array.from({ length: numPart3 }, (_, idx) => {
    const qNum = idx + 1;
    const match =
      rawP3.find((p: any) => Number(p?.question) === qNum) ||
      rawP3.find((p: any) => Number(p?.question) === qNum + numPart1 + numPart2) ||
      rawP3[idx];
    return {
      question: qNum,
      correct: normalizePart3Answer(match?.correct ?? match?.answer),
      ...(typeof match?.work === "string" && match.work.trim() ? { work: match.work.trim() } : {}),
    };
  });

  const detectedRaw = rawData?.detectedCounts;
  const detectedCounts =
    detectedRaw && typeof detectedRaw === "object"
      ? {
          part1: Number.isFinite(Number(detectedRaw.part1)) ? Number(detectedRaw.part1) : undefined,
          part2: Number.isFinite(Number(detectedRaw.part2)) ? Number(detectedRaw.part2) : undefined,
          part3: Number.isFinite(Number(detectedRaw.part3)) ? Number(detectedRaw.part3) : undefined,
        }
      : undefined;

  return {
    part1,
    part2,
    part3,
    examPdfContainsAnswerKey: Boolean(rawData?.examPdfContainsAnswerKey),
    matchedExamCode: typeof rawData?.matchedExamCode === "string" ? rawData.matchedExamCode.trim() : undefined,
    detectedCounts,
    notes: typeof rawData?.notes === "string" ? rawData.notes.trim() : undefined,
  };
}

export function runDeterministicAnswerAudit(
  part1Keys: Part1KeyItem[],
  part2Keys: Part2KeyItem[],
  part3Keys: Part3KeyItem[]
): {
  issues: AnswerAuditIssue[];
  totalSlots: number;
  completedSlots: number;
  missingCount: number;
  invalidFormatCount: number;
} {
  const issues: AnswerAuditIssue[] = [];
  let totalSlots = 0;
  let completedSlots = 0;
  let missingCount = 0;
  let invalidFormatCount = 0;

  // Part I checks
  part1Keys.forEach((k) => {
    totalSlots += 1;
    const norm = normalizePart1Choice(k.correct);
    if (!k.correct || !String(k.correct).trim()) {
      missingCount += 1;
      issues.push({
        id: `det-p1-q${k.question}`,
        part: 1,
        question: k.question,
        severity: "error",
        category: "missing",
        currentValue: "(Trống)",
        reason: `Phần I - Câu ${k.question} chưa chọn đáp án đúng (A/B/C/D).`,
        source: "deterministic",
      });
    } else if (!norm) {
      invalidFormatCount += 1;
      issues.push({
        id: `det-p1-q${k.question}`,
        part: 1,
        question: k.question,
        severity: "error",
        category: "invalid_format",
        currentValue: String(k.correct),
        reason: `Phần I - Câu ${k.question} có đáp án "${k.correct}" không hợp lệ (chỉ nhận A, B, C hoặc D).`,
        source: "deterministic",
      });
    } else {
      completedSlots += 1;
    }
  });

  // Part II checks
  part2Keys.forEach((k) => {
    (["a", "b", "c", "d"] as const).forEach((sub) => {
      totalSlots += 1;
      const val = k.statements?.[sub];
      if (val !== true && val !== false) {
        missingCount += 1;
        issues.push({
          id: `det-p2-q${k.question}-${sub}`,
          part: 2,
          question: k.question,
          subItem: sub,
          severity: "error",
          category: "missing",
          currentValue: "(Trống)",
          reason: `Phần II - Câu ${k.question} ý ${sub}) chưa chọn Đúng hoặc Sai.`,
          source: "deterministic",
        });
      } else {
        completedSlots += 1;
      }
    });
  });

  // Part III checks
  part3Keys.forEach((k) => {
    totalSlots += 1;
    const clean = normalizePart3Answer(k.correct);
    if (!clean) {
      missingCount += 1;
      issues.push({
        id: `det-p3-q${k.question}`,
        part: 3,
        question: k.question,
        severity: "error",
        category: "missing",
        currentValue: "(Trống)",
        reason: `Phần III - Câu ${k.question} chưa nhập đáp án trả lời ngắn.`,
        source: "deterministic",
      });
    } else {
      completedSlots += 1;
      if (clean.length > 10 || /[a-zA-ZÀ-ỹ]{3,}/.test(clean)) {
        issues.push({
          id: `det-p3-fmt-q${k.question}`,
          part: 3,
          question: k.question,
          severity: "warning",
          category: "invalid_format",
          currentValue: clean,
          reason: `Phần III - Câu ${k.question} đang chứa chữ/chuỗi dài ("${clean}"). Nên kiểm tra lại để học sinh nhập số ngắn gọn chính xác.`,
          source: "deterministic",
        });
      }
    }
  });

  return { issues, totalSlots, completedSlots, missingCount, invalidFormatCount };
}

export function sanitizeAiVerifyResponse(
  rawResponse: any,
  part1Keys: Part1KeyItem[],
  part2Keys: Part2KeyItem[],
  part3Keys: Part3KeyItem[]
): {
  aiIssues: AnswerAuditIssue[];
  examPdfContainsAnswerKey: boolean;
  summary: string;
} {
  const rawIssues = Array.isArray(rawResponse?.issues) ? rawResponse.issues : [];
  const aiIssues: AnswerAuditIssue[] = [];
  const seenKeys = new Set<string>();

  for (const raw of rawIssues) {
    const partNum = Number(raw?.part);
    if (partNum !== 1 && partNum !== 2 && partNum !== 3) continue;
    const part = partNum as 1 | 2 | 3;

    let qNum = Math.floor(Number(raw?.question));
    if (!Number.isFinite(qNum) || qNum < 1) continue;

    // Rescale accidental continuous numbering back to 1-based within part
    if (part === 2 && qNum > part2Keys.length && qNum <= part1Keys.length + part2Keys.length) {
      qNum = qNum - part1Keys.length;
    } else if (
      part === 3 &&
      qNum > part3Keys.length &&
      qNum <= part1Keys.length + part2Keys.length + part3Keys.length
    ) {
      qNum = qNum - part1Keys.length - part2Keys.length;
    }

    const severity: AuditSeverity = raw?.severity === "warning" ? "warning" : "error";
    const category: AuditIssueCategory =
      raw?.category === "missing" ||
      raw?.category === "invalid_format" ||
      raw?.category === "wrong_answer" ||
      raw?.category === "mismatch_key_file" ||
      raw?.category === "ambiguous"
        ? raw.category
        : "wrong_answer";

    const reason =
      typeof raw?.reason === "string" && raw.reason.trim()
        ? raw.reason.trim()
        : "AI phát hiện sai lệch đáp án cần kiểm tra lại.";

    if (part === 1) {
      const currentObj = part1Keys.find((k) => k.question === qNum);
      if (!currentObj) continue;
      const currentNorm = normalizePart1Choice(currentObj.correct);
      const suggestedNorm = normalizePart1Choice(raw?.suggestedValue ?? raw?.correct);
      if (suggestedNorm && currentNorm && suggestedNorm === currentNorm) continue;
      const dedupeKey = `1-${qNum}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      aiIssues.push({
        id: `ai-p1-q${qNum}`,
        part: 1,
        question: qNum,
        severity,
        category: !currentNorm ? "missing" : category,
        currentValue: currentNorm || "(Trống)",
        suggestedValue: suggestedNorm || undefined,
        reason,
        source: "ai",
      });
    } else if (part === 2) {
      const currentObj = part2Keys.find((k) => k.question === qNum);
      if (!currentObj) continue;
      const subRaw = String(raw?.subItem || "").trim().toLowerCase().replace(/\)$/, "");
      if (subRaw !== "a" && subRaw !== "b" && subRaw !== "c" && subRaw !== "d") continue;
      const subItem = subRaw as "a" | "b" | "c" | "d";
      const currentVal = currentObj.statements?.[subItem] ?? null;
      const suggestedBool = normalizePart2Boolean(raw?.suggestedValue ?? raw?.correct);
      if (suggestedBool !== null && currentVal !== null && suggestedBool === currentVal) continue;
      const dedupeKey = `2-${qNum}-${subItem}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      aiIssues.push({
        id: `ai-p2-q${qNum}-${subItem}`,
        part: 2,
        question: qNum,
        subItem,
        severity,
        category: currentVal === null ? "missing" : category,
        currentValue: formatPart2Display(currentVal),
        suggestedValue: suggestedBool === null ? undefined : formatPart2Display(suggestedBool),
        reason,
        source: "ai",
      });
    } else {
      const currentObj = part3Keys.find((k) => k.question === qNum);
      if (!currentObj) continue;
      const currentNorm = normalizePart3Answer(currentObj.correct);
      const suggestedNorm = normalizePart3Answer(raw?.suggestedValue ?? raw?.correct);
      if (suggestedNorm && currentNorm && arePart3AnswersEquivalent(currentNorm, suggestedNorm)) {
        continue;
      }
      const dedupeKey = `3-${qNum}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      aiIssues.push({
        id: `ai-p3-q${qNum}`,
        part: 3,
        question: qNum,
        severity,
        category: !currentNorm ? "missing" : category,
        currentValue: currentNorm || "(Trống)",
        suggestedValue: suggestedNorm || undefined,
        reason,
        source: "ai",
      });
    }
  }

  return {
    aiIssues,
    examPdfContainsAnswerKey: Boolean(rawResponse?.examPdfContainsAnswerKey),
    summary:
      typeof rawResponse?.summary === "string" && rawResponse.summary.trim()
        ? rawResponse.summary.trim()
        : aiIssues.length === 0
          ? "AI đã rà soát chéo toàn bộ bảng đáp án — khớp chính xác 100%, không phát hiện sai sót."
          : `AI phát hiện ${aiIssues.length} vị trí cần hiệu chỉnh để đạt độ chính xác 100%.`,
  };
}

export function mergeDeterministicAndAiIssues(
  detIssues: AnswerAuditIssue[],
  aiIssues: AnswerAuditIssue[]
): AnswerAuditIssue[] {
  const aiSlotSet = new Set(aiIssues.map((i) => `${i.part}-${i.question}-${i.subItem || ""}`));
  const merged = [...aiIssues];
  for (const det of detIssues) {
    const slot = `${det.part}-${det.question}-${det.subItem || ""}`;
    if (!aiSlotSet.has(slot)) {
      merged.push(det);
    }
  }
  return merged.sort((a, b) => {
    if (a.part !== b.part) return a.part - b.part;
    if (a.question !== b.question) return a.question - b.question;
    return (a.subItem || "").localeCompare(b.subItem || "");
  });
}

export function applyAuditIssueToKeys(
  issue: AnswerAuditIssue,
  part1Keys: Part1KeyItem[],
  part2Keys: Part2KeyItem[],
  part3Keys: Part3KeyItem[]
): {
  part1Keys: Part1KeyItem[];
  part2Keys: Part2KeyItem[];
  part3Keys: Part3KeyItem[];
  applied: boolean;
  record?: AutoFixRecord;
} {
  if (!issue.suggestedValue) {
    return { part1Keys, part2Keys, part3Keys, applied: false };
  }

  if (issue.part === 1) {
    const clean = normalizePart1Choice(issue.suggestedValue);
    if (!clean) return { part1Keys, part2Keys, part3Keys, applied: false };
    let changed = false;
    let fromValue = issue.currentValue;
    const nextP1 = part1Keys.map((k) => {
      if (k.question === issue.question) {
        fromValue = k.correct || "(Trống)";
        if (k.correct !== clean) {
          changed = true;
          return { ...k, correct: clean };
        }
      }
      return k;
    });
    return {
      part1Keys: nextP1,
      part2Keys,
      part3Keys,
      applied: changed,
      record: changed
        ? { part: 1, question: issue.question, fromValue, toValue: clean, reason: issue.reason }
        : undefined,
    };
  }

  if (issue.part === 2 && issue.subItem) {
    const boolVal = normalizePart2Boolean(issue.suggestedValue);
    if (boolVal === null) return { part1Keys, part2Keys, part3Keys, applied: false };
    let changed = false;
    let fromValue = issue.currentValue;
    const sub = issue.subItem;
    const nextP2 = part2Keys.map((k) => {
      if (k.question === issue.question) {
        fromValue = formatPart2Display(k.statements?.[sub]);
        if (k.statements?.[sub] !== boolVal) {
          changed = true;
          return {
            ...k,
            statements: { ...k.statements, [sub]: boolVal },
          };
        }
      }
      return k;
    });
    return {
      part1Keys,
      part2Keys: nextP2,
      part3Keys,
      applied: changed,
      record: changed
        ? {
            part: 2,
            question: issue.question,
            subItem: sub,
            fromValue,
            toValue: formatPart2Display(boolVal),
            reason: issue.reason,
          }
        : undefined,
    };
  }

  if (issue.part === 3) {
    const clean = normalizePart3Answer(issue.suggestedValue);
    if (!clean) return { part1Keys, part2Keys, part3Keys, applied: false };
    let changed = false;
    let fromValue = issue.currentValue;
    const nextP3 = part3Keys.map((k) => {
      if (k.question === issue.question) {
        fromValue = k.correct || "(Trống)";
        if (!arePart3AnswersEquivalent(k.correct, clean) || k.correct !== clean) {
          changed = true;
          return { ...k, correct: clean };
        }
      }
      return k;
    });
    return {
      part1Keys,
      part2Keys,
      part3Keys: nextP3,
      applied: changed,
      record: changed
        ? { part: 3, question: issue.question, fromValue, toValue: clean, reason: issue.reason }
        : undefined,
    };
  }

  return { part1Keys, part2Keys, part3Keys, applied: false };
}

export function applyAllFixableIssuesToKeys(
  issues: AnswerAuditIssue[],
  part1Keys: Part1KeyItem[],
  part2Keys: Part2KeyItem[],
  part3Keys: Part3KeyItem[],
  onlyErrors = true
): {
  part1Keys: Part1KeyItem[];
  part2Keys: Part2KeyItem[];
  part3Keys: Part3KeyItem[];
  appliedRecords: AutoFixRecord[];
  remainingIssues: AnswerAuditIssue[];
} {
  let curP1 = part1Keys;
  let curP2 = part2Keys;
  let curP3 = part3Keys;
  const appliedRecords: AutoFixRecord[] = [];
  const remainingIssues: AnswerAuditIssue[] = [];

  for (const issue of issues) {
    const shouldFix = Boolean(issue.suggestedValue) && (!onlyErrors || issue.severity === "error");
    if (!shouldFix) {
      remainingIssues.push(issue);
      continue;
    }
    const res = applyAuditIssueToKeys(issue, curP1, curP2, curP3);
    curP1 = res.part1Keys;
    curP2 = res.part2Keys;
    curP3 = res.part3Keys;
    if (res.applied && res.record) {
      appliedRecords.push(res.record);
    } else if (!res.applied) {
      remainingIssues.push(issue);
    }
  }

  return {
    part1Keys: curP1,
    part2Keys: curP2,
    part3Keys: curP3,
    appliedRecords,
    remainingIssues,
  };
}

export function formatIssueSlotLabel(issue: {
  part: 1 | 2 | 3;
  question: number;
  subItem?: "a" | "b" | "c" | "d";
}): string {
  const partRoman = issue.part === 1 ? "Phần I" : issue.part === 2 ? "Phần II" : "Phần III";
  return issue.subItem
    ? `${partRoman} - Câu ${issue.question}${issue.subItem})`
    : `${partRoman} - Câu ${issue.question}`;
}

export function buildExtractOrSolveAnswersPrompt(params: {
  mode: "solve_exam" | "extract_key_file";
  examCode?: string;
  numPart1: number;
  numPart2: number;
  numPart3: number;
  examText?: string;
  answerKeyText?: string;
  hasExamPdf?: boolean;
}): string {
  const {
    mode,
    examCode = "101",
    numPart1,
    numPart2,
    numPart3,
    examText = "",
    answerKeyText = "",
    hasExamPdf = false,
  } = params;

  const structureRules = `QUY ĐỊNH BẮT BUỘC VỀ CẤU TRÚC & ĐÁNH SỐ (MỖI PHẦN LUÔN ĐÁNH SỐ ĐỘC LẬP TỪ 1 ĐẾN HẾT):
- Phần I (part1): Trắc nghiệm nhiều lựa chọn — ĐÚNG ${numPart1} câu, đánh số "question" từ 1 đến ${numPart1}. Trường "correct" CHỈ ĐƯỢC LÀ "A", "B", "C" hoặc "D". Nếu ${numPart1} = 0 thì trả về [].
- Phần II (part2): Trắc nghiệm Đúng/Sai — ĐÚNG ${numPart2} câu, đánh số "question" từ 1 đến ${numPart2} (TUYỆT ĐỐI KHÔNG đánh số nối tiếp kiểu Câu ${numPart1 + 1}). Mỗi câu có "statements": {"a": true/false, "b": true/false, "c": true/false, "d": true/false}. Nếu ${numPart2} = 0 thì trả về [].
- Phần III (part3): Trắc nghiệm Trả lời ngắn — ĐÚNG ${numPart3} câu, đánh số "question" từ 1 đến ${numPart3} (KHÔNG cộng dồn). Trường "correct" là chuỗi đáp số ngắn gọn chuẩn xác (VD: "25", "-3,5", "0.25", "2026"), không kèm đơn vị thừa. Nếu ${numPart3} = 0 thì trả về [].
- Trường "detectedCounts": Ghi lại số câu thực tế bạn quan sát thấy trong tệp theo từng phần {"part1": ..., "part2": ..., "part3": ...}.`;

  if (mode === "extract_key_file") {
    return `Bạn là chuyên gia khảo thí số hóa bảng đáp án với độ chính xác tuyệt đối 100%, KHÔNG ĐƯỢC PHÉP SAI LỆCH DÙ CHỈ 1 Ý.

NHIỆM VỤ: Đọc kỹ TỆP BẢNG ĐÁP ÁN CÓ SẴN được đính kèm${hasExamPdf ? " (và đối chiếu với tệp PDF đề thi nếu cần xác nhận ranh giới các phần)" : ""} để trích xuất chính xác 100% bảng đáp án cho **Mã đề: ${examCode}**.

NGUYÊN TẮC TRÍCH XUẤT BẢNG ĐÁP ÁN CHỐNG LỖI 100%:
1. XÁC ĐỊNH ĐÚNG CỘT/MỤC CỦA MÃ ĐỀ "${examCode}":
   - Nếu tệp bảng đáp án chứa nhiều mã đề (ví dụ: 101, 102, 103, 104 hoặc 1201, 1202... hoặc 0101, 0102...), BẮT BUỘC tìm ĐÚNG cột/bảng khớp với mã đề "${examCode}".
   - Nếu tệp bảng đáp án chỉ có 1 mã đề duy nhất (hoặc không ghi mã đề), trích xuất toàn bộ bảng đáp án duy nhất đó.
   - Ghi lại mã đề bạn đã khớp vào trường "matchedExamCode".
2. ÁNH XẠ CHUẨN XÁC KHÔNG LỆCH DÒNG / KHÔNG LỆCH CỘT:
   - Kiểm tra cẩn thận số thứ tự câu ở đầu hàng/cột để tuyệt đối không bị dịch lệch 1 hàng.
   - Phần I: Chỉ xuất 1 chữ cái in hoa "A", "B", "C" hoặc "D".
   - Phần II (Đúng/Sai): Hỗ trợ mọi kiểu trình bày: "Đ S Đ S", "ĐĐSS", "D S D S", "T F T F", "a-Đ, b-S, c-Đ, d-S", "a) Đúng, b) Sai...", bảng 4 cột a/b/c/d hoặc dấu tích ✓/✗.
     * ĐÚNG -> true ("Đ", "D", "T", "Đúng", "True", "✓")
     * SAI -> false ("S", "F", "Sai", "False", "✗")
   - Phần III (Trả lời ngắn): Giữ nguyên dấu âm "-" và dấu thập phân "," hoặc "." đúng như bảng đáp án. TUYỆT ĐỐI không làm mất dấu trừ hay chữ số 0.
3. Trong trường "work" của mỗi câu, ghi cực ngắn nguồn dòng/ô đã đọc (VD: "Mã ${examCode} - dòng Câu 1: B") để chống lệch hàng.

${structureRules}

${answerKeyText ? `NỘI DUNG VĂN BẢN / BẢNG TRÍCH XUẤT TỪ FILE BẢNG ĐÁP ÁN:\n${answerKeyText.slice(0, 35000)}` : ""}
${examText ? `\nVĂN BẢN ĐỀ THI ĐỐI CHIẾU (NẾU CẦN):\n${examText.slice(0, 12000)}` : ""}

CHỈ TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ (KHÔNG MARKDOWN, KHÔNG GIẢI THÍCH NGOÀI LỀ):
{
  "matchedExamCode": "${examCode}",
  "examPdfContainsAnswerKey": false,
  "detectedCounts": { "part1": ${numPart1}, "part2": ${numPart2}, "part3": ${numPart3} },
  "notes": "",
  "part1": [
    { "question": 1, "work": "Đọc từ cột Mã ${examCode}: A", "correct": "A" }
  ],
  "part2": [
    { "question": 1, "work": "a-Đ, b-S, c-Đ, d-S", "statements": { "a": true, "b": false, "c": true, "d": false } }
  ],
  "part3": [
    { "question": 1, "work": "Đọc đáp số: -3,5", "correct": "-3,5" }
  ]
}`;
  }

  return `Bạn là Giáo sư Toán học & Chuyên gia giải đề thi Tốt nghiệp THPT Quốc gia có độ chính xác 100%.

NHIỆM VỤ: Đọc thật kỹ tệp PDF đề thi đính kèm (Mã đề ${examCode}), GIẢI CHÍNH XÁC 100% TỪNG CÂU HỎI và xuất bảng đáp án hoàn chỉnh không sai sót.

QUY TRÌNH GIẢI CHUẨN XÁC TUYỆT ĐỐI (BẮT BUỘC TUÂN THỦ CHO MỌI CÂU):
1. KIỂM TRA XEM FILE PDF ĐỀ THI CÓ CHỨA SẴN BẢNG ĐÁP ÁN KHÔNG:
   - Nếu file PDF chỉ có đề thi (chuẩn): đặt "examPdfContainsAnswerKey": false và tự giải từng câu từ đầu.
   - Nếu file PDF vô tình có dính bảng đáp án ở cuối: đặt "examPdfContainsAnswerKey": true, nhưng VẪN TỰ GIẢI ĐỐI CHIẾU để đảm bảo đáp án chính xác 100%.
2. BẮT BUỘC GIẢI TRONG TRƯỜNG "work" TRƯỚC KHI CHỐT ĐÁP ÁN:
   - Phần I (Trắc nghiệm 4 lựa chọn): Trong "work", ghi ngắn gọn phép tính/suy luận cốt lõi -> ra kết quả cụ thể -> đối chiếu CHÍNH XÁC kết quả đó nằm ở phương án A, B, C hay D (TUYỆT ĐỐI KHÔNG nhầm giữa giá trị kết quả với chữ cái phương án, đọc kỹ từ phủ định "KHÔNG đúng", "SAI", "mệnh đề sai"). Sau đó mới ghi chữ cái vào "correct".
   - Phần II (Trắc nghiệm Đúng/Sai): Với MỖI câu, kiểm tra ĐỘC LẬP từng ý a), b), c), d) trong "work" (chú ý bẫy dấu âm/dương, điều kiện xác định, dấu < với <=, khoảng đồng biến/nghịch biến, từ khóa "luôn", "duy nhất", "không có"). Sau đó mới chốt boolean true/false trong "statements".
   - Phần III (Trả lời ngắn): Trong "work", giải ra biểu thức chính xác -> tính số thập phân chính xác -> KIỂM TRA KỸ YÊU CẦU LÀM TRÒN của đề (làm tròn đến hàng phần mười, hàng phần trăm, hàng đơn vị, hay kết quả nguyên) và dấu âm "-". Sau đó mới ghi chuỗi số sạch vào "correct".
3. QUAN SÁT KỸ HÌNH VẼ, ĐỒ THỊ, BẢNG BIẾN THIÊN TRONG PDF:
   - Đọc trực tiếp tọa độ điểm đi qua, tiệm cận, điểm cực trị, dấu đạo hàm, hình vẽ hình học từ các trang PDF đính kèm.

${structureRules}

${examText ? `VĂN BẢN TRÍCH XUẤT HỖ TRỢ TỪ FILE PDF ĐỀ THI:\n${examText.slice(0, 28000)}` : ""}

CHỈ TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ (KHÔNG MARKDOWN, KHÔNG VĂN BẢN THỪA):
{
  "matchedExamCode": "${examCode}",
  "examPdfContainsAnswerKey": false,
  "detectedCounts": { "part1": ${numPart1}, "part2": ${numPart2}, "part3": ${numPart3} },
  "notes": "",
  "part1": [
    { "question": 1, "work": "f'(x)=2x-2=0 => x=1, chọn B", "correct": "B" }
  ],
  "part2": [
    { "question": 1, "work": "a) f(0)=1 Đ; b) cực tiểu tại x=2 S; c) đồng biến (0;2) Đ; d) max=5 S", "statements": { "a": true, "b": false, "c": true, "d": false } }
  ],
  "part3": [
    { "question": 1, "work": "V = 1/3 * 6 * 12 = 24", "correct": "24" }
  ]
}`;
}

export function buildVerifyPdfAnswersPrompt(params: {
  examCode?: string;
  part1Keys: Part1KeyItem[];
  part2Keys: Part2KeyItem[];
  part3Keys: Part3KeyItem[];
  hasExamPdf: boolean;
  hasAnswerKeyFile: boolean;
  examText?: string;
  answerKeyText?: string;
}): string {
  const {
    examCode = "101",
    part1Keys,
    part2Keys,
    part3Keys,
    hasExamPdf,
    hasAnswerKeyFile,
    examText = "",
    answerKeyText = "",
  } = params;

  const currentTableJson = JSON.stringify(
    {
      part1: part1Keys.map((k) => ({ question: k.question, correct: k.correct || "" })),
      part2: part2Keys.map((k) => ({
        question: k.question,
        statements: {
          a: k.statements?.a === true ? "Đ" : k.statements?.a === false ? "S" : "",
          b: k.statements?.b === true ? "Đ" : k.statements?.b === false ? "S" : "",
          c: k.statements?.c === true ? "Đ" : k.statements?.c === false ? "S" : "",
          d: k.statements?.d === true ? "Đ" : k.statements?.d === false ? "S" : "",
        },
      })),
      part3: part3Keys.map((k) => ({ question: k.question, correct: k.correct || "" })),
    },
    null,
    2
  );

  const taskInstruction = hasAnswerKeyFile
    ? `CHẾ ĐỘ RÀ SOÁT CHÉO VỚI FILE BẢNG ĐÁP ÁN CÓ SẴN (Mã đề: ${examCode}):
1. Đọc lại từng hàng, từng cột của FILE BẢNG ĐÁP ÁN ĐÍNH KÈM ứng với đúng Mã đề "${examCode}".
2. So khớp TỪNG CÂU MỘT của BẢNG ĐÁP ÁN HIỆN TẠI bên dưới với FILE BẢNG ĐÁP ÁN GỐC:
   - Kiểm tra lỗi lệch dòng, lệch cột mã đề, lỗi đảo Đ/S ở từng ý a, b, c, d của Phần II, lỗi thiếu dấu âm "-" hoặc nhầm chữ số ở Phần III, lỗi ô bị bỏ trống.
   - ${hasExamPdf ? "Nếu có tệp PDF đề thi đi kèm, đồng thời đối chiếu nhanh số thứ tự các phần để đảm bảo không bị đánh số sai." : ""}
3. Nếu BẢNG ĐÁP ÁN HIỆN TẠI sai khác so với file bảng đáp án gốc (hoặc bị trống), PHẢI báo lỗi với "severity": "error", "category": "mismatch_key_file" và ghi chính xác "suggestedValue".`
    : `CHẾ ĐỘ GIÁM KHẢO PHẢN BIỆN ĐỘC LẬP (GIẢI KIỂM TRA LẠI 100% TỪ FILE PDF ĐỀ THI — Mã đề: ${examCode}):
1. Bạn đóng vai GIÁM KHẢO PHẢN BIỆN ĐỘC LẬP — TUYỆT ĐỐI KHÔNG ĐƯỢC HÙA THEO hay tin mặc định vào BẢNG ĐÁP ÁN HIỆN TẠI bên dưới!
2. Hãy tự giải lại độc lập TỪNG CÂU trong tệp PDF đề thi đính kèm:
   - Phần I (${part1Keys.length} câu, đánh số 1..${part1Keys.length}): Kiểm tra lại phép tính, điều kiện xác định, câu hỏi phủ định ("không", "sai"), đồ thị/bảng biến thiên, và đối chiếu chữ cái phương án A/B/C/D.
   - Phần II (${part2Keys.length} câu, đánh số 1..${part2Keys.length}): Kiểm tra lại ĐỘC LẬP từng mệnh đề a), b), c), d) xem Đúng ("Đ") hay Sai ("S"). Chú ý mọi bẫy dấu, điều kiện nghiệm, cực trị, hình học tọa độ Oxyz, xác suất có điều kiện.
   - Phần III (${part3Keys.length} câu, đánh số 1..${part3Keys.length}): Tính toán lại kết quả cuối cùng, kiểm tra kỹ dấu âm "-", quy tắc làm tròn đề yêu cầu (hàng phần mười/phần trăm/đơn vị).
3. CHỈ báo vào mảng "issues" những câu/ý mà bạn CHẮC CHẮN tìm thấy sai sót (hoặc bị bỏ trống, hoặc hình/đề bị mờ không chắc chắn):
   - Sai chắc chắn hoặc bị bỏ trống -> "severity": "error", "category": "wrong_answer" (hoặc "missing"), điền "suggestedValue" chuẩn xác:
     * Phần I: "A" | "B" | "C" | "D"
     * Phần II: "Đ" hoặc "S" (và BẮT BUỘC điền "subItem": "a" | "b" | "c" | "d")
     * Phần III: chuỗi số sạch (VD: "12.5", "-4", "2026")
   - Đề bị mờ/cắt hình cần GV nhìn lại -> "severity": "warning", "category": "ambiguous".
4. Nếu một câu/ý trong bảng hiện tại ĐÃ ĐÚNG 100%, KHÔNG ĐƯA vào mảng "issues". Nếu toàn bộ bảng đáp án ĐÚNG 100%, trả về "verifiedClean": true và "issues": [].`;

  return `Bạn là Hội đồng Thẩm định Đáp án Đề thi Chuyên nghiệp (Zero-Error Verification Engine).
Mục tiêu tối thượng: Đưa tỷ lệ sai sót đáp án trước khi xuất bản đề online về ĐÚNG 0%.

${taskInstruction}

QUY TẮC ĐÁNH SỐ BẮT BUỘC:
- Trường "part" chỉ nhận 1, 2 hoặc 3.
- Trường "question" LUÔN là số thứ tự 1-based TRONG PHẦN ĐÓ (Phần I: 1..${part1Keys.length}, Phần II: 1..${part2Keys.length}, Phần III: 1..${part3Keys.length}).
- Với Phần II, BẮT BUỘC có "subItem" thuộc {"a","b","c","d"} và "suggestedValue" là "Đ" hoặc "S".
- Với mỗi mục lỗi trong "issues", viết "reason" ngắn gọn, rõ ràng, chứng minh cụ thể bằng phép tính để giáo viên kiểm chứng ngay trong 3 giây.
- Đặt "examPdfContainsAnswerKey": true nếu phát hiện file PDF đề thi vô tình có kèm sẵn bảng đáp án bên trong.

BẢNG ĐÁP ÁN HIỆN TẠI CẦN RÀ SOÁT (Mã đề ${examCode}):
${currentTableJson}

${answerKeyText ? `NỘI DUNG FILE BẢNG ĐÁP ÁN GỐC:\n${answerKeyText.slice(0, 35000)}` : ""}
${examText ? `\nVĂN BẢN TRÍCH XUẤT TỪ FILE PDF ĐỀ THI:\n${examText.slice(0, 26000)}` : ""}

CHỈ TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ (KHÔNG MARKDOWN, KHÔNG VĂN BẢN NGOÀI JSON):
{
  "verifiedClean": true,
  "examPdfContainsAnswerKey": false,
  "summary": "Đã rà soát chéo toàn bộ bảng đáp án — chính xác 100%, không phát hiện sai sót.",
  "issues": [
    {
      "part": 1,
      "question": 5,
      "severity": "error",
      "category": "wrong_answer",
      "currentValue": "A",
      "suggestedValue": "C",
      "reason": "Giải độc lập: f'(x) = 3x^2 - 3 = 0 => x = -1 cho giá trị cực đại y(-1) = 4, khớp phương án C."
    }
  ]
}`;
}
