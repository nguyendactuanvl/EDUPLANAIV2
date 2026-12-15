// ============================================================================
// BỘ 02 MẪU MA TRẬN CHUẨN NĂM HỌC 2026–2027 (BATCH 18)
// - Mẫu 1: Sở GD&ĐT Đồng Tháp — Cuối HK1 Toán 12 (3 phần • 34 lệnh • 55%–35%–10% • Mã TD/GQ/MH)
// - Mẫu 2: Sở GD&ĐT Gia Lai — Cuối HK1 Toán 12 (Phụ lục 2 • 3 phần • 34 câu/ý • 30%–50%–20% • Mã TD/GQ/MH)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH18: ProvincialExamTemplate[] = [
  // =========================================================================
  // 57. SỞ GD&ĐT ĐỒNG THÁP — TOÁN 12 — CUỐI HỌC KÌ I (2026–2027)
  // =========================================================================
  {
    id: "prov_dt_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Đồng Tháp 2026-2027] Cuối HK1 - Toán 12 (100% TNKQ • 34 lệnh • Mã TD/GQ/MH)",
    provinceShort: "Tỉnh Đồng Tháp",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐỒNG THÁP",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận chuẩn Sở GD&ĐT Đồng Tháp năm học 2026–2027 (100% TNKQ • 3 phần • 34 lệnh hỏi • Gắn mã Năng lực TD / GQ / MH)",
    totalQuestionsText:
      "34 lệnh hỏi / 10,0 điểm (12 câu NLC + 4 câu Đ/S [16 ý] + 6 câu TLN)",
    levelRatioText:
      "40% Biết (16 lệnh – 4,0đ) – 30% Hiểu (10 lệnh – 3,0đ) – 30% Vận dụng (8 lệnh – 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasCompetencyCodes: true,
    tfScoringRule:
      "Mỗi câu Đ/S gồm 4 ý (1,0 điểm): đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (NLC)",
        fullLabel: "Phần I: Trắc nghiệm nhiều lựa chọn",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "12 Biết, 0 Hiểu, 0 VD (30%)",
      },
      {
        key: "tf",
        shortLabel: "Phần II (Đúng – Sai)",
        fullLabel: "Phần II: Trắc nghiệm Đúng – Sai (4 câu × 4 ý)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ/câu (4 ý)",
        breakdownText: "4 ý Biết, 8 ý Hiểu, 4 ý VD (40%)",
        scoringRule: "Bậc thang: 0,1 – 0,25 – 0,5 – 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III (TLN)",
        fullLabel: "Phần III: Trắc nghiệm trả lời ngắn",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5đ/câu",
        breakdownText: "0 Biết, 2 Hiểu, 4 VD (30%)",
      },
    ],
    units: [
      // Chương I: 55,0% - 5,5 điểm - 19 lệnh
      {
        id: "dt12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,5đ – 19 lệnh)",
        unitTitle: "Bài 1. Tính đơn điệu và cực trị của hàm số",
        percentText: "15,0% (6 lệnh)",
        pointsText: "1,50đ",
        mc: { nb: "2TD" },
        tf: { nb: "1TD", th: "2GQ", vd: "1GQ" },
        sa: {},
        essay: {},
        competencyNote:
          "NLC: 2TD (Biết) | Đ/S (Câu 1 — 4 ý): 1TD (Biết), 2GQ (Hiểu), 1GQ (VD).",
        specNB:
          "Nhận biết tính đồng biến, nghịch biến, điểm cực đại, điểm cực tiểu, giá trị cực đại, giá trị cực tiểu của hàm số qua bảng biến thiên, đồ thị hoặc dấu đạo hàm (NLC: 2TD; Đ/S: 1TD).",
        specTH:
          "Tìm khoảng đơn điệu và điểm cực trị của hàm số đa thức, phân thức hữu tỉ bằng đạo hàm và bảng biến thiên (Đ/S: 2GQ).",
        specVD:
          "Vận dụng kiến thức tính đơn điệu và cực trị để giải quyết bài toán tìm tham số hoặc tính chất liên quan đến cực trị hàm số (Đ/S: 1GQ).",
      },
      {
        id: "dt12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,5đ – 19 lệnh)",
        unitTitle: "Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "7,5% (2 lệnh)",
        pointsText: "0,75đ",
        mc: { nb: "1TD" },
        tf: {},
        sa: { vd: "1GQ" },
        essay: {},
        competencyNote: "NLC: 1TD (Biết) | TLN: 1GQ (VD).",
        specNB:
          "Nhận biết giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn $[a; b]$ thông qua bảng biến thiên hoặc đồ thị (NLC: 1TD).",
        specVD:
          "Vận dụng phương pháp tìm giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên đoạn/khoảng để giải bài toán hàm số có điều kiện hoặc bài toán tham số (TLN: 1GQ).",
      },
      {
        id: "dt12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,5đ – 19 lệnh)",
        unitTitle: "Bài 3. Đường tiệm cận của đồ thị hàm số",
        percentText: "10,0% (4 lệnh)",
        pointsText: "1,00đ",
        mc: {},
        tf: { nb: "1TD", th: "2GQ", vd: "1GQ" },
        sa: {},
        essay: {},
        competencyNote:
          "Đ/S (Câu 2 — 4 ý): 1TD (Biết), 2GQ (Hiểu), 1GQ (VD).",
        specNB:
          "Nhận biết đường tiệm cận đứng, đường tiệm cận ngang, đường tiệm cận xiên của đồ thị hàm số từ biểu thức hoặc bảng biến thiên/đồ thị (Đ/S: 1TD).",
        specTH:
          "Xác định phương trình các đường tiệm cận đứng, ngang, xiên của đồ thị hàm phân thức bậc nhất/bậc nhất và bậc hai/bậc nhất (Đ/S: 2GQ).",
        specVD:
          "Vận dụng tính chất các đường tiệm cận (giao điểm, khoảng cách, diện tích tam giác hoặc tham số) để giải quyết bài toán liên quan (Đ/S: 1GQ).",
      },
      {
        id: "dt12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,5đ – 19 lệnh)",
        unitTitle: "Bài 4. Khảo sát sự biến thiên và vẽ đồ thị của hàm số",
        percentText: "12,5% (5 lệnh)",
        pointsText: "1,25đ",
        mc: { nb: "1TD" },
        tf: { nb: "1TD", th: "2GQ", vd: "1GQ" },
        sa: {},
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết) | Đ/S (Câu 3 — 4 ý): 1TD (Biết), 2GQ (Hiểu), 1GQ (VD).",
        specNB:
          "Nhận dạng đồ thị, tâm đối xứng, trục đối xứng và đặc điểm cơ bản của hàm số bậc ba, hàm phân thức $y = \\frac{ax+b}{cx+d}$ và $y = \\frac{ax^2+bx+c}{mx+n}$ (NLC: 1TD; Đ/S: 1TD).",
        specTH:
          "Đọc và suy luận các đặc trưng từ bảng biến thiên hoặc đồ thị hàm số (dấu hệ số, giao điểm với trục tọa độ, tính đơn điệu, cực trị, tâm đối xứng) (Đ/S: 2GQ).",
        specVD:
          "Vận dụng khảo sát sự biến thiên và đồ thị hàm số để giải quyết bài toán tương giao, tiếp tuyến hoặc xác định hàm số (Đ/S: 1GQ).",
      },
      {
        id: "dt12_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (55,0% – 5,5đ – 19 lệnh)",
        unitTitle:
          "Bài 5. Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "10,0% (2 lệnh)",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: { vd: "2MH" },
        essay: {},
        competencyNote: "TLN: 2MH (VD — 2 bài toán mô hình hóa tối ưu thực tiễn).",
        specVD:
          "Mô hình hóa và vận dụng đạo hàm, GTLN/GTNN để giải quyết các bài toán tối ưu thực tiễn về kinh tế (chi phí, doanh thu, lợi nhuận), vật lí (vận tốc, quãng đường) hoặc hình học thực tế (TLN: 2MH).",
      },

      // Chương II: 35,0% - 3,5 điểm - 12 lệnh
      {
        id: "dt12_2_6",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (35,0% – 3,5đ – 12 lệnh)",
        unitTitle: "Bài 6. Vectơ trong không gian",
        percentText: "15,0% (5 lệnh)",
        pointsText: "1,50đ",
        mc: { nb: "4TD" },
        tf: {},
        sa: { th: "1GQ" },
        essay: {},
        competencyNote: "NLC: 4TD (Biết) | TLN: 1GQ (Hiểu).",
        specNB:
          "Nhận biết khái niệm vectơ trong không gian, hai vectơ cùng phương/bằng nhau, quy tắc cộng, quy tắc hình hộp, phép nhân vectơ với một số và tích vô hướng hai vectơ (NLC: 4TD).",
        specTH:
          "Tính độ dài vectơ, góc giữa hai vectơ hoặc tích vô hướng hai vectơ trong các hình không gian cơ bản (hình lập phương, hình hộp, tứ diện đều) (TLN: 1GQ).",
      },
      {
        id: "dt12_2_7",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (35,0% – 3,5đ – 12 lệnh)",
        unitTitle: "Bài 7. Hệ trục tọa độ trong không gian",
        percentText: "10,0% (4 lệnh)",
        pointsText: "1,00đ",
        mc: { nb: "1TD" },
        tf: { nb: "1MH", th: "2MH" },
        sa: {},
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết) | Đ/S (gộp 3 ý Câu 4 với 1 ý Bài 8): 1MH (Biết), 2MH (Hiểu).",
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ trong hệ trục $Oxyz$; thiết lập mô hình tọa độ điểm/vectơ từ bối cảnh thực tế đơn giản (NLC: 1TD; Đ/S: 1MH).",
        specTH:
          "Mô hình hóa đối tượng thực tế (vị trí vật thể, phòng học, thiết bị bay, cầu trục) vào hệ trục tọa độ $Oxyz$ để xác định tọa độ điểm, vectơ và độ dài liên quan (Đ/S: 2MH).",
      },
      {
        id: "dt12_2_8",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian (35,0% – 3,5đ – 12 lệnh)",
        unitTitle: "Bài 8. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "10,0% (3 lệnh)",
        pointsText: "1,00đ",
        mc: { nb: "1TD" },
        tf: { vd: "1MH" },
        sa: { vd: "1MH" },
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết) | Đ/S (ý d Câu 4 gộp với Bài 7): 1MH (VD) | TLN: 1MH (VD).",
        specNB:
          "Nhận biết công thức biểu thức tọa độ của tổng, hiệu, tích với một số, tích vô hướng, trung điểm đoạn thẳng và trọng tâm tam giác trong không gian $Oxyz$ (NLC: 1TD).",
        specVD:
          "Vận dụng biểu thức tọa độ các phép toán vectơ để giải quyết bài toán mô hình hóa không gian thực tiễn (góc, khoảng cách, lực căng dây, quỹ đạo chuyển động trong $Oxyz$) (Đ/S: 1MH; TLN: 1MH).",
      },

      // Chương III: 10,0% - 1,0 điểm - 3 lệnh
      {
        id: "dt12_3_9",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (10,0% – 1,0đ – 3 lệnh)",
        unitTitle: "Bài 9. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "5,0% (1 lệnh)",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: { th: "1GQ" },
        essay: {},
        competencyNote: "TLN: 1GQ (Hiểu).",
        specTH:
          "Tính khoảng biến thiên $R$ và khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của mẫu số liệu ghép nhóm (TLN: 1GQ).",
      },
      {
        id: "dt12_3_10",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (10,0% – 1,0đ – 3 lệnh)",
        unitTitle: "Bài 10. Phương sai và độ lệch chuẩn",
        percentText: "5,0% (2 lệnh)",
        pointsText: "0,50đ",
        mc: { nb: "2TD" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "NLC: 2TD (Biết).",
        specNB:
          "Nhận biết công thức, ý nghĩa và mối liên hệ giữa phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (NLC: 2TD).",
      },
    ],
    selectionNotes: {
      title:
        "Chú giải mã Năng lực Toán học (TD, GQ, MH) & Quy ước ghép câu Phần II (Đúng – Sai)",
      items: [
        {
          symbol: "TD",
          rule: "Năng lực tư duy và lập luận toán học (15 lệnh hỏi toàn đề: 12 NLC Biết + 3 ý Đ/S Biết).",
        },
        {
          symbol: "GQ",
          rule: "Năng lực giải quyết vấn đề toán học (12 lệnh hỏi toàn đề: 6 ý Đ/S Hiểu + 3 ý Đ/S VD + 2 TLN Hiểu + 1 TLN VD).",
        },
        {
          symbol: "MH",
          rule: "Năng lực mô hình hóa toán học (7 lệnh hỏi toàn đề: 1 ý Đ/S Biết + 2 ý Đ/S Hiểu + 1 ý Đ/S VD + 3 TLN VD).",
        },
        {
          symbol: "Đ/S",
          rule: "4 câu Đúng – Sai (16 ý) phân bổ: Câu 1 thuộc Bài 1 (4 ý); Câu 2 thuộc Bài 3 (4 ý); Câu 3 thuộc Bài 4 (4 ý); Câu 4 gộp liên bài Bài 7 (3 ý: 1MH Biết, 2MH Hiểu) và Bài 8 (1 ý: 1MH VD).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText:
          "12 câu Phần I (12TD) + 4 ý Phần II (3TD, 1MH) + 0 câu Phần III = 16 lệnh",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText:
          "0 câu Phần I + 8 ý Phần II (6GQ, 2MH) + 2 câu Phần III (2GQ) = 10 lệnh",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "0 câu Phần I + 4 ý Phần II (3GQ, 1MH) + 4 câu Phần III (1GQ, 3MH) = 8 lệnh",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "34 lệnh hỏi (12 NLC + 4 Đ/S [16 ý] + 6 TLN) — Mã năng lực: 15 TD, 12 GQ, 7 MH",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối khung Ma trận Sở GD&ĐT Đồng Tháp Cuối HK1 Toán 12 (Năm học 2026–2027, 90 phút, 100% TNKQ gồm 34 lệnh hỏi = 10,0 điểm): Phần I 12 câu NLC (12 Biết = 3,0đ – 30%), Phần II 4 câu Đúng – Sai = 16 ý (4 Biết, 8 Hiểu, 4 VD = 4,0đ – 40%), Phần III 6 câu Trả lời ngắn (0 Biết, 2 Hiểu, 4 VD = 3,0đ – 30%).",
      "Tỉ lệ điểm theo 3 Chương BẮT BUỘC CHÍNH XÁC: Chương I (Ứng dụng đạo hàm) = 55,0% (5,5đ – 19 lệnh); Chương II (Vectơ & hệ trục tọa độ Oxyz) = 35,0% (3,5đ – 12 lệnh); Chương III (Số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm) = 10,0% (1,0đ – 3 lệnh).",
      "Tỉ lệ mức độ nhận thức bắt buộc: 40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (10 lệnh = 3,0đ) – 30% Vận dụng (8 lệnh = 3,0đ). Không có câu Tự luận (essay = []).",
      "BẮT BUỘC phân bổ đúng 12 câu Phần I (đều mức Biết, mã TD): Bài 1 (2TD), Bài 2 (1TD), Bài 4 (1TD), Bài 6 (4TD), Bài 7 (1TD), Bài 8 (1TD), Bài 10 (2TD).",
      "BẮT BUỘC phân bổ đúng 4 câu Phần II (Đúng – Sai, mỗi câu 4 ý a, b, c, d): Câu 1 (Bài 1: 1TD Biết, 2GQ Hiểu, 1GQ VD); Câu 2 (Bài 3: 1TD Biết, 2GQ Hiểu, 1GQ VD); Câu 3 (Bài 4: 1TD Biết, 2GQ Hiểu, 1GQ VD); Câu 4 (gộp liên bài Bài 7 + Bài 8 về mô hình hóa hệ trục Oxyz: 1MH Biết [Bài 7], 2MH Hiểu [Bài 7], 1MH VD [Bài 8]).",
      "BẮT BUỘC phân bổ đúng 6 câu Phần III (Trả lời ngắn): Bài 2 (1GQ VD), Bài 5 (2MH VD — 2 bài toán tối ưu thực tiễn), Bài 6 (1GQ Hiểu), Bài 8 (1MH VD — bài toán thực tiễn tọa độ Oxyz), Bài 9 (1GQ Hiểu — tính khoảng biến thiên hoặc khoảng tứ phân vị).",
      "Gắn chính xác mã năng lực (`TD`, `GQ`, hoặc `MH`) vào trường `competencyCode` cho TỪNG câu hỏi Phần I, TỪNG ý a/b/c/d Phần II và TỪNG câu Phần III (tổng toàn đề đúng 15 TD, 12 GQ, 7 MH).",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (34 lệnh): Phần I (12 × 0,25đ = 3,0đ) + Phần II (4 câu × 1,0đ bậc thang 0,1–0,25–0,5–1,0 = 4,0đ) + Phần III (6 × 0,5đ = 3,0đ). Tỉ trọng chương: Chương I 55% – Chương II 35% – Chương III 10%. Mức độ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },

  // =========================================================================
  // 58. SỞ GD&ĐT GIA LAI — TOÁN 12 — CUỐI HỌC KÌ I (PHỤ LỤC 2 • 2026–2027)
  // =========================================================================
  {
    id: "prov_gl_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Gia Lai 2026-2027] Cuối HK1 - Toán 12 (Phụ lục 2 • 100% TNKQ • 34 câu/ý • Mã TD/GQ/MH)",
    provinceShort: "Tỉnh Gia Lai",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH GIA LAI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12 (PHỤ LỤC 2)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục 2 – Khung Ma trận chuẩn Sở GD&ĐT Gia Lai năm học 2026–2027 (100% TNKQ • 3 phần • 34 câu/ý • Gắn mã Năng lực TD / GQ / MH)",
    totalQuestionsText:
      "34 câu/ý / 10,0 điểm (12 câu NLC + 4 câu Đ/S [16 ý] + 6 câu TLN)",
    levelRatioText:
      "40% Biết (16 câu/ý – 4,0đ) – 30% Hiểu (10 câu/ý – 3,0đ) – 30% Vận dụng (8 câu/ý – 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasCompetencyCodes: true,
    tfScoringRule:
      "Mỗi câu Đ/S gồm 4 ý (1,0 điểm): đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (NLC)",
        fullLabel: "Phần I: Trắc nghiệm nhiều lựa chọn",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "8 Biết, 4 Hiểu, 0 VD (30%)",
      },
      {
        key: "tf",
        shortLabel: "Phần II (Đúng – Sai)",
        fullLabel: "Phần II: Trắc nghiệm Đúng – Sai (4 câu × 4 ý)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ/câu (4 ý)",
        breakdownText: "8 ý Biết, 4 ý Hiểu, 4 ý VD (40%)",
        scoringRule: "Bậc thang: 0,1 – 0,25 – 0,5 – 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III (TLN)",
        fullLabel: "Phần III: Trắc nghiệm trả lời ngắn",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5đ/câu",
        breakdownText: "0 Biết, 2 Hiểu, 4 VD (30%)",
      },
    ],
    units: [
      // Chủ đề 1: 30% - 3,0 điểm - 10 câu/ý
      {
        id: "gl12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ – 10 câu/ý)",
        unitTitle: "Tính đơn điệu, cực trị của hàm số",
        percentText: "7,5% (3 câu/ý)",
        pointsText: "0,75đ",
        mc: { nb: "1TD" },
        tf: { nb: "2TD" },
        sa: {},
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết) | Đ/S (2 ý a, b của Câu 1 gộp trong Chủ đề 1): 2TD (Biết).",
        specNB:
          "Nhận biết tính đồng biến, nghịch biến, điểm cực trị và giá trị cực trị của hàm số thông qua bảng biến thiên, đồ thị hoặc biểu thức đạo hàm (NLC: 1TD; Đ/S: 2TD).",
      },
      {
        id: "gl12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ – 10 câu/ý)",
        unitTitle: "Giá trị lớn nhất, giá trị nhỏ nhất của hàm số",
        percentText: "5,0% (2 câu/ý)",
        pointsText: "0,50đ",
        mc: { nb: "1TD" },
        tf: { th: "1TD" },
        sa: {},
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết) | Đ/S (ý c của Câu 1 gộp trong Chủ đề 1): 1TD (Hiểu).",
        specNB:
          "Nhận biết giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn qua đồ thị hoặc bảng biến thiên (NLC: 1TD).",
        specTH:
          "Tính giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn hoặc khoảng cho trước bằng đạo hàm (Đ/S: 1TD).",
      },
      {
        id: "gl12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ – 10 câu/ý)",
        unitTitle: "Đường tiệm cận của đồ thị hàm số",
        percentText: "2,5% (1 câu)",
        pointsText: "0,25đ",
        mc: { nb: "1TD" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "NLC: 1TD (Biết).",
        specNB:
          "Nhận biết đường tiệm cận đứng, tiệm cận ngang hoặc tiệm cận xiên của đồ thị hàm số từ biểu thức, bảng biến thiên hoặc đồ thị (NLC: 1TD).",
      },
      {
        id: "gl12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ – 10 câu/ý)",
        unitTitle: "Khảo sát sự biến thiên và vẽ đồ thị của hàm số",
        percentText: "2,5% (1 câu)",
        pointsText: "0,25đ",
        mc: { th: "1TD" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "NLC: 1TD (Hiểu).",
        specTH:
          "Phân tích đặc điểm bảng biến thiên và đồ thị hàm số bậc ba hoặc phân thức hữu tỉ để xác định dấu các hệ số, tâm đối xứng hoặc nhận dạng hàm số (NLC: 1TD).",
      },
      {
        id: "gl12_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30,0% – 3,0đ – 10 câu/ý)",
        unitTitle:
          "Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "12,5% (3 câu/ý)",
        pointsText: "1,25đ",
        mc: {},
        tf: { vd: "1GQ" },
        sa: { vd: "1GQ, 1MH" },
        essay: {},
        competencyNote:
          "Đ/S (ý d của Câu 1 gộp trong Chủ đề 1): 1GQ (VD) | TLN: 1GQ (VD), 1MH (VD).",
        specVD:
          "Vận dụng đạo hàm và GTLN/GTNN để giải quyết vấn đề liên quan đến thực tiễn (tối ưu hóa lợi nhuận, chi phí, thể tích, chuyển động): 1 ý Đ/S (GQ) và 2 câu TLN (1GQ, 1MH).",
      },

      // Chủ đề 2: 50% - 5,0 điểm - 17 câu/ý
      {
        id: "gl12_2_6",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Vectơ và hệ trục tọa độ trong không gian (50,0% – 5,0đ – 17 câu/ý)",
        unitTitle: "Vectơ trong không gian",
        percentText: "7,5% (3 câu)",
        pointsText: "0,75đ",
        mc: { nb: "3TD" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "NLC: 3TD (Biết).",
        specNB:
          "Nhận biết khái niệm vectơ trong không gian, các phép toán cộng, trừ, nhân với một số, quy tắc hình hộp và tích vô hướng hai vectơ (NLC: 3TD).",
      },
      {
        id: "gl12_2_7",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Vectơ và hệ trục tọa độ trong không gian (50,0% – 5,0đ – 17 câu/ý)",
        unitTitle: "Hệ tọa độ trong không gian",
        percentText: "20,0% (7 câu/ý)",
        pointsText: "2,00đ",
        mc: { nb: "1TD", th: "1TD" },
        tf: { nb: "2TD", th: "1TD", vd: "1GQ" },
        sa: { vd: "1GQ" },
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết), 1TD (Hiểu) | Đ/S (Câu 2 — 4 ý): 2TD (Biết), 1TD (Hiểu), 1GQ (VD) | TLN: 1GQ (VD).",
        specNB:
          "Nhận biết hệ trục tọa độ $Oxyz$, xác định tọa độ điểm, tọa độ vectơ từ biểu diễn theo $\\vec{i}, \\vec{j}, \\vec{k}$ hoặc hình chiếu lên trục/mặt phẳng tọa độ (NLC: 1TD; Đ/S: 2TD).",
        specTH:
          "Xác định tọa độ điểm đối xứng, tọa độ đỉnh hình bình hành/hình hộp hoặc biểu diễn vectơ trong hệ trục tọa độ $Oxyz$ (NLC: 1TD; Đ/S: 1TD).",
        specVD:
          "Vận dụng hệ trục tọa độ $Oxyz$ giải quyết bài toán hình học không gian hoặc định vị đối tượng trong thực tế (Đ/S: 1GQ; TLN: 1GQ).",
      },
      {
        id: "gl12_2_8",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Vectơ và hệ trục tọa độ trong không gian (50,0% – 5,0đ – 17 câu/ý)",
        unitTitle: "Biểu thức tọa độ của các vectơ",
        percentText: "22,5% (7 câu/ý)",
        pointsText: "2,25đ",
        mc: { th: "1TD" },
        tf: { nb: "2TD", th: "1GQ", vd: "1GQ" },
        sa: { th: "1GQ", vd: "1MH" },
        essay: {},
        competencyNote:
          "NLC: 1TD (Hiểu) | Đ/S (Câu 3 — 4 ý): 2TD (Biết), 1GQ (Hiểu), 1GQ (VD) | TLN: 1GQ (Hiểu), 1MH (VD).",
        specNB:
          "Nhận biết công thức tọa độ tổng, hiệu, tích vô hướng, độ dài vectơ, trung điểm đoạn thẳng và trọng tâm tam giác trong không gian $Oxyz$ (Đ/S: 2TD).",
        specTH:
          "Tính tọa độ tổ hợp tuyến tính vectơ, độ dài đoạn thẳng, góc giữa hai vectơ hoặc kiểm tra tính vuông góc/cùng phương bằng biểu thức tọa độ (NLC: 1TD; Đ/S: 1GQ; TLN: 1GQ).",
        specVD:
          "Vận dụng biểu thức tọa độ vectơ giải bài toán hình học $Oxyz$ nâng cao (Đ/S: 1GQ) và mô hình hóa bài toán thực tế về lực, chuyển động hoặc thiết kế kỹ thuật trong không gian (TLN: 1MH).",
      },

      // Chủ đề 3: 20% - 2,0 điểm - 7 câu/ý
      {
        id: "gl12_3_9",
        chapterOrder: 3,
        chapterTitle:
          "Chủ đề 3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (20,0% – 2,0đ – 7 câu/ý)",
        unitTitle: "Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "10,0% (4 câu/ý)",
        pointsText: "1,00đ",
        mc: { nb: "1TD" },
        tf: { nb: "2TD", th: "1GQ" },
        sa: {},
        essay: {},
        competencyNote:
          "NLC: 1TD (Biết) | Đ/S (3 ý a, b, c của Câu 4 gộp trong Chủ đề 3): 2TD (Biết), 1GQ (Hiểu).",
        specNB:
          "Nhận biết công thức và xác định khoảng biến thiên $R$, nhóm chứa tứ phân vị thứ nhất $Q_1$, thứ ba $Q_3$ từ bảng tần số ghép nhóm (NLC: 1TD; Đ/S: 2TD).",
        specTH:
          "Tính khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của mẫu số liệu ghép nhóm và nhận xét mức độ phân tán (Đ/S: 1GQ).",
      },
      {
        id: "gl12_3_10",
        chapterOrder: 3,
        chapterTitle:
          "Chủ đề 3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (20,0% – 2,0đ – 7 câu/ý)",
        unitTitle: "Phương sai và độ lệch chuẩn",
        percentText: "10,0% (3 câu/ý)",
        pointsText: "1,00đ",
        mc: { th: "1TD" },
        tf: { vd: "1GQ" },
        sa: { th: "1GQ" },
        essay: {},
        competencyNote:
          "NLC: 1TD (Hiểu) | Đ/S (ý d của Câu 4 gộp với Khoảng tứ phân vị): 1GQ (VD) | TLN: 1GQ (Hiểu).",
        specTH:
          "Tính phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (NLC: 1TD; TLN: 1GQ).",
        specVD:
          "Vận dụng phương sai và độ lệch chuẩn để so sánh, đánh giá độ ổn định/mức độ phân tán của dữ liệu thực tế (Đ/S: 1GQ).",
      },
    ],
    selectionNotes: {
      title:
        "Chú giải mã Năng lực Toán học (TD, GQ, MH) & Quy ước ghép câu Phần II (Đúng – Sai)",
      items: [
        {
          symbol: "TD",
          rule: "Năng lực tư duy và lập luận toán học (22 câu/ý toàn đề: 8 NLC Biết + 4 NLC Hiểu + 8 ý Đ/S Biết + 2 ý Đ/S Hiểu).",
        },
        {
          symbol: "GQ",
          rule: "Năng lực giải quyết vấn đề toán học (10 câu/ý toàn đề: 2 ý Đ/S Hiểu + 4 ý Đ/S VD + 2 TLN Hiểu + 2 TLN VD).",
        },
        {
          symbol: "MH",
          rule: "Năng lực mô hình hóa toán học (2 câu TLN Vận dụng thực tiễn: 1 câu Chủ đề 1 ứng dụng đạo hàm + 1 câu Chủ đề 2 biểu thức tọa độ vectơ).",
        },
        {
          symbol: "Đ/S",
          rule: "4 câu Đúng – Sai (16 ý) phân bổ: Câu 1 gộp trong Chủ đề 1 (2TD Biết [Đơn điệu/cực trị] + 1TD Hiểu [GTLN/GTNN] + 1GQ VD [Thực tiễn]); Câu 2 thuộc Hệ tọa độ Oxyz (4 ý); Câu 3 thuộc Biểu thức tọa độ vectơ (4 ý); Câu 4 gộp trong Chủ đề 3 (2TD Biết + 1GQ Hiểu [Khoảng biến thiên/tứ phân vị] + 1GQ VD [Phương sai/độ lệch chuẩn]).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText:
          "8 câu Phần I (8TD) + 8 ý Phần II (8TD) + 0 câu Phần III = 16 câu/ý",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText:
          "4 câu Phần I (4TD) + 4 ý Phần II (2TD, 2GQ) + 2 câu Phần III (2GQ) = 10 câu/ý",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "0 câu Phần I + 4 ý Phần II (4GQ) + 4 câu Phần III (2GQ, 2MH) = 8 câu/ý",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "34 câu/ý (12 NLC + 4 Đ/S [16 ý] + 6 TLN) — Mã năng lực: 22 TD, 10 GQ, 2 MH",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối khung Ma trận Phụ lục 2 Sở GD&ĐT Gia Lai Cuối HK1 Toán 12 (Năm học 2026–2027, 90 phút, 100% TNKQ gồm 34 câu/ý = 10,0 điểm): Phần I 12 câu NLC (8 Biết, 4 Hiểu, 0 VD = 3,0đ – 30%), Phần II 4 câu Đúng – Sai = 16 ý (8 Biết, 4 Hiểu, 4 VD = 4,0đ – 40%), Phần III 6 câu Trả lời ngắn (0 Biết, 2 Hiểu, 4 VD = 3,0đ – 30%).",
      "Tỉ lệ điểm theo 3 Chủ đề BẮT BUỘC CHÍNH XÁC: Chủ đề 1 (Ứng dụng đạo hàm) = 30,0% (3,0đ – 10 câu/ý); Chủ đề 2 (Vectơ & hệ trục tọa độ Oxyz) = 50,0% (5,0đ – 17 câu/ý); Chủ đề 3 (Số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm) = 20,0% (2,0đ – 7 câu/ý).",
      "Tỉ lệ mức độ nhận thức bắt buộc: 40% Biết (16 câu/ý = 4,0đ) – 30% Hiểu (10 câu/ý = 3,0đ) – 30% Vận dụng (8 câu/ý = 3,0đ). Không có câu Tự luận (essay = []).",
      "BẮT BUỘC phân bổ đúng 12 câu Phần I (tất cả mang mã TD: 8 Biết, 4 Hiểu): Tính đơn điệu & cực trị (1TD Biết), GTLN/GTNN (1TD Biết), Đường tiệm cận (1TD Biết), Khảo sát & vẽ đồ thị (1TD Hiểu), Vectơ trong không gian (3TD Biết), Hệ tọa độ Oxyz (1TD Biết, 1TD Hiểu), Biểu thức tọa độ vectơ (1TD Hiểu), Khoảng biến thiên & tứ phân vị (1TD Biết), Phương sai & độ lệch chuẩn (1TD Hiểu).",
      "BẮT BUỘC phân bổ đúng 4 câu Phần II (Đúng – Sai, mỗi câu 4 ý a, b, c, d): Câu 1 gộp trong Chủ đề 1 (2TD Biết [Đơn điệu/cực trị], 1TD Hiểu [GTLN/GTNN], 1GQ VD [Ứng dụng thực tiễn]); Câu 2 thuộc Hệ tọa độ Oxyz (2TD Biết, 1TD Hiểu, 1GQ VD); Câu 3 thuộc Biểu thức tọa độ vectơ (2TD Biết, 1GQ Hiểu, 1GQ VD); Câu 4 gộp trong Chủ đề 3 (2TD Biết + 1GQ Hiểu [Khoảng biến thiên/tứ phân vị], 1GQ VD [Phương sai/độ lệch chuẩn]).",
      "BẮT BUỘC phân bổ đúng 6 câu Phần III (Trả lời ngắn): Ứng dụng đạo hàm thực tiễn (2 câu VD: 1GQ, 1MH); Hệ tọa độ Oxyz (1GQ VD); Biểu thức tọa độ vectơ (1GQ Hiểu, 1MH VD); Phương sai & độ lệch chuẩn (1GQ Hiểu).",
      "Gắn chính xác mã năng lực (`TD`, `GQ`, hoặc `MH`) vào trường `competencyCode` cho TỪNG câu hỏi Phần I, TỪNG ý a/b/c/d Phần II và TỪNG câu Phần III (tổng toàn đề đúng 22 TD, 10 GQ, 2 MH).",
    ],
    scoringSummaryNote:
      "Tổng 10,0 điểm (34 câu/ý): Phần I (12 × 0,25đ = 3,0đ) + Phần II (4 câu × 1,0đ bậc thang 0,1–0,25–0,5–1,0 = 4,0đ) + Phần III (6 × 0,5đ = 3,0đ). Tỉ trọng chủ đề: Chủ đề 1 (30%) – Chủ đề 2 (50%) – Chủ đề 3 (20%). Mức độ: 40% Biết – 30% Hiểu – 30% Vận dụng.",
  },
];
