import type { ProvincialExamTemplate } from "../data/provincialExamTemplates2026";
import {
  ProvincialExamData,
  ProvincialMCQuestion,
  ProvincialTFQuestion,
  ProvincialSAQuestion,
  ProvincialEssayQuestion,
  stripOptionPrefix,
} from "./provincialExamShuffler";

export type ProvincialPartKey = "mc" | "tf" | "sa" | "essay";

export interface DifficultyBoostConfig {
  enabled: boolean;
  increasePercent: number; // 5..80, presets: 10, 15, 20, 30, 40, 50
  targetParts: ProvincialPartKey[];
  specificItems: string[]; // Canonical tokens: "mc:10", "tf:1:c", "tf:1:d", "sa:4", "essay:1"
  customSpecificText: string; // Flexible teacher free-text e.g. "P.I câu 10, 11; P.II câu 2c, 2d; P.III câu 4"
}

export const DIFFICULTY_BOOST_PRESETS = [10, 15, 20, 30, 40, 50] as const;

export const PART_SHORT_LABELS: Record<ProvincialPartKey, string> = {
  mc: "Phần I (TN 4 PA)",
  tf: "Phần II (Đúng/Sai)",
  sa: "Phần III (Trả lời ngắn)",
  essay: "Phần IV (Tự luận)",
};

export interface AvailableTemplatePartInfo {
  key: ProvincialPartKey;
  label: string;
  questionCount: number;
  itemCount: number;
}

export function getAvailableTemplateParts(
  template: ProvincialExamTemplate,
  resolvedEssayCount?: number
): AvailableTemplatePartInfo[] {
  const result: AvailableTemplatePartInfo[] = [];
  const mcPart = template.parts.find((p) => p.key === "mc");
  const tfPart = template.parts.find((p) => p.key === "tf");
  const saPart = template.parts.find((p) => p.key === "sa");
  const essayPart = template.parts.find((p) => p.key === "essay");

  if (mcPart && mcPart.questionCount > 0) {
    result.push({
      key: "mc",
      label: PART_SHORT_LABELS.mc,
      questionCount: mcPart.questionCount,
      itemCount: mcPart.itemCount,
    });
  }
  if (template.hasTF && tfPart && tfPart.questionCount > 0) {
    result.push({
      key: "tf",
      label: PART_SHORT_LABELS.tf,
      questionCount: tfPart.questionCount,
      itemCount: tfPart.itemCount,
    });
  }
  if (template.hasSA && saPart && saPart.questionCount > 0) {
    result.push({
      key: "sa",
      label: PART_SHORT_LABELS.sa,
      questionCount: saPart.questionCount,
      itemCount: saPart.itemCount,
    });
  }
  const finalEssayCount =
    typeof resolvedEssayCount === "number"
      ? resolvedEssayCount
      : essayPart?.questionCount ?? 0;
  if (template.hasEssay && finalEssayCount > 0) {
    result.push({
      key: "essay",
      label: PART_SHORT_LABELS.essay,
      questionCount: finalEssayCount,
      itemCount: essayPart ? Math.max(finalEssayCount, essayPart.itemCount) : finalEssayCount,
    });
  }
  return result;
}

export function createDefaultDifficultyBoostConfig(
  template: ProvincialExamTemplate,
  resolvedEssayCount?: number
): DifficultyBoostConfig {
  const parts = getAvailableTemplateParts(template, resolvedEssayCount).map((p) => p.key);
  return {
    enabled: false,
    increasePercent: 20,
    targetParts: parts,
    specificItems: [],
    customSpecificText: "",
  };
}

export function formatSpecificTokenLabel(token: string): string {
  const parts = token.split(":");
  const kind = parts[0] as ProvincialPartKey;
  const qNum = parts[1];
  const sub = parts[2];
  if (kind === "mc") return `P.I - Câu ${qNum}`;
  if (kind === "tf") return sub ? `P.II - Câu ${qNum}${sub})` : `P.II - Câu ${qNum}`;
  if (kind === "sa") return `P.III - Câu ${qNum}`;
  if (kind === "essay") return `P.IV - Bài ${qNum}`;
  return token;
}

export interface DifficultyBoostSummary {
  totalTemplateItems: number;
  scopedItemsCount: number;
  estimatedUpgradedItems: number;
  hasSpecificSelection: boolean;
  tierLabel: string;
  scopeSummaryText: string;
}

