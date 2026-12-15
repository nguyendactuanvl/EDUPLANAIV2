// ============================================================================
// ĐỢT 10: MẪU 31 – 32 (TOÁN 12 — 2026–2027)
// - Mẫu 31: Sở GD&ĐT TP. Cần Thơ — Cuối HK1 Toán 12 (TB số 334/TB-SGDĐT ngày 14/12/2026 - 10 Bài học & Mã NL)
// - Mẫu 32: Sở GD&ĐT Hà Nội — Cuối HK1 Toán 12 (Dự thảo 02/12/2026 - QĐ 764: Gộp Đ/S ND1+ND2)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–9
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH10: ProvincialExamTemplate[] = [
  // =========================================================================
  // 31. SỞ GD&ĐT TP. CẦN THƠ — TOÁN 12 — CUỐI HK1 (TB SỐ 334/TB-SGDĐT NGÀY 14/12/2026)
  // =========================================================================
  {
    id: "prov_ct_2026_toan12_ck1",
    optionLabel:
      "[Sở GD TP. Cần Thơ 2026-2027] Cuối HK1 - Toán 12 (TB số 334/TB-SGDĐT ngày 14/12/2026)",
    provinceShort: "TP. Cần Thơ",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. CẦN THƠ",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "TB số 334/TB-SGDĐT ngày 14/12/2026 – Sở GD&ĐT TP. Cần Thơ (100% TNKQ – 34 lệnh hỏi – 10 Bài học gắn mã chỉ báo Năng lực)",
    totalQuestionsText:
      "34 lệnh hỏi / 10,0 điểm: 12 câu P.I (3,0đ) + 4 câu P.II [16 ý] (4,0đ) + 6 câu P.III (3,0đ)",
    levelRatioText:
      "40% Biết (16 lệnh – 4,0đ) – 30% Hiểu (12 lệnh – 3,0đ) – 30% Vận dụng (6 lệnh – 3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasCompetencyCodes: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (TN Đúng – Sai): 4 câu / 16 ý, chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ), tổng 4,0 điểm (40%).",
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
        breakdownText: "8 Biết + 4 Hiểu + 0 VD",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 4 Đ/S (16 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "8 Biết + 8 Hiểu + 0 VD",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "0 Biết + 0 Hiểu + 6 VD",
      },
    ],
    units: [
      // Chương I (5,25 điểm - 18 lệnh)
      {
        id: "ct12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (5,25đ – 18 lệnh)",
        unitTitle: "Bài 1. Tính đơn điệu và cực trị của hàm số",
        percentText: "15% (6 lệnh)",
        pointsText: "1,50đ",
        mc: { nb: "1 (TD1.2)", th: "1 (GQ1.4)" },
        tf: { nb: "2 (GQ1.2)", th: "2 (1 TD3.3, 1 GQ1.4)" },
        sa: {},
        essay: {},
        competencyNote:
          "TN: 1 Biết (TD1.2), 1 Hiểu (GQ1.4) | Đ/S: 2 Biết (GQ1.2), 2 Hiểu (1 TD3.3, 1 GQ1.4).",
        specNB:
          "Nhận biết khoảng đồng biến/nghịch biến, điểm cực trị từ BBT/đồ thị (1 TN: TD1.2; 2 ý Đ/S: GQ1.2).",
        specTH:
          "Xét tính đơn điệu, cực trị hàm số và suy luận tính chất từ đạo hàm/đồ thị (1 TN: GQ1.4; 2 ý Đ/S: 1 TD3.3, 1 GQ1.4).",
      },
      {
        id: "ct12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (5,25đ – 18 lệnh)",
        unitTitle: "Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "7,5% (3 lệnh)",
        pointsText: "0,75đ",
        mc: { th: "1 (GQ2.1)" },
        tf: { nb: "1 (GQ1.2)", th: "1 (GQ2.1)" },
        sa: {},
        essay: {},
        competencyNote: "TN: 1 Hiểu (GQ2.1) | Đ/S: 1 Biết (GQ1.2), 1 Hiểu (GQ2.1).",
        specNB:
          "Nhận biết GTLN, GTNN của hàm số trên đoạn/khoảng qua BBT hoặc đồ thị (1 ý Đ/S: GQ1.2).",
        specTH:
          "Tìm GTLN, GTNN của hàm số trên đoạn $[a; b]$ hoặc khoảng cho trước (1 TN: GQ2.1; 1 ý Đ/S: GQ2.1).",
      },
      {
        id: "ct12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (5,25đ – 18 lệnh)",
        unitTitle: "Bài 3. Đường tiệm cận của đồ thị hàm số",
        percentText: "10% (4 lệnh)",
        pointsText: "1,00đ",
        mc: {},
        tf: { nb: "1 (TD1.2)", th: "3 (2 TD2.1, 1 GQ1.4)" },
        sa: {},
        essay: {},
        competencyNote: "Đ/S: 1 Biết (TD1.2), 3 Hiểu (2 TD2.1, 1 GQ1.4).",
        specNB:
          "Nhận biết tiệm cận đứng, ngang, xiên qua giới hạn/đồ thị/BBT (1 ý Đ/S: TD1.2).",
        specTH:
          "Xác định phương trình đường tiệm cận đứng, ngang, xiên của đồ thị hàm phân thức (3 ý Đ/S: 2 TD2.1, 1 GQ1.4).",
      },
      {
        id: "ct12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (5,25đ – 18 lệnh)",
        unitTitle: "Bài 4. Khảo sát sự biến thiên và vẽ đồ thị của hàm số",
        percentText: "10% (3 lệnh)",
        pointsText: "1,00đ",
        mc: {},
        tf: { nb: "1 (TD1.2)", th: "1 (GQ1.3)" },
        sa: { vd: "1 (GQ3.1)" },
        essay: {},
        competencyNote:
          "Đ/S: 1 Biết (TD1.2), 1 Hiểu (GQ1.3) | TLN: 1 VD (GQ3.1).",
        specNB:
          "Nhận diện dạng đồ thị hàm bậc ba, phân thức bậc nhất/bậc nhất, bậc hai/bậc nhất (1 ý Đ/S: TD1.2).",
        specTH:
          "Đọc dấu hệ số $a, b, c, d$ hoặc giao điểm/tâm đối xứng từ đồ thị/BBT (1 ý Đ/S: GQ1.3).",
        specVD:
          "Vận dụng khảo sát hàm số giải bài toán tham số hoặc giao điểm/đồ thị (1 TLN: GQ3.1).",
      },
      {
        id: "ct12_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (5,25đ – 18 lệnh)",
        unitTitle: "Bài 5. Ứng dụng đạo hàm giải quyết vấn đề thực tiễn",
        percentText: "10% (2 lệnh)",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: { vd: "2 (1 MH2.1, 1 MH1.1)" },
        essay: {},
        competencyNote: "TLN: 2 VD (1 MH2.1, 1 MH1.1).",
        specVD:
          "Thiết lập hàm mục tiêu và dùng đạo hàm tìm GTLN/GTNN trong bài toán tối ưu thực tiễn (kinh tế, hình học, vật lí) (2 TLN: 1 MH2.1, 1 MH1.1).",
      },
      // Chương II (3,75 điểm - 13 lệnh)
      {
        id: "ct12_2_6",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (3,75đ – 13 lệnh)",
        unitTitle: "Bài 6. Vectơ trong không gian",
        percentText: "17,5% (7 lệnh)",
        pointsText: "1,75đ",
        mc: { nb: "4 (3 TD1.2, 1 GQ1.2)" },
        tf: { nb: "3 (TD1.2)" },
        sa: {},
        essay: {},
        competencyNote: "TN: 4 Biết (3 TD1.2, 1 GQ1.2) | Đ/S: 3 Biết (TD1.2).",
        specNB:
          "Nhận biết vectơ cùng phương, cùng hướng, bằng nhau, quy tắc hình hộp/ba điểm, góc giữa hai vectơ và tích vô hướng trong không gian (4 TN: 3 TD1.2, 1 GQ1.2; 3 ý Đ/S: TD1.2).",
      },
      {
        id: "ct12_2_7",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (3,75đ – 13 lệnh)",
        unitTitle: "Bài 7. Hệ trục tọa độ trong không gian",
        percentText: "7,5% (3 lệnh)",
        pointsText: "0,75đ",
        mc: { nb: "3 (2 GQ1.2, 1 TD1.2)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "TN: 3 Biết (2 GQ1.2, 1 TD1.2).",
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ theo hệ $Oxyz$, hình chiếu lên các trục/mặt phẳng tọa độ (3 TN: 2 GQ1.2, 1 TD1.2).",
      },
      {
        id: "ct12_2_8",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (3,75đ – 13 lệnh)",
        unitTitle: "Bài 8. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "12,5% (3 lệnh)",
        pointsText: "1,25đ",
        mc: {},
        tf: { th: "1 (GQ2.1)" },
        sa: { vd: "2 (1 MH2.1, 1 MH1.1)" },
        essay: {},
        competencyNote:
          "Đ/S: 1 Hiểu (GQ2.1) | TLN: 2 VD (1 MH2.1, 1 MH1.1).",
        specTH:
          "Tính tọa độ tổng/hiệu/tích vô hướng, độ dài vectơ, góc giữa hai vectơ hoặc trọng tâm/trung điểm (1 ý Đ/S: GQ2.1).",
        specVD:
          "Vận dụng biểu thức tọa độ vectơ giải bài toán thực tiễn không gian $Oxyz$ (lực, chuyển động, khoảng cách, kiến trúc) (2 TLN: 1 MH2.1, 1 MH1.1).",
      },
      // Chương III (1,0 điểm - 3 lệnh)
      {
        id: "ct12_3_9",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (1,0đ – 3 lệnh)",
        unitTitle: "Bài 9. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "2,5% (1 lệnh)",
        pointsText: "0,25đ",
        mc: { th: "1 (GQ1.4)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "TN: 1 Hiểu (GQ1.4).",
        specTH:
          "Tính khoảng biến thiên $R$ hoặc khoảng tứ phân vị $\\Delta_Q$ của mẫu số liệu ghép nhóm (1 TN: GQ1.4).",
      },
      {
        id: "ct12_3_10",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (1,0đ – 3 lệnh)",
        unitTitle: "Bài 10. Phương sai và độ lệch chuẩn",
        percentText: "7,5% (2 lệnh)",
        pointsText: "0,75đ",
        mc: { th: "1 (TD2.1)" },
        tf: {},
        sa: { vd: "1 (GQ3.2)" },
        essay: {},
        competencyNote: "TN: 1 Hiểu (TD2.1) | TLN: 1 VD (GQ3.2).",
        specTH:
          "Tính phương sai $s^2$ hoặc độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (1 TN: TD2.1).",
        specVD:
          "Vận dụng phương sai và độ lệch chuẩn đánh giá mức độ phân tán/ổn định trong bài toán thực tế (1 TLN: GQ3.2).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "8 câu Phần I + 8 ý Phần II + 0 câu Phần III",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "4 câu Phần I + 8 ý Phần II + 0 câu Phần III",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "0 câu Phần I + 0 ý Phần II + 6 câu Phần III",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh hỏi (12 NLC + 4 Đ/S [16 ý] + 6 TLN)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm gồm 34 lệnh hỏi (10,0 điểm): Phần I 12 câu NLC (8 NB, 4 TH, 0 VD = 3,0đ); Phần II 4 câu Đúng/Sai = 16 ý (8 NB, 8 TH, 0 VD = 4,0đ); Phần III 6 câu Trả lời ngắn (toàn bộ 6 câu đều ở mức Vận dụng = 3,0đ).",
      "Tỉ lệ mức độ nhận thức bắt buộc: 40% Biết (16 lệnh) – 30% Hiểu (12 lệnh) – 30% Vận dụng (6 lệnh).",
      "Bám sát đúng 10 Bài học và gắn đúng mã chỉ báo năng lực (`TD1.2`, `TD2.1`, `TD3.3`, `GQ1.2`, `GQ1.3`, `GQ1.4`, `GQ2.1`, `GQ3.1`, `GQ3.2`, `MH1.1`, `MH2.1`) vào trường `competencyCode` cho từng câu/ý.",
      "Chương I chiếm 5,25đ (18 lệnh); Chương II chiếm 3,75đ (13 lệnh); Chương III chiếm 1,0đ (3 lệnh). Riêng Phần III gồm 6 câu VD: 1 câu Bài 4 (GQ3.1), 2 câu Bài 5 (MH2.1, MH1.1), 2 câu Bài 8 (MH2.1, MH1.1), 1 câu Bài 10 (GQ3.2).",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (34 lệnh): Phần I (12 × 0,25đ = 3,0đ) + Phần II (4 câu × 1,0đ bậc thang 0,1–0,25–0,5–1,0 = 4,0đ) + Phần III (6 × 0,5đ = 3,0đ). Tỉ lệ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },

  // =========================================================================
  // 32. SỞ GD&ĐT HÀ NỘI — TOÁN 12 — CUỐI HK1 (DỰ THẢO 02/12/2026 - QĐ 764)
  // =========================================================================
  {
    id: "prov_hn_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Hà Nội 2026-2027] Cuối HK1 - Toán 12 (Dự thảo 02/12/2026 - QĐ 764: Gộp Đ/S ND1+ND2)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Dự thảo 02/12/2026 theo QĐ 764/QĐ-BGDĐT – Sở GD&ĐT Hà Nội (Gộp Phần II Đúng/Sai giữa Nội dung 1 & Nội dung 2)",
    totalQuestionsText:
      "34 lệnh hỏi / 10,0 điểm: 12 câu P.I (3,0đ) + 4 câu P.II [16 ý] (4,0đ) + 6 câu P.III (3,0đ)",
    levelRatioText:
      "47,0% Biết (16 lệnh) – 41,2% Hiểu (14 lệnh) – 11,8% Vận dụng (4 lệnh)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai): 4 câu / 16 ý, chấm bậc thang chuẩn Bộ GD&ĐT (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ), tổng 4,0 điểm.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "8 Biết + 4 Hiểu + 0 VD",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 4 Đ/S (16 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "8 Biết + 6 Hiểu + 2 VD (ND1+ND2: 3 câu; ND3: 1 câu)",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (3,0 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "0 Biết + 4 Hiểu + 2 VD",
      },
    ],
    units: [
      {
        id: "hn12_nd1",
        chapterOrder: 1,
        chapterTitle:
          "Nội dung 1: Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số",
        unitTitle:
          "1.1 Tính đơn điệu & cực trị; 1.2 GTLN–GTNN; 1.3 Đường tiệm cận; 1.4 Khảo sát & vẽ đồ thị; 1.5 Ứng dụng thực tiễn",
        percentText: "26 lệnh (76,5% lệnh)",
        pointsText: "8,25đ (ND1+ND2)",
        mc: { nb: "3", th: "2", vd: "0" },
        tf: { nb: "5", th: "5", vd: "2" },
        sa: { nb: "0", th: "2", vd: "1" },
        essay: {},
        tfRowSpan: 2,
        percentRowSpan: 2,
        competencyNote:
          "Phần II (Đúng/Sai) gộp chung Nội dung 1 + Nội dung 2: tổng 3 câu (12 ý) gồm 5 Biết, 5 Hiểu, 2 VD (tổng cộng 26 lệnh cho cả ND1 & ND2).",
        specNB:
          "Nhận biết tính đơn điệu, cực trị, GTLN–GTNN, tiệm cận và dạng đồ thị (3 NLC; phần NB trong 3 câu Đ/S gộp ND1+ND2).",
        specTH:
          "Tìm khoảng đơn điệu, cực trị, GTLN–GTNN, tiệm cận, đọc tính chất đồ thị hàm số (2 NLC; 2 TLN; phần TH trong 3 câu Đ/S gộp ND1+ND2).",
        specVD:
          "Giải bài toán thực tiễn và tham số tổng hợp ứng dụng đạo hàm (1 TLN; phần VD trong 3 câu Đ/S gộp ND1+ND2).",
      },
      {
        id: "hn12_nd2",
        chapterOrder: 2,
        chapterTitle: "Nội dung 2: Vectơ và hệ trục tọa độ trong không gian",
        unitTitle:
          "2.1 Vectơ trong không gian; 2.2 Hệ trục tọa độ trong không gian; 2.3 Biểu thức tọa độ các phép toán vectơ",
        percentText: "Gộp cùng ND1 (26 lệnh)",
        mc: { nb: "3", th: "1", vd: "0" },
        tf: {},
        sa: { nb: "0", th: "2", vd: "1" },
        essay: {},
        tfMergedSkip: true,
        percentMergedSkip: true,
        competencyNote:
          "Phần II (Đúng/Sai) được gộp ô chung với Nội dung 1 (tổng 3 câu Đ/S = 12 ý: 5 Biết, 5 Hiểu, 2 VD).",
        specNB:
          "Nhận biết vectơ trong không gian, tọa độ điểm và tọa độ vectơ trong $Oxyz$ (3 NLC; kết hợp ý NB trong 3 câu Đ/S gộp ND1+ND2).",
        specTH:
          "Tính tích vô hướng, độ dài, góc, phép toán tọa độ vectơ trong không gian (1 NLC; 2 TLN; kết hợp ý TH trong 3 câu Đ/S gộp ND1+ND2).",
        specVD:
          "Vận dụng biểu thức tọa độ vectơ vào bài toán hình học không gian và thực tiễn (1 TLN; kết hợp ý VD trong 3 câu Đ/S gộp ND1+ND2).",
      },
      {
        id: "hn12_nd3",
        chapterOrder: 3,
        chapterTitle:
          "Nội dung 3: Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
        unitTitle:
          "3.1 Khoảng biến thiên & khoảng tứ phân vị; 3.2 Phương sai & độ lệch chuẩn",
        percentText: "8 lệnh (23,5% lệnh)",
        pointsText: "1,75đ",
        mc: { nb: "2", th: "1", vd: "0" },
        tf: { nb: "3", th: "1", vd: "0" },
        sa: { nb: "0", th: "0", vd: "0" },
        essay: {},
        competencyNote: "Tổng 8 lệnh hỏi (3 NLC + 1 câu Đ/S [4 ý: 3 Biết, 1 Hiểu]).",
        specNB:
          "Nhận biết công thức, ý nghĩa khoảng biến thiên, khoảng tứ phân vị, phương sai và độ lệch chuẩn mẫu số liệu ghép nhóm (2 NLC; 3 ý Đ/S).",
        specTH:
          "Tính và so sánh mức độ phân tán của hai mẫu số liệu ghép nhóm bằng $R, \\Delta_Q, s^2, s$ (1 NLC; 1 ý Đ/S).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "8 câu Phần I + 8 ý Phần II + 0 câu Phần III",
        pointsText: "16 lệnh",
        percentText: "47,0%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "4 câu Phần I + 6 ý Phần II + 4 câu Phần III",
        pointsText: "14 lệnh",
        percentText: "41,2%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "0 câu Phần I + 2 ý Phần II + 2 câu Phần III",
        pointsText: "4 lệnh",
        percentText: "11,8%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh hỏi (12 NLC + 4 Đ/S [16 ý] + 6 TLN) = 10,0 điểm",
        pointsText: "34 lệnh",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm gồm 34 lệnh hỏi (10,0 điểm): Phần I 12 câu NLC (8 Biết, 4 Hiểu, 0 VD = 3,0đ); Phần II 4 câu Đúng/Sai = 16 ý (8 Biết, 6 Hiểu, 2 VD = 4,0đ); Phần III 6 câu Trả lời ngắn (0 Biết, 4 Hiểu, 2 VD = 3,0đ).",
      "BẮT BUỘC tuân thủ chính xác tỉ lệ số lệnh hỏi chuẩn Sở GD&ĐT Hà Nội: 47,0% Biết (ĐÚNG 16 lệnh) – 41,2% Hiểu (ĐÚNG 14 lệnh) – 11,8% Vận dụng (ĐÚNG 4 lệnh).",
      "Phân bổ Phần I (12 NLC): Nội dung 1 (Hàm số) 5 câu (3 Biết, 2 Hiểu); Nội dung 2 (Vectơ & Oxyz) 4 câu (3 Biết, 1 Hiểu); Nội dung 3 (Thống kê) 3 câu (2 Biết, 1 Hiểu).",
      "Phân bổ Phần II (4 Đ/S = 16 ý): Gộp Nội dung 1 + Nội dung 2 đúng 3 câu (12 ý gồm 5 Biết, 5 Hiểu, 2 VD — có thể gồm 1–2 câu hàm số, 1 câu Oxyz hoặc 1 câu liên hợp ND1+ND2); Nội dung 3 (Thống kê) đúng 1 câu (4 ý gồm 3 Biết, 1 Hiểu, 0 VD).",
      "Phân bổ Phần III (6 TLN): Nội dung 1 đúng 3 câu (2 Hiểu, 1 VD); Nội dung 2 đúng 3 câu (2 Hiểu, 1 VD); Nội dung 3 có 0 câu TLN.",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (34 lệnh): Phần I (12 × 0,25đ = 3,0đ) + Phần II (4 câu × 1,0đ bậc thang = 4,0đ) + Phần III (6 × 0,5đ = 3,0đ). Tỉ lệ số lệnh: 47,0% Biết (16) – 41,2% Hiểu (14) – 11,8% VD (4).",
  },
];
