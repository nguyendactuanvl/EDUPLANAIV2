export type Part2LadderMode = "standard" | "linear" | "custom";

export interface ExamScoringConfig {
  part1DefaultPoints: number;
  part2DefaultPoints: number;
  part2LadderMode: Part2LadderMode;
  part2CustomTiers: [number, number, number, number];
  part3DefaultPoints: number;
}

export interface Part1KeyItem {
  question: number;
  correct: "A" | "B" | "C" | "D" | "";
  points?: number;
}

export interface Part2KeyItem {
  question: number;
  statements: {
    a: boolean | null;
    b: boolean | null;
    c: boolean | null;
    d: boolean | null;
  };
  points?: number;
}

export interface Part3KeyItem {
  question: number;
  correct: string;
  points?: number;
}

export const DEFAULT_SCORING_CONFIG: ExamScoringConfig = {
  part1DefaultPoints: 0.25,
  part2DefaultPoints: 1.0,
  part2LadderMode: "standard",
  part2CustomTiers: [0.1, 0.25, 0.5, 1.0],
  part3DefaultPoints: 0.5,
};

const STANDARD_PART2_RATIOS: [number, number, number, number] = [0.1, 0.25, 0.5, 1.0];
const LINEAR_PART2_RATIOS: [number, number, number, number] = [0.25, 0.5, 0.75, 1.0];

export function roundScore(value: number, decimals = 4): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatScore(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = roundScore(value, maxDecimals);
  // Keep up to maxDecimals, trimming trailing zeros unless integer formatting is requested
  return Number(rounded.toFixed(maxDecimals)).toString();
}

export function parseNonNegativeNumber(raw: string | number, fallback: number): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? roundScore(raw) : fallback;
  }
  const normalized = String(raw ?? "").trim().replace(",", ".");
  if (normalized === "") return 0;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return roundScore(parsed);
}

export function normalizeScoringConfig(raw?: Partial<ExamScoringConfig> | null): ExamScoringConfig {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_SCORING_CONFIG,
      part2CustomTiers: [...DEFAULT_SCORING_CONFIG.part2CustomTiers] as [number, number, number, number],
    };
  }

  const mode: Part2LadderMode =
    raw.part2LadderMode === "linear" || raw.part2LadderMode === "custom"
      ? raw.part2LadderMode
      : "standard";

  const part2Default = parseNonNegativeNumber(
    raw.part2DefaultPoints ?? DEFAULT_SCORING_CONFIG.part2DefaultPoints,
    DEFAULT_SCORING_CONFIG.part2DefaultPoints
  );

  const rawTiers = Array.isArray(raw.part2CustomTiers) && raw.part2CustomTiers.length === 4
    ? raw.part2CustomTiers
    : DEFAULT_SCORING_CONFIG.part2CustomTiers;

  const tiers: [number, number, number, number] = [
    parseNonNegativeNumber(rawTiers[0], roundScore(part2Default * 0.1)),
    parseNonNegativeNumber(rawTiers[1], roundScore(part2Default * 0.25)),
    parseNonNegativeNumber(rawTiers[2], roundScore(part2Default * 0.5)),
    parseNonNegativeNumber(rawTiers[3], part2Default),
  ];

  return {
    part1DefaultPoints: parseNonNegativeNumber(
      raw.part1DefaultPoints ?? DEFAULT_SCORING_CONFIG.part1DefaultPoints,
      DEFAULT_SCORING_CONFIG.part1DefaultPoints
    ),
    part2DefaultPoints: part2Default,
    part2LadderMode: mode,
    part2CustomTiers: tiers,
    part3DefaultPoints: parseNonNegativeNumber(
      raw.part3DefaultPoints ?? DEFAULT_SCORING_CONFIG.part3DefaultPoints,
      DEFAULT_SCORING_CONFIG.part3DefaultPoints
    ),
  };
}

export function getQuestionPoints(
  item: { points?: number } | undefined | null,
  defaultPoints: number
): number {
  if (item && typeof item.points === "number" && Number.isFinite(item.points) && item.points >= 0) {
    return roundScore(item.points);
  }
  return roundScore(Math.max(0, Number.isFinite(defaultPoints) ? defaultPoints : 0));
}

