// ============================================================================
// ĐỢT 31: BỘ 03 MẪU TUYỂN SINH VÀO LỚP 10 THPT NĂM HỌC 2027 – 2028
// SỞ GD&ĐT TP. HỒ CHÍ MINH (CÔNG VĂN SỐ 14084/SGDĐT-QLCL NGÀY 28/12/2026)
// 1. Môn Toán (Tự luận 100% | 07 Bài lớn / 14 ý | 30% NB – 40% TH – 30% VD | TD 30% – GQ 35% – MH 35%)
// 2. Môn Ngữ văn (Tự luận 100% | 02 Phần / 07 câu | 20% NB – 40% TH – 40% VD | Ngữ liệu ≤ 1.300 chữ)
// 3. Môn Tiếng Anh (40 câu | 04 Phần | 20% NB [8] – 40% TH [16] – 40% VD [16])
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH31_HCM_TS10_2027: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT TP. HỒ CHÍ MINH — TUYỂN SINH 10 (2027–2028) — MÔN TOÁN
  // =========================================================================
  {
    id: "prov_hcm_2027_toan10_ts",
    optionLabel:
      "[TS10 2027–2028 • Sở GD TP. HCM] Môn Toán (CV 14084 • Tự luận 100% • 07 Bài / 14 ý • 30-40-30 • 35% MH thực tế)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HỒ CHÍ MINH",
    schoolSubHeader: "KỲ THI TUYỂN SINH VÀO LỚP 10 THPT",
    examTitle: "TUYỂN SINH VÀO LỚP 10 THPT – MÔN TOÁN",
    semesterLabel: "Tuyển sinh 10",
    schoolYear: "Năm học 2027 – 2028",
    grade: 9,
    subject: "Toán",
    durationMinutes: 120,
    totalPoints: 10,
    category: "ts10",
    legalBasis:
      "Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh — Cấu trúc đề thi Tuyển sinh vào lớp 10 THPT năm học 2027–2028 (Chương trình GDPT 2018 THCS, chủ yếu lớp 8 & lớp 9)",
    totalQuestionsText:
      "07 Bài lớn (14 ý hỏi Tự luận 100%) / 10,0 điểm — 35% bài toán mô hình hóa thực tế",
    levelRatioText:
      "30% Nhận biết (4 ý = 3,0đ) – 40% Thông hiểu (6 ý = 4,0đ) – 30% Vận dụng (4 ý = 3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    hasCompetencyCodes: true,
    tfScoringRule:
      "Hình thức Tự luận 100% (07 Bài lớn – 14 ý hỏi, thang điểm 10,0đ). Tỉ lệ cấp độ tư duy: 30% NB (4 ý) – 40% TH (6 ý) – 30% VD (4 ý). Năng lực: TD 30% (7a, 7b, 7c) – GQ 35% (Số & Đại số 25%, TK&XS 10%) – MH 35% (Số & Đại số 20%, HH&ĐL 15%).",
    defaultExamCodes: ["TS10-01", "TS10-02", "TS10-03", "TS10-04"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 07 Bài (14 ý)",
        fullLabel:
          "ĐỀ THI TUYỂN SINH VÀO LỚP 10 — TỰ LUẬN 100% (07 Bài lớn / 14 ý hỏi – 10,0 điểm)",
        questionCount: 7,
        itemCount: 14,
        points: 10.0,
        pointPerItemText:
          "Bài 1 (1,5đ) • Bài 2 (1,0đ) • Bài 3 (1,0đ) • Bài 4 (1,5đ) • Bài 5 (1,0đ) • Bài 6 (1,0đ) • Bài 7 (3,0đ)",
        breakdownText: "4 NB (3,0đ – 30%) + 6 TH (4,0đ – 40%) + 4 VD (3,0đ – 30%)",
      },
    ],
    units: [
      {
        id: "hcm_ts10_2027_toan_b1",
        chapterOrder: 1,
        chapterTitle: "Bài 1 (1,5 điểm) – Hàm số y = ax² (a ≠ 0)",
        unitTitle: "a) Vẽ đồ thị (P) của hàm số y = ax²; b) Tìm điểm thuộc (P) thỏa điều kiện",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Bài 1a (1,0đ – 10%)", th: "Bài 1b (0,5đ – 5%)" },
        boldEssay: true,
        competencyNote: "Năng lực Giải quyết vấn đề toán học (GQ – Số & Đại số)",
        competencyCells: {
          gq: { nb: "1a (1,0đ)", th: "1b (0,5đ)" },
          commandsText: "2 ý (1,5đ)",
        },
        specNB:
          "Lập bảng giá trị (ít nhất 5 điểm đặc trưng đối xứng qua trục tung) và vẽ chính xác đồ thị parabol $(P): y = ax^2$ (Bài 1a – 1,0đ / 10%).",
        specTH:
          "Tìm tọa độ các điểm thuộc $(P)$ thỏa mãn điều kiện cho trước về tung độ, hoành độ hoặc hệ thức giữa tung độ và hoành độ (Bài 1b – 0,5đ / 5%; tổng Bài 1b + Bài 2a = 10%).",
      },
      {
        id: "hcm_ts10_2027_toan_b2",
        chapterOrder: 2,
        chapterTitle: "Bài 2 (1,0 điểm) – Phương trình bậc hai ax² + bx + c = 0 (a ≠ 0)",
        unitTitle: "a) Điều kiện có nghiệm của phương trình; b) Hệ thức Viète tính biểu thức nghiệm",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Bài 2a (0,5đ – 5%)", vd: "Bài 2b (0,5đ – 5%)" },
        boldEssay: true,
        competencyNote: "Năng lực Giải quyết vấn đề toán học (GQ – Số & Đại số; 1b + 2a = 10%)",
        competencyCells: {
          gq: { th: "2a (0,5đ)", vd: "2b (0,5đ)" },
          commandsText: "2 ý (1,0đ)",
        },
        specTH:
          "Chứng tỏ phương trình bậc hai luôn có hai nghiệm phân biệt hoặc tìm điều kiện có nghiệm (tính $\\Delta$ hoặc $\\Delta'$, hoặc nhận xét $a \\cdot c < 0$) (Bài 2a – 0,5đ / 5%; tổng Bài 1b + Bài 2a = 10%).",
        specVD:
          "Không giải phương trình, vận dụng định lí Viète ($x_1 + x_2 = -\\frac{b}{a}, x_1x_2 = \\frac{c}{a}$) để tính giá trị biểu thức đối xứng/liên quan đến hai nghiệm (Bài 2b – 0,5đ / 5%).",
      },
      {
        id: "hcm_ts10_2027_toan_b3",
        chapterOrder: 3,
        chapterTitle: "Bài 3 (1,0 điểm) – Toán thực tế Xác suất, Thống kê",
        unitTitle: "Bảng tần số/tần số tương đối, biểu đồ hoặc xác suất biến cố thực tế",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Bài 3a (0,5đ – 5%)", th: "Bài 3b (0,5đ – 5%)" },
        boldEssay: true,
        competencyNote: "Năng lực Giải quyết vấn đề toán học (GQ – Thống kê & Xác suất 10%)",
        competencyCells: {
          gq: { nb: "3a (0,5đ)", th: "3b (0,5đ)" },
          commandsText: "2 ý (1,0đ)",
        },
        specNB:
          "Đọc số liệu từ bảng/biểu đồ thực tế, xác định cỡ mẫu, tần số hoặc không gian mẫu $\\Omega$ và số phần tử thuận lợi đơn giản (Bài 3a – 0,5đ / 5%).",
        specTH:
          "Tính tần số tương đối, giá trị trung bình hoặc xác suất của một biến cố trong tình huống thực tiễn đời sống (Bài 3b – 0,5đ / 5%).",
      },
      {
        id: "hcm_ts10_2027_toan_b4",
        chapterOrder: 4,
        chapterTitle: "Bài 4 (1,5 điểm) – Bài toán thực tế lập biểu thức",
        unitTitle: "a) Viết biểu thức A theo đại lượng x; b) Tìm x để A thỏa điều kiện cho trước",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Bài 4a (0,5đ – 5%), Bài 4b (1,0đ – 10%)" },
        boldEssay: true,
        competencyNote: "Năng lực Mô hình hóa toán học (MH – Số & Đại số)",
        competencyCells: {
          mh: { th: "4a (0,5đ) + 4b (1,0đ)" },
          commandsText: "2 ý (1,5đ)",
        },
        specTH:
          "Bài 4a (TH – 0,5đ / 5%): Thiết lập và thu gọn biểu thức $A$ biểu diễn theo một đại lượng $x$ (chi phí, doanh thu, diện tích, cước phí, khuyến mãi...). Bài 4b (TH – 1,0đ / 10%): Giải phương trình/bất phương trình hoặc thay số tìm giá trị của $x$ để $A$ thỏa mãn điều kiện thực tế cho trước.",
      },
      {
        id: "hcm_ts10_2027_toan_b5",
        chapterOrder: 5,
        chapterTitle: "Bài 5 (1,0 điểm) – Toán thực tế Hình học",
        unitTitle:
          "Chu vi, diện tích (tam giác, tứ giác, đường tròn, cung tròn, hình quạt, viên phân, vành khăn) hoặc Sxq, Stp, V hình khối thực tế",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Bài 5a (0,5đ – 5%)", vd: "Bài 5b (0,5đ – 5%)" },
        boldEssay: true,
        competencyNote: "Năng lực Mô hình hóa toán học (MH – Hình học & Đo lường)",
        competencyCells: {
          mh: { nb: "5a (0,5đ)", vd: "5b (0,5đ)" },
          commandsText: "2 ý (1,0đ)",
        },
        specNB:
          "Nhận diện yếu tố hình học thực tế (bán kính, đường kính, chiều cao, đường sinh) và tính đại lượng cơ bản như chu vi, diện tích, $S_{xq}$, $S_{tp}$ hoặc thể tích $V$ (Bài 5a – 0,5đ / 5%).",
        specVD:
          "Vận dụng công thức hình phẳng (cung tròn, hình quạt, viên phân, vành khăn) hoặc hình khối thực tế (lăng trụ đứng, chóp đều, hình trụ, nón, cầu) giải bài toán ghép hình, làm tròn hoặc tính chi phí vật liệu (Bài 5b – 0,5đ / 5%).",
      },
      {
        id: "hcm_ts10_2027_toan_b6",
        chapterOrder: 6,
        chapterTitle: "Bài 6 (1,0 điểm) – Toán thực tế Đại số",
        unitTitle: "Phương trình, bất phương trình, hệ phương trình bậc nhất hai ẩn trong thực tế",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Bài 6 (1,0đ – 10%)" },
        boldEssay: true,
        competencyNote: "Năng lực Mô hình hóa toán học (MH – Số & Đại số)",
        competencyCells: {
          mh: { vd: "6 (1,0đ)" },
          commandsText: "1 ý (1,0đ)",
        },
        specVD:
          "Mô hình hóa bài toán thực tế (mua bán, giảm giá, lãi suất, chuyển động, năng suất, trộn dung dịch...) bằng phương trình, bất phương trình hoặc hệ phương trình bậc nhất hai ẩn; giải và kết luận đúng yêu cầu thực tiễn (Bài 6 – 1,0đ / 10%).",
      },
      {
        id: "hcm_ts10_2027_toan_b7",
        chapterOrder: 7,
        chapterTitle: "Bài 7 (3,0 điểm) – Bài toán Hình học phẳng (3 câu)",
        unitTitle:
          "a) 4 điểm thuộc đường tròn, //, ⊥, bằng nhau; b) Hệ thức, bằng nhau, thẳng hàng, đồng quy; c) Độ dài, chu vi, diện tích, số đo góc",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "Bài 7a (1,0đ – 10%)",
          th: "Bài 7b (1,0đ – 10%)",
          vd: "Bài 7c (1,0đ – 10%)",
        },
        boldEssay: true,
        competencyNote: "Năng lực Tư duy & lập luận toán học (TD – 30%: 7a, 7b, 7c)",
        competencyCells: {
          td: { nb: "7a (1,0đ)", th: "7b (1,0đ)", vd: "7c (1,0đ)" },
          commandsText: "3 ý (3,0đ)",
        },
        specNB:
          "Chứng minh 4 điểm cùng thuộc một đường tròn (tứ giác nội tiếp), hai đường thẳng song song/vuông góc, hoặc hai góc/đoạn thẳng bằng nhau cơ bản (Bài 7a – 1,0đ / 10%).",
        specTH:
          "Chứng minh hệ thức đoạn thẳng qua tam giác đồng dạng/hệ thức lượng, các yếu tố bằng nhau, ba điểm thẳng hàng hoặc ba đường đồng quy (Bài 7b – 1,0đ / 10%).",
        specVD:
          "Vận dụng tổng hợp kiến thức đường tròn, góc nội tiếp, tiếp tuyến, tỉ số lượng giác để tính độ dài đoạn thẳng, chu vi, diện tích hoặc số đo góc (Bài 7c – 1,0đ / 10%).",
      },
    ],
    competencyMatrix: {
      enabled: true,
      specialNotes: [
        "Theo Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh (Kỳ thi Tuyển sinh vào lớp 10 THPT năm học 2027 – 2028).",
        "Phân bổ năng lực chuẩn: Tư duy & lập luận toán học (TD) 30% [7a, 7b, 7c] | Giải quyết vấn đề toán học (GQ) 35% [Số & Đại số 25%, Thống kê & Xác suất 10%] | Mô hình hóa toán học (MH) 35% [Số & Đại số 20%, Hình học & Đo lường 15%].",
        "Lưu ý quy ước ma trận: Tổng tỉ lệ câu 1b (TH) + câu 2a (TH) = 10% (1,0 điểm); Bài 4 gồm 4a (TH – 5%) và 4b (TH – 10%).",
      ],
      footerCommandTotals: {
        td: { nb: "1", th: "1", vd: "1" },
        gq: { nb: "2", th: "3", vd: "1" },
        mh: { nb: "1", th: "2", vd: "2" },
        totalText: "14 ý (07 Bài lớn)",
      },
      footerPointTotals: {
        td: { nb: "1,0đ", th: "1,0đ", vd: "1,0đ" },
        gq: { nb: "1,5đ", th: "1,5đ", vd: "0,5đ" },
        mh: { nb: "0,5đ", th: "1,5đ", vd: "1,5đ" },
        totalText: "10,0đ",
      },
      footerCompetencySummary: {
        tdText: "30% (3,0đ – Bài 7a, 7b, 7c)",
        gqText: "35% (3,5đ – Số & ĐS 25%, TK & XS 10%)",
        mhText: "35% (3,5đ – Số & ĐS 20%, HH & ĐL 15%)",
        totalText: "100% (10,0đ)",
      },
      footerLevelRowLabel: "Tỉ lệ cấp độ tư duy (NB – TH – VD)",
      footerLevelSummaryText:
        "30% Nhận biết (4 ý = 3,0đ) – 40% Thông hiểu (6 ý = 4,0đ) – 30% Vận dụng (4 ý = 3,0đ)",
    },
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "4 ý: Bài 1a (1,0đ), Bài 3a (0,5đ), Bài 5a (0,5đ), Bài 7a (1,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "6 ý: Bài 1b (0,5đ), Bài 2a (0,5đ), Bài 3b (0,5đ), Bài 4a (0,5đ), Bài 4b (1,0đ), Bài 7b (1,0đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "4 ý: Bài 2b (0,5đ), Bài 5b (0,5đ), Bài 6 (1,0đ), Bài 7c (1,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "07 Bài lớn / 14 ý Tự luận 100% (TD 30% • GQ 35% • MH 35%)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh — Đề thi Tuyển sinh vào lớp 10 THPT năm học 2027–2028 môn Toán (120 phút, thang điểm 10,0đ, Tự luận 100%).",
      "Mảng mc, tf, sa đều ĐỂ RỖNG []. Mảng essay bắt buộc xuất ĐÚNG 14 phần tử tương ứng đúng 07 Bài lớn (tổng điểm CHÍNH XÁC = 10,0đ, đúng tỉ lệ 30% NB – 40% TH – 30% VD và 35% bài toán mô hình hóa thực tế):",
      "• Bài 1 (1,5đ – Hàm số y = ax²): 'Bài 1a' (NB, points: 1.0, code TD/GQ: 'GQ') vẽ đồ thị (P) của hàm số y = ax² (số liệu đẹp, lập bảng ít nhất 5 điểm); 'Bài 1b' (TH, points: 0.5, 'GQ') tìm những điểm thuộc (P) thỏa điều kiện cho trước.",
      "• Bài 2 (1,0đ – Phương trình bậc hai ax² + bx + c = 0): 'Bài 2a' (TH, points: 0.5, 'GQ') tìm điều kiện có nghiệm / chứng minh luôn có 2 nghiệm phân biệt; 'Bài 2b' (VD, points: 0.5, 'GQ') vận dụng hệ thức Viète tính giá trị biểu thức liên quan đến nghiệm (không giải phương trình).",
      "• Bài 3 (1,0đ – Toán thực tế Xác suất, Thống kê): 'Bài 3a' (NB, points: 0.5, 'GQ') đọc/xử lý thông tin cơ bản từ bảng số liệu/biểu đồ hoặc không gian mẫu; 'Bài 3b' (TH, points: 0.5, 'GQ') tính tần số tương đối hoặc xác suất biến cố thực tế.",
      "• Bài 4 (1,5đ – Bài toán thực tế lập biểu thức, Mô hình hóa MH): 'Bài 4a' (TH, points: 0.5, 'MH') viết biểu thức A biểu diễn theo đại lượng x trong bối cảnh thực tế đời sống/kinh tế/kỹ thuật; 'Bài 4b' (TH, points: 1.0, 'MH') tìm giá trị của x để A thỏa điều kiện cho trước.",
      "• Bài 5 (1,0đ – Toán thực tế Hình học, Mô hình hóa MH): 'Bài 5a' (NB, points: 0.5, 'MH') tính chu vi/diện tích (tam giác, tứ giác, đường tròn, cung tròn, hình quạt, viên phân, vành khăn) hoặc Sxq, Stp, V hình khối thực tế; 'Bài 5b' (VD, points: 0.5, 'MH') câu hỏi thực tiễn nâng cao (vật liệu, ghép hình, làm tròn kết quả).",
      "• Bài 6 (1,0đ – Toán thực tế Đại số, Mô hình hóa MH): 'Bài 6' (VD, points: 1.0, 'MH') bài toán thực tế giải bằng phương trình, bất phương trình hoặc hệ phương trình bậc nhất hai ẩn (kèm kết luận thực tiễn đầy đủ).",
      "• Bài 7 (3,0đ – Bài toán Hình học phẳng, Tư duy & lập luận TD 30%): 'Bài 7a' (NB, points: 1.0, 'TD') chứng minh 4 điểm thuộc đường tròn / song song / vuông góc / bằng nhau; 'Bài 7b' (TH, points: 1.0, 'TD') chứng minh hệ thức / các yếu tố bằng nhau / thẳng hàng / đồng quy; 'Bài 7c' (VD, points: 1.0, 'TD') tính toán độ dài, chu vi, diện tích hoặc số đo góc. Đảm bảo mô tả đầy đủ giả thiết hình học để học sinh tự vẽ hình chính xác.",
      "TỈ TRỌNG BẮT BUỘC 35% MÔ HÌNH HÓA THỰC TẾ: Bài 4 (1,5đ) + Bài 5 (1,0đ) + Bài 6 (1,0đ) = 3,5đ / 10,0đ (35%), tất cả đều phải đặt trong bối cảnh thực tế TP.HCM / đời sống hiện đại (giao thông, metro, giá điện/nước, khuyến mãi, xây dựng, nông nghiệp công nghệ cao, sản xuất...) với số liệu logic, đẹp và kiểm chứng đáp số chính xác 100%.",
    ],
    scoringSummaryNote:
      "Tự luận 100% (07 Bài lớn / 14 ý = 10,0đ): 30% NB (4 ý = 3,0đ) – 40% TH (6 ý = 4,0đ) – 30% VD (4 ý = 3,0đ) | Năng lực: TD 30% – GQ 35% – MH 35% (thực tế).",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT TP. HỒ CHÍ MINH — TUYỂN SINH 10 (2027–2028) — MÔN NGỮ VĂN
  // =========================================================================
  {
    id: "prov_hcm_2027_van10_ts",
    optionLabel:
      "[TS10 2027–2028 • Sở GD TP. HCM] Môn Ngữ văn (CV 14084 • 02 Phần / 07 câu • 20-40-40 • Ngữ liệu ≤ 1.300 chữ)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HỒ CHÍ MINH",
    schoolSubHeader: "KỲ THI TUYỂN SINH VÀO LỚP 10 THPT",
    examTitle: "TUYỂN SINH VÀO LỚP 10 THPT – MÔN NGỮ VĂN",
    semesterLabel: "Tuyển sinh 10",
    schoolYear: "Năm học 2027 – 2028",
    grade: 9,
    subject: "Ngữ văn",
    durationMinutes: 120,
    totalPoints: 10,
    category: "ts10",
    legalBasis:
      "Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh — Cấu trúc đề thi Tuyển sinh vào lớp 10 THPT năm học 2027–2028 (Ngữ liệu ngoài SGK ≤ 1.300 chữ, tích hợp Đọc hiểu & Viết)",
    totalQuestionsText:
      "02 Phần (07 câu Tự luận: Phần 1 = 5,0đ [5 câu] + Phần 2 = 5,0đ [2 câu]) / 10,0 điểm",
    levelRatioText:
      "20% Nhận biết (2,0đ) – 40% Thông hiểu (4,0đ) – 40% Vận dụng (4,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Tự luận 100% tích hợp Đọc hiểu & Viết (ngữ liệu ngoài SGK, tổng độ dài ≤ 1.300 chữ). Phần 1 (5,0đ): Đọc hiểu VB văn học 3,0đ (4 câu: 1 NB 5%, 2 TH 15%, 1 VD 10%; có 01 câu Tiếng Việt) + Viết đoạn văn ~200 chữ 2,0đ (5% NB, 5% TH, 10% VD). Phần 2 (5,0đ): Đọc hiểu VB nghị luận/thông tin 1,0đ (1 câu TH 10%) + Viết bài văn NLXH 4,0đ (10% NB, 10% TH, 20% VD).",
    defaultExamCodes: ["VAN10-01", "VAN10-02", "VAN10-03", "VAN10-04"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 02 Phần / 07 câu",
        fullLabel:
          "PHẦN 1: Đọc hiểu VBVH (3,0đ – 4 câu) + Viết đoạn ~200 chữ (2,0đ) | PHẦN 2: Đọc hiểu VBNL/TT (1,0đ – 1 câu) + Viết bài NLXH (4,0đ)",
        questionCount: 7,
        itemCount: 7,
        points: 10.0,
        pointPerItemText: "Phần 1 (5,0đ – 5 câu) + Phần 2 (5,0đ – 2 câu)",
        breakdownText: "NB: 20% (2,0đ) | TH: 40% (4,0đ) | VD: 40% (4,0đ)",
      },
    ],
    units: [
      {
        id: "hcm_ts10_2027_van_p1_c1",
        chapterOrder: 1,
        chapterTitle: "Phần 1 (5,0 điểm – 50%) – Đọc hiểu văn bản văn học & Viết đoạn văn",
        unitTitle: "Câu 1 (3,0đ – 4 câu): Đọc hiểu văn bản văn học ngoài SGK (có 01 câu Tiếng Việt)",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "1 câu (5% – 0,5đ)",
          th: "2 câu (15% – 1,5đ)",
          vd: "1 câu (10% – 1,0đ)",
        },
        boldEssay: true,
        competencyNote: "04 câu đọc hiểu VBVH ngoài SGK, bắt buộc có 01 câu kiến thức Tiếng Việt (lớp 8–9).",
        specNB:
          "Nhận biết thể loại, phương thức biểu đạt, đề tài, nhân vật/hình ảnh, vần/nhịp hoặc yếu tố Tiếng Việt (biện pháp tu từ, thành phần câu, từ loại, nghĩa của từ...) trong văn bản (1 câu – 0,5đ / 5%).",
        specTH:
          "Hiểu nội dung, chủ đề, thông điệp, tác dụng của biện pháp tu từ/chi tiết nghệ thuật/hình ảnh thơ hoặc giải thích kiến thức Tiếng Việt trong ngữ cảnh (2 câu – 1,5đ / 15%).",
        specVD:
          "Liên hệ, rút ra bài học nhận thức, thái độ hoặc bày tỏ suy nghĩ cá nhân từ nội dung văn bản văn học (1 câu – 1,0đ / 10%).",
      },
      {
        id: "hcm_ts10_2027_van_p1_c2",
        chapterOrder: 1,
        chapterTitle: "Phần 1 (5,0 điểm – 50%) – Đọc hiểu văn bản văn học & Viết đoạn văn",
        unitTitle:
          "Câu 2 (2,0đ – 1 câu): Viết đoạn văn ~200 chữ (cảm nghĩ về bài/đoạn thơ HOẶC phân tích chủ đề, nghệ thuật)",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "5% (0,5đ)",
          th: "5% (0,5đ)",
          vd: "10% (1,0đ)",
        },
        boldEssay: true,
        competencyNote: "Chấm tích hợp 3 mức độ: 5% NB (0,5đ) – 5% TH (0,5đ) – 10% VD (1,0đ).",
        specNB:
          "Đảm bảo hình thức đoạn văn dung lượng khoảng 200 chữ, xác định đúng yêu cầu đề (cảm nghĩ thơ hoặc phân tích chủ đề, nghệ thuật), chuẩn chính tả/ngữ pháp (0,5đ – 5%).",
        specTH:
          "Nêu và làm rõ được nội dung chủ đề, cảm xúc chủ đạo hoặc những nét nghệ thuật đặc sắc của ngữ liệu (0,5đ – 5%).",
        specVD:
          "Cảm nhận sâu sắc, diễn đạt tinh tế, sáng tạo, liên hệ giàu cảm xúc và sử dụng dẫn chứng chọn lọc thuyết phục (1,0đ – 10%).",
      },
      {
        id: "hcm_ts10_2027_van_p2_c1",
        chapterOrder: 2,
        chapterTitle: "Phần 2 (5,0 điểm – 50%) – Đọc hiểu VB nghị luận/thông tin & Viết bài văn NLXH",
        unitTitle: "Câu 1 (1,0đ – 1 câu): Đọc hiểu văn bản nghị luận hoặc văn bản thông tin ngoài SGK",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "1 câu (10% – 1,0đ)" },
        boldEssay: true,
        competencyNote: "Ngữ liệu nghị luận hoặc thông tin gắn đời sống; tổng độ dài cả 2 ngữ liệu ≤ 1.300 chữ.",
        specTH:
          "Phân tích thông tin cốt lõi, mối liên hệ giữa luận điểm – lí lẽ – bằng chứng hoặc ý nghĩa dữ liệu/thông điệp trong văn bản nghị luận/thông tin (1 câu – 1,0đ / 10%).",
      },
      {
        id: "hcm_ts10_2027_van_p2_c2",
        chapterOrder: 2,
        chapterTitle: "Phần 2 (5,0 điểm – 50%) – Đọc hiểu VB nghị luận/thông tin & Viết bài văn NLXH",
        unitTitle:
          "Câu 2 (4,0đ – 1 câu): Viết bài văn nghị luận xã hội (đồng tình/phản đối HOẶC vấn đề cần giải quyết kèm giải pháp khả thi)",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "10% (1,0đ)",
          th: "10% (1,0đ)",
          vd: "20% (2,0đ)",
        },
        boldEssay: true,
        competencyNote: "Chấm tích hợp 3 mức độ: 10% NB (1,0đ) – 10% TH (1,0đ) – 20% VD (2,0đ).",
        specNB:
          "Đảm bảo cấu trúc 3 phần bài văn nghị luận xã hội, xác định đúng vấn đề cần nghị luận, chuẩn chính tả, diễn đạt rõ ràng (1,0đ – 10%).",
        specTH:
          "Giải thích đúng vấn đề, triển khai hệ thống luận điểm mạch lạc bằng lí lẽ hợp lí và dẫn chứng đời sống thuyết phục (1,0đ – 10%).",
        specVD:
          "Thể hiện chính kiến rõ ràng (đồng tình/phản đối) hoặc đề xuất giải pháp khả thi, có phản biện mở rộng, liên hệ bản thân và sáng tạo trong cách viết (2,0đ – 20%).",
      },
    ],
    selectionNotes: {
      title: "Quy định Ngữ liệu & Cấu trúc đề Ngữ văn TS10 TP. Hồ Chí Minh (CV 14084/SGDĐT-QLCL)",
      items: [
        {
          symbol: "Ngữ liệu",
          rule: "Bắt buộc ngoài SGK hiện hành (chủ yếu lớp 8, 9), tổng độ dài cả 2 ngữ liệu không quá 1.300 chữ, ghi rõ tác giả/nguồn trích.",
        },
        {
          symbol: "Tỉ lệ",
          rule: "NB 20% (2,0đ: ĐH P1 5% + Viết P1 5% + Viết P2 10%) – TH 40% (4,0đ: ĐH P1 15% + Viết P1 5% + ĐH P2 10% + Viết P2 10%) – VD 40% (4,0đ: ĐH P1 10% + Viết P1 10% + Viết P2 20%).",
        },
      ],
    },
    summarySubTable: [
      { levelLabel: "Nhận biết (NB)", detailText: "P1 C1 (5%) + P1 C2 (5%) + P2 C2 (10%)", pointsText: "2,0đ", percentText: "20%" },
      { levelLabel: "Thông hiểu (TH)", detailText: "P1 C1 (15%) + P1 C2 (5%) + P2 C1 (10%) + P2 C2 (10%)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Vận dụng (VD)", detailText: "P1 C1 (10%) + P1 C2 (10%) + P2 C2 (20%)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Tổng cộng", detailText: "02 Phần / 07 câu (Tích hợp Đọc hiểu & Viết)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh — Đề thi Tuyển sinh vào lớp 10 THPT năm học 2027–2028 môn Ngữ văn (120 phút, 10,0 điểm, Tự luận 100%).",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Tổng độ dài cả 2 ngữ liệu ngoài SGK KHÔNG QUÁ 1.300 chữ, bắt buộc ghi rõ nguồn/tác giả.",
      "Mảng essay xuất ĐÚNG 7 câu hỏi (tổng 10,0 điểm): Phần 1 (5,0đ): 'Phần 1 - Câu 1a' (NB, 0,5đ), 'Phần 1 - Câu 1b' (TH, 0,75đ), 'Phần 1 - Câu 1c' (TH, 0,75đ — trong 4 câu 1a–1d bắt buộc có đúng 01 câu Tiếng Việt lớp 8–9), 'Phần 1 - Câu 1d' (VD, 1,0đ), 'Phần 1 - Câu 2' (VD, 2,0đ — viết đoạn văn ~200 chữ ghi rõ cảm nghĩ về bài/đoạn thơ HOẶC phân tích chủ đề, nghệ thuật; hướng dẫn chấm tách rõ 0,5đ NB – 0,5đ TH – 1,0đ VD). Phần 2 (5,0đ): 'Phần 2 - Câu 1' (TH, 1,0đ — đọc hiểu văn bản nghị luận hoặc văn bản thông tin ngoài SGK), 'Phần 2 - Câu 2' (VD, 4,0đ — viết bài văn nghị luận xã hội về vấn đề đời sống đồng tình/phản đối HOẶC vấn đề cần giải quyết kèm giải pháp khả thi; hướng dẫn chấm tách rõ 1,0đ NB – 1,0đ TH – 2,0đ VD).",
    ],
    scoringSummaryNote:
      "Tự luận 100% (02 Phần / 07 câu = 10,0đ): Phần 1 (5,0đ) + Phần 2 (5,0đ) | 20% NB (2,0đ) – 40% TH (4,0đ) – 40% VD (4,0đ).",
  },

  // =========================================================================
  // 3. SỞ GD&ĐT TP. HỒ CHÍ MINH — TUYỂN SINH 10 (2027–2028) — MÔN TIẾNG ANH
  // =========================================================================
  {
    id: "prov_hcm_2027_anh10_ts",
    optionLabel:
      "[TS10 2027–2028 • Sở GD TP. HCM] Môn Tiếng Anh (CV 14084 • 40 câu / 04 Phần • 20-40-40)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HỒ CHÍ MINH",
    schoolSubHeader: "KỲ THI TUYỂN SINH VÀO LỚP 10 THPT",
    examTitle: "TUYỂN SINH VÀO LỚP 10 THPT – MÔN TIẾNG ANH",
    semesterLabel: "Tuyển sinh 10",
    schoolYear: "Năm học 2027 – 2028",
    grade: 9,
    subject: "Tiếng Anh",
    durationMinutes: 90,
    totalPoints: 10,
    category: "ts10",
    legalBasis:
      "Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh — Cấu trúc đề thi Tuyển sinh vào lớp 10 THPT năm học 2027–2028 môn Tiếng Anh (40 câu × 0,25đ = 10,0 điểm)",
    totalQuestionsText:
      "40 câu / 10,0 điểm (28 câu Trắc nghiệm [P1, P2, P4] + 12 câu Tự luận Viết [P3])",
    levelRatioText:
      "20% Nhận biết (8 câu = 2,0đ) – 40% Thông hiểu (16 câu = 4,0đ) – 40% Vận dụng (16 câu = 4,0đ)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Thang điểm 10,0đ gồm ĐÚNG 40 câu × 0,25đ/câu chia thành 04 Phần: Phần 1 Ngữ âm (C1–C4: 1,0đ), Phần 2 Từ vựng–Ngữ pháp–Giao tiếp (C5–C16: 3,0đ), Phần 4 Đọc hiểu (C17–C28: 3,0đ), Phần 3 Viết (C29–C40: 3,0đ).",
    defaultExamCodes: ["ANH10-01", "ANH10-02", "ANH10-03", "ANH10-04"],
    parts: [
      {
        key: "mc",
        shortLabel: "Trắc nghiệm (28 câu: C1–C28)",
        fullLabel:
          "PHẦN 1 (Ngữ âm: C1–C4) + PHẦN 2 (TV–NP–GT: C5–C16) + PHẦN 4 (Đọc hiểu: C17–C28) — 28 câu × 0,25đ = 7,0 điểm",
        questionCount: 28,
        itemCount: 28,
        points: 7.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "6 NB (1,5đ) + 12 TH (3,0đ) + 10 VD (2,5đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần 3 – Viết (12 câu: C29–C40)",
        fullLabel:
          "PHẦN 3. VIẾT — Word form (C29–C34), Viết cụm từ theo thông tin cho sẵn (C35–C36), Viết câu (C37–C40) — 12 câu × 0,25đ = 3,0 điểm",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "2 NB (0,5đ) + 4 TH (1,0đ) + 6 VD (1,5đ)",
      },
    ],
    units: [
      {
        id: "hcm_ts10_2027_anh_p1",
        chapterOrder: 1,
        chapterTitle: "Phần 1 – Ngữ âm (1,0 điểm – 4 câu: C1–C4)",
        unitTitle: "Phát âm nguyên âm/phụ âm cơ bản (C1–C2) & Trọng âm (C3–C4)",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C1, C3 (0,5đ)", th: "C2, C4 (0,5đ)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "2 NB (C1, C3) + 2 TH (C2, C4) — 4 câu trắc nghiệm × 0,25đ.",
        specNB: "Nhận biết cách phát âm nguyên âm/phụ âm cơ bản (C1) và quy tắc trọng âm từ 2 âm tiết thông dụng (C3).",
        specTH: "Phân biệt phát âm đuôi/nguyên âm dễ nhầm (C2) và trọng âm từ 3 âm tiết trở lên / có hậu tố (C4).",
      },
      {
        id: "hcm_ts10_2027_anh_p2",
        chapterOrder: 2,
        chapterTitle: "Phần 2 – Từ vựng, ngữ pháp, giao tiếp (3,0 điểm – 12 câu: C5–C16)",
        unitTitle: "Ngữ pháp, từ vựng, giới từ, biển báo/tình huống giao tiếp (C5–C16)",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: { nb: "C6, C7 (0,5đ)", th: "C5, C8–C12 (1,5đ)", vd: "C13–C16 (1,0đ)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "2 NB (C6, C7) + 6 TH (C5, C8, C9, C10, C11, C12) + 4 VD (C13–C16).",
        specNB: "Nhận biết cấu trúc ngữ pháp cơ bản, thì động từ, giới từ quen thuộc (C6, C7).",
        specTH: "Hiểu nghĩa từ vựng theo ngữ cảnh, liên từ, đại từ quan hệ, câu điều kiện/bị động, giao tiếp cơ bản (C5, C8–C12).",
        specVD: "Vận dụng cụm động từ (phrasal verbs), collocations, thành ngữ giao tiếp và đọc hiểu biển báo thực tế (C13–C16).",
      },
      {
        id: "hcm_ts10_2027_anh_p3",
        chapterOrder: 3,
        chapterTitle: "Phần 3 – Viết (3,0 điểm – 12 câu: C29–C40)",
        unitTitle: "Word form (C29–C34), Viết cụm từ theo thông tin cho sẵn (C35–C36), Viết câu (C37–C40)",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "C35, C36 (0,5đ)",
          th: "C29, C33, C37, C39 (1,0đ)",
          vd: "C30, C31, C32, C34, C38, C40 (1,5đ)",
        },
        boldEssay: true,
        competencyNote: "2 NB (C35, C36) + 4 TH (C29, C33, C37, C39) + 6 VD (C30, C31, C32, C34, C38, C40).",
        specNB: "Trích xuất và điền đúng cụm từ từ khung thông tin/từ điển cho sẵn (C35, C36).",
        specTH: "Biến đổi từ loại (word form) quen thuộc (C29, C33) và viết lại câu với cấu trúc ngữ pháp cơ bản (C37, C39).",
        specVD: "Biến đổi từ loại nâng cao có tiền tố/hậu tố hoặc phủ định (C30, C31, C32, C34) và viết lại câu chuyển đổi tương đương phức tạp (C38, C40).",
      },
      {
        id: "hcm_ts10_2027_anh_p4",
        chapterOrder: 4,
        chapterTitle: "Phần 4 – Đọc hiểu (3,0 điểm – 12 câu: C17–C28)",
        unitTitle: "Đọc điền từ 80–100 chữ (C17–C22) & Đọc hiểu 180–200 chữ (C23–C28)",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: {
          nb: "C17, C22 (0,5đ)",
          th: "C23–C26 (1,0đ)",
          vd: "C18–C21, C27, C28 (1,5đ)",
        },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "2 NB (C17, C22) + 4 TH (C23–C26) + 6 VD (C18–C21, C27, C28).",
        specNB: "Nhận biết từ loại/giới từ/đại từ cơ bản trong đoạn văn đọc điền 80–100 chữ (C17, C22).",
        specTH: "Xác định thông tin đúng/sai, chi tiết tường minh, ý chính trong bài đọc hiểu 180–200 chữ (C23–C26).",
        specVD: "Chọn từ/cụm từ phù hợp ngữ cảnh logic trong bài đọc điền (C18–C21) và suy luận, từ đồng nghĩa/tham chiếu trong bài đọc hiểu (C27, C28).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết (NB)", detailText: "8 câu: C1, C3 (P1); C6, C7 (P2); C17, C22 (P4); C35, C36 (P3)", pointsText: "2,0đ", percentText: "20%" },
      { levelLabel: "Thông hiểu (TH)", detailText: "16 câu: C2, C4 (P1); C5, C8–C12 (P2); C23–C26 (P4); C29, C33, C37, C39 (P3)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Vận dụng (VD)", detailText: "16 câu: C13–C16 (P2); C18–C21, C27, C28 (P4); C30–C32, C34, C38, C40 (P3)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Tổng cộng", detailText: "40 câu (28 câu Trắc nghiệm + 12 câu Tự luận Viết)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Công văn số 14084/SGDĐT-QLCL ngày 28/12/2026 của Sở GD&ĐT TP. Hồ Chí Minh — Đề thi Tuyển sinh vào lớp 10 THPT năm học 2027–2028 môn Tiếng Anh (90 phút, 10,0 điểm, 40 câu × 0,25đ).",
      "Mảng tf và sa ĐỂ RỖNG []. Mảng mc gồm ĐÚNG 28 câu (tương ứng C1–C28, 0,25đ/câu = 7,0đ) và mảng essay gồm ĐÚNG 12 câu (tương ứng C29–C40, 0,25đ/câu = 3,0đ). Tổng cộng CHÍNH XÁC 40 câu = 10,0đ.",
      "PHẦN 1 – NGỮ ÂM (mc: C1–C4, 1,0đ): C1 (NB – pronunciation), C2 (TH – pronunciation), C3 (NB – word stress), C4 (TH – word stress).",
      "PHẦN 2 – TỪ VỰNG, NGỮ PHÁP, GIAO TIẾP (mc: C5–C16, 3,0đ): 2 NB (C6, C7), 6 TH (C5, C8, C9, C10, C11, C12), 4 VD (C13–C16, kèm câu biển báo/tình huống giao tiếp thực tế).",
      "PHẦN 4 – ĐỌC HIỂU (mc: C17–C28, 3,0đ): Đặt đoạn văn đọc điền 80–100 chữ ngay trong stem của C17 (6 câu C17–C22: 2 NB [C17, C22], 4 VD [C18–C21]); đặt bài đọc hiểu 180–200 chữ ngay trong stem của C23 (6 câu C23–C28: 4 TH [C23–C26], 2 VD [C27, C28]).",
      "PHẦN 3 – VIẾT (essay: C29–C40, 3,0đ, mỗi câu points = 0.25): C29–C34 Word form (C29, C33: TH; C30, C31, C32, C34: VD); C35–C36 Viết cụm từ theo thông tin từ điển/thông báo cho sẵn (NB); C37–C40 Viết lại câu (C37, C39: TH; C38, C40: VD).",
      "Tổng cấp độ toàn đề BẮT BUỘC đạt đúng: 8 NB (20%) – 16 TH (40%) – 16 VD (40%).",
    ],
    scoringSummaryNote:
      "40 câu × 0,25đ = 10,0đ (P1 Ngữ âm 1,0đ + P2 TV–NP–GT 3,0đ + P4 Đọc hiểu 3,0đ + P3 Viết 3,0đ) | 20% NB (8) – 40% TH (16) – 40% VD (16).",
  },
];
