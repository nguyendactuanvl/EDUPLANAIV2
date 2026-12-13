// ============================================================================
// ISOLATED FRONTEND SHUFFLER FOR 09 PROVINCIAL EXAM TEMPLATES (2026-2027)
// Zero API cost — deterministic/seeded Fisher-Yates shuffler generating 04 exam
// codes with smart MC option locking, optional TF a-b-c-d lock, renumbered
// solutions, and consolidated 4-code quick-grading answer keys.
// ============================================================================

export interface ProvincialMCQuestion {
  id: string;
  codeLabel: string; // e.g., "C1", "I.1"
  level: "NB" | "TH" | "VD";
  competencyCode?: string; // e.g., "TD1.3" (Cà Mau)
  unitTitle?: string;
  stem: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  solution: string;
}

export interface ProvincialTFStatement {
  key: "a" | "b" | "c" | "d";
  level: "NB" | "TH" | "VD";
  competencyCode?: string;
  text: string;
  isTrue: boolean;
  solution: string;
}

export interface ProvincialTFQuestion {
  id: string;
  codeLabel: string; // e.g., "Câu 1", "II.1"
  unitTitle?: string;
  stem: string;
  statements: ProvincialTFStatement[];
}

export interface ProvincialSAQuestion {
  id: string;
  codeLabel: string; // e.g., "C1", "III.1"
  level: "NB" | "TH" | "VD";
  competencyCode?: string;
  unitTitle?: string;
  stem: string;
  answer: string;
  solution: string;
}

export interface ProvincialEssayQuestion {
  id: string;
  codeLabel: string; // e.g., "TL1", "Câu 1 (1a, 1b)"
  level: "NB" | "TH" | "VD";
  points: number;
  unitTitle?: string;
  stem: string;
  solution: string;
}

export interface ProvincialExamData {
  templateId: string;
  generatedAt: string;
  mc: ProvincialMCQuestion[];
  tf: ProvincialTFQuestion[];
  sa: ProvincialSAQuestion[];
  essay: ProvincialEssayQuestion[];
}

export interface ProvincialShuffleOptions {
  examCodes: [string, string, string, string];
  keepTFStatementsOrder: boolean;
  seedOffset?: number;
}

export interface ShuffledProvincialExam {
  code: string;
  mc: Array<ProvincialMCQuestion & { displayNumber: number; answerLetter: "A" | "B" | "C" | "D" }>;
  tf: Array<ProvincialTFQuestion & { displayNumber: number; answerSummary: string }>;
  sa: Array<ProvincialSAQuestion & { displayNumber: number }>;
  essay: Array<ProvincialEssayQuestion & { displayNumber: number }>;
}

const OPTION_LETTERS: Array<"A" | "B" | "C" | "D"> = ["A", "B", "C", "D"];
const TF_KEYS: Array<"a" | "b" | "c" | "d"> = ["a", "b", "c", "d"];

// Mulberry32 seeded PRNG for reproducible & evenly distributed shuffles
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function fisherYates<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Avoid shuffling options when any option references another option letter
 * or uses "Cả A và B đều đúng", "Tất cả đều đúng", "Không có phương án nào đúng", etc.
 */
export function hasLockedReferenceOption(options: string[]): boolean {
  const lockPattern =
    /(cả\s+[a-d]\s*(và|,|&)\s*[a-d]|cả\s+hai|cả\s+ba|tất\s+cả\s+(các\s+)?(phương\s+án|đáp\s+án|ý|câu)|không\s+có\s+(phương\s+án|đáp\s+án)|đáp\s+án\s+[a-d]\s+và\s+[a-d]|cả\s+[a-d]\s*,\s*[a-d]\s*,\s*[a-d])/i;
  return options.some((opt) => lockPattern.test(opt || ""));
}

/**
 * Strip leading "A. ", "B) ", etc. from option text if AI accidentally included them.
 */
export function stripOptionPrefix(opt: string): string {
  return (opt || "").trim().replace(/^[A-Da-d]\s*[.):]\s+/, "").trim();
}

export function shuffleSingleProvincialExam(
  baseExam: ProvincialExamData,
  examCode: string,
  keepTFStatementsOrder: boolean,
  seedOffset = 0
): ShuffledProvincialExam {
  const seed = hashString(`${baseExam.templateId}::${examCode}::${seedOffset}`);
  const rng = createSeededRng(seed);

  // 1. Shuffle MC questions & options (respecting locked reference options)
  const shuffledMcRaw = fisherYates(baseExam.mc, rng);
  const mc = shuffledMcRaw.map((q, idx) => {
    const cleanOpts = q.options.map(stripOptionPrefix) as [string, string, string, string];
    const shouldLockOpts = hasLockedReferenceOption(cleanOpts);

    if (shouldLockOpts) {
      const safeIdx = (q.correctIndex >= 0 && q.correctIndex <= 3 ? q.correctIndex : 0) as
        | 0
        | 1
        | 2
        | 3;
      return {
        ...q,
        options: cleanOpts,
        correctIndex: safeIdx,
        displayNumber: idx + 1,
        answerLetter: OPTION_LETTERS[safeIdx],
      };
    }

    const indexed = cleanOpts.map((text, origIdx) => ({
      text,
      isCorrect: origIdx === q.correctIndex,
    }));
    const perm = fisherYates(indexed, rng);
    const newCorrectIdx = Math.max(
      0,
      perm.findIndex((item) => item.isCorrect)
    ) as 0 | 1 | 2 | 3;

    return {
      ...q,
      options: [perm[0].text, perm[1].text, perm[2].text, perm[3].text] as [
        string,
        string,
        string,
        string,
      ],
      correctIndex: newCorrectIdx,
      displayNumber: idx + 1,
      answerLetter: OPTION_LETTERS[newCorrectIdx],
    };
  });

  // 2. Shuffle TF question order (and optionally statements a-b-c-d)
  const shuffledTfRaw = fisherYates(baseExam.tf, rng);
  const tf = shuffledTfRaw.map((q, idx) => {
    const stmts = keepTFStatementsOrder
      ? q.statements.map((s, sIdx) => ({ ...s, key: TF_KEYS[sIdx] || s.key }))
      : fisherYates(q.statements, rng).map((s, sIdx) => ({
          ...s,
          key: TF_KEYS[sIdx] || s.key,
        }));

    const answerSummary = stmts
      .map((s) => `${s.key}) ${s.isTrue ? "Đ" : "S"}`)
      .join(" – ");

    return {
      ...q,
      statements: stmts,
      displayNumber: idx + 1,
      answerSummary,
    };
  });

  // 3. Shuffle SA question order
  const shuffledSaRaw = fisherYates(baseExam.sa, rng);
  const sa = shuffledSaRaw.map((q, idx) => ({
    ...q,
    displayNumber: idx + 1,
  }));

  // 4. Keep Essay order unchanged (per provincial rules)
  const essay = baseExam.essay.map((q, idx) => ({
    ...q,
    displayNumber: idx + 1,
  }));

  return {
    code: examCode,
    mc,
    tf,
    sa,
    essay,
  };
}

export function generateFourShuffledExams(
  baseExam: ProvincialExamData,
  options: ProvincialShuffleOptions
): ShuffledProvincialExam[] {
  const offset = options.seedOffset ?? 0;
  return options.examCodes.map((code, idx) =>
    shuffleSingleProvincialExam(
      baseExam,
      code.trim() || String(101 + idx),
      options.keepTFStatementsOrder,
      offset + idx * 997
    )
  );
}
