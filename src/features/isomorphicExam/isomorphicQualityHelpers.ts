/**
 * Pure helper utilities for Feature 5b (Isomorphic Exam Generator):
 * 1. Difficulty mode normalization & strict anti-downgrade prompt builder (>= 100% original rigor)
 * 2. Publication-grade SVG drawing rules & automated SVG completeness auditor
 * 3. Question-level SVG extraction, missing-figure detection, and safe splicing
 */

import { resolveRealWorldFiguresInText } from "../../lib/realWorldMathVisuals";

export type IsomorphicDifficultyMode =
  | "same_as_original"
  | "harder"
  | "olympiad_hsg";

export interface IsomorphicDifficultyOption {
  id: IsomorphicDifficultyMode;
  label: string;
  badge: string;
  shortDesc: string;
  guaranteeTag: string;
}

export const ISOMORPHIC_DIFFICULTY_OPTIONS: IsomorphicDifficultyOption[] = [
  {
    id: "same_as_original",
    label: "Giữ nguyên 100% mức độ như đề gốc",
    badge: "Mặc định • Chuẩn 100%",
    shortDesc:
      "Bảo toàn tuyệt đối 100% độ khó, dạng câu hỏi, số bước biến đổi và độ sâu tư duy của từng câu trong đề gốc (phù hợp cả đề thường lẫn đề HSG).",
    guaranteeTag: "≥ 100% độ khó gốc"
  },
  {
    id: "harder",
    label: "Nâng cao hơn đề gốc",
    badge: "+1 bậc tư duy",
    shortDesc:
      "Giữ nguyên 100% dạng câu hỏi và cấu trúc đề gốc, tăng độ sâu lập luận, thêm lớp biến đổi ẩn/tham số hoặc bẫy tư duy sắc bén hơn.",
    guaranteeTag: "Khó hơn đề gốc"
  },
  {
    id: "olympiad_hsg",
    label: "Nâng cao chuẩn HSG Cấp Tỉnh / QG",
    badge: "Chuyên sâu HSG",
    shortDesc:
      "Giữ nguyên dạng bài & cấu trúc đề gốc, đẩy sâu kỹ thuật giải thi Học sinh giỏi (bổ đề nâng cao, bất đẳng thức, hàm đặc trưng, hình học phụ chặt chẽ).",
    guaranteeTag: "Đẳng cấp HSG"
  }
];

/**
 * Strictly normalizes difficultyMode.
 * NEVER supports any "easier" downgrade mode; defaults to "same_as_original" when omitted or invalid.
 */
export function normalizeIsomorphicDifficultyMode(
  mode: unknown
): IsomorphicDifficultyMode {
  if (mode === "harder" || mode === "olympiad_hsg") {
    return mode;
  }
  return "same_as_original";
}

export function detectHighRigorExam(params: {
  presetId?: string;
  difficultyMode?: IsomorphicDifficultyMode;
  examTitle?: string;
  examRigorTier?: string;
  customNotes?: string;
  items?: Array<{ cognitive_level?: string; difficulty_tier?: string; min_solution_steps?: number }>;
}): boolean {
  const mode = normalizeIsomorphicDifficultyMode(params.difficultyMode);
  if (params.presetId === "gifted_student" || mode === "olympiad_hsg" || mode === "harder") {
    return true;
  }
  const combinedMeta = `${params.examTitle || ""} ${params.examRigorTier || ""} ${params.customNotes || ""}`;
  if (
    /hsg|học\s*sinh\s*giỏi|chọn\s*đội\s*tuyển|olympic|chuyên|cấp\s*tỉnh|cấp\s*thành\s*phố|quốc\s*gia/i.test(
      combinedMeta
    )
  ) {
    return true;
  }
  const items = Array.isArray(params.items) ? params.items : [];
  if (items.length > 0) {
    const highCount = items.filter(
      (it) =>
        /vận\s*dụng\s*cao|hsg|olympic|chuyên/i.test(
          `${it.cognitive_level || ""} ${it.difficulty_tier || ""}`
        ) || Number(it.min_solution_steps || 0) >= 6
    ).length;
    if (highCount / items.length >= 0.35) return true;
  }
  return false;
}

/**
 * Builds the non-negotiable difficulty calibration & anti-downgrade contract
 * injected into Stage 2 (Exam Generation + Repair + Grading Guide + Matrix).
 */
export function buildDifficultyCalibrationDirective(params: {
  difficultyMode: IsomorphicDifficultyMode;
  examRigorTier?: string;
  examTitle?: string;
  isHsgExam?: boolean;
}): string {
  const mode = normalizeIsomorphicDifficultyMode(params.difficultyMode);
  const rigorLabel =
    params.examRigorTier?.trim() ||
    (params.isHsgExam
      ? "Đề thi Học sinh giỏi / Phân hóa chuyên sâu"
      : params.examTitle?.trim() || "Đề thi gốc của người dùng");

  const commonAntiDowngradeFloor = `CẤM TUYỆT ĐỐI GIẢM ĐỘ KHÓ (ANTI-DOWNGRADE INVARIANT — ÁP DỤNG CHO MỌI CÂU HỎI):
- SÀN ĐỘ KHÓ TỐI THIỂU PHẢI >= 100% ĐỀ GỐC. TUYỆT ĐỐI CẤM làm dễ đi bất kỳ câu nào so với đề gốc!
- CẤM rút gọn giả thiết, CẤM hạ bậc đa thức/phương trình/bất phương trình, CẤM giảm số ẩn/tham số/ràng buộc, CẤM lược bớt ý chứng minh hoặc chuyển câu HSG/Vận dụng cao thành bài tập cơ bản sách giáo khoa 1-2 bước!
- BẢO TOÀN 100% DẠNG CÂU HỎI: Giữ nguyên tuyệt đối dạng thức từng câu (Trắc nghiệm 4 phương án / Đúng-Sai 4 ý / Trả lời ngắn / Tự luận chứng minh-tìm GTLN, GTNN-biện luận...), đúng chủ đề, đúng cấu trúc các ý nhỏ (a, b, c...) và đúng kỹ thuật giải cốt lõi của đề gốc.`;

  if (mode === "harder") {
    return `=== CHẾ ĐỘ MỨC ĐỘ: NÂNG CAO HƠN ĐỀ GỐC (+1 BẬC TƯ DUY — KHÔNG ĐỔI DẠNG CÂU HỎI) ===
- Cấp độ đề gốc tham chiếu: "${rigorLabel}".
${commonAntiDowngradeFloor}
- YÊU CẦU NÂNG CAO CỤ THỂ CHO TỪNG CÂU:
  + Giữ nguyên 100% dạng bài và cấu trúc từng câu/ý như đề gốc, NHƯNG BẮT BUỘC NÂNG ĐỘ KHÓ CAO HƠN ĐỀ GỐC (+1 bậc tư duy).
  + Tăng chiều sâu biến đổi: bổ sung thêm 1 lớp đổi biến/đánh giá ẩn, tăng tính khéo léo của điều kiện ràng buộc hoặc tham số, tăng độ phân hóa của phương án nhiễu (trắc nghiệm) và tăng số bước lập luận chặt chẽ (>= min_solution_steps + 2 bước đối với câu tự luận/VDC).
  + Loại bỏ mọi lối giải tắt tầm thường; bài toán mới phải tinh tế, chặt chẽ và có nghiệm/đáp số đẹp, kiểm chứng chính xác 100%.`;
  }

  if (mode === "olympiad_hsg") {
    return `=== CHẾ ĐỘ MỨC ĐỘ: NÂNG CAO CHUẨN HSG CẤP TỈNH / QUỐC GIA (KHÔNG ĐỔI DẠNG CÂU HỎI) ===
- Cấp độ đề gốc tham chiếu: "${rigorLabel}".
${commonAntiDowngradeFloor}
- YÊU CẦU CHUẨN HSG CHUYÊN SÂU:
  + Giữ nguyên 100% dạng câu hỏi, cấu trúc các phần/ý và chuyên đề của đề gốc, đồng thời đẩy toàn bộ câu vận dụng / vận dụng cao / tự luận lên chuẩn đề thi chọn Học sinh giỏi Cấp Tỉnh / Thành phố / Quốc gia.
  + BẮT BUỘC sử dụng kỹ thuật tư duy sâu tương xứng đẳng cấp HSG: hàm đặc trưng ẩn, đánh giá bất đẳng thức nhiều bước (AM-GM chọn điểm rơi, Cauchy-Schwarz/Holder, tiếp tuyến, đổi biến lượng giác/đại số), phương trình hàm/dãy số truy hồi sâu, số học đồng dư/LTE/cấp số nguyên, tổ hợp bất biến/Dirichlet/đếm song ánh, hình học cần kẻ đường phụ/tứ giác nội tiếp/điểm cố định/hàng điểm điều hòa hoặc hình học không gian tối ưu đa bước.
  + MỌI bài tự luận HSG phải đủ chiều sâu (tối thiểu >= max(6, min_solution_steps + 2) bước biến đổi logic), đề bài phát biểu chuẩn mực học thuật, nghiệm/kết quả kiểm chứng chính xác 100%.`;
  }

  return `=== CHẾ ĐỘ MỨC ĐỘ: GIỮ NGUYÊN 100% MỨC ĐỘ & DẠNG CÂU HỎI NHƯ ĐỀ GỐC (MẶC ĐỊNH) ===
- Cấp độ đề gốc tham chiếu: "${rigorLabel}".
${commonAntiDowngradeFloor}
- YÊU CẦU TƯƠNG ĐƯƠNG 100% (STRICT ISOMORPHIC RIGOR):
  + TỪNG CÂU HỎI trong đề mới PHẢI đạt ĐÚNG 100% mức độ khó, bậc biểu thức, độ phức tạp tham số, độ dài số bước giải (>= min_solution_steps của câu gốc), độ tinh tế bẫy tư duy và tầm cỡ học thuật của câu tương ứng trong đề gốc.
  + Đặc biệt nếu đề gốc là ĐỀ THI HỌC SINH GIỎI (HSG cấp Huyện/Tỉnh/Thành phố/Quốc gia) hoặc có các câu Vận dụng cao chuyên sâu: MỌI câu tương ứng trong đề mới PHẢI đạt đúng đẳng cấp HSG tương đương đề gốc (giữ nguyên số tầng biến đổi, độ khó của bổ đề/đường phụ/bất đẳng thức/chứng minh), TUYỆT ĐỐI KHÔNG tự ý "làm mềm" hay đơn giản hóa thành bài tập luyện tập phổ thông!`;
}

