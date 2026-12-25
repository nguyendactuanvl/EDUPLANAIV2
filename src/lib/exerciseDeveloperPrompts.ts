import { balanceLeftRightStackInTex } from "./globalMath";

export type ExerciseDevMode =
  | "similar"
  | "convert_format"
  | "cognitive_level"
  | "real_world_stem"
  | "scaffolding";

export type TargetFormat2018 = "mc4" | "tf4" | "sa";

export type CognitiveLevel = "NB" | "TH" | "VD" | "VDC";

export interface ExerciseAnalysis {
  subject: string;
  grade: string;
  topic: string;
  level: string;
}

export interface DevelopedExerciseItem {
  id: string;
  title: string;
  format: string;
  question: string;
  options: string[];
  answer: string;
  solution: string;
  transformationNote: string;
}

export interface ExerciseDeveloperResult {
  analysis: ExerciseAnalysis;
  exercises: DevelopedExerciseItem[];
}

export interface ExerciseDevelopParams {
  sourceExercise: string;
  mode: ExerciseDevMode;
  targetFormat?: TargetFormat2018;
  targetCognitiveLevel?: CognitiveLevel;
  quantity: number;
  preferNiceNumbers: boolean;
  includeSolution: boolean;
  includeTransformationNote: boolean;
  customInstruction?: string;
}

export interface ExerciseRegenerateParams {
  sourceExercise: string;
  mode: ExerciseDevMode;
  targetFormat?: TargetFormat2018;
  targetCognitiveLevel?: CognitiveLevel;
  preferNiceNumbers: boolean;
  includeSolution: boolean;
  includeTransformationNote: boolean;
  customInstruction?: string;
  exerciseIndex: number;
  existingExercises: DevelopedExerciseItem[];
  analysis?: ExerciseAnalysis | null;
}

export const MODE_LABELS: Record<ExerciseDevMode, string> = {
  similar: "Tạo bài tương tự (Đẳng cấu)",
  convert_format: "Chuyển đổi định dạng (GDPT 2018)",
  cognitive_level: "Phát triển theo bậc nhận thức",
  real_world_stem: "Thực tế hóa (Bối cảnh STEM)",
  scaffolding: "Phân rã dẫn dắt (Scaffolding)",
};

export const FORMAT_2018_LABELS: Record<TargetFormat2018, string> = {
  mc4: "Trắc nghiệm 4 phương án (A, B, C, D)",
  tf4: "Trắc nghiệm Đúng/Sai (4 ý a, b, c, d)",
  sa: "Trắc nghiệm Trả lời ngắn",
};

export const COGNITIVE_LEVEL_LABELS: Record<CognitiveLevel, string> = {
  NB: "Nhận biết",
  TH: "Thông hiểu",
  VD: "Vận dụng",
  VDC: "Vận dụng cao",
};

