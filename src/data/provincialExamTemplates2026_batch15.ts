// ============================================================================
// ĐỢT 15: MẪU 43 — SỞ GD&ĐT TỈNH HƯNG YÊN (TOÁN 12 — 2026–2027)
// - Mẫu 43: Sở GD&ĐT Hưng Yên — Cuối Học kỳ I Toán 12 (Phụ lục 3 • 4 phần • 30 câu/ý • 3,0đ Tự luận)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–14
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH15: ProvincialExamTemplate[] = [
  // =========================================================================
  // 43. SỞ GD&ĐT TỈNH HƯNG YÊN — TOÁN 12 — CUỐI HỌC KÌ I (PHỤ LỤC 3, 2026–2027)
  // =========================================================================
  {
    id: "prov_hy_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Hưng Yên 2026-2027] Cuối HK1 - Toán 12 (Phụ lục 3 • 4 phần • 30 câu/ý • 3,0đ Tự luận)",
    provinceShort: "Tỉnh Hưng Yên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HƯNG YÊN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục 3 – Khung Ma trận chuẩn Sở GD&ĐT tỉnh Hưng Yên năm học 2026–2027 (Định hướng đánh giá 5 năng lực Toán học: TD, GQ, MH, GT, CC • Cấu trúc 4 phần: 70% TNKQ – 30% Tự luận)",
    totalQuestionsText:
      "30 câu/ý (12 NLC + 2 Đ/S [8 ý] + 4 TLN + 3–4 câu Tự luận [6 ý]) / 10,0 điểm",
    levelRatioText:
      "40% Nhận biết (15 câu/ý = 4,0đ) – 30% Thông hiểu (8 câu/ý = 3,0đ) – 30% Vận dụng (7 câu/ý = 3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần 2 (TN Đúng/Sai): 2 câu / 8 ý = 2,0 điểm (20%), chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ); gồm 2 ý NB, 4 ý TH và 2 ý VD.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần 1: 12 NLC",
        fullLabel: "PHẦN 1. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 NB, 0 TH, 0 VD (100% Nhận biết)",
      },
      {
        key: "tf",
        shortLabel: "Phần 2: 2 Đ/S (8 ý)",
        fullLabel: "PHẦN 2. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "2 ý NB (0,5đ) + 4 ý TH (1,0đ) + 2 ý VD (0,5đ)",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần 3: 4 TLN",
        fullLabel: "PHẦN 3. TRẮC NGHIỆM TRẢ LỜI NGẮN (2,0 điểm – 20%)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "1 NB (0,5đ) + 2 TH (1,0đ) + 1 VD (0,5đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần 4: 3–4 Tự luận (6 ý)",
        fullLabel: "PHẦN 4. TỰ LUẬN (3,0 điểm – 30%)",
        questionCount: 4,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / ý (03–04 câu lớn / 06 ý = 3,0đ)",
        breakdownText: "0 NB, 2 ý TH (1,0đ), 4 ý VD (2,0đ)",
      },
    ],
    units: [
      // =====================================================================
      // CHƯƠNG 1. ỨNG DỤNG ĐẠO HÀM ĐỂ KHẢO SÁT VÀ VẼ ĐỒ THỊ HÀM SỐ (30% - 3,0đ)
      // =====================================================================
      {
        id: "hy12_ck1_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ)",
        unitTitle: "1.1 Tính đơn điệu và cực trị của hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1" },
        tf: { nb: "1", vd: "1" },
        sa: {},
        essay: {},
        competencyNote: "3 câu/ý (NLC: 1 NB; Đ/S Câu 1: 1 NB, 1 VD) • Đánh giá năng lực TD, GQ.",
        specNB:
          "Nhận biết khoảng đồng biến, nghịch biến và điểm cực trị, giá trị cực trị của hàm số thông qua bảng biến thiên, đồ thị hoặc biểu thức đạo hàm (1 NLC; 1 ý Đ/S).",
        specVD:
          "Vận dụng tính đơn điệu, cực trị của hàm số giải quyết bài toán tham số hoặc đánh giá tính chất hàm hợp/đồ thị đạo hàm ở mức vận dụng (1 ý Đ/S).",
      },
      {
        id: "hy12_ck1_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ)",
        unitTitle: "1.2 Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "1 câu (NLC: 1 NB) • Đánh giá năng lực TD, GT.",
        specNB:
          "Nhận biết giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn hoặc khoảng cho trước qua bảng biến thiên hoặc đồ thị (1 NLC).",
      },
      {
        id: "hy12_ck1_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ)",
        unitTitle: "1.3 Đường tiệm cận của đồ thị hàm số",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "1" },
        tf: { th: "1" },
        sa: {},
        essay: {},
        competencyNote: "2 câu/ý (NLC: 1 NB; Đ/S Câu 1: 1 TH) • Đánh giá năng lực TD, GT.",
        specNB:
          "Nhận biết tiệm cận đứng, tiệm cận ngang, tiệm cận xiên của đồ thị hàm phân thức từ giới hạn, bảng biến thiên hoặc đồ thị (1 NLC).",
        specTH:
          "Xác định phương trình đường tiệm cận (đứng, ngang hoặc xiên) và tính khoảng cách/giao điểm liên quan đến tiệm cận (1 ý Đ/S).",
      },
      {
        id: "hy12_ck1_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ)",
        unitTitle: "1.4 Khảo sát sự biến thiên và vẽ đồ thị hàm số",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { nb: "1" },
        tf: { th: "1" },
        sa: { th: "1" },
        essay: {},
        competencyNote: "3 câu/ý (NLC: 1 NB; Đ/S Câu 1: 1 TH; TLN: 1 TH) • Đánh giá năng lực TD, GT, CC.",
        specNB:
          "Nhận dạng đồ thị hàm số bậc ba, hàm phân thức bậc nhất/bậc nhất hoặc bậc hai/bậc nhất (1 NLC).",
        specTH:
          "Phân tích đặc điểm đồ thị (tâm đối xứng, giao điểm trục tọa độ, dấu hệ số) qua bảng biến thiên hoặc đồ thị cho trước (1 ý Đ/S; 1 câu TLN).",
      },
      {
        id: "hy12_ck1_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (30% – 3,0đ)",
        unitTitle: "1.5 Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "1 ý (0,5đ)" },
        boldEssay: true,
        competencyNote: "1 ý Tự luận VD (0,5đ) • Đánh giá năng lực MH, GQ.",
        specVD:
          "Mô hình hóa bài toán thực tiễn (tối ưu chi phí, lợi nhuận, hình học, tốc độ biến thiên) và vận dụng đạo hàm tìm giá trị lớn nhất/nhỏ nhất (Tự luận Câu 1 – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 2. VECTƠ VÀ HỆ TRỤC TỌA ĐỘ TRONG KHÔNG GIAN (50% - 5,0đ - 15 câu/ý)
      // =====================================================================
      {
        id: "hy12_ck1_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ – 15 câu/ý)",
        unitTitle: "2.1 Vectơ trong không gian",
        percentText: "20,0%",
        pointsText: "2,00đ",
        mc: { nb: "2" },
        tf: { nb: "1", th: "1" },
        sa: { th: "1" },
        essay: { th: "1 ý (0,5đ)" },
        boldEssay: true,
        competencyNote: "6 câu/ý (NLC: 2 NB; Đ/S Câu 2: 1 NB, 1 TH; TLN: 1 TH; Tự luận: 1 ý TH 0,5đ) • Năng lực TD, GQ, GT.",
        specNB:
          "Nhận biết khái niệm vectơ trong không gian, hai vectơ bằng nhau, quy tắc ba điểm, quy tắc hình hộp và góc giữa hai vectơ (2 NLC; 1 ý Đ/S).",
        specTH:
          "Biểu diễn vectơ theo các vectơ không đồng phẳng, tính độ dài và tích vô hướng của hai vectơ trong hình chóp/lăng trụ/hình hộp (1 ý Đ/S; 1 TLN; Tự luận Câu 2 – 0,5đ).",
      },
      {
        id: "hy12_ck1_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ – 15 câu/ý)",
        unitTitle: "2.2 Hệ trục tọa độ trong không gian",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { nb: "2" },
        tf: {},
        sa: { vd: "1" },
        essay: { vd: "1 ý (0,5đ)" },
        boldEssay: true,
        competencyNote: "4 câu/ý (NLC: 2 NB; TLN: 1 VD; Tự luận: 1 ý VD 0,5đ) • Năng lực MH, GQ, CC.",
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ theo $\\vec{i}, \\vec{j}, \\vec{k}$, tọa độ hình chiếu vuông góc lên các trục và mặt phẳng tọa độ (2 NLC).",
        specVD:
          "Thiết lập hệ trục tọa độ $Oxyz$ giải quyết bài toán định vị không gian 3D, khoảng cách hoặc mô hình thực tế (1 TLN VD; Tự luận Câu 3a – 0,5đ).",
      },
      {
        id: "hy12_ck1_2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ – 15 câu/ý)",
        unitTitle: "2.3 Biểu thức tọa độ của các phép toán vectơ",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { nb: "2" },
        tf: { th: "1", vd: "1" },
        sa: {},
        essay: { vd: "1 ý (0,5đ)" },
        boldEssay: true,
        competencyNote: "5 câu/ý (NLC: 2 NB; Đ/S Câu 2: 1 TH, 1 VD; Tự luận: 1 ý VD 0,5đ) • Năng lực TD, GQ, MH.",
        specNB:
          "Nhận biết công thức tọa độ tổng/hiệu hai vectơ, tích một số với vectơ, trung điểm đoạn thẳng, trọng tâm tam giác trong $Oxyz$ (2 NLC).",
        specTH:
          "Tính tích vô hướng, độ dài vectơ, góc giữa hai vectơ và kiểm tra quan hệ vuông góc/cùng phương bằng tọa độ (1 ý Đ/S).",
        specVD:
          "Vận dụng biểu thức tọa độ giải bài toán tìm tọa độ điểm thỏa mãn điều kiện hình học/cực trị độ dài hoặc bài toán tổng hợp lực thực tiễn trong $Oxyz$ (1 ý Đ/S; Tự luận Câu 3b – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 3. CÁC SỐ ĐẶC TRƯNG ĐO MỨC ĐỘ PHÂN TÁN CỦA MSL GHÉP NHÓM (20% - 2,0đ)
      // =====================================================================
      {
        id: "hy12_ck1_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (20% – 2,0đ)",
        unitTitle: "3.1 Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { nb: "2" },
        tf: {},
        sa: { nb: "1" },
        essay: {},
        competencyNote: "3 câu/ý (NLC: 2 NB; TLN: 1 NB) • Đánh giá năng lực TD, CC.",
        specNB:
          "Nhận biết công thức và tính trực tiếp khoảng biến thiên $R$ hoặc các tứ phân vị cơ bản từ bảng tần số ghép nhóm (2 NLC; 1 TLN NB).",
      },
      {
        id: "hy12_ck1_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (20% – 2,0đ)",
        unitTitle: "3.2 Phương sai và độ lệch chuẩn",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "1 ý (0,5đ)", vd: "1 ý (0,5đ)" },
        boldEssay: true,
        competencyNote: "2 ý Tự luận (1 ý TH 0,5đ + 1 ý VD 0,5đ = 1,0đ) • Đánh giá năng lực CC, GQ, GT.",
        specTH:
          "Tính số trung bình, phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (Tự luận Câu 4a – 0,5đ).",
        specVD:
          "Vận dụng phương sai và độ lệch chuẩn để so sánh, đánh giá độ ổn định/mức độ rủi ro của hai nhóm số liệu thực tiễn và đưa ra kết luận (Tự luận Câu 4b – 0,5đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "12 câu NLC (3,0đ) + 2 ý Đ/S (0,5đ) + 1 câu TLN (0,5đ)",
        pointsText: "4,0đ",
        percentText: "40% (15 câu/ý)",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "4 ý Đ/S (1,0đ) + 2 câu TLN (1,0đ) + 2 ý Tự luận (1,0đ)",
        pointsText: "3,0đ",
        percentText: "30% (8 câu/ý)",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "2 ý Đ/S (0,5đ) + 1 câu TLN (0,5đ) + 4 ý Tự luận (2,0đ)",
        pointsText: "3,0đ",
        percentText: "30% (7 câu/ý)",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "30 câu/ý (12 NLC + 2 Đ/S [8 ý] + 4 TLN + 3–4 Tự luận [6 ý])",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục 3 – Sở GD&ĐT tỉnh Hưng Yên Cuối HK1 Toán 12 (2026–2027), đánh giá 5 năng lực Toán học (TD, GQ, MH, GT, CC) với tổng 30 câu/ý = 10,0 điểm (40% NB [15 câu/ý = 4,0đ] – 30% TH [8 câu/ý = 3,0đ] – 30% VD [7 câu/ý = 3,0đ]).",
      "Phần 1 (NLC – 12 câu = 3,0đ, 100% NB): Chương 1 gồm 4 câu (1 Đơn điệu/cực trị, 1 GTLN/GTNN, 1 Tiệm cận, 1 Khảo sát ĐTHS); Chương 2 gồm 6 câu (2 Vectơ KG, 2 Hệ trục Oxyz, 2 Biểu thức tọa độ); Chương 3 gồm 2 câu (2 Khoảng biến thiên & KTPV).",
      "Phần 2 (Đúng/Sai – 2 câu / 8 ý = 2,0đ: 2 NB, 4 TH, 2 VD): Câu 1 thuộc Chương 1 (a: NB Đơn điệu/cực trị; b: TH Đường tiệm cận; c: TH Khảo sát ĐTHS; d: VD Đơn điệu/cực trị); Câu 2 thuộc Chương 2 (a: NB Vectơ KG; b: TH Vectơ KG; c: TH Biểu thức tọa độ; d: VD Biểu thức tọa độ).",
      "Phần 3 (Trả lời ngắn – 4 câu = 2,0đ: 1 NB, 2 TH, 1 VD): C1 (TH – Khảo sát & vẽ ĐTHS), C2 (TH – Vectơ trong không gian), C3 (VD – Hệ trục tọa độ Oxyz), C4 (NB – Khoảng biến thiên & KTPV). Đáp án mỗi câu tối đa 4 kí tự.",
      "Phần 4 (Tự luận – 3,0 điểm gồm 4 câu lớn chia thành ĐÚNG 6 ý hỏi, mỗi ý points = 0.5 trong mảng JSON 'essay' để đảm bảo đủ 2 ý TH + 4 ý VD): xuất ĐÚNG 6 phần tử với codeLabel lần lượt là 'Câu 1' (VD, 0.5đ – Ứng dụng đạo hàm thực tiễn), 'Câu 2' (TH, 0.5đ – Vectơ trong không gian), 'Câu 3a' (VD, 0.5đ – Hệ trục tọa độ Oxyz trong không gian), 'Câu 3b' (VD, 0.5đ – Biểu thức tọa độ các phép toán vectơ), 'Câu 4a' (TH, 0.5đ – Tính phương sai và độ lệch chuẩn MSL ghép nhóm), 'Câu 4b' (VD, 0.5đ – So sánh/đánh giá mức độ phân tán thực tiễn bằng phương sai/độ lệch chuẩn). Tổng mảng essay = ĐÚNG 3.0 điểm.",
    ],
    scoringSummaryNote:
      "Phần 1 (12 NLC): 0,25đ/câu = 3,0đ | Phần 2 (2 Đ/S – 8 ý): bậc thang 0,1–0,25–0,5–1,0 = 2,0đ | Phần 3 (4 TLN): 0,5đ/câu = 2,0đ | Phần 4 (03–04 câu Tự luận / 06 ý): 0,5đ/ý = 3,0đ. Tổng = 10,0đ (40% NB – 30% TH – 30% VD).",
  },
];