export function getPart2LadderPoints(
  questionMaxPoints: number,
  config: ExamScoringConfig
): [number, number, number, number] {
  const safeMax = Math.max(0, Number.isFinite(questionMaxPoints) ? questionMaxPoints : 0);

  if (config.part2LadderMode === "linear") {
    return [
      roundScore(safeMax * LINEAR_PART2_RATIOS[0]),
      roundScore(safeMax * LINEAR_PART2_RATIOS[1]),
      roundScore(safeMax * LINEAR_PART2_RATIOS[2]),
      roundScore(safeMax * LINEAR_PART2_RATIOS[3]),
    ];
  }

  if (config.part2LadderMode === "custom") {
    const baseDefault = config.part2DefaultPoints;
    const scale =
      baseDefault > 0 && Math.abs(safeMax - baseDefault) > 1e-6
        ? safeMax / baseDefault
        : 1;
    return [
      roundScore(config.part2CustomTiers[0] * scale),
      roundScore(config.part2CustomTiers[1] * scale),
      roundScore(config.part2CustomTiers[2] * scale),
      roundScore(config.part2CustomTiers[3] * scale),
    ];
  }

  return [
    roundScore(safeMax * STANDARD_PART2_RATIOS[0]),
    roundScore(safeMax * STANDARD_PART2_RATIOS[1]),
    roundScore(safeMax * STANDARD_PART2_RATIOS[2]),
    roundScore(safeMax * STANDARD_PART2_RATIOS[3]),
  ];
}

export function computePart2QuestionScore(
  correctCount: number,
  questionMaxPoints: number,
  config: ExamScoringConfig
): number {
  if (correctCount <= 0) return 0;
  const tiers = getPart2LadderPoints(questionMaxPoints, config);
  const idx = Math.min(4, Math.max(1, Math.floor(correctCount))) - 1;
  return tiers[idx];
}

export function formatPart2LadderSummary(
  questionMaxPoints: number,
  config: ExamScoringConfig
): string {
  const tiers = getPart2LadderPoints(questionMaxPoints, config);
  return tiers.map((t) => formatScore(t, 3)).join(" - ") + "đ";
}

export interface ExamMaxScores {
  maxPart1: number;
  maxPart2: number;
  maxPart3: number;
  maxTotal: number;
}

export function computeExamMaxScores(
  part1Keys: Part1KeyItem[],
  part2Keys: Part2KeyItem[],
  part3Keys: Part3KeyItem[],
  config: ExamScoringConfig
): ExamMaxScores {
  const maxPart1 = roundScore(
    part1Keys.reduce((sum, item) => sum + getQuestionPoints(item, config.part1DefaultPoints), 0),
    2
  );
  const maxPart2 = roundScore(
    part2Keys.reduce((sum, item) => {
      const qMax = getQuestionPoints(item, config.part2DefaultPoints);
      const maxForQuestion =
        config.part2LadderMode === "custom"
          ? getPart2LadderPoints(qMax, config)[3]
          : qMax;
      return sum + maxForQuestion;
    }, 0),
    2
  );
  const maxPart3 = roundScore(
    part3Keys.reduce((sum, item) => sum + getQuestionPoints(item, config.part3DefaultPoints), 0),
    2
  );
  const maxTotal = roundScore(maxPart1 + maxPart2 + maxPart3, 2);

  return { maxPart1, maxPart2, maxPart3, maxTotal };
}

function isShortAnswerMatch(correctRaw: string, studentRaw: string): boolean {
  const normCorrect = String(correctRaw || "").trim().toLowerCase().replace(/,/g, ".");
  const normStudent = String(studentRaw || "").trim().toLowerCase().replace(/,/g, ".");
  if (!normCorrect || !normStudent) return false;
  if (normCorrect === normStudent) return true;
  // Also allow equivalent pure numeric values such as "0.5" and "0.50" or "+2" and "2"
  const numCorrect = Number(normCorrect);
  const numStudent = Number(normStudent);
  if (
    Number.isFinite(numCorrect) &&
    Number.isFinite(numStudent) &&
    /^[+-]?\d+(\.\d+)?$/.test(normCorrect) &&
    /^[+-]?\d+(\.\d+)?$/.test(normStudent)
  ) {
    return Math.abs(numCorrect - numStudent) < 1e-9;
  }
  return false;
}