export function normalizeExerciseLatex(raw: string): string {
  if (!raw) return "";
  // 0. Heal control characters accidentally produced by JSON.parse when AI writes single backslash before \frac, \right, \begin, \text, \times...
  let s = String(raw)
    .replace(/\x0c(?=rac\b|orall\b)/g, "\\f")
    .replace(/\x08(?=egin\b|ar\b|eta\b|ig\b|igg\b|iggl\b|iggr\b|inom\b|oxed\b|igcup\b|igcap\b|ullet\b)/g, "\\b")
    .replace(/\x0d(?=ight\b|ho\b|ightarrow\b|ightleftharpoons\b)/g, "\\r")
    .replace(/\x09(?=ext\b|extbf\b|extit\b|an\b|imes\b|heta\b|o\b|au\b|riangle\b)/g, "\\t")
    .replace(/^```(?:markdown|md|latex|json)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

  const fixInner = (inner: string) => {
    let f = inner.replace(/\\dfrac\b/g, "\\frac").replace(/\\tfrac\b/g, "\\frac");
    const protectedTokens: string[] = [];
    f = f.replace(/\\(?:text|mathrm|textbf|textit)\s*\{[^{}]*\}/g, (match) => {
      const idx = protectedTokens.length;
      protectedTokens.push(match);
      return `@@ED_TX_${idx}@@`;
    });
    f = f.replace(
      /(?<![\\a-zA-Z])(arcsin|arccos|arctan|sin|cos|tan|cot|log|ln|lim)(?!h\b)(?=\s*[\(\[_^0-9a-zA-Z\\])/g,
      "\\$1"
    );
    f = f.replace(/@@ED_TX_(\d+)@@/g, (_m, idx) => protectedTokens[Number(idx)] || "");
    return balanceLeftRightStackInTex(f);
  };

  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_m, body) => `$$${fixInner(body)}$$`);
  s = s.replace(/(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g, (_m, body) => `$${fixInner(body)}$`);
  return s;
}

function buildModeDirective(
  mode: ExerciseDevMode,
  targetFormat: TargetFormat2018 = "mc4",
  targetCognitiveLevel: CognitiveLevel = "VD"
): string {
  switch (mode) {
    case "similar":
      return `CHẾ ĐỘ 1 — TẠO BÀI TƯƠNG TỰ (ĐẲNG CẤU):
- Giữ nguyên dạng toán, cấu trúc lập luận, định dạng câu hỏi và mức độ tư duy của bài gốc.
- Thay đổi số liệu, hệ số, hàm số, tên điểm/đối tượng một cách tự nhiên và đa dạng giữa các bài sinh ra (không chỉ nhân đôi hệ số đơn điệu).
- Trường "format" ghi đúng định dạng tương ứng với bài gốc (ví dụ: "Tự luận", "Trắc nghiệm 4 phương án", "Đúng/Sai", hoặc "Trả lời ngắn").`;

    case "convert_format":
      if (targetFormat === "tf4") {
        return `CHẾ ĐỘ 2 — CHUYỂN ĐỔI ĐỊNH DẠNG (CHUẨN GDPT 2018): TRẮC NGHIỆM ĐÚNG / SAI (4 Ý a, b, c, d).
- BẮT BUỘC đặt "format" = "Trắc nghiệm Đúng/Sai".
- Phần "question" chứa phần dẫn chung (ngắn gọn, rõ dữ kiện, có thể đặt giả thiết hàm số/hình học/thực tiễn).
- Mảng "options" BẮT BUỘC có ĐÚNG 4 phần tử tương ứng 4 mệnh đề bắt đầu bằng "a) ", "b) ", "c) ", "d) ".
- QUY TẮC SƯ PHẠM BẮT BUỘC VỀ PHÂN HÓA 4 Ý:
  + Ý a) mức Nhận biết: kiểm tra trực tiếp khái niệm, công thức, tập xác định, đạo hàm hoặc tính chất cơ bản.
  + Ý b) mức Thông hiểu: yêu cầu tính toán 1–2 bước hoặc kiểm tra tính chất trung gian.
  + Ý c) mức Thông hiểu – Vận dụng thấp: kết hợp điều kiện, biện luận hoặc rút ra hệ quả không hiển nhiên.
  + Ý d) mức Vận dụng: câu hỏi tổng hợp/cực trị/tham số/ứng dụng có tính phân hóa rõ rệt.
- Số mệnh đề Đúng và Sai phân bố hợp lý (không để cả 4 ý đều Đúng hoặc cả 4 ý đều Sai).
- Trường "answer" ghi rõ dạng: "a) Đúng | b) Sai | c) Đúng | d) Sai" (khớp 100% với lời giải).
- Trường "solution" giải thích rõ từng ý a), b), c), d) trên từng dòng riêng biệt kèm phép tính đối chứng.`;
      }
      if (targetFormat === "sa") {
        return `CHẾ ĐỘ 2 — CHUYỂN ĐỔI ĐỊNH DẠNG (CHUẨN GDPT 2018): TRẮC NGHIỆM TRẢ LỜI NGẮN.