export function computeDifficultyBoostSummary(
  template: ProvincialExamTemplate,
  config: DifficultyBoostConfig,
  resolvedEssayCount?: number
): DifficultyBoostSummary {
  const availableParts = getAvailableTemplateParts(template, resolvedEssayCount);
  const totalTemplateItems = availableParts.reduce((s, p) => s + p.itemCount, 0);
  const activeParts = availableParts.filter((p) => config.targetParts.includes(p.key));
  const scopedItemsCount =
    activeParts.length > 0
      ? activeParts.reduce((s, p) => s + p.itemCount, 0)
      : totalTemplateItems;

  const pct = Math.min(80, Math.max(5, Math.round(config.increasePercent || 20)));
  const hasSpecificSelection =
    config.specificItems.length > 0 || config.customSpecificText.trim().length > 0;

  const estimatedUpgradedItems = hasSpecificSelection
    ? Math.max(1, config.specificItems.length || 1)
    : Math.max(1, Math.round((scopedItemsCount * pct) / 100));

  let tierLabel = "Khá – Giỏi (nâng mức phân hóa)";
  if (pct <= 15) {
    tierLabel = "Khá (tăng nhẹ độ phân hóa)";
  } else if (pct <= 35) {
    tierLabel = "Khá – Giỏi (tăng rõ mức Vận dụng)";
  } else {
    tierLabel = "Giỏi – Mũi nhọn (phân hóa cao, Vận dụng cao)";
  }

  let scopeSummaryText = "";
  if (hasSpecificSelection) {
    const pieces: string[] = [];
    if (config.specificItems.length > 0) {
      pieces.push(
        config.specificItems.length <= 5
          ? config.specificItems.map(formatSpecificTokenLabel).join(", ")
          : `${config.specificItems.length} câu/ý đã chọn`
      );
    }
    if (config.customSpecificText.trim()) {
      pieces.push(`"${config.customSpecificText.trim()}"`);
    }
    scopeSummaryText = `Câu/ý cụ thể: ${pieces.join(" + ")}`;
  } else if (activeParts.length === availableParts.length || activeParts.length === 0) {
    scopeSummaryText = `Toàn đề (${activeParts.map((p) => p.label.split(" ")[0] + " " + p.label.split(" ")[1]).join(", ")})`;
  } else {
    scopeSummaryText = activeParts.map((p) => p.label).join(", ");
  }

  return {
    totalTemplateItems,
    scopedItemsCount,
    estimatedUpgradedItems,
    hasSpecificSelection,
    tierLabel,
    scopeSummaryText,
  };
}

function describeDifficultyTierInstructions(pct: number): string {
  if (pct <= 15) {
    return `Mức tăng +${pct}% (HS Khá): Nâng nhẹ chiều sâu tư duy và kỹ thuật biến đổi (thêm 1 bước suy luận, gài bẫy chống bấm máy tính cơ bản, nâng một số câu/ý từ Nhận biết lên Thông hiểu hoặc từ Thông hiểu lên Vận dụng nhẹ).`;
  }
  if (pct <= 35) {
    return `Mức tăng +${pct}% (HS Khá – Giỏi): Nâng rõ rệt độ khó tư duy theo chuẩn phân hóa HS Khá – Giỏi — tăng tỉ trọng bài toán chứa tham số, hàm hợp, đồ thị/bảng biến thiên kết hợp, hình học không gian/Oxyz nhiều bước, xác suất có điều kiện/Bayes và mô hình hóa bài toán thực tiễn tối ưu.`;
  }
  return `Mức tăng +${pct}% (HS Giỏi – Mũi nhọn): Phân hóa cao dành cho HS Giỏi — tăng mạnh câu/ý Vận dụng và Vận dụng cao (biện luận tham số không cô lập trực tiếp, cực trị/tương giao/GTLN-GTNN nâng cao, hình không gian/Oxyz tổng hợp, xác suất nhiều tầng, bài toán tối ưu thực tiễn sâu), chống đoán mò 100% nhưng vẫn thuộc phạm vi kiến thức GDPT 2018 của ma trận và có đáp án chính xác, đẹp.`;
}

/**
 * Builds the prompt directive injected into buildGeminiSpecPrompt when creating a NEW provincial exam
 * with difficulty boosted for Khá – Giỏi students.
 */
