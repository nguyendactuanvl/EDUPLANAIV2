// ============================================================================
// ĐỢT 32: SỞ GD&ĐT TP. ĐÀ NẴNG – KÌ THI CHỌN HSG CẤP THÀNH PHỐ
// MÔN TOÁN LỚP 9 (NĂM HỌC 2026 – 2027)
// Theo Công văn số 7418/SGDĐT-GDTrH&HSSV ngày 29/12/2026
// Tự luận 100% | 150 phút | Thang 10,0đ | 05 Câu (Câu 5 có thể tách thành 02 câu)
// 30% NB–TH (5% NB + 25% TH) – 70% VD | Số & ĐS 50% – HH & ĐL 35% – TK & XS 15%
// Năng lực: TD 30% – MH 25% – GQ 45%
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH32_DN_HSG9: ProvincialExamTemplate[] = [
  {
    id: "prov_dng_2026_toan9_hsg",
    optionLabel:
      "[HSG TP • Đà Nẵng 2026-2027 • CV 7418] Toán 9 – Thi Học sinh giỏi (150 phút • Tự luận 100% • 5 Câu • 30% NB-TH / 70% VD)",
    provinceShort: "TP. Đà Nẵng",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ ĐÀ NẴNG",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI CẤP THÀNH PHỐ LỚP 9",
    examTitle: "CHỌN HỌC SINH GIỎI CẤP THÀNH PHỐ – MÔN TOÁN LỚP 9",
    semesterLabel: "Thi Học sinh giỏi (HSG)",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 150,
    totalPoints: 10,
    category: "regular",
    legalBasis:
      "Công văn số 7418/SGDĐT-GDTrH&HSSV ngày 29/12/2026 của Sở GD&ĐT TP. Đà Nẵng — Cấu trúc đề thi Kì thi chọn Học sinh giỏi cấp Thành phố môn Toán lớp 9 năm học 2026–2027 (Chương trình GDPT 2018)",
    totalQuestionsText:
      "05 Câu lớn Tự luận 100% (11 ý hỏi; Câu 5 có thể tách thành 02 câu) / 10,0 điểm",
    levelRatioText:
      "30% Nhận biết & Thông hiểu (5% NB = 0,5đ + 25% TH = 2,5đ) – 70% Vận dụng (7,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    hasCompetencyCodes: true,
    tfScoringRule:
      "Tự luận 100% (150 phút, thang điểm 10,0đ). Theo Mạch nội dung: Số & Đại số 50% (7,5% TH + 42,5% VD) | Hình học & Đo lường 35% (5% NB + 10% TH + 20% VD) | Thống kê & Xác suất 15% (7,5% TH + 7,5% VD). Theo Năng lực: TD 30% | MH 25% | GQ 45%.",
    defaultExamCodes: ["HSG9-DN01", "HSG9-DN02", "HSG9-DN03", "HSG9-DN04"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 05 Câu (11 ý)",
        fullLabel:
          "ĐỀ THI CHỌN HSG CẤP THÀNH PHỐ — TỰ LUẬN 100% (05 Câu lớn / 11 ý hỏi – 10,0 điểm; Câu 5 có thể tách thành 02 câu)",
        questionCount: 5,
        itemCount: 11,
        points: 10.0,
        pointPerItemText:
          "Câu 1 (1,5đ) • Câu 2 (1,5đ) • Câu 3 (2,0đ) • Câu 4 (1,5đ) • Câu 5 (3,5đ)",
        breakdownText: "5% NB (0,5đ) + 25% TH (2,5đ) + 70% VD (7,0đ)",
      },
    ],
    units: [
      {
        id: "dng_hsg9_2026_c1",
        chapterOrder: 1,
        chapterTitle: "Câu 1 (1,5 điểm) – Số và Đại số: Biểu thức đại số chứa căn thức",
        unitTitle:
          "a) Biến đổi, rút gọn biểu thức đại số chứa căn thức; b) Giá trị biểu thức có điều kiện ràng buộc",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 1a (0,75đ – 7,5%)", vd: "Câu 1b (0,75đ – 7,5%)" },
        boldEssay: true,
        competencyNote: "Số và Đại số • Giải quyết vấn đề toán học (GQ – 15%)",
        competencyCells: {
          gq: { th: "1a (0,75đ)", vd: "1b (0,75đ)" },
          commandsText: "2 ý (1,5đ)",
        },
        specTH:
          "Câu 1a (0,75đ – 7,5%): Biến đổi, trục căn thức ở mẫu, quy đồng và rút gọn biểu thức đại số chứa căn thức bậc hai/bậc ba (nêu đầy đủ điều kiện xác định nếu đề yêu cầu).",
        specVD:
          "Câu 1b (0,75đ – 7,5%): Giải bài toán liên quan đến giá trị của biểu thức đại số có điều kiện ràng buộc cho trước (tìm giá trị biểu thức, tìm biến nguyên, chứng minh hằng đẳng thức/so sánh/cực trị cơ bản).",
      },
      {
        id: "dng_hsg9_2026_c2",
        chapterOrder: 2,
        chapterTitle: "Câu 2 (1,5 điểm) – Thống kê và Xác suất",
        unitTitle:
          "a) Xác định số kết quả thuận lợi, số kết quả có thể; b) Tính xác suất của biến cố bằng phép kiểm đếm",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 2a (0,75đ – 7,5%)", vd: "Câu 2b (0,75đ – 7,5%)" },
        boldEssay: true,
        competencyNote: "Thống kê và Xác suất (15%) • Mô hình hóa toán học (MH – 15%)",
        competencyCells: {
          mh: { th: "2a (0,75đ)", vd: "2b (0,75đ)" },
          commandsText: "2 ý (1,5đ)",
        },
        specTH:
          "Câu 2a (0,75đ – 7,5%): Mô tả không gian mẫu, xác định số kết quả thuận lợi và số kết quả có thể của một biến cố ngẫu nhiên trong tình huống thực tiễn/rút thẻ/gieo xúc xắc/chọn số.",
        specVD:
          "Câu 2b (0,75đ – 7,5%): Tính xác suất của biến cố phức hợp hơn bằng cách kiểm đếm có hệ thống số kết quả có thể và số kết quả thuận lợi trong mô hình xác suất đơn giản (gắn điều kiện chia hết, tổng, tích, số nguyên tố...).",
      },
      {
        id: "dng_hsg9_2026_c3",
        chapterOrder: 3,
        chapterTitle: "Câu 3 (2,0 điểm) – Số và Đại số: Phương trình, BĐT & Bài toán thực tế",
        unitTitle:
          "a) PT bậc cao (3, 4) / chứa ẩn ở mẫu / vô tỉ hoặc chứng minh BĐT (2–3 ẩn); b) Lập HPT / BPT bậc nhất một ẩn thực tế",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu 3a (1,0đ – 10%), Câu 3b (1,0đ – 10%)" },
        boldEssay: true,
        competencyNote: "Số và Đại số • 3a: GQ (10%) | 3b: MH (10%)",
        competencyCells: {
          gq: { vd: "3a (1,0đ)" },
          mh: { vd: "3b (1,0đ)" },
          commandsText: "2 ý (2,0đ)",
        },
        specVD:
          "Câu 3a (1,0đ – 10%): Giải phương trình đa thức bậc cao (bậc 3 hoặc bậc 4); phương trình chứa ẩn ở mẫu; phương trình vô tỉ (nhân liên hợp, đặt ẩn phụ, đánh giá) hoặc chứng minh bất đẳng thức (hai hoặc ba ẩn). Câu 3b (1,0đ – 10%): Giải bài toán bằng cách lập hệ phương trình hoặc bài toán đưa về bất phương trình bậc nhất một ẩn gắn liền với thực tế (chuyển động, năng suất, kinh tế, mua bán, pha trộn...).",
      },
      {
        id: "dng_hsg9_2026_c4",
        chapterOrder: 4,
        chapterTitle: "Câu 4 (1,5 điểm) – Số và Đại số: Hàm số – Viète & Số học",
        unitTitle:
          "a) Đồ thị y = ax + b, y = ax², PT bậc hai, định lí Viète; b) Số học (chia hết, SNT, chính phương, ước – bội, PT nghiệm nguyên)",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu 4a (0,75đ – 7,5%), Câu 4b (0,75đ – 7,5%)" },
        boldEssay: true,
        competencyNote: "Số và Đại số • 4a: GQ (7,5%) | 4b: TD (7,5%)",
        competencyCells: {
          gq: { vd: "4a (0,75đ)" },
          td: { vd: "4b (0,75đ)" },
          commandsText: "2 ý (1,5đ)",
        },
        specVD:
          "Câu 4a (0,75đ – 7,5%): Các bài toán liên quan đến đồ thị hàm số $y = ax + b \\ (a \\ne 0)$, $y = ax^2 \\ (a \\ne 0)$ (sự tương giao, khoảng cách, diện tích tam giác...); phương trình bậc hai một ẩn; định lí Viète và ứng dụng. Câu 4b (0,75đ – 7,5%): Bài toán về số học: quan hệ chia hết, số nguyên tố, số chính phương, bội và ước số, phương trình nghiệm nguyên.",
      },
      {
        id: "dng_hsg9_2026_c5",
        chapterOrder: 5,
        chapterTitle: "Câu 5 (3,5 điểm) – Hình học và Đo lường (có thể tách thành 02 câu)",
        unitTitle:
          "a) Hệ thức lượng, hình đặc biệt, vị trí tương đối đường tròn; b) Chứng minh song song, vuông góc, đồng quy, thẳng hàng; c) Độ dài, góc, diện tích (cung tròn, quạt tròn, vành khuyên)",
        percentText: "35%",
        pointsText: "3,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "Câu 5a – ý cơ bản (0,5đ – 5%)",
          th: "Câu 5a – ý hiểu (1,0đ – 10%)",
          vd: "Câu 5b (1,0đ – 10%), Câu 5c (1,0đ – 10%)",
        },
        boldEssay: true,
        competencyNote:
          "Hình học và Đo lường (35%) • 5a: TD (1,25đ) + GQ (0,25đ) | 5b: TD (1,0đ) | 5c: GQ (1,0đ)",
        competencyCells: {
          td: { nb: "5a (0,5đ)", th: "5a (0,75đ)", vd: "5b (1,0đ)" },
          gq: { th: "5a (0,25đ)", vd: "5c (1,0đ)" },
          commandsText: "3 ý lớn (3,5đ)",
        },
        specNB:
          "Câu 5a (phần NB – 0,5đ / 5%): Nhận diện, áp dụng trực tiếp hệ thức lượng trong tam giác vuông, nhận biết hình dạng đặc biệt của tam giác, tứ giác hoặc vị trí tương đối cơ bản của đường thẳng và đường tròn / hai đường tròn.",
        specTH:
          "Câu 5a (phần TH – 1,0đ / 10%): Khai thác tính chất tam giác, tứ giác đặc biệt, hệ thức lượng trong tam giác vuông và vị trí tương đối của đường thẳng và đường tròn, hai đường tròn để chứng minh/tính toán trung gian.",
        specVD:
          "Câu 5b (1,0đ – 10%): Chứng minh các đặc tính hình học: song song, vuông góc, 3 đường thẳng đồng quy, 3 điểm thẳng hàng,... Câu 5c (1,0đ – 10%): Tính độ dài, góc, diện tích (bao gồm độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên, góc ở tâm và góc nội tiếp).",
      },
    ],
    competencyMatrix: {
      enabled: true,
      specialNotes: [
        "Theo Công văn số 7418/SGDĐT-GDTrH&HSSV ngày 29/12/2026 của Sở GD&ĐT TP. Đà Nẵng (Kì thi chọn HSG cấp Thành phố môn Toán lớp 9 năm học 2026–2027).",
        "Phân bổ theo Mạch nội dung (GDPT 2018): Số và Đại số 50% (7,5% TH + 42,5% VD) | Hình học và Đo lường 35% (5% NB + 10% TH + 20% VD) | Thống kê và Xác suất 15% (7,5% TH + 7,5% VD).",
        "Phân bổ theo Năng lực toán học: Tư duy & lập luận toán học (TD) 30% | Mô hình hóa toán học (MH) 25% | Giải quyết vấn đề toán học (GQ) 45%.",
        "Lưu ý cấu trúc: Đề gồm 05 Câu lớn (hoặc Câu 5 có thể tách thành 02 câu riêng biệt nhưng giữ nguyên tổng 3,5 điểm).",
      ],
      footerCommandTotals: {
        td: { nb: "1", th: "1", vd: "2" },
        gq: { nb: "0", th: "1", vd: "4" },
        mh: { nb: "0", th: "1", vd: "2" },
        totalText: "11 ý (05 Câu)",
      },
      footerPointTotals: {
        td: { nb: "0,5đ", th: "0,75đ", vd: "1,75đ" },
        gq: { nb: "0đ", th: "1,0đ", vd: "3,5đ" },
        mh: { nb: "0đ", th: "0,75đ", vd: "1,75đ" },
        totalText: "10,0đ",
      },
      footerCompetencySummary: {
        tdText: "30% (3,0đ – 4b, 5a, 5b)",
        gqText: "45% (4,5đ – 1a, 1b, 3a, 4a, 5a, 5c)",
        mhText: "25% (2,5đ – 2a, 2b, 3b)",
        totalText: "100% (10,0đ)",
      },
      footerLevelRowLabel: "Tỉ lệ cấp độ tư duy (NB – TH – VD)",
      footerLevelSummaryText:
        "30% Nhận biết & Thông hiểu (5% NB = 0,5đ + 25% TH = 2,5đ) – 70% Vận dụng (7,0đ)",
    },
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "Hình học & Đo lường: Câu 5a – ý nhận biết cơ bản (0,5đ)",
        pointsText: "0,5đ",
        percentText: "5%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText:
          "Số & Đại số: Câu 1a (0,75đ) • Thống kê & Xác suất: Câu 2a (0,75đ) • Hình học & Đo lường: Câu 5a – ý hiểu (1,0đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "Số & Đại số: 1b (0,75đ), 3a (1,0đ), 3b (1,0đ), 4a (0,75đ), 4b (0,75đ) • TK & XS: 2b (0,75đ) • HH & ĐL: 5b (1,0đ), 5c (1,0đ)",
        pointsText: "7,0đ",
        percentText: "70%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "05 Câu Tự luận 100% | Số & ĐS 50% • HH & ĐL 35% • TK & XS 15% | TD 30% • MH 25% • GQ 45%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Công văn số 7418/SGDĐT-GDTrH&HSSV ngày 29/12/2026 của Sở GD&ĐT TP. Đà Nẵng — Kì thi chọn Học sinh giỏi cấp Thành phố môn Toán lớp 9 (Năm học 2026–2027). Hình thức Tự luận 100%, thời gian 150 phút, thang điểm 10,0 điểm.",
      "Mảng mc, tf, sa ĐỂ RỖNG []. Mảng essay bắt buộc xuất ĐÚNG 05 Câu lớn theo đúng phân bổ điểm (tổng CHÍNH XÁC = 10,0 điểm), đúng tỉ lệ 30% Nhận biết & Thông hiểu (5% NB + 25% TH) – 70% Vận dụng:",
      "• Câu 1 (1,5 điểm — Số và Đại số): 'Câu 1a' (TH, points: 0.75, competencyCode: 'GQ') biến đổi, rút gọn biểu thức đại số chứa căn thức; 'Câu 1b' (VD, points: 0.75, competencyCode: 'GQ') bài toán liên quan đến giá trị của biểu thức đại số có điều kiện ràng buộc cho trước.",
      "• Câu 2 (1,5 điểm — Thống kê và Xác suất): 'Câu 2a' (TH, points: 0.75, competencyCode: 'MH') xác định số kết quả thuận lợi, số kết quả có thể của một biến cố ngẫu nhiên; 'Câu 2b' (VD, points: 0.75, competencyCode: 'MH') tính xác suất của biến cố bằng cách kiểm đếm số kết quả có thể và số kết quả thuận lợi trong mô hình xác suất đơn giản (đảm bảo tình huống chặt chẽ, kiểm chứng chính xác phép đếm).",
      "• Câu 3 (2,0 điểm — Số và Đại số): 'Câu 3a' (VD, points: 1.0, competencyCode: 'GQ') giải phương trình đa thức bậc cao (bậc 3 hoặc 4), hoặc phương trình chứa ẩn ở mẫu, hoặc phương trình vô tỉ, hoặc chứng minh bất đẳng thức (2 hoặc 3 ẩn); 'Câu 3b' (VD, points: 1.0, competencyCode: 'MH') giải bài toán bằng cách lập hệ phương trình hoặc bài toán đưa về bất phương trình bậc nhất một ẩn gắn liền với thực tế.",
      "• Câu 4 (1,5 điểm — Số và Đại số): 'Câu 4a' (VD, points: 0.75, competencyCode: 'GQ') bài toán liên quan đồ thị hàm số $y = ax + b \\ (a \\ne 0)$, $y = ax^2 \\ (a \\ne 0)$, phương trình bậc hai một ẩn, định lí Viète và ứng dụng; 'Câu 4b' (VD, points: 0.75, competencyCode: 'TD') bài toán về số học (quan hệ chia hết, số nguyên tố, số chính phương, bội và ước số, phương trình nghiệm nguyên).",
      "• Câu 5 (3,5 điểm — Hình học và Đo lường; có thể trình bày 1 câu 3 ý hoặc tách thành 2 câu nhưng tổng điểm ĐÚNG 3,5đ): 'Câu 5a' (NB 0,5đ + TH 1,0đ, tổng points: 1.5, level: 'TH', competencyCode: 'TD') hệ thức lượng trong tam giác vuông, xác định hình dạng đặc biệt của tam giác/tứ giác và khai thác tính chất, vị trí tương đối của đường thẳng và đường tròn / hai đường tròn; 'Câu 5b' (VD, points: 1.0, competencyCode: 'TD') chứng minh các đặc tính hình học (song song, vuông góc, 3 đường thẳng đồng quy, 3 điểm thẳng hàng...); 'Câu 5c' (VD, points: 1.0, competencyCode: 'GQ') tính độ dài, góc, diện tích (bao gồm độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên, góc ở tâm và góc nội tiếp).",
      "PHÂN BỔ BẮT BUỘC: Mạch nội dung Số & Đại số 50% (7,5% TH + 42,5% VD) | Hình học & Đo lường 35% (5% NB + 10% TH + 20% VD) | Thống kê & Xác suất 15% (7,5% TH + 7,5% VD). Năng lực: Tư duy & lập luận 30% | Mô hình hóa 25% | Giải quyết vấn đề 45%.",
      "CHẤT LƯỢNG ĐỀ HSG THÀNH PHỐ: Đề bài hay, chặt chẽ, sáng tạo, có độ phân hóa tốt cho học sinh giỏi lớp 9 THCS; mỗi ý đều kèm lời giải chi tiết, lập luận chặt chẽ, đầy đủ điều kiện xác định và kiểm chứng đáp số chính xác 100%.",
    ],
    scoringSummaryNote:
      "Tự luận 100% (150 phút, thang 10,0đ — 05 Câu): 30% NB–TH (5% NB + 25% TH) – 70% VD | Số & ĐS 50% • HH & ĐL 35% • TK & XS 15% | TD 30% • MH 25% • GQ 45%.",
  },
];