- BẮT BUỘC đặt "format" = "Trả lời ngắn".
- Mảng "options" phải là mảng rỗng [].
- Chuyển yêu cầu bài toán về việc tính một đại lượng cụ thể có kết quả là MỘT CON SỐ DUY NHẤT (số nguyên hoặc số thập phân gọn, tối đa 4 ký tự gồm cả dấu âm hoặc dấu phẩy thập phân theo chuẩn phiếu tô TN THPT 2025–2026). Nếu kết quả là phân số hoặc số vô tỉ, hãy khéo léo đặt biểu thức $P = a + b$, $S = 2a - b$... hoặc nêu rõ quy cách làm tròn (ví dụ: "làm tròn kết quả đến hàng phần mười").
- Trường "answer" ghi chính xác con số đáp án cuối cùng (ví dụ: "12" hoặc "-3,5").`;
      }
      return `CHẾ ĐỘ 2 — CHUYỂN ĐỔI ĐỊNH DẠNG (CHUẨN GDPT 2018): TRẮC NGHIỆM 4 PHƯƠNG ÁN (A, B, C, D).
- BẮT BUỘC đặt "format" = "Trắc nghiệm 4 phương án".
- Mảng "options" BẮT BUỘC có ĐÚNG 4 phần tử bắt đầu bằng "A. ", "B. ", "C. ", "D. ".
- Đúng duy nhất 1 phương án đúng; 3 phương án nhiễu phải có cơ sở sư phạm (phản ánh lỗi sai dấu, quên điều kiện, nhầm công thức phổ biến của học sinh), đồng nhất hình thức với đáp án đúng.
- Trường "answer" ghi rõ chữ cái đáp án đúng kèm giá trị (ví dụ: "B. $x = 3$").`;

    case "cognitive_level": {
      const levelGuides: Record<CognitiveLevel, string> = {
        NB: "NHẬN BIẾT: Hạ mức độ về nhận diện trực tiếp công thức, tính chất, định nghĩa, tính toán tối đa 1 bước đơn giản, không lồng ghép điều kiện phụ phức tạp.",
        TH: "THÔNG HIỂU: Mức tính toán và biến đổi trực tiếp 2–3 bước chuẩn mực, kiểm tra sự hiểu bản chất kiến thức mà không đánh đố.",
        VD: "VẬN DỤNG: Nâng độ sâu bằng cách kết hợp thêm 1 kiến thức liên quan, hoặc thêm tham số $m$, điều kiện biên, hoặc đòi hỏi suy luận trung gian sắc bén.",
        VDC: "VẬN DỤNG CAO: Phát triển thành bài toán tổng hợp sâu sắc (chứa tham số phức tạp, cực trị không gian/hàm hợp, đánh giá bất đẳng thức hoặc mô hình hóa nhiều bước) phù hợp học sinh giỏi/mục tiêu 9–10 điểm.",
      };
      return `CHẾ ĐỘ 3 — PHÁT TRIỂN THEO BẬC NHẬN THỨC MỤC TIÊU: ${COGNITIVE_LEVEL_LABELS[targetCognitiveLevel]} (${targetCognitiveLevel}).
- ${levelGuides[targetCognitiveLevel]}
- Giữ vững mạch chủ đề kiến thức cốt lõi của bài gốc nhưng thay đổi độ sâu nhận thức đúng bậc mục tiêu đã chọn.
- Trong "transformationNote", chỉ rõ đã tăng/giảm độ khó ở bước nào so với bài gốc.`;
    }

    case "real_world_stem":
      return `CHẾ ĐỘ 4 — THỰC TẾ HÓA (BỐI CẢNH STEM & ĐỜI SỐNG):
