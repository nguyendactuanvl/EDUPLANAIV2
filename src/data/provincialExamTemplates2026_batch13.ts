// ============================================================================
// ĐỢT 13: MẪU 39–40 (PHÂN HỆ CẤP TIỂU HỌC — LỚP 5 — SỞ GD&ĐT TP. HUẾ)
// Công văn số 7084/SGDĐT-GDPT ngày 08/12/2026 — Cuối HK1 năm học 2026–2027
// Chuẩn Thông tư 27/2020/TT-BGDĐT (sửa đổi bởi Thông tư 89/2026/TT-BGDĐT)
// - Mẫu 39: Tiếng Việt Lớp 5 (Phụ lục 1: Đọc hiểu 8,0đ + Đọc thành tiếng 2,0đ | Viết 10,0đ — 70 phút)
// - Mẫu 40: Toán Lớp 5 (Phụ lục 2: 6 TN 3,0đ + 4 TL 7,0đ + Đặc tả Câu 1–10 — 40 phút)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–12
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH13: ProvincialExamTemplate[] = [
  // =========================================================================
  // 39. SỞ GD&ĐT TP. HUẾ — TIẾNG VIỆT LỚP 5 — CUỐI HK1 (PHỤ LỤC 1 - CV 7084)
  // =========================================================================
  {
    id: "prov_hue_2026_tv5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD Huế 2026-2027] Cuối HK1 - Tiếng Việt 5 (CV 7084 - Đọc hiểu 8đ + Viết 10đ: 70 phút)",
    provinceShort: "TP. Huế",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CHUNG CUỐI HỌC KÌ I – MÔN TIẾNG VIỆT LỚP 5",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Tiếng Việt",
    durationMinutes: 70,
    legalBasis:
      "Phụ lục 1 – Công văn 7084/SGDĐT-GDPT ngày 08/12/2026 của Sở GD&ĐT TP. Huế (Chuẩn TT 27/2020 & TT 89/2026/TT-BGDĐT)",
    totalQuestionsText:
      "Phần Đọc (10,0đ = Đọc thành tiếng 2,0đ + Đọc hiểu 8,0đ [10 câu: 6 TN + 4 TL]) & Phần Viết (10,0đ [01 câu])",
    levelRatioText:
      "Đọc hiểu (8,0đ): Mức 1: 50% (4,0đ) – Mức 2: 30% (2,5đ) – Mức 3: 20% (1,5đ) | Phần Viết: 10,0đ",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học (TT 27/2020 & TT 89/2026): Đề kiểm tra chung gồm Phần Đọc hiểu (8,0đ: 6 TN = 3,5đ + 4 TL = 4,5đ) kết hợp Đọc thành tiếng tại trường (2,0đ) = 10,0đ Đọc; và Phần Viết (01 câu = 10,0đ).",
    defaultExamCodes: ["501", "502", "503", "504"],
    parts: [
      {
        key: "mc",
        shortLabel: "Đọc hiểu – TN (6 câu)",
        fullLabel: "PHẦN I. ĐỌC HIỂU — TRẮC NGHIỆM (6 câu • 3,5 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.5,
        pointPerItemText: "5 câu × 0,5đ + 1 câu Kiến thức TV Mức 2 × 1,0đ",
        breakdownText: "Mức 1: 4 câu (2,0đ) + Mức 2: 2 câu (1,5đ)",
      },
      {
        key: "essay",
        shortLabel: "Đọc hiểu – TL (4 câu) & Viết (1 câu)",
        fullLabel: "PHẦN ĐỌC HIỂU TỰ LUẬN (4 câu • 4,5 điểm) & PHẦN II. VIẾT (1 câu • 10,0 điểm)",
        questionCount: 5,
        itemCount: 5,
        points: 14.5,
        pointPerItemText: "4 câu TL Đọc hiểu (4,5đ) + 1 câu Thực hành Viết (10,0đ)",
        breakdownText: "Đọc hiểu TL: M1 (2 câu = 2,0đ), M2 (1 câu = 1,0đ), M3 (1 câu = 1,5đ) | Viết: 10,0đ",
      },
    ],
    units: [
      {
        id: "hue_tv5_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (8,0 điểm – Đề kiểm tra chung Sở GD&ĐT)",
        unitTitle: "1.1 Đọc hiểu văn bản (Ngữ liệu ngoài SGK hiện hành)",
        percentText: "56,25%",
        pointsText: "4,5đ",
        mc: { nb: "3 (1,5đ)", th: "1 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 (1,0đ)", vd: "1 (1,5đ)" },
        boldEssay: true,
        competencyNote: "6 câu (4 TN = 2,0đ + 2 TL = 2,5đ) • Tổng 4,5 điểm",
        specNB:
          "Mức 1: Nhận biết nhân vật, sự việc, chi tiết tiêu biểu, nội dung chính của văn bản đọc hiểu ngoài SGK (3 câu TN = 1,5đ + 1 câu TL = 1,0đ).",
        specTH:
          "Mức 2: Hiểu ý nghĩa câu chuyện/chi tiết, thái độ tình cảm của tác giả hoặc nhân vật (1 câu TN = 0,5đ).",
        specVD:
          "Mức 3: Rút ra bài học, thông điệp cuộc sống hoặc liên hệ thực tế bản thân từ văn bản đọc hiểu (1 câu TL = 1,5đ).",
      },
      {
        id: "hue_tv5_2",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (8,0 điểm – Đề kiểm tra chung Sở GD&ĐT)",
        unitTitle: "1.2 Kiến thức tiếng Việt (Chương trình HK1 lớp 5)",
        percentText: "43,75%",
        pointsText: "3,5đ",
        mc: { nb: "1 (0,5đ)", th: "1 (1,0đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 (1,0đ)", th: "1 (1,0đ)" },
        boldEssay: true,
        competencyNote: "4 câu (2 TN = 1,5đ + 2 TL = 2,0đ) • Tổng 3,5 điểm",
        specNB:
          "Mức 1: Nhận biết từ đồng nghĩa, từ đa nghĩa, đại từ, kết từ, biện pháp tu từ điệp từ/điệp ngữ, dấu gạch ngang theo chương trình HK1 lớp 5 (1 câu TN = 0,5đ + 1 câu TL = 1,0đ).",
        specTH:
          "Mức 2: Phân biệt nghĩa gốc – nghĩa chuyển, sử dụng đúng đại từ/kết từ/từ đồng nghĩa, đặt câu hoặc giải thích tác dụng của biện pháp nghệ thuật trong ngữ cảnh (1 câu TN = 1,0đ + 1 câu TL = 1,0đ).",
      },
      {
        id: "hue_tv5_3",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (10,0 điểm – Đánh giá riêng theo thang 10)",
        unitTitle: "2.1 Thực hành viết đoạn văn / bài văn theo kiểu bài đã học ở HK1 lớp 5",
        percentText: "100%",
        pointsText: "10,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "1 câu (10,0đ)" },
        boldEssay: true,
        competencyNote: "01 câu viết hoàn chỉnh (Tả phong cảnh / Kể chuyện sáng tạo / Báo cáo công việc...)",
        specVD:
          "Viết bài văn hoàn chỉnh đúng kiểu bài đã học trong HK1 Tiếng Việt 5 (bố cục 3 phần rõ ràng, giàu hình ảnh, diễn đạt mạch lạc, đúng chính tả, dấu câu và giàu cảm xúc) (01 câu = 10,0đ).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Thông tư 27/2020/TT-BGDĐT (sửa đổi bởi Thông tư 89/2026/TT-BGDĐT) • Phụ lục 1 CV 7084/SGDĐT-GDPT",
      mainTable: {
        title: "BẢNG 1. MA TRẬN PHẦN ĐỌC HIỂU — TIẾNG VIỆT LỚP 5 (8,0 ĐIỂM)",
        subtitle:
          "Thời gian chung toàn bài: 70 phút (không tính thời gian phát đề & Đọc thành tiếng). Ngữ liệu đọc hiểu ngoài SGK hiện hành.",
        rows: [
          {
            unitTitle: "1. Đọc hiểu văn bản (4,5đ – 6 câu)",
            countM1: { tn: "3", tl: "1" },
            countM2: { tn: "1", tl: "0" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "4", tl: "2" },
            pointsM1: { tn: "1,5", tl: "1,0" },
            pointsM2: { tn: "0,5", tl: "0" },
            pointsM3: { tn: "0", tl: "1,5" },
            pointsTotal: { tn: "2,0", tl: "2,5" },
            rowTotalPointsText: "4,5đ",
            rowTotalPercentText: "6 câu",
          },
          {
            unitTitle: "2. Kiến thức tiếng Việt (3,5đ – 4 câu)",
            countM1: { tn: "1", tl: "1" },
            countM2: { tn: "1", tl: "1" },
            countM3: { tn: "0", tl: "0" },
            countTotal: { tn: "2", tl: "2" },
            pointsM1: { tn: "0,5", tl: "1,0" },
            pointsM2: { tn: "1,0", tl: "1,0" },
            pointsM3: { tn: "0", tl: "0" },
            pointsTotal: { tn: "1,5", tl: "2,0" },
            rowTotalPointsText: "3,5đ",
            rowTotalPercentText: "4 câu",
          },
        ],
        footerCounts: {
          m1: { tn: "4", tl: "2" },
          m2: { tn: "2", tl: "1" },
          m3: { tn: "0", tl: "1" },
          total: { tn: "6", tl: "4" },
          totalQuestionsText: "10 câu",
        },
        footerPoints: {
          m1: { tn: "2,0", tl: "2,0" },
          m2: { tn: "1,5", tl: "1,0" },
          m3: { tn: "0", tl: "1,5" },
          total: { tn: "3,5", tl: "4,5" },
          totalPointsText: "8,0đ",
        },
        footerPercents: {
          m1Text: "4,0đ (50%)",
          m2Text: "2,5đ (30%)",
          m3Text: "1,5đ (20%)",
          totalText: "8,0đ (100%)",
        },
      },
      writingTable: {
        title: "BẢNG 2. MA TRẬN PHẦN VIẾT — TIẾNG VIỆT LỚP 5 (10,0 ĐIỂM)",
        subtitle: "Kiến thức, kĩ năng viết đã học trong chương trình học kì I môn Tiếng Việt lớp 5",
        taskTitle: "Thực hành viết đoạn văn / bài văn theo kiểu bài đã học trong chương trình HK1 lớp 5",
        questionCountText: "01 câu",
        pointsText: "10,0 điểm",
        scopeNote:
          "Đánh giá kĩ năng tạo lập văn bản (bố cục, nội dung, dùng từ, đặt câu, chính tả, chữ viết và sự sáng tạo) theo thang 10,0 điểm.",
        readingAloudNote:
          "Thang điểm tổng hợp môn Tiếng Việt 5: Phần Đọc = 10,0 điểm (Đọc thành tiếng 2,0đ do nhà trường tổ chức đánh giá + Đọc hiểu 8,0đ đề chung của Sở) và Phần Viết = 10,0 điểm.",
      },
    },
    selectionNotes: {
      title: "GHI CHÚ THANG ĐIỂM TỔNG HỢP — TIẾNG VIỆT LỚP 5 (CV 7084/SGDĐT-GDPT)",
      items: [
        {
          symbol: "Phần Đọc (10,0đ)",
          rule: "Gồm Đọc thành tiếng (2,0 điểm, do nhà trường tổ chức đánh giá riêng) + Đọc hiểu (8,0 điểm, đề kiểm tra chung của Sở: 6 câu TN = 3,5đ + 4 câu TL = 4,5đ).",
        },
        {
          symbol: "Phần Viết (10,0đ)",
          rule: "01 câu thực hành viết đoạn văn / bài văn theo kiểu bài đã học trong học kì I lớp 5 = 10,0 điểm.",
        },
        {
          symbol: "Thời gian",
          rule: "70 phút (không tính thời gian phát đề và không tính thời gian kiểm tra phần Đọc thành tiếng); ngữ liệu Đọc hiểu sử dụng văn bản ngoài SGK hiện hành.",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Đọc hiểu – Mức 1",
        detailText: "4 câu TN (2,0đ: 3 Đọc hiểu VB + 1 Kiến thức TV) + 2 câu TL (2,0đ: 1 Đọc hiểu VB + 1 Kiến thức TV)",
        pointsText: "4,00đ",
        percentText: "50% (Đọc hiểu)",
      },
      {
        levelLabel: "Đọc hiểu – Mức 2",
        detailText: "2 câu TN (1,5đ: 1 Đọc hiểu VB 0,5đ + 1 Kiến thức TV 1,0đ) + 1 câu TL (1,0đ: Kiến thức TV)",
        pointsText: "2,50đ",
        percentText: "30% (Đọc hiểu)",
      },
      {
        levelLabel: "Đọc hiểu – Mức 3",
        detailText: "0 câu TN + 1 câu TL Đọc hiểu văn bản (1,5đ)",
        pointsText: "1,50đ",
        percentText: "20% (Đọc hiểu)",
      },
      {
        levelLabel: "Đọc thành tiếng & Viết",
        detailText: "Đọc thành tiếng: 2,0đ (nhà trường tổ chức → Đọc = 10,0đ) | Phần Viết: 01 câu thực hành viết bài văn = 10,0đ",
        pointsText: "10,0đ Đọc | 10,0đ Viết",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Chuẩn Phụ lục 1 – CV 7084/SGDĐT-GDPT Sở GD&ĐT TP. Huế môn Tiếng Việt Lớp 5 (70 phút, Tiểu học): mảng tf = [], sa = []; mảng mc gồm ĐÚNG 6 câu Trắc nghiệm Đọc hiểu (3,5đ); mảng essay gồm ĐÚNG 5 câu Tự luận [4 câu TL Đọc hiểu (4,5đ) + 1 câu Phần Viết (10,0đ)].",
      "Trích dẫn ĐẦY ĐỦ 01 bài đọc hiểu ngoài SGK hiện hành (truyện ngắn thiếu nhi hoặc văn bản miêu tả/nghị luận phù hợp học sinh lớp 5, khoảng 250–350 chữ, giàu giá trị nhân văn) ngay ở đầu Câu 1 của mảng mc.",
      "Cấu trúc mảng mc (6 câu = 3,5đ): Câu 1–3 (Đọc hiểu VB – Mức 1, 0,5đ/câu), Câu 4 (Đọc hiểu VB – Mức 2, 0,5đ), Câu 5 (Kiến thức Tiếng Việt – Mức 1, 0,5đ), Câu 6 (Kiến thức Tiếng Việt – Mức 2, 1,0đ).",
      "Cấu trúc mảng essay (5 câu): Câu 7 (Đọc hiểu VB – Mức 1, points = 1.0), Câu 8 (Kiến thức TV – Mức 1, points = 1.0), Câu 9 (Kiến thức TV – Mức 2, points = 1.0), Câu 10 (Đọc hiểu VB – Mức 3 liên hệ/thông điệp, points = 1.5), Câu 11 [PHẦN II. VIẾT] (Thực hành viết bài văn theo kiểu bài HK1 lớp 5 như Tả phong cảnh quê hương/thiên nhiên hoặc Kể chuyện sáng tạo, points = 10.0, kèm Hướng dẫn chấm chi tiết theo tiêu chí Tiểu học).",
    ],
    scoringSummaryNote:
      "Phần Đọc (10,0đ) = Đọc thành tiếng (2,0đ tại trường) + Đọc hiểu (8,0đ: 6 TN = 3,5đ + 4 TL = 4,5đ; tỉ lệ 50% M1 – 30% M2 – 20% M3). Phần Viết = 01 câu (10,0đ).",
  },

  // =========================================================================
  // 40. SỞ GD&ĐT TP. HUẾ — TOÁN LỚP 5 — CUỐI HK1 (PHỤ LỤC 2 - CV 7084)
  // =========================================================================
  {
    id: "prov_hue_2026_toan5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD Huế 2026-2027] Cuối HK1 - Toán 5 (CV 7084 - 6 TN 3đ + 4 TL 7đ • Câu 1–10: 40 phút)",
    provinceShort: "TP. Huế",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CHUNG CUỐI HỌC KÌ I – MÔN TOÁN LỚP 5",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Toán",
    durationMinutes: 40,
    legalBasis:
      "Phụ lục 2 – Công văn 7084/SGDĐT-GDPT ngày 08/12/2026 của Sở GD&ĐT TP. Huế (Chuẩn TT 27/2020 & TT 89/2026/TT-BGDĐT)",
    totalQuestionsText:
      "10 câu / 10,0 điểm: Phần I Trắc nghiệm 06 câu (Câu 1–6 = 3,0đ – 30%) + Phần II Tự luận 04 câu (Câu 7–10 = 7,0đ – 70%)",
    levelRatioText:
      "Mức 1: 50% (5,0đ) – Mức 2: 30% (3,0đ) – Mức 3: 20% (2,0đ)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học (40 phút – 10,0 điểm): Phần I (06 câu TN × 0,5đ = 3,0đ: 4 Mức 1 + 2 Mức 2) + Phần II (04 câu TL = 7,0đ: Câu 7 [M1, 2,0đ], Câu 8 [M2, 2,0đ], Câu 9 [M1, 1,0đ], Câu 10 [M3, 2,0đ]).",
    defaultExamCodes: ["501", "502", "503", "504"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 6 TN (Câu 1–6)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (06 câu • 3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "Mức 1: 4 câu (2,0đ) + Mức 2: 2 câu (1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần II: 4 TL (Câu 7–10)",
        fullLabel: "PHẦN II. TỰ LUẬN (04 câu • 7,0 điểm – 70%)",
        questionCount: 4,
        itemCount: 4,
        points: 7.0,
        pointPerItemText: "Câu 7 (2,0đ) + Câu 8 (2,0đ) + Câu 9 (1,0đ) + Câu 10 (2,0đ)",
        breakdownText: "Mức 1: 2 câu (3,0đ) + Mức 2: 1 câu (2,0đ) + Mức 3: 1 câu (2,0đ)",
      },
    ],
    units: [
      {
        id: "hue_t5_1_1",
        chapterOrder: 1,
        chapterTitle: "Chủ đề 1. Số và Phép tính (6,0 điểm – 6 câu – 60%)",
        unitTitle: "1.1. Số thập phân",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "C1, C2 (1,0đ)", th: "C3 (0,5đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Câu 1 (0,5đ): Đọc, viết số thập phân; nhận biết phần nguyên, phần thập phân và hàng của số thập phân. Câu 2 (0,5đ): Viết số đo đại lượng (độ dài, khối lượng) dưới dạng số thập phân.",
        specTH:
          "Câu 3 (0,5đ): So sánh hai số thập phân; sắp xếp thứ tự nhóm không quá 4 số thập phân; làm tròn số thập phân.",
      },
      {
        id: "hue_t5_1_2",
        chapterOrder: 1,
        chapterTitle: "Chủ đề 1. Số và Phép tính (6,0 điểm – 6 câu – 60%)",
        unitTitle: "1.2. Phép tính với số thập phân",
        percentText: "45%",
        pointsText: "4,5đ",
        mc: { nb: "C4 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "C7 (2,0đ)", th: "C8 (2,0đ)" },
        boldEssay: true,
        specNB:
          "Câu 4 (TN – 0,5đ): Nhân, chia nhẩm số thập phân với $10; 100; 1\\,000; \\dots$ hoặc $0{,}1; 0{,}01; \\dots$. Câu 7 (TL – 2,0đ): Đặt tính rồi tính cộng, trừ hai số thập phân; nhân một số với số thập phân $a,b$ hoặc $0,ab$; chia một số cho số thập phân $a,b$ hoặc $0,ab$.",
        specTH:
          "Câu 8 (TL – 2,0đ): Giải quyết bài toán thực tiễn liên quan đến các phép tính với số thập phân (3 – 4 bước tính).",
      },
      {
        id: "hue_t5_2_1",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Hình học và Đo lường (4,0 điểm – 4 câu – 40%)",
        unitTitle: "2.1. Đo lường",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C5 (0,5đ)", th: "C6 (0,5đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Câu 5 (TN – 0,5đ): Nhận biết các đơn vị đo diện tích $\\text{km}^2, \\text{ha}$; mối quan hệ và chuyển đổi đơn vị đo diện tích.",
        specTH:
          "Câu 6 (TN – 0,5đ): Vận dụng kiến thức về đo diện tích vào tình huống thực tiễn đơn giản.",
      },
      {
        id: "hue_t5_2_2",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Hình học và Đo lường (4,0 điểm – 4 câu – 40%)",
        unitTitle: "2.2. Hình phẳng",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "C9 (1,0đ)", vd: "C10 (2,0đ)" },
        boldEssay: true,
        specNB:
          "Câu 9 (TL – 1,0đ): Tính diện tích hình tam giác, hình thang; chu vi và diện tích hình tròn (có hình vẽ / kích thước rõ ràng).",
        specVD:
          "Câu 10 (TL – 2,0đ): Giải quyết bài toán thực tế gắn với đo, vẽ, lắp ghép, tạo hình các hình phẳng đã học (tam giác, hình thang, hình tròn).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Thông tư 27/2020/TT-BGDĐT (sửa đổi bởi Thông tư 89/2026/TT-BGDĐT) • Phụ lục 2 CV 7084/SGDĐT-GDPT",
      mainTable: {
        title: "MA TRẬN ĐỀ KIỂM TRA CUỐI HK1 — MÔN TOÁN LỚP 5 (40 PHÚT – 10,0 ĐIỂM)",
        subtitle:
          "Cấu trúc: 06 câu Trắc nghiệm (3,0đ – 30%) + 04 câu Tự luận (7,0đ – 70%) | Tỉ lệ: Mức 1 (50%) – Mức 2 (30%) – Mức 3 (20%)",
        rows: [
          {
            topicGroup: "Chủ đề 1. Số và Phép tính (6,0 điểm – 6 câu – 60%)",
            unitTitle: "1.1. Số thập phân (C1, C2, C3)",
            countM1: { tn: "2", tl: "0" },
            countM2: { tn: "1", tl: "0" },
            countM3: { tn: "0", tl: "0" },
            countTotal: { tn: "3", tl: "0" },
            pointsM1: { tn: "1,0", tl: "0" },
            pointsM2: { tn: "0,5", tl: "0" },
            pointsM3: { tn: "0", tl: "0" },
            pointsTotal: { tn: "1,5", tl: "0" },
            rowTotalPointsText: "1,5đ",
            rowTotalPercentText: "15%",
          },
          {
            unitTitle: "1.2. Phép tính với số thập phân (C4, C7, C8)",
            countM1: { tn: "1", tl: "1" },
            countM2: { tn: "0", tl: "1" },
            countM3: { tn: "0", tl: "0" },
            countTotal: { tn: "1", tl: "2" },
            pointsM1: { tn: "0,5", tl: "2,0" },
            pointsM2: { tn: "0", tl: "2,0" },
            pointsM3: { tn: "0", tl: "0" },
            pointsTotal: { tn: "0,5", tl: "4,0" },
            rowTotalPointsText: "4,5đ",
            rowTotalPercentText: "45%",
          },
          {
            topicGroup: "Chủ đề 2. Hình học và Đo lường (4,0 điểm – 4 câu – 40%)",
            unitTitle: "2.1. Đo lường (C5, C6)",
            countM1: { tn: "1", tl: "0" },
            countM2: { tn: "1", tl: "0" },
            countM3: { tn: "0", tl: "0" },
            countTotal: { tn: "2", tl: "0" },
            pointsM1: { tn: "0,5", tl: "0" },
            pointsM2: { tn: "0,5", tl: "0" },
            pointsM3: { tn: "0", tl: "0" },
            pointsTotal: { tn: "1,0", tl: "0" },
            rowTotalPointsText: "1,0đ",
            rowTotalPercentText: "10%",
          },
          {
            unitTitle: "2.2. Hình phẳng (C9, C10)",
            countM1: { tn: "0", tl: "1" },
            countM2: { tn: "0", tl: "0" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "0", tl: "2" },
            pointsM1: { tn: "0", tl: "1,0" },
            pointsM2: { tn: "0", tl: "0" },
            pointsM3: { tn: "0", tl: "2,0" },
            pointsTotal: { tn: "0", tl: "3,0" },
            rowTotalPointsText: "3,0đ",
            rowTotalPercentText: "30%",
          },
        ],
        footerCounts: {
          m1: { tn: "4", tl: "2" },
          m2: { tn: "2", tl: "1" },
          m3: { tn: "0", tl: "1" },
          total: { tn: "6", tl: "4" },
          totalQuestionsText: "10 câu",
        },
        footerPoints: {
          m1: { tn: "2,0", tl: "3,0" },
          m2: { tn: "1,0", tl: "2,0" },
          m3: { tn: "0", tl: "2,0" },
          total: { tn: "3,0", tl: "7,0" },
          totalPointsText: "10,0đ",
        },
        footerPercents: {
          m1Text: "5,0đ (50%)",
          m2Text: "3,0đ (30%)",
          m3Text: "2,0đ (20%)",
          totalText: "10,0đ (100%)",
        },
      },
      questionSpecs: [
        {
          questionNo: "Câu 1",
          format: "TN",
          level: "Mức 1",
          pointsText: "0,5đ",
          topic: "1.1. Số thập phân",
          requirement:
            "Đọc, viết số thập phân; nhận biết phần nguyên, phần thập phân và hàng của số thập phân.",
        },
        {
          questionNo: "Câu 2",
          format: "TN",
          level: "Mức 1",
          pointsText: "0,5đ",
          topic: "1.1. Số thập phân",
          requirement:
            "Viết được số đo đại lượng (độ dài, khối lượng) dưới dạng số thập phân.",
        },
        {
          questionNo: "Câu 3",
          format: "TN",
          level: "Mức 2",
          pointsText: "0,5đ",
          topic: "1.1. Số thập phân",
          requirement:
            "So sánh hai số thập phân; sắp xếp thứ tự nhóm không quá 4 số thập phân; làm tròn số thập phân.",
        },
        {
          questionNo: "Câu 4",
          format: "TN",
          level: "Mức 1",
          pointsText: "0,5đ",
          topic: "1.2. Phép tính với số thập phân",
          requirement:
            "Nhân, chia nhẩm số thập phân với 10; 100; 1 000; ... hoặc 0,1; 0,01; ...",
        },
        {
          questionNo: "Câu 5",
          format: "TN",
          level: "Mức 1",
          pointsText: "0,5đ",
          topic: "2.1. Đo lường",
          requirement:
            "Nhận biết các đơn vị đo diện tích km², ha; mối quan hệ và chuyển đổi đơn vị đo diện tích.",
        },
        {
          questionNo: "Câu 6",
          format: "TN",
          level: "Mức 2",
          pointsText: "0,5đ",
          topic: "2.1. Đo lường",
          requirement:
            "Vận dụng kiến thức về đo diện tích vào tình huống thực tiễn đơn giản.",
        },
        {
          questionNo: "Câu 7",
          format: "TL",
          level: "Mức 1",
          pointsText: "2,0đ",
          topic: "1.2. Phép tính với số thập phân",
          requirement:
            "Đặt tính rồi tính: cộng, trừ hai số thập phân; nhân một số với số thập phân a,b hoặc 0,ab; chia một số cho số thập phân a,b hoặc 0,ab.",
        },
        {
          questionNo: "Câu 8",
          format: "TL",
          level: "Mức 2",
          pointsText: "2,0đ",
          topic: "1.2. Phép tính với số thập phân",
          requirement:
            "Giải quyết bài toán thực tiễn liên quan đến các phép tính với số thập phân (3 – 4 bước tính).",
        },
        {
          questionNo: "Câu 9",
          format: "TL",
          level: "Mức 1",
          pointsText: "1,0đ",
          topic: "2.2. Hình phẳng",
          requirement:
            "Tính diện tích hình tam giác, hình thang; chu vi và diện tích hình tròn (có hình vẽ / mô tả số đo rõ ràng).",
        },
        {
          questionNo: "Câu 10",
          format: "TL",
          level: "Mức 3",
          pointsText: "2,0đ",
          topic: "2.2. Hình phẳng",
          requirement:
            "Giải quyết bài toán thực tế gắn với đo, vẽ, lắp ghép, tạo hình các hình phẳng đã học (tam giác, hình thang, hình tròn).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Mức 1 (Biết)",
        detailText: "4 câu TN (Câu 1, 2, 4, 5 = 2,0đ) + 2 câu TL (Câu 7 = 2,0đ; Câu 9 = 1,0đ)",
        pointsText: "5,00đ",
        percentText: "50%",
      },
      {
        levelLabel: "Mức 2 (Hiểu)",
        detailText: "2 câu TN (Câu 3, 6 = 1,0đ) + 1 câu TL (Câu 8 = 2,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Mức 3 (Vận dụng)",
        detailText: "0 câu TN + 1 câu TL (Câu 10 = 2,0đ)",
        pointsText: "2,00đ",
        percentText: "20%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "10 câu: 06 câu Trắc nghiệm (3,0đ – 30%) + 04 câu Tự luận (7,0đ – 70%)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Chuẩn Phụ lục 2 – CV 7084/SGDĐT-GDPT Sở GD&ĐT TP. Huế môn Toán Lớp 5 (40 phút – 10 câu – 10,0 điểm): mảng tf = [], sa = []; mảng mc gồm ĐÚNG 6 câu (Câu 1–Câu 6, mỗi câu 0,5đ = 3,0đ); mảng essay gồm ĐÚNG 4 câu (Câu 7 [2,0đ], Câu 8 [2,0đ], Câu 9 [1,0đ], Câu 10 [2,0đ] = 7,0đ).",
      "BẮT BUỘC bám sát CHÍNH XÁC từng vị trí câu hỏi (Câu 1 đến Câu 10): Câu 1 (TN-M1-0,5đ: đọc/viết số thập phân, phần nguyên/phần thập phân/hàng); Câu 2 (TN-M1-0,5đ: đổi số đo độ dài/khối lượng sang số thập phân); Câu 3 (TN-M2-0,5đ: so sánh/sắp xếp ≤4 số thập phân/làm tròn); Câu 4 (TN-M1-0,5đ: nhân/chia nhẩm với 10, 100, 1000 hoặc 0,1, 0,01); Câu 5 (TN-M1-0,5đ: đơn vị diện tích km², ha và chuyển đổi); Câu 6 (TN-M2-0,5đ: bài toán thực tiễn đơn giản về đo diện tích).",
      "Phần Tự luận (4 câu): Câu 7 (TL-M1-points=2.0: Đặt tính rồi tính 4 phép tính cộng, trừ, nhân với a,b hoặc 0,ab, chia cho a,b hoặc 0,ab — mỗi phép tính 0,5đ); Câu 8 (TL-M2-points=2.0: Bài toán thực tiễn 3–4 bước tính với số thập phân); Câu 9 (TL-M1-points=1.0: Tính diện tích hình tam giác/hình thang hoặc chu vi/diện tích hình tròn, ghi rõ đầy đủ kích thước các cạnh/đáy/chiều cao/bán kính để HS tự giải); Câu 10 (TL-M3-points=2.0: Bài toán thực tế đo, vẽ, lắp ghép, tạo hình các hình phẳng đã học như tam giác, hình thang, hình tròn).",
      "Ngôn ngữ, số liệu thân thiện, phù hợp trình độ học sinh Tiểu học lớp 5 GDPT 2018; lời giải chi tiết từng bước rõ ràng (có lời giải + phép tính + đáp số).",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (40 phút): Phần I Trắc nghiệm 06 câu (Câu 1–6 × 0,5đ = 3,0đ) + Phần II Tự luận 04 câu (Câu 7: 2,0đ; Câu 8: 2,0đ; Câu 9: 1,0đ; Câu 10: 2,0đ = 7,0đ). Tỉ lệ: 50% Mức 1 – 30% Mức 2 – 20% Mức 3.",
  },
];
