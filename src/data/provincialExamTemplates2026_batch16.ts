// ============================================================================
// ĐỢT 16: MẪU 44–50 (SỞ GD&ĐT TP. HỒ CHÍ MINH & SỞ GD&ĐT TP. HÀ NỘI — 2026–2027)
// - Nhóm 1: TP. Hồ Chí Minh (CV 13086/SGDĐT-GDPT) — Toán 9 (PL5) & Toán 5 (PL3)
// - Nhóm 2: TP. Hà Nội (CV 6950/SGDĐT) — Tiếng Việt 5, Toán 5, Ngữ văn 9, Toán 9, Ngữ văn 12
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–15
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH16: ProvincialExamTemplate[] = [
  // =========================================================================
  // 44. SỞ GD&ĐT TP. HỒ CHÍ MINH — TOÁN LỚP 9 — CUỐI HK1 (PHỤ LỤC 5 - CV 13086)
  // =========================================================================
  {
    id: "prov_hcm_2026_toan9_ck1",
    optionLabel:
      "[THCS • Sở GD TP. HCM 2026-2027] Cuối HK1 - Toán 9 (CV 13086 PL5 • Tự luận 100% • 4 mức độ)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HỒ CHÍ MINH",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục 5 – Công văn 13086/SGDĐT-GDPT của Sở GD&ĐT TP. Hồ Chí Minh (Tự luận 100% • 4 mức độ NB – TH – VD – VDC)",
    totalQuestionsText:
      "06 câu lớn (10 ý hỏi Tự luận) / 10,0 điểm (70% cơ bản – 30% vận dụng)",
    levelRatioText:
      "10% Nhận biết (1,0đ) – 60% Thông hiểu (6,0đ) – 20% Vận dụng (2,0đ) – 10% Vận dụng cao (1,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    hasFourLevels: true,
    tfScoringRule:
      "Hình thức Tự luận 100% (06 câu lớn – 10 ý hỏi, thang điểm 10,0đ), phân hóa 4 mức độ: NB 10% (1,0đ) – TH 60% (6,0đ) – VD 20% (2,0đ) – VDC 10% (1,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 6 câu (10 ý)",
        fullLabel: "ĐỀ KIỂM TRA TỰ LUẬN (6 câu lớn / 10 ý hỏi – 10,0 điểm)",
        questionCount: 6,
        itemCount: 10,
        points: 10.0,
        pointPerItemText: "10 ý × 1,0 điểm = 10,0 điểm",
        breakdownText: "1 NB (1,0đ) + 6 TH (6,0đ) + 2 VD (2,0đ) + 1 VDC (1,0đ)",
      },
    ],
    units: [
      {
        id: "hcm9_c1",
        chapterOrder: 1,
        chapterTitle: "Chủ đề 1. Căn thức (10% – 1,0 điểm)",
        unitTitle: "1.1 Rút gọn biểu thức chứa căn bậc hai của số thực không âm",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 1 (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 1 — 1 câu Thông hiểu (1,0đ)",
        specTH:
          "Vận dụng các phép biến đổi đơn giản biểu thức chứa căn bậc hai (đưa thừa số ra ngoài dấu căn, trục căn thức ở mẫu, hằng đẳng thức $\\sqrt{A^2} = |A|$) để rút gọn biểu thức số (Câu 1 – 1,0đ).",
      },
      {
        id: "hcm9_c2_1",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Phương trình và Hệ phương trình (30% – 3,0 điểm)",
        unitTitle: "2.1 Phương trình tích & Phương trình chứa ẩn ở mẫu quy về bậc nhất",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Câu 2a (1,0đ)", th: "Câu 2b (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 2a (1 NB – 1,0đ) & Câu 2b (1 TH – 1,0đ)",
        specNB:
          "Giải phương trình tích dạng $(ax + b)(cx + d) = 0$ hoặc đưa được về phương trình tích cơ bản (Câu 2a – 1,0đ).",
        specTH:
          "Đặt điều kiện xác định, quy đồng khử mẫu và giải phương trình chứa ẩn ở mẫu quy về phương trình bậc nhất (Câu 2b – 1,0đ).",
      },
      {
        id: "hcm9_c2_2",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Phương trình và Hệ phương trình (30% – 3,0 điểm)",
        unitTitle: "2.2 Giải bài toán thực tiễn bằng cách lập PT chứa ẩn ở mẫu hoặc hệ PT bậc nhất hai ẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu 5 (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 5 — 1 câu Vận dụng thực tiễn (1,0đ)",
        specVD:
          "Mô hình hóa bài toán thực tế (năng suất, chuyển động, mua bán, phần trăm) bằng cách lập phương trình chứa ẩn ở mẫu hoặc hệ phương trình bậc nhất hai ẩn rồi giải và kết luận (Câu 5 – 1,0đ).",
      },
      {
        id: "hcm9_c3",
        chapterOrder: 3,
        chapterTitle: "Chủ đề 3. Bất phương trình (10% – 1,0 điểm)",
        unitTitle: "3.1 Giải bất phương trình bậc nhất một ẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 2c (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 2c — 1 câu Thông hiểu (1,0đ)",
        specTH:
          "Biến đổi tương đương và giải bất phương trình bậc nhất một ẩn có mẫu số hoặc ngoặc (Câu 2c – 1,0đ).",
      },
      {
        id: "hcm9_c4",
        chapterOrder: 4,
        chapterTitle: "Chủ đề 4. Hệ thức lượng trong tam giác vuông (10% – 1,0 điểm)",
        unitTitle: "4.1 Bài toán thực tiễn gắn với tỉ số lượng giác của góc nhọn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 3 (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 3 — 1 câu Thông hiểu thực tiễn (1,0đ)",
        specTH:
          "Giải bài toán thực tiễn đơn giản (tính chiều cao tháp/cây, khoảng cách, góc nâng/hạ) bằng tỉ số lượng giác của góc nhọn trong tam giác vuông (Câu 3 – 1,0đ).",
      },
      {
        id: "hcm9_c5_1",
        chapterOrder: 5,
        chapterTitle: "Chủ đề 5. Đường tròn (40% – 4,0 điểm)",
        unitTitle: "5.1 Biểu thức & bài toán thực tiễn chu vi, diện tích hình tròn / quạt tròn / vành khuyên",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 4a (1,0đ)", vdc: "Câu 4b (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 4a (1 TH – 1,0đ) & Câu 4b (1 VDC – 1,0đ)",
        specTH:
          "Viết biểu thức thu gọn theo biến $x$ biểu thị chu vi hoặc diện tích kết hợp hình chữ nhật/hình vuông với hình tròn/hình quạt tròn/hình vành khuyên (Câu 4a – 1,0đ).",
        specVDC:
          "Tính giá trị hoặc tìm $x$ thỏa mãn điều kiện thực tiễn tổng hợp (tối ưu chi phí/diện tích hoặc phương trình liên quan $\\pi$) ở mức Vận dụng cao (Câu 4b – 1,0đ).",
      },
      {
        id: "hcm9_c5_2",
        chapterOrder: 5,
        chapterTitle: "Chủ đề 5. Đường tròn (40% – 4,0 điểm)",
        unitTitle: "5.2 Hình học phẳng về đường tròn và tiếp tuyến",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 6a (1,0đ)", vd: "Câu 6b (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 6a (1 TH – 1,0đ) & Câu 6b (1 VD – 1,0đ)",
        specTH:
          "Chứng minh quan hệ vuông góc, song song, đoạn thẳng/góc bằng nhau hoặc chứng minh tiếp tuyến của đường tròn (Câu 6a – 1,0đ).",
        specVD:
          "Vận dụng tính chất hai tiếp tuyến cắt nhau, tam giác đồng dạng và đường tròn giải quyết bài toán hình học không quen thuộc (Câu 6b – 1,0đ).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết", detailText: "1 ý (Câu 2a)", pointsText: "1,0đ", percentText: "10%" },
      { levelLabel: "Thông hiểu", detailText: "6 ý (Câu 1, 2b, 2c, 3, 4a, 6a)", pointsText: "6,0đ", percentText: "60%" },
      { levelLabel: "Vận dụng", detailText: "2 ý (Câu 5, 6b)", pointsText: "2,0đ", percentText: "20%" },
      { levelLabel: "Vận dụng cao", detailText: "1 ý (Câu 4b)", pointsText: "1,0đ", percentText: "10%" },
      { levelLabel: "Tổng cộng", detailText: "06 câu lớn (10 ý Tự luận • 70% cơ bản – 30% vận dụng)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Đề kiểm tra Tự luận 100% chuẩn CV 13086/SGDĐT-GDPT (Phụ lục 5) của Sở GD&ĐT TP. Hồ Chí Minh — Toán 9 Cuối HK1 (90 phút, 10,0 điểm).",
      "Mảng mc, tf, sa đều ĐỂ RỖNG []. Mảng essay xuất ĐÚNG 10 phần tử tương ứng 6 câu lớn (mỗi ý points = 1.0, tổng 10.0 điểm): 'Câu 1' (TH – rút gọn căn bậc hai), 'Câu 2a' (NB – phương trình tích), 'Câu 2b' (TH – phương trình chứa ẩn ở mẫu quy về bậc nhất), 'Câu 2c' (TH – bất phương trình bậc nhất một ẩn), 'Câu 3' (TH – bài toán thực tiễn tỉ số lượng giác góc nhọn), 'Câu 4a' (TH – lập biểu thức chu vi/diện tích hình chữ nhật/vuông kết hợp hình tròn/quạt tròn/vành khuyên), 'Câu 4b' (VDC – tìm x / tính giá trị thực tiễn nâng cao từ Câu 4a), 'Câu 5' (VD – giải bài toán thực tế bằng cách lập PT chứa ẩn ở mẫu hoặc hệ PT bậc nhất hai ẩn), 'Câu 6a' (TH – chứng minh vuông góc/song song/tiếp tuyến đường tròn), 'Câu 6b' (VD – vận dụng tiếp tuyến đường tròn giải bài toán hình học không quen thuộc).",
    ],
    scoringSummaryNote:
      "Tự luận 100% gồm 06 câu lớn (10 ý × 1,0đ = 10,0đ): 10% NB (1,0đ) – 60% TH (6,0đ) – 20% VD (2,0đ) – 10% VDC (1,0đ).",
  },

  // =========================================================================
  // 45. SỞ GD&ĐT TP. HỒ CHÍ MINH — TOÁN LỚP 5 — CUỐI HK1 (PHỤ LỤC 3 - CV 13086)
  // =========================================================================
  {
    id: "prov_hcm_2026_toan5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD TP. HCM 2026-2027] Cuối HK1 - Toán 5 (CV 13086 PL3 • TN 3đ + TL 7đ)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HỒ CHÍ MINH",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 5",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Toán",
    durationMinutes: 40,
    legalBasis:
      "Phụ lục 3 – Công văn 13086/SGDĐT-GDPT của Sở GD&ĐT TP. Hồ Chí Minh (Chuẩn TT 27/2020 & TT 89/2026/TT-BGDĐT)",
    totalQuestionsText:
      "12 ý hỏi / 10,0 điểm (Trắc nghiệm 6 ý = 3,0đ [30%] + Tự luận 6 ý = 7,0đ [70%])",
    levelRatioText:
      "Mức 1: 5,0đ (50%) – Mức 2: 3,0đ (30%) – Mức 3: 2,0đ (20%)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học (CV 13086 PL3): Trắc nghiệm 6 ý (0,5đ/ý = 3,0đ, 100% Mức 1) + Tự luận 6 ý (7,0đ: 2 ý Mức 1 [2,0đ], 2 ý Mức 2 [3,0đ], 2 ý Mức 3 [2,0đ]).",
    defaultExamCodes: ["501", "502", "503", "504"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: Trắc nghiệm (6 ý)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (6 ý • 3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / ý",
        breakdownText: "Mức 1: 6 ý (Số & phép tính: 4 ý = 2,0đ; Hình học & đo lường: 2 ý = 1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần II: Tự luận (6 ý)",
        fullLabel: "PHẦN II. TỰ LUẬN (6 ý • 7,0 điểm – 70%)",
        questionCount: 6,
        itemCount: 6,
        points: 7.0,
        pointPerItemText: "Số & phép tính: 3 ý (4,0đ) | Hình học & đo lường: 3 ý (3,0đ)",
        breakdownText: "Mức 1: 2 ý (2,0đ) + Mức 2: 2 ý (3,0đ) + Mức 3: 2 ý (2,0đ)",
      },
    ],
    units: [
      {
        id: "hcm5_1",
        chapterOrder: 1,
        chapterTitle: "Mạch 1. Số và phép tính (6,0 điểm – 60%)",
        unitTitle: "1.1 Số thập phân và các phép tính với số thập phân",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: { nb: "4 ý (2,0đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 ý (1,0đ)", th: "1 ý (2,0đ)", vd: "1 ý (1,0đ)" },
        boldEssay: true,
        competencyNote: "TN: 4 ý M1 (2,0đ) | TL: 1 ý M1 (1,0đ), 1 ý M2 (2,0đ), 1 ý M3 (1,0đ)",
        specNB:
          "Mức 1: Đọc, viết, so sánh, làm tròn số thập phân; giá trị theo hàng của chữ số; đặt tính rồi tính cộng, trừ, nhân, chia số thập phân (4 TN = 2,0đ; 1 TL = 1,0đ).",
        specTH:
          "Mức 2: Tính giá trị biểu thức số thập phân hoặc tìm thành phần chưa biết, giải bài toán liên quan phép tính số thập phân (1 TL = 2,0đ).",
        specVD:
          "Mức 3: Vận dụng số thập phân giải bài toán thực tiễn nhiều bước hoặc tính nhanh hợp lí (1 TL = 1,0đ).",
      },
      {
        id: "hcm5_2",
        chapterOrder: 2,
        chapterTitle: "Mạch 2. Hình học và đo lường (4,0 điểm – 40%)",
        unitTitle: "2.1 Đơn vị đo diện tích (km², ha); diện tích tam giác, hình thang; chu vi & diện tích hình tròn",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: { nb: "2 ý (1,0đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 ý (1,0đ)", th: "1 ý (1,0đ)", vd: "1 ý (1,0đ)" },
        boldEssay: true,
        competencyNote: "TN: 2 ý M1 (1,0đ) | TL: 1 ý M1 (1,0đ), 1 ý M2 (1,0đ), 1 ý M3 (1,0đ)",
        specNB:
          "Mức 1: Nhận biết và đổi đơn vị đo diện tích ($\\text{km}^2$, $\\text{ha}$, $\\text{m}^2$); nhận biết công thức tính diện tích tam giác, hình thang, chu vi và diện tích hình tròn (2 TN = 1,0đ; 1 TL = 1,0đ).",
        specTH:
          "Mức 2: Tính diện tích hình tam giác, hình thang hoặc chu vi, diện tích hình tròn với số đo thập phân (1 TL = 1,0đ).",
        specVD:
          "Mức 3: Giải bài toán có lời văn thực tế liên quan diện tích mảnh đất (tam giác, hình thang, hình tròn, đổi sang $\\text{ha}$) (1 TL = 1,0đ).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Phụ lục 3 CV 13086/SGDĐT-GDPT TP. Hồ Chí Minh (TT 27/2020 & TT 89/2026)",
      mainTable: {
        title: "MA TRẬN ĐỀ KIỂM TRA CUỐI HK1 — TOÁN LỚP 5 (TP. HỒ CHÍ MINH — 10,0 ĐIỂM)",
        subtitle: "Thời gian: 40 phút • Trắc nghiệm 30% (3,0đ) + Tự luận 70% (7,0đ) • Mức 1 (50%) – Mức 2 (30%) – Mức 3 (20%)",
        rows: [
          {
            unitTitle: "1. Số và phép tính (Số thập phân & các phép tính)",
            countM1: { tn: "4", tl: "1" },
            countM2: { tn: "0", tl: "1" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "4", tl: "3" },
            pointsM1: { tn: "2,0", tl: "1,0" },
            pointsM2: { tn: "0", tl: "2,0" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "2,0", tl: "4,0" },
            rowTotalPointsText: "6,0đ",
            rowTotalPercentText: "60%",
          },
          {
            unitTitle: "2. Hình học và đo lường (km², ha; tam giác, hình thang, hình tròn)",
            countM1: { tn: "2", tl: "1" },
            countM2: { tn: "0", tl: "1" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "2", tl: "3" },
            pointsM1: { tn: "1,0", tl: "1,0" },
            pointsM2: { tn: "0", tl: "1,0" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "1,0", tl: "3,0" },
            rowTotalPointsText: "4,0đ",
            rowTotalPercentText: "40%",
          },
        ],
        footerCounts: {
          m1: { tn: "6", tl: "2" },
          m2: { tn: "0", tl: "2" },
          m3: { tn: "0", tl: "2" },
          total: { tn: "6", tl: "6" },
          totalQuestionsText: "12 ý",
        },
        footerPoints: {
          m1: { tn: "3,0", tl: "2,0" },
          m2: { tn: "0", tl: "3,0" },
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
    },
    promptConstraints: [
      "Tuân thủ Phụ lục 3 CV 13086/SGDĐT-GDPT Sở GD&ĐT TP. Hồ Chí Minh — Toán Lớp 5 Cuối HK1 (40 phút, 10,0 điểm): Phần I Trắc nghiệm 6 ý (mỗi ý 0,5đ = 3,0đ, 100% Mức 1: 4 ý Số thập phân, 2 ý Hình học & đo lường); Phần II Tự luận 6 ý = 7,0đ (Số & phép tính: 1 ý M1 1,0đ, 1 ý M2 2,0đ, 1 ý M3 1,0đ; Hình học & đo lường: 1 ý M1 1,0đ, 1 ý M2 1,0đ, 1 ý M3 1,0đ).",
      "Mảng tf và sa ĐỂ RỖNG []. Mảng mc gồm ĐÚNG 6 câu (C1–C6, 0,5đ/câu). Mảng essay gồm ĐÚNG 6 ý theo đúng điểm (1.0, 2.0, 1.0, 1.0, 1.0, 1.0 — tổng 7.0 điểm).",
    ],
    scoringSummaryNote:
      "TNKQ (6 ý × 0,5đ = 3,0đ) + Tự luận (6 ý = 7,0đ). Tổng 10,0đ (Mức 1: 50% – Mức 2: 30% – Mức 3: 20%).",
  },

  // =========================================================================
  // 46. SỞ GD&ĐT TP. HÀ NỘI — TIẾNG VIỆT LỚP 5 — CUỐI HK1 (PHỤ LỤC I - CV 6950)
  // =========================================================================
  {
    id: "prov_hn_2026_tv5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD Hà Nội 2026-2027] Cuối HK1 - Tiếng Việt 5 (CV 6950 PL I • Đọc 10đ + Viết 10đ: 60 phút)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HÀ NỘI",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TIẾNG VIỆT LỚP 5",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Tiếng Việt",
    durationMinutes: 60,
    legalBasis:
      "Phụ lục I – Công văn 6950/SGDĐT của Sở GD&ĐT TP. Hà Nội (Chuẩn TT 27/2020 & TT 89/2026 • Điểm định kì = (Điểm Đọc + Điểm Viết)/2)",
    totalQuestionsText:
      "Phần Đọc (10,0đ = Đọc thành tiếng & nghe nói 3,0đ + Đọc hiểu & KT Tiếng Việt 7,0đ [25 phút: 9 câu TN+TL]) & Phần Viết (10,0đ [35 phút, chọn 1 trong 2 đề])",
    levelRatioText:
      "Mức 1 (Biết): 50% – Mức 2 (Hiểu): 30% – Mức 3 (Vận dụng): 20%",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học TP. Hà Nội (CV 6950): Đọc thành tiếng & nghe nói tại trường (3,0đ) + Đọc hiểu & KT Tiếng Việt 25 phút (7,0đ: Đọc hiểu 4,0đ + KT Tiếng Việt 3,0đ, gồm 8–10 câu TN+TL) + Viết 35 phút (10,0đ, chọn 1 trong 2 đề viết đoạn/bài văn). Điểm định kì = (Điểm Đọc + Điểm Viết)/2.",
    defaultExamCodes: ["501", "502", "503", "504"],
    parts: [
      {
        key: "mc",
        shortLabel: "Đọc hiểu & KT TV – TN (6 câu)",
        fullLabel: "PHẦN I. ĐỌC HIỂU & KIẾN THỨC TIẾNG VIỆT — TRẮC NGHIỆM (6 câu • 3,5 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.5,
        pointPerItemText: "5 câu × 0,5đ + 1 câu × 1,0đ",
        breakdownText: "Mức 1: 4 câu (2,5đ) + Mức 2: 2 câu (1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Đọc hiểu TL (3 câu) & Viết (1 đề)",
        fullLabel: "PHẦN ĐỌC HIỂU TỰ LUẬN (3 câu • 3,5 điểm) & PHẦN II. KIỂM TRA VIẾT (35 phút • 10,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 13.5,
        pointPerItemText: "3 câu TL Đọc hiểu & KT TV (3,5đ) + 1 bài Viết chọn 1/2 đề (10,0đ)",
        breakdownText: "Đọc hiểu TL: 1 M1 (1,0đ), 1 M2 (1,0đ), 1–2 M3 (1,5đ) | Viết: 10,0đ",
      },
    ],
    units: [
      {
        id: "hn_tv5_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu & Kiến thức Tiếng Việt (7,0 điểm – 25 phút; kết hợp Đọc thành tiếng 3,0đ = 10,0đ)",
        unitTitle: "1.1 Đọc hiểu văn bản (4,0 điểm)",
        percentText: "57%",
        pointsText: "4,0đ",
        mc: { nb: "3 (1,5đ)", th: "1 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "1 (1,0đ)", vd: "1 (1,0đ)" },
        boldEssay: true,
        competencyNote: "Ngữ liệu đọc hiểu ngoài SGK • Tổng 4,0đ (4 TN + 2 TL)",
        specNB:
          "Mức 1: Nhận biết nhân vật, sự việc, chi tiết nổi bật và nội dung chính của văn bản đọc hiểu ngoài SGK (3 TN = 1,5đ).",
        specTH:
          "Mức 2: Hiểu ý nghĩa câu chuyện, tâm trạng nhân vật hoặc chủ đề văn bản (1 TN = 0,5đ; 1 TL = 1,0đ).",
        specVD:
          "Mức 3: Rút ra thông điệp, bài học hoặc bày tỏ suy nghĩ, liên hệ bản thân từ văn bản (1 TL = 1,0đ).",
      },
      {
        id: "hn_tv5_2",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu & Kiến thức Tiếng Việt (7,0 điểm – 25 phút; kết hợp Đọc thành tiếng 3,0đ = 10,0đ)",
        unitTitle: "1.2 Kiến thức Tiếng Việt (3,0 điểm)",
        percentText: "43%",
        pointsText: "3,0đ",
        mc: { nb: "1 (1,0đ)", th: "1 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 (1,0đ)", vd: "1 (0,5đ)" },
        boldEssay: true,
        competencyNote: "Từ đồng nghĩa, từ đa nghĩa, đại từ, kết từ, điệp từ/ngữ • Tổng 3,0đ",
        specNB:
          "Mức 1: Nhận biết từ đồng nghĩa, từ đa nghĩa, đại từ, kết từ, biện pháp tu từ đã học trong HK1 lớp 5 (1 TN = 1,0đ; 1 TL = 1,0đ).",
        specTH:
          "Mức 2: Phân biệt nghĩa gốc – nghĩa chuyển hoặc chọn từ/kết từ phù hợp ngữ cảnh (1 TN = 0,5đ).",
        specVD:
          "Mức 3: Đặt câu vận dụng đại từ/kết từ/từ đa nghĩa hoặc viết câu nêu cảm nhận có sử dụng biện pháp tu từ (1 TL = 0,5đ).",
      },
      {
        id: "hn_tv5_3",
        chapterOrder: 2,
        chapterTitle: "Phần II. Bài kiểm tra Viết (10,0 điểm – 35 phút)",
        unitTitle: "2.1 Viết đoạn văn / bài văn (Học sinh chọn 1 trong 2 đề)",
        percentText: "100%",
        pointsText: "10,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "1 câu chọn 1/2 đề (10,0đ)" },
        boldEssay: true,
        competencyNote: "35 phút • Chọn 1 trong 2 đề viết đoạn văn/bài văn chuẩn chương trình HK1 lớp 5",
        specVD:
          "Viết hoàn chỉnh 01 đoạn văn/bài văn theo đề đã chọn (đúng kiểu bài HK1 lớp 5, bố cục rõ ràng, câu văn sinh động, đúng chính tả, dấu câu) (10,0đ).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Phụ lục I CV 6950/SGDĐT TP. Hà Nội (Điểm định kì = (Điểm Đọc + Điểm Viết)/2)",
      mainTable: {
        title: "BẢNG 1. MA TRẬN ĐỌC HIỂU & KIẾN THỨC TIẾNG VIỆT LỚP 5 — TP. HÀ NỘI (7,0 ĐIỂM / 25 PHÚT)",
        subtitle: "Kết hợp Đọc thành tiếng & nghe nói do trường tổ chức (3,0đ) = 10,0đ Phần Đọc. Tỉ lệ: M1 50% – M2 30% – M3 20%.",
        rows: [
          {
            unitTitle: "1. Đọc hiểu văn bản ngoài SGK (4,0đ)",
            countM1: { tn: "3", tl: "0" },
            countM2: { tn: "1", tl: "1" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "4", tl: "2" },
            pointsM1: { tn: "1,5", tl: "0" },
            pointsM2: { tn: "0,5", tl: "1,0" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "2,0", tl: "2,0" },
            rowTotalPointsText: "4,0đ",
            rowTotalPercentText: "6 câu",
          },
          {
            unitTitle: "2. Kiến thức Tiếng Việt (3,0đ)",
            countM1: { tn: "1", tl: "1" },
            countM2: { tn: "1", tl: "0" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "2", tl: "2" },
            pointsM1: { tn: "1,0", tl: "1,0" },
            pointsM2: { tn: "0,5", tl: "0" },
            pointsM3: { tn: "0", tl: "0,5" },
            pointsTotal: { tn: "1,5", tl: "1,5" },
            rowTotalPointsText: "3,0đ",
            rowTotalPercentText: "4 câu",
          },
        ],
        footerCounts: {
          m1: { tn: "4", tl: "1" },
          m2: { tn: "2", tl: "1" },
          m3: { tn: "0", tl: "2" },
          total: { tn: "6", tl: "4" },
          totalQuestionsText: "10 câu",
        },
        footerPoints: {
          m1: { tn: "2,5", tl: "1,0" },
          m2: { tn: "1,0", tl: "1,0" },
          m3: { tn: "0", tl: "1,5" },
          total: { tn: "3,5", tl: "3,5" },
          totalPointsText: "7,0đ",
        },
        footerPercents: {
          m1Text: "3,5đ (50%)",
          m2Text: "2,0đ (≈30%)",
          m3Text: "1,5đ (≈20%)",
          totalText: "7,0đ (+3,0đ Đọc TT = 10đ)",
        },
      },
      writingTable: {
        title: "BẢNG 2. BÀI KIỂM TRA VIẾT — TIẾNG VIỆT LỚP 5 (35 PHÚT • 10,0 ĐIỂM)",
        subtitle: "Học sinh chọn 01 trong 02 đề viết đoạn văn/bài văn theo chương trình HK1 lớp 5",
        taskTitle: "Viết đoạn văn / bài văn (chọn 1 trong 2 đề mở phù hợp lứa tuổi lớp 5)",
        questionCountText: "01 bài (chọn 1/2 đề)",
        pointsText: "10,0 điểm",
        scopeNote: "Điểm định kì môn Tiếng Việt = (Điểm Đọc + Điểm Viết) / 2 (làm tròn 0,5 thành 1).",
        readingAloudNote: "Đọc thành tiếng & nghe nói (3,0 điểm) do nhà trường tổ chức đánh giá trực tiếp.",
      },
    },
    promptConstraints: [
      "Tuân thủ Phụ lục I CV 6950/SGDĐT TP. Hà Nội — Tiếng Việt Lớp 5 Cuối HK1 (60 phút = Đọc hiểu & KT TV 25 phút [7,0đ] + Viết 35 phút [10,0đ]; kết hợp Đọc thành tiếng 3,0đ tại trường).",
      "Mảng tf và sa ĐỂ RỖNG []. Đặt ngữ liệu đọc hiểu ngoài SGK (khoảng 250–350 chữ, giàu giá trị nhân văn, có tên tác giả/nguồn) ngay đầu câu 1 mảng mc. Mảng mc gồm ĐÚNG 6 câu trắc nghiệm (tổng 3,5đ). Mảng essay gồm ĐÚNG 4 câu (3 câu TL đọc hiểu & KT TV tổng 3,5đ + 1 câu Phần II Kiểm tra Viết 10,0đ đưa ra đủ 2 đề để học sinh chọn 1 trong 2).",
    ],
    scoringSummaryNote:
      "Đọc thành tiếng & nghe nói (3,0đ) + Đọc hiểu & KT Tiếng Việt 25 phút (7,0đ: Đọc hiểu 4,0đ, KT TV 3,0đ) = 10,0đ Đọc; Bài Viết 35 phút = 10,0đ. Điểm định kì = (Điểm Đọc + Điểm Viết)/2.",
  },

  // =========================================================================
  // 47. SỞ GD&ĐT TP. HÀ NỘI — TOÁN LỚP 5 — CUỐI HK1 (PHỤ LỤC I - CV 6950)
  // =========================================================================
  {
    id: "prov_hn_2026_toan5_ck1",
    optionLabel:
      "[Tiểu học • Sở GD Hà Nội 2026-2027] Cuối HK1 - Toán 5 (CV 6950 PL I • TN 4đ + TL 6đ: 40 phút)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HÀ NỘI",
    schoolSubHeader: "TRƯỜNG TIỂU HỌC ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 5",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 5,
    subject: "Toán",
    durationMinutes: 40,
    legalBasis:
      "Phụ lục I – Công văn 6950/SGDĐT của Sở GD&ĐT TP. Hà Nội (Chuẩn TT 27/2020 & TT 89/2026)",
    totalQuestionsText:
      "12 câu/bài / 10,0 điểm (TNKQ 8 câu = 4,0đ [40%] + Tự luận 4 bài = 6,0đ [60%])",
    levelRatioText:
      "Mức 1 (Biết): 50% (5,0đ) – Mức 2 (Hiểu): 30% (3,0đ) – Mức 3 (Vận dụng): 20% (2,0đ)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấp Tiểu học TP. Hà Nội (CV 6950): TNKQ 8 câu × 0,5đ = 4,0đ (40%) + Tự luận 3–4 bài = 6,0đ (60%). Tỉ lệ nhận thức: Mức 1 (50%) – Mức 2 (30%) – Mức 3 (20%).",
    defaultExamCodes: ["505", "506", "507", "508"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: TNKQ (8 câu)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (8 câu • 4,0 điểm – 40%)",
        questionCount: 8,
        itemCount: 8,
        points: 4.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "Mức 1: 6 câu (3,0đ) + Mức 2: 2 câu (1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần II: Tự luận (4 bài)",
        fullLabel: "PHẦN II. TỰ LUẬN (3–4 bài • 6,0 điểm – 60%)",
        questionCount: 4,
        itemCount: 4,
        points: 6.0,
        pointPerItemText: "Bài 1 (2,0đ M1) + Bài 2 (1,0đ M2) + Bài 3 (1,0đ M2) + Bài 4 (2,0đ M3)",
        breakdownText: "Mức 1: 2,0đ + Mức 2: 2,0đ + Mức 3: 2,0đ",
      },
    ],
    units: [
      {
        id: "hn5_1",
        chapterOrder: 1,
        chapterTitle: "Mạch 1. Số và phép tính (6,0 điểm – 60%)",
        unitTitle: "1.1 Phân số, hỗn số, số thập phân và các phép tính",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: { nb: "4 câu (2,0đ)", th: "1 câu (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "Bài 1 (2,0đ)", th: "Bài 2 (0,5đ)", vd: "Bài 4a (1,0đ)" },
        boldEssay: true,
        competencyNote: "Phân số, hỗn số, số thập phân, đặt tính rồi tính, tính nhanh/tìm x",
        specNB:
          "Mức 1: Đọc, viết, so sánh phân số, hỗn số, số thập phân; đặt tính rồi tính 4 phép tính với số thập phân (4 TN = 2,0đ; Bài 1 TL = 2,0đ).",
        specTH:
          "Mức 2: Tính giá trị biểu thức, chuyển đổi hỗn số/phân số thập phân sang số thập phân (1 TN = 0,5đ; Bài 2 TL = 0,5đ).",
        specVD:
          "Mức 3: Vận dụng tính chất phép tính để tính thuận tiện hoặc giải bài toán có lời văn nâng cao về số thập phân (Bài 4a = 1,0đ).",
      },
      {
        id: "hn5_2",
        chapterOrder: 2,
        chapterTitle: "Mạch 2. Hình học và đo lường (4,0 điểm – 40%)",
        unitTitle: "2.1 Đơn vị đo diện tích (ha, km², m²); diện tích tam giác, hình thang; chu vi & diện tích hình tròn",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: { nb: "2 câu (1,0đ)", th: "1 câu (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "Bài 3 (1,5đ)", vd: "Bài 4b (1,0đ)" },
        boldEssay: true,
        competencyNote: "Đổi đơn vị ha, km², m²; diện tích tam giác, hình thang; chu vi & diện tích hình tròn",
        specNB:
          "Mức 1: Nhận biết và đổi đơn vị đo diện tích ($\\text{ha}$, $\\text{km}^2$, $\\text{m}^2$); nhận biết đặc điểm và công thức tam giác, hình thang, hình tròn (2 TN = 1,0đ).",
        specTH:
          "Mức 2: Tính diện tích hình tam giác, hình thang hoặc chu vi, diện tích hình tròn trong bài toán có lời văn (1 TN = 0,5đ; Bài 3 TL = 1,5đ).",
        specVD:
          "Mức 3: Giải bài toán thực tiễn tổng hợp về diện tích đất trồng/hình ghép có đổi đơn vị $\\text{ha}$, $\\text{m}^2$ (Bài 4b = 1,0đ).",
      },
    ],
    primaryMatrix: {
      legalBasisBadge:
        "Chuẩn Tiểu học — Phụ lục I CV 6950/SGDĐT TP. Hà Nội (M1 50% – M2 30% – M3 20%)",
      mainTable: {
        title: "MA TRẬN ĐỀ KIỂM TRA CUỐI HK1 — TOÁN LỚP 5 (TP. HÀ NỘI — 40 PHÚT • 10,0 ĐIỂM)",
        subtitle: "TNKQ 8 câu = 4,0đ (40%) + Tự luận 3–4 bài = 6,0đ (60%)",
        rows: [
          {
            unitTitle: "1. Số và phép tính (Phân số, hỗn số, số thập phân)",
            countM1: { tn: "4", tl: "1" },
            countM2: { tn: "1", tl: "1" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "5", tl: "3" },
            pointsM1: { tn: "2,0", tl: "2,0" },
            pointsM2: { tn: "0,5", tl: "0,5" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "2,5", tl: "3,5" },
            rowTotalPointsText: "6,0đ",
            rowTotalPercentText: "60%",
          },
          {
            unitTitle: "2. Hình học & đo lường (ha, km², m²; tam giác, hình thang, hình tròn)",
            countM1: { tn: "2", tl: "0" },
            countM2: { tn: "1", tl: "1" },
            countM3: { tn: "0", tl: "1" },
            countTotal: { tn: "3", tl: "2" },
            pointsM1: { tn: "1,0", tl: "0" },
            pointsM2: { tn: "0,5", tl: "1,5" },
            pointsM3: { tn: "0", tl: "1,0" },
            pointsTotal: { tn: "1,5", tl: "2,5" },
            rowTotalPointsText: "4,0đ",
            rowTotalPercentText: "40%",
          },
        ],
        footerCounts: {
          m1: { tn: "6", tl: "1" },
          m2: { tn: "2", tl: "2" },
          m3: { tn: "0", tl: "2" },
          total: { tn: "8", tl: "5" },
          totalQuestionsText: "8 TN + 4 bài TL",
        },
        footerPoints: {
          m1: { tn: "3,0", tl: "2,0" },
          m2: { tn: "1,0", tl: "2,0" },
          m3: { tn: "0", tl: "2,0" },
          total: { tn: "4,0", tl: "6,0" },
          totalPointsText: "10,0đ",
        },
        footerPercents: {
          m1Text: "5,0đ (50%)",
          m2Text: "3,0đ (30%)",
          m3Text: "2,0đ (20%)",
          totalText: "10,0đ (100%)",
        },
      },
    },
    promptConstraints: [
      "Tuân thủ Phụ lục I CV 6950/SGDĐT TP. Hà Nội — Toán Lớp 5 Cuối HK1 (40 phút, 10,0 điểm): TNKQ 8 câu × 0,5đ = 4,0đ (6 Mức 1, 2 Mức 2) + Tự luận 4 bài = 6,0đ (Bài 1 đặt tính rồi tính số thập phân 2,0đ M1; Bài 2 đổi đơn vị đo diện tích ha/km²/m² & tính giá trị biểu thức 1,0đ M2; Bài 3 giải toán có lời văn về diện tích tam giác/hình thang/hình tròn 2,0đ [1,0đ M2 + 1,0đ M3]; Bài 4 tính thuận tiện / vận dụng nâng cao số thập phân 1,0đ M3).",
      "Mảng tf và sa ĐỂ RỖNG []. Mảng mc gồm ĐÚNG 8 câu (0,5đ/câu). Mảng essay gồm ĐÚNG 4 bài tổng 6,0 điểm.",
    ],
    scoringSummaryNote:
      "TNKQ (8 câu × 0,5đ = 4,0đ) + Tự luận (4 bài = 6,0đ). Tổng 10,0đ (Mức 1: 50% – Mức 2: 30% – Mức 3: 20%).",
  },

  // =========================================================================
  // 48. SỞ GD&ĐT TP. HÀ NỘI — NGỮ VĂN LỚP 9 — CUỐI HK1 (PHỤ LỤC II - CV 6950)
  // =========================================================================
  {
    id: "prov_hn_2026_van9_ck1",
    optionLabel:
      "[THCS • Sở GD Hà Nội 2026-2027] Cuối HK1 - Ngữ văn 9 (CV 6950 PL II • Đọc hiểu 6đ + Viết 4đ: 90 phút)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HÀ NỘI",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN NGỮ VĂN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Ngữ văn",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục II – Công văn 6950/SGDĐT của Sở GD&ĐT TP. Hà Nội (Tự luận 100% • 20% NB – 40% TH – 40% VD)",
    totalQuestionsText:
      "02 phần (6 câu Tự luận: Đọc hiểu 5 câu = 6,0đ + Viết 1 bài ~400 chữ = 4,0đ) / 10,0 điểm",
    levelRatioText:
      "20% Nhận biết (2,0đ) – 40% Thông hiểu (4,0đ) – 40% Vận dụng (4,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề Tự luận 100% môn Ngữ văn 9 (90 phút): Phần I. Đọc hiểu 6,0đ (5 câu: 2 NB 15%, 2 TH 30%, 1 VD 15%) + Phần II. Viết 4,0đ (bài văn ~400 chữ: 5% NB, 10% TH, 25% VD).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 6 câu",
        fullLabel: "PHẦN I. ĐỌC HIỂU (6,0 điểm – 5 câu) & PHẦN II. VIẾT (4,0 điểm – 1 bài văn ~400 chữ)",
        questionCount: 6,
        itemCount: 6,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 5 câu (6,0đ) + Viết: 1 bài văn ~400 chữ (4,0đ)",
        breakdownText: "NB: 20% (2,0đ) | TH: 40% (4,0đ) | VD: 40% (4,0đ)",
      },
    ],
    units: [
      {
        id: "hn_van9_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (6,0 điểm – 60% • Ngữ liệu ngoài SGK ≤ 700 chữ)",
        unitTitle: "1.1 Đọc hiểu Truyện truyền kì / Thơ song thất lục bát / Truyện thơ Nôm / Nghị luận văn học",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "2 câu (1,5đ – 15%)", th: "2 câu (3,0đ – 30%)", vd: "1 câu (1,5đ – 15%)" },
        boldEssay: true,
        competencyNote: "5 câu ngắn • Ngữ liệu ngoài SGK độ dài ≤ 700 chữ",
        specNB:
          "Nhận biết thể loại, phương thức biểu đạt, đề tài, nhân vật/hình ảnh, chi tiết kì ảo hoặc yếu tố ngôn ngữ trong văn bản đọc hiểu ngoài SGK (2 câu = 1,5đ – 15%).",
        specTH:
          "Phân tích tác dụng biện pháp tu từ, ý nghĩa chi tiết nghệ thuật, tư tưởng chủ đề hoặc thái độ tình cảm của tác giả (2 câu = 3,0đ – 30%).",
        specVD:
          "Rút ra bài học nhận thức, hành động hoặc trình bày quan điểm cá nhân có lí lẽ thuyết phục từ vấn đề đặt ra trong ngữ liệu (1 câu = 1,5đ – 15%).",
      },
      {
        id: "hn_van9_2",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (4,0 điểm – 40% • Bài văn khoảng 400 chữ)",
        unitTitle: "2.1 Viết bài văn nghị luận xã hội hoặc phân tích một tác phẩm văn học (~400 chữ)",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "5% (0,5đ)", th: "10% (1,0đ)", vd: "25% (2,5đ)" },
        boldEssay: true,
        competencyNote: "1 bài văn ~400 chữ • Tích hợp 3 mức độ: 5% NB – 10% TH – 25% VD",
        specNB:
          "Xác định đúng kiểu bài, vấn đề cần nghị luận/phân tích và đảm bảo bố cục 3 phần, dung lượng khoảng 400 chữ (0,5đ – 5%).",
        specTH:
          "Triển khai hệ thống luận điểm rõ ràng, kết hợp lí lẽ và dẫn chứng phù hợp, diễn đạt mạch lạc (1,0đ – 10%).",
        specVD:
          "Lập luận sắc sảo, đánh giá sâu sắc giá trị nội dung – nghệ thuật hoặc liên hệ thực tế sáng tạo, giàu sức thuyết phục (2,5đ – 25%).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết", detailText: "Đọc hiểu: 2 câu (1,5đ – 15%) + Viết: 0,5đ (5%)", pointsText: "2,0đ", percentText: "20%" },
      { levelLabel: "Thông hiểu", detailText: "Đọc hiểu: 2 câu (3,0đ – 30%) + Viết: 1,0đ (10%)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Vận dụng", detailText: "Đọc hiểu: 1 câu (1,5đ – 15%) + Viết: 2,5đ (25%)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Tổng cộng", detailText: "Phần I Đọc hiểu (6,0đ – 5 câu) + Phần II Viết (4,0đ – bài văn ~400 chữ)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Đề kiểm tra Ngữ văn 9 Cuối HK1 chuẩn Phụ lục II CV 6950/SGDĐT TP. Hà Nội (90 phút, Tự luận 100%, 10,0 điểm): 20% NB – 40% TH – 40% VD.",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Mảng essay xuất ĐÚNG 6 phần tử: Câu 1 (NB, 0.75đ – trích đầy đủ ngữ liệu ngoài SGK ≤ 700 chữ thuộc truyện truyền kì/thơ song thất lục bát/truyện thơ Nôm/nghị luận văn học ngay đầu Câu 1), Câu 2 (NB, 0.75đ), Câu 3 (TH, 1.5đ), Câu 4 (TH, 1.5đ), Câu 5 (VD, 1.5đ) và Câu 6 – Phần II. Viết (VD, 4.0đ – viết bài văn khoảng 400 chữ nghị luận xã hội hoặc phân tích tác phẩm văn học). Kèm hướng dẫn chấm chi tiết theo biểu điểm.",
    ],
    scoringSummaryNote:
      "Tự luận 100%: Phần I Đọc hiểu 5 câu (6,0đ: 15% NB, 30% TH, 15% VD) + Phần II Viết bài văn ~400 chữ (4,0đ: 5% NB, 10% TH, 25% VD). Tổng = 10,0đ (20% NB – 40% TH – 40% VD).",
  },

  // =========================================================================
  // 49. SỞ GD&ĐT TP. HÀ NỘI — TOÁN LỚP 9 — CUỐI HK1 (PHỤ LỤC II - CV 6950)
  // =========================================================================
  {
    id: "prov_hn_2026_toan9_ck1",
    optionLabel:
      "[THCS • Sở GD Hà Nội 2026-2027] Cuối HK1 - Toán 9 (CV 6950 PL II • Tự luận 5 Câu lớn: 90 phút)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HÀ NỘI",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục II – Công văn 6950/SGDĐT của Sở GD&ĐT TP. Hà Nội (Tự luận 100% • Cấu trúc 5 Câu lớn chuẩn Hà Nội)",
    totalQuestionsText:
      "05 câu lớn (11 ý Tự luận: Câu I [3 ý], Câu II [2 ý], Câu III [2 ý], Câu IV [3 ý], Câu V [1 ý]) / 10,0 điểm",
    levelRatioText:
      "30% Nhận biết (3,0đ) – 35% Thông hiểu (3,5đ) – 35% Vận dụng (3,5đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề Tự luận 100% (90 phút – 10,0 điểm) theo cấu trúc 05 Câu lớn truyền thống chuẩn Sở GD&ĐT TP. Hà Nội (CV 6950).",
    defaultExamCodes: ["905", "906", "907", "908"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 5 Câu (11 ý)",
        fullLabel: "ĐỀ KIỂM TRA TỰ LUẬN (05 Câu lớn / 11 ý hỏi – 10,0 điểm)",
        questionCount: 5,
        itemCount: 11,
        points: 10.0,
        pointPerItemText: "Câu I (2,0đ) + Câu II (2,5đ) + Câu III (1,5đ) + Câu IV (3,5đ) + Câu V (0,5đ)",
        breakdownText: "Câu I (3 ý) • Câu II (2 ý) • Câu III (2 ý) • Câu IV (3 ý) • Câu V (1 ý)",
      },
    ],
    units: [
      {
        id: "hn9_c1",
        chapterOrder: 1,
        chapterTitle: "Câu I. Căn thức bậc hai và biểu thức chứa căn (2,0 điểm – 20%)",
        unitTitle: "1.1 Tính giá trị biểu thức [NB]; Rút gọn căn bậc hai [TH]; Câu hỏi phụ GTLN/GTNN/nguyên [VD]",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Câu I.1 (0,5đ)", th: "Câu I.2 (1,0đ)", vd: "Câu I.3 (0,5đ)" },
        boldEssay: true,
        competencyNote: "Câu I gồm 3 ý: I.1 (NB 0,5đ), I.2 (TH 1,0đ), I.3 (VD 0,5đ)",
        specNB:
          "Tính giá trị biểu thức chứa căn bậc hai $A$ tại giá trị cho trước của $x$ thỏa mãn điều kiện xác định (Câu I.1 – 0,5đ).",
        specTH:
          "Rút gọn biểu thức đại số chứa căn bậc hai $B$ bằng quy đồng, phân tích nhân tử và hằng đẳng thức (Câu I.2 – 1,0đ).",
        specVD:
          "Giải câu hỏi phụ tìm $x$ nguyên để $P = A \\cdot B$ (hoặc $A : B$) nguyên, so sánh hoặc tìm GTLN/GTNN của biểu thức (Câu I.3 – 0,5đ).",
      },
      {
        id: "hn9_c2",
        chapterOrder: 2,
        chapterTitle: "Câu II. Phương trình, Bất phương trình & Hệ phương trình (2,5 điểm – 25%)",
        unitTitle: "2.1 Giải PT/BPT bậc nhất hoặc PT quy về bậc nhất [TH]; Giải hệ PT hoặc lập PT/HPT [TH]",
        percentText: "25%",
        pointsText: "2,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu II.1 (1,0đ), Câu II.2 (1,5đ)" },
        boldEssay: true,
        competencyNote: "Câu II gồm 2 ý Thông hiểu (II.1: 1,0đ; II.2: 1,5đ)",
        specTH:
          "Giải phương trình/bất phương trình bậc nhất một ẩn hoặc phương trình tích/chứa ẩn ở mẫu quy về bậc nhất (Câu II.1 – 1,0đ); Giải hệ phương trình bậc nhất hai ẩn hoặc giải bài toán thực tế bằng cách lập phương trình/hệ phương trình (Câu II.2 – 1,5đ).",
      },
      {
        id: "hn9_c3",
        chapterOrder: 3,
        chapterTitle: "Câu III. Hình học thực tiễn (1,5 điểm – 15%)",
        unitTitle: "3.1 Ứng dụng Hệ thức lượng / Tỉ số lượng giác góc nhọn / Đường tròn trong thực tế",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Câu III.1 (0,75đ)", vd: "Câu III.2 (0,75đ)" },
        boldEssay: true,
        competencyNote: "Câu III gồm 2 ý thực tiễn: III.1 (NB 0,75đ) + III.2 (VD 0,75đ)",
        specNB:
          "Áp dụng trực tiếp tỉ số lượng giác của góc nhọn hoặc công thức độ dài cung/diện tích hình quạt tròn tính đại lượng thực tế (Câu III.1 – 0,75đ).",
        specVD:
          "Vận dụng hệ thức lượng trong tam giác vuông kết hợp đường tròn giải bài toán thực tiễn nhiều bước (Câu III.2 – 0,75đ).",
      },
      {
        id: "hn9_c4",
        chapterOrder: 4,
        chapterTitle: "Câu IV. Hình học phẳng — Đường tròn (3,5 điểm – 35%)",
        unitTitle: "4.1 Chứng minh 4 điểm thuộc đường tròn [NB]; Tính toán/hệ thức [TH-VD]; Thẳng hàng/đồng quy/cố định/quỹ tích [VD]",
        percentText: "35%",
        pointsText: "3,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Câu IV.1 (1,25đ)", th: "Câu IV.2 (1,25đ)", vd: "Câu IV.3 (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu IV gồm 3 ý: IV.1 (NB 1,25đ), IV.2 (TH-VD 1,25đ), IV.3 (VD 1,0đ)",
        specNB:
          "Vẽ hình chính xác và chứng minh 4 điểm cùng thuộc một đường tròn dựa trên hai tam giác vuông chung cạnh huyền (Câu IV.1 – 1,25đ).",
        specTH:
          "Chứng minh hệ thức độ dài/góc, tiếp tuyến hoặc tính toán dựa vào tam giác đồng dạng và tính chất đường tròn (Câu IV.2 – 1,25đ).",
        specVD:
          "Chứng minh 3 điểm thẳng hàng, 3 đường thẳng đồng quy, điểm cố định, đường thẳng đi qua điểm cố định hoặc quỹ tích (Câu IV.3 – 1,0đ).",
      },
      {
        id: "hn9_c5",
        chapterOrder: 5,
        chapterTitle: "Câu V. Bất đẳng thức / Cực trị tổng hợp (0,5 điểm – 5%)",
        unitTitle: "5.1 Bất đẳng thức, tìm GTLN/GTNN tổng hợp (Phân loại học sinh giỏi)",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu V (0,5đ)" },
        boldEssay: true,
        competencyNote: "Câu V — 1 ý Vận dụng phân loại (0,5đ)",
        specVD:
          "Vận dụng bất đẳng thức AM-GM (Cô-si), biến đổi đại số hoặc bài toán tối ưu thực tiễn để tìm GTLN/GTNN (Câu V – 0,5đ).",
      },
    ],
    promptConstraints: [
      "Đề kiểm tra Toán 9 Cuối HK1 chuẩn Phụ lục II CV 6950/SGDĐT TP. Hà Nội (90 phút, Tự luận 100%, 10,0 điểm) theo đúng cấu trúc 5 Câu lớn / 11 ý.",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Mảng essay xuất ĐÚNG 11 phần tử với codeLabel và điểm chính xác (tổng 10,0đ): 'Câu I.1' (NB, 0.5đ), 'Câu I.2' (TH, 1.0đ), 'Câu I.3' (VD, 0.5đ), 'Câu II.1' (TH, 1.0đ), 'Câu II.2' (TH, 1.5đ), 'Câu III.1' (NB, 0.75đ), 'Câu III.2' (VD, 0.75đ), 'Câu IV.1' (NB, 1.25đ), 'Câu IV.2' (TH, 1.25đ), 'Câu IV.3' (VD, 1.0đ), 'Câu V' (VD, 0.5đ).",
    ],
    scoringSummaryNote:
      "Tự luận 100% gồm 5 Câu lớn (11 ý = 10,0đ): Câu I (2,0đ) + Câu II (2,5đ) + Câu III (1,5đ) + Câu IV (3,5đ) + Câu V (0,5đ).",
  },

  // =========================================================================
  // 50. SỞ GD&ĐT TP. HÀ NỘI — NGỮ VĂN LỚP 12 — CUỐI HK1 (PHỤ LỤC III-A - CV 6950)
  // =========================================================================
  {
    id: "prov_hn_2026_van12_ck1",
    optionLabel:
      "[THPT • Sở GD Hà Nội 2026-2027] Cuối HK1 - Ngữ văn 12 (CV 6950 PL III-A • Đọc hiểu 4đ + Viết 6đ: 90 phút)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HÀ NỘI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN NGỮ VĂN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Ngữ văn",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục III-A – Công văn 6950/SGDĐT của Sở GD&ĐT TP. Hà Nội (Tự luận 100% • 20% NB – 40% TH – 40% VD)",
    totalQuestionsText:
      "02 phần (6 câu Tự luận: Đọc hiểu 5 câu = 4,0đ + Viết 1 bài văn ~600 chữ = 6,0đ) / 10,0 điểm",
    levelRatioText:
      "20% Nhận biết (2,0đ) – 40% Thông hiểu (4,0đ) – 40% Vận dụng (4,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề Tự luận 100% Ngữ văn 12 (90 phút): Phần I. Đọc hiểu 4,0đ (5 câu: 2 NB 10%, 2 TH 20%, 1 VD 10%) + Phần II. Viết 6,0đ (bài văn ~600 chữ: 10% NB, 20% TH, 30% VD).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 6 câu",
        fullLabel: "PHẦN I. ĐỌC HIỂU (4,0 điểm – 5 câu) & PHẦN II. VIẾT (6,0 điểm – 1 bài văn ~600 chữ)",
        questionCount: 6,
        itemCount: 6,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 5 câu (4,0đ) + Viết: 1 bài văn ~600 chữ (6,0đ)",
        breakdownText: "NB: 20% (2,0đ) | TH: 40% (4,0đ) | VD: 40% (4,0đ)",
      },
    ],
    units: [
      {
        id: "hn_van12_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (4,0 điểm – 40% • Ngữ liệu ngoài SGK ≤ 1000 chữ)",
        unitTitle: "1.1 Đọc hiểu Tiểu thuyết / Thơ / Truyện truyền kì / Truyện ngắn / Nghị luận xã hội",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "2 câu (1,0đ – 10%)", th: "2 câu (2,0đ – 20%)", vd: "1 câu (1,0đ – 10%)" },
        boldEssay: true,
        competencyNote: "5 câu ngắn • Ngữ liệu ngoài SGK độ dài ≤ 1000 chữ",
        specNB:
          "Nhận biết ngôi kể, điểm nhìn, thể thơ, phương thức biểu đạt, đề tài, chi tiết hoặc thủ pháp nghệ thuật đặc trưng của văn bản ngoài SGK (2 câu = 1,0đ – 10%).",
        specTH:
          "Phân tích giá trị biểu đạt của hình ảnh/ngôn từ/biện pháp tu từ, thông điệp tư tưởng và phong cách nghệ thuật của tác giả (2 câu = 2,0đ – 20%).",
        specVD:
          "Đánh giá ý nghĩa văn bản đối với đời sống đương đại hoặc trình bày quan điểm cá nhân sắc sảo, có dẫn chứng thực tế (1 câu = 1,0đ – 10%).",
      },
      {
        id: "hn_van12_2",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (6,0 điểm – 60% • Bài văn khoảng 600 chữ)",
        unitTitle: "2.1 Viết bài văn (~600 chữ) so sánh/đánh giá hai tác phẩm văn học hoặc nghị luận xã hội về tuổi trẻ",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "10% (1,0đ)", th: "20% (2,0đ)", vd: "30% (3,0đ)" },
        boldEssay: true,
        competencyNote: "1 bài văn ~600 chữ • Tích hợp 3 mức độ: 10% NB – 20% TH – 30% VD",
        specNB:
          "Xác định đúng yêu cầu đề, cấu trúc bài văn nghị luận và giới thiệu chính xác vấn đề/hai tác phẩm cần so sánh, dung lượng ~600 chữ (1,0đ – 10%).",
        specTH:
          "Triển khai luận điểm chặt chẽ, làm rõ điểm tương đồng – khác biệt hoặc phân tích đa chiều vấn đề nghị luận về tuổi trẻ (2,0đ – 20%).",
        specVD:
          "Đánh giá sâu sắc giá trị tư tưởng – thẩm mĩ, lập luận độc đáo, sáng tạo và liên hệ thực tiễn giàu sức thuyết phục (3,0đ – 30%).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết", detailText: "Đọc hiểu: 2 câu (1,0đ – 10%) + Viết: 1,0đ (10%)", pointsText: "2,0đ", percentText: "20%" },
      { levelLabel: "Thông hiểu", detailText: "Đọc hiểu: 2 câu (2,0đ – 20%) + Viết: 2,0đ (20%)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Vận dụng", detailText: "Đọc hiểu: 1 câu (1,0đ – 10%) + Viết: 3,0đ (30%)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Tổng cộng", detailText: "Phần I Đọc hiểu (4,0đ – 5 câu) + Phần II Viết (6,0đ – bài văn ~600 chữ)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Đề kiểm tra Ngữ văn 12 Cuối HK1 chuẩn Phụ lục III-A CV 6950/SGDĐT TP. Hà Nội (90 phút, Tự luận 100%, 10,0 điểm): 20% NB – 40% TH – 40% VD.",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Mảng essay xuất ĐÚNG 6 phần tử: Câu 1 (NB, 0.5đ – trích đầy đủ ngữ liệu ngoài SGK ≤ 1000 chữ thuộc tiểu thuyết/thơ/truyện truyền kì/truyện ngắn/nghị luận xã hội ngay đầu Câu 1), Câu 2 (NB, 0.5đ), Câu 3 (TH, 1.0đ), Câu 4 (TH, 1.0đ), Câu 5 (VD, 1.0đ) và Câu 6 – Phần II. Viết (VD, 6.0đ – bài văn khoảng 600 chữ so sánh/đánh giá hai tác phẩm văn học hoặc nghị luận xã hội về tuổi trẻ). Kèm hướng dẫn chấm chi tiết theo biểu điểm.",
    ],
    scoringSummaryNote:
      "Tự luận 100%: Phần I Đọc hiểu 5 câu (4,0đ: 10% NB, 20% TH, 10% VD) + Phần II Viết bài văn ~600 chữ (6,0đ: 10% NB, 20% TH, 30% VD). Tổng = 10,0đ (20% NB – 40% TH – 40% VD).",
  },
];