- Lồng ghép trọn vẹn cốt lõi toán học/khoa học của bài gốc vào một tình huống thực tế sinh động, hợp lý về mặt đơn vị đo và quy luật tự nhiên (kỹ thuật xây dựng, doanh thu – lợi nhuận kinh tế, tối ưu vật liệu, vật lý chuyển động, y tế, viễn thông, nông nghiệp thông minh...).
- Số liệu thực tế phải hợp lý (ví dụ: vận tốc, kích thước, chi phí, thời gian thực tế, không vô lý).
- Diễn đạt tự nhiên, rõ ràng để học sinh có thể mô hình hóa từ lời văn sang phương trình/hàm số/hệ thức tương ứng với bài gốc.`;

    case "scaffolding":
      return `CHẾ ĐỘ 5 — PHÂN RÃ DẪN DẮT (SCAFFOLDING):
- Đặt "format" = "Phân rã dẫn dắt (Scaffolding)".
- Mảng "options" là mảng rỗng [] (các ý dẫn dắt trình bày rõ ràng trong phần "question" theo thứ tự a), b), c)).
- Biến bài toán gốc (hoặc phiên bản tương đương) thành một chuỗi 2 đến 3 câu hỏi nhỏ liên hoàn theo tiến trình từ dễ đến khó:
  + Ý a): Khởi động/gợi mở dữ kiện trung gian cơ bản (Nhận biết – Thông hiểu).
  + Ý b): Bước kết nối/biến đổi quan trọng tạo bàn đạp giải quyết nút thắt chính (Thông hiểu – Vận dụng thấp).
  + Ý c): Chốt bài toán đích hoặc mở rộng nhẹ dựa trực tiếp trên kết quả ý a) và b) (Vận dụng).
- Lời giải chi tiết phải trình bày tương ứng từng ý a), b), c) mạch lạc.`;
  }
}

export function buildCustomInstructionPriorityBlock(customInstruction?: string): string {
  const trimmed = (customInstruction || "").trim();
  if (!trimmed) return "";
  return `\n\nYÊU CẦU CỤ THỂ TỪ GIÁO VIÊN (Bắt buộc tuân thủ ưu tiên cao nhất): ${trimmed}. Nếu có điểm nào giao thoa với chế độ mặc định, hãy ưu tiên thực hiện đúng theo yêu cầu cụ thể này.`;
}

export function buildExerciseDevelopSystemInstruction(mathFormattingRules: string): string {
  return `Bạn là Chuyên gia Thiết kế Học liệu, Ra đề và Phát triển Bài tập Sư phạm hàng đầu theo Chương trình GDPT 2018 của Bộ GD&ĐT Việt Nam.

QUY TẮC HIỂN THỊ CÔNG THỨC TOÁN HỌC & VĂN BẢN (BẮT BUỘC 100%):
${mathFormattingRules}
- Mọi công thức, ký hiệu toán học, biến số đơn lẻ ($x$, $y$, $m$, $a$, $b$, $n$, $k$, $f(x)$...) BẮT BUỘC bọc trong cặp dấu đô la \`$...$\` (nội dòng) hoặc \`$$...$$\` (công thức khối).
- Luôn dùng \`\\frac{a}{b}\`, TUYỆT ĐỐI KHÔNG dùng \`\\dfrac\` hay \`\\tfrac\`.
- Dùng cú pháp LaTeX chuẩn: \`\\sin\`, \`\\cos\`, \`\\tan\`, \`\\cot\`, \`\\sqrt{...}\`, \`\\pi\`, \`\\Leftrightarrow\`, \`\\ge\`, \`\\le\`, \`\\in\`.
- Trong JSON, mọi lệnh LaTeX BẮT BUỘC escape đủ 2 gạch chéo (ví dụ: \`\\\\frac\`, \`\\\\left(\`, \`\\\\right)\`, \`\\\\times\`, \`\\\\text\`, \`\\\\begin\`). Ưu tiên dùng ngoặc thường \`(\` và \`)\` cho biểu thức ngắn; khi dùng \`\\left(\` bắt buộc phải có \`\\right)\` tương xứng trong cùng một khối công thức.
- QUY TẮC KIỂM CHỨNG TOÁN HỌC TUYỆT ĐỐI:
  + BẮT BUỘC tính nháp và kiểm tra chéo toàn bộ số liệu, tọa độ, biểu thức và đáp số trong trường \`draftVerification\` TRƯỚC KHI viết \`question\`, \`options\`, \`answer\`, \`solution\`.
  + Trong \`solution\`: TUYỆT ĐỐI KHÔNG viết lời nháp, không tự kiểm tra hay tự sửa đề giữa chừng (CẤM viết "Kiểm tra lại tính toán", "Nếu điều chỉnh hệ số...", "Để ra đáp án đẹp ta đổi...", "Chọn theo hệ số chuẩn hóa..."). Chỉ trình bày lời giải hoàn chỉnh, chuẩn xác 100% và khớp tuyệt đối với \`question\`, \`options\` và \`answer\`.
- TUYỆT ĐỐI KHÔNG xuất lệnh LaTeX trần thiếu dấu \`$\` và KHÔNG bọc lời giải trong code block \`\`\`latex\`\`\`.
- Giữ nguyên vẹn tiếng Việt UTF-8 chuẩn mực, trình bày sư phạm rõ ràng.
- Trả về đúng JSON hợp lệ theo schema được yêu cầu.`;
}

