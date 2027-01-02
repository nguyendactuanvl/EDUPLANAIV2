import {
  Trophy,
  BookOpen,
  Calendar,
  FileText,
  Sparkles,
  Clock,
  ClipboardList,
  FileEdit,
  FileCheck,
  Award,
  Calculator,
  HelpCircle,
  GraduationCap,
  Dna,
  Zap,
  Shuffle,
  FlaskConical,
  Languages,
  Bot,
  Target,
  BookOpenCheck,
  Wand2,
  FolderTree,
  PenTool,
  Key,
  Sun,
  Scissors,
  type LucideIcon,
} from "lucide-react";

export type FeatureActionKind = "tab" | "guide" | "settings_apikey" | "toggle_theme" | "quick_crop";

export interface AppFeatureItem {
  id: string;
  code?: string;
  label: string;
  icon: LucideIcon;
  groupTitle: string;
  iconAccent: string;
  actionKind: FeatureActionKind;
  keywords: string[];
  description: string;
  searchOnly?: boolean;
}

export interface FeatureGroupDef {
  title: string;
  iconAccent: string;
  items: AppFeatureItem[];
}

export const SIDEBAR_FEATURE_GROUPS: FeatureGroupDef[] = [
  {
    title: "Chuyên môn & Soạn giảng",
    iconAccent: "text-sky-300/90 group-hover:text-sky-200",
    items: [
      {
        id: "edu_ai_assistant",
        code: "00",
        label: "Trợ lí Giáo dục AI THPT",
        icon: Bot,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["tro ly", "assistant", "chatbot", "hoi dap", "soan bai", "giao duc", "thpt", "ai", "00"],
        description: "Trợ lí AI đa năng hỗ trợ soạn giảng, hỏi đáp chuyên môn THPT",
      },
      {
        id: "worksheets",
        code: "01",
        label: "Phiếu học tập",
        icon: ClipboardList,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["phieu hoc tap", "worksheet", "bai tap nhom", "hoat dong", "in an", "01"],
        description: "Tạo phiếu học tập phân hóa nhanh cho học sinh",
      },
      {
        id: "exercise",
        code: "02",
        label: "Giải bài tập",
        icon: Sparkles,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["giai bai tap", "giai toan", "loi giai", "chup anh", "tu luan", "trac nghiem", "02"],
        description: "Giải chi tiết bài tập từ văn bản, ảnh hoặc đề bài",
      },
      {
        id: "exercise_developer",
        code: "2b",
        label: "Phát triển bài tập",
        icon: Wand2,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["phat trien bai tap", "bien doi", "tao cau hoi moi", "tuong tu", "nang cao", "scaffolding", "2b"],
        description: "Phát triển, chuyển dạng chuẩn 2018 và mở rộng bài tập gốc",
      },
      {
        id: "pdf2word",
        code: "03",
        label: "Chuyển PDF sang Word",
        icon: FileEdit,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["pdf", "word", "docx", "chuyen doi", "ocr", "cong thuc", "mathtype", "latex", "03"],
        description: "Chuyển đổi file PDF/ảnh sang Word (.docx) giữ chuẩn công thức",
      },
      {
        id: "exam_shuffler",
        code: "04",
        label: "Khảo thí & Chấm OMR",
        icon: Shuffle,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["khao thi", "cham omr", "phieu to", "tron de", "cham thi", "quet anh", "diem", "04"],
        description: "Trộn đề, in phiếu OMR và chấm thi trắc nghiệm tự động",
      },
      {
        id: "exam",
        code: "05",
        label: "Tạo & Trộn đề (Ma trận)",
        icon: FileCheck,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["tao de", "tron de", "ma tran", "dac ta", "de kiem tra", "giua ky", "cuoi ky", "05"],
        description: "Ra đề kiểm tra chuẩn ma trận, đặc tả và trộn nhiều mã đề",
      },
      {
        id: "isomorphic_exam",
        code: "5b",
        label: "Tạo đề tương tự (Đẳng cấu)",
        icon: Sparkles,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["de tuong tu", "dang cau", "nhan ban de", "song song", "doi so", "5b"],
        description: "Sinh đề mới đẳng cấu giữ nguyên mức độ và dạng bài từ đề gốc",
      },
      {
        id: "study_guide_matrix",
        code: "5c",
        label: "Soạn Đề cương theo Ma trận",
        icon: BookOpenCheck,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["de cuong", "on tap", "ma tran", "he thong kien thuc", "5c"],
        description: "Tạo đề cương ôn tập bám sát ma trận đề kiểm tra",
      },
      {
        id: "de_online_pdf",
        code: "06",
        label: "Đề online từ PDF của GV",
        icon: FileText,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["de online", "thi truc tuyen", "pdf", "giao bai", "link hoc sinh", "google sheet", "06"],
        description: "Tạo phòng thi trực tuyến nhanh từ file PDF đề của giáo viên",
      },
      {
        id: "khgd",
        code: "07",
        label: "Kế hoạch giáo dục",
        icon: Calendar,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["khgd", "ke hoach giao duc", "phan phoi chuong trinh", "ppct", "ke hoach nam hoc", "07"],
        description: "Xây dựng kế hoạch giáo dục / phân phối chương trình",
      },
      {
        id: "khdh",
        code: "08",
        label: "Kế hoạch dạy học",
        icon: BookOpen,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["khdh", "ke hoach day hoc", "giao an", "5512", "bai day", "soan giao an", "08"],
        description: "Soạn giáo án / kế hoạch bài dạy chuẩn Công văn 5512",
      },
      {
        id: "graduation_review",
        code: "8b",
        label: "Ôn TN THPT 12 (CV 5512)",
        icon: GraduationCap,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["on tn thpt", "tot nghiep", "lop 12", "5512", "ke hoach on tap", "8b"],
        description: "Lập kế hoạch và giáo án ôn thi tốt nghiệp THPT theo CV 5512",
      },
      {
        id: "on_thi_tn_thpt",
        code: "8c",
        label: "Ôn thi TN THPT (Toán)",
        icon: Target,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["on thi", "toan 12", "tn thpt", "luyen de", "chuyen de toan", "8c"],
        description: "Kho chuyên đề và công cụ luyện thi tốt nghiệp THPT môn Toán",
      },
      {
        id: "ai_doc_beautifier",
        code: "09",
        label: "Làm đẹp file tải từ gemini, chatgpt, claude...",
        icon: Sparkles,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["lam dep", "beautifier", "gemini", "chatgpt", "claude", "chinh sua", "dinh dang", "word", "09"],
        description: "Chuẩn hóa định dạng toán học và xuất Word đẹp từ nội dung AI",
      },
      {
        id: "topic_splitter",
        code: "09b",
        label: "Tách đề theo Chuyên đề / Dạng bài",
        icon: FolderTree,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["tach de", "chuyen de", "dang bai", "phan loai cau hoi", "ngan hang cau hoi", "09b"],
        description: "Phân loại và tách câu hỏi từ đề thi theo từng chuyên đề / dạng bài",
      },
      {
        id: "math_tools",
        code: "10",
        label: "Công cụ Toán học",
        icon: Calculator,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: ["toan hoc", "ve do thi", "ham so", "bbt", "bang bien thien", "hinh hoc", "3d", "may tinh", "10"],
        description: "Vẽ đồ thị, bảng biến thiên, hình học và tính toán Toán học",
      },
      {
        id: "teaching_board",
        code: "11",
        label: "Bảng viết giảng bài (PDF / PPT / Ảnh)",
        icon: PenTool,
        groupTitle: "Chuyên môn & Soạn giảng",
        iconAccent: "text-sky-300/90 group-hover:text-sky-200",
        actionKind: "tab",
        keywords: [
          "bang viet",
          "giang bai",
          "ppt",
          "pptx",
          "powerpoint",
          "slide",
          "trinh chieu",
          "pdf",
          "qr",
          "ma lop",
          "tuong tac",
          "dam may tu",
          "wordcloud",
          "chup vo",
          "11",
        ],
        description: "Trình chiếu PDF/PPTX, viết bảng điện tử và tương tác học sinh qua QR",
      },
    ],
  },
  {
    title: "Bộ môn THPT (GDPT 2018)",
    iconAccent: "text-amber-300/90 group-hover:text-amber-200",
    items: [
      {
        id: "physics",
        label: "Vật lý (Physics Toolkit)",
        icon: Zap,
        groupTitle: "Bộ môn THPT (GDPT 2018)",
        iconAccent: "text-amber-300/90 group-hover:text-amber-200",
        actionKind: "tab",
        keywords: ["vat ly", "ly", "physics", "mo phong", "co hoc", "dien tu", "song"],
        description: "Bộ công cụ và mô phỏng giảng dạy môn Vật lý",
      },
      {
        id: "chemistry",
        label: "Hóa học (Chemistry Toolkit)",
        icon: FlaskConical,
        groupTitle: "Bộ môn THPT (GDPT 2018)",
        iconAccent: "text-amber-300/90 group-hover:text-amber-200",
        actionKind: "tab",
        keywords: ["hoa hoc", "hoa", "chemistry", "bang tuan hoan", "phan ung", "can bang"],
        description: "Bộ công cụ và tài nguyên giảng dạy môn Hóa học",
      },
      {
        id: "english",
        label: "Tiếng Anh (English Toolkit)",
        icon: Languages,
        groupTitle: "Bộ môn THPT (GDPT 2018)",
        iconAccent: "text-amber-300/90 group-hover:text-amber-200",
        actionKind: "tab",
        keywords: ["tieng anh", "anh van", "english", "ngu phap", "tu vung", "reading"],
        description: "Bộ công cụ soạn giảng và kiểm tra môn Tiếng Anh",
      },
      {
        id: "biology",
        label: "Sinh học (Biology Toolkit)",
        icon: Dna,
        groupTitle: "Bộ môn THPT (GDPT 2018)",
        iconAccent: "text-amber-300/90 group-hover:text-amber-200",
        actionKind: "tab",
        keywords: ["sinh hoc", "sinh", "biology", "di truyen", "te bao", "adn"],
        description: "Bộ công cụ và bài học trực quan môn Sinh học",
      },
    ],
  },
  {
    title: "Nghiệp vụ & Hồ sơ",
    iconAccent: "text-rose-300/90 group-hover:text-rose-200",
    items: [
      {
        id: "gamification",
        label: "Thi đua & Gọi tên",
        icon: Trophy,
        groupTitle: "Nghiệp vụ & Hồ sơ",
        iconAccent: "text-rose-300/90 group-hover:text-rose-200",
        actionKind: "tab",
        keywords: ["thi dua", "goi ten", "vong quay", "ngau nhien", "cong diem", "gamification", "tro choi"],
        description: "Gọi tên ngẫu nhiên, vòng quay may mắn và chấm điểm thi đua lớp",
      },
      {
        id: "history",
        label: "Lịch sử đã tạo",
        icon: Clock,
        groupTitle: "Nghiệp vụ & Hồ sơ",
        iconAccent: "text-rose-300/90 group-hover:text-rose-200",
        actionKind: "tab",
        keywords: ["lich su", "da tao", "luu tru", "xem lai", "history"],
        description: "Xem lại và khôi phục các tài liệu, đề thi đã tạo trước đó",
      },
      {
        id: "exam_results",
        label: "Kết quả thi",
        icon: Award,
        groupTitle: "Nghiệp vụ & Hồ sơ",
        iconAccent: "text-rose-300/90 group-hover:text-rose-200",
        actionKind: "tab",
        keywords: ["ket qua thi", "bang diem", "thong ke", "diem so", "hoc sinh"],
        description: "Thống kê điểm số và xem kết quả bài làm của học sinh",
      },
      {
        id: "user_guide",
        label: "Hướng dẫn sử dụng",
        icon: HelpCircle,
        groupTitle: "Nghiệp vụ & Hồ sơ",
        iconAccent: "text-rose-300/90 group-hover:text-rose-200",
        actionKind: "guide",
        keywords: ["huong dan", "hdsd", "tro giup", "cach dung", "help"],
        description: "Mở tài liệu hướng dẫn sử dụng chi tiết các chức năng",
      },
    ],
  },
];