/**
 * Comprehensive publication-grade SVG & parametric [REALWORLD_FIG] specification injected into Stage 2A & SVG repair calls.
 */
export const COMPLETE_SVG_DRAWING_RULES = `QUY CHUẨN VẼ HÌNH TOÁN HỌC CHÍNH XÁC 100% — ĐÚNG CÂU, KHÔNG LẶP HÌNH, KHÔNG VẼ CHO CÓ (BẮT BUỘC TUÂN THỦ):
0. KỶ LUẬT CHỌN CÂU & CHỐNG LẶP HÌNH (TUYỆT ĐỐI NGHIÊM CẤM VI PHẠM):
   - CHỈ chèn hình vẽ vào ĐÚNG câu hỏi thực sự cần hình minh họa (có nhãn \`[BẮT BUỘC CÓ HÌNH...]\` hoặc là bài hình học 3D/2D, đồ thị hàm số, bài toán thực tế có sơ đồ/mô hình/kích thước).
   - TUYỆT ĐỐI KHÔNG chèn hình vào các câu lý thuyết, đại số, giải phương trình, mũ-logarit thuần túy hoặc câu hỏi không liên quan đến hình vẽ!
   - TUYỆT ĐỐI KHÔNG sao chép hay lặp lại cùng một hình vẽ cho 2 câu hỏi khác nhau trong cùng một đề thi. Mỗi câu có hình PHẢI là hình vẽ RIÊNG khớp 100% với tên đỉnh, công thức hàm số, số đo, đơn vị và giả thiết của ĐÚNG câu đó.
   - ĐẶT ĐÚNG VỊ TRÍ: Chèn thẻ hình NGAY TRONG thân của ĐÚNG câu hỏi chứa nó (sau đề dẫn và TRƯỚC \`A./B./C./D.\` hoặc \`a)/b)/c)/d)\`).
1. ƯU TIÊN TUYỆT ĐỐI ENGINE THAM SỐ \`[REALWORLD_FIG:{...}]\` CHO ĐỘ CHÍNH XÁC TOÁN HỌC 100%:
   - **Hình học không gian 3D** (Chóp $S.ABCD$, $S.ABC$, tứ diện, chóp cụt, lăng trụ đứng/xiên, hình hộp, lập phương, hình nón, nón cụt, hình trụ, mặt cầu, hộp cắt góc tối ưu): BẮT BUỘC ưu tiên xuất \`[REALWORLD_FIG:{"type":"solid_3d",...}]\` để hệ thống tự tính phép chiếu 3D chuẩn sách giáo khoa, tự vẽ nét đứt khuất, góc vuông chân đường cao $SA \\perp (ABCD)$, mặt phẳng thiết diện, trung điểm $M, N$, trọng tâm $G$, kích thước $r, h, a$ khớp 100% đề bài — KHÔNG tự đoán tọa độ pixel thủ công cho hình 3D!
   - **Đồ thị hàm số & Diện tích miền phẳng / Parabol / Cổng vòm / Quỹ đạo**: BẮT BUỘC ưu tiên xuất \`[REALWORLD_FIG:{"type":"function_plot",...}]\` với đúng phương trình \`expr\`, \`xMin\`, \`xMax\`, \`asymptotes\`, \`shadedRegion\`, \`points\` khớp 100% hàm số trong đề!
   - **Bài toán thực tế đo đạc chiều cao/khoảng cách/góc nâng-hạ**: BẮT BUỘC ưu tiên xuất \`[REALWORLD_FIG:{"type":"triangle_survey",...}]\` với đúng độ dài, góc đo và tên điểm thực tế!
   - **Bài toán lực / vectơ / vận tốc / dòng chảy / sơ đồ hình phẳng tọa độ / biểu đồ thống kê / cây xác suất / dãy số**: Ưu tiên xuất \`[REALWORLD_FIG:{"type":"vector_physics"|"geometry_2d"|"statistics_chart"|"probability_tree"|"sequence_chart",...}]\`.
2. KHI NÀO DÙNG RAW \`<svg>\` TRỰC TIẾP (CHỈ DÙNG CHO HÌNH PHẲNG TỔNG HỢP PHỨC TẠP CHƯA CÓ TRONG TEMPLATE TRÊN, NHƯ ĐƯỜNG TRÒN TIẾP TUYẾN HSG):
   - Dùng \`<svg viewBox="0 0 440 320" width="420" height="305" xmlns="http://www.w3.org/2000/svg">\` có nền trắng \`<rect width="100%" height="100%" fill="#ffffff"/>\` và lề an toàn $\\ge 28\\text{px}$.
   - Phải tính tọa độ hình học chuẩn xác (tổng 3 góc, đường tròn đi đúng qua các đỉnh, tiếp tuyến vuông góc bán kính tại tiếp điểm, ký hiệu góc vuông \`<polyline>\`, chấm tròn đặc tại mọi điểm, nhãn \`<text>\` dùng Unicode thuần không chứa \`$\` hay \`\\frac\`, đặt lệch $10$–$16\\text{px}$ không đè lên nét vẽ).
   - TUYỆT ĐỐI CẤM hệ trục tọa độ trống không có đồ thị, CẤM hình vẽ sơ sài cho có, CẤM ghi số đo giả khác với số liệu của câu hỏi!`;

export interface SvgAuditIssue {
  svgIndex: number;
  startIndex: number;
  endIndex: number;
  svgCode: string;
  reasons: string[];
  questionContext: string;
}

// ============================================================================
// BASE64 / SVG-WRAPPER / FINGERPRINT / MISMATCH & DEDUP UTILITIES
// ============================================================================

const SVG_WRAPPER_TAG_RE =
  /<svg-wrapper\b[^>]*\bdata-svg\s*=\s*["']([^"']+)["'][^>]*>[\s\S]*?<\/svg-wrapper>/gi;

/**
 * Decodes base64 UTF-8 (or base64(encodeURIComponent(svg))) string stored in
 * <svg-wrapper data-svg="..."></svg-wrapper> safely in both Node.js and Browser.
 */
export function decodeSvgWrapperDataAttr(b64: string): string {
  if (!b64) return "";
  try {
    let decoded = "";
    if (typeof Buffer !== "undefined" && typeof Buffer.from === "function") {
      decoded = Buffer.from(b64, "base64").toString("utf8");
    } else {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      if (typeof TextDecoder !== "undefined") {
        decoded = new TextDecoder("utf-8").decode(bytes);
      } else {
        decoded = decodeURIComponent(escape(bin));
      }
    }
    if (decoded.trimStart().startsWith("%3C") || /%3Csvg/i.test(decoded.slice(0, 60))) {
      try {
        decoded = decodeURIComponent(decoded);
      } catch {
        // Keep raw decoded string if malformed URI sequence
      }
    }
    return decoded;
  } catch {
    return "";
  }
}

export interface ExtractedQuestionFigure {
  raw: string;
  svgCode: string;
  kind: "svg-wrapper" | "raw-svg";
  figureType: string;
  start: number;
  end: number;
}

/**
 * Extracts all rendered figures (<svg-wrapper data-svg="..."> and raw <svg>...</svg>)
 * from a single question block, preserving exact positions and decoded SVG markup.
 */
export function extractAllQuestionFigures(blockContent: string): ExtractedQuestionFigure[] {
  const results: ExtractedQuestionFigure[] = [];
  if (!blockContent) return results;

  const wrapperRanges: Array<{ start: number; end: number }> = [];
  const wrapperRe = new RegExp(SVG_WRAPPER_TAG_RE.source, "gi");
  let wm: RegExpExecArray | null;
  while ((wm = wrapperRe.exec(blockContent)) !== null) {
    const decoded = decodeSvgWrapperDataAttr(wm[1] || "").trim();
    const typeMatch = decoded.match(/data-figure-type\s*=\s*["']([^"']+)["']/i);
    results.push({
      raw: wm[0],
      svgCode: decoded,
      kind: "svg-wrapper",
      figureType: typeMatch ? typeMatch[1].toLowerCase() : "",
      start: wm.index,
      end: wm.index + wm[0].length
    });
    wrapperRanges.push({ start: wm.index, end: wm.index + wm[0].length });
  }

  const rawSvgRe = /<svg\b[\s\S]*?<\/svg>/gi;
  let sm: RegExpExecArray | null;
  while ((sm = rawSvgRe.exec(blockContent)) !== null) {
    const start = sm.index;
    const end = sm.index + sm[0].length;
    const insideWrapper = wrapperRanges.some((r) => start >= r.start && end <= r.end);
    if (insideWrapper) continue;
    const typeMatch = sm[0].match(/data-figure-type\s*=\s*["']([^"']+)["']/i);
    results.push({
      raw: sm[0],
      svgCode: sm[0].trim(),
      kind: "raw-svg",
      figureType: typeMatch ? typeMatch[1].toLowerCase() : "",
      start,
      end
    });
  }

  results.sort((a, b) => a.start - b.start);
  return results;
}

/**
 * Strips all visual tags (<svg-wrapper>, <svg>, [REALWORLD_FIG:...]) from question text
 * so relevance checks inspect strictly the mathematical stem, never the embedded figure itself.
 */
export function stripVisualMarkupFromQuestion(text: string): string {
  if (!text) return "";
  let s = text
    .replace(new RegExp(SVG_WRAPPER_TAG_RE.source, "gi"), " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/<svg\b[\s\S]*$/gi, " ");
  const marker = "[REALWORLD_FIG:";
  let idx = s.indexOf(marker);
  while (idx !== -1) {
    const jsonStart = s.indexOf("{", idx + marker.length);
    if (jsonStart === -1) break;
    let depth = 0;
    let inStr = false;
    let esc = false;
    let endPos = -1;
    for (let i = jsonStart; i < s.length; i++) {
      const ch = s[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
      } else {
        if (ch === '"') inStr = true;
        else if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) {
            endPos = i;
            break;
          }
        }
      }
    }
    if (endPos === -1) {
      s = s.slice(0, idx);
      break;
    }
    const closeBracket = s.indexOf("]", endPos);
    const cutEnd = closeBracket !== -1 ? closeBracket + 1 : endPos + 1;
    s = s.slice(0, idx) + " " + s.slice(cutEnd);
    idx = s.indexOf(marker, idx);
  }
  return s;
}

/**
 * Produces a deterministic structural fingerprint of an SVG so duplicate/repeated
 * figures across different questions in the same exam are caught 100% reliably
 * (even when whitespace or random marker IDs differ).
 */