export function gradePdfExam(
  part1Keys: Part1KeyItem[],
  part2Keys: Part2KeyItem[],
  part3Keys: Part3KeyItem[],
  studentPart1: Record<number, string>,
  studentPart2: Record<number, { a: boolean | null; b: boolean | null; c: boolean | null; d: boolean | null }>,
  studentPart3: Record<number, string>,
  rawConfig?: Partial<ExamScoringConfig> | null
) {
  const config = normalizeScoringConfig(rawConfig);
  const maxScores = computeExamMaxScores(part1Keys, part2Keys, part3Keys, config);

  let part1Score = 0;
  let part2Score = 0;
  let part3Score = 0;

  const details: {
    part1: Record<number, any>;
    part2: Record<number, any>;
    part3: Record<number, any>;
  } = {
    part1: {},
    part2: {},
    part3: {},
  };

  part1Keys.forEach((key) => {
    const qNum = key.question;
    const correct = key.correct;
    const studentAns = studentPart1[qNum] || "";
    const isCorrect = correct !== "" && studentAns === correct;
    const maxPoints = getQuestionPoints(key, config.part1DefaultPoints);
    const earnedPoints = isCorrect ? maxPoints : 0;

    part1Score += earnedPoints;
    details.part1[qNum] = {
      correct,
      student: studentAns,
      isCorrect,
      points: roundScore(earnedPoints, 3),
      maxPoints: roundScore(maxPoints, 3),
    };
  });

  part2Keys.forEach((key) => {
    const qNum = key.question;
    const correctStmts = key.statements;
    const studentStmts = studentPart2[qNum] || { a: null, b: null, c: null, d: null };

    let correctCount = 0;
    const subDetails: Record<string, any> = {};

    (["a", "b", "c", "d"] as const).forEach((letter) => {
      const keyVal = correctStmts[letter];
      const studVal = studentStmts[letter] ?? null;
      const isSubCorrect = keyVal !== null && studVal !== null && keyVal === studVal;

      if (isSubCorrect) correctCount++;
      subDetails[letter] = {
        correct: keyVal,
        student: studVal,
        isCorrect: isSubCorrect,
      };
    });

    const qMaxPoints = getQuestionPoints(key, config.part2DefaultPoints);
    const pointsAwarded = computePart2QuestionScore(correctCount, qMaxPoints, config);
    const maxPoints =
      config.part2LadderMode === "custom"
        ? getPart2LadderPoints(qMaxPoints, config)[3]
        : qMaxPoints;

    part2Score += pointsAwarded;
    details.part2[qNum] = {
      correctCount,
      points: roundScore(pointsAwarded, 3),
      maxPoints: roundScore(maxPoints, 3),
      subDetails,
    };
  });

  part3Keys.forEach((key) => {
    const qNum = key.question;
    const isCorrect = isShortAnswerMatch(key.correct, studentPart3[qNum] || "");
    const maxPoints = getQuestionPoints(key, config.part3DefaultPoints);
    const earnedPoints = isCorrect ? maxPoints : 0;

    part3Score += earnedPoints;
    details.part3[qNum] = {
      correct: key.correct,
      student: studentPart3[qNum] || "",
      isCorrect,
      points: roundScore(earnedPoints, 3),
      maxPoints: roundScore(maxPoints, 3),
    };
  });

  const roundedP1 = roundScore(part1Score, 2);
  const roundedP2 = roundScore(part2Score, 2);
  const roundedP3 = roundScore(part3Score, 2);
  const totalScore = roundScore(part1Score + part2Score + part3Score, 2);

  return {
    totalScore,
    maxTotalScore: maxScores.maxTotal,
    scorePart1: roundedP1,
    maxPart1: maxScores.maxPart1,
    scorePart2: roundedP2,
    maxPart2: maxScores.maxPart2,
    scorePart3: roundedP3,
    maxPart3: maxScores.maxPart3,
    details,
  };
}