export function buildExerciseDevelopPrompt(params: ExerciseDevelopParams): string {
  const safeQty = Math.max(1, Math.min(10, Math.round(Number(params.quantity) || 3)));
  const modeDirective = buildModeDirective(
    params.mode,
    params.targetFormat || "mc4",
    params.targetCognitiveLevel || "VD"
  );

  const niceNumbersRule = params.preferNiceNumbers
    ? `- ƯU TIÊN SỐ LIỆU ĐẸP (BẮT BUỘC KIỂM CHỨNG): Trước khi xuất mỗi bài tập, bạn PHẢI tự giải nháp hoàn chỉnh và kiểm tra lại toàn bộ nghiệm, đạo hàm, tích phân, điều kiện xác định và đáp số. Đảm bảo số liệu đẹp (nghiệm nguyên, phân số tối giản gọn, căn thức hợp lý, không sinh bài vô nghiệm vô lý hoặc mâu thuẫn dữ kiện).`
    : `- Số liệu có thể linh hoạt theo dạng bài, nhưng vẫn PHẢI tự giải nháp kiểm chứng 100% để đảm bảo đề bài có nghĩa và đáp án khớp tuyệt đối với lời giải.`;

  const solutionRule = params.includeSolution
    ? `- Trường "solution": PHẢI trình bày lời giải chi tiết từng bước, mạch lạc, đầy đủ biến đổi toán học và kết luận khớp 100% với "answer". Không viết tắt hay ghi "tương tự".`
    : `- Trường "solution": Viết hướng dẫn giải tóm tắt ngắn gọn các bước chính (2–4 dòng) để giáo viên đối chiếu nhanh kết quả.`;

  const noteRule = params.includeTransformationNote
    ? `- Trường "transformationNote": Ghi ngắn gọn 1–2 câu chỉ rõ hướng AI đã biến đổi so với bài gốc (đổi cấu trúc/số liệu gì, tăng/giảm độ khó ở bước nào, hoặc cách chuyển đổi định dạng).`
    : `- Trường "transformationNote": Ghi 1 câu tóm tắt cực ngắn về điểm khác biệt chính so với bài gốc.`;

  const customBlock = buildCustomInstructionPriorityBlock(params.customInstruction);

  return `Hãy phân tích bài tập gốc dưới đây và phát triển thành ĐÚNG ${safeQty} bài tập mới chất lượng sư phạm cao.

=== BÀI TẬP GỐC ===
${params.sourceExercise.trim()}
=== HẾT BÀI TẬP GỐC ===

1. NHIỆM VỤ TỰ ĐỘNG PHÂN LOẠI BÀI GỐC (trường "analysis"):
- Xác định chính xác:
  + "subject": Môn học (ví dụ: "Toán học", "Vật lý", "Hóa học", "Sinh học", "Tiếng Anh"...).
  + "grade": Khối lớp phù hợp theo CT GDPT 2018 (ví dụ: "Lớp 12", "Lớp 11", "Lớp 10", "Lớp 9"...).
  + "topic": Chủ đề / Dạng toán cụ thể của bài gốc (ngắn gọn, rõ chuyên môn).
  + "level": Mức độ nhận thức hiện tại của bài gốc ("Nhận biết", "Thông hiểu", "Vận dụng", hoặc "Vận dụng cao").

2. NHIỆM VỤ PHÁT TRIỂN BÀI TẬP (trường "exercises" — ĐÚNG ${safeQty} phần tử, đa dạng, không trùng lặp nhau):
${modeDirective}

3. RÀNG BUỘC CHẤT LƯỢNG & TÍNH CHÍNH XÁC:
${niceNumbersRule}
${solutionRule}
${noteRule}
- Đánh tiêu đề từng bài rõ ràng trong "title" (ví dụ: "Bài 1", "Bài 2"... hoặc "Câu 1", "Câu 2"...).
- Trong "question": KHÔNG lặp lại chữ "Bài 1:" hay "Câu 1:" ở đầu vì giao diện đã hiển thị "title".
- Đảm bảo kiểm tra chéo đáp án ("answer") và lời giải ("solution") khớp tuyệt đối 100%.${customBlock}`;
}

