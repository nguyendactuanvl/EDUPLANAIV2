// ============================================================================
// ĐỢT 11: MẪU 33 (TOÁN 12 — 2026–2027)
// - Mẫu 33: Sở GD&ĐT Tây Ninh — Cuối Kỳ 1 Toán 12 (4 phần • Quy tắc tùy chọn 1*, 1**, 1***)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–10
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH11: ProvincialExamTemplate[] = [
  // =========================================================================
  // 33. SỞ GD&ĐT TÂY NINH — TOÁN 12 — CUỐI KỲ 1 (2026–2027)
  // =========================================================================
  {
    id: "prov_tn_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Tây Ninh 2026-2027] Cuối HK1 - Toán 12 (4 phần: 70% TNKQ - 30% TL • Tùy chọn 1*, 1**, 1***)",
    provinceShort: "Tỉnh Tây Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TÂY NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận chuẩn Sở GD&ĐT Tây Ninh năm học 2026–2027 (Cấu trúc 4 phần: 70% TNKQ – 30% Tự luận • Quy tắc lựa chọn 1*, 1**, 1***)",
    totalQuestionsText:
      "20–21 câu (24–25 lệnh hỏi) / 10,0 điểm: P.I 12 NLC (3,0đ) + P.II 2 Đ/S [8 ý] (2,0đ) + P.III 4 TLN (2,0đ) + P.IV 2–3 Tự luận (3,0đ)",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (TN Đúng – Sai): 2 câu (8 ý) = 2,0 điểm (20%), chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ); mỗi câu gồm 2 ý Biết (a, b) và 2 ý Hiểu (c, d).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (100% mức Biết)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 2 Đ/S (8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "4 ý Biết (1,0đ) + 4 ý Hiểu (1,0đ)",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 4 TLN",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (2,0 điểm – 20%)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 Hiểu (1,0đ) + 2 VD [chọn 2/3 chương 1*] (1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 2–3 Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 3,
        points: 3.0,
        pointPerItemText: "1 câu Hiểu (1,0đ) + 1–2 câu VD (2,0đ)",
        breakdownText: "1 Hiểu [chọn 1/2 chương 1**] (1,0đ) + 1–2 VD [chọn 1/2 chương 1***] (2,0đ)",
      },
    ],
    units: [
      // =====================================================================
      // CHƯƠNG I (50% - 5,0 điểm)
      // =====================================================================
      {
        id: "tn12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (50% – 5,0đ)",
        unitTitle: "1.1 Tính đơn điệu và cực trị của hàm số",
        percentText: "50%",
        pointsText: "5,0đ",
        mc: { nb: "2" },
        tf: { nb: "2 (a, b)", th: "2 (c, d)" },
        sa: { th: "1", vd: "1*" },
        essay: { th: "1**", vd: "1***" },
        boldEssay: true,
        tfRowSpan: 4,
        saRowSpan: 4,
        essayRowSpan: 4,
        percentRowSpan: 4,
        competencyNote:
          "Chương I: 6 NLC Biết + 1 câu Đ/S (2 Biết a,b; 2 Hiểu c,d) + TLN (1 Hiểu, 1* VD) + TL (1** Hiểu, 1*** VD).",
        specNB:
          "Nhận biết khoảng đồng biến, nghịch biến và điểm cực trị, giá trị cực trị của hàm số thông qua bảng biến thiên, đồ thị hoặc biểu thức đạo hàm (2 câu NLC; kết hợp ý a, b câu Đ/S).",
        specTH:
          "Xét tính đơn điệu, tìm cực trị hàm số bậc ba/phân thức, kết hợp giải quyết ý c, d câu Đ/S, 1 câu TLN mức Hiểu và tùy chọn 1** câu Tự luận mức Hiểu (1,0đ).",
        specVD:
          "Vận dụng tính đơn điệu, cực trị và đạo hàm giải bài toán tham số hoặc bài toán tối ưu thực tiễn (tùy chọn 1* TLN VD và/hoặc 1*** Tự luận VD 2,0đ).",
      },
      {
        id: "tn12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (50% – 5,0đ)",
        unitTitle: "1.2 Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "50%",
        mc: { nb: "2" },
        tf: {},
        sa: {},
        essay: {},
        tfMergedSkip: true,
        saMergedSkip: true,
        essayMergedSkip: true,
        percentMergedSkip: true,
        specNB:
          "Nhận biết GTLN, GTNN của hàm số trên một đoạn hoặc khoảng cho trước qua bảng biến thiên hoặc đồ thị (2 câu NLC).",
        specTH:
          "Tìm GTLN, GTNN của hàm số trên đoạn $[a; b]$ phục vụ các ý Đ/S, TLN và Tự luận của Chương I.",
      },
      {
        id: "tn12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (50% – 5,0đ)",
        unitTitle: "1.3 Đường tiệm cận của đồ thị hàm số",
        percentText: "50%",
        mc: { nb: "1" },
        tf: {},
        sa: {},
        essay: {},
        tfMergedSkip: true,
        saMergedSkip: true,
        essayMergedSkip: true,
        percentMergedSkip: true,
        specNB:
          "Nhận biết đường tiệm cận đứng, tiệm cận ngang, tiệm cận xiên của đồ thị hàm số từ giới hạn, bảng biến thiên hoặc đồ thị (1 câu NLC).",
      },
      {
        id: "tn12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (50% – 5,0đ)",
        unitTitle: "1.4 Khảo sát, vẽ đồ thị & Ứng dụng thực tiễn",
        percentText: "50%",
        mc: { nb: "1" },
        tf: {},
        sa: {},
        essay: {},
        tfMergedSkip: true,
        saMergedSkip: true,
        essayMergedSkip: true,
        percentMergedSkip: true,
        specNB:
          "Nhận diện dạng đồ thị hàm bậc ba, phân thức bậc nhất/bậc nhất, bậc hai/bậc nhất (1 câu NLC).",
        specVD:
          "Mô hình hóa và dùng đạo hàm giải quyết bài toán tối ưu thực tiễn (kinh tế, hình học, sản xuất) cho câu TLN 1* hoặc Tự luận 1*** nếu được chọn.",
      },

      // =====================================================================
      // CHƯƠNG II (40% - 4,0 điểm)
      // =====================================================================
      {
        id: "tn12_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ tọa độ trong không gian (40% – 4,0đ)",
        unitTitle: "2.1 Vectơ trong không gian",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: { nb: "2" },
        tf: { nb: "2 (a, b)", th: "2 (c, d)" },
        sa: { th: "1", vd: "1*" },
        essay: { th: "1**", vd: "1***" },
        boldEssay: true,
        tfRowSpan: 2,
        saRowSpan: 2,
        essayRowSpan: 2,
        percentRowSpan: 2,
        competencyNote:
          "Chương II: 4 NLC Biết + 1 câu Đ/S (2 Biết a,b; 2 Hiểu c,d) + TLN (1 Hiểu, 1* VD) + TL (1** Hiểu, 1*** VD).",
        specNB:
          "Nhận biết vectơ cùng phương, cùng hướng, quy tắc ba điểm, quy tắc hình hộp, góc giữa hai vectơ và tích vô hướng trong không gian (2 câu NLC; kết hợp ý a, b câu Đ/S).",
        specTH:
          "Tính tích vô hướng, độ dài, góc, chứng minh hoặc thiết lập hệ thức vectơ trong không gian (ý c, d câu Đ/S, 1 câu TLN Hiểu và tùy chọn 1** Tự luận Hiểu 1,0đ).",
        specVD:
          "Vận dụng vectơ và tọa độ $Oxyz$ giải bài toán thực tiễn về lực, chuyển động, định vị, khoảng cách trong không gian (tùy chọn 1* TLN VD và/hoặc 1*** Tự luận VD 2,0đ).",
      },
      {
        id: "tn12_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ tọa độ trong không gian (40% – 4,0đ)",
        unitTitle: "2.2 Hệ trục tọa độ và biểu thức tọa độ các phép toán vectơ",
        percentText: "40%",
        mc: { nb: "2" },
        tf: {},
        sa: {},
        essay: {},
        tfMergedSkip: true,
        saMergedSkip: true,
        essayMergedSkip: true,
        percentMergedSkip: true,
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ, hình chiếu, tọa độ tổng/hiệu/tích một số với vectơ và tích vô hướng trong $Oxyz$ (2 câu NLC).",
        specTH:
          "Tìm tọa độ trung điểm, trọng tâm, tính độ dài đoạn thẳng, góc giữa hai vectơ trong hệ trục $Oxyz$.",
      },

      // =====================================================================
      // CHƯƠNG III (10% - 1,0 điểm)
      // =====================================================================
      {
        id: "tn12_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (10% – 1,0đ)",
        unitTitle: "3.1 Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "1" },
        tf: {},
        sa: { vd: "1*" },
        essay: {},
        saRowSpan: 2,
        percentRowSpan: 2,
        competencyNote:
          "Chương III: 2 NLC Biết + TLN (1* VD tùy chọn); Không có Đ/S và Tự luận.",
        specNB:
          "Nhận biết khái niệm, công thức khoảng biến thiên $R$ và khoảng tứ phân vị $\\Delta_Q$ của mẫu số liệu ghép nhóm (1 câu NLC).",
        specVD:
          "Tính và vận dụng khoảng tứ phân vị / phương sai / độ lệch chuẩn so sánh mức độ phân tán trong bài toán thống kê thực tiễn (tùy chọn 1* TLN VD).",
      },
      {
        id: "tn12_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (10% – 1,0đ)",
        unitTitle: "3.2 Phương sai và độ lệch chuẩn",
        percentText: "10%",
        mc: { nb: "1" },
        tf: {},
        sa: {},
        essay: {},
        saMergedSkip: true,
        percentMergedSkip: true,
        specNB:
          "Nhận biết công thức, ý nghĩa phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (1 câu NLC).",
      },
    ],
    selectionNotes: {
      title: "GHI CHÚ LỰA CHỌN CÂU HỎI HK1 — SỞ GD&ĐT TÂY NINH (BẮT BUỘC)",
      items: [
        {
          symbol: "1*",
          rule: "Phần Trả lời ngắn – mức Vận dụng (0,5đ/câu): Chỉ chọn đúng 2 chủ đề trong 3 chủ đề (Chương I, Chương II, Chương III), mỗi chủ đề được chọn có 1 câu VD → tổng cộng đúng 2 câu TLN mức VD (1,0 điểm).",
        },
        {
          symbol: "1**",
          rule: "Phần Tự luận – mức Hiểu (1,0đ): Chỉ chọn đúng 1 chủ đề trong 2 chủ đề (Chương I hoặc Chương II) để đặt 1 câu Tự luận mức Hiểu (1,0 điểm).",
        },
        {
          symbol: "1***",
          rule: "Phần Tự luận – mức Vận dụng (2,0đ): Chỉ chọn đúng 1 chủ đề trong 2 chủ đề (Chương I hoặc Chương II) để đặt 1 đến 2 câu Tự luận mức Vận dụng (tổng 2,0 điểm).",
        },
      ],
    },
    optionalSelectionRules: {
      star1Chapters: [
        { key: "ch1", label: "Chương I (Ứng dụng đạo hàm)" },
        { key: "ch2", label: "Chương II (Vectơ & Oxyz)" },
        { key: "ch3", label: "Chương III (MSL ghép nhóm)" },
      ],
      star1PickCount: 2,
      star2Chapters: [
        { key: "ch1", label: "Chương I (Ứng dụng đạo hàm)" },
        { key: "ch2", label: "Chương II (Vectơ & Oxyz)" },
      ],
      star3Chapters: [
        { key: "ch1", label: "Chương I (Ứng dụng đạo hàm)" },
        { key: "ch2", label: "Chương II (Vectơ & Oxyz)" },
      ],
      // Mặc định khớp chính xác tỉ trọng 50% (5,0đ) – 40% (4,0đ) – 10% (1,0đ):
      // Ch1: 6 NLC (1,5) + 1 Đ/S (1,0) + 1 TLN TH (0,5) + 1*** TL VD (2,0) = 5,0đ (50%)
      // Ch2: 4 NLC (1,0) + 1 Đ/S (1,0) + 1 TLN TH (0,5) + 1* TLN VD (0,5) + 1** TL TH (1,0) = 4,0đ (40%)
      // Ch3: 2 NLC (0,5) + 1* TLN VD (0,5) = 1,0đ (10%)
      defaultSelection: {
        star1: ["ch2", "ch3"],
        star2: "ch2",
        star3: "ch1",
        star3EssayCount: 2,
      },
    },
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "12 câu Phần I (3,0đ) + 4 ý Phần II (1,0đ) + 0 TLN + 0 Tự luận",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "0 Phần I + 4 ý Phần II (1,0đ) + 2 câu Phần III (1,0đ) + 1 câu Tự luận 1** (1,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "0 Phần I + 0 Phần II + 2 câu Phần III 1* (1,0đ) + 1–2 câu Tự luận 1*** (2,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "20–21 câu (24–25 lệnh): 12 NLC + 2 Đ/S [8 ý] + 4 TLN + 2–3 Tự luận",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Cấu trúc 4 phần chuẩn Sở GD&ĐT Tây Ninh (Tổng 10,0 điểm): Phần I 12 câu NLC (100% mức Biết = 3,0đ); Phần II 2 câu Đúng/Sai [8 ý] (4 ý Biết + 4 ý Hiểu = 2,0đ); Phần III 4 câu Trả lời ngắn (2 câu Hiểu + 2 câu VD = 2,0đ); Phần IV 2–3 câu Tự luận (1 câu Hiểu 1,0đ + 1–2 câu VD tổng 2,0đ = 3,0đ).",
      "Tỉ lệ mức độ nhận thức bắt buộc: 40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ).",
      "Phân bổ Phần I (12 NLC mức Biết): Chương I đúng 6 câu (2 câu Tính đơn điệu & cực trị, 2 câu GTLN–GTNN, 1 câu Đường tiệm cận, 1 câu Khảo sát/đồ thị & ứng dụng); Chương II đúng 4 câu (2 câu Vectơ trong không gian, 2 câu Hệ trục & biểu thức tọa độ); Chương III đúng 2 câu (1 câu Khoảng biến thiên/khoảng tứ phân vị, 1 câu Phương sai/độ lệch chuẩn).",
      "Phân bổ Phần II (2 câu Đ/S = 8 ý): Câu 1 thuộc Chương I (ý a, b mức Biết; ý c, d mức Hiểu); Câu 2 thuộc Chương II (ý a, b mức Biết; ý c, d mức Hiểu); Chương III KHÔNG có câu Đ/S.",
      "Phân bổ Phần III (4 câu TLN): Luôn có 1 câu Hiểu Chương I + 1 câu Hiểu Chương II, và ĐÚNG 2 câu VD (1*) thuộc đúng 2 chương đã được chọn bên dưới.",
      "Phân bổ Phần IV (Tự luận = 3,0đ): ĐÚNG 1 câu Hiểu (1,0đ – 1**) thuộc chương đã chọn và ĐÚNG 1 hoặc 2 câu VD (tổng 2,0đ – 1***) thuộc chương đã chọn theo cấu hình chốt điểm bên dưới.",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm: Phần I (12 × 0,25đ = 3,0đ) + Phần II (2 câu × 1,0đ bậc thang = 2,0đ) + Phần III (4 × 0,5đ = 2,0đ) + Phần IV Tự luận (1 câu Hiểu 1,0đ + 1–2 câu VD 2,0đ = 3,0đ). Tỉ lệ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },
];
