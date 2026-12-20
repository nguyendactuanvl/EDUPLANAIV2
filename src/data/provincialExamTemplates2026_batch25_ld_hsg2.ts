// ============================================================================
// ĐỢT 25: SỞ GD&ĐT LÂM ĐỒNG – HSG TOÁN THPT (MẪU 2: GIỚI HẠN HẾT HK1 LỚP 12)
// Căn cứ: Phụ lục Công văn số 1499/SGDĐT-GDTrH ngày 21/10/2025 của Sở GD&ĐT Lâm Đồng
// 180 phút | Thang điểm 20,0 | 0% Biết – 40% Thông hiểu (8,0đ) – 60% Vận dụng (12,0đ)
// Giới hạn BẮT BUỘC hết HK1 Lớp 12: KHÔNG có Nguyên hàm–Tích phân, PT mp/đt/mặt cầu Oxyz,
// hay Xác suất có điều kiện / Bayes / Phân bố nhị thức Lớp 12.
// Isolated Additive-Only Data Module — Keeps Mẫu 1 intact (Zero Regression)
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH25_LD_HSG2: ProvincialExamTemplate[] = [
  {
    id: "prov_ld_2026_toan12_hsg_hk1",
    optionLabel:
      "[HSG THPT • Thang 20,0đ] Lâm Đồng – HSG Toán THPT (Mẫu 2: Giới hạn hết HK1 Lớp 12)",
    provinceShort: "Tỉnh Lâm Đồng",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH LÂM ĐỒNG",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI THPT CẤP TỈNH",
    examTitle: "LÂM ĐỒNG – HSG TOÁN THPT (MẪU 2: GIỚI HẠN HẾT HK1 LỚP 12)",
    semesterLabel: "HSG Cấp Tỉnh (Hết HK1 L12)",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 180,
    category: "hsg_thpt",
    totalPoints: 20,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
    allowDurationChoices: [150, 180],
    legalBasis:
      "Phụ lục Công văn số 1499/SGDĐT-GDTrH ngày 21/10/2025 của Sở GD&ĐT Lâm Đồng — Thi chọn HSG THPT cấp tỉnh môn Toán (Mẫu 2: Giới hạn kiến thức đến hết HK1 Lớp 12; thang điểm 20,0; 0% Biết – 40% Hiểu – 60% Vận dụng)",
    totalQuestionsText:
      "Thang điểm 20,0 (hết HK1 L12): 12 NLC × 0,5đ (6,0đ) + 6 Đ/S [24 ý] × 1,0đ (6,0đ) + 4–7 Tự luận (8,0đ)",
    levelRatioText:
      "0% Biết (0,0đ) – 40% Thông hiểu (8,0đ) – 60% Vận dụng (12,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Phần II (Trắc nghiệm Đúng – Sai) gồm 06 câu / 24 ý (tổng 6,0 điểm, 1,0đ/câu), chấm bậc thang: đúng 1 ý được 0,1đ; đúng 2 ý được 0,25đ; đúng 3 ý được 0,5đ; đúng cả 4 ý được 1,0đ.",
    defaultExamCodes: ["1421", "1422", "1423", "1424"],
    hsgVariants: [
      {
        id: "pa1_hk1_balanced",
        label: "PA1 – Cân bằng (Hết HK1 L12)",
        shortTitle: "PA1: Cân bằng (5 TL)",
        gradeDistributionText: "27,5% L10 – 25% L11 – 47,5% L12",
        essayCount: 5,
        mcBreakdown: "8 Hiểu, 4 Vận dụng (6,0đ)",
        tfBreakdown: "12 ý Hiểu, 12 ý Vận dụng (6,0đ)",
        essayBreakdown: "1 câu Hiểu (1,0đ) + 4 câu Vận dụng (7,0đ) = 8,0đ",
        summary:
          "Cấu trúc cân bằng trong giới hạn hết HK1 lớp 12 (Ứng dụng đạo hàm, Vectơ Oxyz; không có Tích phân/PT Oxyz/XS có ĐK).",
        promptNote:
          "PA1 – Cân bằng (27,5% L10 – 25% L11 – 47,5% L12 | 5 TL): Phần I đúng 12 câu (8 Thông hiểu, 4 Vận dụng = 6,0đ); Phần II đúng 6 câu / 24 ý (12 ý Thông hiểu, 12 ý Vận dụng = 6,0đ); Phần III đúng 5 câu Tự luận (1 câu Thông hiểu = 1,0đ; 4 câu Vận dụng = 7,0đ gồm: 1 câu Ứng dụng đạo hàm/tối ưu 2,5đ, 1 câu Oxy 1,5đ, 1 câu HHKG vuông góc/chóp cụt 1,5đ, 1 câu Vectơ Oxyz 1,5đ). CHỈ dùng kiến thức đến hết HK1 lớp 12.",
      },
      {
        id: "pa2_hk1_grade12",
        label: "PA2 – Trọng tâm HK1 Lớp 12",
        shortTitle: "PA2: Trọng tâm L12 (5 TL)",
        gradeDistributionText: "22,5% L10 – 20% L11 – 57,5% L12",
        essayCount: 5,
        mcBreakdown: "7 Hiểu, 5 Vận dụng (6,0đ)",
        tfBreakdown: "12 ý Hiểu, 12 ý Vận dụng (6,0đ)",
        essayBreakdown: "1 câu Hiểu (1,5đ) + 4 câu Vận dụng (6,5đ) = 8,0đ",
        summary:
          "Tăng tỉ trọng HK1 lớp 12 (57,5%): nhấn mạnh Ứng dụng đạo hàm, tối ưu thực tiễn và Biểu thức tọa độ vectơ trong Oxyz.",
        promptNote:
          "PA2 – Trọng tâm HK1 Lớp 12 (22,5% L10 – 20% L11 – 57,5% L12 | 5 TL): Phần I đúng 12 câu (7 Thông hiểu, 5 Vận dụng = 6,0đ); Phần II đúng 6 câu / 24 ý (12 ý Thông hiểu, 12 ý Vận dụng = 6,0đ); Phần III đúng 5 câu Tự luận (1 câu Thông hiểu = 1,5đ; 4 câu Vận dụng = 6,5đ). CẤM ra Nguyên hàm – Tích phân, PT mặt phẳng/đường thẳng/mặt cầu Oxyz hay Xác suất có điều kiện.",
      },
      {
        id: "pa3_hk1_foundation",
        label: "PA3 – Mở rộng nền tảng 10–11",
        shortTitle: "PA3: Nền tảng 10–11 (6 TL)",
        gradeDistributionText: "30% L10 – 30% L11 – 40% L12",
        essayCount: 6,
        mcBreakdown: "8 Hiểu, 4 Vận dụng (6,0đ)",
        tfBreakdown: "12 ý Hiểu, 12 ý Vận dụng (6,0đ)",
        essayBreakdown: "1 câu Hiểu (1,0đ) + 5 câu Vận dụng (7,0đ) = 8,0đ",
        summary:
          "Phủ rộng đều ba khối 10 (30%), 11 (30%) và HK1 lớp 12 (40%) với 6 câu tự luận.",
        promptNote:
          "PA3 – Mở rộng nền tảng 10–11 (30% L10 – 30% L11 – 40% L12 | 6 TL): Phần I đúng 12 câu (8 Thông hiểu, 4 Vận dụng = 6,0đ); Phần II đúng 6 câu / 24 ý (12 ý Thông hiểu, 12 ý Vận dụng = 6,0đ); Phần III đúng 6 câu Tự luận (1 câu Thông hiểu = 1,0đ; 5 câu Vận dụng = 7,0đ). CHỈ dùng kiến thức đến hết HK1 lớp 12.",
      },
      {
        id: "pa4_hk1_realworld",
        label: "PA4 – Tối ưu đạo hàm & Thực tiễn",
        shortTitle: "PA4: Thực tiễn & Tối ưu (4 TL)",
        gradeDistributionText: "27,5% L10 – 25% L11 – 47,5% L12",
        essayCount: 4,
        mcBreakdown: "8 Hiểu, 4 Vận dụng (6,0đ)",
        tfBreakdown: "10 ý Hiểu, 14 ý Vận dụng (6,0đ)",
        essayBreakdown: "1 câu Hiểu (1,5đ) + 3 câu Vận dụng (6,5đ) = 8,0đ",
        summary:
          "4 câu tự luận lớn chuyên sâu về ứng dụng đạo hàm tối ưu, hệ PT 3 ẩn, HHKG và vectơ Oxyz thực tiễn.",
        promptNote:
          "PA4 – Tối ưu đạo hàm & Thực tiễn (27,5% L10 – 25% L11 – 47,5% L12 | 4 TL): Phần I đúng 12 câu (8 Thông hiểu, 4 Vận dụng = 6,0đ); Phần II đúng 6 câu / 24 ý (10 ý Thông hiểu, 14 ý Vận dụng = 6,0đ); Phần III đúng 4 câu Tự luận lớn (1 câu Thông hiểu = 1,5đ; 3 câu Vận dụng = 6,5đ). CHỈ dùng kiến thức đến hết HK1 lớp 12.",
      },
      {
        id: "pa5_hk1_differentiation",
        label: "PA5 – Phân hóa sâu (7 TL)",
        shortTitle: "PA5: Phân hóa sâu (7 TL)",
        gradeDistributionText: "20% L10 – 25% L11 – 55% L12",
        essayCount: 7,
        mcBreakdown: "8 Hiểu, 4 Vận dụng (6,0đ)",
        tfBreakdown: "10 ý Hiểu, 14 ý Vận dụng (6,0đ)",
        essayBreakdown: "2 câu Hiểu (1,5đ) + 5 câu Vận dụng (6,5đ) = 8,0đ",
        summary:
          "7 câu tự luận phân hóa mạnh để chọn đội tuyển, giữ đúng giới hạn chương trình đến hết HK1 lớp 12.",
        promptNote:
          "PA5 – Phân hóa sâu (20% L10 – 25% L11 – 55% L12 | 7 TL): Phần I đúng 12 câu (8 Thông hiểu, 4 Vận dụng = 6,0đ); Phần II đúng 6 câu / 24 ý (10 ý Thông hiểu, 14 ý Vận dụng = 6,0đ); Phần III đúng 7 câu Tự luận (2 câu Thông hiểu = 1,5đ; 5 câu Vận dụng = 6,5đ). CHỈ dùng kiến thức đến hết HK1 lớp 12.",
      },
    ],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu × 0,5đ = 6,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 6.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "0 Biết + 8 Hiểu (4,0đ) + 4 VD (2,0đ) — 30% (theo PA1 mặc định)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 6 Đ/S (24 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (06 câu / 24 ý × 1,0đ = 6,0 điểm)",
        questionCount: 6,
        itemCount: 24,
        points: 6.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "0 Biết + 12 ý Hiểu (3,0đ) + 12 ý VD (3,0đ) — 30% (theo PA1)",
        scoringRule: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
      },
      {
        key: "essay",
        shortLabel: "Phần III: 4–7 Tự luận",
        fullLabel: "PHẦN III. TỰ LUẬN (04–07 câu = 8,0 điểm)",
        questionCount: 5,
        itemCount: 5,
        points: 8.0,
        pointPerItemText: "Phân bổ theo PA1–PA5 (mặc định PA1: 5 câu)",
        breakdownText: "0 Biết + 1 câu Hiểu (1,0đ) + 4 câu VD (7,0đ) — 40% (PA1)",
      },
    ],
    units: [
      {
        id: "ld_hsg2_alg_10",
        chapterOrder: 1,
        chapterTitle: "1. ĐẠI SỐ VÀ MỘT SỐ YẾU TỐ GIẢI TÍCH (57,5% | 11,5đ)",
        unitTitle:
          "1.1. [Lớp 10] Phương pháp quy nạp toán học; Nhị thức Newton; Hệ PT bậc nhất ba ẩn (liên môn & thực tiễn)",
        percentText: "12,5%",
        pointsText: "2,5đ",
        mc: { th: "2", vd: "1" },
        tf: { th: "2 ý", vd: "2 ý" },
        sa: {},
        essay: {},
        specTH:
          "Thực hiện bước chứng minh quy nạp; xác định hệ số/số hạng trong khai triển nhị thức Newton $(a+b)^n$; giải hệ phương trình bậc nhất ba ẩn và đọc mô hình liên môn.",
        specVD:
          "Vận dụng quy nạp toán học, nhị thức Newton và hệ phương trình bậc nhất ba ẩn để giải bài toán đếm, đẳng thức/bất đẳng thức và bài toán thực tiễn/liên môn.",
      },
      {
        id: "ld_hsg2_alg_11",
        chapterOrder: 1,
        chapterTitle: "1. ĐẠI SỐ VÀ MỘT SỐ YẾU TỐ GIẢI TÍCH (57,5% | 11,5đ)",
        unitTitle:
          "1.2. [Lớp 11] Hàm số mũ & lôgarit; Dãy số, CSC, CSN; Giới hạn (CSN lùi vô hạn), liên tục; Đạo hàm & đạo hàm cấp hai",
        percentText: "12,5%",
        pointsText: "2,5đ",
        mc: { th: "2", vd: "1" },
        tf: { th: "2 ý", vd: "2 ý" },
        sa: {},
        essay: {},
        specTH:
          "Tính toán lũy thừa, lôgarit, giải PT/BPT mũ – lôgarit; tìm số hạng tổng quát, tổng $n$ số hạng đầu CSC/CSN; tính tổng CSN lùi vô hạn, giới hạn hàm số, xét tính liên tục và tính đạo hàm/đạo hàm cấp hai.",
        specVD:
          "Vận dụng dãy số truy hồi, hàm mũ – lôgarit, giới hạn và đạo hàm (ý nghĩa hình học, tiếp tuyến, gia tốc) trong bài toán tăng trưởng/lãi suất và bài toán phân hóa HSG.",
      },
      {
        id: "ld_hsg2_alg_12",
        chapterOrder: 1,
        chapterTitle: "1. ĐẠI SỐ VÀ MỘT SỐ YẾU TỐ GIẢI TÍCH (57,5% | 11,5đ)",
        unitTitle:
          "1.3. [Lớp 12 – Hết HK1] Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số",
        percentText: "32,5%",
        pointsText: "6,5đ",
        mc: { th: "1", vd: "1" },
        tf: { th: "4 ý", vd: "4 ý" },
        sa: {},
        essay: { th: "1 (1,0đ)", vd: "1 (2,5đ)" },
        boldEssay: true,
        specTH:
          "Xét tính đơn điệu, cực trị, GTLN–GTNN, đường tiệm cận, khảo sát sự biến thiên và vẽ đồ thị hàm số (bậc ba, phân thức hữu tỉ).",
        specVD:
          "Giải quyết bài toán chứa tham số về đơn điệu/cực trị/GTLN–GTNN và thiết lập mô hình tối ưu hóa thực tiễn bằng đạo hàm. (KHÔNG ra Nguyên hàm – Tích phân.)",
      },
      {
        id: "ld_hsg2_geo_10",
        chapterOrder: 2,
        chapterTitle: "2. HÌNH HỌC VÀ ĐO LƯỜNG (35,0% | 7,0đ)",
        unitTitle:
          "2.1. [Lớp 10] Phương pháp tọa độ trong mặt phẳng Oxy (vectơ, giải tam giác, đường thẳng, đường tròn)",
        percentText: "10,0%",
        pointsText: "2,0đ",
        mc: { th: "1" },
        tf: {},
        sa: {},
        essay: { vd: "1 (1,5đ)" },
        boldEssay: true,
        specTH:
          "Sử dụng tọa độ & phép toán vectơ để giải tam giác; viết phương trình tổng quát/tham số đường thẳng, tính khoảng cách và lập phương trình đường tròn.",
        specVD:
          "Giải bài toán tổng hợp hình học phẳng Oxy (tối ưu khoảng cách, diện tích, tiếp tuyến đường tròn và ứng dụng thực tiễn).",
      },
      {
        id: "ld_hsg2_geo_11",
        chapterOrder: 2,
        chapterTitle: "2. HÌNH HỌC VÀ ĐO LƯỜNG (35,0% | 7,0đ)",
        unitTitle:
          "2.2. [Lớp 11] Quan hệ vuông góc trong không gian, phép chiếu vuông góc, góc, khoảng cách, hình chóp cụt đều & thể tích",
        percentText: "10,0%",
        pointsText: "2,0đ",
        mc: { th: "1" },
        tf: {},
        sa: {},
        essay: { vd: "1 (1,5đ)" },
        boldEssay: true,
        specTH:
          "Nhận diện và tính góc giữa hai đường thẳng, đường thẳng vuông góc mặt phẳng, định lí ba đường vuông góc, hai mặt phẳng vuông góc; tính chất lăng trụ đứng/đều, hình hộp, lập phương, chóp đều.",
        specVD:
          "Tính khoảng cách (điểm đến mặt phẳng, hai đường chéo nhau), góc đường–mặt, góc nhị diện và thể tích khối chóp/lăng trụ/hình chóp cụt đều.",
      },
      {
        id: "ld_hsg2_geo_12",
        chapterOrder: 2,
        chapterTitle: "2. HÌNH HỌC VÀ ĐO LƯỜNG (35,0% | 7,0đ)",
        unitTitle:
          "2.3. [Lớp 12 – Hết HK1] Tọa độ của vectơ và biểu thức tọa độ các phép toán vectơ trong không gian Oxyz",
        percentText: "15,0%",
        pointsText: "3,0đ",
        mc: { th: "1" },
        tf: { th: "2 ý", vd: "2 ý" },
        sa: {},
        essay: { vd: "1 (1,5đ)" },
        boldEssay: true,
        specTH:
          "Xác định tọa độ điểm, tọa độ vectơ; tính tổng, hiệu, tích vô hướng, độ dài vectơ và góc giữa hai vectơ bằng biểu thức tọa độ Oxyz.",
        specVD:
          "Ứng dụng tọa độ vectơ và các phép toán vectơ trong Oxyz vào bài toán lực, vị trí, cực trị khoảng cách trong không gian thực tiễn. (KHÔNG ra phương trình mặt phẳng/đường thẳng/mặt cầu.)",
      },
      {
        id: "ld_hsg2_prob_10_11",
        chapterOrder: 3,
        chapterTitle: "3. THỐNG KÊ VÀ XÁC SUẤT (7,5% | 1,5đ)",
        unitTitle:
          "3.1. [Lớp 10, 11] Xác suất cổ điển; thực hành tính xác suất; các quy tắc tính xác suất",
        percentText: "7,5%",
        pointsText: "1,5đ",
        mc: { vd: "1" },
        tf: { th: "2 ý", vd: "2 ý" },
        sa: {},
        essay: {},
        specTH:
          "Thực hành tính xác suất theo định nghĩa cổ điển (Lớp 10) và vận dụng quy tắc cộng, quy tắc nhân cho biến cố xung khắc/độc lập (Lớp 11).",
        specVD:
          "Giải quyết bài toán đếm tổ hợp gắn xác suất cổ điển và phối hợp các quy tắc tính xác suất phân hóa HSG. (KHÔNG ra Xác suất có điều kiện/Bayes/Nhị thức Lớp 12.)",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Thông hiểu (40%)",
        detailText: "Theo PA1: 8 NLC (4,0đ) + 12 ý Đ/S (3,0đ) + 1 TL (1,0đ)",
        pointsText: "8,0 điểm",
        percentText: "40%",
      },
      {
        levelLabel: "Vận dụng (60%)",
        detailText: "Theo PA1: 4 NLC (2,0đ) + 12 ý Đ/S (3,0đ) + 4 TL (7,0đ)",
        pointsText: "12,0 điểm",
        percentText: "60%",
      },
      {
        levelLabel: "Phạm vi giới hạn",
        detailText:
          "L10: 27,5% (5,5đ) | L11: 25,0% (5,0đ) | L12 hết HK1: 47,5% (9,5đ) — KHÔNG Tích phân / PT Oxyz / XS có ĐK",
        pointsText: "20,0 điểm",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Mẫu 2 chuẩn Sở GD&ĐT Lâm Đồng (Phụ lục CV 1499/SGDĐT-GDTrH ngày 21/10/2025) — HSG Toán THPT, thời gian 180 phút, thang điểm 20,0 (KHÔNG phải 10,0).",
      "GIỚI HẠN KIẾN THỨC BẮT BUỘC ĐẾN HẾT HK1 LỚP 12: TUYỆT ĐỐI KHÔNG sinh bất kỳ câu hỏi/ý nào thuộc các nội dung HK2 lớp 12 gồm: (a) Nguyên hàm – Tích phân và ứng dụng; (b) Phương trình mặt phẳng, phương trình đường thẳng, phương trình mặt cầu trong Oxyz; (c) Xác suất có điều kiện, công thức xác suất toàn phần, công thức Bayes, phân bố nhị thức lớp 12.",
      "Lớp 12 CHỈ ĐƯỢC PHÉP ra: (1) Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số; (2) Tọa độ của vectơ đối với một hệ tọa độ và biểu thức tọa độ các phép toán vectơ trong không gian Oxyz.",
      "Lớp 10 gồm: Quy nạp toán học, Nhị thức Newton, Hệ PT bậc nhất ba ẩn (liên môn & thực tiễn), Phương pháp tọa độ Oxy (vectơ, giải tam giác, đường thẳng, đường tròn), Xác suất cổ điển. Lớp 11 gồm: Hàm số mũ & lôgarit, Dãy số/CSC/CSN, Giới hạn (CSN lùi vô hạn), hàm số liên tục, Đạo hàm & đạo hàm cấp hai, Quan hệ vuông góc trong không gian & phép chiếu vuông góc (kèm hình chóp cụt đều và thể tích), Các quy tắc tính xác suất.",
      "Tỉ lệ cấp độ tư duy ĐÚNG 0% Biết – 40% Thông hiểu (8,0đ) – 60% Vận dụng (12,0đ). Không sinh câu hỏi mức Nhận biết.",
      "Cơ cấu 3 phần cố định: Phần I (mc) ĐÚNG 12 câu × 0,5đ = 6,0đ (30%); Phần II (tf) ĐÚNG 06 câu / 24 ý × 1,0đ = 6,0đ (30%, bậc thang 1 ý: 0,1đ – 2 ý: 0,25đ – 3 ý: 0,5đ – 4 ý: 1,0đ); Phần III (essay) 04–07 câu = 8,0đ (40%, mặc định PA1 gồm 5 câu).",
      "Phân bổ khối lớp nằm trong khung: Lớp 10 (20–30%), Lớp 11 (20–30%), Lớp 12 hết HK1 (40–60%).",
    ],
    scoringSummaryNote:
      "Thang 20,0 | Giới hạn HẾT HK1 Lớp 12 | 0% Biết – 40% Hiểu (8,0đ) – 60% VD (12,0đ): NLC 6,0đ (12×0,5đ) + Đ/S 6,0đ (6×1,0đ bậc thang) + TL 8,0đ (4–7 câu). KHÔNG ra Tích phân, PT mp/đt/mặt cầu Oxyz hay XS có điều kiện L12.",
  },
];
