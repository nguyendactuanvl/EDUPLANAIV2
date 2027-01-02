import { getHeaderConfig } from "../../lib/headerConfig";

export type AiDocTemplateId =
  | "exam_gdpt_2018"
  | "exam_classic_bw"
  | "worksheet_modern"
  | "study_guide_outline"
  | "solution_key_academic"
  | "compact_two_col"
  | "strong_group"
  | "btn_group";

export type SolutionDisplayMode = "inline" | "move_end" | "hide";

export interface AiDocTemplateConfig {
  id: AiDocTemplateId;
  name: string;
  shortTag: string;
  description: string;
  idealFor: string;
  accentHex: string;
  tintBgClass: string;
  headerStyle:
    | "admin_two_col"
    | "bw_classic"
    | "worksheet_band"
    | "outline_banner"
    | "solution_bar"
    | "strong_group"
    | "btn_group";
  paperFontClass: string;
  defaultColumns: 1 | 2;
  showStudentBoxDefault: boolean;
  showEndMarkerDefault: boolean;
  headingAccentColor: string;
  borderColorHex: string;
  /** Style tokens for body & Word export fidelity */
  questionLabelColor: string;
  questionPunctuation: "." | ":";
  numberingMode: "preserve" | "reset_per_part" | "continuous";
  partHeadingColor: string;
  partHeadingUnderline: boolean;
  optionLabelColor: string;
  tfLabelColor: string;
  solutionHeadingCentered: boolean;
  solutionHeadingColor: string;
  solutionTfFormat: "plain" | "green_paren";
  fbCreditAlign: "left" | "right";
  hangingIndent: boolean;
}

export interface AiDocMetadata {
  department: string;
  schoolName: string;
  examTitle: string;
  subject: string;
  grade: string;
  duration: string;
  examCode: string;
  schoolYear: string;
  teacherName: string;
  showStudentInfoBox: boolean;
  showEndMarker: boolean;
  showPageNote: boolean;
}

export interface AiBeautifyOptions {
  stripAiChatter: boolean;
  normalizeMathDelimiters: boolean;
  normalizeStructure: boolean;
  solutionMode: SolutionDisplayMode;
  autoBoldLabels: boolean;
  compactEmptyLines: boolean;
  stripTables: boolean;
}