export function buildExerciseRegenerateSinglePrompt(params: ExerciseRegenerateParams): string {
  const modeDirective = buildModeDirective(
    params.mode,
    params.targetFormat || "mc4",
    params.targetCognitiveLevel || "VD"
  );

  const siblingSummary = (params.existingExercises || [])
    .map((ex, idx) => `- Bài ${idx + 1}: ${ex.question.slice(0, 260).replace(/\s+/g, " ")}`)
    .join("\n");

  const niceNumbersRule = params.preferNiceNumbers
    ? `- BẮT BUỘC tự giải nháp và kiểm chứng trước khi xuất để đảm bảo số liệu đẹp (nghiệm nguyên, phân số tối giản gọn, điều kiện hợp lệ, khớp đáp án 100%).`
    : `- Tự giải nháp kiểm chứng để đảm bảo đề bài chính xác tuyệt đối 100% và khớp đáp án.`;

  const customBlock = buildCustomInstructionPriorityBlock(params.customInstruction);

  return `Hãy TẠO LẠI DUY NHẤT 01 bài tập mới thay thế cho vị trí Bài ${params.exerciseIndex + 1} từ bài tập gốc dưới đây.

=== BÀI TẬP GỐC ===
${params.sourceExercise.trim()}
=== HẾT BÀI TẬP GỐC ===

${
  params.analysis
    ? `THÔNG TIN ĐÃ PHÂN TÍCH: Môn ${params.analysis.subject} | ${params.analysis.grade} | Chủ đề: ${params.analysis.topic} | Mức độ gốc: ${params.analysis.level}\n`
    : ""
}
${modeDirective}

CÁC BÀI ĐÃ CÓ TRONG DANH SÁCH (BẮT BUỘC PHẢI TẠO BÀI MỚI KHÁC BIỆT HOÀN TOÀN VỀ SỐ LIỆU, HÀM SỐ HOẶC BỐI CẢNH — KHÔNG TRÙNG LẶP):
${siblingSummary || "(Chưa có)"}

RÀNG BUỘC BẮT BUỘC:
${niceNumbersRule}
- Đặt "title" = "Bài ${params.exerciseIndex + 1}" (hoặc "Câu ${params.exerciseIndex + 1}" nếu là trắc nghiệm).
- Không lặp lại "Bài ..." / "Câu ..." ở đầu "question".
- ${
    params.includeSolution
      ? `Trình bày "solution" chi tiết từng bước rõ ràng, kiểm tra khớp 100% với "answer".`
      : `Trình bày "solution" tóm tắt các bước chính và đáp số khớp 100% với "answer".`
  }
- Ghi ngắn gọn "transformationNote" giải thích điểm biến đổi mới của câu này so với bài gốc.${customBlock}`;
}