export const EXTRA_SEARCHABLE_FEATURES: AppFeatureItem[] = [
  {
    id: "timetable",
    label: "Thời khóa biểu tuần",
    icon: Calendar,
    groupTitle: "Tiện ích nhanh",
    iconAccent: "text-emerald-300",
    actionKind: "tab",
    keywords: ["thoi khoa bieu", "tkb", "lich day", "tuan", "timetable"],
    description: "Quản lý lịch dạy và thời khóa biểu hàng tuần",
    searchOnly: true,
  },
  {
    id: "settings_apikey",
    label: "Quản lý API Key",
    icon: Key,
    groupTitle: "Tiện ích nhanh",
    iconAccent: "text-amber-300",
    actionKind: "settings_apikey",
    keywords: ["api key", "cai dat", "settings", "key", "gemini key", "xoay vong"],
    description: "Thêm, kiểm tra và quản lý danh sách API Key dự phòng",
    searchOnly: true,
  },
  {
    id: "quick_crop",
    label: "Cắt & dán ảnh nhanh",
    icon: Scissors,
    groupTitle: "Tiện ích nhanh",
    iconAccent: "text-rose-300",
    actionKind: "quick_crop",
    keywords: ["cat anh", "chup man hinh", "crop", "snip", "dan anh", "trich xuat anh", "cat de", "chup de"],
    description: "Cắt vùng ảnh từ màn hình, slide, PDF hoặc clipboard và dán ngay khi dạy",
    searchOnly: true,
  },
  {
    id: "toggle_theme",
    label: "Đổi giao diện Sáng / Tối",
    icon: Sun,
    groupTitle: "Tiện ích nhanh",
    iconAccent: "text-sky-300",
    actionKind: "toggle_theme",
    keywords: ["sang", "toi", "dark mode", "light mode", "giao dien", "theme"],
    description: "Chuyển đổi nhanh giữa chế độ nền sáng và nền tối",
    searchOnly: true,
  },
];

