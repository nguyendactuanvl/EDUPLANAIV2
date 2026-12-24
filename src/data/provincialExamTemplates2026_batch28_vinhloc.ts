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

  // =========================================================================
  // TRƯỜNG THPT VINH LỘC (TP. HUẾ) — TOÁN LỚP 10 — CUỐI HỌC KÌ I (2026–2027)
  // =========================================================================
  {
    id: "prov_hue_vl_2026_toan10_ck1",
    optionLabel:
      "[THPT • Trường THPT Vinh Lộc (TP. Huế) 2026-2027] Cuối HK1 - Toán 10 (70% TNKQ + 30% TL • 27 lệnh • 14 Biết – 7 Hiểu – 6 VD)",
    provinceShort: "Trường THPT Vinh Lộc (TP. Huế)",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ",
    schoolSubHeader: "TRƯỜNG THPT VINH LỘC",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 10",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 10,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận & Bản đặc tả Đề kiểm tra Cuối Học kì I năm học 2026–2027 – Môn Toán lớp 10, Trường THPT Vinh Lộc (TP. Huế) (70% TNKQ + 30% Tự luận • 27 lệnh hỏi • 14 Biết – 7 Hiểu – 6 Vận dụng)",
    totalQuestionsText:
      "27 lệnh hỏi / 10,0 điểm (12 câu TN NLC [C1–C12] + 02 câu/8 ý Đ/S [1a–1d, 2a–2d] + 04 câu TLN [TLN C1–C4] + 03 câu Tự luận [TL C1–C3])",
    levelRatioText:
      "35% Biết (14 lệnh = 3,5đ) – 35% Hiểu (7 lệnh = 3,5đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 02 câu / 8 ý (2 ý Biết: 1a, 2a; 4 ý Hiểu: 1b, 1c, 2b, 2c; 2 ý Vận dụng: 1d, 2d; tổng 2,0 điểm). Mỗi câu tối đa 1,0đ theo thang điểm lũy tiến: đúng 1 ý = 0,1đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,5đ; đúng 4 ý = 1,0đ.",
    defaultExamCodes: ["1001", "1002", "1003", "1004"],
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
        breakdownText: "12 Biết (C1–C12), 0 Hiểu, 0 VD",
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
          "2 ý Biết (1a, 2a); 4 ý Hiểu (1b, 1c, 2b, 2c); 2 ý VD (1d, 2d)",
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
        breakdownText:
          "1 Hiểu = 0,5đ (TLN C1); 3 VD = 1,5đ (TLN C2, TLN C3, TLN C4)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV – Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (03 câu = 3,0 điểm – 30%)",
        questionCount: 3,
        itemCount: 3,
        points: 3.0,
        pointPerItemText: "1,0 điểm / câu (TL C1, TL C2, TL C3)",
        breakdownText: "2 Hiểu = 2,0đ (TL C1, TL C3); 1 VD = 1,0đ (TL C2)",
      },
    ],
    units: [
      // =====================================================================
      // CHƯƠNG 1. TẬP HỢP. MỆNH ĐỀ. BPT VÀ HBPT BẬC NHẤT HAI ẨN (17,5% – 1,75đ)
      // =====================================================================
      {
        id: "vl10_c1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Tập hợp. Mệnh đề. BPT và HBPT bậc nhất hai ẩn (17,5% – 1,75đ)",
        unitTitle: "Mệnh đề",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C1)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết mệnh đề toán học, mệnh đề phủ định, mệnh đề kéo theo, mệnh đề tương đương và xác định tính đúng/sai của một mệnh đề đơn giản (Mã C1 – 0,25đ).",
      },
      {
        id: "vl10_c1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Tập hợp. Mệnh đề. BPT và HBPT bậc nhất hai ẩn (17,5% – 1,75đ)",
        unitTitle: "Tập hợp. Các phép toán trên tập hợp",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: { nb: "2 (C2, C3)" },
        tf: {},
        sa: { th: "1 (TLN C1)" },
        essay: {},
        specNB:
          "Nhận biết cách cho tập hợp (liệt kê, chỉ ra tính chất đặc trưng), tập con, hai tập hợp bằng nhau và các khoảng/đoạn trên $\\mathbb{R}$ (Mã C2, C3 – 0,5đ).",
        specTH:
          "Thực hiện các phép toán hợp ($A \\cup B$), giao ($A \\cap B$), hiệu ($A \\setminus B$), phần bù ($C_E A$) trên tập hợp và sử dụng biểu đồ Ven giải quyết bài toán đếm phần tử (Mã TLN C1 – 0,5đ).",
      },
      {
        id: "vl10_c1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Tập hợp. Mệnh đề. BPT và HBPT bậc nhất hai ẩn (17,5% – 1,75đ)",
        unitTitle: "Bất phương trình, hệ BPT bậc nhất hai ẩn và ứng dụng",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "2 (C4, C5)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Cả Chương 1: 5 Biết (C1–C5) + 1 Hiểu (TLN C1) = 6 lệnh hỏi = 1,75đ (17,5%).",
        specNB:
          "Nhận biết bất phương trình bậc nhất hai ẩn $ax + by < c$, hệ bất phương trình bậc nhất hai ẩn; nhận biết nghiệm và miền nghiệm của BPT/hệ BPT bậc nhất hai ẩn trên mặt phẳng tọa độ (Mã C4, C5 – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 2. HỆ THỨC LƯỢNG TRONG TAM GIÁC (7,5% – 0,75đ)
      // =====================================================================
      {
        id: "vl10_c2_1",
        chapterOrder: 2,
        chapterTitle: "Chương 2. Hệ thức lượng trong tam giác (7,5% – 0,75đ)",
        unitTitle:
          "Hệ thức lượng trong tam giác. Định lí côsin, sin, diện tích, giải tam giác",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C6)" },
        tf: {},
        sa: { vd: "1 (TLN C2)" },
        essay: {},
        competencyNote:
          "Cả Chương 2: 1 Biết (C6) + 1 Vận dụng (TLN C2) = 2 lệnh hỏi = 0,75đ (7,5%).",
        specNB:
          "Nhận biết giá trị lượng giác của góc từ $0^\\circ$ đến $180^\\circ$, định lí côsin ($a^2 = b^2 + c^2 - 2bc\\cos A$), định lí sin ($\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R$) và các công thức tính diện tích tam giác (Mã C6 – 0,25đ).",
        specVD:
          "Vận dụng định lí côsin, định lí sin và công thức diện tích giải bài toán thực tiễn gắn với giải tam giác (đo khoảng cách giữa hai địa điểm bị ngăn cách, chiều cao tháp/cây, hàng hải, địa hình) (Mã TLN C2 – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 3. PHƯƠNG PHÁP TỌA ĐỘ TRONG MẶT PHẲNG (42,5% – 4,25đ)
      // =====================================================================
      {
        id: "vl10_c3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Phương pháp tọa độ trong mặt phẳng (42,5% – 4,25đ)",
        unitTitle: "Vectơ, các phép toán vectơ và ứng dụng trong Vật lí",
        percentText: "20,0%",
        pointsText: "2,0đ",
        mc: { nb: "1 (C7)" },
        tf: { nb: "1 ý (1a)" },
        sa: { vd: "1 (TLN C3)" },
        essay: { vd: "1 (TL C2)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm vectơ, độ dài vectơ, hai vectơ cùng phương/cùng hướng/bằng nhau/đối nhau; nhận biết quy tắc ba điểm, quy tắc hình bình hành, tính chất trung điểm và trọng tâm tam giác (Mã C7 – 0,25đ; Mã 1a – 0,25đ).",
        specVD:
          "Vận dụng tổng, hiệu hai vectơ, tích của một số với vectơ và tích vô hướng để giải bài toán thực tiễn Vật lí (tổng hợp lực, công của lực $A = \\vec{F} \\cdot \\vec{d}$) và bài toán hình học phẳng tổng hợp (chứng minh đẳng thức vectơ, ba điểm thẳng hàng, tìm điểm thỏa mãn hệ thức vectơ) (Mã TLN C3 – 0,5đ; Mã TL C2 – 1,0đ).",
      },
      {
        id: "vl10_c3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Phương pháp tọa độ trong mặt phẳng (42,5% – 4,25đ)",
        unitTitle:
          "Tọa độ của vectơ, biểu thức tọa độ các phép toán vectơ & giải tam giác",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "2 (C8, C9)" },
        tf: { th: "2 ý (1b, 1c)", vd: "1 ý (1d)" },
        sa: {},
        essay: { th: "1 (TL C3)" },
        boldEssay: true,
        competencyNote:
          "Cả Chương 3: 4 Biết (C7, C8, C9, 1a) + 3 Hiểu (1b, 1c, TL C3) + 3 VD (1d, TLN C3, TL C2) = 10 lệnh hỏi = 4,25đ (42,5%). Câu 1 Đ/S tích hợp Bài Vectơ (1a) và Tọa độ vectơ (1b, 1c, 1d).",
        specNB:
          "Nhận biết tọa độ của điểm, tọa độ của vectơ $\\vec{u} = x\\vec{i} + y\\vec{j}$, tọa độ của vectơ $\\overrightarrow{AB}$, tọa độ trung điểm đoạn thẳng và trọng tâm tam giác trong mặt phẳng $Oxy$ (Mã C8, C9 – 0,5đ).",
        specTH:
          "Tính được tọa độ tổng, hiệu hai vectơ, tích của một số với vectơ, độ dài vectơ, tích vô hướng $\\vec{u} \\cdot \\vec{v} = x_1 x_2 + y_1 y_2$, góc giữa hai vectơ và giải tam giác bằng phương pháp tọa độ trong mặt phẳng $Oxy$ (Mã 1b, 1c – 0,5đ; Mã TL C3 – 1,0đ).",
        specVD:
          "Vận dụng biểu thức tọa độ của các phép toán vectơ để tìm tọa độ điểm thỏa mãn điều kiện hình học/cực trị hoặc bài toán ứng dụng trên hệ trục $Oxy$ (Mã 1d – 0,25đ).",
      },

      // =====================================================================
      // CHƯƠNG 4. THỐNG KÊ (32,5% – 3,25đ)
      // =====================================================================
      {
        id: "vl10_c4_1",
        chapterOrder: 4,
        chapterTitle: "Chương 4. Thống kê (32,5% – 3,25đ)",
        unitTitle: "Số gần đúng. Sai số",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "1 (C10)" },
        tf: { vd: "1 ý (2d)" },
        sa: {},
        essay: {},
        specNB:
          "Nhận biết số gần đúng, sai số tuyệt đối $\\Delta_a = |\\bar{a} - a|$, độ chính xác $d$, sai số tương đối $\\delta_a$ và quy tắc làm tròn số gần đúng (Mã C10 – 0,25đ).",
        specVD:
          "Vận dụng kiến thức về số gần đúng, sai số và độ chính xác để đánh giá chất lượng phép đo, ước lượng sai số trong tình huống thực tiễn (Mã 2d – 0,25đ).",
      },
      {
        id: "vl10_c4_2",
        chapterOrder: 4,
        chapterTitle: "Chương 4. Thống kê (32,5% – 3,25đ)",
        unitTitle:
          "Các số đặc trưng đo xu thế trung tâm cho MSL không ghép nhóm",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "1 (C11)" },
        tf: { nb: "1 ý (2a)", th: "1 ý (2b)" },
        sa: {},
        essay: { th: "1 (TL C1)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm và đọc được số trung bình $\\bar{x}$, trung vị $M_e$, tứ phân vị ($Q_1, Q_2, Q_3$) và mốt $M_o$ của mẫu số liệu không ghép nhóm (Mã C11 – 0,25đ; Mã 2a – 0,25đ).",
        specTH:
          "Tính được số trung bình $\\bar{x}$, trung vị $M_e$, các tứ phân vị $Q_1, Q_2, Q_3$ và mốt $M_o$ của mẫu số liệu không ghép nhóm; giải thích ý nghĩa thực tiễn của các số đặc trưng đo xu thế trung tâm (Mã 2b – 0,25đ; Mã TL C1 – 1,0đ).",
      },
      {
        id: "vl10_c4_3",
        chapterOrder: 4,
        chapterTitle: "Chương 4. Thống kê (32,5% – 3,25đ)",
        unitTitle:
          "Các số đặc trưng đo mức độ phân tán cho MSL không ghép nhóm",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: { nb: "1 (C12)" },
        tf: { th: "1 ý (2c)" },
        sa: { vd: "1 (TLN C4)" },
        essay: {},
        competencyNote:
          "Cả Chương 4: 4 Biết (C10, C11, C12, 2a) + 3 Hiểu (2b, 2c, TL C1) + 2 VD (2d, TLN C4) = 9 lệnh hỏi = 3,25đ (32,5%). Câu 2 Đ/S tích hợp Xu thế trung tâm (2a, 2b), Phân tán (2c) và Số gần đúng/Sai số (2d).",
        specNB:
          "Nhận biết khoảng biến thiên $R$, khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$, phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu không ghép nhóm (Mã C12 – 0,25đ).",
        specTH:
          "Tính được khoảng biến thiên $R$, khoảng tứ phân vị $\\Delta_Q$, phương sai $s^2$ hoặc độ lệch chuẩn $s$ của mẫu số liệu không ghép nhóm (Mã 2c – 0,25đ).",
        specVD:
          "Vận dụng khoảng tứ phân vị $\\Delta_Q$, phương sai $s^2$ và độ lệch chuẩn $s$ để phát hiện giá trị bất thường (ngoại lệ) hoặc so sánh mức độ ổn định/phân tán giữa hai mẫu số liệu thực tiễn (Mã TLN C4 – 0,5đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "14 lệnh (12 TN NLC: C1–C12 + 2 ý Đ/S: 1a, 2a)",
        pointsText: "3,5đ",
        percentText: "35%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText:
          "7 lệnh (4 ý Đ/S: 1b, 1c, 2b, 2c + 1 TLN: TLN C1 + 2 TL: TL C1, TL C3)",
        pointsText: "3,5đ",
        percentText: "35%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "6 lệnh (2 ý Đ/S: 1d, 2d + 3 TLN: TLN C2, TLN C3, TLN C4 + 1 TL: TL C2)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "27 lệnh hỏi (70% TNKQ + 30% Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Khung Ma trận & Bản đặc tả Cuối Học kì I Toán 10 (2026–2027) của Trường THPT Vinh Lộc (TP. Huế): 27 lệnh hỏi, thang 10,0 điểm, 70% TNKQ + 30% Tự luận, gồm 14 Biết (3,5đ) – 7 Hiểu (3,5đ) – 6 Vận dụng (3,0đ).",
      "Cơ cấu ĐÚNG 4 phần & mã lệnh hỏi: Phần I gồm 12 câu TN NLC × 0,25đ = 3,0đ (12 Biết: C1–C12); Phần II gồm 02 câu Đúng – Sai / 8 ý = 2,0đ (Câu 1 gồm 1a Biết, 1b–1c Hiểu, 1d VD; Câu 2 gồm 2a Biết, 2b–2c Hiểu, 2d VD); Phần III gồm 04 câu Trả lời ngắn × 0,5đ = 2,0đ (TLN C1 Hiểu; TLN C2, TLN C3, TLN C4 VD); Phần IV Tự luận gồm 03 câu × 1,0đ = 3,0đ (TL C1 Hiểu; TL C2 VD; TL C3 Hiểu).",
      "Phân bổ ĐÚNG từng chương/chủ đề & mã câu hỏi: Chương 1 (17,5% – 1,75đ): Mệnh đề -> C1 (Biết: xác định đúng/sai mệnh đề); Tập hợp & phép toán -> C2, C3 (Biết) và TLN C1 (Hiểu: hợp, giao, hiệu, phần bù, biểu đồ Ven); BPT & HBPT bậc nhất hai ẩn -> C4, C5 (Biết). Chương 2 (7,5% – 0,75đ): Hệ thức lượng trong tam giác -> C6 (Biết) và TLN C2 (VD: bài toán thực tiễn giải tam giác). Chương 3 (42,5% – 4,25đ): Vectơ, các phép toán vectơ & ứng dụng Vật lí -> C7 (Biết), 1a (Biết), TLN C3 (VD: bài toán thực tiễn/hình học), TL C2 (VD – 1,0đ); Tọa độ vectơ, biểu thức tọa độ & giải tam giác -> C8, C9 (Biết), 1b & 1c (Hiểu), 1d (VD), TL C3 (Hiểu – 1,0đ). Chương 4 (32,5% – 3,25đ): Số gần đúng & sai số -> C10 (Biết), 2d (VD); Các số đặc trưng đo xu thế trung tâm MSL không ghép nhóm -> C11 (Biết), 2a (Biết), 2b (Hiểu), TL C1 (Hiểu – 1,0đ); Các số đặc trưng đo mức độ phân tán MSL không ghép nhóm -> C12 (Biết), 2c (Hiểu), TLN C4 (VD – 0,5đ).",
    ],
    scoringSummaryNote:
      "Thang 10,0đ (27 lệnh hỏi • 14 Biết – 7 Hiểu – 6 VD): Phần I (12 câu C1–C12 × 0,25đ = 3,0đ) | Phần II (02 câu / 8 ý 1a–1d, 2a–2d × 1,0đ = 2,0đ; lũy tiến 0,1–0,25–0,5–1,0đ) | Phần III (04 câu TLN C1–C4 × 0,5đ = 2,0đ) | Phần IV Tự luận (03 câu TL C1–C3 × 1,0đ = 3,0đ).",
  },
];