export const AI_DOC_TEMPLATES: AiDocTemplateConfig[] = [
  {
    id: "exam_gdpt_2018",
    name: "Đề thi chuẩn GDPT 2018",
    shortTag: "Chuẩn Sở / THPT",
    description:
      "Quốc hiệu 2 cột chuẩn hành chính, khung mã đề, hộp thông tin thí sinh, tự chia lưới A/B/C/D gọn đẹp và phân tách 3–4 phần sắc nét.",
    idealFor: "Đề kiểm tra giữa kì, cuối kì, thi thử THPT",
    accentHex: "#1E3A8A",
    tintBgClass: "bg-blue-50/70 dark:bg-blue-950/30",
    headerStyle: "admin_two_col",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: true,
    showEndMarkerDefault: true,
    headingAccentColor: "#1E3A8A",
    borderColorHex: "#1E3A8A",
    questionLabelColor: "#0F172A",
    questionPunctuation: ".",
    numberingMode: "preserve",
    partHeadingColor: "#1E3A8A",
    partHeadingUnderline: false,
    optionLabelColor: "#0F172A",
    tfLabelColor: "#0F172A",
    solutionHeadingCentered: false,
    solutionHeadingColor: "#1E3A8A",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: false,
  },
  {
    id: "strong_group",
    name: "Mẫu 1: Nhóm Strong",
    shortTag: "Nhóm Strong",
    description:
      "Chuẩn trình bày nhóm Strong: tiêu đề đen đậm căn giữa, PHẦN và Câu 1: màu xanh dương đậm (đánh lại từ Câu 1 mỗi phần), A. B. C. D. xanh đậm xếp lưới ngang, Lời giải căn giữa.",
    idealFor: "Đề thi & ngân hàng đề nhóm Strong kèm lời giải chi tiết",
    accentHex: "#0000CC",
    tintBgClass: "bg-blue-50/80 dark:bg-blue-950/35",
    headerStyle: "strong_group",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: false,
    showEndMarkerDefault: false,
    headingAccentColor: "#0000CC",
    borderColorHex: "#0000CC",
    questionLabelColor: "#0000CC",
    questionPunctuation: ":",
    numberingMode: "reset_per_part",
    partHeadingColor: "#0000CC",
    partHeadingUnderline: false,
    optionLabelColor: "#0000CC",
    tfLabelColor: "#000000",
    solutionHeadingCentered: true,
    solutionHeadingColor: "#0000CC",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: true,
  },
  {
    id: "btn_group",
    name: "Mẫu 2: Nhóm BTN",
    shortTag: "BTN Group",
    description:
      "Chuẩn trình bày nhóm BTN Group: tiêu đề đen đậm căn giữa, PHẦN xanh đậm gạch chân, Câu 1. xanh dương đánh số liên tục xuyên suốt các phần, ý a)–d) xanh đậm, (a) Đúng/Sai xanh lá.",
    idealFor: "Đề biên soạn nhóm BTN Group, đề đánh số liên tục 1–21+",
    accentHex: "#0000CC",
    tintBgClass: "bg-sky-50/80 dark:bg-sky-950/35",
    headerStyle: "btn_group",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: false,
    showEndMarkerDefault: false,
    headingAccentColor: "#0000CC",
    borderColorHex: "#0000CC",
    questionLabelColor: "#0000CC",
    questionPunctuation: ".",
    numberingMode: "continuous",
    partHeadingColor: "#0000CC",
    partHeadingUnderline: true,
    optionLabelColor: "#0000CC",
    tfLabelColor: "#0000CC",
    solutionHeadingCentered: true,
    solutionHeadingColor: "#0000CC",
    solutionTfFormat: "green_paren",
    fbCreditAlign: "left",
    hangingIndent: true,
  },
  {
    id: "exam_classic_bw",
    name: "Đề in Đen Trắng chuẩn Photo",
    shortTag: "Tiết kiệm mực",
    description:
      "Trình bày đơn sắc Times New Roman cổ điển, tương phản cao, xếp lưới phương án gọn gàng, tối ưu 100% khi in ấn và photocopy số lượng lớn.",
    idealFor: "Kiểm tra 15 phút, 45 phút, in phát lớp",
    accentHex: "#111827",
    tintBgClass: "bg-slate-100/80 dark:bg-slate-800/40",
    headerStyle: "bw_classic",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: true,
    showEndMarkerDefault: true,
    headingAccentColor: "#111827",
    borderColorHex: "#111827",
    questionLabelColor: "#111827",
    questionPunctuation: ".",
    numberingMode: "preserve",
    partHeadingColor: "#111827",
    partHeadingUnderline: false,
    optionLabelColor: "#111827",
    tfLabelColor: "#111827",
    solutionHeadingCentered: false,
    solutionHeadingColor: "#111827",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: false,
  },
  {
    id: "worksheet_modern",
    name: "Phiếu học tập / Bài tập tuần",
    shortTag: "Trực quan",
    description:
      "Tiêu đề thanh lịch với khung Họ tên – Lớp – Điểm, bố cục thoáng rõ ràng cho bài luyện tập trên lớp và về nhà.",
    idealFor: "Phiếu bài tập, luyện tập chuyên đề, bài tập về nhà",
    accentHex: "#047857",
    tintBgClass: "bg-emerald-50/70 dark:bg-emerald-950/30",
    headerStyle: "worksheet_band",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: true,
    showEndMarkerDefault: false,
    headingAccentColor: "#065F46",
    borderColorHex: "#059669",
    questionLabelColor: "#065F46",
    questionPunctuation: ".",
    numberingMode: "preserve",
    partHeadingColor: "#065F46",
    partHeadingUnderline: false,
    optionLabelColor: "#065F46",
    tfLabelColor: "#065F46",
    solutionHeadingCentered: false,
    solutionHeadingColor: "#047857",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: false,
  },
  {
    id: "study_guide_outline",
    name: "Đề cương ôn tập & Chuyên đề",
    shortTag: "Học thuật",
    description:
      "Phân cấp rõ ràng giữa lý thuyết trọng tâm, ví dụ minh họa và bài tập tự luyện theo phong cách tài liệu bồi dưỡng.",
    idealFor: "Đề cương học kì, tài liệu dạy thêm, ôn thi HSG",
    accentHex: "#4338CA",
    tintBgClass: "bg-indigo-50/70 dark:bg-indigo-950/30",
    headerStyle: "outline_banner",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: false,
    showEndMarkerDefault: false,
    headingAccentColor: "#3730A3",
    borderColorHex: "#4338CA",
    questionLabelColor: "#3730A3",
    questionPunctuation: ".",
    numberingMode: "preserve",
    partHeadingColor: "#3730A3",
    partHeadingUnderline: false,
    optionLabelColor: "#312E81",
    tfLabelColor: "#312E81",
    solutionHeadingCentered: false,
    solutionHeadingColor: "#3730A3",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: false,
  },
  {
    id: "solution_key_academic",
    name: "Đáp án & Hướng dẫn chấm",
    shortTag: "Tài liệu GV",
    description:
      "Chuyên biệt cho bản lời giải chi tiết và biểu điểm tải từ AI, giữ rõ từng bước biến đổi toán học và đáp số.",
    idealFor: "Hướng dẫn chấm, lời giải chi tiết phát sau thi",
    accentHex: "#B45309",
    tintBgClass: "bg-amber-50/70 dark:bg-amber-950/30",
    headerStyle: "solution_bar",
    paperFontClass: "font-serif",
    defaultColumns: 1,
    showStudentBoxDefault: false,
    showEndMarkerDefault: true,
    headingAccentColor: "#92400E",
    borderColorHex: "#B45309",
    questionLabelColor: "#92400E",
    questionPunctuation: ".",
    numberingMode: "preserve",
    partHeadingColor: "#92400E",
    partHeadingUnderline: false,
    optionLabelColor: "#92400E",
    tfLabelColor: "#92400E",
    solutionHeadingCentered: false,
    solutionHeadingColor: "#B45309",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: false,
  },
  {
    id: "compact_two_col",
    name: "Đề trắc nghiệm 2 cột (Tiết kiệm giấy)",
    shortTag: "2 cột A4",
    description:
      "Bố cục 2 cột gọn gàng khi xem và xuất Word 2 cột có đánh số trang, rút ngắn số tờ A4 khi in đề dài.",
    idealFor: "Đề trắc nghiệm 30–50 câu, thi thử THPT",
    accentHex: "#0F766E",
    tintBgClass: "bg-teal-50/70 dark:bg-teal-950/30",
    headerStyle: "admin_two_col",
    paperFontClass: "font-serif",
    defaultColumns: 2,
    showStudentBoxDefault: true,
    showEndMarkerDefault: true,
    headingAccentColor: "#0F766E",
    borderColorHex: "#0F766E",
    questionLabelColor: "#0F172A",
    questionPunctuation: ".",
    numberingMode: "preserve",
    partHeadingColor: "#0F766E",
    partHeadingUnderline: false,
    optionLabelColor: "#0F172A",
    tfLabelColor: "#0F172A",
    solutionHeadingCentered: false,
    solutionHeadingColor: "#0F766E",
    solutionTfFormat: "plain",
    fbCreditAlign: "right",
    hangingIndent: false,
  },
];

