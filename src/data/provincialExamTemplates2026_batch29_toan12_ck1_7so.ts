// ============================================================================
// ĐỢT 29: BỘ 07 MẪU CHUẨN CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12 (NĂM HỌC 2026–2027)
// 1. Sở GD&ĐT Tây Ninh (7,0đ TN + 3,0đ TL | 21 câu / 27 lệnh | 55%–35%–10%)
// 2. Sở GD&ĐT Khánh Hòa (TN 100% | 22 câu / 34 lệnh | 40%–55%–5%)
// 3. Sở GD&ĐT TP. Hà Nội (TN 100% | 22 câu / 34 lệnh | 47,5%–35,0%–17,5%)
// 4. Sở GD&ĐT Lạng Sơn (TN 100% | 22 câu / 34 lệnh | 47,5%–37,5%–15,0%)
// 5. Sở GD&ĐT TP. Hồ Chí Minh (TN 100% | 22 câu / 34 lệnh | 50,0%–27,5%–22,5%)
// 6. Sở GD&ĐT TP. Đà Nẵng – THPT Trần Phú (7,0đ TN + 3,0đ TL | 21 câu / 27 lệnh | 35%–45%–20%)
// 7. Sở GD&ĐT Đồng Nai – Mã đề 1202 (12 TN – 4 Đ/S – 4 TLN – 2 TL | 22 câu / 34 lệnh | 50%–35%–15%)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH29_TOAN12_CK1_7SO: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT TÂY NINH – CUỐI HK1 TOÁN 12 (90 phút | 7,0đ TN + 3,0đ TL)
  // =========================================================================
  {
    id: "prov_tn_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD Tây Ninh 2026-2027] Cuối HK1 - Toán 12 (Chuẩn 4 phần: 7,0đ TN + 3,0đ TL • 27 lệnh • 55-35-10)",
    provinceShort: "Tỉnh Tây Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH TÂY NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT tỉnh Tây Ninh (7,0đ TN + 3,0đ TL | 21 câu chính / 27 lệnh hỏi | Chương I: 55% – Chương II: 35% – Chương III: 10%)",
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
      "Phần II (Đúng – Sai) gồm 02 câu / 8 ý (tổng 2,0 điểm). Mỗi câu tối đa 1,0đ theo thang điểm lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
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
        breakdownText: "Câu 1 (Chương II – Oxyz), Câu 2 (Chương I – Hàm bậc ba): 4 Biết + 4 Hiểu",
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
        breakdownText: "2 câu Chương I + 1 câu Chương II + 1 câu Chương III (2 Hiểu + 2 VD)",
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
        breakdownText: "2 câu Chương I + 1 câu Chương II (1 Hiểu + 2 VD)",
      },
    ],
    units: [
      {
        id: "tn12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,5đ)",
        unitTitle:
          "Tính đơn điệu, cực trị, GTLN – GTNN, tiệm cận, khảo sát hàm số & tối ưu thực tiễn",
        percentText: "55,0%",
        pointsText: "5,5đ",
        mc: { nb: "6" },
        tf: { nb: "2 (C2a,2b)", th: "2 (C2c,2d)" },
        sa: { th: "1 (C2)", vd: "1 (C4)" },
        essay: { th: "1 (C1)", vd: "1 (C3)" },
        competencyNote:
          "Chương I: 6 NLC (1,5đ) + 1 câu Đ/S [4 ý] (1,0đ) + 2 TLN (1,0đ) + 2 Tự luận (2,0đ) = 14 lệnh = 5,5đ (55,0%).",
        specNB:
          "Nhận biết tiệm cận ngang, GTNN trên đoạn, đọc đồ thị hàm phân thức, GTLN trên đoạn từ BBT, cực đại hàm bậc ba từ BBT, khoảng đơn điệu hàm phân thức từ BBT (6 câu NLC); tính đạo hàm và xét khoảng nghịch biến hàm bậc ba (Đ/S 2a, 2b).",
        specTH:
          "Xác định điểm cực đại, GTNN trên đoạn của hàm bậc ba (Đ/S 2c, 2d); tính giá trị cực đại của hàm phân thức bậc 2/bậc 1 (TLN C2); tìm tọa độ điểm cực đại và cực tiểu của hàm bậc ba (Tự luận C1).",
        specVD:
          "Giải bài toán tối ưu lợi nhuận định giá bán hàng (TLN C4); giải bài toán tối ưu chi phí bình quân nhỏ nhất $G(x) = \\frac{C(x)}{x}$ trên đoạn cho trước (Tự luận C3).",
      },
      {
        id: "tn12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (35,0% – 3,5đ)",
        unitTitle:
          "Vectơ trong không gian, tọa độ điểm/vectơ, tích vô hướng và góc trong Oxyz",
        percentText: "35,0%",
        pointsText: "3,5đ",
        mc: { nb: "4" },
        tf: { nb: "2 (C1a,1b)", th: "2 (C1c,1d)" },
        sa: { vd: "1 (C3)" },
        essay: { vd: "1 (C2)" },
        competencyNote:
          "Chương II: 4 NLC (1,0đ) + 1 câu Đ/S [4 ý] (1,0đ) + 1 TLN (0,5đ) + 1 Tự luận (1,0đ) = 10 lệnh = 3,5đ (35,0%).",
        specNB:
          "Tìm tọa độ trung điểm đoạn thẳng, hiệu hai vectơ, trọng tâm tam giác và tích vô hướng hai vectơ trong hình lập phương (4 câu NLC); xác định tọa độ đỉnh của hình hộp chữ nhật gắn hệ trục $Oxyz$ (Đ/S 1a, 1b).",
        specTH:
          "Tính tích vô hướng và góc giữa hai vectơ theo rađian trong hình hộp chữ nhật gắn $Oxyz$ (Đ/S 1c, 1d).",
        specVD:
          "Tính tích vô hướng hai vectơ trong hình chóp có đáy hình chữ nhật (TLN C3); tính góc $\\widehat{BAC}$ và diện tích tam giác $ABC$ trong hệ trục $Oxyz$ (Tự luận C2).",
      },
      {
        id: "tn12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (10,0% – 1,0đ)",
        unitTitle:
          "Khoảng biến thiên, khoảng tứ phân vị và độ lệch chuẩn của mẫu số liệu ghép nhóm",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: { nb: "2" },
        tf: {},
        sa: { th: "1 (C1)" },
        essay: {},
        competencyNote:
          "Chương III: 2 NLC (0,5đ) + 1 TLN (0,5đ) = 3 lệnh = 1,0đ (10,0%).",
        specNB:
          "Tính khoảng biến thiên $R$ (lưu ý trường hợp có nhóm tần số bằng $0$) và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (2 câu NLC).",
        specTH:
          "Tính khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của mẫu số liệu ghép nhóm (TLN C1).",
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
        detailText: "21 câu chính (27 lệnh hỏi): Ch.I 55% – Ch.II 35% – Ch.III 10%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT Tây Ninh – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (6 câu): TCN, GTNN đoạn, đọc đồ thị phân thức, GTLN đoạn từ BBT, cực đại bậc ba từ BBT, đơn điệu phân thức từ BBT. Ch.II (4 câu): trung điểm, hiệu 2 vectơ, trọng tâm tam giác, tích vô hướng trong lập phương. Ch.III (2 câu): khoảng biến thiên có nhóm tần số $0$, độ lệch chuẩn.",
        },
        {
          partLabel: "Phần II – 02 câu Đúng – Sai / 8 ý (2,0đ)",
          guidance:
            "Câu 1 ($Oxyz$): hình hộp chữ nhật, tọa độ đỉnh, tích vô hướng, góc giữa 2 vectơ theo rađian. Câu 2 (Hàm bậc ba): đạo hàm, nghịch biến, cực đại, GTNN trên đoạn.",
        },
        {
          partLabel: "Phần III – 04 câu Trả lời ngắn (2,0đ)",
          guidance:
            "Câu 1: khoảng tứ phân vị $\\Delta_Q$; Câu 2: giá trị cực đại hàm phân thức bậc 2/bậc 1; Câu 3: tích vô hướng vectơ trong hình chóp đáy chữ nhật; Câu 4: tối ưu lợi nhuận định giá bán hàng.",
        },
        {
          partLabel: "Phần IV – 03 câu Tự luận (3,0đ)",
          guidance:
            "Câu 1 (1,0đ): Tìm điểm cực đại, cực tiểu hàm bậc ba; Câu 2 (1,0đ): $Oxyz$ – tính góc $\\widehat{BAC}$ và diện tích tam giác $ABC$; Câu 3 (1,0đ): Tối ưu chi phí bình quân nhỏ nhất $G(x) = \\frac{C(x)}{x}$ trên đoạn.",
        },
      ],
    },
    promptConstraints: [
      "ĐÚNG CẤU TRÚC 4 PHẦN – 21 CÂU CHÍNH (27 LỆNH HỎI) CHUẨN SỞ GD&ĐT TÂY NINH (7,0đ TN + 3,0đ TL): Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (02 Đ/S / 8 ý = 2,0đ), Phần III (04 TLN × 0,5đ = 2,0đ), Phần IV (03 Tự luận × 1,0đ = 3,0đ).",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (55% = 5,5đ: 6 NLC + 1 Đ/S + 2 TLN + 2 TL), Chương II (35% = 3,5đ: 4 NLC + 1 Đ/S + 1 TLN + 1 TL), Chương III (10% = 1,0đ: 2 NLC + 1 TLN).",
      "Bám sát đầy đủ từng dạng bài đặc trưng: khoảng biến thiên có nhóm tần số $0$ ở Phần I; hình hộp chữ nhật gắn $Oxyz$ tính góc theo rađian ở Phần II C1; hàm bậc ba ở Phần II C2; tối ưu lợi nhuận bán hàng ở Phần III C4; tối ưu chi phí bình quân $G(x)=\\frac{C(x)}{x}$ ở Phần IV C3.",
    ],
    scoringSummaryNote:
      "NLC (12 câu): 0,25đ/câu = 3,0đ | Đ/S (2 câu/8 ý): lũy tiến 0,1–0,25–0,5–1,0 = 2,0đ | TLN (4 câu): 0,5đ/câu = 2,0đ | Tự luận (3 câu): 1,0đ/câu = 3,0đ.",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT KHÁNH HÒA – CUỐI HK1 TOÁN 12 (90 phút | TN 100%)
  // =========================================================================
  {
    id: "prov_kh_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD Khánh Hòa 2026-2027] Cuối HK1 - Toán 12 (Chuẩn TN 100%: 3 phần • 22 câu / 34 lệnh • 40-55-5)",
    provinceShort: "Tỉnh Khánh Hòa",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH KHÁNH HÒA",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT tỉnh Khánh Hòa (TN 100% | 3 phần – 22 câu / 34 lệnh hỏi | Chương I: 40% – Chương II: 55% – Chương III: 5%)",
    totalQuestionsText:
      "22 câu chính (34 lệnh hỏi) / 10,0 điểm – TN 100%: Phần I (12 NLC: 3,0đ) + Phần II (04 Đ/S [16 ý]: 4,0đ) + Phần III (06 TLN: 3,0đ)",
    levelRatioText:
      "45% Biết (18 lệnh = 4,5đ) – 25% Hiểu (10 lệnh = 2,5đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 04 câu / 16 ý (tổng 4,0 điểm). Mỗi câu tối đa 1,0đ theo thang lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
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
        shortLabel: "Phần II – TN Đúng – Sai",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (thang lũy tiến 4 ý)",
        breakdownText: "Chương I (2 câu: C2, C3), Chương II (2 câu: C1, C4) – 6 Biết + 10 Hiểu",
        scoringRule:
          "Đúng 1 ý: 0,1đ | Đúng 2 ý: 0,25đ | Đúng 3 ý: 0,5đ | Đúng 4 ý: 1,0đ",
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
        breakdownText: "Chương I (2 câu: C2, C5), Chương II (4 câu: C1, C3, C4, C6) – 6 Vận dụng",
      },
    ],
    units: [
      {
        id: "kh12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (40,0% – 4,0đ)",
        unitTitle:
          "Đơn điệu, cực trị, GTLN – GTNN, tiệm cận và bài toán tối ưu thực tiễn",
        percentText: "40,0%",
        pointsText: "4,0đ",
        mc: { nb: "4" },
        tf: { nb: "3", th: "5" },
        sa: { vd: "2 (C2, C5)" },
        essay: {},
        competencyNote:
          "Chương I: 4 NLC (1,0đ) + 2 câu Đ/S [8 ý: C2, C3] (2,0đ) + 2 TLN [C2, C5] (1,0đ) = 14 lệnh = 4,0đ (40,0%).",
        specNB:
          "Tìm GTNN trên đoạn từ BBT, khoảng nghịch biến từ đồ thị, GTLN trên đoạn từ bảng xét dấu $f'(x)$, tiệm cận đứng từ đồ thị (4 câu NLC); nhận biết tiệm cận và giới hạn cơ bản (Đ/S C2, C3).",
        specTH:
          "Khảo sát chi phí trung bình $f(x) = x + \\frac{1}{x-1}$ (GTLN/GTNN, tiệm cận, giới hạn – Đ/S C2); phân tích hàm bậc ba từ BBT (đơn điệu, cực tiểu, GTLN đoạn, đường thẳng qua 2 cực trị – Đ/S C3).",
        specVD:
          "Bài toán hàm bậc ba chi phí vận hành drone (TLN C2); tối ưu độ dài thang xe cứu hỏa bắc qua mái che (TLN C5).",
      },
      {
        id: "kh12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (55,0% – 5,5đ)",
        unitTitle:
          "Vectơ trong không gian, tọa độ điểm/vectơ, cực trị hình học tọa độ và ứng dụng thực tiễn Oxyz",
        percentText: "55,0%",
        pointsText: "5,5đ",
        mc: { nb: "6" },
        tf: { nb: "3", th: "5" },
        sa: { vd: "4 (C1, C3, C4, C6)" },
        essay: {},
        competencyNote:
          "Chương II: 6 NLC (1,5đ) + 2 câu Đ/S [8 ý: C1, C4] (2,0đ) + 4 TLN [C1, C3, C4, C6] (2,0đ) = 18 lệnh = 5,5đ (55,0%).",
        specNB:
          "Tính tích vô hướng trong lập phương, biểu diễn vectơ theo $\\vec{i}, \\vec{j}, \\vec{k}$, quy tắc hình hộp, điểm trên $Oz$ cách đều 2 điểm, hình chiếu lên $(Oxy)$, độ dài $\\overrightarrow{MN}$ (6 câu NLC).",
        specTH:
          "Tam giác $ABC$ trong $Oxyz$: độ dài, $\\cos\\widehat{AOC}$, tâm đường tròn ngoại tiếp, tỉ số diện tích (Đ/S C1); hình bình hành, hình chiếu lên $Oy$, tìm điểm $M \\in (Oxz)$ để $\\overrightarrow{MA}\\cdot\\overrightarrow{MC}$ nhỏ nhất (Đ/S C4).",
        specVD:
          "Gắn hệ trục $Oxyz$ vào lăng trụ xiên đáy tam giác đều (TLN C1); côsin góc giữa 2 vectơ trong tứ diện đều (TLN C3); tham số để 2 vectơ vuông góc (TLN C4); bài toán thực tiễn máy bay bay thẳng gần radar nhất (TLN C6).",
      },
      {
        id: "kh12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (5,0% – 0,5đ)",
        unitTitle: "Khoảng biến thiên và phương sai của mẫu số liệu ghép nhóm",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "2" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "Chương III: 2 NLC (0,5đ) = 2 lệnh = 0,5đ (5,0%).",
        specNB:
          "Tính khoảng biến thiên $R$ và phương sai $s^2$ (dạng phân số $\\frac{a}{b}$) của mẫu số liệu ghép nhóm (2 câu NLC).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 6 ý Đ/S (1,5đ)",
        pointsText: "4,5đ",
        percentText: "45%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "10 ý Đ/S (2,5đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "6 câu TLN (3,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu (34 lệnh hỏi – TN 100%): Ch.I 40% – Ch.II 55% – Ch.III 5%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT Khánh Hòa – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (4 câu): GTNN đoạn từ BBT, nghịch biến từ đồ thị, GTLN đoạn từ bảng xét dấu $f'$, TCĐ từ đồ thị. Ch.II (6 câu): tích vô hướng lập phương, biểu diễn theo $\\vec{i},\\vec{j},\\vec{k}$, quy tắc hình hộp, điểm trên $Oz$ cách đều 2 điểm, hình chiếu lên $(Oxy)$, độ dài $\\overrightarrow{MN}$. Ch.III (2 câu): khoảng biến thiên, phương sai dạng $\\frac{a}{b}$.",
        },
        {
          partLabel: "Phần II – 04 câu Đúng – Sai / 16 ý (4,0đ)",
          guidance:
            "Câu 1 ($Oxyz$): tam giác $ABC$, độ dài, $\\cos\\widehat{AOC}$, tâm ngoại tiếp, tỉ số diện tích. Câu 2 (Chi phí trung bình $f(x)=x+\\frac{1}{x-1}$): GTLN/GTNN, tiệm cận, giới hạn. Câu 3 (Hàm bậc ba từ BBT): đơn điệu, cực tiểu, GTLN đoạn, đường thẳng qua 2 cực trị. Câu 4 ($Oxyz$): hình bình hành, hình chiếu lên $Oy$, điểm $M\\in(Oxz)$ để $\\overrightarrow{MA}\\cdot\\overrightarrow{MC}$ nhỏ nhất.",
        },
        {
          partLabel: "Phần III – 06 câu Trả lời ngắn (3,0đ)",
          guidance:
            "Câu 1: gắn $Oxyz$ lăng trụ xiên đáy tam giác đều; Câu 2: hàm bậc ba chi phí vận hành drone; Câu 3: côsin góc 2 vectơ trong tứ diện đều; Câu 4: tham số 2 vectơ vuông góc; Câu 5: tối ưu độ dài thang xe cứu hỏa bắc qua mái che; Câu 6: $Oxyz$ thực tiễn máy bay bay thẳng gần radar nhất.",
        },
      ],
    },
    promptConstraints: [
      "ĐỀ THI 100% TRẮC NGHIỆM (3 PHẦN – KHÔNG CÓ PHẦN IV TỰ LUẬN) CHUẨN SỞ GD&ĐT KHÁNH HÒA: Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (04 Đ/S / 16 ý = 4,0đ), Phần III (06 TLN × 0,5đ = 3,0đ). Tổng 22 câu / 34 lệnh hỏi.",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (40% = 4,0đ: 4 NLC + 2 Đ/S + 2 TLN), Chương II (55% = 5,5đ: 6 NLC + 2 Đ/S + 4 TLN), Chương III (5% = 0,5đ: 2 NLC).",
      "Giữ đúng các bài toán đặc trưng: phương sai dạng $\\frac{a}{b}$; chi phí trung bình $f(x)=x+\\frac{1}{x-1}$; điểm $M\\in(Oxz)$ tối thiểu hóa $\\overrightarrow{MA}\\cdot\\overrightarrow{MC}$; lăng trụ xiên gắn $Oxyz$; thang xe cứu hỏa và máy bay gần radar nhất.",
    ],
    scoringSummaryNote:
      "TN 100%: NLC (12 câu × 0,25đ = 3,0đ) | Đ/S (4 câu/16 ý, lũy tiến 0,1–0,25–0,5–1,0 = 4,0đ) | TLN (6 câu × 0,5đ = 3,0đ).",
  },

  // =========================================================================
  // 3. SỞ GD&ĐT TP. HÀ NỘI – CUỐI HK1 TOÁN 12 (90 phút | TN 100%)
  // =========================================================================
  {
    id: "prov_hn_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD TP. Hà Nội 2026-2027] Cuối HK1 - Toán 12 (Chuẩn TN 100%: 3 phần • 22 câu / 34 lệnh • 47,5-35-17,5)",
    provinceShort: "TP. Hà Nội",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HÀ NỘI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT TP. Hà Nội (TN 100% | 3 phần – 22 câu / 34 lệnh hỏi | Chương I: 47,5% – Chương II: 35,0% – Chương III: 17,5%)",
    totalQuestionsText:
      "22 câu chính (34 lệnh hỏi) / 10,0 điểm – TN 100%: Phần I (12 NLC: 3,0đ) + Phần II (04 Đ/S [16 ý]: 4,0đ) + Phần III (06 TLN: 3,0đ)",
    levelRatioText:
      "45% Biết (18 lệnh = 4,5đ) – 25% Hiểu (10 lệnh = 2,5đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 04 câu / 16 ý (tổng 4,0 điểm). Mỗi câu tối đa 1,0đ theo thang lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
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
        breakdownText: "Chương I (5 câu), Chương II (4 câu), Chương III (3 câu) – 12 Biết",
      },
      {
        key: "tf",
        shortLabel: "Phần II – TN Đúng – Sai",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (thang lũy tiến 4 ý)",
        breakdownText: "Chương I (2 câu: C1, C4), Chương II (1 câu: C3), Chương III (1 câu: C2)",
        scoringRule:
          "Đúng 1 ý: 0,1đ | Đúng 2 ý: 0,25đ | Đúng 3 ý: 0,5đ | Đúng 4 ý: 1,0đ",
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
        breakdownText: "Chương I (3 câu: C2, C3, C5), Chương II (3 câu: C1, C4, C6) – 6 Vận dụng",
      },
    ],
    units: [
      {
        id: "hn12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (47,5% – 4,75đ)",
        unitTitle:
          "Đơn điệu, cực trị, GTLN – GTNN, tiệm cận, khảo sát hàm số & tối ưu hình học/kinh tế",
        percentText: "47,5%",
        pointsText: "4,75đ",
        mc: { nb: "5" },
        tf: { nb: "3", th: "5" },
        sa: { vd: "3 (C2, C3, C5)" },
        essay: {},
        competencyNote:
          "Chương I: 5 NLC (1,25đ) + 2 câu Đ/S [8 ý: C1, C4] (2,0đ) + 3 TLN [C2, C3, C5] (1,5đ) = 16 lệnh = 4,75đ (47,5%).",
        specNB:
          "Xác định khoảng nghịch biến từ đồ thị, điểm đạt GTNN trên đoạn, giá trị cực tiểu từ BBT, tiệm cận xiên và TCĐ từ đồ thị (5 câu NLC).",
        specTH:
          "Bài toán tối ưu lợi nhuận hàm bậc ba của cơ sở lắp ráp (Đ/S C1); khảo sát hàm phân thức bậc 1/bậc 1: TXĐ, đạo hàm, tính đơn điệu, cực trị (Đ/S C4).",
        specVD:
          "Đếm số điểm cực trị từ biểu thức $f'(x)$ (TLN C2); tìm hệ số hàm phân thức bậc 2/bậc 1 từ đồ thị (TLN C3); tối ưu thể tích khung chóp cụt tứ giác đều từ dây thép $280\\text{ cm}$ (TLN C5).",
      },
      {
        id: "hn12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (35,0% – 3,5đ)",
        unitTitle:
          "Vectơ trong không gian, tọa độ điểm/vectơ, lăng trụ gắn Oxyz & bài toán hàng không",
        percentText: "35,0%",
        pointsText: "3,5đ",
        mc: { nb: "4" },
        tf: { nb: "1", th: "3" },
        sa: { vd: "3 (C1, C4, C6)" },
        essay: {},
        competencyNote:
          "Chương II: 4 NLC (1,0đ) + 1 câu Đ/S [4 ý: C3] (1,0đ) + 3 TLN [C1, C4, C6] (1,5đ) = 11 lệnh = 3,5đ (35,0%).",
        specNB:
          "Nhận biết hai vectơ bằng nhau trong lăng trụ, tọa độ từ $\\vec{i}, \\vec{j}, \\vec{k}$, hiệu hai vectơ, tọa độ trung điểm (4 câu NLC).",
        specTH:
          "Lăng trụ đứng gắn hệ trục $Oxyz$: xác định tọa độ đỉnh, trọng tâm, tọa độ vectơ và góc giữa hai vectơ (Đ/S C3).",
        specVD:
          "Bài toán $Oxyz$ thực tiễn: máy bay giữ hướng và tốc độ không đổi, tính khoảng cách đến đài kiểm soát (TLN C1); tính tích vô hướng trong tứ diện vuông $OABC$ (TLN C4); điều kiện hai vectơ cùng phương trong $Oxyz$ (TLN C6).",
      },
      {
        id: "hn12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (17,5% – 1,75đ)",
        unitTitle:
          "Khoảng biến thiên, khoảng tứ phân vị, trung bình, phương sai và độ lệch chuẩn",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "3" },
        tf: { nb: "2", th: "2" },
        sa: {},
        essay: {},
        competencyNote:
          "Chương III: 3 NLC (0,75đ) + 1 câu Đ/S [4 ý: C2] (1,0đ) = 7 lệnh = 1,75đ (17,5%).",
        specNB:
          "Tính khoảng biến thiên, tính độ lệch chuẩn từ phương sai, nhận biết công thức $\\Delta_Q = Q_3 - Q_1$ (3 câu NLC).",
        specTH:
          "Thống kê $50$ gói cà phê: tần số, giá trị đại diện, số trung bình $\\bar{x}$ và phương sai $s^2$ (Đ/S C2).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 6 ý Đ/S (1,5đ)",
        pointsText: "4,5đ",
        percentText: "45%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "10 ý Đ/S (2,5đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "6 câu TLN (3,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu (34 lệnh hỏi – TN 100%): Ch.I 47,5% – Ch.II 35,0% – Ch.III 17,5%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT TP. Hà Nội – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (5 câu): nghịch biến từ đồ thị, điểm đạt GTNN trên đoạn, giá trị cực tiểu từ BBT, tiệm cận xiên, TCĐ từ đồ thị. Ch.II (4 câu): hai vectơ bằng nhau trong lăng trụ, tọa độ từ $\\vec{i},\\vec{j},\\vec{k}$, hiệu 2 vectơ, trung điểm. Ch.III (3 câu): khoảng biến thiên, độ lệch chuẩn từ phương sai, công thức $\\Delta_Q$.",
        },
        {
          partLabel: "Phần II – 04 câu Đúng – Sai / 16 ý (4,0đ)",
          guidance:
            "Câu 1: tối ưu lợi nhuận hàm bậc ba của cơ sở lắp ráp; Câu 2: thống kê $50$ gói cà phê (tần số, giá trị đại diện, số trung bình, phương sai); Câu 3: lăng trụ đứng gắn $Oxyz$ (tọa độ đỉnh, trọng tâm, vectơ, góc); Câu 4: hàm phân thức bậc 1/bậc 1 (TXĐ, đạo hàm, đơn điệu, cực trị).",
        },
        {
          partLabel: "Phần III – 06 câu Trả lời ngắn (3,0đ)",
          guidance:
            "Câu 1: máy bay giữ hướng/tốc độ, khoảng cách đến đài kiểm soát; Câu 2: đếm điểm cực trị từ biểu thức $f'(x)$; Câu 3: tìm hệ số hàm phân thức bậc 2/bậc 1 từ đồ thị; Câu 4: tích vô hướng trong tứ diện vuông $OABC$; Câu 5: tối ưu thể tích khung chóp cụt tứ giác đều từ dây thép $280\\text{ cm}$; Câu 6: hai vectơ cùng phương trong $Oxyz$.",
        },
      ],
    },
    promptConstraints: [
      "ĐỀ THI 100% TRẮC NGHIỆM (3 PHẦN – KHÔNG CÓ TỰ LUẬN) CHUẨN SỞ GD&ĐT TP. HÀ NỘI: Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (04 Đ/S / 16 ý = 4,0đ), Phần III (06 TLN × 0,5đ = 3,0đ). Tổng 22 câu / 34 lệnh hỏi.",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (47,5% = 4,75đ: 5 NLC + 2 Đ/S + 3 TLN), Chương II (35,0% = 3,5đ: 4 NLC + 1 Đ/S + 3 TLN), Chương III (17,5% = 1,75đ: 3 NLC + 1 Đ/S).",
      "Giữ đúng các bài toán đặc trưng Hà Nội: cơ sở lắp ráp tối ưu lợi nhuận (Đ/S C1); thống kê 50 gói cà phê (Đ/S C2); lăng trụ đứng gắn $Oxyz$ (Đ/S C3); khung chóp cụt tứ giác đều từ dây thép 280cm (TLN C5); máy bay & đài kiểm soát không lưu (TLN C1).",
    ],
    scoringSummaryNote:
      "TN 100%: NLC (12 câu × 0,25đ = 3,0đ) | Đ/S (4 câu/16 ý, lũy tiến 0,1–0,25–0,5–1,0 = 4,0đ) | TLN (6 câu × 0,5đ = 3,0đ).",
  },

  // =========================================================================
  // 4. SỞ GD&ĐT LẠNG SƠN – CUỐI HK1 TOÁN 12 (90 phút | TN 100%)
  // =========================================================================
  {
    id: "prov_ls_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD Lạng Sơn 2026-2027] Cuối HK1 - Toán 12 (Chuẩn TN 100%: 3 phần • 22 câu / 34 lệnh • 47,5-37,5-15)",
    provinceShort: "Tỉnh Lạng Sơn",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH LẠNG SƠN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT tỉnh Lạng Sơn (TN 100% | 3 phần – 22 câu / 34 lệnh hỏi | Chương I: 47,5% – Chương II: 37,5% – Chương III: 15,0%)",
    totalQuestionsText:
      "22 câu chính (34 lệnh hỏi) / 10,0 điểm – TN 100%: Phần I (12 NLC: 3,0đ) + Phần II (04 Đ/S [16 ý]: 4,0đ) + Phần III (06 TLN: 3,0đ)",
    levelRatioText:
      "45% Biết (18 lệnh = 4,5đ) – 25% Hiểu (10 lệnh = 2,5đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 04 câu / 16 ý (tổng 4,0 điểm). Mỗi câu tối đa 1,0đ theo thang lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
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
        breakdownText: "Chương I (5 câu), Chương II (5 câu), Chương III (2 câu) – 12 Biết",
      },
      {
        key: "tf",
        shortLabel: "Phần II – TN Đúng – Sai",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (thang lũy tiến 4 ý)",
        breakdownText: "Chương I (2 câu: C2, C4), Chương II (1 câu: C1), Chương III (1 câu: C3)",
        scoringRule:
          "Đúng 1 ý: 0,1đ | Đúng 2 ý: 0,25đ | Đúng 3 ý: 0,5đ | Đúng 4 ý: 1,0đ",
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
        breakdownText: "Chương I (3 câu: C2, C3, C4), Chương II (3 câu: C1, C5, C6) – 6 Vận dụng",
      },
    ],
    units: [
      {
        id: "ls12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (47,5% – 4,75đ)",
        unitTitle:
          "Tiệm cận, nhận dạng đồ thị, cực trị, GTLN – GTNN và tối ưu chi phí vận tải/công trình",
        percentText: "47,5%",
        pointsText: "4,75đ",
        mc: { nb: "5" },
        tf: { nb: "3", th: "5" },
        sa: { vd: "3 (C2, C3, C4)" },
        essay: {},
        competencyNote:
          "Chương I: 5 NLC (1,25đ) + 2 câu Đ/S [8 ý: C2, C4] (2,0đ) + 3 TLN [C2, C3, C4] (1,5đ) = 16 lệnh = 4,75đ (47,5%).",
        specNB:
          "Tìm tiệm cận xiên, nhận dạng đồ thị hàm bậc ba, khoảng nghịch biến từ BBT, tiệm cận ngang và GTLN trên đoạn từ đồ thị (5 câu NLC).",
        specTH:
          "Tối ưu chi phí vận tải $C(x) = ax + \\frac{b}{x}$ kèm ràng buộc thời gian (Đ/S C2); hàm phân thức bậc 2/bậc 1: tiệm cận xiên, cực đại, độ dài đoạn nối 2 cực trị $AB$, diện tích tam giác tạo bởi đường thẳng $AB$ và hai trục tọa độ (Đ/S C4).",
        specVD:
          "Tính $M + m$ của hàm phân thức bậc 2/bậc 1 trên đoạn (TLN C2); tính hiệu giá trị cực trị $y_{\\text{CĐ}} - y_{\\text{CT}}$ hàm bậc ba (TLN C3); tối ưu chi phí đặt đường ống ngầm qua sông kết hợp trên bờ (TLN C4).",
      },
      {
        id: "ls12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (37,5% – 3,75đ)",
        unitTitle:
          "Vectơ hình hộp, tích vô hướng, chóp đều gắn Oxyz và bài toán thực tiễn (dây điện, drone)",
        percentText: "37,5%",
        pointsText: "3,75đ",
        mc: { nb: "5" },
        tf: { nb: "1", th: "3" },
        sa: { vd: "3 (C1, C5, C6)" },
        essay: {},
        competencyNote:
          "Chương II: 5 NLC (1,25đ) + 1 câu Đ/S [4 ý: C1] (1,0đ) + 3 TLN [C1, C5, C6] (1,5đ) = 12 lệnh = 3,75đ (37,5%).",
        specNB:
          "Tìm hình chiếu lên $(Oxy)$, trọng tâm tam giác, quy tắc hình hộp, tích vô hướng trong hình lập phương và tích vô hướng theo tọa độ (5 câu NLC).",
        specTH:
          "Hình vuông $ABCD$ gắn $Oxyz$, thể tích hình chóp đều $S.ABCD$ với đỉnh $S \\in Oz$ (Đ/S C1).",
        specVD:
          "Bài toán $Oxyz$ thực tiễn đi dây điện gấp khúc trong phòng học (TLN C1); khoảng cách ngắn nhất giữa 2 drone bay thẳng đều (TLN C5); tính độ dài đường chéo hình hộp bằng phương pháp vectơ (TLN C6).",
      },
      {
        id: "ls12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (15,0% – 1,5đ)",
        unitTitle:
          "Khoảng biến thiên, tứ phân vị, trung bình, phương sai và so sánh độ ổn định hai mẫu",
        percentText: "15,0%",
        pointsText: "1,5đ",
        mc: { nb: "2" },
        tf: { nb: "2", th: "2" },
        sa: {},
        essay: {},
        competencyNote:
          "Chương III: 2 NLC (0,5đ) + 1 câu Đ/S [4 ý: C3] (1,0đ) = 6 lệnh = 1,5đ (15,0%).",
        specNB:
          "Tính khoảng biến thiên $R$ và phương sai $s^2$ của mẫu số liệu ghép nhóm (2 câu NLC).",
        specTH:
          "So sánh hai dây chuyền đóng gói: nhóm chứa $Q_1$, khoảng tứ phân vị $\\Delta_Q$, số trung bình và độ lệch chuẩn (Đ/S C3).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 6 ý Đ/S (1,5đ)",
        pointsText: "4,5đ",
        percentText: "45%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "10 ý Đ/S (2,5đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "6 câu TLN (3,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu (34 lệnh hỏi – TN 100%): Ch.I 47,5% – Ch.II 37,5% – Ch.III 15,0%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT Lạng Sơn – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (5 câu): tiệm cận xiên, nhận dạng đồ thị bậc ba, nghịch biến từ BBT, TCN, GTLN đoạn từ đồ thị. Ch.II (5 câu): hình chiếu lên $(Oxy)$, trọng tâm tam giác, quy tắc hình hộp, tích vô hướng lập phương, tích vô hướng tọa độ. Ch.III (2 câu): khoảng biến thiên, phương sai.",
        },
        {
          partLabel: "Phần II – 04 câu Đúng – Sai / 16 ý (4,0đ)",
          guidance:
            "Câu 1 ($Oxyz$): hình vuông $ABCD$, thể tích chóp đều $S.ABCD$ với $S\\in Oz$; Câu 2: tối ưu chi phí vận tải $C(x)=ax+\\frac{b}{x}$ kèm ràng buộc thời gian; Câu 3: so sánh 2 dây chuyền đóng gói (nhóm $Q_1$, $\\Delta_Q$, trung bình, độ lệch chuẩn); Câu 4: hàm phân thức bậc 2/bậc 1 (TCX, cực đại, độ dài $AB$, diện tích tam giác tạo bởi $AB$ và 2 trục).",
        },
        {
          partLabel: "Phần III – 06 câu Trả lời ngắn (3,0đ)",
          guidance:
            "Câu 1: đi dây điện gấp khúc trong phòng học ($Oxyz$); Câu 2: tính $M+m$ hàm phân thức bậc 2/bậc 1 trên đoạn; Câu 3: tính $y_{\\text{CĐ}}-y_{\\text{CT}}$ hàm bậc ba; Câu 4: tối ưu chi phí đặt đường ống ngầm qua sông kết hợp trên bờ; Câu 5: khoảng cách ngắn nhất giữa 2 drone bay thẳng đều; Câu 6: độ dài đường chéo hình hộp bằng vectơ.",
        },
      ],
    },
    promptConstraints: [
      "ĐỀ THI 100% TRẮC NGHIỆM (3 PHẦN – KHÔNG CÓ TỰ LUẬN) CHUẨN SỞ GD&ĐT LẠNG SƠN: Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (04 Đ/S / 16 ý = 4,0đ), Phần III (06 TLN × 0,5đ = 3,0đ). Tổng 22 câu / 34 lệnh hỏi.",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (47,5% = 4,75đ: 5 NLC + 2 Đ/S + 3 TLN), Chương II (37,5% = 3,75đ: 5 NLC + 1 Đ/S + 3 TLN), Chương III (15,0% = 1,5đ: 2 NLC + 1 Đ/S).",
      "Bám sát các bài toán đặc trưng: chóp đều $S.ABCD$ với $S\\in Oz$; chi phí vận tải $C(x)=ax+\\frac{b}{x}$ có ràng buộc thời gian; so sánh 2 dây chuyền đóng gói; đi dây điện gấp khúc trong phòng; đường ống qua sông; khoảng cách ngắn nhất giữa 2 drone.",
    ],
    scoringSummaryNote:
      "TN 100%: NLC (12 câu × 0,25đ = 3,0đ) | Đ/S (4 câu/16 ý, lũy tiến 0,1–0,25–0,5–1,0 = 4,0đ) | TLN (6 câu × 0,5đ = 3,0đ).",
  },

  // =========================================================================
  // 5. SỞ GD&ĐT TP. HỒ CHÍ MINH – CUỐI HK1 TOÁN 12 (90 phút | TN 100%)
  // =========================================================================
  {
    id: "prov_hcm_2026_toan12_ck1_chuan",
    optionLabel:
      "[Sở GD TP. HCM 2026-2027] Cuối HK1 - Toán 12 (Chuẩn TN 100%: 3 phần • 22 câu / 34 lệnh • 50-27,5-22,5)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ HỒ CHÍ MINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Sở GD&ĐT TP. Hồ Chí Minh (TN 100% | 3 phần – 22 câu / 34 lệnh hỏi | Chương I: 50,0% – Chương II: 27,5% – Chương III: 22,5%)",
    totalQuestionsText:
      "22 câu chính (34 lệnh hỏi) / 10,0 điểm – TN 100%: Phần I (12 NLC: 3,0đ) + Phần II (04 Đ/S [16 ý]: 4,0đ) + Phần III (06 TLN: 3,0đ)",
    levelRatioText:
      "45% Biết (18 lệnh = 4,5đ) – 25% Hiểu (10 lệnh = 2,5đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 04 câu / 16 ý (tổng 4,0 điểm). Mỗi câu tối đa 1,0đ theo thang lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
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
        breakdownText: "Chương I (6 câu), Chương II (3 câu), Chương III (3 câu) – 12 Biết",
      },
      {
        key: "tf",
        shortLabel: "Phần II – TN Đúng – Sai",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (thang lũy tiến 4 ý)",
        breakdownText: "Chương I (2 câu: C1, C4), Chương II (1 câu: C3), Chương III (1 câu: C2)",
        scoringRule:
          "Đúng 1 ý: 0,1đ | Đúng 2 ý: 0,25đ | Đúng 3 ý: 0,5đ | Đúng 4 ý: 1,0đ",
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
        breakdownText: "Chương I (3 câu: C1, C2, C3), Chương II (2 câu: C4, C5), Chương III (1 câu: C6)",
      },
    ],
    units: [
      {
        id: "hcm12_chuan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (50,0% – 5,0đ)",
        unitTitle:
          "Đơn điệu, cực trị, tiệm cận, GTLN – GTNN, chuyển động vật lí và bài toán tối ưu",
        percentText: "50,0%",
        pointsText: "5,0đ",
        mc: { nb: "6" },
        tf: { nb: "3", th: "5" },
        sa: { vd: "3 (C1, C2, C3)" },
        essay: {},
        competencyNote:
          "Chương I: 6 NLC (1,5đ) + 2 câu Đ/S [8 ý: C1, C4] (2,0đ) + 3 TLN [C1, C2, C3] (1,5đ) = 17 lệnh = 5,0đ (50,0%).",
        specNB:
          "Xác định khoảng đồng biến/nghịch biến từ BBT, cực tiểu từ BBT, điểm cực đại hàm bậc ba, tiệm cận đứng, tính $M - m$ từ đồ thị và nhận dạng đồ thị hàm số (6 câu NLC).",
        specTH:
          "Khảo sát hàm bậc ba: đạo hàm, khoảng nghịch biến, cực trị, tương giao có 3 nghiệm (Đ/S C1); bài toán chuyển động vật lí $S(t)$ bậc ba: vận tốc, thời điểm đứng yên, gia tốc, vận tốc lớn nhất (Đ/S C4).",
        specVD:
          "Xác định hàm bậc ba biết 2 cực trị và 1 điểm rồi tính $y(x_0)$ (TLN C1); tối ưu diện tích bể nước không nắp có thể tích cố định (TLN C2); parabol đi qua 2 điểm cực trị hàm phân thức bậc 2/bậc 1 (TLN C3).",
      },
      {
        id: "hcm12_chuan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (27,5% – 2,75đ)",
        unitTitle:
          "Vectơ không gian, hệ trục Oxyz, cực trị khoảng cách và bài toán chuyển động drone",
        percentText: "27,5%",
        pointsText: "2,75đ",
        mc: { nb: "3" },
        tf: { nb: "1", th: "3" },
        sa: { vd: "2 (C4, C5)" },
        essay: {},
        competencyNote:
          "Chương II: 3 NLC (0,75đ) + 1 câu Đ/S [4 ý: C3] (1,0đ) + 2 TLN [C4, C5] (1,0đ) = 9 lệnh = 2,75đ (27,5%).",
        specNB:
          "Tổ hợp tuyến tính vectơ, quy tắc hình hộp và tích vô hướng hai vectơ (3 câu NLC).",
        specTH:
          "Hệ trục $Oxyz$: tọa độ vectơ, trọng tâm, hình bình hành và tìm điểm $M \\in (Oxy)$ để $MA^2 + MB^2$ nhỏ nhất (Đ/S C3).",
        specVD:
          "Bài toán $Oxyz$ thực tiễn: xác định tọa độ drone bay thẳng đều (TLN C4); tìm tọa độ điểm $M$ trong tam giác theo tỉ số diện tích (TLN C5).",
      },
      {
        id: "hcm12_chuan_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (22,5% – 2,25đ)",
        unitTitle:
          "Khoảng biến thiên, khoảng tứ phân vị, so sánh hai lớp học và độ lệch chuẩn",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "3" },
        tf: { nb: "2", th: "2" },
        sa: { vd: "1 (C6)" },
        essay: {},
        competencyNote:
          "Chương III: 3 NLC (0,75đ) + 1 câu Đ/S [4 ý: C2] (1,0đ) + 1 TLN [C6] (0,5đ) = 8 lệnh = 2,25đ (22,5%).",
        specNB:
          "Tính khoảng biến thiên $R$, tính $\\Delta_Q$ từ $Q_1, Q_3$ cho trước, tính độ lệch chuẩn từ phương sai $s^2$ (3 câu NLC).",
        specTH:
          "So sánh điểm kiểm tra hai lớp 12A – 12B: cỡ mẫu, khoảng biến thiên, số trung bình và độ lệch chuẩn (Đ/S C2).",
        specVD:
          "Tính khoảng tứ phân vị $\\Delta_Q$ của mẫu số liệu ghép nhóm thực tế (TLN C6).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 6 ý Đ/S (1,5đ)",
        pointsText: "4,5đ",
        percentText: "45%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "10 ý Đ/S (2,5đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "6 câu TLN (3,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu (34 lệnh hỏi – TN 100%): Ch.I 50,0% – Ch.II 27,5% – Ch.III 22,5%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Sở GD&ĐT TP. Hồ Chí Minh – Cuối HK1 Toán 12 (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (6 câu): đồng biến/nghịch biến từ BBT, cực tiểu từ BBT, điểm cực đại bậc ba, TCĐ, tính $M-m$ từ đồ thị, nhận dạng đồ thị. Ch.II (3 câu): tổ hợp tuyến tính vectơ, quy tắc hình hộp, tích vô hướng. Ch.III (3 câu): khoảng biến thiên, $\\Delta_Q$ từ $Q_1, Q_3$, độ lệch chuẩn từ $s^2$.",
        },
        {
          partLabel: "Phần II – 04 câu Đúng – Sai / 16 ý (4,0đ)",
          guidance:
            "Câu 1 (Hàm bậc ba): đạo hàm, nghịch biến, cực trị, tương giao 3 nghiệm; Câu 2: so sánh điểm 2 lớp 12A–12B (cỡ mẫu, khoảng biến thiên, trung bình, độ lệch chuẩn); Câu 3 ($Oxyz$): vectơ, trọng tâm, hình bình hành, tìm $M\\in(Oxy)$ để $MA^2+MB^2$ nhỏ nhất; Câu 4: chuyển động vật lí $S(t)$ bậc ba (vận tốc, thời điểm đứng yên, gia tốc, vận tốc lớn nhất).",
        },
        {
          partLabel: "Phần III – 06 câu Trả lời ngắn (3,0đ)",
          guidance:
            "Câu 1: hàm bậc ba biết 2 cực trị và 1 điểm, tính $y(x_0)$; Câu 2: tối ưu diện tích bể nước không nắp thể tích cố định; Câu 3: parabol qua 2 điểm cực trị hàm phân thức bậc 2/bậc 1; Câu 4: tọa độ drone bay thẳng đều; Câu 5: tìm điểm $M$ trong tam giác theo tỉ số diện tích; Câu 6: tính khoảng tứ phân vị $\\Delta_Q$.",
        },
      ],
    },
    promptConstraints: [
      "ĐỀ THI 100% TRẮC NGHIỆM (3 PHẦN – KHÔNG CÓ TỰ LUẬN) CHUẨN SỞ GD&ĐT TP. HỒ CHÍ MINH: Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (04 Đ/S / 16 ý = 4,0đ), Phần III (06 TLN × 0,5đ = 3,0đ). Tổng 22 câu / 34 lệnh hỏi.",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (50,0% = 5,0đ: 6 NLC + 2 Đ/S + 3 TLN), Chương II (27,5% = 2,75đ: 3 NLC + 1 Đ/S + 2 TLN), Chương III (22,5% = 2,25đ: 3 NLC + 1 Đ/S + 1 TLN).",
      "Giữ đúng các bài toán đặc trưng TP.HCM: so sánh 2 lớp 12A–12B; $M\\in(Oxy)$ tối thiểu $MA^2+MB^2$; chuyển động vật lí $S(t)$ bậc ba; tối ưu bể nước không nắp; parabol qua 2 cực trị hàm phân thức; điểm $M$ theo tỉ số diện tích tam giác.",
    ],
    scoringSummaryNote:
      "TN 100%: NLC (12 câu × 0,25đ = 3,0đ) | Đ/S (4 câu/16 ý, lũy tiến 0,1–0,25–0,5–1,0 = 4,0đ) | TLN (6 câu × 0,5đ = 3,0đ).",
  },

  // =========================================================================
  // 6. SỞ GD&ĐT TP. ĐÀ NẴNG – THPT TRẦN PHÚ – CUỐI HK1 TOÁN 12 (7,0đ TN + 3,0đ TL)
  // =========================================================================
  {
    id: "prov_dng_tranphu_2026_toan12_ck1",
    optionLabel:
      "[Sở GD TP. Đà Nẵng – THPT Trần Phú 2026-2027] Cuối HK1 - Toán 12 (7,0đ TN + 3,0đ TL • 27 lệnh • 35-45-20)",
    provinceShort: "TP. Đà Nẵng",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ ĐÀ NẴNG",
    schoolSubHeader: "TRƯỜNG THPT TRẦN PHÚ",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Cấu trúc chuẩn Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 12, Trường THPT Trần Phú – Sở GD&ĐT TP. Đà Nẵng (7,0đ TN + 3,0đ TL | 21 câu chính / 27 lệnh hỏi | Chương I: 35% – Chương II: 45% – Chương III: 20%)",
    totalQuestionsText:
      "21 câu chính (27 lệnh hỏi) / 10,0 điểm: Phần I (12 NLC: 3,0đ) + Phần II (02 Đ/S [8 ý]: 2,0đ) + Phần III (04 TLN: 2,0đ) + Phần IV (03 Tự luận thực tiễn: 3,0đ)",
    levelRatioText:
      "40% Biết (16 lệnh = 4,0đ) – 25% Hiểu (7 lệnh = 2,5đ) – 35% Vận dụng (4 lệnh = 3,5đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 02 câu / 8 ý (tổng 2,0 điểm). Mỗi câu tối đa 1,0đ theo thang điểm lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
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
        shortLabel: "Phần II – TN Đúng – Sai",
        fullLabel:
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (02 câu / 8 ý = 2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0 điểm / câu (4 ý a, b, c, d)",
        breakdownText: "Câu 1 (Chương III – Thống kê), Câu 2 (Chương II – Oxyz): 4 Biết + 4 Hiểu",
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
        breakdownText: "Chương I (1 câu: C3), Chương II (2 câu: C1, C4), Chương III (1 câu: C2)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV – Tự luận (100% thực tiễn)",
        fullLabel:
          "PHẦN IV. TỰ LUẬN – 100% BÀI TOÁN THỰC TIỄN (03 câu × 1,0đ = 3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 3,
        points: 3.0,
        pointPerItemText: "1,0 điểm / câu",
        breakdownText: "Chương II (C1 – 1,0đ), Chương I (C2, C3 – 2,0đ) – 3 Vận dụng thực tiễn",
      },
    ],
    units: [
      {
        id: "dng_tp12_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35,0% – 3,5đ)",
        unitTitle:
          "Tiệm cận, cực trị, GTLN – GTNN và 02 bài toán tự luận tối ưu thực tiễn",
        percentText: "35,0%",
        pointsText: "3,5đ",
        mc: { nb: "4" },
        tf: {},
        sa: { th: "1 (C3)" },
        essay: { vd: "2 (C2, C3)" },
        competencyNote:
          "Chương I: 4 NLC (1,0đ) + 1 TLN [C3] (0,5đ) + 2 Tự luận [C2, C3] (2,0đ) = 7 lệnh = 3,5đ (35,0%).",
        specNB:
          "Tìm tiệm cận đứng từ đồ thị, nhận dạng đồ thị hàm bậc ba, tìm điểm cực tiểu từ BBT và tìm GTLN trên đoạn từ đồ thị (4 câu NLC).",
        specTH: "Tính giá trị cực tiểu của hàm số bậc ba (TLN C3).",
        specVD:
          "Tối ưu chi phí làm hộp carton không nắp (Tự luận C2 – 1,0đ); tối ưu lợi nhuận chế biến nông sản trên đoạn (Tự luận C3 – 1,0đ).",
      },
      {
        id: "dng_tp12_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (45,0% – 4,5đ)",
        unitTitle:
          "Vectơ không gian, hệ trục Oxyz, drone, góc đèn rọi và dây cáp neo trụ ăng-ten",
        percentText: "45,0%",
        pointsText: "4,5đ",
        mc: { nb: "6" },
        tf: { nb: "2 (C2a,2b)", th: "2 (C2c,2d)" },
        sa: { th: "1 (C4)", vd: "1 (C1)" },
        essay: { vd: "1 (C1)" },
        competencyNote:
          "Chương II: 6 NLC (1,5đ) + 1 câu Đ/S [4 ý: C2] (1,0đ) + 2 TLN [C1, C4] (1,0đ) + 1 Tự luận [C1] (1,0đ) = 13 lệnh = 4,5đ (45,0%).",
        specNB:
          "Tọa độ từ $\\vec{i},\\vec{j},\\vec{k}$, tích vô hướng tọa độ, góc 2 vectơ trong lăng trụ, tọa độ $\\overrightarrow{AB}$, tổ hợp 3 vectơ, hiệu 2 vectơ trong hình hộp (6 câu NLC); trung điểm và đẳng thức vectơ tìm điểm (Đ/S 2a, 2b).",
        specTH:
          "Tính độ dài đoạn thẳng và giao điểm của đường thẳng với mặt phẳng $(Oxy)$ (Đ/S 2c, 2d); bài toán $Oxyz$ thực tiễn tính góc mở đèn rọi $\\widehat{AMB}$ trong góc phòng (TLN C4).",
        specVD:
          "Bài toán $Oxyz$ thực tiễn khoảng cách ngắn nhất giữa 2 drone (TLN C1); tính tổng chiều dài 3 dây cáp neo trụ ăng-ten có cộng phần dư (Tự luận C1 – 1,0đ).",
      },
      {
        id: "dng_tp12_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (20,0% – 2,0đ)",
        unitTitle:
          "Tứ phân vị, khoảng tứ phân vị, phương sai và độ lệch chuẩn của mẫu số liệu ghép nhóm",
        percentText: "20,0%",
        pointsText: "2,0đ",
        mc: { nb: "2" },
        tf: { nb: "2 (C1a,1b)", th: "2 (C1c,1d)" },
        sa: { th: "1 (C2)" },
        essay: {},
        competencyNote:
          "Chương III: 2 NLC (0,5đ) + 1 câu Đ/S [4 ý: C1] (1,0đ) + 1 TLN [C2] (0,5đ) = 7 lệnh = 2,0đ (20,0%).",
        specNB:
          "Tính $Q_3$ và khoảng tứ phân vị $\\Delta_Q$ (2 câu NLC); tính khoảng biến thiên và xác định nhóm chứa $Q_3$ trong bảng thống kê chiều cao (Đ/S 1a, 1b).",
        specTH:
          "Tính khoảng tứ phân vị $\\Delta_Q$ và độ lệch chuẩn chiều cao (Đ/S 1c, 1d); tính phương sai mẫu số liệu ghép nhóm (TLN C2).",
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
        detailText: "4 ý Đ/S (1,0đ) + 3 câu TLN (1,5đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "1 câu TLN (0,5đ) + 3 câu TL thực tiễn (3,0đ)",
        pointsText: "3,5đ",
        percentText: "35%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "21 câu chính (27 lệnh hỏi): Ch.I 35% – Ch.II 45% – Ch.III 20%",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Cấu trúc chuẩn Trường THPT Trần Phú – Sở GD&ĐT TP. Đà Nẵng (2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (4 câu): TCĐ từ đồ thị, nhận dạng đồ thị bậc ba, điểm cực tiểu từ BBT, GTLN đoạn từ đồ thị. Ch.II (6 câu): tọa độ từ $\\vec{i},\\vec{j},\\vec{k}$, tích vô hướng tọa độ, góc 2 vectơ trong lăng trụ, tọa độ $\\overrightarrow{AB}$, tổ hợp 3 vectơ, hiệu 2 vectơ hình hộp. Ch.III (2 câu): tính $Q_3$, tính $\\Delta_Q$.",
        },
        {
          partLabel: "Phần II – 02 câu Đúng – Sai / 8 ý (2,0đ)",
          guidance:
            "Câu 1 (Thống kê chiều cao): khoảng biến thiên, nhóm $Q_3$, $\\Delta_Q$, độ lệch chuẩn; Câu 2 ($Oxyz$): trung điểm, đẳng thức vectơ tìm điểm, độ dài đoạn thẳng, giao điểm đường thẳng với $(Oxy)$.",
        },
        {
          partLabel: "Phần III – 04 câu Trả lời ngắn (2,0đ)",
          guidance:
            "Câu 1: khoảng cách ngắn nhất giữa 2 drone ($Oxyz$); Câu 2: tính phương sai MSL ghép nhóm; Câu 3: giá trị cực tiểu hàm bậc ba; Câu 4: góc mở đèn rọi $\\widehat{AMB}$ trong góc phòng ($Oxyz$).",
        },
        {
          partLabel: "Phần IV – 03 câu Tự luận 100% thực tiễn (3,0đ)",
          guidance:
            "Câu 1 (1,0đ): $Oxyz$ – tổng chiều dài 3 dây cáp neo trụ ăng-ten có cộng phần dư; Câu 2 (1,0đ): tối ưu chi phí làm hộp carton không nắp; Câu 3 (1,0đ): tối ưu lợi nhuận chế biến nông sản trên đoạn.",
        },
      ],
    },
    promptConstraints: [
      "ĐÚNG CẤU TRÚC 4 PHẦN – 21 CÂU CHÍNH (27 LỆNH HỎI) CHUẨN THPT TRẦN PHÚ – TP. ĐÀ NẴNG (7,0đ TN + 3,0đ TL): Phần I (12 NLC × 0,25đ = 3,0đ), Phần II (02 Đ/S / 8 ý = 2,0đ), Phần III (04 TLN × 0,5đ = 2,0đ), Phần IV (03 Tự luận 100% thực tiễn × 1,0đ = 3,0đ).",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (35% = 3,5đ: 4 NLC + 1 TLN + 2 TL), Chương II (45% = 4,5đ: 6 NLC + 1 Đ/S + 2 TLN + 1 TL), Chương III (20% = 2,0đ: 2 NLC + 1 Đ/S + 1 TLN).",
      "Phần IV Tự luận BẮT BUỘC 100% bài toán thực tiễn: (C1) 3 dây cáp neo trụ ăng-ten có cộng phần dư; (C2) tối ưu chi phí hộp carton không nắp; (C3) tối ưu lợi nhuận chế biến nông sản trên đoạn.",
    ],
    scoringSummaryNote:
      "NLC (12 câu × 0,25đ = 3,0đ) | Đ/S (2 câu/8 ý, lũy tiến = 2,0đ) | TLN (4 câu × 0,5đ = 2,0đ) | Tự luận thực tiễn (3 câu × 1,0đ = 3,0đ).",
  },

  // =========================================================================
  // 7. SỞ GD&ĐT ĐỒNG NAI – CUỐI HK1 TOÁN 12 – CHUẨN MÃ ĐỀ 1202 (2026–2027)
  // Cơ cấu đặc thù 4 phần: 12 TN – 4 Đ/S – 4 TLN – 2 Tự luận (22 câu / 34 lệnh)
  // =========================================================================
  {
    id: "prov_dn_2026_toan12_ck1_1202",
    optionLabel:
      "[Sở GD Đồng Nai 2026-2027] Cuối HK1 - Toán 12 (Mã đề 1202: 12 TN – 4 Đ/S – 4 TLN – 2 TL • 34 lệnh)",
    provinceShort: "Tỉnh Đồng Nai",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐỒNG NAI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Cấu trúc Đề thi chính thức Cuối Học kì I năm học 2026–2027 (Mã đề 1202) – Môn Toán lớp 12, Sở GD&ĐT tỉnh Đồng Nai (90 phút | 10,0đ | 22 câu chính / 34 lệnh hỏi | 12 TN – 4 Đ/S – 4 TLN – 2 Tự luận)",
    totalQuestionsText:
      "22 câu chính (34 lệnh hỏi) / 10,0 điểm: Phần I (12 NLC: 3,0đ) + Phần II (04 Đ/S [16 ý]: 4,0đ) + Phần III (04 TLN: 2,0đ) + Phần IV (02 Tự luận: 1,0đ)",
    levelRatioText:
      "45% Biết (18 lệnh = 4,5đ) – 30% Hiểu (11 lệnh = 3,0đ) – 25% Vận dụng (5 lệnh = 2,5đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 04 câu / 16 ý (tổng 4,0 điểm). Mỗi câu tối đa 1,0đ theo thang lũy tiến chuẩn Bộ GD&ĐT: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["1202", "1201", "1203", "1204"],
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
          "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (thang lũy tiến 4 ý)",
        breakdownText: "C1 (Ch.II Oxyz), C2 (Ch.III Thống kê), C3 (Ch.I Phân thức), C4 (Ch.I Tối ưu thùng tôn)",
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
        breakdownText: "C1 & C4 (Chương II – Oxyz), C2 & C3 (Chương I – Cực trị & Tối ưu thực tiễn)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV – Tự luận",
        fullLabel:
          "PHẦN IV. TỰ LUẬN (02 câu × 0,5đ = 1,0 điểm – 10%)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "C1 (Chương I – GTLN hàm bậc ba trên đoạn), C2 (Chương II – Tích vô hướng tứ diện đều)",
      },
    ],
    units: [
      {
        id: "dn12_1202_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (50,0% – 5,0đ)",
        unitTitle:
          "Cực trị, đơn điệu, tiệm cận, GTLN – GTNN, hàm phân thức và bài toán tối ưu thực tiễn",
        percentText: "50,0%",
        pointsText: "5,0đ",
        mc: { nb: "6" },
        tf: { nb: "3", th: "5" },
        sa: { th: "1 (C2)", vd: "1 (C3)" },
        essay: { vd: "1 (C1)" },
        competencyNote:
          "Chương I: 6 NLC (1,5đ) + 2 câu Đ/S [8 ý: C3, C4] (2,0đ) + 2 TLN [C2, C3] (1,0đ) + 1 Tự luận [C1] (0,5đ) = 17 lệnh = 5,0đ (50,0%).",
        specNB:
          "Điểm cực tiểu hàm bậc ba; khoảng nghịch biến từ BBT; tiệm cận xiên; tiệm cận đứng hàm phân thức bậc 1/bậc 1; GTNN trên đoạn từ đồ thị; nhận dạng đồ thị hàm bậc ba (6 câu NLC).",
        specTH:
          "Hàm phân thức bậc 1/bậc 1: tập xác định, tiệm cận đứng, tiệm cận ngang cắt trục tung, tâm đối xứng (Đ/S C3); làm thùng tôn hình hộp chữ nhật không nắp đáy vuông thể tích cố định: biểu diễn $h$ theo $x$, diện tích xung quanh, hàm diện tích tôn $S(x)$, kích thước cạnh đáy để tốn ít tôn nhất (Đ/S C4); tính tổng hai điểm cực trị $x_1 + x_2$ của hàm bậc ba (TLN C2).",
        specVD:
          "Bài toán nhân viên gác tàu chạy thẳng đều ra đường ray đón đuôi đoàn tàu, tìm tốc độ chạy nhỏ nhất (TLN C3); tìm giá trị lớn nhất của hàm số bậc ba trên đoạn cho trước (Tự luận C1 – 0,5đ).",
      },
      {
        id: "dn12_1202_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (35,0% – 3,5đ)",
        unitTitle:
          "Vectơ không gian, tọa độ điểm/vectơ, giá đỡ 3 chân, máy bay tiêm kích & tứ diện đều",
        percentText: "35,0%",
        pointsText: "3,5đ",
        mc: { nb: "4" },
        tf: { nb: "1", th: "3" },
        sa: { vd: "2 (C1, C4)" },
        essay: { vd: "1 (C2)" },
        competencyNote:
          "Chương II: 4 NLC (1,0đ) + 1 câu Đ/S [4 ý: C1] (1,0đ) + 2 TLN [C1, C4] (1,0đ) + 1 Tự luận [C2] (0,5đ) = 11 lệnh = 3,5đ (35,0%).",
        specNB:
          "Tọa độ đỉnh $B'$ hình hộp chữ nhật gắn $Oxyz$; tọa độ điểm từ biểu diễn $\\vec{i}, \\vec{k}$; quy tắc hình hộp; tọa độ tổng hai vectơ (4 câu NLC).",
        specTH:
          "Bài toán $Oxyz$ thực tiễn giá đỡ máy quay 3 chân tiếp xúc mặt đất: chiều dài mỗi chân, khoảng cách $AB$, nhận dạng tam giác $ABC$, độ lớn lực tác động phân bố đều dọc theo chân giá đỡ (Đ/S C1).",
        specVD:
          "Máy bay tiêm kích bay thẳng đều từ $A$ đến $B$ trong $2$ phút, tính tốc độ bay (km/phút) (TLN C1); điều kiện 3 điểm $A, B, C$ thẳng hàng để tìm tọa độ ẩn (TLN C4); tính tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ trong tứ diện đều cạnh $a$ (Tự luận C2 – 0,5đ).",
      },
      {
        id: "dn12_1202_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán cho mẫu số liệu ghép nhóm (15,0% – 1,5đ)",
        unitTitle:
          "Khoảng biến thiên, độ lệch chuẩn và tứ phân vị độ tuổi học viên lớp bơi lội",
        percentText: "15,0%",
        pointsText: "1,5đ",
        mc: { nb: "2" },
        tf: { nb: "2", th: "2" },
        sa: {},
        essay: {},
        competencyNote:
          "Chương III: 2 NLC (0,5đ) + 1 câu Đ/S [4 ý: C2] (1,0đ) = 6 lệnh = 1,5đ (15,0%).",
        specNB:
          "Tính độ lệch chuẩn $s$ và khoảng biến thiên $R$ của mẫu số liệu ghép nhóm (2 câu NLC).",
        specTH:
          "Thống kê độ tuổi học viên lớp bơi lội: cỡ mẫu, nhóm chứa $Q_1$, giá trị tứ phân vị $Q_1$ và khoảng tứ phân vị $\\Delta_Q$ (Đ/S C2).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "12 câu NLC (3,0đ) + 6 ý Đ/S (1,5đ)",
        pointsText: "4,5đ",
        percentText: "45%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "10 ý Đ/S (2,5đ) + 1 câu TLN (0,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "3 câu TLN (1,5đ) + 2 câu Tự luận (1,0đ)",
        pointsText: "2,5đ",
        percentText: "25%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "22 câu chính (34 lệnh hỏi): 12 TN – 4 Đ/S – 4 TLN – 2 Tự luận (Ch.I 50% – Ch.II 35% – Ch.III 15%)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    referenceExamStyle: {
      codeTitle: "Đề thi chính thức Mã đề 1202 – Sở GD&ĐT Đồng Nai (Cuối HK1 Toán 12 | 2026–2027)",
      sections: [
        {
          partLabel: "Phần I – 12 câu NLC (3,0đ)",
          guidance:
            "Ch.I (6 câu): điểm cực tiểu hàm bậc ba; khoảng nghịch biến từ BBT; tiệm cận xiên; TCĐ hàm phân thức bậc 1/bậc 1; GTNN trên đoạn từ đồ thị; nhận dạng đồ thị hàm bậc ba. Ch.II (4 câu): tọa độ đỉnh $B'$ hình hộp chữ nhật gắn $Oxyz$; tọa độ điểm từ $\\vec{i}, \\vec{k}$; quy tắc hình hộp; tọa độ tổng hai vectơ. Ch.III (2 câu): độ lệch chuẩn; khoảng biến thiên.",
        },
        {
          partLabel: "Phần II – 04 câu Đúng – Sai / 16 ý (4,0đ)",
          guidance:
            "Câu 1 (Ch.II – $Oxyz$ thực tiễn): giá đỡ máy quay 3 chân tiếp xúc mặt đất (chiều dài chân, khoảng cách $AB$, nhận dạng $\\triangle ABC$, lực tác động phân bố đều); Câu 2 (Ch.III – Thống kê): độ tuổi học viên lớp bơi lội (cỡ mẫu, nhóm $Q_1$, giá trị $Q_1$, $\\Delta_Q$); Câu 3 (Ch.I – Hàm phân thức bậc 1/bậc 1): TXĐ, TCĐ, TCN cắt $Oy$, tâm đối xứng; Câu 4 (Ch.I – Tối ưu): thùng tôn hình hộp không nắp đáy vuông thể tích cố định ($h$ theo $x$, $S_{xq}$, $S(x)$, cạnh đáy tối ưu).",
        },
        {
          partLabel: "Phần III – 04 câu Trả lời ngắn (2,0đ)",
          guidance:
            "Câu 1 (Ch.II – $Oxyz$ thực tiễn): máy bay tiêm kích bay thẳng đều từ $A$ đến $B$ trong $2$ phút, tính tốc độ (km/phút); Câu 2 (Ch.I): tính $x_1 + x_2$ (tổng hai điểm cực trị hàm bậc ba); Câu 3 (Ch.I – Tối ưu thực tiễn): nhân viên gác tàu chạy thẳng đều ra đường ray đón đuôi đoàn tàu, tìm tốc độ nhỏ nhất; Câu 4 (Ch.II – $Oxyz$): điều kiện 3 điểm $A, B, C$ thẳng hàng tìm tọa độ ẩn.",
        },
        {
          partLabel: "Phần IV – 02 câu Tự luận (1,0đ)",
          guidance:
            "Câu 1 (Ch.I – 0,5đ): Tìm giá trị lớn nhất của hàm số bậc ba trên đoạn cho trước; Câu 2 (Ch.II – 0,5đ): Tính tích vô hướng $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ trong tứ diện đều cạnh $a$.",
        },
      ],
    },
    promptConstraints: [
      "BẮT BUỘC GIỮ ĐÚNG CƠ CẤU ĐẶC THÙ SỞ GD&ĐT ĐỒNG NAI (MÃ ĐỀ 1202) – 22 CÂU CHÍNH (34 LỆNH HỎI / 10,0 ĐIỂM): Phần I (12 NLC × 0,25đ = 3,0đ) – Phần II (04 Đ/S / 16 ý = 4,0đ) – Phần III (04 TLN × 0,5đ = 2,0đ) – Phần IV (02 Tự luận × 0,5đ = 1,0đ).",
      "TỈ TRỌNG CHƯƠNG CHÍNH XÁC: Chương I (50% = 5,0đ: 6 NLC + 2 Đ/S + 2 TLN + 1 TL), Chương II (35% = 3,5đ: 4 NLC + 1 Đ/S + 2 TLN + 1 TL), Chương III (15% = 1,5đ: 2 NLC + 1 Đ/S).",
      "Bám sát đúng từng câu đặc thù của Mã đề 1202: Đ/S C1 giá đỡ máy quay 3 chân phân bố lực; Đ/S C2 độ tuổi lớp bơi lội; Đ/S C3 hàm phân thức bậc 1/bậc 1; Đ/S C4 thùng tôn không nắp đáy vuông; TLN C1 máy bay tiêm kích bay trong 2 phút; TLN C2 tổng hai điểm cực trị hàm bậc ba; TLN C3 nhân viên gác tàu đón đuôi tàu; TLN C4 3 điểm thẳng hàng; Tự luận C1 GTLN hàm bậc ba trên đoạn; Tự luận C2 $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ trong tứ diện đều cạnh $a$.",
    ],
    scoringSummaryNote:
      "Cơ cấu đặc thù Đồng Nai (Mã đề 1202): NLC (12 × 0,25đ = 3,0đ) | Đ/S (4 câu/16 ý, lũy tiến = 4,0đ) | TLN (4 × 0,5đ = 2,0đ) | Tự luận (2 × 0,5đ = 1,0đ).",
  },
];