export function buildDifficultyBoostDirective(
  template: ProvincialExamTemplate,
  config?: DifficultyBoostConfig,
  resolvedEssayCount?: number
): string {
  if (!config || !config.enabled) return "";

  const availableParts = getAvailableTemplateParts(template, resolvedEssayCount);
  const pct = Math.min(80, Math.max(5, Math.round(config.increasePercent || 20)));
  const summary = computeDifficultyBoostSummary(template, config, resolvedEssayCount);

  const selectedParts = availableParts.filter((p) => config.targetParts.includes(p.key));
  const excludedParts = availableParts.filter((p) => !config.targetParts.includes(p.key));

  const specificLabels = config.specificItems.map(formatSpecificTokenLabel);
  const customNote = config.customSpecificText.trim();
  const hasSpecific = specificLabels.length > 0 || customNote.length > 0;

  const scopeLines: string[] = [];
  if (hasSpecific) {
    if (specificLabels.length > 0) {
      scopeLines.push(
        `  + CÁC CÂU / Ý CỤ THỂ BẮT BUỘC NÂNG MỨC ĐỘ: ${specificLabels.join("; ")}.`
      );
    }
    if (customNote) {
      scopeLines.push(`  + CHỈ ĐỊNH CÂU / Ý CỤ THỂ CỦA GIÁO VIÊN: ${customNote}.`);
    }
    scopeLines.push(
      `  + CÁC CÂU / Ý KHÔNG NẰM TRONG DANH SÁCH TRÊN: Giữ nguyên ĐÚNG mức độ chuẩn mặc định trong Ma trận/Đặc tả của ${template.provinceShort} (KHÔNG tự ý tăng độ khó lan sang câu khác).`
    );
  } else {
    const activeNames = (selectedParts.length > 0 ? selectedParts : availableParts).map(
      (p) => `${p.label} (${p.questionCount} câu / ${p.itemCount} lệnh)`
    );
    scopeLines.push(
      `  + CÁC PHẦN ĐƯỢC CHỌN ĐỂ NÂNG MỨC ĐỘ: ${activeNames.join(" ; ")}.`
    );
    scopeLines.push(
      `  + SỐ LƯỢNG NÂNG CẤP MỤC TIÊU: Nâng khoảng +${pct}% mức độ khó trong phạm vi các phần đã chọn (xấp xỉ ${summary.estimatedUpgradedItems}/${summary.scopedItemsCount} lệnh/câu hỏi được nâng cấp từ NB→TH hoặc TH→VD/Vận dụng cao; ưu tiên các câu cuối Phần I, các ý c), d) Phần II và các câu Phần III/IV trong các phần đã chọn).`
    );
    if (excludedParts.length > 0) {
      scopeLines.push(
        `  + CÁC PHẦN KHÔNG ĐƯỢC CHỌN NÂNG ĐỘ KHÓ (BẮT BUỘC GIỮ NGUYÊN CHUẨN MẶC ĐỊNH CỦA SỞ): ${excludedParts
          .map((p) => p.label)
          .join(", ")}.`
      );
    }
  }

  return `
- === CHẾ ĐỘ TĂNG MỨC ĐỘ ĐỀ DÀNH CHO HỌC SINH KHÁ – GIỎI (+${pct}% — TÙY CHỌN GIÁO VIÊN) ===
  + MỤC TIÊU PHÂN HÓA: ${describeDifficultyTierInstructions(pct)}
${scopeLines.join("\n")}
  + RÀNG BUỘC BẮT BUỘC KHI NÂNG ĐỘ KHÓ:
    1. GIỮ NGUYÊN 100% số lượng câu hỏi của từng phần, đúng mạch kiến thức/chương/bài trong Ma trận ${template.provinceShort}, đúng giới hạn kí tự đáp án Phần III${template.saMaxChars ? ` (tối đa ${template.saMaxChars} kí tự)` : ""} và đúng định dạng JSON đầu ra.
    2. Cập nhật chính xác nhãn trường "level" ("NB" / "TH" / "VD") tương ứng với mức độ sau khi nâng (các câu/ý được nâng lên mức Khá – Giỏi ghi "TH" hoặc "VD").
    3. Mọi câu hỏi sau khi nâng độ khó PHẢI đảm bảo CHÍNH XÁC 100% về mặt Toán học, đáp án duy nhất, kiểm chứng chặt chẽ và trình bày lời giải chi tiết từng bước trong "solution".`;
}

