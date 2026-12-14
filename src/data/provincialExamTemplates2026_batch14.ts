// ============================================================================
// ĐỢT 14: MẪU 41 & 42 — SỞ GD&ĐT TỈNH ĐIỆN BIÊN (TOÁN 12 — 2026–2027)
// - Mẫu 41: Sở GD&ĐT Điện Biên — Cuối Học kì I Toán 12 (4 phần • 28 lệnh hỏi • 3,0đ Tự luận)
// - Mẫu 42: Sở GD&ĐT Điện Biên — Cuối Học kì II Toán 12 (4 phần • 29 lệnh hỏi • 3,0đ Tự luận)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–13
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH14: ProvincialExamTemplate[] = [
  // =========================================================================
  // 41. SỞ GD&ĐT TỈNH ĐIỆN BIÊN — TOÁN 12 — CUỐI HỌC KÌ I (2026–2027)
  // =========================================================================
  {
    id: "prov_db_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Điện Biên 2026-2027] Cuối HK1 - Toán 12 (4 phần • 28 lệnh hỏi • 3,0đ Tự luận)",
    provinceShort: "Tỉnh Điện Biên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐIỆN BIÊN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận chuẩn Sở GD&ĐT tỉnh Điện Biên năm học 2026–2027 (Cấu trúc 4 phần: 70% TNKQ – 30% Tự luận • 28 lệnh hỏi)",
    totalQuestionsText:
      "28 lệnh hỏi (22 câu: 12 NLC + 2 Đ/S [8 ý] + 4 TLN + 4 Tự luận) / 10,0 điểm",
    levelRatioText:
      "40% Biết (4,0đ) – 40% Hiểu (4,0đ) – 20% Vận dụng (2,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (TN Đúng – Sai): 2 câu / 8 ý (C1a–d, C2a–d) = 2,0 điểm (20%), chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ); gồm 4 ý Biết và 4 ý Hiểu.",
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
        breakdownText: "10 Biết, 2 Hiểu, 0 VD (C1–C12)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 2 Đ/S (8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "4 ý Biết, 4 ý Hiểu, 0 VD (C1a–d, C2a–d)",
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
        breakdownText: "1 Biết, 1 Hiểu, 2 VD (C1–C4)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 4 Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (3,0 điểm – 30%)",
        questionCount: 4,
        itemCount: 4,
        points: 3.0,
        pointPerItemText: "0,75 điểm / câu (Tổng 3,0 điểm)",
        breakdownText: "0 Biết, 2 Hiểu (C1, C3), 2 VD (C2, C4)",
      },
    ],
    units: [
      // =====================================================================
      // CHỦ ĐỀ 1 (3,0 điểm - 30% - 7 lệnh)
      // =====================================================================
      {
        id: "db12_ck1_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (3,0đ – 30% – 7 lệnh)",
        unitTitle: "1.1 Tính đơn điệu và cực trị của hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C1" },
        tf: { nb: "C1b", th: "C1c" },
        sa: {},
        essay: {},
        competencyNote: "Liên kết Câu 1 Phần II (C1a: Tiệm cận; C1b, C1c: Đơn điệu & cực trị; C1d: GTLN–GTNN).",
        specNB:
          "Nhận biết khoảng đồng biến, nghịch biến và điểm cực trị của hàm số từ bảng biến thiên hoặc đồ thị (C1; C1b).",
        specTH:
          "Tính đạo hàm, tìm khoảng đơn điệu và giá trị cực trị của hàm số cho trước (C1c).",
      },
      {
        id: "db12_ck1_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (3,0đ – 30% – 7 lệnh)",
        unitTitle: "1.2 Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C2" },
        tf: { th: "C1d" },
        sa: {},
        essay: {},
        specNB:
          "Nhận biết giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn từ bảng biến thiên hoặc đồ thị (C2).",
        specTH:
          "Tìm GTLN, GTNN của hàm số trên đoạn $[a; b]$ để kết luận đúng/sai (C1d).",
      },
      {
        id: "db12_ck1_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (3,0đ – 30% – 7 lệnh)",
        unitTitle: "1.3 Đường tiệm cận của đồ thị hàm số",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C3" },
        tf: { nb: "C1a" },
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tiệm cận đứng, tiệm cận ngang, tiệm cận xiên của đồ thị hàm phân thức từ biểu thức, bảng biến thiên hoặc đồ thị (C3; C1a).",
      },
      {
        id: "db12_ck1_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (3,0đ – 30% – 7 lệnh)",
        unitTitle: "1.4 Khảo sát và vẽ đồ thị hàm số",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: { th: "C2" },
        essay: {},
        specTH:
          "Đọc đồ thị / bảng biến thiên của hàm bậc ba hoặc phân thức để xác định hệ số hoặc tính giá trị biểu thức liên quan (TLN C2).",
      },
      {
        id: "db12_ck1_1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (3,0đ – 30% – 7 lệnh)",
        unitTitle: "1.5 Ứng dụng đạo hàm để giải quyết một số vấn đề thực tiễn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "C2 (0,75đ)" },
        boldEssay: true,
        specVD:
          "Thiết lập mô hình hàm số và vận dụng đạo hàm tìm GTLN/GTNN giải quyết bài toán tối ưu thực tiễn về kinh tế, sản xuất, hình học hoặc chuyển động (Tự luận C2 – 0,75đ).",
      },

      // =====================================================================
      // CHỦ ĐỀ 2 (5,0 điểm - 50% - 15 lệnh)
      // =====================================================================
      {
        id: "db12_ck1_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Vectơ và hệ trục tọa độ trong không gian (5,0đ – 50% – 15 lệnh)",
        unitTitle: "2.1 Vectơ trong không gian",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "C4, C5" },
        tf: { nb: "C2a, C2b", th: "C2c, C2d" },
        sa: {},
        essay: { vd: "C4 (0,75đ)" },
        boldEssay: true,
        competencyNote: "Câu 2 Phần II trọn vẹn 4 ý (C2a, C2b Biết; C2c, C2d Hiểu) thuộc bài Vectơ trong không gian.",
        specNB:
          "Nhận biết các khái niệm vectơ trong không gian, quy tắc ba điểm, quy tắc hình hộp, vectơ bằng nhau, góc giữa hai vectơ (C4, C5; C2a, C2b).",
        specTH:
          "Thực hiện phép toán vectơ, tính độ dài và tích vô hướng của hai vectơ trong hình chóp, hình lăng trụ, hình hộp (C2c, C2d).",
        specVD:
          "Vận dụng vectơ và tích vô hướng trong không gian giải quyết bài toán tổng hợp lực / chứng minh hoặc tính góc, khoảng cách trong thực tiễn (Tự luận C4 – 0,75đ).",
      },
      {
        id: "db12_ck1_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Vectơ và hệ trục tọa độ trong không gian (5,0đ – 50% – 15 lệnh)",
        unitTitle: "2.2 Hệ trục tọa độ Oxyz trong không gian",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { nb: "C6, C7" },
        tf: {},
        sa: { nb: "C3" },
        essay: {},
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ theo các vectơ đơn vị $\\vec{i}, \\vec{j}, \\vec{k}$, tọa độ hình chiếu lên trục/mặt phẳng tọa độ (C6, C7; TLN C3).",
      },
      {
        id: "db12_ck1_2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Vectơ và hệ trục tọa độ trong không gian (5,0đ – 50% – 15 lệnh)",
        unitTitle: "2.3 Biểu thức tọa độ của các phép toán vectơ",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "C8", th: "C9" },
        tf: {},
        sa: { vd: "C4" },
        essay: { th: "C3 (0,75đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết công thức tọa độ tổng/hiệu hai vectơ, tích một số với vectơ, trung điểm, trọng tâm trong $Oxyz$ (C8).",
        specTH:
          "Tính tích vô hướng, độ dài vectơ, góc giữa hai vectơ và xác định tọa độ đỉnh của hình bình hành/tam giác vuông trong $Oxyz$ (C9; Tự luận C3 – 0,75đ).",
        specVD:
          "Gắn hệ trục tọa độ $Oxyz$ giải quyết bài toán định vị 3D, khoảng cách hoặc cực trị độ dài gắn thực tiễn (TLN C4).",
      },

      // =====================================================================
      // CHỦ ĐỀ 3 (2,0 điểm - 20% - 6 lệnh)
      // =====================================================================
      {
        id: "db12_ck1_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chủ đề 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (2,0đ – 20% – 6 lệnh)",
        unitTitle: "3.1 Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C10" },
        tf: {},
        sa: { vd: "C1" },
        essay: {},
        specNB:
          "Nhận biết công thức khoảng biến thiên $R$ của mẫu số liệu ghép nhóm từ bảng tần số ghép nhóm (C10).",
        specVD:
          "Tính khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ và vận dụng so sánh mức độ phân tán của số liệu thực tiễn (TLN C1).",
      },
      {
        id: "db12_ck1_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chủ đề 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (2,0đ – 20% – 6 lệnh)",
        unitTitle: "3.2 Phương sai và độ lệch chuẩn",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C11", th: "C12" },
        tf: {},
        sa: {},
        essay: { th: "C1 (0,75đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết mối liên hệ $s = \\sqrt{s^2}$ và ý nghĩa của phương sai, độ lệch chuẩn của mẫu số liệu ghép nhóm (C11).",
        specTH:
          "Tính số trung bình, phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm để nhận xét độ đồng đều (C12; Tự luận C1 – 0,75đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText: "10 câu NLC (2,5đ) + 4 ý Đ/S (1,0đ) + 1 câu TLN (0,5đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu",
        detailText: "2 câu NLC (0,5đ) + 4 ý Đ/S (1,0đ) + 1 câu TLN (0,5đ) + 2 câu Tự luận (1,5đ)",
        pointsText: "4,0đ (theo khung Sở)",
        percentText: "40%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "2 câu TLN (1,0đ) + 2 câu Tự luận (1,5đ)",
        pointsText: "2,0đ (theo khung Sở)",
        percentText: "20%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "28 lệnh hỏi (12 NLC + 2 Đ/S [8 ý] + 4 TLN + 4 Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối cấu trúc 4 phần (28 lệnh hỏi – 10,0 điểm) chuẩn Sở GD&ĐT tỉnh Điện Biên HK1 Toán 12 (2026–2027): Phần I (12 câu NLC C1–C12 = 3,0đ: 10 Biết, 2 Hiểu ở C9 & C12), Phần II (2 câu Đ/S C1a–d & C2a–d = 2,0đ: 4 Biết, 4 Hiểu), Phần III (4 câu TLN C1–C4 = 2,0đ: 1 Biết C3, 1 Hiểu C2, 2 VD C1 & C4), Phần IV (4 câu Tự luận C1–C4 = 3,0đ, mỗi câu 0,75đ: 2 Hiểu là C1 & C3, 2 VD là C2 & C4).",
      "Giữ đúng mã vị trí câu hỏi từng đơn vị kiến thức: Chủ đề 1 (3,0đ: NLC C1–C3; Đ/S C1a Tiệm cận, C1b–c Đơn điệu/cực trị, C1d GTLN/GTNN; TLN C2 Khảo sát đồ thị; Tự luận C2 VD 0,75đ bài toán tối ưu thực tiễn đạo hàm); Chủ đề 2 (5,0đ: NLC C4–C9; Đ/S C2a–d Vectơ không gian; TLN C3 Biết tọa độ Oxyz, C4 VD biểu thức tọa độ; Tự luận C3 Hiểu 0,75đ tọa độ Oxyz, C4 VD 0,75đ vectơ trong không gian); Chủ đề 3 (2,0đ: NLC C10–C12; TLN C1 VD khoảng tứ phân vị; Tự luận C1 Hiểu 0,75đ phương sai & độ lệch chuẩn).",
      "Trong mảng JSON 'essay', xuất ĐÚNG 4 phần tử với codeLabel lần lượt là 'Câu 1', 'Câu 2', 'Câu 3', 'Câu 4', mỗi câu có points = 0.75 (tổng điểm phần Tự luận = ĐÚNG 3.0 điểm) kèm thang điểm chấm chi tiết từng bước trong trường solution.",
      "Đáp án mỗi câu Phần III (TLN) chỉ tối đa 4 kí tự (kể cả dấu âm và dấu phẩy thập phân).",
    ],
    scoringSummaryNote:
      "Phần I (12 NLC): 0,25đ/câu = 3,0đ | Phần II (2 Đ/S): bậc thang 0,1–0,25–0,5–1,0 = 2,0đ | Phần III (4 TLN): 0,5đ/câu = 2,0đ | Phần IV (4 Tự luận): 0,75đ/câu = 3,0đ. Tổng = 10,0đ (40% Biết – 40% Hiểu – 20% VD).",
  },

  // =========================================================================
  // 42. SỞ GD&ĐT TỈNH ĐIỆN BIÊN — TOÁN 12 — CUỐI HỌC KÌ II (2026–2027)
  // =========================================================================
  {
    id: "prov_db_2026_toan12_ck2",
    optionLabel:
      "[Sở GD Điện Biên 2026-2027] Cuối HK2 - Toán 12 (4 phần • 29 lệnh hỏi • 3,0đ Tự luận)",
    provinceShort: "Tỉnh Điện Biên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐIỆN BIÊN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ II – MÔN TOÁN 12",
    semesterLabel: "Cuối HK2",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận chuẩn Sở GD&ĐT tỉnh Điện Biên năm học 2026–2027 (Cấu trúc 4 phần: 70% TNKQ – 30% Tự luận • 29 lệnh hỏi)",
    totalQuestionsText:
      "29 lệnh hỏi (23 câu: 12 NLC + 2 Đ/S [8 ý] + 4 TLN + 5 Tự luận) / 10,0 điểm",
    levelRatioText:
      "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (TN Đúng – Sai): 2 câu / 8 ý = 2,0 điểm (20%), chấm bậc thang (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ); mỗi câu gồm 2 ý Biết (a, b), 1 ý Hiểu (c) và 1 ý Vận dụng (d).",
    defaultExamCodes: ["1205", "1206", "1207", "1208"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (100% mức Biết: C1–C12)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 2 Đ/S (8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm – 20%)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "4 ý Biết (1,0đ) + 2 ý Hiểu (0,5đ) + 2 ý VD (0,5đ)",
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
        breakdownText: "0 Biết, 2 Hiểu (1,0đ), 2 VD thực tế (1,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 5 Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (3,0 điểm – 30%)",
        questionCount: 5,
        itemCount: 5,
        points: 3.0,
        pointPerItemText: "3 câu Hiểu × 0,5đ + 1 câu VD 1,0đ + 1 câu VD 0,5đ",
        breakdownText: "0 Biết, 3 Hiểu (1,5đ), 2 VD thực tế (1,5đ)",
      },
    ],
    units: [
      // =====================================================================
      // CHỦ ĐỀ 1. NGUYÊN HÀM VÀ TÍCH PHÂN (3,0 điểm - 30% - 8 lệnh)
      // =====================================================================
      {
        id: "db12_ck2_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Nguyên hàm và tích phân (3,0đ – 30% – 8 lệnh)",
        unitTitle: "1.1 Nguyên hàm",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "2 (C1, C2)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khái niệm, tính chất và bảng nguyên hàm của các hàm số sơ cấp cơ bản (đa thức, lượng giác, mũ) (C1, C2).",
      },
      {
        id: "db12_ck2_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Nguyên hàm và tích phân (3,0đ – 30% – 8 lệnh)",
        unitTitle: "1.2 Tích phân",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { nb: "2 (C3, C4)" },
        tf: {},
        sa: { th: "1 (C1)" },
        essay: {},
        specNB:
          "Nhận biết định nghĩa và tính chất cơ bản của tích phân trên đoạn $[a; b]$ (C3, C4).",
        specTH:
          "Tính tích phân các hàm số sơ cấp, hàm cho bởi nhiều công thức hoặc vận dụng tính chất tích phân (TLN C1).",
      },
      {
        id: "db12_ck2_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chủ đề 1. Nguyên hàm và tích phân (3,0đ – 30% – 8 lệnh)",
        unitTitle: "1.3 Ứng dụng hình học của tích phân",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { nb: "2 (C5, C6)" },
        tf: {},
        sa: {},
        essay: { vd: "1 (C1 – 1,0đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết công thức tính diện tích hình phẳng giới hạn bởi các đường và thể tích khối tròn xoay quanh trục $Ox$ (C5, C6).",
        specVD:
          "Vận dụng tích phân tính diện tích hình phẳng hoặc thể tích vật thể tròn xoay giải quyết bài toán thực tiễn về kiến trúc, thiết kế, xây dựng hoặc sản xuất (Tự luận C1 – 1,0đ).",
      },

      // =====================================================================
      // CHỦ ĐỀ 2. PHƯƠNG PHÁP TỌA ĐỘ TRONG KHÔNG GIAN (4,5 điểm - 45% - 14 lệnh)
      // =====================================================================
      {
        id: "db12_ck2_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Phương pháp tọa độ trong không gian (4,5đ – 45% – 14 lệnh)",
        unitTitle: "2.1 Phương trình mặt phẳng",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "1 (C7)" },
        tf: { nb: "2 (C1a, C1b)", th: "1 (C1c)", vd: "1 (C1d)" },
        sa: { th: "1 (C2)" },
        essay: { th: "1 (C2 – 0,5đ)" },
        boldEssay: true,
        competencyNote: "Câu 1 Phần II (2 Biết, 1 Hiểu, 1 VD) khai thác trọn vẹn về phương trình mặt phẳng, vị trí tương đối và khoảng cách.",
        specNB:
          "Nhận biết vectơ pháp tuyến, phương trình tổng quát mặt phẳng và điều kiện điểm thuộc mặt phẳng trong $Oxyz$ (C7; C1a, C1b).",
        specTH:
          "Viết phương trình mặt phẳng đi qua điểm cho trước và thỏa mãn điều kiện song song/vuông góc, tính khoảng cách từ điểm đến mặt phẳng (C1c; TLN C2; Tự luận C2 – 0,5đ).",
        specVD:
          "Vận dụng phương trình mặt phẳng và khoảng cách giải bài toán cực trị hoặc mô hình hình học không gian thực tế (C1d).",
      },
      {
        id: "db12_ck2_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Phương pháp tọa độ trong không gian (4,5đ – 45% – 14 lệnh)",
        unitTitle: "2.2 Phương trình đường thẳng trong không gian",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C8)" },
        tf: {},
        sa: { vd: "1 (C3)" },
        essay: {},
        specNB:
          "Nhận biết vectơ chỉ phương, phương trình tham số và phương trình chính tắc của đường thẳng trong $Oxyz$ (C8).",
        specVD:
          "Vận dụng phương trình đường thẳng trong $Oxyz$ giải quyết bài toán thực tiễn về quỹ đạo chuyển động, đường bay, tia sáng hoặc giao điểm (TLN C3).",
      },
      {
        id: "db12_ck2_2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Phương pháp tọa độ trong không gian (4,5đ – 45% – 14 lệnh)",
        unitTitle: "2.3 Công thức tính góc trong không gian",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C9)" },
        tf: {},
        sa: { vd: "1 (C4)" },
        essay: {},
        specNB:
          "Nhận biết công thức tính góc giữa hai đường thẳng, giữa đường thẳng và mặt phẳng, giữa hai mặt phẳng trong $Oxyz$ (C9).",
        specVD:
          "Vận dụng công thức tính góc trong không gian giải bài toán thực tiễn về độ dốc mái nhà, góc nghiêng thiết bị, góc chiếu năng lượng mặt trời (TLN C4).",
      },
      {
        id: "db12_ck2_2_4",
        chapterOrder: 2,
        chapterTitle:
          "Chủ đề 2. Phương pháp tọa độ trong không gian (4,5đ – 45% – 14 lệnh)",
        unitTitle: "2.4 Phương trình mặt cầu",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C10)" },
        tf: {},
        sa: {},
        essay: { th: "1 (C3 – 0,5đ)" },
        boldEssay: true,
        specNB:
          "Xác định tâm và bán kính mặt cầu từ phương trình chính tắc hoặc khai triển trong $Oxyz$ (C10).",
        specTH:
          "Viết phương trình mặt cầu biết tâm và đi qua một điểm / có đường kính $AB$ / tiếp xúc với mặt phẳng cho trước (Tự luận C3 – 0,5đ).",
      },

      // =====================================================================
      // CHỦ ĐỀ 3. XÁC SUẤT CÓ ĐIỀU KIỆN (2,5 điểm - 25% - 7 lệnh)
      // =====================================================================
      {
        id: "db12_ck2_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chủ đề 3. Xác suất có điều kiện (2,5đ – 25% – 7 lệnh)",
        unitTitle: "3.1 Xác suất có điều kiện",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "1 (C11)" },
        tf: { nb: "2 (C2a, C2b)", th: "1 (C2c)", vd: "1 (C2d)" },
        sa: {},
        essay: { th: "1 (C4 – 0,5đ)" },
        boldEssay: true,
        competencyNote: "Câu 2 Phần II (2 Biết, 1 Hiểu, 1 VD) khai thác xác suất có điều kiện và công thức nhân xác suất gắn bối cảnh thực tế.",
        specNB:
          "Nhận biết định nghĩa và công thức tính xác suất có điều kiện $P(A|B) = \\frac{P(A \\cap B)}{P(B)}$ (C11; C2a, C2b).",
        specTH:
          "Sử dụng sơ đồ hình cây hoặc công thức nhân xác suất tính xác suất có điều kiện trong bài toán thực tế (C2c; Tự luận C4 – 0,5đ).",
        specVD:
          "Vận dụng xác suất có điều kiện đánh giá biến cố độc lập / phân tích tình huống thực tiễn nhiều bước (C2d).",
      },
      {
        id: "db12_ck2_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chủ đề 3. Xác suất có điều kiện (2,5đ – 25% – 7 lệnh)",
        unitTitle: "3.2 Công thức xác suất toàn phần và công thức Bayes",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C12)" },
        tf: {},
        sa: {},
        essay: { vd: "1 (C5 – 0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết công thức xác suất toàn phần và công thức Bayes (C12).",
        specVD:
          "Vận dụng công thức xác suất toàn phần và công thức Bayes giải quyết bài toán thực tiễn về y tế, kiểm định chất lượng hoặc dự báo (Tự luận C5 – 0,5đ).",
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
        detailText: "2 ý Đ/S (0,5đ) + 2 câu TLN (1,0đ) + 3 câu Tự luận × 0,5đ (1,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "2 ý Đ/S (0,5đ) + 2 câu TLN thực tế (1,0đ) + 2 câu Tự luận thực tế (1,0đ + 0,5đ = 1,5đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "29 lệnh hỏi (12 NLC + 2 Đ/S [8 ý] + 4 TLN + 5 Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối cấu trúc 4 phần (29 lệnh hỏi – 10,0 điểm) chuẩn Sở GD&ĐT tỉnh Điện Biên HK2 Toán 12 (2026–2027): Phần I (12 câu NLC đều mức Biết = 3,0đ), Phần II (2 câu Đ/S / 8 ý = 2,0đ: mỗi câu 2 Biết + 1 Hiểu + 1 VD; Câu 1 Phương trình mặt phẳng, Câu 2 Xác suất có điều kiện), Phần III (4 câu TLN = 2,0đ: 2 Hiểu là Tích phân & Mặt phẳng; 2 VD thực tế là Đường thẳng & Góc trong không gian), Phần IV (5 câu Tự luận = 3,0đ: 3 Hiểu × 0,5đ + 2 VD thực tế gồm 1,0đ + 0,5đ).",
      "Trong mảng JSON 'essay', xuất ĐÚNG 5 phần tử theo đúng thứ tự và biểu điểm tổng 3,0 điểm: Câu 1 (VD thực tế – Ứng dụng hình học của tích phân, points = 1.0), Câu 2 (Hiểu – Phương trình mặt phẳng, points = 0.5), Câu 3 (Hiểu – Phương trình mặt cầu, points = 0.5), Câu 4 (Hiểu – Xác suất có điều kiện, points = 0.5), Câu 5 (VD thực tế – Công thức xác suất toàn phần & Bayes, points = 0.5).",
      "Các câu Vận dụng thực tế (TLN C3 Đường thẳng, TLN C4 Góc trong không gian, Tự luận C1 Ứng dụng tích phân, Tự luận C5 Bayes) phải gắn bối cảnh thực tiễn rõ ràng, số liệu tự nhiên, chính xác 100% về mặt toán học.",
      "Đáp án mỗi câu Phần III (TLN) chỉ tối đa 4 kí tự (kể cả dấu âm và dấu phẩy thập phân).",
    ],
    scoringSummaryNote:
      "Phần I (12 NLC): 0,25đ/câu = 3,0đ | Phần II (2 Đ/S): bậc thang 0,1–0,25–0,5–1,0 = 2,0đ | Phần III (4 TLN): 0,5đ/câu = 2,0đ | Phần IV (5 Tự luận): 3 câu Hiểu × 0,5đ + 1 câu VD 1,0đ + 1 câu VD 0,5đ = 3,0đ. Tổng = 10,0đ (40% Biết – 30% Hiểu – 30% VD).",
  },
];
