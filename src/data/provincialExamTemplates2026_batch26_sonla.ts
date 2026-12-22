// ============================================================================
// ĐỢT 26: TRỌN BỘ 06 MẪU KIỂM TRA CUỐI HK1 NĂM HỌC 2026–2027 — SỞ GD&ĐT TỈNH SƠN LA
// Theo Thông báo số 169/TB-SGDĐT ngày 15/12/2026 (Phụ lục I – VI):
// - Tiểu học (Lớp 5): Toán 5 (Phụ lục I), Tiếng Việt 5 (Phụ lục II)
// - THCS (Lớp 9): Toán 9 (Phụ lục III — Đ/S tuyến tính 0,25đ/ý), Ngữ văn 9 (Phụ lục IV)
// - THPT (Lớp 12): Toán 12 (Phụ lục V — Đ/S lũy tiến 0,1–0,25–0,5–1,0đ), Ngữ văn 12 (Phụ lục VI)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH26_SONLA: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT TỈNH SƠN LA — TOÁN LỚP 5 — CUỐI HK1 (PHỤ LỤC I - TB 169)
  // =========================================================================
  {
    id: "prov_sl_2026_toan5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD Sơn La 2026-2027] Cuối HK1 - Toán 5 (TB 169 PL I • 6 TN 6đ + 4 TL 4đ: 40 phút)",
    provinceShort: "Tỉnh Sơn La",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH SƠN LA",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 5 (PHỤ LỤC I)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Toán",
    durationMinutes: 40,
    totalPoints: 10,
    legalBasis:
      "Phụ lục I – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La (10 câu • 40 phút • Chuẩn Thông tư 27/2020)",
    totalQuestionsText:
      "10 câu chính / 10,0 điểm (06 câu TNKQ = 6,0đ [60%] + 04 câu Tự luận = 4,0đ [40%]; mỗi câu 1,0đ)",
    levelRatioText:
      "Mức 1: 40% (4,0đ: 3 TN + 1 TL) – Mức 2: 40% (4,0đ: 3 TN + 1 TL) – Mức 3: 20% (2,0đ: 2 TL)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học Sơn La (TB 169 PL I – TT 27/2020): 10 câu × 1,0đ = 10,0đ (06 câu TNKQ = 6,0đ [3 M1, 3 M2]; 04 câu Tự luận = 4,0đ [1 M1, 1 M2, 2 M3]). Số và phép tính: 70% (7,0đ); Hình học và Đo lường: 30% (3,0đ).",
    defaultExamCodes: ["501", "502", "503", "504"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ (6 câu: C1–C6)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (06 câu C1–C6 × 1,0đ = 6,0 điểm – 60%)",
        questionCount: 6,
        itemCount: 6,
        points: 6.0,
        pointPerItemText: "1,0 điểm / câu",
        breakdownText: "Mức 1: 3 câu (C1, C2, C3 = 3,0đ) + Mức 2: 3 câu (C4, C5, C6 = 3,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (4 câu: C7–C10)",
        fullLabel: "PHẦN II. TỰ LUẬN (04 câu C7–C10 × 1,0đ = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 4,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu",
        breakdownText: "Mức 1: C7 (1,0đ) + Mức 2: C8 (1,0đ) + Mức 3: C9, C10 (2,0đ)",
      },
    ],
    units: [
      {
        id: "sl5_1",
        chapterOrder: 1,
        chapterTitle: "Chủ đề 1. Số và phép tính (70% – 7,0 điểm)",
        unitTitle:
          "1.1 Số thập phân, phân số, hỗn số; Đặt tính rồi tính (4 phép tính); Giải toán lời văn 2 bước; Tính thuận tiện/thực tiễn",
        percentText: "70%",
        pointsText: "7,0đ",
        mc: { nb: "C1, C2 (2,0đ)", th: "C4, C5 (2,0đ)" },
        tf: {},
        sa: {},
        essay: { nb: "C7 (1,0đ)", th: "C8 (1,0đ)", vd: "C9 (1,0đ)" },
        boldEssay: true,
        competencyNote: "4 TN (C1, C2 M1; C4, C5 M2) + 3 TL (C7 M1; C8 M2; C9 M3) = 7,0đ",
        specNB:
          "Mức 1: Nhận biết cấu tạo, đọc viết, giá trị theo hàng, so sánh và làm tròn số thập phân, phân số thập phân (TN C1, C2 = 2,0đ); Đặt tính rồi tính đúng 4 ý phép tính cộng, trừ, nhân, chia số thập phân (TL C7 = 1,0đ).",
        specTH:
          "Mức 2: Thực hiện phép tính số thập phân, tính giá trị biểu thức, tìm thành phần chưa biết, tỉ số phần trăm cơ bản (TN C4, C5 = 2,0đ); Giải bài toán có lời văn 2 bước tính với số thập phân (TL C8 = 1,0đ).",
        specVD:
          "Mức 3: Tính bằng cách thuận tiện nhất hoặc vận dụng phép tính số thập phân giải quyết bài toán thực tiễn (TL C9 = 1,0đ).",
      },
      {
        id: "sl5_2",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Hình học và Đo lường (30% – 3,0 điểm)",
        unitTitle:
          "2.1 Đơn vị đo độ dài, khối lượng, diện tích; Chu vi, diện tích hình tam giác, hình thang, hình tròn",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: { nb: "C3 (1,0đ)", th: "C6 (1,0đ)" },
        tf: {},
        sa: {},
        essay: { vd: "C10 (1,0đ)" },
        boldEssay: true,
        competencyNote: "2 TN (C3 M1; C6 M2) + 1 TL (C10 M3) = 3,0đ",
        specNB:
          "Mức 1: Nhận biết đặc điểm hình tam giác, hình thang, hình tròn và chuyển đổi đơn vị đo đại lượng cơ bản (TN C3 = 1,0đ).",
        specTH:
          "Mức 2: Đổi đơn vị đo diện tích ($\\text{km}^2, \\text{ha}, \\text{m}^2$) hoặc tính trực tiếp chu vi, diện tích tam giác/hình thang/hình tròn (TN C6 = 1,0đ).",
        specVD:
          "Mức 3: Vận dụng công thức tính chu vi, diện tích hình tam giác, hình thang, hình tròn giải bài toán gắn thực tiễn (TL C10 = 1,0đ).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Phụ lục I Thông báo 169/TB-SGDĐT Tỉnh Sơn La (TT 27/2020 • 6 TN = 6,0đ | 4 TL = 4,0đ)",
      mainTable: {
        title:
          "MA TRẬN ĐỀ KIỂM TRA CUỐI HK1 — TOÁN LỚP 5 (SỞ GD&ĐT SƠN LA — 40 PHÚT • 10,0 ĐIỂM)",
        subtitle:
          "10 câu × 1,0đ = 10,0đ • Thông tư 27/2020: Mức 1 (40%) – Mức 2 (40%) – Mức 3 (20%)",
        rows: [
          {
            unitTitle: "1. Số và phép tính (70% – 7,0đ)",
            countM1: { tn: "2 (C1,C2)", tl: "1 (C7)" },
            countM2: { tn: "2 (C4,C5)", tl: "1 (C8)" },
            countM3: { tn: "0", tl: "1 (C9)" },
            countTotal: { tn: "4", tl: "3" },
            pointsM1: { tn: "2,0", tl: "1,0" },
            pointsM2: { tn: "2,0", tl: "1,0" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "4,0", tl: "3,0" },
            rowTotalPointsText: "7,0đ",
            rowTotalPercentText: "70%",
          },
          {
            unitTitle: "2. Hình học và Đo lường (30% – 3,0đ)",
            countM1: { tn: "1 (C3)", tl: "0" },
            countM2: { tn: "1 (C6)", tl: "0" },
            countM3: { tn: "0", tl: "1 (C10)" },
            countTotal: { tn: "2", tl: "1" },
            pointsM1: { tn: "1,0", tl: "0" },
            pointsM2: { tn: "1,0", tl: "0" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "2,0", tl: "1,0" },
            rowTotalPointsText: "3,0đ",
            rowTotalPercentText: "30%",
          },
        ],
        footerCounts: {
          m1: { tn: "3", tl: "1" },
          m2: { tn: "3", tl: "1" },
          m3: { tn: "0", tl: "2" },
          total: { tn: "6", tl: "4" },
          totalQuestionsText: "10 câu",
        },
        footerPoints: {
          m1: { tn: "3,0", tl: "1,0" },
          m2: { tn: "3,0", tl: "1,0" },
          m3: { tn: "0", tl: "2,0" },
          total: { tn: "6,0", tl: "4,0" },
          totalPointsText: "10,0đ",
        },
        footerPercents: {
          m1Text: "4,0đ (40%)",
          m2Text: "4,0đ (40%)",
          m3Text: "2,0đ (20%)",
          totalText: "10,0đ (100%)",
        },
      },
      questionSpecs: [
        {
          questionNo: "Câu 1",
          format: "TN",
          level: "Mức 1",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "Nhận biết đọc/viết, cấu tạo, giá trị chữ số trong số thập phân.",
        },
        {
          questionNo: "Câu 2",
          format: "TN",
          level: "Mức 1",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "So sánh, làm tròn số thập phân hoặc đổi phân số thập phân sang số thập phân.",
        },
        {
          questionNo: "Câu 3",
          format: "TN",
          level: "Mức 1",
          pointsText: "1,0đ",
          topic: "Hình học và Đo lường",
          requirement: "Nhận biết đơn vị đo đại lượng hoặc đặc điểm hình tam giác, hình thang, hình tròn.",
        },
        {
          questionNo: "Câu 4",
          format: "TN",
          level: "Mức 2",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "Thực hiện phép tính số thập phân hoặc tìm thành phần chưa biết.",
        },
        {
          questionNo: "Câu 5",
          format: "TN",
          level: "Mức 2",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "Tính giá trị biểu thức số thập phân hoặc giải bài toán đơn giản về số thập phân.",
        },
        {
          questionNo: "Câu 6",
          format: "TN",
          level: "Mức 2",
          pointsText: "1,0đ",
          topic: "Hình học và Đo lường",
          requirement: "Chuyển đổi đơn vị đo diện tích hoặc tính diện tích/chu vi tam giác, hình thang, hình tròn.",
        },
        {
          questionNo: "Câu 7",
          format: "TL",
          level: "Mức 1",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "Đặt tính rồi tính gồm 4 ý (cộng, trừ, nhân, chia số thập phân; mỗi ý 0,25đ).",
        },
        {
          questionNo: "Câu 8",
          format: "TL",
          level: "Mức 2",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "Giải bài toán có lời văn 2 bước tính liên quan đến số thập phân.",
        },
        {
          questionNo: "Câu 9",
          format: "TL",
          level: "Mức 3",
          pointsText: "1,0đ",
          topic: "Số và phép tính",
          requirement: "Tính bằng cách thuận tiện hoặc giải bài toán thực tiễn nâng cao về số thập phân.",
        },
        {
          questionNo: "Câu 10",
          format: "TL",
          level: "Mức 3",
          pointsText: "1,0đ",
          topic: "Hình học và Đo lường",
          requirement: "Vận dụng tính chu vi, diện tích hình tam giác, hình thang hoặc hình tròn trong bối cảnh thực tiễn.",
        },
      ],
    },
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục I – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La — Toán Lớp 5 Cuối HK1 (40 phút, 10 câu × 1,0đ = 10,0đ, chuẩn TT 27/2020: Mức 1: 40%, Mức 2: 40%, Mức 3: 20%).",
      "Mảng tf và sa ĐỂ RỖNG []. Mảng mc gồm ĐÚNG 6 câu (C1–C6, mỗi câu 1,0đ: C1, C2 Số & phép tính M1; C3 Hình học & Đo lường M1; C4, C5 Số & phép tính M2; C6 Hình học & Đo lường M2).",
      "Mảng essay gồm ĐÚNG 4 câu (mỗi câu points = 1.0, tổng 4.0đ): Câu 7 (Mức 1 – Đặt tính rồi tính gồm 4 ý a, b, c, d), Câu 8 (Mức 2 – Giải toán lời văn 2 bước), Câu 9 (Mức 3 – Tính thuận tiện hoặc toán thực tiễn số thập phân), Câu 10 (Mức 3 – Chu vi, diện tích tam giác / hình thang / hình tròn).",
    ],
    scoringSummaryNote:
      "TNKQ (6 câu C1–C6 × 1,0đ = 6,0đ) + Tự luận (4 câu C7–C10 × 1,0đ = 4,0đ) = 10,0đ | Số & phép tính 70% – Hình học & Đo lường 30% | M1 40% – M2 40% – M3 20%.",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT TỈNH SƠN LA — TIẾNG VIỆT LỚP 5 — CUỐI HK1 (PHỤ LỤC II - TB 169)
  // =========================================================================
  {
    id: "prov_sl_2026_tv5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD Sơn La 2026-2027] Cuối HK1 - Tiếng Việt 5 (TB 169 PL II • Đọc TT 2đ + ĐH & KTTV 8đ + Viết 10đ: 60 phút)",
    provinceShort: "Tỉnh Sơn La",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH SƠN LA",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TIẾNG VIỆT LỚP 5 (PHỤ LỤC II)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Tiếng Việt",
    durationMinutes: 60,
    totalPoints: 10,
    legalBasis:
      "Phụ lục II – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La (60 phút Đọc hiểu & Viết • Chuẩn Thông tư 27/2020)",
    totalQuestionsText:
      "Đọc thành tiếng (2,0đ) + Đọc hiểu & Kiến thức Tiếng Việt (8,0đ: 6 TN + 5 TL) + Viết (10,0đ: Kể chuyện sáng tạo hoặc Tả phong cảnh)",
    levelRatioText:
      "TT 27/2020: Mức 1 (40%) – Mức 2 (40%) – Mức 3 (20%) • Điểm định kì = (Điểm Đọc 10đ + Điểm Viết 10đ) / 2",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học Sơn La (TB 169 PL II): Phần Đọc (10,0đ = Đọc thành tiếng 2,0đ + Đọc hiểu & Kiến thức Tiếng Việt 8,0đ gồm 6 TN + 5 TL) + Phần Viết (10,0đ: Kể chuyện sáng tạo hoặc Tả phong cảnh). Điểm bài kiểm tra = (Điểm Đọc + Điểm Viết) / 2.",
    defaultExamCodes: ["505", "506", "507", "508"],
    parts: [
      {
        key: "mc",
        shortLabel: "ĐH & KTTV – TN (6 câu)",
        fullLabel: "PHẦN I. ĐỌC HIỂU & KIẾN THỨC TIẾNG VIỆT — TRẮC NGHIỆM (06 câu • 3,5 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.5,
        pointPerItemText: "0,5đ – 1,0đ / câu (Tổng 6 TN = 3,5đ)",
        breakdownText: "Mức 1: 4 câu (2,0đ) + Mức 2: 2 câu (1,5đ)",
      },
      {
        key: "essay",
        shortLabel: "ĐH & KTTV TL (5 câu) + Viết (1 bài)",
        fullLabel:
          "ĐỌC HIỂU & KTTV TỰ LUẬN (05 câu • 4,5đ) & PHẦN II. KIỂM TRA VIẾT (01 bài • 10,0đ)",
        questionCount: 6,
        itemCount: 6,
        points: 14.5,
        pointPerItemText: "5 câu TL Đọc hiểu & KTTV (4,5đ) + 1 bài Viết (10,0đ)",
        breakdownText: "Đọc hiểu & KTTV TL: 5 câu (4,5đ) | Viết: Kể chuyện sáng tạo hoặc Tả phong cảnh (10,0đ)",
      },
    ],
    units: [
      {
        id: "sl_tv5_1",
        chapterOrder: 1,
        chapterTitle:
          "Phần I. Kiểm tra Đọc (10,0đ = Đọc thành tiếng 2,0đ + Đọc hiểu & Kiến thức Tiếng Việt 8,0đ: 6 TN + 5 TL)",
        unitTitle: "1.1 Đọc hiểu văn bản ngoài SGK (4,5 điểm – 4 TN + 3 TL)",
        percentText: "56,3%",
        pointsText: "4,5đ",
        mc: { nb: "3 TN (1,5đ)", th: "1 TN (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "2 TL (1,5đ)", vd: "1 TL (1,0đ)" },
        boldEssay: true,
        competencyNote: "4 TN + 3 TL = 4,5đ (kết hợp Đọc thành tiếng tại lớp 2,0đ)",
        specNB:
          "Mức 1: Nhận biết nhân vật, sự việc, chi tiết nổi bật và thông tin trực tiếp trong văn bản đọc hiểu ngoài SGK (3 TN = 1,5đ).",
        specTH:
          "Mức 2: Hiểu nội dung chính, ý nghĩa chi tiết, hành động/tâm trạng nhân vật trong bài đọc (1 TN = 0,5đ; 2 TL = 1,5đ).",
        specVD:
          "Mức 3: Rút ra bài học, thông điệp và bày tỏ cảm nghĩ, liên hệ thực tế bản thân từ văn bản (1 TL = 1,0đ).",
      },
      {
        id: "sl_tv5_2",
        chapterOrder: 1,
        chapterTitle:
          "Phần I. Kiểm tra Đọc (10,0đ = Đọc thành tiếng 2,0đ + Đọc hiểu & Kiến thức Tiếng Việt 8,0đ: 6 TN + 5 TL)",
        unitTitle: "1.2 Kiến thức Tiếng Việt (3,5 điểm – 2 TN + 2 TL)",
        percentText: "43,7%",
        pointsText: "3,5đ",
        mc: { nb: "1 TN (0,5đ)", th: "1 TN (1,0đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 TL (1,0đ)", vd: "1 TL (1,0đ)" },
        boldEssay: true,
        competencyNote: "2 TN + 2 TL = 3,5đ (Từ đồng nghĩa, từ đa nghĩa, đại từ, kết từ, điệp từ/điệp ngữ)",
        specNB:
          "Mức 1: Nhận biết từ đồng nghĩa, từ đa nghĩa, đại từ, kết từ, điệp từ/điệp ngữ đã học trong HK1 lớp 5 (1 TN = 0,5đ; 1 TL = 1,0đ).",
        specTH:
          "Mức 2: Phân biệt nghĩa gốc – nghĩa chuyển, xác định đúng chức năng đại từ/kết từ trong ngữ cảnh (1 TN = 1,0đ).",
        specVD:
          "Mức 3: Đặt câu hoặc viết đoạn văn ngắn vận dụng kiến thức Tiếng Việt đã học đúng ngữ pháp, sinh động (1 TL = 1,0đ).",
      },
      {
        id: "sl_tv5_3",
        chapterOrder: 2,
        chapterTitle: "Phần II. Kiểm tra Viết (10,0 điểm – Kể chuyện sáng tạo hoặc Tả phong cảnh)",
        unitTitle: "2.1 Viết bài văn Kể chuyện sáng tạo hoặc Tả phong cảnh (10,0 điểm)",
        percentText: "100%",
        pointsText: "10,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "M1 (4,0đ)", th: "M2 (4,0đ)", vd: "M3 (2,0đ)" },
        boldEssay: true,
        competencyNote: "1 bài Viết hoàn chỉnh (10,0đ) — Học sinh viết Kể chuyện sáng tạo hoặc Tả phong cảnh",
        specNB:
          "Mức 1: Viết đúng thể loại (kể chuyện sáng tạo hoặc tả phong cảnh), đủ bố cục 3 phần, chữ viết rõ ràng, đúng chính tả (4,0đ).",
        specTH:
          "Mức 2: Triển khai cốt truyện sáng tạo hợp lí hoặc miêu tả cảnh vật sinh động theo trình tự rõ ràng, dùng từ chính xác (4,0đ).",
        specVD:
          "Mức 3: Sử dụng giàu hình ảnh biện pháp so sánh/nhân hóa, chi tiết sáng tạo giàu cảm xúc chân thực (2,0đ).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Phụ lục II Thông báo 169/TB-SGDĐT Tỉnh Sơn La (Đọc TT 2đ + ĐH & KTTV 8đ + Viết 10đ)",
      mainTable: {
        title:
          "BẢNG 1. MA TRẬN ĐỌC HIỂU & KIẾN THỨC TIẾNG VIỆT LỚP 5 — SỞ GD&ĐT SƠN LA (8,0 ĐIỂM)",
        subtitle:
          "Kết hợp Đọc thành tiếng tại lớp (2,0đ) = 10,0đ Phần Đọc • Gồm 06 câu TN + 05 câu TL (11 câu)",
        rows: [
          {
            unitTitle: "1. Đọc hiểu văn bản ngoài SGK (4,5đ)",
            countM1: { tn: "3", tl: "0" },
            countM2: { tn: "1", tl: "2" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "4", tl: "3" },
            pointsM1: { tn: "1,5", tl: "0" },
            pointsM2: { tn: "0,5", tl: "1,5" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "2,0", tl: "2,5" },
            rowTotalPointsText: "4,5đ",
            rowTotalPercentText: "7 câu",
          },
          {
            unitTitle: "2. Kiến thức Tiếng Việt (3,5đ)",
            countM1: { tn: "1", tl: "1" },
            countM2: { tn: "1", tl: "0" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "2", tl: "2" },
            pointsM1: { tn: "0,5", tl: "1,0" },
            pointsM2: { tn: "1,0", tl: "0" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "1,5", tl: "2,0" },
            rowTotalPointsText: "3,5đ",
            rowTotalPercentText: "4 câu",
          },
        ],
        footerCounts: {
          m1: { tn: "4", tl: "1" },
          m2: { tn: "2", tl: "2" },
          m3: { tn: "0", tl: "2" },
          total: { tn: "6", tl: "5" },
          totalQuestionsText: "11 câu (6 TN + 5 TL)",
        },
        footerPoints: {
          m1: { tn: "2,0", tl: "1,0" },
          m2: { tn: "1,5", tl: "1,5" },
          m3: { tn: "0", tl: "2,0" },
          total: { tn: "3,5", tl: "4,5" },
          totalPointsText: "8,0đ (+2,0đ Đọc TT)",
        },
        footerPercents: {
          m1Text: "3,0đ (+2,0đ ĐTT)",
          m2Text: "3,0đ",
          m3Text: "2,0đ",
          totalText: "10,0đ Phần Đọc",
        },
      },
      writingTable: {
        title: "BẢNG 2. MA TRẬN KIỂM TRA VIẾT — TIẾNG VIỆT LỚP 5 (SỞ GD&ĐT SƠN LA — 10,0 ĐIỂM)",
        subtitle: "Tổng thời gian Đọc hiểu & Viết: 60 phút • Điểm định kì = (Điểm Đọc + Điểm Viết) / 2",
        taskTitle: "Viết bài văn: Kể chuyện sáng tạo hoặc Tả phong cảnh",
        questionCountText: "01 bài viết",
        pointsText: "10,0 điểm",
        scopeNote:
          "Chương trình Tiếng Việt lớp 5 Học kì I: Kể chuyện sáng tạo (đóng vai nhân vật / thay đổi kết thúc / thêm chi tiết sáng tạo) hoặc Tả một phong cảnh đẹp em yêu thích.",
        readingAloudNote:
          "Đọc thành tiếng (2,0 điểm): Giáo viên tổ chức kiểm tra cá nhân tại lớp (đọc trôi chảy đoạn văn/bài thơ ~90–100 tiếng/phút và trả lời 1 câu hỏi ngắn về nội dung).",
      },
    },
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục II – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La — Tiếng Việt Lớp 5 Cuối HK1 (60 phút Đọc hiểu & Viết): Đọc thành tiếng (2,0đ tại lớp) + Đọc hiểu & Kiến thức Tiếng Việt (8,0đ gồm ĐÚNG 6 câu TN + 5 câu TL) + Viết (10,0đ: kể chuyện sáng tạo hoặc tả phong cảnh).",
      "Mảng tf và sa ĐỂ RỖNG []. Đặt ngữ liệu đọc hiểu ngoài SGK ngay đầu Câu 1 của mảng mc. Mảng mc gồm ĐÚNG 6 câu (4 câu Đọc hiểu + 2 câu Kiến thức Tiếng Việt = 3,5đ). Mảng essay gồm ĐÚNG 6 phần tử: 5 câu TL Đọc hiểu & Kiến thức Tiếng Việt (tổng 4,5đ: 3 câu ĐH + 2 câu KTTV) và Câu 6 – Phần Viết (10,0đ: cho học sinh chọn 1 trong 2 đề: Kể chuyện sáng tạo hoặc Tả phong cảnh).",
    ],
    scoringSummaryNote:
      "Đọc thành tiếng (2,0đ) + Đọc hiểu & KTTV (8,0đ: 6 TN + 5 TL) = 10,0đ Phần Đọc | Phần Viết (10,0đ: Kể chuyện sáng tạo / Tả phong cảnh). Điểm tổng = (Đọc + Viết)/2.",
  },

  // =========================================================================
  // 3. SỞ GD&ĐT TỈNH SƠN LA — TOÁN LỚP 9 — CUỐI HK1 (PHỤ LỤC III - TB 169)
  // QUY TẮC ĐÚNG–SAI TUYẾN TÍNH ĐỘC LẬP: MỖI Ý ĐÚNG = 0,25đ
  // =========================================================================
  {
    id: "prov_sl_2026_toan9_ck1",
    optionLabel:
      "[THCS • Sở GD Sơn La 2026-2027] Cuối HK1 - Toán 9 (TB 169 PL III • Đ/S tuyến tính 0,25đ/ý • 21 câu / 29 ý)",
    provinceShort: "Tỉnh Sơn La",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH SƠN LA",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9 (PHỤ LỤC III)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "Tuyến tính độc lập 0,25đ/ý (1 ý: 0,25đ; 2 ý: 0,5đ; 3 ý: 0,75đ; 4 ý: 1,0đ)",
    legalBasis:
      "Phụ lục III – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La (Toán 9 Cuối HK1 • 21 câu chính / 29 đơn vị câu/ý • Đ/S tuyến tính 0,25đ/ý)",
    totalQuestionsText:
      "21 câu chính (29 đơn vị câu/ý) / 10,0 điểm: TNKQ 7,0đ (12 NLC + 2 Đ/S [8 ý × 0,25đ tuyến tính] + 4 TLN) + Tự luận 3,0đ (3 câu C19–C21 / 5 ý)",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 6,
    tfScoringRule:
      "Cách tính điểm Đúng – Sai ĐỘC LẬP TUYẾN TÍNH (Sở GD&ĐT Sơn La – TB 169 Phụ lục III Toán 9): mỗi ý đúng được ĐÚNG 0,25 điểm (1 ý đúng: 0,25đ; 2 ý đúng: 0,5đ; 3 ý đúng: 0,75đ; 4 ý đúng: 1,0đ). Không áp dụng thang lũy tiến.",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC (C1–C12)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu C1–C12 × 0,25đ = 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (C1–C12 = 3,0đ)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 2 Đ/S (0,25đ/ý)",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (02 câu C13–C14 / 8 ý × 0,25đ/ý tuyến tính = 2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "Độc lập tuyến tính 0,25đ/ý (1: 0,25đ • 2: 0,5đ • 3: 0,75đ • 4: 1,0đ)",
        breakdownText: "4 ý Biết (C13a,b,c,d = 1,0đ) + 4 ý Hiểu (C14a,b,c,d = 1,0đ)",
        scoringRule: "Độc lập tuyến tính: mỗi ý đúng = 0,25đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 4 TLN (C15–C18)",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (04 câu C15–C18 × 0,5đ = 2,0 điểm – 20%)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "3 Hiểu (C16, C17, C18 = 1,5đ) + 1 VD (C15 = 0,5đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 3 Tự luận (C19–C21)",
        fullLabel: "PHẦN IV. TỰ LUẬN (03 câu chính C19–C21 / 5 đơn vị = 3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 5,
        points: 3.0,
        pointPerItemText: "1 ý Hiểu (0,5đ) + 1 câu & 3 ý VD (2,5đ) = 3,0đ",
        breakdownText: "Hiểu: C20 ý 1 (0,5đ) | VD: C19 (1,0đ), C20 ý 2 (0,5đ), C21 ý 1 (0,5đ), C21 ý 2 (0,5đ)",
      },
    ],
    units: [
      {
        id: "sl9_c1",
        chapterOrder: 1,
        chapterTitle: "Chủ đề 1. Phương trình và hệ hai phương trình bậc nhất hai ẩn (15% – 1,50đ)",
        unitTitle: "1.1 Khái niệm phương trình, hệ phương trình bậc nhất hai ẩn & Giải bài toán bằng cách lập hệ PT",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { nb: "C1, C2 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { vd: "C19 (1,0đ)" },
        boldEssay: true,
        competencyNote: "3 lệnh • 1,50đ (TN Biết C1–2 + Tự luận VD C19 lập hệ PT)",
        specNB:
          "Nhận biết phương trình bậc nhất hai ẩn, nghiệm của phương trình và nghiệm của hệ hai phương trình bậc nhất hai ẩn (C1, C2).",
        specVD:
          "Giải bài toán thực tiễn bằng cách lập hệ hai phương trình bậc nhất hai ẩn (Tự luận C19 – 1,0đ).",
      },
      {
        id: "sl9_c2",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Phương trình và bất phương trình bậc nhất một ẩn (10% – 1,00đ)",
        unitTitle: "2.1 Phương trình quy về bậc nhất một ẩn; Bất đẳng thức & Bất phương trình bậc nhất một ẩn",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { nb: "C3, C4 (0,5đ)" },
        tf: {},
        sa: { vd: "C15 (0,5đ)" },
        essay: {},
        competencyNote: "3 lệnh • 1,00đ (TN Biết C3–4 + TLN VD C15)",
        specNB:
          "Nhận biết phương trình tích, phương trình chứa ẩn ở mẫu quy về bậc nhất, bất đẳng thức và bất phương trình bậc nhất một ẩn (C3, C4).",
        specVD:
          "Vận dụng giải phương trình quy về bậc nhất hoặc bất phương trình bậc nhất một ẩn vào bài toán tìm giá trị tham số/thực tiễn (TLN C15 – 0,5đ).",
      },
      {
        id: "sl9_c3",
        chapterOrder: 3,
        chapterTitle: "Chủ đề 3. Căn bậc hai và căn bậc ba (35% – 3,50đ)",
        unitTitle: "3.1 Căn bậc hai, căn bậc ba; Phép biến đổi đơn giản và rút gọn biểu thức chứa căn",
        percentText: "35,0%",
        pointsText: "3,50đ",
        mc: { nb: "C5–C8 (1,0đ)" },
        tf: { nb: "C13a,b (0,5đ)", th: "C14a,b (0,5đ)" },
        sa: { th: "C16 (0,5đ)" },
        essay: { th: "C20a (0,5đ)", vd: "C20b (0,5đ)" },
        boldEssay: true,
        competencyNote: "11 đơn vị • 3,50đ (Đ/S tuyến tính 0,25đ/ý: C13a,b Biết & C14a,b Hiểu)",
        specNB:
          "Nhận biết căn bậc hai số học, điều kiện xác định của căn thức bậc hai, căn bậc ba và tính chất cơ bản (C5–C8; Đ/S C13a,b).",
        specTH:
          "Thực hiện phép tính, biến đổi đơn giản, trục căn thức và rút gọn biểu thức chứa căn bậc hai (Đ/S C14a,b; TLN C16 – 0,5đ; TL C20 ý 1 – 0,5đ).",
        specVD:
          "Vận dụng rút gọn biểu thức chứa căn giải quyết câu hỏi tìm giá trị nguyên, so sánh hoặc tìm GTLN/GTNN (TL C20 ý 2 – 0,5đ).",
      },
      {
        id: "sl9_c4",
        chapterOrder: 4,
        chapterTitle: "Chủ đề 4. Hệ thức lượng trong tam giác vuông (5% – 0,50đ)",
        unitTitle: "4.1 Tỉ số lượng giác của góc nhọn và hệ thức giữa cạnh với góc trong tam giác vuông",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C9, C10 (0,5đ)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "2 lệnh • 0,50đ (TN Biết C9–10)",
        specNB:
          "Nhận biết định nghĩa tỉ số lượng giác $\\sin, \\cos, \\tan, \\cot$ của góc nhọn và hệ thức cơ bản giữa cạnh và góc trong tam giác vuông (C9, C10).",
      },
      {
        id: "sl9_c5",
        chapterOrder: 5,
        chapterTitle: "Chủ đề 5. Đường tròn (35% – 3,50đ)",
        unitTitle: "5.1 Đường tròn, dây cung, góc ở tâm, tiếp tuyến, độ dài cung tròn, diện tích hình quạt & hình vành khuyên",
        percentText: "35,0%",
        pointsText: "3,50đ",
        mc: { nb: "C11, C12 (0,5đ)" },
        tf: { nb: "C13c,d (0,5đ)", th: "C14c,d (0,5đ)" },
        sa: { th: "C17, C18 (1,0đ)" },
        essay: { vd: "C21 ý 1 (0,5đ), C21 ý 2 (0,5đ)" },
        boldEssay: true,
        competencyNote: "10 đơn vị • 3,50đ (Đ/S tuyến tính 0,25đ/ý: C13c,d Biết & C14c,d Hiểu; TL C21: cung tròn, quạt, vành khuyên)",
        specNB:
          "Nhận biết tính đối xứng của đường tròn, vị trí tương đối của đường thẳng và đường tròn, góc ở tâm, cung tròn (C11, C12; Đ/S C13c,d).",
        specTH:
          "Tính số đo góc, độ dài dây/tiếp tuyến, độ dài cung tròn và diện tích hình quạt tròn ở mức thông hiểu (Đ/S C14c,d; TLN C17, C18 – 1,0đ).",
        specVD:
          "Vận dụng tính chất đường tròn, tiếp tuyến, công thức độ dài cung tròn, diện tích hình quạt tròn và hình vành khuyên giải bài toán hình học tổng hợp/thực tiễn (TL C21 ý 1 – 0,5đ; C21 ý 2 – 0,5đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 NLC (C1–C12 = 3,0đ) + 4 ý Đ/S tuyến tính (C13a,b,c,d × 0,25đ = 1,0đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "4 ý Đ/S tuyến tính (C14a,b,c,d × 0,25đ = 1,0đ) + 3 TLN (C16–C18 = 1,5đ) + 1 ý TL (C20a = 0,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "1 TLN (C15 = 0,5đ) + 1 câu & 3 ý TL (C19 1,0đ + C20b 0,5đ + C21.1 0,5đ + C21.2 0,5đ = 2,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "21 câu chính / 29 đơn vị câu/ý (TNKQ 7,0đ + Tự luận 3,0đ)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục III – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La — Toán Lớp 9 Cuối HK1 (90 phút, 10,0 điểm, 21 câu chính / 29 đơn vị câu/ý: 40% Biết – 30% Hiểu – 30% VD).",
      "QUY TẮC CHẤM ĐÚNG – SAI ĐỘC LẬP TUYẾN TÍNH BẮT BUỘC CHO TOÁN 9 SƠN LA: Mỗi ý đúng được ĐÚNG 0,25 điểm (1 ý: 0,25đ; 2 ý: 0,5đ; 3 ý: 0,75đ; 4 ý: 1,0đ). TUYỆT ĐỐI KHÔNG dùng thang lũy tiến 0,1/0,25/0,5/1,0. Ghi rõ quy tắc tuyến tính 0,25đ/ý trong hướng dẫn chấm.",
      "Mảng mc gồm ĐÚNG 12 câu Biết (C1–C2 Hệ PT; C3–C4 PT & BPT bậc nhất 1 ẩn; C5–C8 Căn bậc hai & ba; C9–C10 Hệ thức lượng tam giác vuông; C11–C12 Đường tròn).",
      "Mảng tf gồm ĐÚNG 2 câu (C13 toàn bộ 4 ý mức Biết: a,b Căn bậc hai/ba và c,d Đường tròn; C14 toàn bộ 4 ý mức Hiểu: a,b Căn bậc hai/ba và c,d Đường tròn).",
      "Mảng sa gồm ĐÚNG 4 câu × 0,5đ: C15 (VD – PT & BPT bậc nhất 1 ẩn), C16 (Hiểu – Căn bậc hai/ba), C17 & C18 (Hiểu – Đường tròn).",
      "Mảng essay gồm ĐÚNG 5 đơn vị (tổng 3,0đ): codeLabel 'Câu 19' (VD, 1.0đ – Giải bài toán bằng cách lập hệ PT), 'Câu 20a' (Hiểu, 0.5đ – Rút gọn/tính giá trị biểu thức căn), 'Câu 20b' (VD, 0.5đ – Câu hỏi phụ biểu thức căn), 'Câu 21a' (VD, 0.5đ – Độ dài cung tròn / hình quạt / hình vành khuyên), 'Câu 21b' (VD, 0.5đ – Diện tích hình quạt tròn, hình vành khuyên hoặc chứng minh hình học liên quan).",
    ],
    scoringSummaryNote:
      "Thang 10,0 (40/30/30): NLC 12×0,25đ (3,0đ) | Đ/S 2 câu/8 ý TUYẾN TÍNH 0,25đ/ý (2,0đ) | TLN 4×0,5đ (2,0đ) | Tự luận C19–C21 [1 ý Hiểu 0,5đ + C19 1,0đ & 3 ý VD 1,5đ] (3,0đ).",
  },

  // =========================================================================
  // 4. SỞ GD&ĐT TỈNH SƠN LA — NGỮ VĂN LỚP 9 — CUỐI HK1 (PHỤ LỤC IV - TB 169)
  // =========================================================================
  {
    id: "prov_sl_2026_van9_ck1",
    optionLabel:
      "[THCS • Sở GD Sơn La 2026-2027] Cuối HK1 - Ngữ văn 9 (TB 169 PL IV • Tự luận 100% • 7 câu: ĐH 6đ + Viết 4đ)",
    provinceShort: "Tỉnh Sơn La",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH SƠN LA",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN NGỮ VĂN 9 (PHỤ LỤC IV)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Ngữ văn",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Phụ lục IV – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La (Ngữ văn 9 • 90 phút • Tự luận 100% • 07 câu)",
    totalQuestionsText:
      "07 câu Tự luận / 10,0 điểm: Phần I. Đọc hiểu (6,0đ – Câu 1 đến Câu 6) + Phần II. Viết (4,0đ – Câu 7)",
    levelRatioText: "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Tự luận 100% Ngữ văn 9 Sơn La (TB 169 PL IV): 07 câu — Phần I. Đọc hiểu 6,0đ (C1–C6: Truyện thơ Nôm hoặc Văn bản nghị luận văn học ngoài SGK) + Phần II. Viết 4,0đ (C7: Nghị luận vấn đề cần giải quyết hoặc Phân tích một tác phẩm truyện).",
    defaultExamCodes: ["905", "906", "907", "908"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 07 câu (C1–C7)",
        fullLabel: "PHẦN I. ĐỌC HIỂU (6,0đ – Câu 1–6) & PHẦN II. VIẾT (4,0đ – Câu 7)",
        questionCount: 7,
        itemCount: 7,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 6 câu (6,0đ) + Viết: 1 bài (4,0đ)",
        breakdownText: "Nhận biết: 40% (4,0đ) | Thông hiểu: 30% (3,0đ) | Vận dụng: 30% (3,0đ)",
      },
    ],
    units: [
      {
        id: "sl_van9_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (6,0 điểm – 60% • Ngữ liệu ngoài SGK)",
        unitTitle: "1.1 Đọc hiểu Truyện thơ Nôm hoặc Văn bản nghị luận văn học (Câu 1 – Câu 6)",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "C1, C2, C3 (3,0đ)", th: "C4, C5 (2,0đ)", vd: "C6 (1,0đ)" },
        boldEssay: true,
        competencyNote: "06 câu hỏi đọc hiểu (C1–C3 NB = 3,0đ; C4–C5 TH = 2,0đ; C6 VD = 1,0đ)",
        specNB:
          "Nhận biết thể loại (truyện thơ Nôm/nghị luận văn học), thể thơ, nhân vật, cốt truyện, luận điểm, lí lẽ, bằng chứng hoặc biện pháp tu từ trong văn bản ngoài SGK (Câu 1, 2, 3 = 3,0đ).",
        specTH:
          "Giải thích ý nghĩa chi tiết, hình ảnh, phân tích tác dụng biện pháp nghệ thuật hoặc mối quan hệ giữa luận điểm với lí lẽ, bằng chứng và thái độ tác giả (Câu 4, 5 = 2,0đ).",
        specVD:
          "Rút ra thông điệp, bài học nhận thức sâu sắc và liên hệ thực tế đời sống học sinh từ văn bản đọc hiểu (Câu 6 = 1,0đ).",
      },
      {
        id: "sl_van9_2",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (4,0 điểm – 40%)",
        unitTitle:
          "2.1 Câu 7: Viết bài văn Nghị luận về một vấn đề cần giải quyết hoặc Phân tích một tác phẩm truyện",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "1,0đ", th: "1,0đ", vd: "2,0đ" },
        boldEssay: true,
        competencyNote: "Câu 7 tích hợp 3 mức độ: NB 1,0đ – TH 1,0đ – VD 2,0đ = 4,0đ",
        specNB:
          "Xác định đúng yêu cầu kiểu bài (nghị luận vấn đề cần giải quyết hoặc phân tích tác phẩm truyện), đảm bảo bố cục 3 phần, chuẩn chính tả và ngữ pháp (1,0đ).",
        specTH:
          "Triển khai hệ thống luận điểm mạch lạc, phân tích rõ nội dung/nghệ thuật hoặc thực trạng/nguyên nhân với dẫn chứng xác đáng (1,0đ).",
        specVD:
          "Đề xuất giải pháp khả thi, phản biện sâu sắc hoặc đánh giá giá trị nhân văn/nghệ thuật sắc sảo, diễn đạt sáng tạo giàu cảm xúc (2,0đ).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết", detailText: "Đọc hiểu C1–C3 (3,0đ) + Viết C7 (1,0đ)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Thông hiểu", detailText: "Đọc hiểu C4–C5 (2,0đ) + Viết C7 (1,0đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng", detailText: "Đọc hiểu C6 (1,0đ) + Viết C7 (2,0đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Tổng cộng", detailText: "07 câu Tự luận: Đọc hiểu (6,0đ) + Viết (4,0đ)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục IV – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La — Ngữ văn 9 Cuối HK1 (90 phút, Tự luận 100%, 07 câu, 10,0 điểm: 40% NB – 30% TH – 30% VD).",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Mảng essay xuất ĐÚNG 7 phần tử: Câu 1–Câu 3 (NB, mỗi câu 1.0đ = 3.0đ; trích đầy đủ ngữ liệu Truyện thơ Nôm hoặc Văn bản nghị luận văn học ngoài SGK ngay đầu Câu 1), Câu 4–Câu 5 (TH, mỗi câu 1.0đ = 2.0đ), Câu 6 (VD, 1.0đ) và Câu 7 – Phần II. Viết (VD, 4.0đ – Viết bài văn nghị luận về một vấn đề cần giải quyết trong đời sống hoặc phân tích một tác phẩm truyện). Tổng = ĐÚNG 10.0 điểm.",
    ],
    scoringSummaryNote:
      "Tự luận 100% (07 câu): Phần I Đọc hiểu C1–C6 (6,0đ: 3 NB + 2 TH + 1 VD) + Phần II Viết C7 (4,0đ: NB 1,0đ + TH 1,0đ + VD 2,0đ) = 10,0đ.",
  },

  // =========================================================================
  // 5. SỞ GD&ĐT TỈNH SƠN LA — TOÁN LỚP 12 — CUỐI HK1 (PHỤ LỤC V - TB 169)
  // QUY TẮC ĐÚNG–SAI LŨY TIẾN: 1 ý = 0,1đ; 2 ý = 0,25đ; 3 ý = 0,5đ; 4 ý = 1,0đ
  // =========================================================================
  {
    id: "prov_sl_2026_toan12_ck1",
    optionLabel:
      "[THPT • Sở GD Sơn La 2026-2027] Cuối HK1 - Toán 12 (TB 169 PL V • Đ/S lũy tiến • 21 câu / 28 ý • 90 phút)",
    provinceShort: "Tỉnh Sơn La",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH SƠN LA",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12 (PHỤ LỤC V)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "Lũy tiến: 1 ý = 0,1đ; 2 ý = 0,25đ; 3 ý = 0,5đ; 4 ý = 1,0đ",
    legalBasis:
      "Phụ lục V – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La (Toán 12 Cuối HK1 • 21 câu chính / 28 đơn vị câu/ý • Đ/S lũy tiến)",
    totalQuestionsText:
      "21 câu chính (28 đơn vị câu/ý) / 10,0 điểm: TNKQ 7,0đ (12 NLC + 2 Đ/S [8 ý lũy tiến] + 4 TLN) + Tự luận 3,0đ (3 câu C19–C21 / 4 đơn vị)",
    levelRatioText: "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Thang điểm Đúng – Sai LŨY TIẾN chuẩn THPT (Sở GD&ĐT Sơn La – TB 169 Phụ lục V Toán 12): đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["121", "122", "123", "124"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC (C1–C12)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu C1–C12 × 0,25đ = 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (C1–C12 = 3,0đ)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 2 Đ/S (lũy tiến)",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (02 câu C13–C14 / 8 ý • Lũy tiến = 2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "Lũy tiến: 1 ý: 0,1đ • 2 ý: 0,25đ • 3 ý: 0,5đ • 4 ý: 1,0đ",
        breakdownText: "4 ý Biết (C13a,b; C14a,b) + 2 ý Hiểu (C13c; C14c) + 2 ý VD (C13d; C14d)",
        scoringRule: "Lũy tiến: 1 ý = 0,1đ; 2 ý = 0,25đ; 3 ý = 0,5đ; 4 ý = 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 4 TLN (C15–C18)",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (04 câu C15–C18 × 0,5đ = 2,0 điểm – 20%)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 Hiểu (C17, C18 = 1,0đ) + 2 VD (C15, C16 = 1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 3 Tự luận (C19–C21)",
        fullLabel: "PHẦN IV. TỰ LUẬN (03 câu chính C19–C21 / 4 đơn vị = 3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 4,
        points: 3.0,
        pointPerItemText: "C19 (1,0đ H) + C20 (1,0đ VD) + C21 [21a: 0,5đ H; 21b: 0,5đ VD]",
        breakdownText: "1 câu + 1 ý Hiểu = 1,5đ | 1 câu + 1 ý VD = 1,5đ",
      },
    ],
    units: [
      {
        id: "sl12_b1",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,50đ)",
        unitTitle: "Bài 1. Tính đơn điệu và cực trị của hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C1, C2, C3" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khoảng đồng biến, nghịch biến, điểm cực đại, điểm cực tiểu, giá trị cực đại, giá trị cực tiểu của hàm số qua bảng biến thiên hoặc đồ thị (C1, C2, C3).",
      },
      {
        id: "sl12_b2",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,50đ)",
        unitTitle: "Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C4, C5" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn hoặc khoảng từ đồ thị, bảng biến thiên hay hàm đơn giản (C4, C5).",
      },
      {
        id: "sl12_b3",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,50đ)",
        unitTitle: "Bài 3. Đường tiệm cận của đồ thị hàm số",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C6, C7" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết đường tiệm cận đứng, tiệm cận ngang và tiệm cận xiên của đồ thị hàm phân thức hữu tỉ (C6, C7).",
      },
      {
        id: "sl12_b4",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,50đ)",
        unitTitle: "Bài 4. Khảo sát sự biến thiên và vẽ đồ thị của hàm số",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "C8" },
        tf: { nb: "C13a,b", th: "C13c", vd: "C13d" },
        sa: {},
        essay: { th: "C19 (1,0đ)" },
        boldEssay: true,
        competencyNote: "TN Biết C8 + Đ/S C13 [a,b Biết; c Hiểu; d VD] + Tự luận C19 (Hiểu – 1,0đ)",
        specNB:
          "Nhận dạng đồ thị hàm bậc ba, hàm phân thức $\\frac{ax+b}{cx+d}$, $\\frac{ax^2+bx+c}{mx+n}$ và các yếu tố cơ bản từ đồ thị (C8; C13a,b).",
        specTH:
          "Khảo sát sự biến thiên và vẽ đồ thị hàm số cơ bản; xác định tính chất tiếp tuyến/tương giao mức thông hiểu (C13c; Tự luận C19 – 1,0đ).",
        specVD:
          "Vận dụng kiến thức khảo sát hàm số giải quyết mệnh đề phân loại về tham số, đồ thị hoặc diện tích/khoảng cách liên quan (C13d).",
      },
      {
        id: "sl12_b5",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,50đ)",
        unitTitle: "Bài 5. Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: {},
        tf: {},
        sa: { vd: "C15 (0,5đ)" },
        essay: { vd: "C20 (1,0đ)" },
        boldEssay: true,
        competencyNote: "TLN C15 (VD – 0,5đ) + Tự luận C20 (VD – 1,0đ)",
        specVD:
          "Thiết lập hàm số và vận dụng đạo hàm giải quyết bài toán tối ưu thực tiễn (kinh tế, vật lí, hình học, tốc độ biến thiên) (TLN C15 – 0,5đ; Tự luận C20 – 1,0đ).",
      },
      {
        id: "sl12_b6",
        chapterOrder: 2,
        chapterTitle: "Chương II. Vectơ và hệ trục tọa độ trong không gian (32,5% – 3,25đ)",
        unitTitle: "Bài 6. Vectơ trong không gian",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C9, C10" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khái niệm vectơ trong không gian, quy tắc ba điểm, quy tắc hình hộp, tổng hiệu và tích vô hướng cơ bản (C9, C10).",
      },
      {
        id: "sl12_b7",
        chapterOrder: 2,
        chapterTitle: "Chương II. Vectơ và hệ trục tọa độ trong không gian (32,5% – 3,25đ)",
        unitTitle: "Bài 7. Hệ trục tọa độ trong không gian $Oxyz$",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C11" },
        tf: {},
        sa: { vd: "C16 (0,5đ)" },
        essay: {},
        competencyNote: "TN Biết C11 + TLN C16 (VD – 0,5đ)",
        specNB:
          "Nhận biết tọa độ của điểm, tọa độ vectơ trong hệ trục tọa độ $Oxyz$ (C11).",
        specVD:
          "Vận dụng hệ trục tọa độ $Oxyz$ mô hình hóa vị trí, khoảng cách trong bài toán thực tiễn không gian (TLN C16 – 0,5đ).",
      },
      {
        id: "sl12_b8",
        chapterOrder: 2,
        chapterTitle: "Chương II. Vectơ và hệ trục tọa độ trong không gian (32,5% – 3,25đ)",
        unitTitle: "Bài 8. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "20,0%",
        pointsText: "2,00đ",
        mc: {},
        tf: { nb: "C14a,b", th: "C14c", vd: "C14d" },
        sa: {},
        essay: { th: "C21a (0,5đ)", vd: "C21b (0,5đ)" },
        boldEssay: true,
        competencyNote: "Đ/S C14 [a,b Biết; c Hiểu; d VD] + Tự luận C21 [21a Hiểu 0,5đ; 21b VD 0,5đ]",
        specNB:
          "Nhận biết biểu thức tọa độ tổng, hiệu, tích vectơ với một số, tọa độ trung điểm và trọng tâm tam giác (C14a,b).",
        specTH:
          "Tính độ dài vectơ, tích vô hướng, góc giữa hai vectơ, kiểm tra vuông góc/cùng phương (C14c; Tự luận C21a – 0,5đ).",
        specVD:
          "Vận dụng biểu thức tọa độ các phép toán vectơ giải bài toán hình học không gian/cực trị tọa độ hoặc mô hình thực tiễn (C14d; Tự luận C21b – 0,5đ).",
      },
      {
        id: "sl12_b9",
        chapterOrder: 3,
        chapterTitle: "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (12,5% – 1,25đ)",
        unitTitle: "Bài 9. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C12" },
        tf: {},
        sa: { th: "C17 (0,5đ)" },
        essay: {},
        competencyNote: "TN Biết C12 + TLN C17 (Hiểu – 0,5đ)",
        specNB:
          "Nhận biết công thức và ý nghĩa của khoảng biến thiên $R$, tứ phân vị $Q_1, Q_2, Q_3$ và khoảng tứ phân vị $\\Delta_Q$ của mẫu số liệu ghép nhóm (C12).",
        specTH:
          "Tính được khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ từ bảng tần số ghép nhóm cho trước (TLN C17 – 0,5đ).",
      },
      {
        id: "sl12_b10",
        chapterOrder: 3,
        chapterTitle: "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (12,5% – 1,25đ)",
        unitTitle: "Bài 10. Phương sai và độ lệch chuẩn",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: { th: "C18 (0,5đ)" },
        essay: {},
        competencyNote: "TLN C18 (Hiểu – 0,5đ)",
        specTH:
          "Tính được phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm và nêu ý nghĩa mức độ phân tán (TLN C18 – 0,5đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 NLC (C1–C12 = 3,0đ) + 4 ý Đ/S (C13a,b; C14a,b = 1,0đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "2 ý Đ/S (C13c; C14c = 0,5đ) + 2 TLN (C17, C18 = 1,0đ) + 1 câu & 1 ý TL (C19 1,0đ + C21a 0,5đ = 1,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "2 ý Đ/S (C13d; C14d = 0,5đ) + 2 TLN (C15, C16 = 1,0đ) + 1 câu & 1 ý TL (C20 1,0đ + C21b 0,5đ = 1,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "21 câu chính / 28 đơn vị câu/ý (TNKQ 7,0đ + Tự luận 3,0đ)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục V – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La — Toán Lớp 12 Cuối HK1 (90 phút, 10,0 điểm, 21 câu chính / 28 đơn vị câu/ý: 40% Biết – 30% Hiểu – 30% VD).",
      "QUY TẮC CHẤM ĐÚNG – SAI LŨY TIẾN BẮT BUỘC CHO TOÁN 12 SƠN LA: 1 ý đúng = 0,1đ; 2 ý đúng = 0,25đ; 3 ý đúng = 0,5đ; 4 ý đúng = 1,0đ. Ghi rõ thang lũy tiến này trong hướng dẫn chấm.",
      "Mảng mc gồm ĐÚNG 12 câu Biết: C1–C3 (Bài 1 Đơn điệu & cực trị), C4–C5 (Bài 2 GTLN/GTNN), C6–C7 (Bài 3 Đường tiệm cận), C8 (Bài 4 Khảo sát & vẽ đồ thị), C9–C10 (Bài 6 Vectơ trong không gian), C11 (Bài 7 Hệ trục Oxyz), C12 (Bài 9 Khoảng biến thiên & khoảng tứ phân vị).",
      "Mảng tf gồm ĐÚNG 2 câu: C13 (Bài 4 Khảo sát & vẽ đồ thị: a,b Biết; c Hiểu; d VD) và C14 (Bài 8 Biểu thức tọa độ các phép toán vectơ: a,b Biết; c Hiểu; d VD).",
      "Mảng sa gồm ĐÚNG 4 câu × 0,5đ (đáp số tối đa 4 kí tự): C15 (VD – Bài 5 Ứng dụng đạo hàm thực tiễn), C16 (VD – Bài 7 Hệ trục tọa độ Oxyz), C17 (Hiểu – Bài 9 Khoảng biến thiên & khoảng tứ phân vị), C18 (Hiểu – Bài 10 Phương sai & độ lệch chuẩn).",
      "Mảng essay gồm ĐÚNG 4 đơn vị (tổng 3,0đ): codeLabel 'Câu 19' (Hiểu, 1.0đ – Bài 4 Khảo sát sự biến thiên và vẽ đồ thị hàm số), 'Câu 20' (VD, 1.0đ – Bài 5 Ứng dụng đạo hàm giải quyết vấn đề thực tiễn), 'Câu 21a' (Hiểu, 0.5đ – Bài 8 Biểu thức tọa độ các phép toán vectơ), 'Câu 21b' (VD, 0.5đ – Bài 8 Vận dụng biểu thức tọa độ vectơ trong không gian Oxyz).",
    ],
    scoringSummaryNote:
      "Thang 10,0 (40/30/30): NLC 12×0,25đ (3,0đ) | Đ/S 2 câu/8 ý LŨY TIẾN 0,1–0,25–0,5–1,0đ (2,0đ) | TLN 4×0,5đ (2,0đ) | Tự luận C19 (1,0đ H) + C20 (1,0đ VD) + C21 [21a 0,5đ H; 21b 0,5đ VD] (3,0đ).",
  },

  // =========================================================================
  // 6. SỞ GD&ĐT TỈNH SƠN LA — NGỮ VĂN LỚP 12 — CUỐI HK1 (PHỤ LỤC VI - TB 169)
  // =========================================================================
  {
    id: "prov_sl_2026_van12_ck1",
    optionLabel:
      "[THPT • Sở GD Sơn La 2026-2027] Cuối HK1 - Ngữ văn 12 (TB 169 PL VI • Tự luận 100% • 7 câu: ĐH 6đ + Viết 4đ)",
    provinceShort: "Tỉnh Sơn La",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH SƠN LA",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN NGỮ VĂN 12 (PHỤ LỤC VI)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Ngữ văn",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Phụ lục VI – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La (Ngữ văn 12 • 90 phút • Tự luận 100% • 07 câu)",
    totalQuestionsText:
      "07 câu Tự luận / 10,0 điểm: Phần I. Đọc hiểu (6,0đ – Câu 1 đến Câu 6) + Phần II. Viết (4,0đ – Câu 7 ~500 chữ)",
    levelRatioText: "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Tự luận 100% Ngữ văn 12 Sơn La (TB 169 PL VI): 07 câu — Phần I. Đọc hiểu 6,0đ (C1–C6: Thơ trữ tình hiện đại / Truyện truyền kì / Văn bản nghị luận ngoài SGK) + Phần II. Viết 4,0đ (C7 ~500 chữ: Nghị luận vấn đề tuổi trẻ hoặc So sánh, đánh giá 2 đoạn trích/tác phẩm thơ).",
    defaultExamCodes: ["125", "126", "127", "128"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 07 câu (C1–C7)",
        fullLabel: "PHẦN I. ĐỌC HIỂU (6,0đ – Câu 1–6) & PHẦN II. VIẾT (4,0đ – Câu 7 ~500 chữ)",
        questionCount: 7,
        itemCount: 7,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 6 câu (6,0đ) + Viết: 1 bài ~500 chữ (4,0đ)",
        breakdownText: "Nhận biết: 40% (4,0đ) | Thông hiểu: 30% (3,0đ) | Vận dụng: 30% (3,0đ)",
      },
    ],
    units: [
      {
        id: "sl_van12_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (6,0 điểm – 60% • Ngữ liệu ngoài SGK)",
        unitTitle:
          "1.1 Đọc hiểu Thơ trữ tình hiện đại / Truyện truyền kì / Văn bản nghị luận (Câu 1 – Câu 6)",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "C1, C2, C3 (3,0đ)", th: "C4, C5 (2,0đ)", vd: "C6 (1,0đ)" },
        boldEssay: true,
        competencyNote: "06 câu hỏi đọc hiểu (C1–C3 NB = 3,0đ; C4–C5 TH = 2,0đ; C6 VD = 1,0đ)",
        specNB:
          "Nhận biết nhân vật trữ tình, hình ảnh/yếu tố kì ảo, hệ thống luận điểm, thể thơ, phương thức biểu đạt hoặc biện pháp tu từ trong văn bản ngoài SGK (Câu 1, 2, 3 = 3,0đ).",
        specTH:
          "Phân tích giá trị biểu đạt của hình ảnh, yếu tố kì ảo/biện pháp nghệ thuật, mạch cảm xúc hoặc nghệ thuật lập luận và tư tưởng chủ đề của văn bản (Câu 4, 5 = 2,0đ).",
        specVD:
          "Bày tỏ quan điểm cá nhân, rút ra thông điệp sâu sắc và liên hệ với đời sống đương đại/tuổi trẻ từ văn bản đọc hiểu (Câu 6 = 1,0đ).",
      },
      {
        id: "sl_van12_2",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (4,0 điểm – 40% • Bài văn ~500 chữ)",
        unitTitle:
          "2.1 Câu 7: Viết bài văn (~500 chữ) Nghị luận về một vấn đề liên quan đến tuổi trẻ hoặc So sánh, đánh giá 2 đoạn trích/tác phẩm thơ",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "1,0đ", th: "1,0đ", vd: "2,0đ" },
        boldEssay: true,
        competencyNote: "Câu 7 (~500 chữ) tích hợp 3 mức độ: NB 1,0đ – TH 1,0đ – VD 2,0đ = 4,0đ",
        specNB:
          "Xác định đúng vấn đề nghị luận (vấn đề tuổi trẻ hoặc so sánh 2 đoạn trích/tác phẩm thơ), đảm bảo dung lượng ~500 chữ, bố cục 3 phần, chuẩn chính tả và ngữ pháp (1,0đ).",
        specTH:
          "Triển khai luận điểm sắc bén, phân tích thấu đáo các phương diện giống – khác (nếu so sánh thơ) hoặc bản chất vấn đề tuổi trẻ với dẫn chứng tiêu biểu (1,0đ).",
        specVD:
          "Đánh giá khái quát sâu sắc, đề xuất góc nhìn phản biện/hành động thiết thực của thế hệ trẻ, diễn đạt sáng tạo và giàu bản sắc (2,0đ).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết", detailText: "Đọc hiểu C1–C3 (3,0đ) + Viết C7 (1,0đ)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Thông hiểu", detailText: "Đọc hiểu C4–C5 (2,0đ) + Viết C7 (1,0đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng", detailText: "Đọc hiểu C6 (1,0đ) + Viết C7 (2,0đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Tổng cộng", detailText: "07 câu Tự luận: Đọc hiểu (6,0đ) + Viết ~500 chữ (4,0đ)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục VI – Thông báo số 169/TB-SGDĐT ngày 15/12/2026 của Sở GD&ĐT tỉnh Sơn La — Ngữ văn 12 Cuối HK1 (90 phút, Tự luận 100%, 07 câu, 10,0 điểm: 40% NB – 30% TH – 30% VD).",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Mảng essay xuất ĐÚNG 7 phần tử: Câu 1–Câu 3 (NB, mỗi câu 1.0đ = 3.0đ; trích đầy đủ ngữ liệu ngoài SGK thuộc thể loại Thơ trữ tình hiện đại / Truyện truyền kì / Văn bản nghị luận ngay đầu Câu 1), Câu 4–Câu 5 (TH, mỗi câu 1.0đ = 2.0đ), Câu 6 (VD, 1.0đ) và Câu 7 – Phần II. Viết (VD, 4.0đ – Viết bài văn nghị luận khoảng 500 chữ về một vấn đề liên quan đến tuổi trẻ hoặc so sánh, đánh giá 2 đoạn trích/tác phẩm thơ). Tổng = ĐÚNG 10.0 điểm.",
    ],
    scoringSummaryNote:
      "Tự luận 100% (07 câu): Phần I Đọc hiểu C1–C6 (6,0đ: 3 NB + 2 TH + 1 VD) + Phần II Viết C7 ~500 chữ (4,0đ: NB 1,0đ + TH 1,0đ + VD 2,0đ) = 10,0đ.",
  },
];