export function buildExerciseOcrPrompt(): string {
  return `Hãy đọc kỹ hình ảnh bài tập được cung cấp và trích xuất CHÍNH XÁC 100% nội dung đề bài sang văn bản tiếng Việt kết hợp LaTeX chuẩn.

QUY TẮC BẮT BUỘC:
1. Chỉ trích xuất nguyên văn nội dung bài tập (đề bài, các phương án A, B, C, D hoặc ý a, b, c, d nếu có). KHÔNG tự ý giải bài tập trừ khi đề bài có sẵn phần dẫn.
2. MỌI công thức toán học, ký hiệu, phân số, căn thức, tích phân, giới hạn, vectơ, góc và biến số đơn lẻ ($x$, $y$, $m$, $a$, $b$, $n$...) BẮT BUỘC đặt trong \`$...$\` (nội dòng) hoặc \`$$...$$\` (công thức khối).
3. Luôn dùng \`\\frac{...}{...}\` (KHÔNG dùng \`\\dfrac\`), dùng cú pháp chuẩn \`\\sin\`, \`\\cos\`, \`\\tan\`, \`\\cot\`, \`\\sqrt\`, \`\\pi\`, \`\\Leftrightarrow\`, \`\\ge\`, \`\\le\`, \`\\in\`.
4. Nếu có bảng số liệu hoặc bảng biến thiên, chuyển sang bảng Markdown chuẩn.
5. Nếu ảnh có nhiều hơn 1 bài, giữ nguyên cấu trúc rõ ràng từng câu. Không thêm lời bình luận thừa trước hoặc sau văn bản trích xuất.`;
}