/**
 * Resolves which question indices/sub-items of an EXISTING baseExam should be upgraded in-place.
 */
export interface TargetedExamSelection {
  mcIndices: number[]; // 0-based
  tfTargets: Array<{ qIndex: number; subKeys: Array<"a" | "b" | "c" | "d"> }>;
  saIndices: number[]; // 0-based
  essayIndices: number[]; // 0-based
  hasAnyTarget: boolean;
}

function parseCustomSpecificTextForExam(
  customText: string,
  exam: ProvincialExamData
): {
  mc: Set<number>;
  tf: Map<number, Set<"a" | "b" | "c" | "d">>;
  sa: Set<number>;
  essay: Set<number>;
} {
  const mc = new Set<number>();
  const tf = new Map<number, Set<"a" | "b" | "c" | "d">>();
  const sa = new Set<number>();
  const essay = new Set<number>();

  if (!customText.trim()) return { mc, tf, sa, essay };

  const normalized = customText
    .replace(/(?:phần|p\.?)\s*(iv|iii|ii|i|4|3|2|1)\b/gi, (m) => `\n${m}`)
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const addRange = (target: Set<number>, maxLen: number, a: number, b: number) => {
    const start = Math.max(1, Math.min(a, b));
    const end = Math.min(maxLen, Math.max(a, b));
    for (let n = start; n <= end; n++) target.add(n - 1);
  };

  let currentPart: ProvincialPartKey | null = null;

  for (const segment of normalized) {
    const partMatch = segment.match(/(?:phần|p\.?)\s*(iv|iii|ii|i|4|3|2|1)\b/i);
    if (partMatch) {
      const code = partMatch[1].toUpperCase();
      if (code === "I" || code === "1") currentPart = "mc";
      else if (code === "II" || code === "2") currentPart = "tf";
      else if (code === "III" || code === "3") currentPart = "sa";
      else if (code === "IV" || code === "4") currentPart = "essay";
    } else if (/tự\s*luận|bài\s*\d/i.test(segment)) {
      currentPart = "essay";
    } else if (/trả\s*lời\s*ngắn|tln/i.test(segment)) {
      currentPart = "sa";
    } else if (/đúng\s*\/?\s*sai|đ\/s|\d\s*[abcd]\b/i.test(segment)) {
      currentPart = "tf";
    }

    const body = segment.replace(/(?:phần|p\.?)\s*(?:iv|iii|ii|i|4|3|2|1)\b[:\s-]*/i, "");

    if (currentPart === "tf") {
      const explicitSubMatches = [...body.matchAll(/(\d+)\s*([abcd](?:\s*,\s*[abcd])*)/gi)];
      if (explicitSubMatches.length > 0) {
        for (const m of explicitSubMatches) {
          const qIdx = Number(m[1]) - 1;
          if (qIdx < 0 || qIdx >= exam.tf.length) continue;
          const keys = m[2].toLowerCase().match(/[abcd]/g) || [];
          if (!tf.has(qIdx)) tf.set(qIdx, new Set());
          keys.forEach((k) => tf.get(qIdx)!.add(k as "a" | "b" | "c" | "d"));
        }
      } else {
        const qNums = [...body.matchAll(/\b(\d+)\b/g)].map((m) => Number(m[1]) - 1);
        const looseSubs = [...body.matchAll(/(?:ý\s*)?\b([abcd])\b/gi)].map(
          (m) => m[1].toLowerCase() as "a" | "b" | "c" | "d"
        );
        if (qNums.length > 0) {
          for (const qIdx of qNums) {
            if (qIdx < 0 || qIdx >= exam.tf.length) continue;
            if (!tf.has(qIdx)) tf.set(qIdx, new Set());
            const keysToAdd: Array<"a" | "b" | "c" | "d"> =
              looseSubs.length > 0 ? looseSubs : ["a", "b", "c", "d"];
            keysToAdd.forEach((k) => tf.get(qIdx)!.add(k));
          }
        } else if (looseSubs.length > 0) {
          exam.tf.forEach((_, qIdx) => {
            if (!tf.has(qIdx)) tf.set(qIdx, new Set());
            looseSubs.forEach((k) => tf.get(qIdx)!.add(k));
          });
        }
      }
      continue;
    }

    const targetSet =
      currentPart === "sa"
        ? sa
        : currentPart === "essay"
        ? essay
        : mc;
    const maxLen =
      currentPart === "sa"
        ? exam.sa.length
        : currentPart === "essay"
        ? exam.essay.length
        : exam.mc.length;

    let consumed = body;
    for (const rm of body.matchAll(/(\d+)\s*[-–]\s*(\d+)/g)) {
      addRange(targetSet, maxLen, Number(rm[1]), Number(rm[2]));
      consumed = consumed.replace(rm[0], " ");
    }
    for (const nm of consumed.matchAll(/\b(\d+)\b/g)) {
      const idx = Number(nm[1]) - 1;
      if (idx >= 0 && idx < maxLen) targetSet.add(idx);
    }
  }

  return { mc, tf, sa, essay };
}

