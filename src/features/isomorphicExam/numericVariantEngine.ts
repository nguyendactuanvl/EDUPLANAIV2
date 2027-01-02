import { apiFetch, classifyApiErrorStatus } from "../../lib/apiFetch";
import { DEFAULT_GEMINI_MODEL } from "../../services/geminiService";

export type NumericVariantStatus = "pending" | "generating" | "done" | "error";

export interface NumericExamVariant {
  code: string;
  index: number;
  status: NumericVariantStatus;
  examMarkdown: string;
  gradingMarkdown: string;
  changeSummary: string;
  error?: string;
}

export interface NumericBatchController {
  isPaused: () => boolean;
  isCancelled: () => boolean;
}

export interface NumericBatchProgress {
  currentIndex: number;
  total: number;
  currentCode: string;
  completed: number;
  failed: number;
  statusText: string;
  isPaused: boolean;
}

const RETRY_DELAYS_MS = [3000, 6000, 12000];
const INTER_VARIANT_DELAY_MS = 1200;

const VARIATION_DIRECTIONS = [
  "Dịch chuyển các số nguyên/hệ số theo hướng tăng nhẹ (+1, +2, +3) và chọn nghiệm nguyên/phân số gọn khác đề gốc.",
  "Dịch chuyển các hệ số theo hướng giảm nhẹ (-1, -2, đổi dấu hợp lý) sao cho biểu thức và nghiệm vẫn đẹp, không lẻ phức tạp.",
  "Thay các hằng số và tọa độ điểm bằng bộ số nguyên mới nhỏ gọn (ưu tiên bội của 2 hoặc 3) để phép tính gọn đẹp.",
  "Đổi các hệ số bậc cao, cận tích phân hoặc số đo hình học sang bộ số đối xứng mới (ví dụ đảo vai trò các số nhỏ trong khoảng 1..9).",
  "Thay các dữ kiện số liệu thực tế, xác suất, thống kê và tham số sang bộ số nguyên dương mới dễ chia hết.",
  "Sử dụng bộ số nguyên khác biệt rõ rệt (ví dụ đổi hệ số 2,3,5 sang 3,4,7 hoặc ngược lại) nhưng giữ nguyên hoàn toàn độ dài tính toán."
];

