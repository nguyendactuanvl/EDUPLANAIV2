// ============================================================================
// ĐỢT 6: MẪU 20 — TOÁN 12 CUỐI HK1 SỞ GD&ĐT TỈNH PHÚ THỌ (2026–2027)
// 100% TNKQ (24 câu / 30 lệnh – 10,0 điểm) — 0,35đ/NLC | 0,25đ/ý Đ-S | 0,5đ/TLN
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–5
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH6: ProvincialExamTemplate[] = [
  // =========================================================================
  // 20. SỞ GD&ĐT TỈNH PHÚ THỌ — TOÁN 12 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_pt_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Phú Thọ 2026-2027] Cuối HK1 - Toán 12 (100% TNKQ: 24 câu / 30 lệnh)",
    provinceShort: "Tỉnh Phú Thọ",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH PHÚ THỌ",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 60,
    legalBasis:
      "Khung 100% TNKQ (24 câu / 30 lệnh – 10,0 điểm) – Sở GD&ĐT tỉnh Phú Thọ (SGK KNTT)",
    totalQuestionsText:
      "24 câu / 30 lệnh hỏi – 10,0 điểm (20 NLC [I.1–I.20] + 2 Đ/S [8 ý: II.1, II.2] + 2 TLN [III.1, III.2])",
    levelRatioText:
      "NB 60% (5,95đ ~ 6,0đ) – TH 20% (2,05đ ~ 2,0đ) – VD 20% (2,00đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai): 2 câu / 8 ý (II.1, II.2), CHẤM RIÊNG 0,25 điểm cho mỗi ý trả lời đúng (tối đa 1,0đ/câu, tổng 2,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 20 NLC (I.1–I.20)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (7,0 điểm)",
        questionCount: 20,
        itemCount: 20,
        points: 7.0,
        pointPerItemText: "0,35 điểm / câu",
        breakdownText: "17 NB (I.1–I.17) + 3 TH (I.18–I.20)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 2 Đ/S (8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "0,25 điểm / ý (tối đa 1,0đ / câu)",
        breakdownText: "4 TH (II.1a, 1b, 2a, 2b) + 4 VD (II.1c, 1d, 2c, 2d)",
        scoringRule: "Chấm riêng 0,25đ / ý đúng (tối đa 1,0đ / câu)",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 2 TLN (III.1–III.2)",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 VD cao (III.1, III.2)",
      },
    ],
    units: [
      // TT 1 – Chương I (4,65đ – 46,5%)
      {
        id: "pt12_c1_b1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (4,65đ – 46,5%)",
        unitTitle: "Bài 1. Tính đơn điệu và cực trị của hàm số",
        percentText: "10,5%",
        pointsText: "1,05đ",
        mc: { nb: "I.1, I.2 (0,70đ)", th: "I.18 (0,35đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tính đồng biến, nghịch biến qua dấu $f'(x)$; nhận biết đơn điệu, điểm cực trị, giá trị cực trị qua BBT hoặc đồ thị (I.1, I.2).",
        specTH:
          "Xác định tính đồng biến, nghịch biến, cực trị khi biết biểu thức hàm số (I.18).",
      },
      {
        id: "pt12_c1_b2",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (4,65đ – 46,5%)",
        unitTitle: "Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "7,0%",
        pointsText: "0,70đ",
        mc: { nb: "I.3 (0,35đ)", th: "I.19 (0,35đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết GTLN, GTNN trên tập hợp cho trước qua đồ thị hoặc BBT (I.3).",
        specTH:
          "Xác định GTLN, GTNN bằng đạo hàm trong trường hợp đơn giản (I.19).",
      },
      {
        id: "pt12_c1_b3",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (4,65đ – 46,5%)",
        unitTitle: "Bài 3. Đường tiệm cận của đồ thị hàm số",
        percentText: "7,0%",
        pointsText: "0,70đ",
        mc: { nb: "I.4, I.5 (0,70đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết hình ảnh hình học của TCN, TCĐ, TCX; nhận biết TCĐ, TCX của các hàm phân thức (I.4, I.5).",
      },
      {
        id: "pt12_c1_b4",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (4,65đ – 46,5%)",
        unitTitle: "Bài 4. Khảo sát sự biến thiên và vẽ đồ thị của hàm số",
        percentText: "17,0%",
        pointsText: "1,70đ",
        mc: { nb: "I.6 (0,35đ)", th: "I.20 (0,35đ)" },
        tf: { th: "II.1a, II.1b (0,50đ)", vd: "II.1c, II.1d (0,50đ)" },
        sa: {},
        essay: {},
        specNB:
          "Nhận biết hình dạng đồ thị các hàm số thường gặp (I.6).",
        specTH:
          "Nhận biết tâm đối xứng (II.1a); khảo sát tập xác định, chiều biến thiên, cực trị, tiệm cận, BBT và đồ thị hàm bậc ba, phân thức bậc nhất/bậc nhất, bậc hai/bậc nhất (I.20, II.1b).",
        specVD:
          "Vận dụng kết quả khảo sát hàm số (điểm cực trị, đường tiệm cận, tính chất hình học đồ thị) giải quyết bài toán liên quan (II.1c, II.1d).",
      },
      {
        id: "pt12_c1_b5",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (4,65đ – 46,5%)",
        unitTitle:
          "Bài 5. Ứng dụng đạo hàm giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: { vd: "III.1 (0,50đ)" },
        essay: {},
        specVD:
          "Vận dụng đạo hàm và khảo sát hàm số giải quyết bài toán thực tiễn (mức độ vận dụng cao) (III.1).",
      },
      // TT 2 – Chương II (4,30đ – 43,0%)
      {
        id: "pt12_c2_b6",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (4,3đ – 43,0%)",
        unitTitle: "Bài 6. Vectơ trong không gian",
        percentText: "12,0%",
        pointsText: "1,20đ",
        mc: { nb: "I.7, I.8 (0,70đ)" },
        tf: {},
        sa: { vd: "III.2 (0,50đ)" },
        essay: {},
        specNB:
          "Nhận biết vectơ và các phép toán vectơ trong không gian (tổng, hiệu, tích số với vectơ, tích vô hướng) (I.7, I.8).",
        specVD:
          "Vận dụng vectơ và các phép toán vectơ trong không gian để giải toán (mức độ vận dụng cao) (III.2).",
      },
      {
        id: "pt12_c2_b7",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (4,3đ – 43,0%)",
        unitTitle: "Bài 7. Hệ trục tọa độ trong không gian",
        percentText: "7,0%",
        pointsText: "0,70đ",
        mc: { nb: "I.9, I.10 (0,70đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tọa độ của điểm, tọa độ của vectơ đối với hệ trục tọa độ $Oxyz$ (I.9, I.10).",
      },
      {
        id: "pt12_c2_b8",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (4,3đ – 43,0%)",
        unitTitle: "Bài 8. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "24,0%",
        pointsText: "2,40đ",
        mc: { nb: "I.11, I.12, I.13, I.14 (1,40đ)" },
        tf: { th: "II.2a, II.2b (0,50đ)", vd: "II.2c, II.2d (0,50đ)" },
        sa: {},
        essay: {},
        specNB:
          "Xác định độ dài vectơ khi biết tọa độ hai đầu mút và biểu thức tọa độ các phép toán vectơ đơn giản (I.11–I.14).",
        specTH:
          "Xác định tọa độ điểm, độ dài vectơ và biểu thức tọa độ các phép toán vectơ trong mô hình không gian gắn hệ trục tọa độ (II.2a, II.2b).",
        specVD:
          "Vận dụng tọa độ vectơ và biểu thức tọa độ các phép toán vectơ giải toán và bài toán thực tiễn (II.2c, II.2d).",
      },
      // TT 3 – Chương III (1,05đ – 10,5%)
      {
        id: "pt12_c3_b9",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (1,05đ – 10,5%)",
        unitTitle: "Bài 9. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,0%",
        pointsText: "0,70đ",
        mc: { nb: "I.15, I.16 (0,70đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Tính khoảng biến thiên; nhận biết công thức khoảng tứ phân vị và xác định nhóm chứa tứ phân vị (I.15, I.16).",
      },
      {
        id: "pt12_c3_b10",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (1,05đ – 10,5%)",
        unitTitle: "Bài 10. Phương sai và độ lệch chuẩn",
        percentText: "3,5%",
        pointsText: "0,35đ",
        mc: { nb: "I.17 (0,35đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Tính số đặc trưng trường hợp đơn giản (độ lệch chuẩn khi biết phương sai) (I.17).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết",
        detailText: "17 câu Phần I (I.1–I.17 × 0,35đ)",
        pointsText: "5,95đ (~6,0đ)",
        percentText: "59,5% (~60%)",
      },
      {
        levelLabel: "Thông hiểu",
        detailText:
          "3 câu Phần I (I.18–I.20 × 0,35đ = 1,05đ) + 4 ý Phần II (II.1a, 1b, 2a, 2b × 0,25đ = 1,00đ)",
        pointsText: "2,05đ (~2,0đ)",
        percentText: "20,5% (~20%)",
      },
      {
        levelLabel: "Vận dụng",
        detailText:
          "4 ý Phần II (II.1c, 1d, 2c, 2d × 0,25đ = 1,00đ) + 2 câu Phần III VD cao (III.1, III.2 × 0,50đ = 1,00đ)",
        pointsText: "2,00đ",
        percentText: "20,0%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "24 câu / 30 lệnh (20 NLC × 0,35đ + 2 Đ/S [8 ý × 0,25đ] + 2 TLN × 0,50đ)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (KHÔNG có Tự luận, essay = []): 20 câu Phần I (0,35đ/câu = 7,0đ), 2 câu Phần II Đúng – Sai (8 ý, chấm riêng 0,25đ/ý = 2,0đ), 2 câu Phần III Trả lời ngắn mức vận dụng cao (0,50đ/câu = 1,0đ).",
      "Phần I (mc): ĐÚNG 20 câu với codeLabel chính xác từ 'I.1' đến 'I.20': I.1–I.2 (Bài 1 NB), I.3 (Bài 2 NB), I.4–I.5 (Bài 3 NB), I.6 (Bài 4 NB), I.7–I.8 (Bài 6 NB), I.9–I.10 (Bài 7 NB), I.11–I.14 (Bài 8 NB), I.15–I.16 (Bài 9 NB), I.17 (Bài 10 NB), I.18 (Bài 1 TH), I.19 (Bài 2 TH), I.20 (Bài 4 TH).",
      "Phần II (tf): ĐÚNG 2 câu với codeLabel 'II.1' (Bài 4 Khảo sát sự biến thiên và vẽ đồ thị hàm số) và 'II.2' (Bài 8 Biểu thức tọa độ các phép toán vectơ trong Oxyz); trong mỗi câu BẮT BUỘC ý a, b mức TH (II.1a về tâm đối xứng; II.1b về khảo sát BBT/đồ thị; II.2a, II.2b xác định tọa độ/độ dài/biểu thức tọa độ trong mô hình gắn hệ trục) và ý c, d mức VD (II.1c, d vận dụng kết quả khảo sát; II.2c, d giải toán và bài toán thực tiễn trong Oxyz).",
      "Phần III (sa): ĐÚNG 2 câu với codeLabel 'III.1' (Bài 5: mức độ VẬN DỤNG CAO — ứng dụng đạo hàm giải quyết bài toán thực tiễn tối ưu) và 'III.2' (Bài 6: mức độ VẬN DỤNG CAO — vận dụng vectơ và các phép toán vectơ trong không gian để giải toán). Đáp số trường 'answer' tối đa 4 kí tự (kể cả dấu '-' và dấu ',').",
    ],
    scoringSummaryNote:
      "P.I (20 câu NLC): 0,35đ/câu = 7,0đ | P.II (2 câu Đ/S – 8 ý): CHẤM RIÊNG 0,25đ/ý đúng (tối đa 1,0đ/câu) = 2,0đ | P.III (2 câu TLN VD cao): 0,50đ/câu = 1,0đ.",
  },
];