export function resolveTargetsForExistingExam(
  exam: ProvincialExamData,
  config: DifficultyBoostConfig
): TargetedExamSelection {
  const mcSet = new Set<number>();
  const tfMap = new Map<number, Set<"a" | "b" | "c" | "d">>();
  const saSet = new Set<number>();
  const essaySet = new Set<number>();

  const hasSpecificTokens = config.specificItems.length > 0;
  const hasCustomText = config.customSpecificText.trim().length > 0;

  if (hasSpecificTokens) {
    for (const token of config.specificItems) {
      const [kind, qStr, sub] = token.split(":");
      const qIdx = Number(qStr) - 1;
      if (Number.isNaN(qIdx) || qIdx < 0) continue;
      if (kind === "mc" && qIdx < exam.mc.length) mcSet.add(qIdx);
      else if (kind === "sa" && qIdx < exam.sa.length) saSet.add(qIdx);
      else if (kind === "essay" && qIdx < exam.essay.length) essaySet.add(qIdx);
      else if (kind === "tf" && qIdx < exam.tf.length) {
        if (!tfMap.has(qIdx)) tfMap.set(qIdx, new Set());
        if (sub && ["a", "b", "c", "d"].includes(sub)) {
          tfMap.get(qIdx)!.add(sub as "a" | "b" | "c" | "d");
        } else {
          (["a", "b", "c", "d"] as const).forEach((k) => tfMap.get(qIdx)!.add(k));
        }
      }
    }
  }

  if (hasCustomText) {
    const parsed = parseCustomSpecificTextForExam(config.customSpecificText, exam);
    parsed.mc.forEach((i) => mcSet.add(i));
    parsed.sa.forEach((i) => saSet.add(i));
    parsed.essay.forEach((i) => essaySet.add(i));
    parsed.tf.forEach((subSet, qIdx) => {
      if (!tfMap.has(qIdx)) tfMap.set(qIdx, new Set());
      subSet.forEach((k) => tfMap.get(qIdx)!.add(k));
    });
  }

  const hasResolvedSpecific =
    mcSet.size > 0 || tfMap.size > 0 || saSet.size > 0 || essaySet.size > 0;

  if (!hasResolvedSpecific) {
    const pct = Math.min(80, Math.max(5, Math.round(config.increasePercent || 20)));
    const parts = config.targetParts.length > 0 ? config.targetParts : (["mc", "tf", "sa", "essay"] as ProvincialPartKey[]);

    if (parts.includes("mc") && exam.mc.length > 0) {
      const cnt = Math.min(exam.mc.length, Math.max(1, Math.round((exam.mc.length * pct) / 100)));
      for (let i = exam.mc.length - cnt; i < exam.mc.length; i++) mcSet.add(i);
    }

    if (parts.includes("tf") && exam.tf.length > 0) {
      const totalSub = exam.tf.length * 4;
      const cnt = Math.min(totalSub, Math.max(1, Math.round((totalSub * pct) / 100)));
      const priorityKeys: Array<"d" | "c" | "b" | "a"> = ["d", "c", "b", "a"];
      let picked = 0;
      for (const key of priorityKeys) {
        for (let qIdx = 0; qIdx < exam.tf.length && picked < cnt; qIdx++) {
          if (!tfMap.has(qIdx)) tfMap.set(qIdx, new Set());
          tfMap.get(qIdx)!.add(key);
          picked++;
        }
      }
    }

    if (parts.includes("sa") && exam.sa.length > 0) {
      const cnt = Math.min(exam.sa.length, Math.max(1, Math.round((exam.sa.length * pct) / 100)));
      for (let i = exam.sa.length - cnt; i < exam.sa.length; i++) saSet.add(i);
    }

    if (parts.includes("essay") && exam.essay.length > 0) {
      const cnt = Math.min(exam.essay.length, Math.max(1, Math.round((exam.essay.length * pct) / 100)));
      for (let i = exam.essay.length - cnt; i < exam.essay.length; i++) essaySet.add(i);
    }
  }

  const mcIndices = Array.from(mcSet).sort((a, b) => a - b);
  const tfTargets = Array.from(tfMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([qIndex, subSet]) => ({
      qIndex,
      subKeys: (["a", "b", "c", "d"] as const).filter((k) => subSet.has(k)),
    }));
  const saIndices = Array.from(saSet).sort((a, b) => a - b);
  const essayIndices = Array.from(essaySet).sort((a, b) => a - b);

  return {
    mcIndices,
    tfTargets,
    saIndices,
    essayIndices,
    hasAnyTarget:
      mcIndices.length > 0 ||
      tfTargets.length > 0 ||
      saIndices.length > 0 ||
      essayIndices.length > 0,
  };
}