const NUMERIC_VARIANT_SYSTEM_PROMPT = `Bạn là chuyên gia Toán học & khảo thí THPT/THCS chuyên nghiệp theo chương trình GDPT 2018.
NHIỆM VỤ DUY NHẤT:
Từ ĐỀ GỐC và ĐÁP ÁN GỐC do giáo viên cung cấp, hãy tạo ra ĐÚNG 01 MÃ ĐỀ TƯƠNG TỰ CHỈ ĐỔI SỐ (Numeric-Swap Isomorphic Variant).

QUY TẮC BẮT BUỘC TUYỆT ĐỐI:
1. CHỈ ĐỔI SỐ — GIỮ NGUYÊN 100% CẤU TRÚC & LỜI VĂN:
   - Giữ nguyên tuyệt đối toàn bộ phần tiêu đề (chỉ đổi đúng số Mã đề mới), các mục PHẦN I, PHẦN II, PHẦN III, PHẦN IV, số lượng câu hỏi, thứ tự câu, độ khó, dạng toán và khung lời văn của từng câu hỏi.
   - TUYỆT ĐỐI KHÔNG tự ý bỏ bớt câu, không thêm câu mới, không thay đổi dạng bài hay mức độ nhận thức.
   - Với mọi câu có dữ kiện số (hệ số, hằng số, tọa độ, số mũ, cận, góc, độ dài, xác suất, bảng số liệu...), hãy thay đổi các con số đó thành bộ số mới hợp lệ, đẹp, khác hoàn toàn đề gốc và khác các mã đề trước đã liệt kê.
   - Nếu có token hình vẽ dạng [[KEEP_SVG_0]], [[KEEP_SVG_1]]...: BẮT BUỘC giữ nguyên nguyên vẹn token [[KEEP_SVG_k]] đúng vị trí cũ (không xóa, không sửa tên token). Với câu gắn liền hình vẽ tĩnh chứa số cố định, chỉ đổi số ở các phần độc lập hoặc giữ nhất quán với hình vẽ để đề không bị sai logic.
   - Với câu lý thuyết thuần túy không có tham số số học, giữ nguyên câu hỏi chuẩn xác (không bịa sai kiến thức).

2. TÍNH TOÁN LẠI 100% ĐÁP ÁN & LỜI GIẢI CHÍNH XÁC:
   - Tự giải cẩn thận từng câu theo BỘ SỐ MỚI.
   - Phần Trắc nghiệm (A, B, C, D): Cập nhật lại các phương án A, B, C, D tương ứng với số mới, đảm bảo có DUY NHẤT 01 phương án đúng và 03 phương án nhiễu hợp lý, không trùng nhau.
   - Phần Đúng/Sai (a, b, c, d): Kiểm tra lại tính Đúng/Sai của từng mệnh đề theo số mới và ghi đúng trong bảng đáp án & lời giải.
   - Phần Trả lời ngắn & Tự luận: Tính toán lại từng bước biến đổi, kết quả cuối cùng và thang điểm tương ứng 100% với bộ số mới.

3. ĐỊNH DẠNG LATEX & TIẾNG VIỆT CHUẨN:
   - Mọi công thức toán học, ký hiệu, biến số đơn lẻ ($x$, $y$, $m$, $a$...) BẮT BUỘC đặt trong $...$ (nội dòng) hoặc $$...$$ (khối riêng).
   - Luôn dùng \\frac thay cho \\dfrac. Không bao giờ xuất lệnh LaTeX trần ngoài dấu $.
   - Không dùng dấu ** thô thừa hay dấu gạch đầu dòng thừa trước tiêu đề Câu/PHẦN.

4. CẤU TRÚC ĐẦU RA BẮT BUỘC (KHÔNG THÊM LỜI CHÀO HAY GIẢI THÍCH NGOÀI KHỐI):
===DE_THI_BAT_DAU===
[Toàn bộ nội dung đề thi của Mã đề mới]
===DE_THI_KET_THUC===
===DAP_AN_BAT_DAU===
[Toàn bộ bảng đáp án nhanh & hướng dẫn chấm chi tiết của Mã đề mới]
===DAP_AN_KET_THUC===
===TOM_TAT_THAY_SO===
[1 dòng ngắn gọn tóm tắt 4-6 bộ số tiêu biểu vừa đổi ở mã đề này, ví dụ: C1: y=2x^3-6x+1; C2: A(2;-1;3); C3: a=5,b=3]
===TOM_TAT_KET_THUC===`;

/**
 * Generate sequential exam codes from a starting code string, preserving zero-padding.
 * Example: ("0101", 4) -> ["0101", "0102", "0103", "0104"]
 * Example: ("1002", 4) -> ["1002", "1003", "1004", "1005"]
 */
export function buildExamCodeSequence(
  startCodeRaw: string,
  countRaw: number,
  minCount: number = 2
): string[] {
  const safeMin = Math.max(1, Math.min(24, Math.floor(minCount || 1)));
  const count = Math.max(safeMin, Math.min(24, Math.floor(countRaw || safeMin)));
  const cleaned = (startCodeRaw || "").trim();
  const match = cleaned.match(/^(.*?)(\d+)$/);

  if (!match) {
    const baseNum = 101;
    return Array.from({ length: count }, (_, i) => String(baseNum + i));
  }

  const prefix = match[1];
  const digits = match[2];
  const startNum = parseInt(digits, 10);
  const padWidth = digits.length;

  return Array.from({ length: count }, (_, i) => {
    const nextNum = startNum + i;
    const formatted = String(nextNum).padStart(padWidth, "0");
    return `${prefix}${formatted}`;
  });
}

/**
 * Protect embedded <svg-wrapper>, <svg>, and <img> blocks with stable tokens
 * so Gemini neither wastes tokens nor corrupts vector diagrams or base64 images.
 */