function cleanJsonString(rawText: string): string {
  const cleaned = String(rawText || "")
    .replace(/^```(?:json)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

export function normalizeSingleExerciseItem(
  raw: any,
  index: number,
  fallbackFormat = "Tự luận"
): DevelopedExerciseItem {
  const rawOptions = Array.isArray(raw?.options)
    ? raw.options
        .map((opt: any) => normalizeExerciseLatex(String(opt ?? "").trim()))
        .filter(Boolean)
    : [];

  const title =
    String(raw?.title || "").trim() ||
    (rawOptions.length > 0 ? `Câu ${index + 1}` : `Bài ${index + 1}`);

  const question = normalizeExerciseLatex(String(raw?.question || "").trim()).replace(
    /^(?:\*{0,2}(?:Bài|Câu)\s*\d+\s*[:.)]\*{0,2}\s*)+/i,
    ""
  );

  return {
    id: String(raw?.id || `dev-ex-${Date.now()}-${index + 1}`),
    title,
    format: String(raw?.format || fallbackFormat).trim() || fallbackFormat,
    question,
    options: rawOptions,
    answer: normalizeExerciseLatex(String(raw?.answer || "").trim()),
    solution: normalizeExerciseLatex(String(raw?.solution || "").trim()),
    transformationNote: normalizeExerciseLatex(String(raw?.transformationNote || "").trim()),
  };
}

export function normalizeDevelopedExercisesPayload(
  rawText: string,
  fallbackFormat = "Tự luận"
): ExerciseDeveloperResult {
  const parsed = JSON.parse(cleanJsonString(rawText));

  const rawAnalysis = parsed?.analysis || {};
  const analysis: ExerciseAnalysis = {
    subject: String(rawAnalysis.subject || "Toán học").trim() || "Toán học",
    grade: String(rawAnalysis.grade || "THPT").trim() || "THPT",
    topic: String(rawAnalysis.topic || "Bài tập phát triển").trim() || "Bài tập phát triển",
    level: String(rawAnalysis.level || "Thông hiểu").trim() || "Thông hiểu",
  };

  const rawList = Array.isArray(parsed?.exercises) ? parsed.exercises : [];
  const exercises = rawList
    .map((item: any, idx: number) => normalizeSingleExerciseItem(item, idx, fallbackFormat))
    .filter((item: DevelopedExerciseItem) => item.question.length > 0);

  return { analysis, exercises };
}

export function normalizeRegeneratedExercisePayload(
  rawText: string,
  index: number,
  fallbackFormat = "Tự luận"
): DevelopedExerciseItem {
  const parsed = JSON.parse(cleanJsonString(rawText));
  const rawItem = parsed?.exercise ?? (Array.isArray(parsed?.exercises) ? parsed.exercises[0] : parsed);
  return normalizeSingleExerciseItem(rawItem, index, fallbackFormat);
}

export function buildExerciseCopyLatex(
  item: DevelopedExerciseItem,
  index: number,
  includeSolution = true
): string {
  const lines: string[] = [];
  const heading = item.title || `Bài ${index + 1}`;
  lines.push(`${heading}. ${item.question}`);
  if (item.options.length > 0) {
    lines.push("");
    for (const opt of item.options) {
      lines.push(opt);
    }
  }
  if (includeSolution) {
    if (item.answer) {
      lines.push("");
      lines.push(`Đáp án: ${item.answer}`);
    }
    if (item.solution) {
      lines.push("");
      lines.push("Lời giải:");
      lines.push(item.solution);
    }
  }
  return lines.join("\n").trim();
}

export interface ExportDevelopedExercisesOptions {
  exportScope: "worksheet_only" | "with_solutions";
  includeTransformationNotes?: boolean;
  modeLabel?: string;
}

export function buildExportMarkdownFromDevelopedExercises(
  analysis: ExerciseAnalysis | null,
  exercises: DevelopedExerciseItem[],
  options: ExportDevelopedExercisesOptions
): string {
  if (!exercises || exercises.length === 0) return "";

  const isWithSolutions = options.exportScope === "with_solutions";
  const subject = analysis?.subject || "Toán học";
  const grade = analysis?.grade || "THPT";
  const topic = analysis?.topic || "Hệ thống bài tập phát triển";

  const lines: string[] = [];
  lines.push(
    isWithSolutions
      ? `# BỘ BÀI TẬP PHÁT TRIỂN & LỜI GIẢI CHI TIẾT`
      : `# PHIẾU HỌC TẬP — BÀI TẬP LUYỆN TẬP`
  );
  lines.push("");
  lines.push(
    `**Môn học:** ${subject} &nbsp;|&nbsp; **Khối lớp:** ${grade} &nbsp;|&nbsp; **Chủ đề:** ${topic}${
      options.modeLabel ? ` &nbsp;|&nbsp; **Hướng phát triển:** ${options.modeLabel}` : ""
    }`
  );
  lines.push("");
  lines.push("---");
  lines.push("");

  // Section 1: Problem Statements
  lines.push("## I. HỆ THỐNG BÀI TẬP");
  lines.push("");

  exercises.forEach((ex, idx) => {
    const label = ex.title || (ex.options.length > 0 ? `Câu ${idx + 1}` : `Bài ${idx + 1}`);
    lines.push(`**${label}.** ${ex.question}`);
    lines.push("");
    if (ex.options.length > 0) {
      ex.options.forEach((opt) => {
        lines.push(`${opt}`);
        lines.push("");
      });
    }
  });

  // Section 2: Answers & Detailed Solutions
  if (isWithSolutions) {
    lines.push("---");
    lines.push("");
    lines.push("## II. ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI CHI TIẾT");
    lines.push("");

    exercises.forEach((ex, idx) => {
      const label = ex.title || (ex.options.length > 0 ? `Câu ${idx + 1}` : `Bài ${idx + 1}`);
      lines.push(`**${label}.**${ex.answer ? ` **Đáp án:** ${ex.answer}` : ""}`);
      lines.push("");
      if (ex.solution) {
        lines.push(ex.solution);
        lines.push("");
      }
      if (options.includeTransformationNotes && ex.transformationNote) {
        lines.push(`*Ghi chú hướng biến đổi:* ${ex.transformationNote}`);
        lines.push("");
      }
    });
  }

  return lines.join("\n").trim();
}