export function buildUpgradeExistingExamPrompt(
  template: ProvincialExamTemplate,
  exam: ProvincialExamData,
  config: DifficultyBoostConfig,
  targets: TargetedExamSelection,
  teacherNote = ""
): { systemInstruction: string; prompt: string } {
  const pct = Math.min(80, Math.max(5, Math.round(config.increasePercent || 20)));
  const isLanguageSubject = template.subject === "Ngữ văn" || template.subject === "Tiếng Việt";
  const isEnglishSubject = template.subject === "Tiếng Anh";

  const systemInstruction = isEnglishSubject
    ? `Bạn là Chuyên gia ra đề kiểm tra môn Tiếng Anh lớp ${template.grade} GDPT 2018 (${template.departmentHeader}). Nhiệm vụ: Nâng cấp độ khó dành cho HS Khá – Giỏi (+${pct}%) CHỈ cho các câu/ý được chỉ định, giữ nguyên 100% đúng chủ đề kiến thức và trả về DUY NHẤT 1 đối tượng JSON hợp lệ.`
    : isLanguageSubject
    ? `Bạn là Chuyên gia ra đề kiểm tra môn ${template.subject} lớp ${template.grade} GDPT 2018 (${template.departmentHeader}). Nhiệm vụ: Nâng cấp chiều sâu tư duy dành cho HS Khá – Giỏi (+${pct}%) CHỈ cho các câu/ý được chỉ định và trả về DUY NHẤT 1 đối tượng JSON hợp lệ.`
    : `Bạn là Chuyên gia ra đề kiểm tra Toán học GDPT 2018 (${template.departmentHeader}).
QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ (không giải thích ngoài JSON).
2. MỌI công thức, biến số, ký hiệu toán học bọc trong $...$ (dùng \\frac thay \\dfrac; trong JSON escape gạch chéo ngược thành \\\\).
3. Nâng cấp độ khó (+${pct}%) chuẩn HS Khá – Giỏi CHỈ cho đúng các câu / ý được chỉ định; bảo toàn đúng đơn vị kiến thức (unitTitle), tính chính xác Toán học 100%, đáp án duy nhất và lời giải chi tiết.`;

  const payload: Record<string, any> = {};
  if (targets.mcIndices.length > 0) {
    payload.mc = targets.mcIndices.map((idx) => ({
      index: idx,
      ...exam.mc[idx],
    }));
  }
  if (targets.tfTargets.length > 0) {
    payload.tf = targets.tfTargets.map(({ qIndex, subKeys }) => ({
      index: qIndex,
      upgradeSubKeys: subKeys,
      ...exam.tf[qIndex],
    }));
  }
  if (targets.saIndices.length > 0) {
    payload.sa = targets.saIndices.map((idx) => ({
      index: idx,
      ...exam.sa[idx],
    }));
  }
  if (targets.essayIndices.length > 0) {
    payload.essay = targets.essayIndices.map((idx) => ({
      index: idx,
      ...exam.essay[idx],
    }));
  }

  const prompt = `Hãy NÂNG CẤP MỨC ĐỘ KHÓ (+${pct}%) DÀNH CHO HỌC SINH KHÁ – GIỎI cho CHÍNH XÁC các câu/ý trích xuất từ Đề gốc ${template.examTitle} (${template.departmentHeader}) dưới đây:

MỨC TĂNG ĐỘ KHÓ YÊU CẦU:
- ${describeDifficultyTierInstructions(pct)}
- GIỮ NGUYÊN trường "index", "codeLabel", "unitTitle"${template.saMaxChars ? `, giới hạn đáp án Phần III tối đa ${template.saMaxChars} kí tự` : ""} và giữ đúng điểm số "points" (nếu là Tự luận).
- VỚI PHẦN II (Đúng/Sai - mảng "tf"): Mỗi câu có trường "upgradeSubKeys" (ví dụ ["c", "d"]). CHỈ nâng độ khó cho các ý nằm trong "upgradeSubKeys" (và cập nhật đoạn dẫn "stem" nếu cần để câu toán chặt chẽ), các ý KHÔNG nằm trong "upgradeSubKeys" giữ nguyên nội dung và đáp án tương thích 100% với đoạn dẫn!
- Cập nhật trường "level" sang "TH" hoặc "VD" phù hợp với độ khó sau khi nâng; trình bày "solution" chi tiết, chính xác 100%.
${config.customSpecificText.trim() ? `- YÊU CẦU CỤ THỂ CỦA GIÁO VIÊN: ${config.customSpecificText.trim()}` : ""}
${teacherNote.trim() ? `- GHI CHÚ BỔ SUNG CỦA GIÁO VIÊN: ${teacherNote.trim()}` : ""}

DANH SÁCH CÂU/Ý CẦN NÂNG CẤP (JSON):
${JSON.stringify(payload, null, 2)}

TRẢ VỀ DUY NHẤT JSON CÙNG CẤU TRÚC (chỉ chứa các mảng cần nâng cấp, giữ nguyên đúng "index" của từng câu):
{
  "mc": [ { "index": 0, "codeLabel": "...", "level": "VD", "competencyCode": "...", "unitTitle": "...", "stem": "...", "options": ["...", "...", "...", "..."], "correctIndex": 0, "solution": "..." } ],
  "tf": [ { "index": 0, "codeLabel": "...", "unitTitle": "...", "stem": "...", "statements": [ { "key": "a", "level": "NB", "text": "...", "isTrue": true, "solution": "..." }, ... ] } ],
  "sa": [ { "index": 0, "codeLabel": "...", "level": "VD", "competencyCode": "...", "unitTitle": "...", "stem": "...", "answer": "...", "solution": "..." } ],
  "essay": [ { "index": 0, "codeLabel": "...", "level": "VD", "points": 1.0, "unitTitle": "...", "stem": "...", "solution": "..." } ]
}`;

  return { systemInstruction, prompt };
}