export function getTemplateById(id: AiDocTemplateId): AiDocTemplateConfig {
  return AI_DOC_TEMPLATES.find((t) => t.id === id) || AI_DOC_TEMPLATES[0];
}

export function createDefaultMetadata(): AiDocMetadata {
  const saved = getHeaderConfig();
  return {
    department: saved.department || "SỞ GIÁO DỤC VÀ ĐÀO TẠO",
    schoolName: saved.schoolName || "TRƯỜNG THPT EDUPLAN AI",
    examTitle: "ĐỀ KIỂM TRA ĐỊNH KÌ",
    subject: "TOÁN",
    grade: "12",
    duration: "90 phút",
    examCode: "101",
    schoolYear: saved.schoolYear || "2026 - 2027",
    teacherName: saved.teacherName || "",
    showStudentInfoBox: true,
    showEndMarker: true,
    showPageNote: true,
  };
}

export const DEFAULT_BEAUTIFY_OPTIONS: AiBeautifyOptions = {
  stripAiChatter: true,
  normalizeMathDelimiters: true,
  normalizeStructure: true,
  solutionMode: "inline",
  autoBoldLabels: true,
  compactEmptyLines: true,
  stripTables: false,
};

export const SAMPLE_MESSY_AI_DOCUMENT = `Chắc chắn rồi! Dưới đây là đề kiểm tra Toán 12 theo cấu trúc GDPT 2018 mà tôi đã soạn giúp bạn. Bạn có thể copy trực tiếp để sử dụng nhé!

---

# ĐỀ KIỂM TRA GIỮA HỌC KÌ I - MÔN TOÁN 12
Thời gian làm bài: 90 phút

### PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn

**Câu 1:** Cho hàm số \\( y = x^3 - 3x^2 + 2 \\). Hàm số đồng biến trên khoảng nào dưới đây?
A. \\( (0; 2) \\)
B. \\( (-\\infty; 0) \\) và \\( (2; +\\infty) \\)
C. \\( (-\\infty; 2) \\)
D. \\( (0; +\\infty) \\)

**Lời giải:**
Ta có đạo hàm:
\\[ y' = 3x^2 - 6x = 3x(x - 2) \\]
Giải \\( y' > 0 \\Leftrightarrow x < 0 \\) hoặc \\( x > 2 \\). Vậy hàm số đồng biến trên \\( (-\\infty; 0) \\) và \\( (2; +\\infty) \\). Chọn B.

**Câu 2:** Giá trị cực tiểu của hàm số \\( f(x) = \\dfrac{x^2 + 3}{x + 1} \\) trên khoảng \\( (-1; +\\infty) \\) bằng:
A. \\( 2 \\)    B. \\( 4 \\)    C. \\( -2 \\)    D. \\( 6 \\)

**Lời giải:**
Đạo hàm \\( f'(x) = \\dfrac{x^2 + 2x - 3}{(x+1)^2} \\). Trên \\( (-1; +\\infty) \\), \\( f'(x) = 0 \\Leftrightarrow x = 1 \\).
Khi đó \\( f(1) = \\dfrac{1 + 3}{2} = 2 \\). Chọn A.

**Câu 3:** Trong không gian \\( Oxyz \\), cho hai điểm \\( A(1; -2; 3) \\) và \\( B(3; 0; -1) \\). Tọa độ vectơ \\( \\vec{AB} \\) là:
A. \\( (2; 2; -4) \\)
B. \\( (4; -2; 2) \\)
C. \\( (-2; -2; 4) \\)
D. \\( (2; -1; 1) \\)

**Đáp án:** A. Vì \\( \\vec{AB} = (3-1; 0-(-2); -1-3) = (2; 2; -4) \\).

### PHẦN II. Câu trắc nghiệm đúng sai

**Câu 4:** Cho hàm số \\( y = \\dfrac{2x - 1}{x - 1} \\) có đồ thị \\( (C) \\). Xét tính đúng sai của các mệnh đề sau:
a) Tập xác định của hàm số là \\( D = \\mathbb{R} \\setminus \\{1\\} \\).
b) Đạo hàm của hàm số là \\( y' = \\dfrac{-1}{(x-1)^2} < 0 \\) với mọi \\( x \\neq 1 \\).
c) Đồ thị \\( (C) \\) có đường tiệm cận đứng là \\( x = 2 \\) và tiệm cận ngang là \\( y = 1 \\).
d) Tâm đối xứng của đồ thị \\( (C) \\) là điểm \\( I(1; 2) \\).

**Hướng dẫn giải:**
- Mệnh đề a) Đúng.
- Mệnh đề b) Đúng vì \\( y' = \\dfrac{2(-1) - (-1)\\cdot 1}{(x-1)^2} = \\dfrac{-1}{(x-1)^2} < 0 \\).
- Mệnh đề c) Sai vì tiệm cận đứng là \\( x = 1 \\), tiệm cận ngang là \\( y = 2 \\).
- Mệnh đề d) Đúng.

### PHẦN III. Câu trắc nghiệm trả lời ngắn

**Câu 5:** Một nhà sản xuất muốn thiết kế một chiếc hộp hình hộp chữ nhật không nắp có đáy là hình vuông cạnh \\( x \\) (cm) và thể tích bằng \\( 32000 \\text{ cm}^3 \\). Tìm giá trị của \\( x \\) (đơn vị cm) để diện tích toàn phần vật liệu làm hộp là nhỏ nhất.

**Lời giải:**
Gọi chiều cao của hộp là \\( h = \\dfrac{32000}{x^2} \\) (với \\( x > 0 \\)).
Diện tích vật liệu cần dùng là:
\\[ S(x) = x^2 + 4xh = x^2 + \\dfrac{128000}{x} \\]
Ta có \\( S'(x) = 2x - \\dfrac{128000}{x^2} = 0 \\Leftrightarrow x^3 = 64000 \\Leftrightarrow x = 40 \\text{ (cm)} \\).
**Đáp số:** \\( 40 \\).

---
Hy vọng đề kiểm tra này hữu ích cho thầy/cô! Nếu cần điều chỉnh độ khó hoặc thêm câu hỏi vận dụng cao, cứ nhắn tôi nhé!`;