function protectSvgBlocks(markdown: string): { masked: string; vault: string[] } {
  const vault: string[] = [];
  let masked = markdown || "";

  masked = masked.replace(/<svg-wrapper\b[\s\S]*?<\/svg-wrapper>/gi, (m) => {
    const idx = vault.length;
    vault.push(m);
    return `[[KEEP_SVG_${idx}]]`;
  });
  masked = masked.replace(/<svg\b[\s\S]*?<\/svg>/gi, (m) => {
    const idx = vault.length;
    vault.push(m);
    return `[[KEEP_SVG_${idx}]]`;
  });
  masked = masked.replace(/<img\b[^>]*>/gi, (m) => {
    const idx = vault.length;
    vault.push(m);
    return `[[KEEP_SVG_${idx}]]`;
  });

  return { masked, vault };
}

function restoreSvgBlocks(markdown: string, vault: string[]): string {
  if (!markdown || vault.length === 0) return markdown;
  return markdown.replace(/\[\[\s*KEEP_SVG_(\d+)\s*\]\]/g, (_m, idxStr) => {
    const idx = Number(idxStr);
    return Number.isFinite(idx) && vault[idx] ? vault[idx] : "";
  });
}

/**
 * Deterministically permute A/B/C/D options if teacher enabled optional option shuffling
 * in addition to numeric swapping.
 */
function shuffleMcqOptionsDeterministically(
  examMd: string,
  gradingMd: string,
  code: string
): { exam: string; grading: string } {
  const codeNum = parseInt(code.replace(/\D/g, ""), 10) || 101;
  const answerMaps: Record<number, Record<string, string>> = {};
  let mcCounter = 0;

  const shuffledExam = examMd.replace(
    /((?:<strong>|\*\*)?Câu\s+(\d+)[\.:](?:<\/strong>|\*\*)?[\s\S]*?)(?:\n|[ \t]{2,})A\.\s*([^\n]+?)(?:\n|[ \t]{2,})B\.\s*([^\n]+?)(?:\n|[ \t]{2,})C\.\s*([^\n]+?)(?:\n|[ \t]{2,})D\.\s*([^\n]+)/g,
    (
      _full,
      stem: string,
      qNumStr: string,
      optA: string,
      optB: string,
      optC: string,
      optD: string
    ) => {
      mcCounter++;
      const qNum = Number(qNumStr) || mcCounter;
      const originalOpts = [
        { letter: "A", text: optA.trim() },
        { letter: "B", text: optB.trim() },
        { letter: "C", text: optC.trim() },
        { letter: "D", text: optD.trim() }
      ];
      // Deterministic permutation based on codeNum and qNum
      const shift = (codeNum * 3 + qNum * 5) % 4;
      const order =
        shift === 0
          ? [1, 3, 0, 2]
          : shift === 1
          ? [2, 0, 3, 1]
          : shift === 2
          ? [3, 1, 2, 0]
          : [0, 2, 1, 3];

      const letters = ["A", "B", "C", "D"];
      const permuted = order.map((idx) => originalOpts[idx]);
      answerMaps[qNum] = {};
      permuted.forEach((item, newIdx) => {
        answerMaps[qNum][item.letter] = letters[newIdx];
      });

      return `${stem}\nA. ${permuted[0].text}\nB. ${permuted[1].text}\nC. ${permuted[2].text}\nD. ${permuted[3].text}`;
    }
  );

  let shuffledGrading = gradingMd;
  Object.entries(answerMaps).forEach(([qNumStr, mapObj]) => {
    const qNum = Number(qNumStr);
    shuffledGrading = shuffledGrading.replace(
      new RegExp(
        `(Câu\\s*${qNum}\\s*(?:<\\/strong>|\\*\\*)?\\s*[:\\(]\\s*(?:Chọn\\s+)?)([ABCD])\\b`,
        "g"
      ),
      (_m, prefix: string, oldLetter: string) => `${prefix}${mapObj[oldLetter] || oldLetter}`
    );
    // Also update compact table cells like "| 1 | A |" or "| Câu 1 | A |"
    shuffledGrading = shuffledGrading.replace(
      new RegExp(`(\\|\\s*(?:Câu\\s*)?${qNum}\\s*\\|\\s*(?:<strong>|\\*\\*)?)([ABCD])((?:<\\/strong>|\\*\\*)?\\s*\\|)`, "g"),
      (_m, p1: string, oldLetter: string, p3: string) => `${p1}${mapObj[oldLetter] || oldLetter}${p3}`
    );
  });

  return { exam: shuffledExam, grading: shuffledGrading };
}