export function computeSvgFingerprint(svgCode: string): string {
  const raw = String(svgCode || "").trim();
  if (!raw) return "";
  return raw
    .replace(/\bid\s*=\s*["'][^"']*["']/gi, "")
    .replace(/url\(#[^)]+\)/gi, "url(#id)")
    .replace(/data-figure-type\s*=\s*["'][^"']*["']/gi, "")
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(/\d+\.\d+/g, (num) => String(Math.round(Number(num))))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts explicit uppercase geometric point labels mentioned in a Vietnamese math question
 * (e.g. "S.ABCD", "tam giác ABC", "hình lập phương ABCD.A'B'C'D'", "đường tròn (O)", "điểm M, N, H").
 */
export function extractExpectedGeometricLabels(questionText: string): string[] {
  if (!questionText) return [];
  const text = stripVisualMarkupFromQuestion(questionText).replace(
    /\b(?:PHẦN|CÂU|BÀI|THPT|THCS|HSG|OMML|SVG|ABCD\s*PHƯƠNG\s*ÁN)\b/gi,
    " "
  );
  const labels = new Set<string>();

  const solidMatches = text.matchAll(
    /\b([A-Z])\.([A-Z]{3,5})\b|\b([A-Z]{3,4})\.([A-Z]'[A-Z]'[A-Z]'(?:[A-Z]')?)\b/g
  );
  for (const m of solidMatches) {
    if (m[1] && m[2]) {
      labels.add(m[1]);
      for (const ch of m[2]) labels.add(ch);
    }
    if (m[3] && m[4]) {
      for (const ch of m[3]) labels.add(ch);
      const primes = m[4].match(/[A-Z]'/g) || [];
      primes.forEach((p) => labels.add(p));
    }
  }

  const polyMatches = text.matchAll(
    /(?:tam\s+giác|tứ\s+giác|hình\s+(?:vuông|chữ\s+nhật|thoi|bình\s+hành|thang|chóp|lăng\s+trụ|hộp|lập\s+phương))\s+(?:đều\s+|cân\s+|vuông\s+|đứng\s+|tứ\s+giác\s+đều\s+)?\$?([A-Z]{3,4})(?:\.[A-Z']{3,8})?\$?/gi
  );
  for (const m of polyMatches) {
    if (m[1]) {
      for (const ch of m[1]) labels.add(ch);
    }
  }

  const circleMatches = text.matchAll(/đường\s+tròn\s+\$?\(([OI])(?:;[^)]+)?\)\$?/gi);
  for (const m of circleMatches) {
    if (m[1]) labels.add(m[1].toUpperCase());
  }

  if (/\bOxy\b/i.test(text) || /đồ\s+thị\s+hàm\s+số/i.test(text)) {
    labels.add("O");
    labels.add("x");
    labels.add("y");
  }

  return Array.from(labels).slice(0, 12);
}

const SOLID_3D_CUE_RE =
  /(?:hình\s+chóp|khối\s+chóp|tứ\s+diện|lăng\s+trụ|hình\s+hộp|khối\s+hộp|lập\s+phương|hình\s+nón|khối\s+nón|nón\s+cụt|hình\s+trụ|khối\s+trụ|mặt\s+cầu|khối\s+cầu|hình\s+cầu|hình\s+không\s+gian|khối\s+đa\s+diện|chóp\s+cụt|cạnh\s+bên|mặt\s+bên|đáy\s+là|đường\s+sinh|diện\s+tích\s+xung\s+quanh|thể\s+tích|cắt\s+bốn\s+góc|hộp\s+không\s+nắp|thùng\s+hình|bể\s+(?:nước|chứa)|lon\s+|cốc\s+|ly\s+|bồn\s+|mái\s+vòm|lều\s+|tháp\s+|\b[A-Z]\.[A-Z]{3,4}\b|\b[A-Z]{3,4}\.[A-Z]'[A-Z]'[A-Z]')/i;

const GRAPH_2D_CUE_RE =
  /(?:đồ\s+thị|hệ\s+trục\s+tọa\s+độ|\bOxy\b|parabol|hypebol|elip|tiệm\s+cận|hình\s+thang\s+cong|diện\s+tích\s+hình\s+phẳng|miền\s+phẳng|vòm\s+cổng|cổng\s+chào|cầu\s+vòm|quỹ\s+đạo|đường\s+cong|tiếp\s+tuyến|cực\s+trị|f'\(x\)|f\(x\)|hàm\s+số\s+\$?y\s*=)/i;

const GEOM_2D_CUE_RE =
  /(?:tam\s+giác|tứ\s+giác|đường\s+tròn|hình\s+vuông|hình\s+chữ\s+nhật|hình\s+thoi|hình\s+bình\s+hành|hình\s+thang|tiếp\s+tuyến|cát\s+tuyến|dây\s+cung|nội\s+tiếp|ngoại\s+tiếp|trực\s+tâm|trọng\s+tâm|mảnh\s+đất|khu\s+vườn|sân\s+vận\s+động|chiều\s+cao|góc\s+nâng|góc\s+hạ|giác\s+kế|ngọn\s+hải\s+đăng|tòa\s+nhà|tháp|cây\s+cột|khoảng\s+cách\s+giữa|vectơ|hợp\s+lực|lực\s+kéo|vận\s+tốc|dòng\s+chảy|mặt\s+phẳng\s+tọa\s+độ)/i;

const PROB_TREE_CUE_RE =
  /(?:xác\s+suất|biến\s+cố|rút\s+ngẫu\s+nhiên|chọn\s+ngẫu\s+nhiên|gieo\s+|tung\s+|bốc\s+|sơ\s+đồ\s+cây|xác\s+suất\s+có\s+điều\s+kiện|Bayes|toàn\s+phần)/i;

const STATS_CHART_CUE_RE =
  /(?:biểu\s+đồ|mẫu\s+số\s+liệu|tần\s+số|thống\s+kê|trung\s+bình|trung\s+vị|tứ\s+phân\s+vị|phương\s+sai|độ\s+lệch\s+chuẩn|doanh\s+thu|sản\s+lượng|ghép\s+nhóm)/i;

const SEQUENCE_CUE_RE = /(?:dãy\s+số|cấp\s+số\s+cộng|cấp\s+số\s+nhân|truy\s+hồi|u_n|u_\{n\})/i;

const QUESTION_REFERS_TO_FIGURE_RE =
  /(?:như\s+hình\s+vẽ|hình\s+vẽ\s+(?:bên|dưới|sau)|hình\s+bên|đồ\s+thị\s+(?:hàm\s+số\s+)?(?:như\s+hình|bên\s+dưới|sau\s+đây)|mô\s+hình\s+như\s+hình|xem\s+hình\s+vẽ|hình\s+minh\s+họa\s+(?:bên|dưới|sau)|sơ\s+đồ\s+(?:bên|dưới|sau|như\s+hình))/i;

/**
 * Checks whether an embedded SVG figure is semantically/mathematically MISMATCHED
 * with the specific question it sits inside.
 */
export function isFigureMismatchedWithQuestion(
  svgCode: string,
  questionText: string
): string | null {
  const raw = String(svgCode || "").trim();
  const cleanQ = stripVisualMarkupFromQuestion(questionText || "");
  if (!raw || !cleanQ) return null;

  const typeMatch = raw.match(/data-figure-type\s*=\s*["']([^"']+)["']/i);
  const figType = typeMatch ? typeMatch[1].toLowerCase() : "";

  const textLabels: string[] = [];
  const textRe = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = textRe.exec(raw)) !== null) {
    const cleaned = tm[1].replace(/<[^>]+>/g, "").trim();
    if (cleaned) textLabels.push(cleaned);
  }
  const joinedLabels = textLabels.join(" ");

  const has3DCue = SOLID_3D_CUE_RE.test(cleanQ);
  const hasGraphCue = GRAPH_2D_CUE_RE.test(cleanQ);
  const hasGeom2DCue = GEOM_2D_CUE_RE.test(cleanQ);
  const hasProbCue = PROB_TREE_CUE_RE.test(cleanQ);
  const hasStatsCue = STATS_CHART_CUE_RE.test(cleanQ);
  const hasSeqCue = SEQUENCE_CUE_RE.test(cleanQ);
  const refersToFigure = QUESTION_REFERS_TO_FIGURE_RE.test(cleanQ);

  if (
    !has3DCue &&
    !hasGraphCue &&
    !hasGeom2DCue &&
    !hasProbCue &&
    !hasStatsCue &&
    !hasSeqCue &&
    !refersToFigure
  ) {
    return "Hình vẽ đặt nhầm vào câu hỏi đại số/lý thuyết thuần túy không cần hình";
  }

  const looksLike3DSvg =
    figType === "solid_3d" ||
    /(?:Hình\s+chóp|Lăng\s+trụ|Hình\s+lập\s+phương|Hình\s+hộp|Hình\s+nón|Hình\s+trụ|Mặt\s+cầu|Tứ\s+diện|Nón\s+cụt)/i.test(
      joinedLabels
    );
  if (looksLike3DSvg && !has3DCue) {
    return "Hình khối không gian 3D bị đặt nhầm vào câu hỏi không phải hình học không gian";
  }

  const looksLikePlotSvg =
    figType === "function_plot" ||
    (textLabels.some((t) => t === "O") &&
      textLabels.some((t) => t === "x") &&
      textLabels.some((t) => t === "y") &&
      !hasGeom2DCue &&
      !has3DCue);
  if (looksLikePlotSvg && !hasGraphCue && !refersToFigure) {
    return "Đồ thị hàm số Oxy bị đặt nhầm vào câu hỏi không liên quan đồ thị";
  }
  if (figType === "function_plot" && has3DCue && !hasGraphCue) {
    return "Đồ thị 2D Oxy bị đặt nhầm vào câu hỏi hình học không gian 3D";
  }

  if (
    figType === "triangle_survey" &&
    !hasGeom2DCue &&
    !/(?:góc|chiều\s+cao|khoảng\s+cách|tam\s+giác|tháp|cột|cây|tòa\s+nhà|tàu|máy\s+bay|đo\s+đạc)/i.test(
      cleanQ
    )
  ) {
    return "Sơ đồ tam giác đo đạc bị đặt nhầm vào câu hỏi không có bài toán đo đạc/góc";
  }

  if (figType === "probability_tree" && !hasProbCue) {
    return "Sơ đồ cây xác suất bị đặt nhầm vào câu hỏi không phải xác suất";
  }

  if (figType === "statistics_chart" && !hasStatsCue) {
    return "Biểu đồ thống kê bị đặt nhầm vào câu hỏi không có dữ liệu thống kê";
  }

  if (figType === "sequence_chart" && !hasSeqCue && !hasGraphCue) {
    return "Biểu đồ dãy số bị đặt nhầm vào câu hỏi không phải dãy số";
  }

  if (!figType) {
    const svgUnits = Array.from(
      joinedLabels.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(?:cm|mm|dm|m|km|°)\b/gi)
    ).map((m) => m[1].replace(",", "."));
    const qUnits = Array.from(
      cleanQ.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(?:cm|mm|dm|m|km|°|\\circ)\b/gi)
    ).map((m) => m[1].replace(",", "."));
    const uniqueSvgNums = Array.from(new Set(svgUnits));
    const qNumSet = new Set(qUnits);
    if (uniqueSvgNums.length >= 2 && qNumSet.size >= 1) {
      const anyMatch = uniqueSvgNums.some((n) => qNumSet.has(n));
      if (!anyMatch) {
        return `Số đo trên hình vẽ (${uniqueSvgNums.join(", ")}) không khớp với số liệu trong câu hỏi`;
      }
    }
  }

  return null;
}

/**
 * Evaluates whether a single <svg>...</svg> block is complete and publication-grade.
 */
export function inspectSvgCompleteness(
  svgCode: string,
  questionContext = ""
): string[] {
  const reasons: string[] = [];
  const raw = String(svgCode || "").trim();

  if (!raw || !/^<svg\b/i.test(raw) || !/<\/svg>\s*$/i.test(raw)) {
    reasons.push("Thiếu thẻ mở <svg> hoặc bị cắt cụt thiếu thẻ đóng </svg>");
    return reasons;
  }

  const mismatch = isFigureMismatchedWithQuestion(raw, questionContext);
  if (mismatch) {
    reasons.push(mismatch);
  }

  const isParametric = /data-figure-type\s*=\s*["'][^"']+["']/i.test(raw);
  if (isParametric) {
    return reasons;
  }

  if (!/viewBox\s*=\s*["'][^"']+["']/i.test(raw)) {
    reasons.push("Thiếu thuộc tính viewBox nên hình dễ bị cắt lệch");
  }

  const withoutBgRect = raw.replace(
    /<rect\b[^>]*width\s*=\s*["'](?:100%|\d+(?:\.\d+)?)["'][^>]*fill\s*=\s*["'](?:#fff|#ffffff|white|none)["'][^>]*\/?>/gi,
    ""
  );
  const primitives =
    withoutBgRect.match(/<(?:line|path|circle|ellipse|polygon|polyline|rect)\b/gi) || [];

  if (primitives.length < 5) {
    reasons.push(`Hình vẽ quá sơ sài (chỉ có ${primitives.length} nét/đối tượng hình học, cần >= 5)`);
  }

  const textLabels: string[] = [];
  const textRe = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = textRe.exec(raw)) !== null) {
    const cleaned = tm[1].replace(/<[^>]+>/g, "").trim();
    if (cleaned) textLabels.push(cleaned);
  }

  if (textLabels.length < 2) {
    reasons.push(`Thiếu nhãn chữ trên hình (chỉ có ${textLabels.length} nhãn <text>, cần >= 2)`);
  }

  const joinedLabels = textLabels.join(" ");
  if (
    /hình\s*minh\s*họa|placeholder|todo|chưa\s*vẽ|diagram\s*here/i.test(joinedLabels)
  ) {
    reasons.push("Chứa nhãn giữ chỗ (placeholder) thay vì hình vẽ thực tế");
  }

  if (/\$[^$]+\$|\\(?:frac|sqrt|alpha|beta|pi|vec)\b/.test(joinedLabels)) {
    reasons.push("Chứa cú pháp LaTeX ($...$ hoặc \\frac) bên trong thẻ <text> của SVG");
  }

  const cleanContext = stripVisualMarkupFromQuestion(questionContext);
  const expectedLabels = extractExpectedGeometricLabels(cleanContext);
  if (expectedLabels.length >= 3) {
    const labelSet = new Set(
      textLabels.flatMap((t) =>
        t
          .replace(/[′’`]/g, "'")
          .split(/[\s,;:=()]+/)
          .filter(Boolean)
      )
    );
    const missing = expectedLabels.filter((lbl) => {
      if (labelSet.has(lbl)) return false;
      return !textLabels.some((t) => t.replace(/[′’`]/g, "'").includes(lbl));
    });
    if (missing.length >= 2 && missing.length / expectedLabels.length >= 0.34) {
      reasons.push(
        `Thiếu nhãn đỉnh/trục quan trọng so với đề bài: ${missing.join(", ")}`
      );
    }
  }

  if (
    /(?:hình\s+chóp|lăng\s+trụ|hình\s+hộp|hình\s+lập\s+phương|hình\s+nón|hình\s+trụ|mặt\s+cầu|khối\s+chóp|tứ\s+diện)/i.test(
      cleanContext
    ) &&
    !/stroke-dasharray/i.test(raw)
  ) {
    reasons.push("Hình không gian 3D thiếu nét đứt (stroke-dasharray) cho các cạnh khuất/đường cao");
  }

  const looksLikeGraphSvg =
    (textLabels.some((t) => t === "O") &&
      textLabels.some((t) => t === "x") &&
      textLabels.some((t) => t === "y")) ||
    /(?:đồ\s+thị\s+hàm\s+số|hình\s+thang\s+cong|tiệm\s+cận|parabol|hệ\s+trục\s+tọa\s+độ\s+Oxy)/i.test(
      cleanContext
    );

  if (looksLikeGraphSvg) {
    const pathMatches = Array.from(raw.matchAll(/<path\b[^>]*\bd\s*=\s*["']([^"']+)["'][^>]*>/gi));
    let hasNonFlatCurve = false;
    for (const pm of pathMatches) {
      const tag = pm[0];
      const dAttr = pm[1];
      if (/stroke-dasharray/i.test(tag)) continue;
      const coords = Array.from(dAttr.matchAll(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/g));
      if (coords.length >= 3) {
        const ys = coords.map((c) => Number(c[2])).filter((n) => Number.isFinite(n));
        const xs = coords.map((c) => Number(c[1])).filter((n) => Number.isFinite(n));
        if (ys.length >= 3 && xs.length >= 3) {
          const ySpan = Math.max(...ys) - Math.min(...ys);
          const xSpan = Math.max(...xs) - Math.min(...xs);
          if (ySpan >= 8 && xSpan >= 10) {
            hasNonFlatCurve = true;
            break;
          }
        }
      }
    }
    if (!hasNonFlatCurve) {
      const largeShapes = Array.from(raw.matchAll(/<(?:circle|ellipse)\b[^>]*>/gi)).some((m) => {
        const rM = m[0].match(/\brx?\s*=\s*["'](\d+(?:\.\d+)?)["']/i);
        return rM && Number(rM[1]) >= 12;
      });
      const slopedLines = Array.from(raw.matchAll(/<line\b[^>]*>/gi)).some((m) => {
        if (/stroke-dasharray/i.test(m[0])) return false;
        const x1 = Number(m[0].match(/\bx1\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
        const y1 = Number(m[0].match(/\by1\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
        const x2 = Number(m[0].match(/\bx2\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
        const y2 = Number(m[0].match(/\by2\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
        return (
          Number.isFinite(x1) &&
          Number.isFinite(y1) &&
          Number.isFinite(x2) &&
          Number.isFinite(y2) &&
          Math.abs(x2 - x1) >= 25 &&
          Math.abs(y2 - y1) >= 15
        );
      });
      if (largeShapes || slopedLines) {
        hasNonFlatCurve = true;
      }
    }
    if (!hasNonFlatCurve) {
      reasons.push(
        "Đồ thị chỉ có hệ trục tọa độ hoặc đường phẳng y = 0, chưa vẽ đường cong đồ thị thực tế"
      );
    }
  }

  return reasons;
}

function normalizeSectionBucket(rawSection: string): string {
  const s = String(rawSection || "")
    .replace(/[*#`_<>\/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (!s) return "";
  if (/(?:phần\s*iv\b|phần\s*4\b|\btự\s*luận\b)/i.test(s)) return "part4";
  if (/(?:phần\s*iii\b|phần\s*3\b|trả\s*lời\s*ngắn)/i.test(s)) return "part3";
  if (/(?:phần\s*ii\b|phần\s*2\b|đúng\s*[-/–]?\s*sai)/i.test(s)) return "part2";
  if (/(?:phần\s*i\b|phần\s*1\b|nhiều\s*phương\s*án|trắc\s*nghiệm\s*khách\s*quan|trắc\s*nghiệm\s*4)/i.test(s)) {
    return "part1";
  }
  if (/^a\.\s*trắc\s*nghiệm/i.test(s)) return "part1";
  if (/^b\.\s*tự\s*luận/i.test(s)) return "part4";
  return s.slice(0, 32);
}

export interface QuestionBlock {
  index: number;
  header: string;
  sectionLabel: string;
  sectionBucket: string;
  qNumber: number | null;
  startIndex: number;
  endIndex: number;
  content: string;
}

const SECTION_HEADING_SCAN_RE =
  /(?:^|\n)[ \t]*(?:#{1,4}[ \t]*|\*{0,2}|<strong>)?(?:(PHẦN\s*(?:IV|I{1,3}|[1-4]|TỰ\s*LUẬN|TRẮC\s*NGHIỆM)[^\n]{0,110})|((?:A|B)\.\s*(?:TRẮC\s*NGHIỆM|TỰ\s*LUẬN)[^\n]{0,90}))/gi;

export function splitExamIntoQuestionBlocks(examMarkdown: string): QuestionBlock[] {
  const md = String(examMarkdown || "");

  const sectionPositions: Array<{ idx: number; label: string; bucket: string }> = [];
  const secRe = new RegExp(SECTION_HEADING_SCAN_RE.source, "gi");
  let sm: RegExpExecArray | null;
  while ((sm = secRe.exec(md)) !== null) {
    const startPos = sm[0].startsWith("\n") ? sm.index + 1 : sm.index;
    const label = (sm[1] || sm[2] || sm[0])
      .replace(/[*#`_<>\/]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    sectionPositions.push({
      idx: startPos,
      label,
      bucket: normalizeSectionBucket(label)
    });
  }

  const headerRe =
    /(?:^|\n)[ \t]*(?:<strong>|\*{1,2})?(?:Câu|Bài)\s+(\d+)\b[^\n]*/gi;
  const starts: Array<{ idx: number; header: string; qNum: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = headerRe.exec(md)) !== null) {
    const startPos = m[0].startsWith("\n") ? m.index + 1 : m.index;
    starts.push({
      idx: startPos,
      header: m[0].trim(),
      qNum: Number(m[1]) || 0
    });
  }

  const blocks: QuestionBlock[] = [];
  for (let i = 0; i < starts.length; i++) {
    const cur = starts[i];
    let nextIdx = i + 1 < starts.length ? starts[i + 1].idx : md.length;

    const nextSec = sectionPositions.find((sp) => sp.idx > cur.idx && sp.idx < nextIdx);
    if (nextSec) {
      nextIdx = nextSec.idx;
    }
    const endMarkerRel = md.slice(cur.idx, nextIdx).search(/\n[ \t]*---\s*HẾT\s*---/i);
    if (endMarkerRel !== -1) {
      nextIdx = cur.idx + endMarkerRel;
    }

    let activeSecLabel = "";
    let activeSecBucket = "";
    for (let s = sectionPositions.length - 1; s >= 0; s--) {
      if (sectionPositions[s].idx <= cur.idx) {
        activeSecLabel = sectionPositions[s].label;
        activeSecBucket = sectionPositions[s].bucket;
        break;
      }
    }

    blocks.push({
      index: i,
      header: cur.header,
      sectionLabel: activeSecLabel,
      sectionBucket: activeSecBucket,
      qNumber: cur.qNum || null,
      startIndex: cur.idx,
      endIndex: nextIdx,
      content: md.slice(cur.idx, nextIdx)
    });
  }
  return blocks;
}

export interface SanitizeExamFiguresResult {
  markdown: string;
  removedCount: number;
  duplicateBlocks: number[];
  mismatchedBlocks: number[];
}

export function sanitizeAndDeduplicateExamFigures(
  examMarkdown: string,
  _blueprintItems: Array<any> = []
): SanitizeExamFiguresResult {
  if (!examMarkdown) {
    return { markdown: examMarkdown, removedCount: 0, duplicateBlocks: [], mismatchedBlocks: [] };
  }

  const blocks = splitExamIntoQuestionBlocks(examMarkdown);
  if (blocks.length === 0) {
    return {
      markdown: resolveRealWorldFiguresInText(examMarkdown, false),
      removedCount: 0,
      duplicateBlocks: [],
      mismatchedBlocks: []
    };
  }

  const seenExamFingerprints = new Set<string>();
  const duplicateBlocks: number[] = [];
  const mismatchedBlocks: number[] = [];
  let removedCount = 0;
  const rewrittenBlocks: Array<{ start: number; end: number; newContent: string }> = [];

  for (const block of blocks) {
    let blockContent = resolveRealWorldFiguresInText(block.content, false);
    const figs = extractAllQuestionFigures(blockContent);
    if (figs.length > 0) {
      const seenInsideBlock = new Set<string>();
      const toRemove: Array<{ start: number; end: number }> = [];

      for (const fig of figs) {
        if (!fig.svgCode || !/^<svg\b/i.test(fig.svgCode)) {
          toRemove.push({ start: fig.start, end: fig.end });
          removedCount++;
          continue;
        }

        const mismatchReason = isFigureMismatchedWithQuestion(fig.svgCode, blockContent);
        if (mismatchReason) {
          toRemove.push({ start: fig.start, end: fig.end });
          removedCount++;
          if (!mismatchedBlocks.includes(block.index)) {
            mismatchedBlocks.push(block.index);
          }
          continue;
        }

        const fp = computeSvgFingerprint(fig.svgCode);
        if (fp) {
          if (seenInsideBlock.has(fp)) {
            toRemove.push({ start: fig.start, end: fig.end });
            removedCount++;
            continue;
          }
          if (seenExamFingerprints.has(fp)) {
            toRemove.push({ start: fig.start, end: fig.end });
            removedCount++;
            if (!duplicateBlocks.includes(block.index)) {
              duplicateBlocks.push(block.index);
            }
            continue;
          }
          seenInsideBlock.add(fp);
          seenExamFingerprints.add(fp);
        }
      }

      if (toRemove.length > 0) {
        toRemove.sort((a, b) => b.start - a.start);
        for (const r of toRemove) {
          blockContent = blockContent.slice(0, r.start) + blockContent.slice(r.end);
        }
        blockContent = blockContent.replace(/\n{3,}/g, "\n\n");
      }
    }

    if (blockContent !== block.content) {
      rewrittenBlocks.push({
        start: block.startIndex,
        end: block.endIndex,
        newContent: blockContent
      });
    }
  }

  let out = examMarkdown;
  for (let i = rewrittenBlocks.length - 1; i >= 0; i--) {
    const rw = rewrittenBlocks[i];
    out = out.slice(0, rw.start) + rw.newContent + out.slice(rw.end);
  }

  return {
    markdown: out.replace(/\n{3,}/g, "\n\n"),
    removedCount,
    duplicateBlocks,
    mismatchedBlocks
  };
}

export function sanitizeSimilarExamQuestionsVisuals<
  T extends { id?: any; content?: string; solution?: string }
>(questions: T[]): T[] {
  if (!Array.isArray(questions) || questions.length === 0) return questions;
  const seenExamFingerprints = new Set<string>();

  return questions.map((q) => {
    let content = typeof q.content === "string" ? q.content : "";
    let solution = typeof q.solution === "string" ? q.solution : "";

    if (content) {
      content = resolveRealWorldFiguresInText(content, false);
      const figs = extractAllQuestionFigures(content);
      if (figs.length > 0) {
        const seenInQ = new Set<string>();
        const toRemove: Array<{ start: number; end: number }> = [];
        for (const fig of figs) {
          if (!fig.svgCode || !/^<svg\b/i.test(fig.svgCode)) {
            toRemove.push({ start: fig.start, end: fig.end });
            continue;
          }
          if (isFigureMismatchedWithQuestion(fig.svgCode, content)) {
            toRemove.push({ start: fig.start, end: fig.end });
            continue;
          }
          const fp = computeSvgFingerprint(fig.svgCode);
          if (fp) {
            if (seenInQ.has(fp) || seenExamFingerprints.has(fp)) {
              toRemove.push({ start: fig.start, end: fig.end });
              continue;
            }
            seenInQ.add(fp);
            seenExamFingerprints.add(fp);
          }
        }
        if (toRemove.length > 0) {
          toRemove.sort((a, b) => b.start - a.start);
          for (const r of toRemove) {
            content = content.slice(0, r.start) + content.slice(r.end);
          }
          content = content.replace(/\n{3,}/g, "\n\n").trim();
        }
      }
    }

    if (solution && /\[REALWORLD_FIG:/i.test(solution)) {
      const marker = "@@SOL_CTX_SPLIT@@";
      const resolvedCombo = resolveRealWorldFiguresInText(
        `${stripVisualMarkupFromQuestion(content)}\n${marker}\n${solution}`,
        false
      );
      const splitIdx = resolvedCombo.indexOf(marker);
      if (splitIdx !== -1) {
        solution = resolvedCombo.slice(splitIdx + marker.length).trim();
      }
    }

    return {
      ...q,
      content,
      ...(typeof q.solution === "string" ? { solution } : {})
    };
  });
}

export interface SvgRepairTask {
  kind: "replace_existing" | "insert_missing";
  blockIndex: number;
  questionHeader: string;
  questionText: string;
  existingSvg?: string;
  visualDescription?: string;
  visualElements?: string[];
  reasons: string[];
}

function isBlockSemanticallyCompatibleWithVisualBp(
  blockContent: string,
  bpItem: { topic?: string; subtopic?: string; visual_description?: string }
): boolean {
  const cleanQ = stripVisualMarkupFromQuestion(blockContent);
  if (QUESTION_REFERS_TO_FIGURE_RE.test(cleanQ)) return true;

  const bpMeta = `${bpItem.topic || ""} ${bpItem.subtopic || ""} ${bpItem.visual_description || ""}`;
  const bpIs3D = SOLID_3D_CUE_RE.test(bpMeta);
  const bpIsGraph = GRAPH_2D_CUE_RE.test(bpMeta);
  const bpIsGeom2D = GEOM_2D_CUE_RE.test(bpMeta);
  const bpIsProb = PROB_TREE_CUE_RE.test(bpMeta);
  const bpIsStats = STATS_CHART_CUE_RE.test(bpMeta);

  if (bpIs3D) return SOLID_3D_CUE_RE.test(cleanQ);
  if (bpIsGraph) return GRAPH_2D_CUE_RE.test(cleanQ);
  if (bpIsGeom2D) return GEOM_2D_CUE_RE.test(cleanQ) || SOLID_3D_CUE_RE.test(cleanQ);
  if (bpIsProb) return PROB_TREE_CUE_RE.test(cleanQ);
  if (bpIsStats) return STATS_CHART_CUE_RE.test(cleanQ);

  return (
    SOLID_3D_CUE_RE.test(cleanQ) ||
    GRAPH_2D_CUE_RE.test(cleanQ) ||
    GEOM_2D_CUE_RE.test(cleanQ) ||
    PROB_TREE_CUE_RE.test(cleanQ) ||
    STATS_CHART_CUE_RE.test(cleanQ)
  );
}

export function auditExamMarkdownSvgs(
  examMarkdown: string,
  blueprintItems: Array<{
    id?: string;
    section?: string;
    topic?: string;
    subtopic?: string;
    requires_svg?: boolean;
    visual_description?: string;
    visual_elements?: string[];
  }> = [],
  flaggedBlockIndices?: Set<number>
): SvgRepairTask[] {
  const tasks: SvgRepairTask[] = [];
  const blocks = splitExamIntoQuestionBlocks(examMarkdown);
  if (blocks.length === 0) return tasks;

  const svgBlueprintItems = blueprintItems
    .map((it, idx) => ({
      item: it,
      bpIndex: idx,
      sectionBucket: normalizeSectionBucket(`${it?.section || ""} ${it?.id || ""}`),
      qNum: (() => {
        const m = String(it?.id || "").match(/(?:Câu|Bài)\s*(\d+)\b/i);
        return m ? Number(m[1]) : null;
      })()
    }))
    .filter(({ item: it }) =>
      Boolean(it?.requires_svg) ||
      Boolean(
        it?.visual_description &&
          /hình|đồ\s+thị|đường\s+tròn|tam\s+giác|tứ\s+giác|chóp|lăng\s+trụ|nón|trụ|cầu|parabol|hệ\s+trục/i.test(
            it.visual_description
          ) &&
          !/bảng\s+(?:tần\s+số|số\s+liệu|biến\s+thiên|giá\s+trị|phân\s+bố)/i.test(
            it.visual_description
          )
      )
    );

  const usedBlueprintIndices = new Set<number>();
  const findMatchingBlueprintItem = (block: QuestionBlock) => {
    if (svgBlueprintItems.length === 0 || block.qNumber === null) return undefined;

    const exactMatch = svgBlueprintItems.find(
      (entry) =>
        !usedBlueprintIndices.has(entry.bpIndex) &&
        entry.qNum === block.qNumber &&
        Boolean(block.sectionBucket) &&
        Boolean(entry.sectionBucket) &&
        entry.sectionBucket === block.sectionBucket &&
        isBlockSemanticallyCompatibleWithVisualBp(block.content, entry.item)
    );
    if (exactMatch) {
      usedBlueprintIndices.add(exactMatch.bpIndex);
      return exactMatch.item;
    }

    const fallbackMatch = svgBlueprintItems.find(
      (entry) =>
        !usedBlueprintIndices.has(entry.bpIndex) &&
        entry.qNum === block.qNumber &&
        (!block.sectionBucket || !entry.sectionBucket) &&
        isBlockSemanticallyCompatibleWithVisualBp(block.content, entry.item)
    );
    if (fallbackMatch) {
      usedBlueprintIndices.add(fallbackMatch.bpIndex);
      return fallbackMatch.item;
    }

    return undefined;
  };

  for (const block of blocks) {
    const figs = extractAllQuestionFigures(block.content);
    const matchedBp = findMatchingBlueprintItem(block);
    const cleanText = stripVisualMarkupFromQuestion(block.content);
    const refersToFigure = QUESTION_REFERS_TO_FIGURE_RE.test(cleanText);
    const wasFlagged = Boolean(flaggedBlockIndices?.has(block.index));

    const hasOpenSvg = /<svg\b/i.test(block.content);
    if (hasOpenSvg && figs.length === 0) {
      tasks.push({
        kind: "replace_existing",
        blockIndex: block.index,
        questionHeader: block.header,
        questionText: block.content,
        existingSvg: block.content.slice(block.content.search(/<svg\b/i)),
        visualDescription: matchedBp?.visual_description,
        visualElements: matchedBp?.visual_elements,
        reasons: ["Thẻ <svg> bị cắt cụt (thiếu thẻ đóng </svg>)"]
      });
      continue;
    }

    if (figs.length > 0) {
      for (const fig of figs) {
        const reasons = inspectSvgCompleteness(fig.svgCode, block.content);
        if (reasons.length > 0) {
          tasks.push({
            kind: "replace_existing",
            blockIndex: block.index,
            questionHeader: block.header,
            questionText: block.content,
            existingSvg: fig.raw,
            visualDescription: matchedBp?.visual_description,
            visualElements: matchedBp?.visual_elements,
            reasons
          });
        }
      }
    } else if (refersToFigure || matchedBp?.requires_svg) {
      const reasons: string[] = [];
      if (wasFlagged) {
        reasons.push(
          "Hình cũ bị trùng lặp hoặc không khớp câu hỏi nên đã bị gỡ — BẮT BUỘC dựng hình RIÊNG khớp 100% giả thiết & số liệu câu này"
        );
      } else if (matchedBp?.requires_svg) {
        reasons.push(
          `Blueprint yêu cầu hình vẽ (${matchedBp.id || block.header}) nhưng câu hỏi chưa có hình minh họa`
        );
      } else {
        reasons.push("Câu hỏi có nhắc tới hình vẽ/đồ thị nhưng chưa chèn hình minh họa");
      }
      tasks.push({
        kind: "insert_missing",
        blockIndex: block.index,
        questionHeader: block.header,
        questionText: block.content,
        visualDescription: matchedBp?.visual_description,
        visualElements: matchedBp?.visual_elements,
        reasons
      });
    }
  }

  return tasks;
}

export function extractCleanSvgBlock(rawAiResponse: string): string | null {
  if (!rawAiResponse) return null;
  let s = String(rawAiResponse)
    .replace(/```(?:svg|xml|html)?\s*/gi, "")
    .replace(/```/g, "")
    .trim();
  const m = s.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (!m) return null;
  let svg = m[0].trim();
  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/^<svg\b/i, '<svg viewBox="0 0 440 320"');
  }
  svg = svg.replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/gi, (_full, attrs, inner) => {
    let cleaned = String(inner).replace(/\$/g, "");
    cleaned = cleaned
      .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, "$1/$2")
      .replace(/\\sqrt\s*\{([^{}]+)\}/g, (_m, arg: string) =>
        arg.trim().length <= 2 ? `√${arg.trim()}` : `√(${arg.trim()})`
      )
      .replace(/\\pi\b/g, "π")
      .replace(/\\infty\b/g, "∞")
      .replace(/\\alpha\b/g, "α")
      .replace(/\\beta\b/g, "β")
      .replace(/\\gamma\b/g, "γ")
      .replace(/\\Delta\b/g, "Δ")
      .replace(/\\le(?:q)?\b/g, "≤")
      .replace(/\\ge(?:q)?\b/g, "≥")
      .replace(/\\neq?\b/g, "≠")
      .replace(/\\cdot\b/g, "·")
      .replace(/\\times\b/g, "×")
      .replace(/\\pm\b/g, "±");
    return `<text${attrs}>${cleaned}</text>`;
  });
  return svg;
}

export function extractAndResolveRepairVisual(
  rawAiResponse: string,
  questionContext: string
): { markup: string; decodedSvg: string; isParametric: boolean } | null {
  if (!rawAiResponse) return null;
  const cleanedResp = String(rawAiResponse)
    .replace(/```(?:json|svg|xml|html|text)?\s*/gi, "")
    .replace(/```/g, "")
    .trim();

  if (/\[REALWORLD_FIG:/i.test(cleanedResp)) {
    const marker = "@@REPAIR_FIG_CTX@@";
    const combo = `${stripVisualMarkupFromQuestion(questionContext)}\n${marker}\n${cleanedResp}`;
    const resolved = resolveRealWorldFiguresInText(combo, false);
    const splitIdx = resolved.indexOf(marker);
    const tail = splitIdx !== -1 ? resolved.slice(splitIdx + marker.length) : resolved;
    const figs = extractAllQuestionFigures(tail);
    if (figs.length > 0 && figs[0].svgCode && /^<svg\b/i.test(figs[0].svgCode)) {
      return {
        markup: figs[0].raw,
        decodedSvg: figs[0].svgCode,
        isParametric: true
      };
    }
  }

  const rawSvg = extractCleanSvgBlock(cleanedResp);
  if (rawSvg) {
    return {
      markup: rawSvg,
      decodedSvg: rawSvg,
      isParametric: false
    };
  }

  return null;
}

export function compactInlineTableSvgs(markdown: string): string {
  if (!markdown || !/<svg\b/i.test(markdown)) return markdown;
  return markdown.replace(/<svg\b[\s\S]*?<\/svg>/gi, (svg, offset) => {
    const lineStart = markdown.lastIndexOf("\n", offset) + 1;
    const prefix = markdown.slice(lineStart, offset);
    if (/^\s*\|/.test(prefix)) {
      return svg.replace(/\r?\n\s*/g, " ").replace(/>\s+</g, "><");
    }
    return svg;
  });
}

export function applySvgRepairsToExamMarkdown(
  examMarkdown: string,
  repairs: Array<{ task: SvgRepairTask; newSvg: string }>
): string {
  if (!repairs || repairs.length === 0) return examMarkdown;
  const blocks = splitExamIntoQuestionBlocks(examMarkdown);
  if (blocks.length === 0) return examMarkdown;

  const sorted = [...repairs].sort((a, b) => b.task.blockIndex - a.task.blockIndex);
  let updated = examMarkdown;

  for (const { task, newSvg } of sorted) {
    const block = blocks[task.blockIndex];
    if (!block) continue;

    let newBlockContent = block.content;
    if (task.kind === "replace_existing" && task.existingSvg) {
      if (newBlockContent.includes(task.existingSvg)) {
        newBlockContent = newBlockContent.replace(task.existingSvg, `\n\n${newSvg}\n\n`);
      } else if (/<svg-wrapper\b/i.test(newBlockContent)) {
        newBlockContent = newBlockContent.replace(
          new RegExp(SVG_WRAPPER_TAG_RE.source, "i"),
          `\n\n${newSvg}\n\n`
        );
      } else {
        newBlockContent = newBlockContent.replace(/<svg\b[\s\S]*?(?:<\/svg>|$)/i, `\n\n${newSvg}\n\n`);
      }
    } else {
      const optionSplitMatch = newBlockContent.match(
        /\n[ \t]*(?:(?:\*{0,2}|<strong>)A\.|(?:\*{0,2}|<strong>)a\)|a\))/
      );
      if (optionSplitMatch && typeof optionSplitMatch.index === "number") {
        const pos = optionSplitMatch.index;
        newBlockContent =
          newBlockContent.slice(0, pos).trimEnd() +
          `\n\n${newSvg}\n` +
          newBlockContent.slice(pos);
      } else {
        newBlockContent = `${newBlockContent.trimEnd()}\n\n${newSvg}\n\n`;
      }
    }

    updated =
      updated.slice(0, block.startIndex) +
      newBlockContent +
      updated.slice(block.endIndex);
  }

  return updated.replace(/\n{3,}/g, "\n\n");
}

// ============================================================================
// STRICT 100% QUESTION-COUNT & 1-TO-1 MATH-TYPE FIDELITY HELPERS (FEATURE 5b)
// ============================================================================

export interface PreScanSectionHint {
  label: string;
  detectedCount: number;
  questionNumbers: number[];
}

export interface SourceExamPreScan {
  totalDetectedQuestions: number;
  sectionHints: PreScanSectionHint[];
  preScanPromptHint: string;
}

/**
 * Deterministically scans pasted / Word-extracted source exam text before Stage 1
 * to count exact sections and exact question numbers (ignoring trailing Answer Key / HDC).
 */
export function preScanSourceExamStructure(rawText: string): SourceExamPreScan {
  const empty: SourceExamPreScan = {
    totalDetectedQuestions: 0,
    sectionHints: [],
    preScanPromptHint: ""
  };
  if (!rawText || !String(rawText).trim()) return empty;

  // Strip trailing answer key / solution section so questions aren't double-counted
  let examOnly = String(rawText).replace(/\r\n/g, "\n");
  const answerCutoffRe =
    /\n[ \t]*(?:#{1,4}[ \t]*|\*{0,2})(?:ĐÁP\s*ÁN(?:\s*(?:VÀ|&|-|–)\s*HƯỚNG\s*DẪN\s*CHẤM|\s*CHI\s*TIẾT|\s*THAM\s*KHẢO)?|HƯỚNG\s*DẪN\s*CHẤM|BẢNG\s*ĐÁP\s*ÁN|LỜI\s*GIẢI\s*CHI\s*TIẾT)\b/i;
  const cutMatch = answerCutoffRe.exec(examOnly);
  if (cutMatch && cutMatch.index > Math.min(250, examOnly.length * 0.25)) {
    examOnly = examOnly.slice(0, cutMatch.index);
  }

  const lines = examOnly.split("\n");
  const sectionHeaderRe =
    /^[ \t]*(?:#{1,4}[ \t]*|\*{0,2})(?:(PHẦN\s*(?:IV|I{1,3}|[1-4]|A|B|C|D|TỰ\s*LUẬN|TRẮC\s*NGHIỆM)[^\n]{0,90})|((?:I{1,3}|IV|[AB])\.\s*(?:TRẮC\s*NGHIỆM|TỰ\s*LUẬN|CÂU\s*TRẮC\s*NGHIỆM|PHẦN\s*TRẮC\s*NGHIỆM|PHẦN\s*TỰ\s*LUẬN)[^\n]{0,80}))/i;
  const questionStartRe =
    /^[ \t]*(?:[-*•●]\s*)?(?:<strong>|\*{0,2})?(?:Câu|Bài)\s+(\d{1,2})\b(?:\s*[\.:\(\-–]|\s*\*\*|\s*<\/strong>|\s+\S)/i;

  const sections: Array<{ label: string; qNums: number[]; seen: Set<number> }> = [];
  let currentSection: { label: string; qNums: number[]; seen: Set<number> } = {
    label: "TOÀN ĐỀ",
    qNums: [],
    seen: new Set<number>()
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const secMatch = sectionHeaderRe.exec(line);
    if (secMatch) {
      const label = (secMatch[1] || secMatch[2] || line)
        .replace(/[*#`_]+/g, "")
        .trim()
        .slice(0, 80);
      if (currentSection.qNums.length > 0 || sections.length > 0) {
        if (currentSection.qNums.length > 0 || currentSection.label !== "TOÀN ĐỀ") {
          sections.push(currentSection);
        }
      }
      currentSection = { label, qNums: [], seen: new Set<number>() };
      continue;
    }

    const qMatch = questionStartRe.exec(line);
    if (qMatch) {
      const num = Number(qMatch[1]);
      if (Number.isFinite(num) && num >= 1 && num <= 80 && !currentSection.seen.has(num)) {
        currentSection.seen.add(num);
        currentSection.qNums.push(num);
      }
    }
  }

  if (currentSection.qNums.length > 0 || sections.length === 0) {
    if (currentSection.qNums.length > 0) {
      sections.push(currentSection);
    }
  }

  const sectionHints: PreScanSectionHint[] = sections
    .filter((s) => s.qNums.length > 0)
    .map((s) => ({
      label: s.label,
      detectedCount: s.qNums.length,
      questionNumbers: s.qNums
    }));

  const totalDetectedQuestions = sectionHints.reduce((acc, s) => acc + s.detectedCount, 0);
  if (totalDetectedQuestions === 0) return empty;

  const breakdownLines = sectionHints
    .map(
      (s, i) =>
        `  ${i + 1}. "${s.label}": phát hiện ĐÚNG ${s.detectedCount} câu (số hiệu: ${s.questionNumbers.join(", ")})`
    )
    .join("\n");

  const preScanPromptHint = `KẾT QUẢ QUÉT ĐẾM TỰ ĐỘNG TỪ VĂN BẢN ĐỀ GỐC (BẮT BUỘC KIỂM CHÉO ĐỦ 100%):
- Tổng số câu hỏi phát hiện được trong văn bản đề gốc: ĐÚNG ${totalDetectedQuestions} câu.
${breakdownLines}
- LƯU Ý BẮT BUỘC: Mảng "items" trong JSON trả về PHẢI có ĐỦ 100% tất cả ${totalDetectedQuestions} câu này (mỗi câu gốc là 1 phần tử riêng biệt trong "items", TUYỆT ĐỐI KHÔNG bỏ sót câu nào, KHÔNG gộp 2 câu làm 1, và tổng sum(sections[].question_count) PHẢI BẰNG ĐÚNG items.length).`;

  return {
    totalDetectedQuestions,
    sectionHints,
    preScanPromptHint
  };
}

export interface GroupedBlueprintSection {
  section: any;
  items: any[];
}

/**
 * Deterministically groups blueprint.items under blueprint.sections while preserving order.
 */
export function groupBlueprintItemsBySection(blueprint: any): GroupedBlueprintSection[] {
  const itemsList: any[] = Array.isArray(blueprint?.items) ? blueprint.items : [];
  let sectionsList: any[] = Array.isArray(blueprint?.sections) ? blueprint.sections : [];

  if (sectionsList.length === 0 && itemsList.length > 0) {
    const bySec = new Map<string, any[]>();
    for (const it of itemsList) {
      const key = String(it.section || "PHẦN I").trim() || "PHẦN I";
      if (!bySec.has(key)) bySec.set(key, []);
      bySec.get(key)!.push(it);
    }
    sectionsList = Array.from(bySec.entries()).map(([secId, list]) => ({
      section_id: secId,
      title: secId,
      format_type: list[0]?.question_type || "multiple_choice",
      question_count: list.length,
      total_points: Number(
        list.reduce((s, x) => s + (Number(x.points) || 0), 0).toFixed(2)
      )
    }));
  }

  const usedIndices = new Set<number>();
  const grouped = sectionsList.map((sec: any, sIdx: number) => {
    const secId = String(sec.section_id || `PHẦN ${sIdx + 1}`).trim();
    const secTitle = String(sec.title || "").trim();
    const secItems: any[] = [];
    const secNorm = secId.toLowerCase().replace(/\s+/g, " ");
    const secTitleNorm = secTitle.toLowerCase().replace(/\s+/g, " ");

    itemsList.forEach((it: any, iIdx: number) => {
      if (usedIndices.has(iIdx)) return;
      const itSec = String(it.section || "").trim();
      const itId = String(it.id || "").trim();
      const itSecNorm = itSec.toLowerCase().replace(/\s+/g, " ");
      const itIdNorm = itId.toLowerCase().replace(/\s+/g, " ");

      const exactSecMatch =
        itSecNorm === secNorm ||
        (secNorm.length >= 4 && itSecNorm.includes(secNorm)) ||
        (itSecNorm.length >= 4 && secNorm.includes(itSecNorm)) ||
        (secTitleNorm.length >= 6 && itSecNorm.length >= 4 && secTitleNorm.includes(itSecNorm)) ||
        (secNorm.length >= 4 && itIdNorm.includes(secNorm));

      const uniqueFormatFallback =
        !itSecNorm &&
        sec.format_type === it.question_type &&
        sectionsList.filter((x: any) => x.format_type === sec.format_type).length === 1;

      if (exactSecMatch || uniqueFormatFallback) {
        usedIndices.add(iIdx);
        secItems.push(it);
      }
    });
    return { section: sec, items: secItems };
  });

  // Second pass for any remaining unmatched items: match by unique format_type first, else last section
  itemsList.forEach((it: any, iIdx: number) => {
    if (!usedIndices.has(iIdx) && grouped.length > 0) {
      const target =
        grouped.find((g) => g.section.format_type === it.question_type) ||
        grouped[grouped.length - 1];
      target.items.push(it);
      usedIndices.add(iIdx);
    }
  });

  return grouped;
}

export interface BlueprintCompletenessAudit {
  isComplete: boolean;
  expectedTotal: number;
  actualTotal: number;
  preScanTotal: number;
  missingCount: number;
  missingDetails: string[];
  sectionDiscrepancies: Array<{
    sectionId: string;
    title: string;
    declared: number;
    actual: number;
  }>;
}

/**
 * Audits a Stage-1 extracted blueprint for missing items compared to:
 * 1. Its own declared section.question_count values
 * 2. Deterministic pre-scan of raw source text (when available)
 */
export function auditBlueprintCompleteness(
  blueprint: any,
  rawText = ""
): BlueprintCompletenessAudit {
  const grouped = groupBlueprintItemsBySection(blueprint);
  const actualTotal = Array.isArray(blueprint?.items) ? blueprint.items.length : 0;
  const declaredSum = grouped.reduce(
    (acc, g) => acc + (Number(g.section?.question_count) || g.items.length || 0),
    0
  );
  const preScan = preScanSourceExamStructure(rawText);
  const preScanTotal = preScan.totalDetectedQuestions;

  const missingDetails: string[] = [];
  const sectionDiscrepancies: BlueprintCompletenessAudit["sectionDiscrepancies"] = [];

  for (const g of grouped) {
    const declared = Number(g.section?.question_count) || 0;
    const actual = g.items.length;
    if (declared > 0 && actual < declared) {
      sectionDiscrepancies.push({
        sectionId: String(g.section?.section_id || ""),
        title: String(g.section?.title || g.section?.section_id || ""),
        declared,
        actual
      });
      missingDetails.push(
        `Phần "${g.section?.title || g.section?.section_id}": khai báo ${declared} câu nhưng mới trích xuất được ${actual} mục trong items[] (còn thiếu ${declared - actual} câu).`
      );
    }
  }

  const expectedTotal = Math.max(
    declaredSum,
    preScanTotal >= 3 ? preScanTotal : 0,
    actualTotal
  );
  if (preScanTotal >= 3 && actualTotal < preScanTotal) {
    missingDetails.push(
      `Văn bản đề gốc có ${preScanTotal} câu hỏi nhưng items[] mới trích xuất ${actualTotal} mục (còn thiếu ${preScanTotal - actualTotal} câu).`
    );
  }

  const missingCount = Math.max(0, expectedTotal - actualTotal);
  const isComplete = missingDetails.length === 0 && missingCount === 0 && actualTotal > 0;

  return {
    isComplete,
    expectedTotal,
    actualTotal,
    preScanTotal,
    missingCount,
    missingDetails,
    sectionDiscrepancies
  };
}

/**
 * Deduplicates merged Stage-1 items and synchronizes section.question_count to match actual grouped items
 * so Stage 2 receives an exact 1-to-1 item list for every single slot.
 */
export function reconcileBlueprintAfterExtraction(blueprint: any): any {
  if (!blueprint || !Array.isArray(blueprint.items)) return blueprint;

  const seenKeys = new Set<string>();
  const dedupedItems: any[] = [];
  for (const it of blueprint.items) {
    if (!it || typeof it !== "object") continue;
    const secKey = String(it.section || "").trim().toLowerCase();
    const idKey = String(it.id || "").trim().toLowerCase();
    const sumKey = String(it.original_summary || "").trim().toLowerCase().slice(0, 60);
    const compositeKey = `${secKey}::${idKey}`;
    // Only deduplicate if both section+id match AND (summary is empty or starts identically)
    if (idKey && seenKeys.has(compositeKey)) {
      const existing = dedupedItems.find(
        (x) =>
          `${String(x.section || "").trim().toLowerCase()}::${String(x.id || "").trim().toLowerCase()}` ===
          compositeKey
      );
      if (
        existing &&
        (!sumKey ||
          String(existing.original_summary || "").trim().toLowerCase().slice(0, 60) === sumKey)
      ) {
        continue;
      }
    }
    if (idKey) seenKeys.add(compositeKey);
    dedupedItems.push(it);
  }

  const updated = {
    ...blueprint,
    items: dedupedItems
  };

  const grouped = groupBlueprintItemsBySection(updated);
  updated.sections = grouped.map((g) => ({
    ...g.section,
    question_count: g.items.length > 0 ? g.items.length : Number(g.section?.question_count) || 0
  }));

  return updated;
}

/**
 * Shared robust section-header regex builder (never matches multiple-choice options A. / B.).
 */
export function findBlueprintSectionHeaderRegex(sec: any): RegExp {
  const rawId = String(sec?.section_id || "").trim();
  const rawTitle = String(sec?.title || "").trim();
  const candidates = new Set<string>();

  const addCand = (s: string) => {
    const cleaned = s.trim();
    if (cleaned.length >= 4) {
      candidates.add(cleaned.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    }
  };

  addCand(rawId);
  const titlePrefix = rawTitle.split(/[\(\n]/)[0]?.trim() || "";
  if (titlePrefix.length >= 6) {
    addCand(titlePrefix);
  }
  const phanMatch = `${rawId} ${rawTitle}`.match(
    /PHẦN\s*(?:IV|I{1,3}|[1-4]|TỰ\s*LUẬN|TRẮC\s*NGHIỆM)/i
  );
  if (phanMatch) {
    addCand(phanMatch[0]);
  }
  if (/tự\s*luận/i.test(`${rawId} ${rawTitle}`)) {
    candidates.add("(?:PHẦN\\s*(?:IV|B|II)\\s*[\\.\\-:]?\\s*|B\\s*[\\.\\-:]\\s*)?TỰ\\s*LUẬN");
  }
  if (/đúng[\s/-]*sai/i.test(`${rawId} ${rawTitle}`)) {
    candidates.add("(?:PHẦN\\s*(?:II|2)\\s*[\\.\\-:]?\\s*)?(?:TRẮC\\s*NGHIỆM\\s*)?(?:CÂU\\s*)?ĐÚNG\\s*[-/–]?\\s*SAI");
  }
  if (/trả\s*lời\s*ngắn/i.test(`${rawId} ${rawTitle}`)) {
    candidates.add("(?:PHẦN\\s*(?:III|3)\\s*[\\.\\-:]?\\s*)?(?:TRẮC\\s*NGHIỆM\\s*)?(?:CÂU\\s*)?TRẢ\\s*LỜI\\s*NGẮN");
  }
  if (candidates.size === 0) {
    addCand(titlePrefix || "PHẦN");
  }

  return new RegExp(
    `(?:^|\\n)[ \\t]*(?:#{1,4}[ \\t]*|\\*{0,2})(?:${Array.from(candidates).join("|")})(?:\\b|[\\.:\\s\\(])`,
    "i"
  );
}

export const ISOMORPHIC_LAZINESS_REGEX =
  /\(\s*(?:Các\s*câu|Tương\s*tự|Giải\s*tương\s*tự|Đề\s*tương\s*đương|Phần\s*còn\s*lại|Nội\s*dung\s*tương\s*ứng|Xem\s*đề\s*gốc)[^)]*\)|tương\s*đương\s*đề\s*gốc/i;

export interface IsomorphicSectionDefect {
  group: GroupedBlueprintSection;
  reason: string;
  slice: string;
  detectedCount: number;
  expectedCount: number;
}

export interface IsomorphicCompletenessReport {
  defects: IsomorphicSectionDefect[];
  expectedTotal: number;
  generatedTotal: number;
  isExact100Percent: boolean;
  sectionSummary: Array<{
    sectionId: string;
    title: string;
    formatType: string;
    expectedCount: number;
    detectedCount: number;
    ok: boolean;
  }>;
}

/**
 * STRICT 100% completeness inspector for Stage 2 examMarkdown.
 * Zero off-by-one tolerance: every single section must match expectedCount 100%,
 * every true/false question must have all 4 statements a) b) c) d),
 * and every multiple-choice question must have all 4 options A, B, C, D.
 */
export function inspectIsomorphicExamCompleteness(
  md: string,
  groupedSections: GroupedBlueprintSection[]
): IsomorphicCompletenessReport {
  const located = groupedSections.map((g) => {
    const re = findBlueprintSectionHeaderRegex(g.section);
    const match = re.exec(md);
    return {
      ...g,
      startIdx: match ? match.index : -1
    };
  });

  // Special case: single-section exam where AI omitted explicit "PHẦN I" header and started straight with "**Câu 1.**"
  if (located.length === 1 && located[0].startIdx === -1) {
    const firstQ = /(?:^|\n)[ \t]*(?:\*{0,2})(?:Câu|Bài)\s*1\b/i.exec(md);
    if (firstQ) {
      located[0].startIdx = firstQ.index;
    }
  }

  const foundStarts = located
    .filter((x) => x.startIdx >= 0)
    .map((x) => x.startIdx)
    .sort((a, b) => a - b);

  const defects: IsomorphicSectionDefect[] = [];
  const sectionSummary: IsomorphicCompletenessReport["sectionSummary"] = [];
  let expectedTotal = 0;
  let generatedTotal = 0;

  for (const entry of located) {
    const expectedCount =
      entry.items.length > 0
        ? entry.items.length
        : Number(entry.section?.question_count) || 1;
    expectedTotal += expectedCount;

    if (entry.startIdx === -1) {
      defects.push({
        group: { section: entry.section, items: entry.items },
        reason: `Thiếu hoàn toàn tiêu đề phần (0/${expectedCount} câu)`,
        slice: "",
        detectedCount: 0,
        expectedCount
      });
      sectionSummary.push({
        sectionId: String(entry.section?.section_id || ""),
        title: String(entry.section?.title || entry.section?.section_id || ""),
        formatType: String(entry.section?.format_type || ""),
        expectedCount,
        detectedCount: 0,
        ok: false
      });
      continue;
    }

    const nextStart = foundStarts.find((idx) => idx > entry.startIdx) ?? md.length;
    const slice = md.slice(entry.startIdx, nextStart);

    // Strip SVG blocks before counting questions/options so SVG text never causes false matches
    const sliceNoSvg = slice.replace(/<svg\b[\s\S]*?<\/svg>/gi, " ");
    const qMatches =
      sliceNoSvg.match(/(?:^|\n)[ \t]*(?:[-*•●]\s*)?(?:<strong>|\*{0,2})(?:Câu|Bài)\s*\d+\b/gi) ||
      [];
    const ordListMatches =
      sliceNoSvg.match(
        /(?:^|\n)[ \t]*\d{1,2}\.\s+(?:[A-ZÀ-Ỹ\$\\]|Cho|Tính|Tìm|Giải|Biết|Hỏi|Xét|Gọi|Hàm|Đạo|Một|Trong|Người|Khảo|Cực)/g
      ) || [];
    const detectedQCount = Math.max(qMatches.length, ordListMatches.length);
    generatedTotal += detectedQCount;

    let sectionDefectReason: string | null = null;

    if (ISOMORPHIC_LAZINESS_REGEX.test(sliceNoSvg)) {
      sectionDefectReason = "Chứa câu tóm tắt/giữ chỗ thay vì đề bài hoàn chỉnh";
    } else if (detectedQCount !== expectedCount) {
      sectionDefectReason =
        detectedQCount < expectedCount
          ? `Thiếu số câu hỏi: mới có ${detectedQCount}/${expectedCount} câu (bắt buộc đủ 100% ${expectedCount} câu)`
          : `Thừa số câu hỏi: có ${detectedQCount}/${expectedCount} câu (bắt buộc khớp chính xác ${expectedCount} câu)`;
    } else if (entry.section?.format_type === "true_false") {
      const abcdCount = (
        sliceNoSvg.match(/(?:^|\n)[ \t]*(?:<strong>|\*{0,2})?[a-d]\)/g) || []
      ).length;
      if (abcdCount < expectedCount * 4) {
        sectionDefectReason = `Thiếu mệnh đề Đúng/Sai a, b, c, d: mới có ${abcdCount}/${expectedCount * 4} mệnh đề`;
      }
    } else if (entry.section?.format_type === "multiple_choice") {
      const optionACount = (
        sliceNoSvg.match(/(?:^|\n|[ \t]{2,})(?:<strong>|\*{0,2})?A\.(?:\*\*|<\/strong>)?\s+/g) || []
      ).length;
      const optionDCount = (
        sliceNoSvg.match(/(?:^|\n|[ \t]{2,})(?:<strong>|\*{0,2})?D\.(?:\*\*|<\/strong>)?\s+/g) || []
      ).length;
      if (optionACount < expectedCount || optionDCount < expectedCount) {
        sectionDefectReason = `Thiếu phương án trắc nghiệm A, B, C, D (A: ${optionACount}/${expectedCount}, D: ${optionDCount}/${expectedCount})`;
      }
    } else if (
      entry.section?.format_type === "essay" ||
      entry.section?.format_type === "short_answer"
    ) {
      const avgCharsPerItem = sliceNoSvg.length / Math.max(1, expectedCount);
      const minThreshold = entry.section?.format_type === "essay" ? 95 : 45;
      if (avgCharsPerItem < minThreshold) {
        sectionDefectReason = `Nội dung câu quá ngắn/dạng gợi ý (${Math.round(avgCharsPerItem)} ký tự/câu)`;
      }
    }

    if (sectionDefectReason) {
      defects.push({
        group: { section: entry.section, items: entry.items },
        reason: sectionDefectReason,
        slice,
        detectedCount: detectedQCount,
        expectedCount
      });
    }

    sectionSummary.push({
      sectionId: String(entry.section?.section_id || ""),
      title: String(entry.section?.title || entry.section?.section_id || ""),
      formatType: String(entry.section?.format_type || ""),
      expectedCount,
      detectedCount: detectedQCount,
      ok: !sectionDefectReason
    });
  }

  return {
    defects,
    expectedTotal,
    generatedTotal,
    isExact100Percent: defects.length === 0 && generatedTotal === expectedTotal && expectedTotal > 0,
    sectionSummary
  };
}