function normalizeBoostLevel(lvl?: string, fallback: "NB" | "TH" | "VD" = "VD"): "NB" | "TH" | "VD" {
  const s = (lvl || "").toUpperCase();
  if (s.includes("VD") || s.includes("VẬN")) return "VD";
  if (s.includes("TH") || s.includes("HIỂU")) return "TH";
  if (s.includes("NB") || s.includes("BIẾT")) return "NB";
  return fallback;
}

/**
 * Safely merges partial AI-upgraded questions into an existing ProvincialExamData without ever touching
 * unselected questions or breaking 4-code shuffling integrity.
 */
export function mergeUpgradedProvincialExam(
  baseExam: ProvincialExamData,
  patchObj: any,
  template: ProvincialExamTemplate,
  targets: TargetedExamSelection
): { updatedExam: ProvincialExamData; upgradedCount: number } {
  const nextMc: ProvincialMCQuestion[] = baseExam.mc.map((q) => ({ ...q, options: [...q.options] as [string, string, string, string] }));
  const nextTf: ProvincialTFQuestion[] = baseExam.tf.map((q) => ({
    ...q,
    statements: q.statements.map((s) => ({ ...s })),
  }));
  const nextSa: ProvincialSAQuestion[] = baseExam.sa.map((q) => ({ ...q }));
  const nextEssay: ProvincialEssayQuestion[] = baseExam.essay.map((q) => ({ ...q }));

  let upgradedCount = 0;

  if (Array.isArray(patchObj?.mc)) {
    const allowedMc = new Set(targets.mcIndices);
    for (const item of patchObj.mc) {
      const idx = typeof item?.index === "number" ? item.index : -1;
      if (!allowedMc.has(idx) || !nextMc[idx] || !item?.stem) continue;
      const orig = nextMc[idx];
      const rawOpts = Array.isArray(item.options) && item.options.length === 4 ? item.options : orig.options;
      const opts = [0, 1, 2, 3].map((i) => stripOptionPrefix(String(rawOpts[i] ?? orig.options[i]))) as [
        string,
        string,
        string,
        string
      ];
      let correctIndex: 0 | 1 | 2 | 3 = orig.correctIndex;
      if (typeof item.correctIndex === "number" && item.correctIndex >= 0 && item.correctIndex <= 3) {
        correctIndex = item.correctIndex as 0 | 1 | 2 | 3;
      } else if (typeof item.correctAnswer === "string") {
        const ch = item.correctAnswer.trim().toUpperCase()[0];
        const mapIdx = { A: 0, B: 1, C: 2, D: 3 }[ch as "A" | "B" | "C" | "D"];
        if (typeof mapIdx === "number") correctIndex = mapIdx as 0 | 1 | 2 | 3;
      }
      nextMc[idx] = {
        ...orig,
        level: normalizeBoostLevel(item.level, "VD"),
        stem: String(item.stem),
        options: opts,
        correctIndex,
        solution: String(item.solution || orig.solution),
      };
      upgradedCount++;
    }
  }

  if (Array.isArray(patchObj?.tf)) {
    const tfMap = new Map(targets.tfTargets.map((t) => [t.qIndex, new Set(t.subKeys)]));
    const tfKeys: Array<"a" | "b" | "c" | "d"> = ["a", "b", "c", "d"];
    for (const item of patchObj.tf) {
      const idx = typeof item?.index === "number" ? item.index : -1;
      const allowedSubs = tfMap.get(idx);
      if (!allowedSubs || !nextTf[idx] || !Array.isArray(item?.statements)) continue;
      const orig = nextTf[idx];
      const mergedStatements = tfKeys.map((k, sIdx) => {
        const origStmt = orig.statements[sIdx];
        const newStmt = item.statements.find((s: any) => String(s?.key || "").toLowerCase() === k) || item.statements[sIdx];
        if (!newStmt || !newStmt.text) return origStmt;
        const isTargetedSub = allowedSubs.has(k);
        return {
          ...origStmt,
          key: k,
          level: isTargetedSub ? normalizeBoostLevel(newStmt.level, "VD") : normalizeBoostLevel(newStmt.level, origStmt.level),
          text: String(newStmt.text || origStmt.text),
          isTrue: typeof newStmt.isTrue === "boolean" ? newStmt.isTrue : Boolean(newStmt.correct ?? origStmt.isTrue),
          solution: String(newStmt.solution || origStmt.solution),
        };
      });
      nextTf[idx] = {
        ...orig,
        stem: item.stem ? String(item.stem) : orig.stem,
        statements: mergedStatements,
      };
      upgradedCount += allowedSubs.size;
    }
  }

  if (Array.isArray(patchObj?.sa)) {
    const allowedSa = new Set(targets.saIndices);
    for (const item of patchObj.sa) {
      const idx = typeof item?.index === "number" ? item.index : -1;
      if (!allowedSa.has(idx) || !nextSa[idx] || !item?.stem) continue;
      const orig = nextSa[idx];
      let ans = String(item.answer ?? item.correctAnswer ?? orig.answer).trim();
      if (template.saMaxChars && ans.length > template.saMaxChars) {
        ans = ans.slice(0, template.saMaxChars);
      }
      nextSa[idx] = {
        ...orig,
        level: normalizeBoostLevel(item.level, "VD"),
        stem: String(item.stem),
        answer: ans,
        solution: String(item.solution || orig.solution),
      };
      upgradedCount++;
    }
  }

  if (Array.isArray(patchObj?.essay)) {
    const allowedEssay = new Set(targets.essayIndices);
    for (const item of patchObj.essay) {
      const idx = typeof item?.index === "number" ? item.index : -1;
      if (!allowedEssay.has(idx) || !nextEssay[idx] || !item?.stem) continue;
      const orig = nextEssay[idx];
      nextEssay[idx] = {
        ...orig,
        level: normalizeBoostLevel(item.level, "VD"),
        stem: String(item.stem),
        solution: String(item.solution || orig.solution),
      };
      upgradedCount++;
    }
  }

  return {
    updatedExam: {
      ...baseExam,
      generatedAt: new Date().toLocaleString("vi-VN"),
      mc: nextMc,
      tf: nextTf,
      sa: nextSa,
      essay: nextEssay,
    },
    upgradedCount,
  };
}