function parseNumericVariantResponse(
  rawText: string,
  targetCode: string
): { examMarkdown: string; gradingMarkdown: string; changeSummary: string } {
  const text = String(rawText || "").trim();
  if (!text) {
    throw new Error("AI trả về nội dung rỗng cho mã đề này.");
  }

  const extractBetween = (startTag: string, endTag: string, fallbackEndTags: string[] = []): string => {
    const startIdx = text.indexOf(startTag);
    if (startIdx === -1) return "";
    const contentStart = startIdx + startTag.length;
    let endIdx = text.indexOf(endTag, contentStart);
    if (endIdx === -1) {
      for (const alt of fallbackEndTags) {
        const altIdx = text.indexOf(alt, contentStart);
        if (altIdx !== -1 && (endIdx === -1 || altIdx < endIdx)) {
          endIdx = altIdx;
        }
      }
    }
    const slice = endIdx === -1 ? text.slice(contentStart) : text.slice(contentStart, endIdx);
    return slice.replace(/^```(?:markdown)?\s*/i, "").replace(/\s*```$/i, "").trim();
  };

  let examPart = extractBetween("===DE_THI_BAT_DAU===", "===DE_THI_KET_THUC===", [
    "===DAP_AN_BAT_DAU==="
  ]);
  let gradingPart = extractBetween("===DAP_AN_BAT_DAU===", "===DAP_AN_KET_THUC===", [
    "===TOM_TAT_THAY_SO==="
  ]);
  let summaryPart = extractBetween("===TOM_TAT_THAY_SO===", "===TOM_TAT_KET_THUC===");

  // Graceful fallback if Gemini omitted explicit delimiters
  if (!examPart) {
    const splitMatch = text.match(
      /([\s\S]+?)(?:\n(?:#{1,3}\s*)?(?:ĐÁP ÁN|HƯỚNG DẪN CHẤM|BẢNG ĐÁP ÁN)[\s\S]*)/i
    );
    if (splitMatch) {
      examPart = splitMatch[1].trim();
      gradingPart = text.slice(splitMatch[1].length).trim();
    } else {
      examPart = text;
    }
  }

  // Ensure Mã đề in header reflects targetCode
  if (/Mã đề\s*[:.]?\s*[A-Za-z0-9-]+/i.test(examPart)) {
    examPart = examPart.replace(/Mã đề\s*[:.]?\s*[A-Za-z0-9-]+/gi, `Mã đề: ${targetCode}`);
  }
  if (gradingPart && /MÃ ĐỀ\s*[:.]?\s*[A-Za-z0-9-]+/i.test(gradingPart)) {
    gradingPart = gradingPart.replace(/MÃ ĐỀ\s*[:.]?\s*[A-Za-z0-9-]+/gi, `MÃ ĐỀ ${targetCode}`);
  }

  if (!summaryPart) {
    summaryPart = `Đã đổi số toàn bộ các câu có tham số cho Mã đề ${targetCode}.`;
  } else {
    summaryPart = summaryPart.replace(/\s+/g, " ").trim().slice(0, 220);
  }

  return {
    examMarkdown: examPart,
    gradingMarkdown:
      gradingPart ||
      `### ĐÁP ÁN & HƯỚNG DẪN CHẤM — MÃ ĐỀ ${targetCode}\n\n*(Vui lòng kiểm tra hoặc bấm Sinh lại mã này nếu cần bảng đáp án chi tiết hơn.)*`,
    changeSummary: summaryPart
  };
}

async function interruptibleSleep(
  ms: number,
  controller: NumericBatchController,
  onTick?: (remainingMs: number) => void
): Promise<boolean> {
  const endAt = Date.now() + ms;
  while (Date.now() < endAt) {
    if (controller.isCancelled()) return false;
    const remaining = endAt - Date.now();
    onTick?.(remaining);
    await new Promise((r) => setTimeout(r, Math.min(200, remaining)));
  }
  return !controller.isCancelled();
}

async function waitWhilePaused(controller: NumericBatchController): Promise<boolean> {
  while (controller.isPaused()) {
    if (controller.isCancelled()) return false;
    await new Promise((r) => setTimeout(r, 200));
  }
  return !controller.isCancelled();
}

export interface GenerateSingleVariantOptions {
  baseExamMarkdown: string;
  baseGradingMarkdown: string;
  baseExamCode: string;
  targetCode: string;
  variantIndex: number; // 1-based
  totalVariants: number;
  previousChangeSummaries: string[];
  shuffleOptions: boolean;
  subjectHint?: string;
  gradeHint?: string;
  cleanMarkdown?: (raw: string) => string;
  controller: NumericBatchController;
  onStatusUpdate?: (msg: string) => void;
}

export async function generateSingleNumericVariant(
  options: GenerateSingleVariantOptions
): Promise<NumericExamVariant> {
  const {
    baseExamMarkdown,
    baseGradingMarkdown,
    baseExamCode,
    targetCode,
    variantIndex,
    totalVariants,
    previousChangeSummaries,
    shuffleOptions,
    subjectHint,
    gradeHint,
    cleanMarkdown,
    controller,
    onStatusUpdate
  } = options;

  const examProtected = protectSvgBlocks(baseExamMarkdown);
  const gradingProtected = protectSvgBlocks(baseGradingMarkdown);

  const directionHint =
    VARIATION_DIRECTIONS[(variantIndex - 1) % VARIATION_DIRECTIONS.length];

  const avoidBlock =
    previousChangeSummaries.length > 0
      ? `\nCÁC BỘ SỐ ĐÃ DÙNG Ở CÁC MÃ ĐỀ TRƯỚC (BẮT BUỘC CHỌN SỐ KHÁC HẲN):\n${previousChangeSummaries
          .slice(-10)
          .map((s, idx) => `- Mã trước #${idx + 1}: ${s}`)
          .join("\n")}\n`
      : "";

  const userPrompt = `THÔNG TIN TẠO MÃ ĐỀ ĐỔI SỐ:
- Môn / Khối: ${subjectHint || "Toán học"}${gradeHint ? ` (${gradeHint})` : ""}
- Đề gốc nguồn: Mã đề ${baseExamCode}
- MÃ ĐỀ MỚI CẦN TẠO: Mã đề ${targetCode} (Biến thể số ${variantIndex}/${totalVariants})
- Định hướng đổi số riêng cho mã ${targetCode}: ${directionHint}
${avoidBlock}
YÊU CẦU CHI TIẾT:
- Chỉ thay đổi các con số/hệ số/tham số/tọa độ/giá trị trong các câu hỏi so với Đề gốc bên dưới, GIỮ NGUYÊN 100% cấu trúc, thứ tự câu, số lượng câu, hình thức và mức độ khó.
- Tính toán lại chính xác 100% đáp án A/B/C/D, Đúng/Sai, Trả lời ngắn và lời giải Tự luận theo bộ số mới.
- Cập nhật đúng "Mã đề: ${targetCode}" ở tiêu đề đề thi và "MÃ ĐỀ ${targetCode}" ở tiêu đề đáp án.

=== ĐỀ GỐC (MÃ ĐỀ ${baseExamCode}) ===
${examProtected.masked.slice(0, 42000)}

=== ĐÁP ÁN & HƯỚNG DẪN CHẤM GỐC (MÃ ĐỀ ${baseExamCode}) ===
${gradingProtected.masked.slice(0, 42000)}`;

  let lastError: any = null;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (controller.isCancelled()) {
      throw new Error("CANCELLED");
    }

    try {
      const response = await apiFetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userPrompt,
          systemInstruction: NUMERIC_VARIANT_SYSTEM_PROMPT,
          model: DEFAULT_GEMINI_MODEL,
          temperature: 0.45,
          fastMode: false
        })
      });

      if (!response.ok) {
        let errText = "";
        try {
          errText = await response.text();
        } catch {}
        let parsedMsg = errText;
        try {
          const errJson = JSON.parse(errText);
          parsedMsg = errJson?.error?.message || errJson?.error || errText;
        } catch {}
        const errObj: any = new Error(parsedMsg || `Lỗi HTTP ${response.status}`);
        errObj.status = response.status;
        throw errObj;
      }

      const data = await response.json();
      const rawOutput =
        data?.result || data?.text || (typeof data === "string" ? data : JSON.stringify(data));

      const parsed = parseNumericVariantResponse(rawOutput, targetCode);
      const cleanFn = cleanMarkdown || ((s: string) => s.trim());
      let finalExam = cleanFn(
        restoreSvgBlocks(parsed.examMarkdown, examProtected.vault)
      );
      let finalGrading = cleanFn(
        restoreSvgBlocks(parsed.gradingMarkdown, gradingProtected.vault)
      );

      if (shuffleOptions) {
        const shuffled = shuffleMcqOptionsDeterministically(finalExam, finalGrading, targetCode);
        finalExam = shuffled.exam;
        finalGrading = shuffled.grading;
      }

      return {
        code: targetCode,
        index: variantIndex,
        status: "done",
        examMarkdown: finalExam,
        gradingMarkdown: finalGrading,
        changeSummary: parsed.changeSummary
      };
    } catch (err: any) {
      if (err?.message === "CANCELLED" || controller.isCancelled()) {
        throw new Error("CANCELLED");
      }

      lastError = err;
      const status = typeof err?.status === "number" ? err.status : 0;
      const errMsg = String(err?.message || err || "");
      const classified = classifyApiErrorStatus(status, errMsg);
      const isRateLimit =
        classified === "rate_limited" ||
        status === 429 ||
        /429|quota|rate.?limit|resource.?exhausted/i.test(errMsg);

      if (isRateLimit && attempt < RETRY_DELAYS_MS.length) {
        const delayMs = RETRY_DELAYS_MS[attempt];
        const ok = await interruptibleSleep(delayMs, controller, (rem) => {
          onStatusUpdate?.(
            `Mã đề ${targetCode}: Gặp giới hạn tốc độ (429) — tự xoay vòng key & thử lại sau ${Math.ceil(
              rem / 1000
            )}s (lần ${attempt + 1}/${RETRY_DELAYS_MS.length})…`
          );
        });
        if (!ok) throw new Error("CANCELLED");
        continue;
      }

      throw err;
    }
  }

  throw lastError || new Error(`Không thể sinh Mã đề ${targetCode} sau khi thử lại.`);
}

export interface RunNumericBatchOptions {
  baseExamMarkdown: string;
  baseGradingMarkdown: string;
  baseExamCode: string;
  codes: string[];
  shuffleOptions: boolean;
  subjectHint?: string;
  gradeHint?: string;
  cleanMarkdown?: (raw: string) => string;
  controller: NumericBatchController;
  onProgress: (progress: NumericBatchProgress) => void;
  onVariantUpdate: (variant: NumericExamVariant) => void;
}

export async function runNumericVariantBatch(
  options: RunNumericBatchOptions
): Promise<{ completed: number; failed: number; cancelled: boolean }> {
  const {
    baseExamMarkdown,
    baseGradingMarkdown,
    baseExamCode,
    codes,
    shuffleOptions,
    subjectHint,
    gradeHint,
    cleanMarkdown,
    controller,
    onProgress,
    onVariantUpdate
  } = options;

  const total = codes.length;
  let completed = 0;
  let failed = 0;
  const previousChangeSummaries: string[] = [];

  for (let i = 0; i < total; i++) {
    if (controller.isCancelled()) {
      return { completed, failed, cancelled: true };
    }

    if (controller.isPaused()) {
      onProgress({
        currentIndex: i,
        total,
        currentCode: codes[i],
        completed,
        failed,
        statusText: `Đang tạm dừng trước Mã đề ${codes[i]} (${completed}/${total} mã hoàn tất)…`,
        isPaused: true
      });
      const resumed = await waitWhilePaused(controller);
      if (!resumed) return { completed, failed, cancelled: true };
    }

    const code = codes[i];
    onVariantUpdate({
      code,
      index: i + 1,
      status: "generating",
      examMarkdown: "",
      gradingMarkdown: "",
      changeSummary: ""
    });

    onProgress({
      currentIndex: i + 1,
      total,
      currentCode: code,
      completed,
      failed,
      statusText: `Đang sinh Mã đề ${code} (${i + 1}/${total}) — chỉ đổi số & tính lại đáp án…`,
      isPaused: false
    });

    try {
      const variant = await generateSingleNumericVariant({
        baseExamMarkdown,
        baseGradingMarkdown,
        baseExamCode,
        targetCode: code,
        variantIndex: i + 1,
        totalVariants: total,
        previousChangeSummaries,
        shuffleOptions,
        subjectHint,
        gradeHint,
        cleanMarkdown,
        controller,
        onStatusUpdate: (msg) => {
          onProgress({
            currentIndex: i + 1,
            total,
            currentCode: code,
            completed,
            failed,
            statusText: msg,
            isPaused: false
          });
        }
      });

      completed++;
      if (variant.changeSummary) {
        previousChangeSummaries.push(`Mã ${code}: ${variant.changeSummary}`);
      }
      onVariantUpdate(variant);
    } catch (err: any) {
      if (err?.message === "CANCELLED" || controller.isCancelled()) {
        onVariantUpdate({
          code,
          index: i + 1,
          status: "pending",
          examMarkdown: "",
          gradingMarkdown: "",
          changeSummary: ""
        });
        return { completed, failed, cancelled: true };
      }

      failed++;
      onVariantUpdate({
        code,
        index: i + 1,
        status: "error",
        examMarkdown: "",
        gradingMarkdown: "",
        changeSummary: "",
        error: err?.message || "Lỗi khi sinh mã đề này."
      });
    }

    onProgress({
      currentIndex: i + 1,
      total,
      currentCode: code,
      completed,
      failed,
      statusText:
        i + 1 < total
          ? `Đã xong Mã đề ${code} (${completed}/${total}). Đang chuẩn bị mã tiếp theo…`
          : `Hoàn tất sinh ${completed}/${total} mã đề đổi số!`,
      isPaused: false
    });

    if (i + 1 < total && !controller.isCancelled()) {
      const ok = await interruptibleSleep(INTER_VARIANT_DELAY_MS, controller);
      if (!ok) return { completed, failed, cancelled: true };
    }
  }

  return { completed, failed, cancelled: false };
}

export interface SerializableExamQuestion {
  id?: number;
  type?: string;
  section?: number;
  partNumber?: number;
  content: string;
  options?: string[];
  correctOptionIndex?: number;
  correctAnswer?: string;
  tfStatements?: { statement: string; correct: boolean }[];
  solution?: string;
  explanation?: string;
  imageUrl?: string;
}

function resolveQuestionSection(q: SerializableExamQuestion): 1 | 2 | 3 | 4 {
  if (q.section === 1 || q.section === 2 || q.section === 3 || q.section === 4) {
    return q.section;
  }
  const t = String(q.type || "").toLowerCase();
  if (t === "tf" || t === "true_false" || (Array.isArray(q.tfStatements) && q.tfStatements.length > 0)) {
    return 2;
  }
  if (t === "sa" || t === "short_answer") return 3;
  if (t === "essay") return 4;
  if (Array.isArray(q.options) && q.options.length > 0) return 1;
  return 4;
}

/**
 * Convert Module 05 (ExamGenerator) structured Question[] into clean Markdown + Grading Guide
 * ready for the numeric-swap 1–24 variant engine.
 */
export function serializeQuestionListToBaseMarkdown(params: {
  questions: SerializableExamQuestion[];
  examName: string;
  subject: string;
  grade: string;
  duration: number;
  baseCode?: string;
  department?: string;
  schoolName?: string;
  schoolYear?: string;
}): { baseExamMarkdown: string; baseGradingMarkdown: string } {
  const {
    questions,
    examName,
    subject,
    grade,
    duration,
    baseCode = "100",
    department = "SỞ GIÁO DỤC VÀ ĐÀO TẠO",
    schoolName = "TRƯỜNG THPT",
    schoolYear = "2026 - 2027"
  } = params;

  const examLines: string[] = [
    `**${department.toUpperCase()}**`,
    `**${schoolName.toUpperCase()}**`,
    `### ${(examName || `ĐỀ KIỂM TRA MÔN ${subject || "TOÁN"}`).toUpperCase()}`,
    `Môn: ${subject || "Toán học"}${grade ? ` — Lớp ${grade}` : ""} | Năm học ${schoolYear}`,
    `Thời gian làm bài: ${duration || 90} phút | **Mã đề: ${baseCode}**`,
    ""
  ];

  const gradingLines: string[] = [
    `### ĐÁP ÁN & HƯỚNG DẪN CHẤM — MÃ ĐỀ ${baseCode}`,
    ""
  ];

  const sectionDefs: Array<{ sec: 1 | 2 | 3 | 4; title: string }> = [
    { sec: 1, title: "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn" },
    { sec: 2, title: "PHẦN II. Câu trắc nghiệm đúng sai" },
    { sec: 3, title: "PHẦN III. Câu trắc nghiệm trả lời ngắn" },
    { sec: 4, title: "PHẦN IV. Tự luận" }
  ];

  const letters = ["A", "B", "C", "D", "E", "F"];
  const tfLetters = ["a", "b", "c", "d"];

  for (const { sec, title } of sectionDefs) {
    const items = questions.filter((q) => resolveQuestionSection(q) === sec);
    if (items.length === 0) continue;

    examLines.push(`#### ${title}`);
    examLines.push("");
    gradingLines.push(`#### ${title}`);
    gradingLines.push("");

    if (sec === 1) {
      gradingLines.push("| Câu | Đáp án |");
      gradingLines.push("| :---: | :---: |");
      items.forEach((q, idx) => {
        const ans =
          typeof q.correctOptionIndex === "number" && q.correctOptionIndex >= 0
            ? letters[q.correctOptionIndex] || q.correctAnswer || ""
            : (q.correctAnswer || "").trim();
        gradingLines.push(`| Câu ${idx + 1} | **${ans || "A"}** |`);
      });
      gradingLines.push("");
    } else if (sec === 2) {
      gradingLines.push("| Câu | a) | b) | c) | d) |");
      gradingLines.push("| :---: | :---: | :---: | :---: | :---: |");
      items.forEach((q, idx) => {
        const st = q.tfStatements || [];
        const cols = [0, 1, 2, 3].map((k) =>
          st[k] ? (st[k].correct ? "Đúng" : "Sai") : "—"
        );
        gradingLines.push(`| Câu ${idx + 1} | ${cols.join(" | ")} |`);
      });
      gradingLines.push("");
    } else if (sec === 3) {
      gradingLines.push("| Câu | Đáp án ngắn |");
      gradingLines.push("| :---: | :---: |");
      items.forEach((q, idx) => {
        gradingLines.push(`| Câu ${idx + 1} | **${(q.correctAnswer || "").trim() || "—"}** |`);
      });
      gradingLines.push("");
    }

    items.forEach((q, idx) => {
      const qNum = idx + 1;
      const cleanStem = (q.content || "").trim();
      examLines.push(`**Câu ${qNum}.** ${cleanStem}`);
      if (q.imageUrl) {
        examLines.push(
          `<img src="${q.imageUrl}" alt="Hình minh họa Câu ${qNum}" style="max-width:100%;height:auto;" />`
        );
      }

      if (sec === 1 && Array.isArray(q.options) && q.options.length > 0) {
        q.options.forEach((opt, oIdx) => {
          const stripped = String(opt || "").replace(/^[A-F][.):]\s*/i, "").trim();
          examLines.push(`${letters[oIdx] || String(oIdx + 1)}. ${stripped}`);
        });
      } else if (sec === 2 && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
        q.tfStatements.forEach((st, sIdx) => {
          const stripped = String(st.statement || "").replace(/^[a-d][.):]\s*/i, "").trim();
          examLines.push(`${tfLetters[sIdx] || String(sIdx + 1)}) ${stripped}`);
        });
      }
      examLines.push("");

      const sol = (q.solution || q.explanation || "").trim();
      if (sol) {
        gradingLines.push(`**Câu ${qNum}:** ${sol}`);
        gradingLines.push("");
      } else if (sec === 4 && q.correctAnswer) {
        gradingLines.push(`**Câu ${qNum}:** ${q.correctAnswer}`);
        gradingLines.push("");
      }
    });
  }

  return {
    baseExamMarkdown: examLines.join("\n").trim(),
    baseGradingMarkdown: gradingLines.join("\n").trim()
  };
}
