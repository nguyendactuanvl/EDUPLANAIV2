// ============================================================================
// ĐỢT 28: MẪU MA TRẬN & BẢN ĐẶC TẢ CUỐI HỌC KÌ I NĂM HỌC 2026–2027
// TRƯỜNG THPT VINH LỘC (TP. HUẾ) — MÔN TOÁN LỚP 11
// - 90 phút | 10,0 điểm | 70% TNKQ + 30% Tự luận | 28 lệnh hỏi
// - Tỉ lệ mức độ: 40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (8 lệnh = 3,0đ) – 30% Vận dụng (4 lệnh = 3,0đ)
// - Hiển thị đầy đủ mã câu hỏi I.1–I.12, II.1a–II.2d, III.1–III.4, IV.1a–IV.3 trong Ma trận & Bản đặc tả
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH28_VINHLOC: ProvincialExamTemplate[] = [
  // =========================================================================
  // TRƯỜNG THPT VINH LỘC (TP. HUẾ) — TOÁN LỚP 11 — CUỐI HỌC KÌ I (2026–2027)
  // =========================================================================
  {
    id: "prov_hue_vl_2026_toan11_ck1",
    optionLabel:
      "[THPT • Trường THPT Vinh Lộc (TP. Huế) 2026-2027] Cuối HK1 - Toán 11 (70% TNKQ + 30% TL • 28 lệnh • 40-30-30)",
    provinceShort: "Trường THPT Vinh Lộc (TP. Huế)",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ",
    schoolSubHeader: "TRƯỜNG THPT VINH LỘC",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 11",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 11,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Bản đặc tả Đề kiểm tra Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 11, Trường THPT Vinh Lộc (TP. Huế) (70% TNKQ + 30% Tự luận • 28 lệnh hỏi • Tỉ lệ 40% Biết – 30% Hiểu – 30% Vận dụng)",
    totalQuestionsText:
      "28 lệnh hỏi / 10,0 điểm (12 câu TN NLC [I.1–I.12] + 02 câu/8 ý Đ/S [II.1a–II.2d] + 04 câu TLN [III.1–III.4] + 03 câu/4 ý Tự luận [IV.1a, IV.1b, IV.2, IV.3])",
    levelRatioText:
      "40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (8 lệnh = 3,0đ) – 30% Vận dụng (4 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 02 câu / 8 ý (4 ý Biết = 1,0đ: II.1a, II.1b, II.2a, II.2b; 4 ý Hiểu = 1,0đ: II.1c, II.1d, II.2c, II.2d; tổng 2,0 điểm). Mỗi câu tối đa 1,0đ theo thang điểm lũy tiến: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["1101", "1102", "1103", "1104"],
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
        breakdownText: "12 Biết (I.1–I.12), 0 Hiểu, 0 VD",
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
        breakdownText:
          "4 ý Biết = 1,0đ (II.1a, II.1b, II.2a, II.2b); 4 ý Hiểu = 1,0đ (II.1c, II.1d, II.2c, II.2d)",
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
        breakdownText: "3 Hiểu = 1,5đ (III.2, III.3, III.4); 1 VD = 0,5đ (III.1)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV – Tự luận",
        fullLabel:
          "PHẦN IV. TỰ LUẬN (03 câu / 4 ý = 3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 4,
        points: 3.0,
        pointPerItemText: "IV.1a (0,5đ), IV.1b (0,5đ), IV.2 (1,0đ), IV.3 (1,0đ)",
        breakdownText:
          "1 ý Hiểu = 0,5đ (IV.1a); 3 câu/ý VD = 2,5đ (IV.1b: 0,5đ; IV.2: 1,0đ; IV.3: 1,0đ)",
      },
    ],
    units: [
      // =====================================================================
      // CHƯƠNG 1. HÀM SỐ LƯỢNG GIÁC VÀ PHƯƠNG TRÌNH LƯỢNG GIÁC (10,0% – 1,0đ)
      // =====================================================================
      {
        id: "vl11_c1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (10,0% – 1,0đ)",
        unitTitle: "Bài 1. Giá trị lượng giác của góc lượng giác",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (I.1)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khái niệm góc lượng giác, số đo rađian/độ và giá trị lượng giác ($\\sin\\alpha, \\cos\\alpha, \\tan\\alpha, \\cot\\alpha$) của góc lượng giác (Mã I.1 – 0,25đ).",
      },
      {
        id: "vl11_c1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (10,0% – 1,0đ)",
        unitTitle: "Bài 3. Hàm số lượng giác",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (I.2)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tính chẵn, lẻ, tính tuần hoàn và chu kì của các hàm số lượng giác cơ bản $y = \\sin x, y = \\cos x, y = \\tan x, y = \\cot x$ (Mã I.2 – 0,25đ).",
      },
      {
        id: "vl11_c1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (10,0% – 1,0đ)",
        unitTitle: "Bài 4. Phương trình lượng giác cơ bản",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { vd: "1 (III.1)" },
        essay: {},
        competencyNote:
          "Cả Chương 1: 2 Biết (I.1, I.2) + 1 Vận dụng (III.1) = 3 lệnh hỏi = 1,0đ (10,0%).",
        specVD:
          "Giải quyết bài toán thực tiễn gắn với phương trình lượng giác cơ bản (mô hình dao động điều hòa, thủy triều, vòng quay đu quay, chiều cao theo thời gian $t$) (Mã III.1 – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 2. DÃY SỐ, CẤP SỐ CỘNG VÀ CẤP SỐ NHÂN (17,5% – 1,75đ)
      // =====================================================================
      {
        id: "vl11_c2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số, cấp số cộng và cấp số nhân (17,5% – 1,75đ)",
        unitTitle: "Bài 5. Dãy số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (I.3)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết dãy số hữu hạn, dãy số vô hạn; nhận biết tính chất tăng, giảm, bị chặn của một dãy số $(u_n)$ (Mã I.3 – 0,25đ).",
      },
      {
        id: "vl11_c2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số, cấp số cộng và cấp số nhân (17,5% – 1,75đ)",
        unitTitle: "Bài 6. Cấp số cộng",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { th: "1 (III.2)" },
        essay: {},
        specTH:
          "Áp dụng công thức số hạng tổng quát $u_n = u_1 + (n - 1)d$ và tính chất cấp số cộng để tính số hạng thứ $k$ của cấp số cộng (Mã III.2 – 0,5đ).",
      },
      {
        id: "vl11_c2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số, cấp số cộng và cấp số nhân (17,5% – 1,75đ)",
        unitTitle: "Bài 7. Cấp số nhân",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: {},
        tf: { nb: "2 ý (II.1a, II.1b)", th: "2 ý (II.1c, II.1d)" },
        sa: {},
        essay: {},
        competencyNote:
          "Cả Chương 2: 3 Biết (I.3, II.1a, II.1b) + 3 Hiểu (II.1c, II.1d, III.2) = 6 lệnh hỏi = 1,75đ (17,5%).",
        specNB:
          "Nhận biết một dãy số là cấp số nhân, xác định số hạng đầu $u_1$ và công bội $q$ của cấp số nhân (Mã II.1a, II.1b – 0,5đ).",
        specTH:
          "Thiết lập công thức số hạng tổng quát $u_n = u_1 q^{n-1}$, tính số hạng cụ thể hoặc kiểm tra mệnh đề liên quan đến cấp số nhân (Mã II.1c, II.1d – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 3. CÁC SỐ ĐẶC TRƯNG ĐO XU THẾ TRUNG TÂM CỦA MSL GHÉP NHÓM (7,5% – 0,75đ)
      // =====================================================================
      {
        id: "vl11_c3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm (7,5% – 0,75đ)",
        unitTitle: "Bài 8. Mẫu số liệu ghép nhóm",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (I.4)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết bảng tần số ghép nhóm, xác định giá trị đại diện, độ dài nhóm và tần số của nhóm trong mẫu số liệu ghép nhóm (Mã I.4 – 0,25đ).",
      },
      {
        id: "vl11_c3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm (7,5% – 0,75đ)",
        unitTitle: "Bài 9. Các số đặc trưng đo xu thế trung tâm",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { th: "1 (III.3)" },
        essay: {},
        competencyNote:
          "Cả Chương 3: 1 Biết (I.4) + 1 Hiểu (III.3) = 2 lệnh hỏi = 0,75đ (7,5%).",
        specTH:
          "Tính được các số đặc trưng đo xu thế trung tâm (số trung bình $\\bar{x}$, trung vị $M_e$, tứ phân vị hoặc mốt $M_o$) của mẫu số liệu ghép nhóm (Mã III.3 – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 4. QUAN HỆ SONG SONG TRONG KHÔNG GIAN (35,0% – 3,5đ)
      // =====================================================================
      {
        id: "vl11_c4_1",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (35,0% – 3,5đ)",
        unitTitle: "Bài 10. Đường thẳng và mặt phẳng trong không gian",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "2 (I.5, I.6)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết các cách xác định một mặt phẳng trong không gian; nhận biết các yếu tố cơ bản của hình chóp và hình tứ diện (Mã I.5, I.6 – 0,5đ).",
      },
      {
        id: "vl11_c4_2",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (35,0% – 3,5đ)",
        unitTitle: "Bài 11. Hai đường thẳng song song",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (I.7)" },
        tf: {},
        sa: {},
        essay: { th: "1 ý (IV.1a)" },
        boldEssay: true,
        specNB:
          "Nhận biết các vị trí tương đối của hai đường thẳng trong không gian: trùng nhau, cắt nhau, song song, chéo nhau (Mã I.7 – 0,25đ).",
        specTH:
          "Xác định giao tuyến của hai mặt phẳng lần lượt chứa hai đường thẳng song song bằng định lí về giao tuyến của ba mặt phẳng (Mã IV.1a – 0,5đ).",
      },
      {
        id: "vl11_c4_3",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (35,0% – 3,5đ)",
        unitTitle: "Bài 12. Đường thẳng và mặt phẳng song song",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "1 (I.8)" },
        tf: { th: "1 ý (II.2d)" },
        sa: {},
        essay: {},
        specNB:
          "Nhận biết vị trí tương đối giữa đường thẳng và mặt phẳng, điều kiện đường thẳng song song với mặt phẳng (Mã I.8 – 0,25đ).",
        specTH:
          "Giải thích và kiểm chứng quan hệ đường thẳng song song với mặt phẳng trong hình không gian (Mã II.2d – 0,25đ).",
      },
      {
        id: "vl11_c4_4",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (35,0% – 3,5đ)",
        unitTitle: "Bài 13. Hai mặt phẳng song song",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: { nb: "2 (I.9, I.10)" },
        tf: {},
        sa: {},
        essay: { vd: "1 ý (IV.1b)" },
        boldEssay: true,
        specNB:
          "Nhận biết hình lăng trụ, hình hộp và các quan hệ song song giữa các cạnh, các mặt trong hình lăng trụ, hình hộp (Mã I.9, I.10 – 0,5đ).",
        specVD:
          "Chứng minh quan hệ song song (đường thẳng song song mặt phẳng / hai mặt phẳng song song) và tìm giao tuyến của hai mặt phẳng trong bài toán hình học không gian tổng hợp (Mã IV.1b – 0,5đ).",
      },
      {
        id: "vl11_c4_5",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (35,0% – 3,5đ)",
        unitTitle: "Bài 14. Phép chiếu song song",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: {},
        tf: { nb: "2 ý (II.2a, II.2b)", th: "1 ý (II.2c)" },
        sa: {},
        essay: {},
        competencyNote:
          "Cả Chương 4: 8 Biết (I.5–I.10, II.2a, II.2b) + 3 Hiểu (II.2c, II.2d, IV.1a) + 1 VD (IV.1b) = 12 lệnh hỏi = 3,5đ (35,0%). Lưu ý: Câu II.2 Đ/S tích hợp Bài 14 (II.2a, II.2b, II.2c) và Bài 12 (II.2d).",
        specNB:
          "Nhận biết ảnh của một điểm, ảnh của đoạn thẳng qua phép chiếu song song lên một mặt phẳng theo phương chiếu cho trước (Mã II.2a, II.2b – 0,5đ).",
        specTH:
          "Xác định và giải thích tính chất ảnh của một tam giác qua phép chiếu song song (Mã II.2c – 0,25đ).",
      },

      // =====================================================================
      // CHƯƠNG 5. GIỚI HẠN. HÀM SỐ LIÊN TỤC (30,0% – 3,0đ)
      // =====================================================================
      {
        id: "vl11_c5_1",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Giới hạn. Hàm số liên tục (30,0% – 3,0đ)",
        unitTitle: "Bài 15. Giới hạn của dãy số",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "1 (IV.2)" },
        boldEssay: true,
        specVD:
          "Vận dụng giới hạn của dãy số và tổng cấp số nhân lùi vô hạn $S = \\frac{u_1}{1 - q}$ ($|q| < 1$) để giải quyết bài toán có lời văn (thực tiễn / hình học lặp vô hạn) (Mã IV.2 – 1,0đ).",
      },
      {
        id: "vl11_c5_2",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Giới hạn. Hàm số liên tục (30,0% – 3,0đ)",
        unitTitle: "Bài 16. Giới hạn của hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (I.11)" },
        tf: {},
        sa: { th: "1 (III.4)" },
        essay: {},
        specNB:
          "Nhận biết và tính nhanh giới hạn hữu hạn của hàm số tại vô cực ($\\lim_{x \\to \\pm\\infty} f(x)$) (Mã I.11 – 0,25đ).",
        specTH:
          "Tính được giới hạn hữu hạn tại một điểm của hàm phân thức hữu tỉ (dạng khử nhân tử chung $\\frac{0}{0}$ hoặc thay trực tiếp) (Mã III.4 – 0,5đ).",
      },
      {
        id: "vl11_c5_3",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Giới hạn. Hàm số liên tục (30,0% – 3,0đ)",
        unitTitle: "Bài 17. Hàm số liên tục",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "1 (I.12)" },
        tf: {},
        sa: {},
        essay: { vd: "1 (IV.3)" },
        boldEssay: true,
        competencyNote:
          "Cả Chương 5: 2 Biết (I.11, I.12) + 1 Hiểu (III.4) + 2 VD (IV.2, IV.3) = 5 lệnh hỏi = 3,0đ (30,0%).",
        specNB:
          "Nhận biết hàm số liên tục tại một điểm, liên tục trên một khoảng (hàm đa thức, phân thức hữu tỉ, lượng giác trên từng khoảng xác định) (Mã I.12 – 0,25đ).",
        specVD:
          "Giải quyết vấn đề thực tiễn gắn với tính liên tục của hàm số (hàm cho bởi nhiều công thức như biểu giá điện/nước/cước vận chuyển, nồng độ/nhiệt độ liên tục theo thời gian, hoặc chứng minh phương trình có nghiệm) (Mã IV.3 – 1,0đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText:
          "16 lệnh (12 TN NLC: I.1–I.12 + 4 ý Đ/S: II.1a, II.1b, II.2a, II.2b)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText:
          "8 lệnh (4 ý Đ/S: II.1c, II.1d, II.2c, II.2d + 3 TLN: III.2, III.3, III.4 + 1 ý TL: IV.1a)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "4 lệnh (1 TLN: III.1 + 3 câu/ý TL: IV.1b [0,5đ], IV.2 [1,0đ], IV.3 [1,0đ])",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "28 lệnh hỏi (70% TNKQ + 30% Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Khung Ma trận & Bản đặc tả Cuối Học kì I Toán 11 (2026–2027) của Trường THPT Vinh Lộc (TP. Huế): 28 lệnh hỏi, thang 10,0 điểm, 70% TNKQ + 30% Tự luận, tỉ lệ ĐÚNG 40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (8 lệnh = 3,0đ) – 30% Vận dụng (4 lệnh = 3,0đ).",
      "Cơ cấu ĐÚNG 4 phần & mã lệnh hỏi: Phần I gồm 12 câu TN NLC × 0,25đ = 3,0đ (12 Biết: I.1–I.12); Phần II gồm 02 câu Đúng – Sai / 8 ý = 2,0đ (Câu II.1 gồm II.1a, II.1b Biết + II.1c, II.1d Hiểu; Câu II.2 gồm II.2a, II.2b Biết + II.2c, II.2d Hiểu); Phần III gồm 04 câu Trả lời ngắn × 0,5đ = 2,0đ (III.1 VD; III.2, III.3, III.4 Hiểu); Phần IV Tự luận gồm 03 câu / 4 ý = 3,0đ (IV.1a Hiểu = 0,5đ; IV.1b VD = 0,5đ; IV.2 VD = 1,0đ; IV.3 VD = 1,0đ).",
      "Phân bổ ĐÚNG từng bài học & mã câu hỏi: Chương 1 (10% – 1,0đ): Bài 1 -> I.1 (Biết), Bài 3 -> I.2 (Biết: hàm chẵn/lẻ/tuần hoàn), Bài 4 -> III.1 (VD: bài toán thực tiễn PTLG). Chương 2 (17,5% – 1,75đ): Bài 5 -> I.3 (Biết: dãy hữu hạn/vô hạn, tăng/giảm/bị chặn), Bài 6 -> III.2 (Hiểu: tính số hạng thứ k của CSC), Bài 7 -> trọn Câu II.1 Đ/S (II.1a, II.1b Biết nhận biết CSN; II.1c, II.1d Hiểu công thức số hạng tổng quát & tính số hạng). Chương 3 (7,5% – 0,75đ): Bài 8 -> I.4 (Biết: giá trị đại diện, độ dài nhóm, tần số), Bài 9 -> III.3 (Hiểu: tính số trung bình/trung vị MSL ghép nhóm). Chương 4 (35% – 3,5đ): Bài 10 -> I.5, I.6 (Biết: xác định mp, hình chóp, tứ diện), Bài 11 -> I.7 (Biết: vị trí tương đối 2 đt) & IV.1a (Hiểu 0,5đ: giao tuyến 2 mp chứa 2 đt song song), Bài 12 -> I.8 (Biết) & II.2d (Hiểu: giải thích đt // mp), Bài 13 -> I.9, I.10 (Biết: hình lăng trụ, hình hộp & song song) & IV.1b (VD 0,5đ: chứng minh song song & tìm giao tuyến), Bài 14 -> II.2a, II.2b (Biết: ảnh của điểm, đoạn thẳng qua phép chiếu song song) & II.2c (Hiểu: ảnh của tam giác qua phép chiếu song song). Chương 5 (30% – 3,0đ): Bài 15 -> IV.2 (VD 1,0đ: bài toán có lời văn liên quan cấp số nhân lùi vô hạn), Bài 16 -> I.11 (Biết: giới hạn hữu hạn tại vô cực) & III.4 (Hiểu: giới hạn hữu hạn tại 1 điểm hàm phân thức hữu tỉ), Bài 17 -> I.12 (Biết: nhận biết hàm liên tục trên khoảng) & IV.3 (VD 1,0đ: giải quyết vấn đề thực tiễn về tính liên tục của hàm số).",
    ],
    scoringSummaryNote:
      "Thang 10,0đ (28 lệnh hỏi • 40% Biết – 30% Hiểu – 30% VD): Phần I (12 câu I.1–I.12 × 0,25đ = 3,0đ) | Phần II (02 câu / 8 ý II.1a–II.2d × 1,0đ = 2,0đ; lũy tiến 0,1–0,25–0,5–1,0đ) | Phần III (04 câu III.1–III.4 × 0,5đ = 2,0đ) | Phần IV Tự luận (IV.1a = 0,5đ; IV.1b = 0,5đ; IV.2 = 1,0đ; IV.3 = 1,0đ; tổng 3,0đ).",
  },
];
