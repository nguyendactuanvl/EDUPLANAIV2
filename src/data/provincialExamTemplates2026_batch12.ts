// ============================================================================
// ĐỢT 12: MẪU 34–38 (SỞ GD&ĐT TP. QUẢNG NINH & SỞ GD&ĐT QUẢNG NGÃI — 2026–2027)
// - Mẫu 34: Sở GD&ĐT TP. Quảng Ninh — Cuối HK1 Toán 12 (CV 4132 - Mã câu 1-22 & Năng lực TD/GQ/MH)
// - Mẫu 35: Sở GD&ĐT TP. Quảng Ninh — Cuối HK1 Ngữ văn 12 (CV 4132 - Tự luận 100%)
// - Mẫu 36: Sở GD&ĐT TP. Quảng Ninh — Cuối HK1 Toán 9 (CV 4132 - TN 30% / TL 70%)
// - Mẫu 37: Sở GD&ĐT TP. Quảng Ninh — Cuối HK1 Ngữ văn 9 (CV 4132 - Tự luận 100%)
// - Mẫu 38: Sở GD&ĐT Quảng Ngãi — Cuối HK1 Toán 12 (KNTT - 2 giai đoạn 2,5đ/7,5đ - 4 phần)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–11
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH12: ProvincialExamTemplate[] = [
  // =========================================================================
  // 34. SỞ GD&ĐT TP. QUẢNG NINH — TOÁN 12 — CUỐI HK1 (CV 4132/SGDĐT-GDPT)
  // =========================================================================
  {
    id: "prov_qni_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Quảng Ninh 2026-2027] Cuối HK1 - Toán 12 (CV 4132 - 3 dạng thức & Mã năng lực TD/GQ/MH: 90 phút)",
    provinceShort: "TP. Quảng Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. QUẢNG NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CHUNG CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Công văn 4132/SGDĐT-GDPT ngày 01/12/2026 của Sở GD&ĐT TP. Quảng Ninh (34 lệnh hỏi – Mã câu C1–C22 gắn Năng lực TD / GQ / MH)",
    totalQuestionsText:
      "22 câu (34 lệnh hỏi) / 10,0 điểm: P.I 12 NLC [C1–C12] (3,0đ) + P.II 4 Đ/S [C13–C16, 16 ý] (4,0đ) + P.III 6 TLN [C17–C22] (3,0đ)",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasCompetencyCodes: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (TN Đúng – Sai): 4 câu / 16 ý (Câu 13–16) = 4,0 điểm (40%), chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ); tỉ lệ toàn phần: 8 ý Biết – 6 ý Hiểu – 2 ý Vận dụng.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC (C1–C12)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM 4 LỰA CHỌN (Câu 1–12 • 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "8 Biết (C1, C2, C3, C5, C6, C8, C11, C12) + 4 Hiểu (C4, C7, C9, C10)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 4 Đ/S (C13–C16)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (Câu 13–16 • 16 ý • 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "8 ý Biết + 6 ý Hiểu + 2 ý Vận dụng",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN (C17–C22)",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (Câu 17–22 • 3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 Hiểu (C17, C18) + 4 Vận dụng (C19, C20, C21, C22)",
      },
    ],
    units: [
      // CHƯƠNG 1 (30% - 3,0đ - 10 lệnh)
      {
        id: "qni12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ – 10 lệnh)",
        unitTitle: "1.1 Tính đơn điệu và cực trị của hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C1 (TD)" },
        tf: { nb: "C13a,b (TD)" },
        sa: {},
        essay: {},
        competencyNote: "3 lệnh • Năng lực: TD",
        specNB:
          "Nhận biết tính đơn điệu, điểm cực trị và giá trị cực trị của hàm số thông qua bảng biến thiên hoặc đồ thị [C1 (TD), C13a,b (TD)].",
      },
      {
        id: "qni12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ – 10 lệnh)",
        unitTitle: "1.2 Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "C2 (TD)" },
        tf: { th: "C13c (TD)" },
        sa: {},
        essay: {},
        competencyNote: "2 lệnh • Năng lực: TD",
        specNB:
          "Nhận biết GTLN, GTNN của hàm số trên một đoạn hoặc khoảng cho trước qua đồ thị/BBT [C2 (TD)].",
        specTH:
          "Tìm GTLN, GTNN của hàm số cho bởi công thức trên một đoạn [C13c (TD)].",
      },
      {
        id: "qni12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ – 10 lệnh)",
        unitTitle: "1.3 Đường tiệm cận của đồ thị hàm số",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "C3 (TD)" },
        tf: { th: "C13d (GQ)" },
        sa: {},
        essay: {},
        competencyNote: "2 lệnh • Năng lực: TD, GQ",
        specNB:
          "Nhận biết tiệm cận đứng, tiệm cận ngang, tiệm cận xiên của đồ thị hàm số [C3 (TD)].",
        specTH:
          "Xác định phương trình đường tiệm cận và tính chất liên quan của đồ thị hàm số trong câu Đúng/Sai [C13d (GQ)].",
      },
      {
        id: "qni12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ – 10 lệnh)",
        unitTitle: "1.4 Khảo sát và vẽ đồ thị hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { th: "C4 (TD)" },
        tf: {},
        sa: { vd: "C19 (GQ)" },
        essay: {},
        competencyNote: "2 lệnh • Năng lực: TD, GQ",
        specTH:
          "Xác định công thức hàm số, dấu các hệ số hoặc tính chất đặc trưng từ đồ thị hàm bậc ba / phân thức [C4 (TD)].",
        specVD:
          "Vận dụng khảo sát hàm số giải quyết bài toán tương giao, cực trị hoặc tham số [C19 (GQ)].",
      },
      {
        id: "qni12_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ – 10 lệnh)",
        unitTitle: "1.5 Ứng dụng đạo hàm giải quyết vấn đề thực tiễn",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { vd: "C20 (MH)" },
        essay: {},
        competencyNote: "1 lệnh • Năng lực: MH",
        specVD:
          "Mô hình hóa toán học và dùng đạo hàm giải quyết bài toán tối ưu thực tiễn (kinh tế, kỹ thuật, vật lí) [C20 (MH)].",
      },

      // CHƯƠNG 2 (50% - 5,0đ - 16 lệnh)
      {
        id: "qni12_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ – 16 lệnh)",
        unitTitle: "2.1 Vectơ trong không gian",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C5, C6 (TD)", th: "C7 (TD)" },
        tf: {},
        sa: { vd: "C21 (GQ)" },
        essay: {},
        competencyNote: "4 lệnh • Năng lực: TD, GQ",
        specNB:
          "Nhận biết vectơ cùng phương, quy tắc ba điểm, quy tắc hình hộp, góc và tích vô hướng của hai vectơ trong không gian [C5, C6 (TD)].",
        specTH:
          "Biểu diễn vectơ theo ba vectơ không đồng phẳng hoặc tính tích vô hướng/độ dài trong hình học không gian [C7 (TD)].",
        specVD:
          "Vận dụng kiến thức vectơ trong không gian giải bài toán hình học/thực tiễn [C21 (GQ)].",
      },
      {
        id: "qni12_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ – 16 lệnh)",
        unitTitle: "2.2 Hệ tọa độ trong không gian",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "C8 (TD)", th: "C9 (TD)" },
        tf: { nb: "C14a,b (TD)", th: "C14c,d (TD)" },
        sa: {},
        essay: {},
        competencyNote: "6 lệnh • Năng lực: TD",
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ, hình chiếu vuông góc trên các trục và mặt phẳng tọa độ $Oxyz$ [C8 (TD), C14a,b (TD)].",
        specTH:
          "Tìm tọa độ điểm thỏa mãn điều kiện hình học trong không gian $Oxyz$ [C9 (TD), C14c,d (TD)].",
      },
      {
        id: "qni12_2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ – 16 lệnh)",
        unitTitle: "2.3 Biểu thức tọa độ của các phép toán vectơ",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { th: "C10 (TD)" },
        tf: { nb: "C15a,b (TD)", th: "C15c (GQ)", vd: "C15d (GQ)" },
        sa: { th: "C17 (GQ)", vd: "C22 (MH)" },
        essay: {},
        competencyNote: "7 lệnh • Năng lực: TD, GQ, MH",
        specNB:
          "Nhận biết công thức tọa độ tổng, hiệu, tích một số với vectơ, trung điểm, trọng tâm trong $Oxyz$ [C15a,b (TD)].",
        specTH:
          "Tính tích vô hướng, độ dài, góc giữa hai vectơ bằng biểu thức tọa độ [C10 (TD), C15c (GQ), C17 (GQ)].",
        specVD:
          "Vận dụng biểu thức tọa độ vectơ giải bài toán hình học không gian và mô hình hóa bài toán thực tế (định vị, lực, đường bay) [C15d (GQ), C22 (MH)].",
      },

      // CHƯƠNG 3 (20% - 2,0đ - 8 lệnh)
      {
        id: "qni12_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (20% – 2,0đ – 8 lệnh)",
        unitTitle: "3.1 Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C11 (TD)" },
        tf: { nb: "C16a,b" },
        sa: {},
        essay: {},
        competencyNote: "3 lệnh • Năng lực: TD",
        specNB:
          "Nhận biết khái niệm và tính khoảng biến thiên $R$, xác định nhóm chứa tứ phân vị $Q_1, Q_3$ của mẫu số liệu ghép nhóm [C11 (TD), C16a,b].",
      },
      {
        id: "qni12_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (20% – 2,0đ – 8 lệnh)",
        unitTitle: "3.2 Phương sai và độ lệch chuẩn",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C12 (TD)" },
        tf: { th: "C16c,d (GQ)" },
        sa: { th: "C18 (GQ)" },
        essay: {},
        competencyNote: "4 lệnh • Năng lực: TD, GQ",
        specNB:
          "Nhận biết công thức và mối liên hệ giữa phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm [C12 (TD)].",
        specTH:
          "Tính phương sai, độ lệch chuẩn và sử dụng để so sánh mức độ phân tán của mẫu số liệu ghép nhóm [C16c,d (GQ), C18 (GQ)].",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "8 câu Phần I (C1–C3, C5–C6, C8, C11–C12 = 2,0đ) + 8 ý Phần II (C13ab, C14ab, C15ab, C16ab = 2,0đ)",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "4 câu Phần I (C4, C7, C9, C10 = 1,0đ) + 6 ý Phần II (1,5đ) + 2 câu Phần III (C17, C18 = 1,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "0 Phần I + 2 ý Phần II (0,5đ) + 4 câu Phần III (C19, C20, C21, C22 = 2,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu (34 lệnh hỏi): 12 NLC (3,0đ) + 4 Đ/S [16 ý] (4,0đ) + 6 TLN (3,0đ)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ CV 4132/SGDĐT-GDPT Sở GD&ĐT TP. Quảng Ninh (90 phút – 34 lệnh hỏi – 10,0 điểm): Phần I (12 câu C1–C12 = 3,0đ: 8 NB, 4 TH); Phần II (4 câu C13–C16 / 16 ý = 4,0đ: 8 ý NB, 6 ý TH, 2 ý VD); Phần III (6 câu C17–C22 = 3,0đ: 2 TH, 4 VD).",
      "Gắn đúng mã câu hỏi và mã năng lực (TD, GQ, MH) vào từng câu/lệnh theo đúng bảng đặc tả: Chương 1 [C1(NB-TD), C2(NB-TD), C3(NB-TD), C4(TH-TD), C13ab(NB-TD), C13c(TH-TD), C13d(TH-GQ), C19(VD-GQ), C20(VD-MH)]; Chương 2 [C5-C6(NB-TD), C7(TH-TD), C8(NB-TD), C9(TH-TD), C10(TH-TD), C14ab(NB-TD), C14cd(TH-TD), C15ab(NB-TD), C15c(TH-GQ), C15d(VD-GQ), C17(TH-GQ), C21(VD-GQ), C22(VD-MH)]; Chương 3 [C11(NB-TD), C12(NB-TD), C16ab(NB), C16cd(TH/VD-GQ), C18(TH-GQ)].",
      "Tỉ trọng chương: Chương 1 = 30% (3,0đ), Chương 2 = 50% (5,0đ), Chương 3 = 20% (2,0đ). Tỉ lệ mức độ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (34 lệnh hỏi): Phần I (12 × 0,25đ = 3,0đ) + Phần II (4 × 1,0đ bậc thang = 4,0đ) + Phần III (6 × 0,5đ = 3,0đ). Tỉ lệ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },

  // =========================================================================
  // 35. SỞ GD&ĐT TP. QUẢNG NINH — NGỮ VĂN 12 — CUỐI HK1 (CV 4132/SGDĐT-GDPT)
  // =========================================================================
  {
    id: "prov_qni_2026_van12_ck1",
    optionLabel:
      "[Sở GD Quảng Ninh 2026-2027] Cuối HK1 - Ngữ văn 12 (CV 4132 - Tự luận 100%: 90 phút)",
    provinceShort: "TP. Quảng Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. QUẢNG NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CHUNG CUỐI HỌC KÌ I – MÔN NGỮ VĂN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Ngữ văn",
    durationMinutes: 90,
    legalBasis:
      "Công văn 4132/SGDĐT-GDPT ngày 01/12/2026 của Sở GD&ĐT TP. Quảng Ninh (Tự luận 100% – 2 phần – 6 câu – 10,0 điểm)",
    totalQuestionsText:
      "06 câu Tự luận / 10,0 điểm: Phần I Đọc hiểu (5,0đ: 4 câu ngắn + 1 đoạn NLVH) + Phần II Viết (5,0đ: 1 bài NLXH)",
    levelRatioText:
      "25% Biết (2,5đ) – 45% Hiểu (4,5đ) – 30% Vận dụng (3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề thi Tự luận 100% (90 phút): Phần I Đọc hiểu 5,0đ (50%) + Phần II Viết 5,0đ (50%); đánh giá tích hợp 3 mức độ ở Câu 5 (đoạn văn 2,0đ) và Câu 6 (bài văn 5,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100% (6 câu)",
        fullLabel: "PHẦN I. ĐỌC HIỂU (5,0 điểm) & PHẦN II. VIẾT (5,0 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 4 câu ngắn (3,0đ) + 1 đoạn NLVH (2,0đ); Viết: 1 bài NLXH (5,0đ)",
        breakdownText: "Biết 25% (2,5đ) – Hiểu 45% (4,5đ) – Vận dụng 30% (3,0đ)",
      },
    ],
    units: [
      {
        id: "qni_v12_1_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (50% – 5,0 điểm)",
        unitTitle:
          "1.1 Đọc hiểu ngữ liệu (01 đoạn trích tiểu thuyết/truyện có yếu tố kỳ ảo + 01 bài thơ trữ tình hiện đại + Tiếng Việt lớp 10, 11, HK1 lớp 12)",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "2 câu (1,0đ)", th: "2 câu (2,0đ)" },
        boldEssay: true,
        competencyNote: "04 câu Trả lời ngắn (Câu 1–4): 2 Biết (1,0đ) + 2 Hiểu (2,0đ)",
        specNB:
          "Nhận biết được đề tài, ngôi kể, yếu tố kỳ ảo/nhân vật trong tiểu thuyết/truyện; nhận biết thể thơ, nhân vật trữ tình, biện pháp tu từ, kiến thức Tiếng Việt (lớp 10, 11, HK1 lớp 12) (2 câu × 0,5đ = 1,0đ).",
        specTH:
          "Phân tích được ý nghĩa chi tiết kỳ ảo, tác dụng của biện pháp tu từ/hình ảnh thơ, thông điệp tư tưởng hoặc điểm tương đồng/khác biệt giữa ngữ liệu (2 câu × 1,0đ = 2,0đ).",
      },
      {
        id: "qni_v12_1_2",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (50% – 5,0 điểm)",
        unitTitle: "1.2 Viết đoạn văn nghị luận văn học (Câu 5 – tích hợp ngữ liệu Đọc hiểu)",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "0,5đ (1*)", th: "0,5đ (1*)", vd: "1,0đ (1*)" },
        boldEssay: true,
        competencyNote: "01 câu tích hợp (1* = 2,0đ): Biết 0,5đ – Hiểu 0,5đ – VD 1,0đ",
        specNB:
          "Xác định đúng yêu cầu về hình thức đoạn văn, dung lượng (khoảng 200 chữ) và vấn đề nghị luận văn học (0,5đ).",
        specTH:
          "Triển khai luận điểm rõ ràng, phân tích hợp lí nét đặc sắc nội dung/nghệ thuật của ngữ liệu đọc hiểu (0,5đ).",
        specVD:
          "Vận dụng kỹ năng diễn đạt sáng tạo, liên hệ sâu sắc, đánh giá giá trị thẩm mĩ và thông điệp nhân văn của văn bản (1,0đ).",
      },
      {
        id: "qni_v12_2_1",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (50% – 5,0 điểm)",
        unitTitle:
          "2.1 Viết bài văn nghị luận xã hội về một vấn đề liên quan đến tuổi trẻ (Câu 6)",
        percentText: "50%",
        pointsText: "5,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "1,0đ (1*)", th: "2,0đ (1*)", vd: "2,0đ (1*)" },
        boldEssay: true,
        competencyNote: "01 bài văn tích hợp (1* = 5,0đ): Biết 1,0đ – Hiểu 2,0đ – VD 2,0đ",
        specNB:
          "Đảm bảo bố cục bài văn nghị luận xã hội (Mở – Thân – Kết), xác định đúng vấn đề liên quan đến tuổi trẻ, chuẩn chính tả và ngữ pháp (1,0đ).",
        specTH:
          "Giải thích, phân tích đa chiều các biểu hiện, ý nghĩa, nguyên nhân; đưa dẫn chứng thực tế xác đáng và biết phản biện góc nhìn trái chiều (2,0đ).",
        specVD:
          "Đề xuất giải pháp/bài học nhận thức và hành động sâu sắc cho thế hệ trẻ; lập luận sắc sảo, giàu sức thuyết phục và dấu ấn cá nhân (2,0đ).",
      },
    ],
    selectionNotes: {
      title: "GHI CHÚ ĐÁNH GIÁ TÍCH HỢP (1*) — NGỮ VĂN 12 SỞ GD&ĐT TP. QUẢNG NINH",
      items: [
        {
          symbol: "Ngữ liệu",
          rule: "Phần Đọc hiểu sử dụng ngữ liệu ngoài SGK gồm 01 đoạn trích tiểu thuyết/truyện có yếu tố kỳ ảo kết hợp 01 bài thơ trữ tình hiện đại và kiến thức Tiếng Việt (lớp 10, 11, HK1 lớp 12).",
        },
        {
          symbol: "1* (Câu 5)",
          rule: "Câu viết đoạn văn nghị luận văn học (2,0 điểm) đánh giá tích hợp 3 mức độ: Biết 0,5đ – Hiểu 0,5đ – Vận dụng 1,0đ.",
        },
        {
          symbol: "1* (Câu 6)",
          rule: "Câu viết bài văn nghị luận xã hội về vấn đề liên quan đến tuổi trẻ (5,0 điểm) đánh giá tích hợp 3 mức độ: Biết 1,0đ – Hiểu 2,0đ – Vận dụng 2,0đ.",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "2 câu ngắn Đọc hiểu (1,0đ) + 0,5đ tích hợp Đoạn văn NLVH + 1,0đ tích hợp Bài văn NLXH",
        pointsText: "2,50đ",
        percentText: "25%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "2 câu ngắn Đọc hiểu (2,0đ) + 0,5đ tích hợp Đoạn văn NLVH + 2,0đ tích hợp Bài văn NLXH",
        pointsText: "4,50đ",
        percentText: "45%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "1,0đ tích hợp Đoạn văn NLVH + 2,0đ tích hợp Bài văn NLXH",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "06 câu Tự luận: Phần I Đọc hiểu (5,0đ – 50%) + Phần II Viết (5,0đ – 50%)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Đề thi Tự luận 100% môn Ngữ văn lớp 12 chuẩn CV 4132/SGDĐT-GDPT Sở GD&ĐT TP. Quảng Ninh (90 phút – 6 câu – 10,0 điểm): mảng mc = [], tf = [], sa = [], mảng essay gồm ĐÚNG 6 câu (Câu 1 đến Câu 6).",
      "Phần I. Đọc hiểu (5,0đ): Trích dẫn ĐẦY ĐỦ ngữ liệu đọc hiểu vào đề (gồm 01 đoạn trích tiểu thuyết/truyện có yếu tố kỳ ảo khoảng 250–350 chữ và 01 bài thơ trữ tình hiện đại ngoài SGK) ở đầu Câu 1, sau đó đặt: Câu 1 (NB – 0,5đ), Câu 2 (NB – 0,5đ, có tích hợp Tiếng Việt lớp 10/11/12), Câu 3 (TH – 1,0đ), Câu 4 (TH – 1,0đ), Câu 5 (VD – 2,0đ: Viết đoạn văn nghị luận văn học khoảng 200 chữ, biểu điểm chi tiết Biết 0,5đ – Hiểu 0,5đ – VD 1,0đ).",
      "Phần II. Viết (5,0đ): Câu 6 (VD – 5,0đ: Viết bài văn nghị luận xã hội khoảng 600 chữ về một vấn đề liên quan đến tuổi trẻ hiện nay, biểu điểm chi tiết Biết 1,0đ – Hiểu 2,0đ – VD 2,0đ).",
      "Trong trường solution của từng câu phải có Đáp án / Hướng dẫn chấm chi tiết theo từng mức điểm (0,25đ / 0,5đ / 1,0đ) và dàn ý chuẩn chỉnh.",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm: Phần I Đọc hiểu (Câu 1–2: 1,0đ; Câu 3–4: 2,0đ; Câu 5 đoạn NLVH: 2,0đ) + Phần II Viết (Câu 6 bài NLXH: 5,0đ). Tỉ lệ: 25% Biết – 45% Hiểu – 30% Vận dụng.",
  },

  // =========================================================================
  // 36. SỞ GD&ĐT TP. QUẢNG NINH — TOÁN 9 — CUỐI HK1 (CV 4132/SGDĐT-GDPT)
  // =========================================================================
  {
    id: "prov_qni_2026_toan9_ck1",
    optionLabel:
      "[Sở GD Quảng Ninh 2026-2027] Cuối HK1 - Toán 9 (CV 4132 - TN 30% - TL 70%: 90 phút)",
    provinceShort: "TP. Quảng Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. QUẢNG NINH",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CHUNG CUỐI HỌC KÌ I – MÔN TOÁN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Công văn 4132/SGDĐT-GDPT ngày 01/12/2026 của Sở GD&ĐT TP. Quảng Ninh (Cấp THCS – Toán 9: 30% TNKQ + 70% Tự luận)",
    totalQuestionsText:
      "24 câu/ý (10,0 điểm): Phần I 12 câu TNKQ Biết (3,0đ) + Phần II 12 câu/ý Tự luận (7,0đ: 2 Biết, 5 Hiểu, 5 VD)",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Cấu trúc 2 phần: Phần I (12 câu TNKQ 4 lựa chọn – 100% mức Biết = 3,0đ) + Phần II (Tự luận = 7,0đ gồm 2 câu Biết [1,0đ], 5 câu Hiểu [3,0đ], 5 câu Vận dụng [3,0đ]).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 TNKQ",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (12 câu • 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (100% mức Biết)",
      },
      {
        key: "essay",
        shortLabel: "Phần II: 12 Tự luận",
        fullLabel: "PHẦN II. TỰ LUẬN (12 câu/ý • 7,0 điểm – 70%)",
        questionCount: 12,
        itemCount: 12,
        points: 7.0,
        pointPerItemText: "2 Biết (1,0đ) + 5 Hiểu (3,0đ) + 5 VD (3,0đ)",
        breakdownText: "2 Biết (1,0đ) + 5 Hiểu (3,0đ) + 5 Vận dụng (3,0đ)",
      },
    ],
    units: [
      {
        id: "qni9_1",
        chapterOrder: 1,
        chapterTitle: "Chủ đề 1. Phương trình và hệ phương trình (20% – 2,0đ)",
        unitTitle: "Phương trình quy về phương trình bậc nhất một ẩn & Hệ hai phương trình bậc nhất hai ẩn",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "2 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 (0,5đ)", th: "1 (0,5đ)", vd: "1 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết phương trình tích, phương trình chứa ẩn ở mẫu, nghiệm của phương trình/hệ PT bậc nhất hai ẩn (2 TN = 0,5đ); giải hệ phương trình bậc nhất hai ẩn cơ bản (1 TL = 0,5đ).",
        specTH:
          "Giải phương trình quy về phương trình bậc nhất một ẩn (phương trình tích / chứa ẩn ở mẫu) (1 TL = 0,5đ).",
        specVD:
          "Giải bài toán thực tế bằng cách lập hệ hai phương trình bậc nhất hai ẩn (1 TL = 0,5đ).",
      },
      {
        id: "qni9_2",
        chapterOrder: 2,
        chapterTitle: "Chủ đề 2. Bất phương trình bậc nhất một ẩn (15% – 1,5đ)",
        unitTitle: "Bất đẳng thức và bất phương trình bậc nhất một ẩn",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "2 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "1 (0,5đ)", vd: "1 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết thứ tự trên tập số thực, tính chất bất đẳng thức và dạng bất phương trình bậc nhất một ẩn (2 TN = 0,5đ).",
        specTH:
          "Giải bất phương trình bậc nhất một ẩn và biểu diễn tập nghiệm (1 TL = 0,5đ).",
        specVD:
          "Vận dụng bất phương trình bậc nhất một ẩn giải bài toán thực tiễn (chi tiêu, kế hoạch, tối ưu nguyên) (1 TL = 0,5đ).",
      },
      {
        id: "qni9_3",
        chapterOrder: 3,
        chapterTitle: "Chủ đề 3. Căn thức (20% – 2,0đ)",
        unitTitle: "Căn bậc hai, căn bậc ba & Biến đổi biểu thức chứa căn thức bậc hai",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "2 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "1 (0,5đ)", th: "1 (0,5đ)", vd: "1 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết căn bậc hai số học, điều kiện xác định của $\\sqrt{A}$, căn bậc ba (2 TN = 0,5đ); tính giá trị biểu thức số chứa căn cơ bản (1 TL = 0,5đ).",
        specTH:
          "Rút gọn biểu thức chứa căn thức bậc hai với biến số (1 TL = 0,5đ).",
        specVD:
          "Tìm giá trị của biến thỏa mãn đẳng thức/bất đẳng thức hoặc tìm GTLN/GTNN của biểu thức sau rút gọn (1 TL = 0,5đ).",
      },
      {
        id: "qni9_4",
        chapterOrder: 4,
        chapterTitle: "Chủ đề 4. Hệ thức lượng trong tam giác vuông (15% – 1,5đ)",
        unitTitle: "Tỉ số lượng giác của góc nhọn & Một số hệ thức về cạnh và góc trong tam giác vuông",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "2 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "1 (0,5đ)", vd: "1 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết định nghĩa $\\sin, \\cos, \\tan, \\cot$ của góc nhọn và tỉ số lượng giác hai góc phụ nhau (2 TN = 0,5đ).",
        specTH:
          "Giải tam giác vuông tính cạnh và góc dựa vào tỉ số lượng giác (1 TL = 0,5đ).",
        specVD:
          "Vận dụng tỉ số lượng giác giải quyết bài toán đo đạc chiều cao, khoảng cách, góc nâng thực tiễn (1 TL = 0,5đ).",
      },
      {
        id: "qni9_5",
        chapterOrder: 5,
        chapterTitle: "Chủ đề 5. Đường tròn (30% – 3,0đ)",
        unitTitle: "Đường tròn, dây cung, tiếp tuyến, góc ở tâm, góc nội tiếp & độ dài cung, diện tích hình quạt",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: { nb: "4 (1,0đ)" },
        tf: {},
        sa: {},
        essay: { th: "1 (1,0đ)", vd: "1 (1,0đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết tâm đối xứng, trục đối xứng của đường tròn, vị trí tương đối giữa đường thẳng và đường tròn, vị trí tương đối hai đường tròn, góc ở tâm, góc nội tiếp (4 TN = 1,0đ).",
        specTH:
          "Chứng minh bốn điểm cùng thuộc một đường tròn, chứng minh tiếp tuyến hoặc tính độ dài cung tròn/diện tích hình quạt tròn (1 TL = 1,0đ).",
        specVD:
          "Chứng minh hệ thức hình học, song song, vuông góc, thẳng hàng hoặc cực trị hình học liên quan đến đường tròn và tiếp tuyến (1 TL = 1,0đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "12 câu Phần I TNKQ (3,0đ) + 2 câu/ý Phần II Tự luận (1,0đ)",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "5 câu/ý Phần II Tự luận (4 ý × 0,5đ + 1 ý Đường tròn × 1,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "5 câu/ý Phần II Tự luận (4 ý × 0,5đ + 1 ý Đường tròn × 1,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "24 câu/ý: 12 câu TNKQ (3,0đ – 30%) + 12 câu/ý Tự luận (7,0đ – 70%)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Cấu trúc chuẩn CV 4132 Sở GD&ĐT TP. Quảng Ninh môn Toán 9 (90 phút – 10,0 điểm): Phần I gồm ĐÚNG 12 câu TNKQ 4 lựa chọn (100% mức Biết = 3,0đ); Phần II Tự luận gồm ĐÚNG 12 câu/ý tự luận tổng 7,0 điểm (2 ý Biết = 1,0đ; 5 ý Hiểu = 3,0đ; 5 ý Vận dụng = 3,0đ); mảng tf = [], sa = [].",
      "Phân bổ đúng tỉ trọng 5 chủ đề: (1) Phương trình & hệ PT 2,0đ (2 TN NB + 1 TL NB 0,5đ + 1 TL TH 0,5đ + 1 TL VD 0,5đ); (2) BPT bậc nhất một ẩn 1,5đ (2 TN NB + 1 TL TH 0,5đ + 1 TL VD 0,5đ); (3) Căn thức 2,0đ (2 TN NB + 1 TL NB 0,5đ + 1 TL TH 0,5đ + 1 TL VD 0,5đ); (4) Hệ thức lượng tam giác vuông 1,5đ (2 TN NB + 1 TL TH 0,5đ + 1 TL VD 0,5đ); (5) Đường tròn 3,0đ (4 TN NB + 1 TL TH 1,0đ + 1 TL VD 1,0đ).",
      "Tỉ lệ mức độ nhận thức bắt buộc: 40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ).",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm: Phần I TNKQ (12 × 0,25đ = 3,0đ) + Phần II Tự luận (2 Biết = 1,0đ; 5 Hiểu = 3,0đ; 5 VD = 3,0đ; tổng 7,0đ). Tỉ lệ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },

  // =========================================================================
  // 37. SỞ GD&ĐT TP. QUẢNG NINH — NGỮ VĂN 9 — CUỐI HK1 (CV 4132/SGDĐT-GDPT)
  // =========================================================================
  {
    id: "prov_qni_2026_van9_ck1",
    optionLabel:
      "[Sở GD Quảng Ninh 2026-2027] Cuối HK1 - Ngữ văn 9 (CV 4132 - Tự luận 100%: 90 phút)",
    provinceShort: "TP. Quảng Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. QUẢNG NINH",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CHUNG CUỐI HỌC KÌ I – MÔN NGỮ VĂN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Ngữ văn",
    durationMinutes: 90,
    legalBasis:
      "Công văn 4132/SGDĐT-GDPT ngày 01/12/2026 của Sở GD&ĐT TP. Quảng Ninh (Cấp THCS – Ngữ văn 9: Tự luận 100% – 7 câu – 10,0 điểm)",
    totalQuestionsText:
      "07 câu Tự luận / 10,0 điểm: Phần I Đọc hiểu (4,0đ – 6 câu) + Phần II Viết (6,0đ – 1 câu tích hợp)",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề thi Tự luận 100% (90 phút): Phần I Đọc hiểu 4,0đ (40% – 6 câu) + Phần II Viết 6,0đ (60% – 1 bài văn tích hợp: Biết 2,0đ – Hiểu 2,0đ – VD 2,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100% (7 câu)",
        fullLabel: "PHẦN I. ĐỌC HIỂU (4,0 điểm) & PHẦN II. VIẾT (6,0 điểm)",
        questionCount: 7,
        itemCount: 7,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 6 câu (4,0đ); Viết: 1 bài văn tích hợp (6,0đ)",
        breakdownText: "Biết 40% (4,0đ) – Hiểu 30% (3,0đ) – Vận dụng 30% (3,0đ)",
      },
    ],
    units: [
      {
        id: "qni_v9_1_1",
        chapterOrder: 1,
        chapterTitle: "Phần I. Đọc hiểu (40% – 4,0 điểm)",
        unitTitle:
          "1.1 Văn bản đọc hiểu (Chọn 1 trong 2 loại: Văn bản nghị luận văn học hoặc Bi kịch) kết hợp Tiếng Việt (Cách dẫn trực tiếp/gián tiếp, Câu rút gọn, Câu đặc biệt)",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "4 câu (2,0đ)", th: "1 câu (1,0đ)", vd: "1 câu (1,0đ)" },
        boldEssay: true,
        competencyNote: "06 câu (Câu 1–6): 4 Biết (2,0đ) + 1 Hiểu (1,0đ) + 1 VD (1,0đ)",
        specNB:
          "Nhận biết luận đề, luận điểm, lí lẽ, bằng chứng (nếu là văn bản nghị luận văn học) hoặc xung đột, lời thoại, nhân vật (nếu là bi kịch); nhận biết cách dẫn trực tiếp/gián tiếp, câu rút gọn, câu đặc biệt (4 câu × 0,5đ = 2,0đ).",
        specTH:
          "Phân tích mối quan hệ giữa luận điểm với lí lẽ/bằng chứng, tác dụng của câu rút gọn/câu đặc biệt/cách dẫn, hoặc ý nghĩa xung đột bi kịch trong văn bản (1 câu = 1,0đ).",
        specVD:
          "Rút ra bài học nhận thức/hành động hoặc trình bày quan điểm cá nhân hợp lí, thuyết phục từ thông điệp của ngữ liệu (1 câu = 1,0đ).",
      },
      {
        id: "qni_v9_2_1",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (60% – 6,0 điểm)",
        unitTitle:
          "2.1 Bài văn nghị luận (Chọn 1 trong 2 kiểu bài: Nghị luận về một vấn đề cần giải quyết trong đời sống học sinh HOẶC Nghị luận phân tích một tác phẩm truyện)",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "2,0đ (1*)", th: "2,0đ (1*)", vd: "2,0đ (1*)" },
        boldEssay: true,
        competencyNote: "01 bài văn tích hợp (1* = 6,0đ): Biết 2,0đ – Hiểu 2,0đ – VD 2,0đ",
        specNB:
          "Đảm bảo cấu trúc bài văn nghị luận chuẩn mực (Mở – Thân – Kết), xác định đúng vấn đề đời sống học sinh hoặc tác phẩm truyện cần phân tích, đúng chính tả/ngữ pháp (2,0đ).",
        specTH:
          "Triển khai hệ thống luận điểm mạch lạc, lí lẽ chặt chẽ, phân tích dẫn chứng/chi tiết nghệ thuật tiêu biểu có chiều sâu (2,0đ).",
        specVD:
          "Đề xuất giải pháp khả thi, sáng tạo (với NLXH) hoặc khái quát giá trị tư tưởng – nghệ thuật sâu sắc, diễn đạt truyền cảm (với NLVH) (2,0đ).",
      },
    ],
    selectionNotes: {
      title: "GHI CHÚ LỰA CHỌN NGỮ LIỆU & KIỂU BÀI — NGỮ VĂN 9 SỞ GD&ĐT TP. QUẢNG NINH",
      items: [
        {
          symbol: "Phần I",
          rule: "Chọn 01 trong 02 loại văn bản ngoài SGK: Văn bản nghị luận văn học HOẶC Bi kịch; bắt buộc tích hợp kiến thức Tiếng Việt (Cách dẫn trực tiếp/gián tiếp, Câu rút gọn, Câu đặc biệt).",
        },
        {
          symbol: "Phần II",
          rule: "Chọn 01 trong 02 kiểu bài viết: (1) Nghị luận về một vấn đề cần giải quyết trong đời sống học sinh HOẶC (2) Nghị luận phân tích một tác phẩm truyện (6,0đ tích hợp: Biết 2,0đ – Hiểu 2,0đ – VD 2,0đ).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "4 câu Đọc hiểu (2,0đ) + 2,0đ tích hợp Bài văn Phần II",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "1 câu Đọc hiểu (1,0đ) + 2,0đ tích hợp Bài văn Phần II",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "1 câu Đọc hiểu (1,0đ) + 2,0đ tích hợp Bài văn Phần II",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "07 câu Tự luận: Phần I Đọc hiểu (4,0đ – 40%) + Phần II Viết (6,0đ – 60%)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Đề thi Tự luận 100% môn Ngữ văn lớp 9 chuẩn CV 4132/SGDĐT-GDPT Sở GD&ĐT TP. Quảng Ninh (90 phút – 7 câu – 10,0 điểm): mảng mc = [], tf = [], sa = [], mảng essay gồm ĐÚNG 7 câu (Câu 1 đến Câu 7).",
      "Phần I. Đọc hiểu (4,0đ – 6 câu): Trích dẫn đầy đủ 01 văn bản ngoài SGK (chọn Văn bản nghị luận văn học hoặc đoạn trích Bi kịch) ở đầu Câu 1, tích hợp Tiếng Việt (Cách dẫn trực tiếp/gián tiếp, Câu rút gọn, Câu đặc biệt). Gồm: Câu 1–4 (mỗi câu 0,5đ – mức Biết = 2,0đ), Câu 5 (1,0đ – mức Hiểu), Câu 6 (1,0đ – mức Vận dụng).",
      "Phần II. Viết (6,0đ – 1 câu): Câu 7 (6,0đ – chọn 1 trong 2 kiểu bài: Nghị luận về một vấn đề cần giải quyết trong đời sống học sinh HOẶC Nghị luận phân tích một tác phẩm truyện ngắn ngoài SGK có trích ngữ liệu/tóm tắt rõ ràng; biểu điểm tích hợp: Biết 2,0đ – Hiểu 2,0đ – Vận dụng 2,0đ).",
      "Mỗi câu phải có Hướng dẫn chấm & biểu điểm chi tiết, chuẩn mực Ngữ văn 9 GDPT 2018.",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm: Phần I Đọc hiểu (4 câu Biết 2,0đ + 1 câu Hiểu 1,0đ + 1 câu VD 1,0đ = 4,0đ) + Phần II Viết (1 bài văn tích hợp 6,0đ: Biết 2,0đ – Hiểu 2,0đ – VD 2,0đ). Tỉ lệ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },

  // =========================================================================
  // 38. SỞ GD&ĐT QUẢNG NGÃI — TOÁN 12 — CUỐI HK1 (SÁCH KNTT — 2 GIAI ĐOẠN)
  // =========================================================================
  {
    id: "prov_qng_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Quảng Ngãi 2026-2027] Cuối HK1 - Toán 12 (KNTT - 2 giai đoạn 2,5đ/7,5đ - 4 phần: 90 phút)",
    provinceShort: "Tỉnh Quảng Ngãi",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH QUẢNG NGÃI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12 (SÁCH KNTT)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận Sở GD&ĐT Quảng Ngãi năm học 2026–2027 (Sách KNTT – Phân chia 2 giai đoạn: Nửa đầu HK1 [2,5đ] / Nửa sau HK1 [7,5đ] – 4 phần: 9,0đ TN + 1,0đ TL)",
    totalQuestionsText:
      "21 câu (33 lệnh hỏi) / 10,0 điểm: P.I 12 NLC (3,0đ) + P.II 4 Đ/S [16 lệnh] (4,0đ) + P.III 4 TLN (2,0đ) + P.IV 1 Tự luận (1,0đ)",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (TN Đúng – Sai): 4 câu (16 lệnh) = 4,0 điểm (40%), chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ); mỗi câu có đúng 2 lệnh Biết – 1 lệnh Hiểu – 1 lệnh Vận dụng.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu • 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "8 Biết (2,0đ) + 4 Hiểu (1,0đ)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 4 Đ/S (16 lệnh)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4 câu / 16 lệnh • 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "8 lệnh Biết (2,0đ) + 4 lệnh Hiểu (1,0đ) + 4 lệnh VD (1,0đ)",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 4 TLN",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (4 câu • 2,0 điểm – 20%)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 Hiểu (1,0đ) + 2 Vận dụng (1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 1 Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (1 câu • 1,0 điểm – 10%)",
        questionCount: 1,
        itemCount: 1,
        points: 1.0,
        pointPerItemText: "1,00 điểm / câu",
        breakdownText: "1 Vận dụng (1,0đ — Chương 2: Vectơ & Biểu thức tọa độ)",
      },
    ],
    units: [
      // =====================================================================
      // GIAI ĐOẠN 1: NỬA ĐẦU HỌC KÌ I (Tuần 1–10 — 2,5 điểm / 25%)
      // =====================================================================
      {
        id: "qng12_1_1",
        stageHeader: "GIAI ĐOẠN 1: NỬA ĐẦU HỌC KÌ I (Tuần 1–10) — 2,5 điểm (25%)",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (2,5đ – 25%)",
        unitTitle: "Bài 1. Tính đơn điệu và cực trị của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khoảng đồng biến, nghịch biến hoặc điểm cực trị, giá trị cực trị của hàm số từ bảng biến thiên hoặc đồ thị (1 câu NLC – 0,25đ).",
      },
      {
        id: "qng12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (2,5đ – 25%)",
        unitTitle: "Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { th: "1" },
        tf: {},
        sa: {},
        essay: {},
        specTH:
          "Tìm GTLN, GTNN của hàm số trên một đoạn $[a; b]$ hoặc khoảng xác định (1 câu NLC – 0,25đ).",
      },
      {
        id: "qng12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (2,5đ – 25%)",
        unitTitle: "Bài 3. Đường tiệm cận của đồ thị hàm số",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "1", th: "1" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết đường tiệm cận đứng, tiệm cận ngang từ bảng biến thiên hoặc đồ thị (1 câu NLC – 0,25đ).",
        specTH:
          "Xác định phương trình tiệm cận đứng, ngang, tiệm cận xiên từ công thức hàm phân thức (1 câu NLC – 0,25đ).",
      },
      {
        id: "qng12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (2,5đ – 25%)",
        unitTitle: "Bài 4. Khảo sát sự biến thiên và vẽ đồ thị của hàm số",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: { nb: "2 (0,5đ)", th: "1 (0,25đ)", vd: "1 (0,25đ)" },
        sa: {},
        essay: {},
        competencyNote: "1 câu Đ/S (4 lệnh): 2 NB + 1 TH + 1 VD = 1,0đ",
        specNB:
          "Nhận biết tập xác định, giao điểm với các trục tọa độ, tiệm cận hoặc đạo hàm cơ bản (2 ý Đ/S).",
        specTH:
          "Xác định khoảng đơn điệu, cực trị, tâm đối xứng của đồ thị hàm số (1 ý Đ/S).",
        specVD:
          "Vận dụng đồ thị hàm số giải bài toán tương giao, khoảng cách hoặc tham số (1 ý Đ/S).",
      },
      {
        id: "qng12_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (2,5đ – 25%)",
        unitTitle: "Bài 5. Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { vd: "1 (0,5đ)" },
        essay: {},
        specVD:
          "Mô hình hóa và dùng đạo hàm tìm giá trị tối ưu (doanh thu, chi phí, thể tích, diện tích, vận tốc) trong bài toán thực tiễn (1 câu TLN – 0,5đ).",
      },

      // =====================================================================
      // GIAI ĐOẠN 2: NỬA SAU HỌC KÌ I (Tuần 11–16 — 7,5 điểm / 75%)
      // =====================================================================
      {
        id: "qng12_2_1",
        stageHeader: "GIAI ĐOẠN 2: NỬA SAU HỌC KÌ I (Tuần 11–16) — 7,5 điểm (75%)",
        chapterOrder: 2,
        chapterTitle: "Chương 2. Vectơ và hệ trục tọa độ trong không gian (4,5đ – 45%)",
        unitTitle: "Bài 7. Hệ trục tọa độ trong không gian $Oxyz$",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "2 (0,5đ)" },
        tf: { nb: "2 (0,5đ)", th: "1 (0,25đ)", vd: "1 (0,25đ)" },
        sa: {},
        essay: {},
        competencyNote: "2 NLC Biết + 1 câu Đ/S (2 NB, 1 TH, 1 VD) = 1,5đ",
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ theo $\\vec{i}, \\vec{j}, \\vec{k}$, hình chiếu vuông góc trên các trục/mặt phẳng tọa độ (2 NLC + 2 ý Đ/S).",
        specTH:
          "Tìm tọa độ điểm thỏa mãn đẳng thức vectơ hoặc tính chất hình học cơ bản trong $Oxyz$ (1 ý Đ/S).",
        specVD:
          "Vận dụng hệ trục tọa độ $Oxyz$ giải quyết bài toán định vị không gian thực tế (1 ý Đ/S).",
      },
      {
        id: "qng12_2_2",
        chapterOrder: 2,
        chapterTitle: "Chương 2. Vectơ và hệ trục tọa độ trong không gian (4,5đ – 45%)",
        unitTitle: "Bài 6 & Bài 8. Vectơ trong không gian & Biểu thức tọa độ của các phép toán vectơ",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: { nb: "1 (0,25đ)", th: "1 (0,25đ)" },
        tf: { nb: "2 (0,5đ)", th: "1 (0,25đ)", vd: "1 (0,25đ)" },
        sa: { vd: "1 (0,5đ)" },
        essay: { vd: "1 (1,0đ)" },
        boldEssay: true,
        competencyNote: "Trọng tâm Nửa sau HK1: 2 NLC + 1 Đ/S + 1 TLN VD + 1 Tự luận VD (1,0đ)",
        specNB:
          "Nhận biết phép toán vectơ trong không gian, công thức tọa độ tổng/hiệu/tích một số với vectơ, trung điểm, trọng tâm (1 NLC + 2 ý Đ/S).",
        specTH:
          "Tính tích vô hướng, độ dài vectơ, góc giữa hai vectơ bằng biểu thức tọa độ (1 NLC + 1 ý Đ/S).",
        specVD:
          "Vận dụng vectơ và biểu thức tọa độ $Oxyz$ giải bài toán tối ưu hình học/khoảng cách/góc và bài toán thực tiễn về lực, chuyển động (1 ý Đ/S + 1 TLN VD 0,5đ + 1 câu Tự luận VD 1,0đ).",
      },
      {
        id: "qng12_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (3,0đ – 30%)",
        unitTitle: "Bài 9. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "1 (0,25đ)", th: "1 (0,25đ)" },
        tf: { nb: "2 (0,5đ)", th: "1 (0,25đ)", vd: "1 (0,25đ)" },
        sa: { th: "1 (0,5đ)" },
        essay: {},
        competencyNote: "2 NLC + 1 Đ/S (2 NB, 1 TH, 1 VD) + 1 TLN Hiểu = 2,0đ",
        specNB:
          "Nhận biết công thức khoảng biến thiên $R$, xác định nhóm chứa $Q_1, Q_3$ của mẫu số liệu ghép nhóm (1 NLC + 2 ý Đ/S).",
        specTH:
          "Tính tứ phân vị $Q_1, Q_3$ và khoảng tứ phân vị $\\Delta_Q$ của mẫu số liệu ghép nhóm (1 NLC + 1 ý Đ/S + 1 TLN 0,5đ).",
        specVD:
          "Giải thích ý nghĩa và sử dụng khoảng tứ phân vị để phát hiện giá trị ngoại lệ/so sánh độ phân tán thực tiễn (1 ý Đ/S).",
      },
      {
        id: "qng12_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (3,0đ – 30%)",
        unitTitle: "Bài 10. Phương sai và độ lệch chuẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "2 (0,5đ)" },
        tf: {},
        sa: { th: "1 (0,5đ)" },
        essay: {},
        specNB:
          "Nhận biết khái niệm, công thức tính phương sai $s^2$, độ lệch chuẩn $s$ và quan hệ $s = \\sqrt{s^2}$ (2 NLC – 0,5đ).",
        specTH:
          "Tính phương sai hoặc độ lệch chuẩn của mẫu số liệu ghép nhóm (1 câu TLN – 0,5đ).",
      },
    ],
    selectionNotes: {
      title: "PHÂN BỔ 02 GIAI ĐOẠN GIẢNG DẠY — SỞ GD&ĐT QUẢNG NGÃI (KNTT)",
      items: [
        {
          symbol: "GĐ 1 (2,5đ)",
          rule: "Nửa đầu Học kì I (Tuần 1–10 — Chương 1: Ứng dụng đạo hàm): 25% tổng điểm (4 NLC + 1 Đ/S + 1 TLN = 2,5 điểm).",
        },
        {
          symbol: "GĐ 2 (7,5đ)",
          rule: "Nửa sau Học kì I (Tuần 11–16 — Chương 2 & Chương 3): 75% tổng điểm (8 NLC + 3 Đ/S + 3 TLN + 1 Tự luận Chương 2 = 7,5 điểm).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "8 câu Phần I (2,0đ) + 8 lệnh Phần II (2,0đ) + 0 TLN + 0 Tự luận",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "4 câu Phần I (1,0đ) + 4 lệnh Phần II (1,0đ) + 2 câu Phần III (1,0đ) + 0 Tự luận",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "0 Phần I + 4 lệnh Phần II (1,0đ) + 2 câu Phần III (1,0đ) + 1 câu Tự luận Chương 2 (1,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "21 câu (33 lệnh): GĐ1 Nửa đầu HK1 (2,5đ – 25%) + GĐ2 Nửa sau HK1 (7,5đ – 75%)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chuẩn Sở GD&ĐT Quảng Ngãi năm học 2026–2027 (Sách KNTT – 90 phút – 21 câu / 33 lệnh – 10,0 điểm) với 4 phần: Phần I (12 NLC = 3,0đ: 8 Biết, 4 Hiểu), Phần II (4 Đ/S [16 lệnh] = 4,0đ: MỖI CÂU ĐÚNG 2 Biết + 1 Hiểu + 1 VD), Phần III (4 TLN = 2,0đ: 2 Hiểu, 2 VD), Phần IV (ĐÚNG 1 câu Tự luận mức Vận dụng = 1,0đ thuộc Chương 2: Bài 6 & Bài 8 Vectơ & Biểu thức tọa độ).",
      "Phân bổ đúng 2 giai đoạn: NỬA ĐẦU HK1 (2,5đ — Chương 1): Bài 1 [1 NLC NB], Bài 2 [1 NLC TH], Bài 3 [1 NLC NB + 1 NLC TH], Bài 4 [1 Đ/S: 2NB-1TH-1VD], Bài 5 [1 TLN VD]; NỬA SAU HK1 (7,5đ — Chương 2 & 3): Bài 7 [2 NLC NB + 1 Đ/S: 2NB-1TH-1VD], Bài 6&8 [1 NLC NB + 1 NLC TH + 1 Đ/S: 2NB-1TH-1VD + 1 TLN VD + 1 Tự luận VD 1,0đ], Bài 9 [1 NLC NB + 1 NLC TH + 1 Đ/S: 2NB-1TH-1VD + 1 TLN TH], Bài 10 [2 NLC NB + 1 TLN TH].",
      "Tỉ lệ mức độ nhận thức bắt buộc: 40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ).",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (Nửa đầu HK1: 2,5đ + Nửa sau HK1: 7,5đ): P.I 12 NLC (3,0đ) + P.II 4 Đ/S (4,0đ) + P.III 4 TLN (2,0đ) + P.IV 1 Tự luận Chương 2 (1,0đ). Tỉ lệ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },
];