export const ALL_SEARCHABLE_FEATURES: AppFeatureItem[] = [
  ...SIDEBAR_FEATURE_GROUPS.flatMap((g) => g.items),
  ...EXTRA_SEARCHABLE_FEATURES,
];

export function normalizeVietnamese(input: string): string {
  return String(input || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

export function searchAppFeatures(query: string): AppFeatureItem[] {
  const norm = normalizeVietnamese(query);
  if (!norm) return ALL_SEARCHABLE_FEATURES;

  const tokens = norm.split(" ").filter(Boolean);
  const scored: Array<{ item: AppFeatureItem; score: number }> = [];

  for (const item of ALL_SEARCHABLE_FEATURES) {
    const codeNorm = normalizeVietnamese(item.code || "");
    const labelNorm = normalizeVietnamese(item.label);
    const descNorm = normalizeVietnamese(item.description);
    const groupNorm = normalizeVietnamese(item.groupTitle);
    const kwNorm = item.keywords.map(normalizeVietnamese).join(" ");
    const haystack = `${codeNorm} ${labelNorm} ${kwNorm} ${descNorm} ${groupNorm}`;

    const allTokensMatch = tokens.every((t) => haystack.includes(t));
    if (!allTokensMatch) continue;

    let score = 0;
    if (codeNorm && codeNorm === norm) score += 200;
    else if (codeNorm && codeNorm.startsWith(norm)) score += 120;

    if (labelNorm === norm) score += 180;
    else if (labelNorm.startsWith(norm)) score += 110;
    else if (labelNorm.includes(norm)) score += 75;

    if (kwNorm.includes(norm)) score += 60;
    if (descNorm.includes(norm)) score += 30;

    for (const t of tokens) {
      if (labelNorm.includes(t)) score += 18;
      else if (kwNorm.includes(t)) score += 12;
      else score += 4;
    }

    scored.push({ item, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}
