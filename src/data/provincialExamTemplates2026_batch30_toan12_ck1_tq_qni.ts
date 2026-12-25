// ============================================================================
// ĐỢT 30: BỘ 02 MẪU CHUẨN CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12 (NĂM HỌC 2026–2027)
// 1. Sở GD&ĐT Tuyên Quang (90 phút | 7,0đ TN + 3,0đ TL | 21 câu / 27 lệnh | 30%–55%–15%)
// 2. Sở GD&ĐT Quảng Ninh (90 phút | TN 100% | 22 câu / 34 lệnh | 30%–50%–20% | Đ/S tuyến tính 0,25đ/ý)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH30_TOAN12_CK1_TQ_QNI: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT TUYÊN QUANG – CUỐI HK1 TOÁN 12 (90 phút | 7,0đ TN + 3,0đ TL)
  // =========================================================================
  {
    id: "prov_tq_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD Tuyên Quang 2026-2027] Cuối HK1 - Toán 12 (Chuẩn 4 phần: 7,0đ TN + 3,0đ TL • 27 lệnh • 30-55-15)",
    provinceShort: "Tỉnh Tuyên Quang",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH TUYÊN QUANG",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT tỉnh Tuyên Quang (7,0đ TN + 3,0đ TL | 21 câu chính / 27 lệnh hỏi | Chương I: 30% – Chương II: 55% – Chương III: 15%)",
    totalQuestionsText:
      "21 câu chính (27 lệnh hỏi) / 10,0 điểm: Phần I (12 NLC: 3,0đ) + Phần II (02 Đ/S [8 ý]: 2,0đ) + Phần III (04 TLN: 2,0đ) + Phần IV (03 Tự luận: 3,0đ)",
    levelRatioText:
      "40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (7 lệnh = 3,0đ) – 30% Vận dụng (4 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 02 câu / 8 ý (tổng 2,0 điểm). Mỗi câu tối đa 1,0đ theo thang lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I – TN Nhiều lựa chọn",
        fullLabel:
          "PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (12 câu × 0,25đ = 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "Chương I (6 câu), Chương II (4 câu), Chương III (2 câu) – 12 Biết",
      },
      {
        key: "tf",
        shortLabel: "Phần II – TN Đúng – Sai",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (02 câu / 8 ý = 2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0 điểm / câu (4 ý a, b, c, d)",
        breakdownText: "Câu 1 (Chương II – Oxyz), Câu 2 (Chương I – Hàm phân thức bậc 2/bậc 1): 4 Biết + 4 Hiểu",
        scoringRule:
          "Đúng 1 ý: 0,1đ | Đúng 2 ý: 0,25đ | Đúng 3 ý: 0,5đ | Đúng 4 ý: 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III – TN Trả lời ngắn",
        fullLabel:
          "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (04 câu × 0,5đ = 2,0 điểm – 20%)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "Chương II (3 câu: C1, C3, C4), Chương I (1 câu: C2 – Tối ưu y học)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV – Tự luận",
        fullLabel:
          "PHẦN IV. TỰ LUẬN (03 câu × 1,0đ = 3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 3,
        points: 3.0,
        pointPerItemText: "1,0 điểm / câu",
        breakdownText: "Chương II (C1, C2 – 2,0đ), Chương III (C3 – 1,0đ)",
      },
    ],
    units: [
      {
        id: "tq12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ)",
        unitTitle:
          "Đơn điệu, cực trị, GTLN – GTNN, tiệm cận, hàm phân thức bậc 2/bậc 1 & mô hình y học",
        percentText: "30,0%",
        pointsText: "3,0đ",
        mc: { nb: "6" },
        tf: { nb: "2 (C2a,2b)", th: "2 (C2c,2d)" },
        sa: { vd: "1 (C2)" },
        essay: {},
        competencyNote:
          "Chương I: 6 NLC (1,5đ) + 1 câu Đ/S [4 ý: C2] (1,0đ) + 1 TLN [C2] (0,5đ) = 11 lệnh = 3,0đ (30,0%).",
        specNB:
          "Điểm đạt GTNN trên đoạn từ đồ thị; tiệm cận ngang từ đồ thị hàm phân thức; GTLN hàm bậc ba trên đoạn; tung độ giao điểm với trục tung; khoảng đồng biến từ BBT; nhận dạng đồ thị hàm bậc ba (6 câu NLC); xác định giá trị cực tiểu và tiệm cận đứng từ BBT hàm phân thức bậc 2/bậc 1 (Đ/S 2a, 2b).",
        specTH:
          "Xác định khoảng nghịch biến (lưu ý điểm gián đoạn) và tìm hệ số $a, b, c$ để tính $a + 2b + 3c$ của hàm phân thức bậc 2/bậc 1 từ BBT (Đ/S 2c, 2d).",
        specVD:
          "Giải bài toán tối ưu thực tiễn y học: mô hình nồng độ thuốc trong máu $C(t) = 10te^{-t/2}$ khi uống 2 liều cách nhau $a$ giờ, tìm thời gian chờ tối thiểu để không vượt ngưỡng ngộ độc (TLN C2).",
      },
      {
        id: "tq12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (55,0% – 5,5đ)",
        unitTitle:
          "Vectơ trong không gian, hình hộp chữ nhật gắn Oxyz, tích vô hướng và bài toán nhà kho",
        percentText: "55,0%",
        pointsText: "5,5đ",
        mc: { nb: "4" },
        tf: { nb: "2 (C1a,1b)", th: "2 (C1c,1d)" },
        sa: { th: "2 (C1, C3)", vd: "1 (C4)" },
        essay: { th: "1 (C1)", vd: "1 (C2)" },
        competencyNote:
          "Chương II: 4 NLC (1,0đ) + 1 câu Đ/S [4 ý: C1] (1,0đ) + 3 TLN [C1, C3, C4] (1,5đ) + 2 Tự luận [C1, C2] (2,0đ) = 13 lệnh = 5,5đ (55,0%).",
        specNB:
          "Nhận biết hai vectơ cùng phương trong hình lập phương; tọa độ vectơ $\\overrightarrow{CN}$; quy tắc ba điểm; đếm số vectơ có điểm đầu là đỉnh $S$ trong hình chóp tứ giác (4 câu NLC); nhận biết hai vectơ bằng nhau và quy tắc hình hộp trong $OABC.EFGH$ gắn $Oxyz$ (Đ/S 1a, 1b).",
        specTH:
          "Tính độ dài đoạn thẳng và góc giữa hai vectơ trong hình hộp chữ nhật $OABC.EFGH$ gắn $Oxyz$ (Đ/S 1c, 1d); tính tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ trong tứ diện đều (TLN C1); tính độ dài vectơ tổng $\\vec{u} = \\overrightarrow{AB} + \\overrightarrow{AC}$ (TLN C3); tìm tọa độ đỉnh thứ tư $D$ của hình bình hành $ABCD$ (Tự luận C1 – 1,0đ).",
        specVD:
          "Tìm hệ số tỉ lệ $k$ giữa hai vectơ trong hình lăng trụ tam giác (TLN C4); bài toán $Oxyz$ thực tiễn nhà kho hình hộp chữ nhật: ý a) tìm tọa độ tâm trần nhà $I$, ý b) tìm điểm $M$ trên tường $(Oxz)$ để tổng độ dài dây điện $MI + MK$ ngắn nhất (Tự luận C2 – 1,0đ).",
      },
      {
        id: "tq12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (15,0% – 1,5đ)",
        unitTitle:
          "Khoảng biến thiên, tứ phân vị, phương sai và độ lệch chuẩn của mẫu số liệu ghép nhóm",
        percentText: "15,0%",
        pointsText: "1,5đ",
        mc: { nb: "2" },
        tf: {},
        sa: {},
        essay: { vd: "1 (C3)" },
        competencyNote:
          "Chương III: 2 NLC (0,5đ) + 1 Tự luận [C3] (1,0đ) = 3 lệnh = 1,5đ (15,0%).",
        specNB:
          "Tính khoảng biến thiên $R$ và xác định nhóm chứa tứ phân vị thứ nhất $Q_1$ của mẫu số liệu ghép nhóm (2 câu NLC).",
        specVD:
          "Tính phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm trình bày tự luận đầy đủ (Tự luận C3 – 1,0đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 4 ý Đ/S (1,0đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "4 ý Đ/S (1,0đ) + 2 câu TLN (1,0đ) + 1 câu TL (1,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "2 câu TLN (1,0đ) + 2 câu TL (2,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "21 câu chính (27 lệnh hỏi): Ch.I 30% – Ch.II 55% – Ch.III 15%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT Tuyên Quang – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (6 câu): điểm đạt GTNN trên đoạn từ đồ thị; TCN từ đồ thị hàm phân thức; GTLN hàm bậc ba trên đoạn; tung độ giao điểm trục tung; khoảng đồng biến từ BBT; nhận dạng đồ thị hàm bậc ba. Ch.II (4 câu): hai vectơ cùng phương hình lập phương; tọa độ $\\overrightarrow{CN}$; quy tắc ba điểm; đếm số vectơ điểm đầu $S$ trong hình chóp tứ giác. Ch.III (2 câu): khoảng biến thiên; nhóm chứa $Q_1$.",
        },
        {
          partLabel: "Phần II – 02 câu Đúng – Sai / 8 ý (2,0đ)",
          guidance:
            "Câu 1 (Ch.II – $Oxyz$): hình hộp chữ nhật $OABC.EFGH$ gắn $Oxyz$ (hai vectơ bằng nhau, quy tắc hình hộp, độ dài đoạn thẳng, góc hai vectơ); Câu 2 (Ch.I – Hàm phân thức bậc 2/bậc 1 từ BBT): giá trị cực tiểu, TCĐ, khoảng nghịch biến (lưu ý điểm gián đoạn), tìm $a,b,c$ tính $a+2b+3c$.",
        },
        {
          partLabel: "Phần III – 04 câu Trả lời ngắn (2,0đ)",
          guidance:
            "Câu 1 (Ch.II): $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ trong tứ diện đều; Câu 2 (Ch.I – y học): mô hình nồng độ thuốc $C(t) = 10te^{-t/2}$ khi uống 2 liều cách nhau $a$ giờ, tìm thời gian chờ tối thiểu không vượt ngưỡng ngộ độc; Câu 3 (Ch.II): độ dài $\\vec{u} = \\overrightarrow{AB} + \\overrightarrow{AC}$; Câu 4 (Ch.II): tìm hệ số tỉ lệ $k$ giữa hai vectơ trong lăng trụ tam giác.",
        },
        {
          partLabel: "Phần IV – 03 câu Tự luận (3,0đ)",
          guidance:
            "Câu 1 (Ch.II – 1,0đ): tìm tọa độ đỉnh $D$ hình bình hành $ABCD$; Câu 2 (Ch.II – 1,0đ): nhà kho hình hộp chữ nhật gắn $Oxyz$ (ý a: tâm trần nhà $I$; ý b: tìm $M \\in (Oxz)$ để $MI + MK$ ngắn nhất); Câu 3 (Ch.III – 1,0đ): tính phương sai và độ lệch chuẩn MSL ghép nhóm.",
        },
      ],
    },
    promptConstraints: [
      "ĐÚNG CẤU TRÚC 4 PHẦN – 21 CÂU CHÍNH (27 LỆNH HỎI) CHUẨN SỞ GD&ĐT TUYÊN QUANG (70% TN + 30% TL): Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (02 Đ/S / 8 ý = 2,0đ), Phần III (04 TLN × 0,5đ = 2,0đ), Phần IV (03 Tự luận × 1,0đ = 3,0đ).",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (30% = 3,0đ: 6 NLC + 1 Đ/S + 1 TLN), Chương II (55% = 5,5đ: 4 NLC + 1 Đ/S + 3 TLN + 2 TL), Chương III (15% = 1,5đ: 2 NLC + 1 TL).",
      "Bám sát đúng các bài toán đặc trưng Tuyên Quang: hàm phân thức bậc 2/bậc 1 từ BBT tính $a+2b+3c$ (Đ/S C2); mô hình nồng độ thuốc $C(t)=10te^{-t/2}$ uống 2 liều (TLN C2); nhà kho hình hộp chữ nhật tìm $M\\in(Oxz)$ để $MI+MK$ nhỏ nhất (Tự luận C2); phương sai và độ lệch chuẩn tự luận (Tự luận C3).",
    ],
    scoringSummaryNote:
      "70% TN + 30% TL: NLC (12 × 0,25đ = 3,0đ) | Đ/S (2 câu/8 ý, lũy tiến = 2,0đ) | TLN (4 × 0,5đ = 2,0đ) | Tự luận (3 × 1,0đ = 3,0đ).",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT QUẢNG NINH – CUỐI HK1 TOÁN 12 (90 phút | TN 100%)
  // ĐẶC THÙ: Phần II Đúng – Sai tính TUYẾN TÍNH ĐỘC LẬP 0,25đ/ý (16 ý = 4,0đ)
  // =========================================================================
  {
    id: "prov_qni_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD Quảng Ninh 2026-2027] Cuối HK1 - Toán 12 (Chuẩn TN 100% • Đ/S tuyến tính 0,25đ/ý • 34 lệnh • 30-50-20)",
    provinceShort: "TP. Quảng Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO QUẢNG NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT Quảng Ninh (TN 100% | 3 phần – 22 câu / 34 lệnh hỏi | Phần II Đ/S tính tuyến tính độc lập 0,25đ/ý | Chương I: 30% – Chương II: 50% – Chương III: 20%)",
    totalQuestionsText:
      "22 câu chính (34 lệnh hỏi) / 10,0 điểm – TN 100%: Phần I (12 NLC × 0,25đ: 3,0đ) + Phần II (04 Đ/S [16 ý × 0,25đ/ý tuyến tính]: 4,0đ) + Phần III (06 TLN × 0,5đ: 3,0đ)",
    levelRatioText:
      "45% Biết (18 lệnh = 4,5đ) – 25% Hiểu (10 lệnh = 2,5đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfLadderText:
      "Tính tuyến tính độc lập 0,25đ/ý đúng: đúng 1 ý = 0,25đ; đúng 2 ý = 0,5đ; đúng 3 ý = 0,75đ; đúng 4 ý = 1,0đ",
    tfScoringRule:
      "QUY TẮC ĐẶC THÙ QUẢNG NINH: Phần II (Đúng – Sai) gồm 04 câu / 16 ý, tính điểm TUYẾN TÍNH ĐỘC LẬP 0,25 điểm cho mỗi ý trả lời đúng (1 ý = 0,25đ; 2 ý = 0,5đ; 3 ý = 0,75đ; 4 ý = 1,0đ; tổng 16 ý = 4,0 điểm — KHÔNG dùng thang lũy tiến 0,1–0,25–0,5–1,0).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I – TN Nhiều lựa chọn",
        fullLabel:
          "PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (12 câu × 0,25đ = 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "Chương I (4 câu), Chương II (6 câu), Chương III (2 câu) – 12 Biết",
      },
      {
        key: "tf",
        shortLabel: "Phần II – TN Đúng – Sai (0,25đ/ý)",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý × 0,25đ/ý tuyến tính = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "0,25 điểm / ý độc lập (1,0đ / câu)",
        breakdownText: "Chương I (C1), Chương II (C2, C3), Chương III (C4) – 6 Biết + 10 Hiểu",
        scoringRule:
          "Tuyến tính độc lập 0,25đ/ý: 1 ý = 0,25đ | 2 ý = 0,5đ | 3 ý = 0,75đ | 4 ý = 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III – TN Trả lời ngắn",
        fullLabel:
          "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 0,5đ = 3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "Chương I (C3, C4), Chương II (C1, C5, C6), Chương III (C2) – 6 Vận dụng",
      },
    ],
    units: [
      {
        id: "qni12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ)",
        unitTitle:
          "Cực trị, GTLN – GTNN, tiệm cận, hàm phân thức bậc 2/bậc 1 và mực nước cảng biển",
        percentText: "30,0%",
        pointsText: "3,0đ",
        mc: { nb: "4" },
        tf: { nb: "1", th: "3" },
        sa: { vd: "2 (C3, C4)" },
        essay: {},
        competencyNote:
          "Chương I: 4 NLC (1,0đ) + 1 câu Đ/S [4 ý: C1] (1,0đ) + 2 TLN [C3, C4] (1,0đ) = 10 lệnh = 3,0đ (30,0%).",
        specNB:
          "Giá trị cực tiểu từ đồ thị hàm bậc ba; GTNN hàm bậc 4 trùng phương trên đoạn; tiệm cận ngang hàm phân thức bậc 1/bậc 1; nhận dạng đồ thị hàm phân thức bậc 2/bậc 1 (4 câu NLC).",
        specTH:
          "Hàm phân thức bậc 2/bậc 1: xét tính đơn điệu, điểm cực trị, GTNN trên đoạn và diện tích tam giác tạo bởi hai đường tiệm cận và trục hoành (Đ/S C1 – 0,25đ/ý).",
        specVD:
          "Tính độ dài đoạn thẳng nối hai điểm cực trị $AB$ của đồ thị hàm bậc ba (TLN C3); bài toán thực tiễn mô hình độ cao mực nước cảng biển $h(t)$ bậc ba, tìm tốc độ dâng lớn nhất (TLN C4).",
      },
      {
        id: "qni12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (50,0% – 5,0đ)",
        unitTitle:
          "Vectơ không gian, phòng học gắn Oxyz, cực trị tổng bình phương, tứ diện gần đều & drone trên biển",
        percentText: "50,0%",
        pointsText: "5,0đ",
        mc: { nb: "6" },
        tf: { nb: "3", th: "5" },
        sa: { vd: "3 (C1, C5, C6)" },
        essay: {},
        competencyNote:
          "Chương II: 6 NLC (1,5đ) + 2 câu Đ/S [8 ý: C2, C3] (2,0đ) + 3 TLN [C1, C5, C6] (1,5đ) = 17 lệnh = 5,0đ (50,0%).",
        specNB:
          "Hai vectơ ngược hướng trong hình chóp đáy chữ nhật; tổng hai vectơ trong lăng trụ tam giác; tích vô hướng hai vectơ trong hình lập phương; hình chiếu vuông góc lên mặt phẳng tọa độ; trung điểm đoạn thẳng; tích vô hướng hai vectơ tọa độ (6 câu NLC).",
        specTH:
          "Phòng học hình hộp chữ nhật treo bóng đèn tại tâm trần nhà: tọa độ đỉnh, tọa độ bóng đèn, khoảng cách từ bóng đèn đến góc phòng (Đ/S C2); ba điểm $A, B, C$ trong $Oxyz$: tọa độ vectơ, trung điểm, đỉnh thứ tư hình bình hành, GTNN của $MA^2 + MB^2 + MC^2$ với $M \\in (Oxy)$ (Đ/S C3).",
        specVD:
          "Tính chu vi tam giác $ABC$ trong $Oxyz$ (TLN C1); khung kim loại tứ diện gần đều ($AB = CD, AC = BD, AD = BC$), tìm tổng độ dài nhỏ nhất $MA + MB + MC + MD$ (TLN C5); bài toán $Oxyz$ thực tiễn drone bay từ đảo $A$ xuống lấy mẫu trên tuyến phao $\\Delta \\subset (Oxy)$ rồi bay đến tàu $B$, tìm quãng đường $AM + MB$ ngắn nhất (TLN C6).",
      },
      {
        id: "qni12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (20,0% – 2,0đ)",
        unitTitle:
          "Khoảng biến thiên, khoảng tứ phân vị, biến đổi phương sai theo tỉ lệ % và thủy sản",
        percentText: "20,0%",
        pointsText: "2,0đ",
        mc: { nb: "2" },
        tf: { nb: "2", th: "2" },
        sa: { vd: "1 (C2)" },
        essay: {},
        competencyNote:
          "Chương III: 2 NLC (0,5đ) + 1 câu Đ/S [4 ý: C4] (1,0đ) + 1 TLN [C2] (0,5đ) = 7 lệnh = 2,0đ (20,0%).",
        specNB:
          "Tính khoảng biến thiên $R$ và nhận biết công thức phương sai / độ lệch chuẩn của mẫu số liệu ghép nhóm (2 câu NLC).",
        specTH:
          "Thống kê thực tiễn: khoảng biến thiên, khoảng tứ phân vị $\\Delta_Q$, phương sai và tính chất biến đổi phương sai khi số liệu mỗi nhóm giảm theo tỉ lệ phần trăm $20\\%$–$25\\%$ (Đ/S C4).",
        specVD:
          "Tính độ lệch chuẩn của mẫu số liệu ghép nhóm thực tiễn ngành nuôi trồng thủy sản (TLN C2).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 6 ý Đ/S × 0,25đ (1,5đ)",
        pointsText: "4,5đ",
        percentText: "45%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "10 ý Đ/S × 0,25đ (2,5đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "6 câu TLN × 0,5đ (3,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu (34 lệnh – TN 100%, Đ/S tuyến tính 0,25đ/ý): Ch.I 30% – Ch.II 50% – Ch.III 20%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT Quảng Ninh – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (4 câu): giá trị cực tiểu từ đồ thị bậc ba; GTNN hàm bậc 4 trùng phương trên đoạn; TCN hàm phân thức bậc 1/bậc 1; nhận dạng đồ thị hàm phân thức bậc 2/bậc 1. Ch.II (6 câu): hai vectơ ngược hướng hình chóp đáy chữ nhật; tổng hai vectơ lăng trụ tam giác; tích vô hướng hình lập phương; hình chiếu vuông góc lên mặt phẳng tọa độ; trung điểm đoạn thẳng; tích vô hướng hai vectơ tọa độ. Ch.III (2 câu): khoảng biến thiên; nhận biết công thức phương sai/độ lệch chuẩn.",
        },
        {
          partLabel: "Phần II – 04 câu Đúng – Sai / 16 ý × 0,25đ/ý tuyến tính (4,0đ)",
          guidance:
            "Câu 1 (Ch.I): hàm phân thức bậc 2/bậc 1 (đơn điệu, cực trị, GTNN đoạn, diện tích tam giác tạo bởi 2 tiệm cận và $Ox$); Câu 2 (Ch.II – $Oxyz$ thực tiễn): phòng học hình hộp chữ nhật treo bóng đèn tại tâm trần nhà; Câu 3 (Ch.II – $Oxyz$): 3 điểm $A, B, C$ và GTNN của $MA^2+MB^2+MC^2$ với $M\\in(Oxy)$; Câu 4 (Ch.III – Thống kê): $R$, $\\Delta_Q$, $s^2$ và biến đổi phương sai khi số liệu mỗi nhóm giảm $20\\%$–$25\\%$.",
        },
        {
          partLabel: "Phần III – 06 câu Trả lời ngắn (3,0đ)",
          guidance:
            "Câu 1 (Ch.II): chu vi tam giác $ABC$ trong $Oxyz$; Câu 2 (Ch.III): độ lệch chuẩn MSL ghép nhóm nuôi trồng thủy sản; Câu 3 (Ch.I): độ dài đoạn nối 2 cực trị $AB$ hàm bậc ba; Câu 4 (Ch.I): mô hình độ cao mực nước cảng biển $h(t)$ bậc ba, tìm tốc độ dâng lớn nhất; Câu 5 (Ch.II): tứ diện gần đều ($AB=CD, AC=BD, AD=BC$), tìm GTNN của $MA+MB+MC+MD$; Câu 6 (Ch.II): drone bay từ đảo $A$ qua tuyến phao $\\Delta\\subset(Oxy)$ đến tàu $B$, tìm $AM+MB$ ngắn nhất.",
        },
      ],
    },
    promptConstraints: [
      "ĐỀ THI 100% TRẮC NGHIỆM (3 PHẦN – KHÔNG CÓ PHẦN IV TỰ LUẬN) CHUẨN SỞ GD&ĐT QUẢNG NINH: Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (04 Đ/S / 16 ý = 4,0đ), Phần III (06 TLN × 0,5đ = 3,0đ). Tổng 22 câu / 34 lệnh hỏi.",
      "QUY TẮC CHẤM ĐIỂM BẮT BUỘC: Phần II Đúng – Sai tính điểm TUYẾN TÍNH ĐỘC LẬP 0,25đ/ý đúng (1 ý: 0,25đ; 2 ý: 0,5đ; 3 ý: 0,75đ; 4 ý: 1,0đ), KHÔNG ghi thang lũy tiến 0,1–0,25–0,5–1,0 trong đề và hướng dẫn chấm.",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (30% = 3,0đ: 4 NLC + 1 Đ/S + 2 TLN), Chương II (50% = 5,0đ: 6 NLC + 2 Đ/S + 3 TLN), Chương III (20% = 2,0đ: 2 NLC + 1 Đ/S + 1 TLN).",
      "Giữ đúng các bài toán đặc trưng Quảng Ninh: phòng học treo bóng đèn tâm trần nhà; GTNN của $MA^2+MB^2+MC^2$ với $M\\in(Oxy)$; biến đổi phương sai khi số liệu giảm $20\\%$–$25\\%$; nuôi trồng thủy sản; độ cao mực nước cảng biển $h(t)$; tứ diện gần đều tìm $\\min(MA+MB+MC+MD)$; drone đảo $A$ – tuyến phao $\\Delta$ – tàu $B$.",
    ],
    scoringSummaryNote:
      "TN 100% Quảng Ninh: NLC (12 × 0,25đ = 3,0đ) | Đ/S (4 câu / 16 ý: TÍNH TUYẾN TÍNH ĐỘC LẬP 0,25đ/ý = 4,0đ) | TLN (6 × 0,5đ = 3,0đ).",
  },
];
