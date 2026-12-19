// ============================================================================
// ĐỢT 20: MẪU 62
// - Sở GD&ĐT tỉnh An Giang (Cụm số 05) — Cuối Học kì I Toán 11 (Năm học 2026 – 2027)
//   4 phần • 30 câu/ý • 90 phút • 40% Biết – 30% Hiểu – 30% Vận dụng • Mã năng lực TD / GQ / MH
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH20: ProvincialExamTemplate[] = [
  // =========================================================================
  // 62. SỞ GD&ĐT TỈNH AN GIANG (CỤM SỐ 05) — TOÁN 11 — CUỐI HỌC KÌ I (2026–2027)
  // =========================================================================
  {
    id: "prov_ag_2026_toan11_ck1",
    optionLabel:
      "[THPT • Lớp 11-CỤM SỐ 05 • Sở GD An Giang 2026-2027] Cuối HK1 - Toán 11 (4 phần • 30 câu/ý • Mã TD/GQ/MH)",
    provinceShort: "Tỉnh An Giang",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH AN GIANG",
    schoolSubHeader: "CỤM SỐ 05 – TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 11 (CỤM SỐ 05)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 11,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận & Bảng đặc tả chuẩn Sở GD&ĐT tỉnh An Giang (Cụm số 05) năm học 2026–2027 — Cuối HK1 Toán 11 (70% TNKQ – 30% Tự luận • 30 câu/ý • Mã năng lực TD, GQ, MH)",
    totalQuestionsText:
      "30 câu/ý – 10,0 điểm: 12 NLC (3,0đ) + 3 Đ/S [12 ý] (3,0đ) + 2 TLN (1,0đ) + 3 Tự luận [4 ý × 0,75đ] (3,0đ)",
    levelRatioText:
      "40% Biết (14 lệnh – 4,0đ) – 30% Hiểu (8 lệnh – 3,0đ) – 30% Vận dụng (8 lệnh – 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    hasCompetencyCodes: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Trắc nghiệm Đúng – Sai) gồm 3 câu / 12 ý (3,0 điểm): mỗi ý đúng 0,25 điểm (1,0 điểm/câu); có thể chấm bậc thang theo hướng dẫn Bộ GD&ĐT (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ).",
    defaultExamCodes: ["1101", "1102", "1103", "1104"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu × 0,25đ = 3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "7 Biết (1,75đ) + 2 Hiểu (0,5đ) + 3 VD (0,75đ) — 30%",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 3 Đ/S (12 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (3 câu / 12 ý = 3,0 điểm)",
        questionCount: 3,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / ý (1,0đ / câu)",
        breakdownText: "6 ý Biết (1,5đ) + 4 ý Hiểu (1,0đ) + 2 ý VD (0,5đ) — 30%",
        scoringRule: "3 câu × 4 ý = 12 ý (3,0đ)",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 2 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (2 câu × 0,5đ = 1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "0 Biết + 0 Hiểu + 2 VD (1,0đ) — 10%",
      },
      {
        key: "essay",
        shortLabel: "Phần IV: 3 Tự luận (4 ý)",
        fullLabel: "PHẦN IV. TỰ LUẬN (3 câu / 4 ý × 0,75đ = 3,0 điểm)",
        questionCount: 3,
        itemCount: 4,
        points: 3.0,
        pointPerItemText: "0,75 điểm / ý (Câu 1; Câu 2; Câu 3a, 3b)",
        breakdownText: "1 ý Biết (0,75đ) + 2 ý Hiểu (1,5đ) + 1 ý VD (0,75đ) — 30%",
      },
    ],
    units: [
      // =====================================================================
      // CHƯƠNG 1. HÀM SỐ LƯỢNG GIÁC VÀ PHƯƠNG TRÌNH LƯỢNG GIÁC (27,5% - 2,75đ)
      // =====================================================================
      {
        id: "ag11_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (27,5% – 2,75đ | 4 Biết, 2 Hiểu, 2 VD)",
        unitTitle: "1.1. Giá trị lượng giác",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C6 (TD)" },
        tf: {},
        sa: {},
        essay: {},
        competencyCells: {
          td: { nb: "C6" },
          gq: {},
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "TN Câu 6 (Biết – TD).",
        specNB:
          "Nhận biết góc lượng giác, số đo rađian/độ, định nghĩa và dấu của các giá trị lượng giác $\\sin \\alpha, \\cos \\alpha, \\tan \\alpha, \\cot \\alpha$, các hệ thức lượng giác cơ bản và công thức lượng giác (TN Câu 6 [TD]).",
      },
      {
        id: "ag11_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (27,5% – 2,75đ | 4 Biết, 2 Hiểu, 2 VD)",
        unitTitle: "1.2. Hàm số lượng giác",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C10 (GQ)" },
        tf: {},
        sa: { vd: "TLN2 (MH)" },
        essay: {},
        competencyCells: {
          td: {},
          gq: { nb: "C10" },
          mh: { vd: "TLN2" },
          commandsText: "2 lệnh",
        },
        competencyNote: "TN Câu 10 (Biết – GQ); TLN Câu 2 (VD – MH, bài toán thực tiễn).",
        specNB:
          "Nhận biết tập xác định, tập giá trị, tính chẵn lẻ, tính tuần hoàn và đặc điểm đồ thị các hàm số $y = \\sin x$, $y = \\cos x$, $y = \\tan x$, $y = \\cot x$ (TN Câu 10 [GQ]).",
        specVD:
          "Mô hình hóa và vận dụng tính chất hàm số lượng giác để giải quyết bài toán thực tiễn có tính tuần hoàn như dao động điều hòa, thủy triều, vòng quay đu quay, nhiệt độ/giờ chiếu sáng (TLN Câu 2 [MH] – 0,5đ).",
      },
      {
        id: "ag11_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (27,5% – 2,75đ | 4 Biết, 2 Hiểu, 2 VD)",
        unitTitle: "1.3. Phương trình lượng giác",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: {},
        tf: { nb: "1a (TD), 1b (GQ)", th: "1c (GQ)", vd: "1d (GQ)" },
        sa: {},
        essay: { th: "Câu 1 (GQ – 0,75đ)" },
        boldEssay: true,
        competencyCells: {
          td: { nb: "1a" },
          gq: { nb: "1b", th: "1c, TL1", vd: "1d" },
          mh: {},
          commandsText: "5 lệnh",
        },
        competencyNote:
          "Đ/S Câu 1 [1a (Biết – TD), 1b (Biết – GQ), 1c (Hiểu – GQ), 1d (VD – GQ)] + Tự luận Câu 1 (Hiểu – GQ, 0,75đ).",
        specNB:
          "Nhận biết điều kiện có nghiệm và công thức nghiệm của phương trình lượng giác cơ bản $\\sin x = m$, $\\cos x = m$, $\\tan x = m$, $\\cot x = m$ (Đ/S 1a [TD], 1b [GQ]).",
        specTH:
          "Giải phương trình lượng giác cơ bản và phương trình đưa về phương trình lượng giác cơ bản bằng phép biến đổi tương đương (Đ/S 1c [GQ]; Tự luận Câu 1 [GQ] – 0,75đ).",
        specVD:
          "Vận dụng công thức nghiệm phương trình lượng giác để tìm nghiệm thuộc đoạn/khoảng cho trước, đếm số nghiệm hoặc tính tổng các nghiệm thỏa điều kiện (Đ/S 1d [GQ]).",
      },

      // =====================================================================
      // CHƯƠNG 2. DÃY SỐ, CẤP SỐ CỘNG VÀ CẤP SỐ NHÂN (22,5% - 2,25đ)
      // =====================================================================
      {
        id: "ag11_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số, cấp số cộng và cấp số nhân (22,5% – 2,25đ | 3 Biết, 1 Hiểu, 4 VD)",
        unitTitle: "2.1. Cấp số cộng",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { vd: "C4 (MH), C5 (GQ)" },
        tf: { nb: "3a (TD), 3b (GQ)", th: "3c (TD)", vd: "3d (GQ)" },
        sa: {},
        essay: {},
        competencyCells: {
          td: { nb: "3a", th: "3c" },
          gq: { nb: "3b", vd: "C5, 3d" },
          mh: { vd: "C4" },
          commandsText: "6 lệnh",
        },
        competencyNote:
          "TN Câu 4 (VD – MH), Câu 5 (VD – GQ); Đ/S Câu 3 [3a (Biết – TD), 3b (Biết – GQ), 3c (Hiểu – TD), 3d (VD – GQ)].",
        specNB:
          "Nhận biết một dãy số là cấp số cộng, xác định số hạng đầu $u_1$, công sai $d$ và công thức số hạng tổng quát $u_n = u_1 + (n - 1)d$ (Đ/S 3a [TD], 3b [GQ]).",
        specTH:
          "Tính số hạng thứ $n$, xác định vị trí số hạng hoặc tính tổng $n$ số hạng đầu $S_n = \\frac{n(u_1 + u_n)}{2}$ của cấp số cộng (Đ/S 3c [TD]).",
        specVD:
          "Vận dụng công thức số hạng tổng quát và tổng $n$ số hạng đầu của cấp số cộng giải quyết bài toán thực tiễn (TN Câu 4 [MH]) và bài toán tìm điều kiện/hệ phương trình về cấp số cộng (TN Câu 5 [GQ], Đ/S 3d [GQ]).",
      },
      {
        id: "ag11_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số, cấp số cộng và cấp số nhân (22,5% – 2,25đ | 3 Biết, 1 Hiểu, 4 VD)",
        unitTitle: "2.2. Cấp số nhân",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C12 (GQ)" },
        tf: {},
        sa: { vd: "TLN1 (MH)" },
        essay: {},
        competencyCells: {
          td: {},
          gq: { nb: "C12" },
          mh: { vd: "TLN1" },
          commandsText: "2 lệnh",
        },
        competencyNote: "TN Câu 12 (Biết – GQ); TLN Câu 1 (VD – MH, bài toán thực tiễn).",
        specNB:
          "Nhận biết cấp số nhân, tìm công bội $q$, tính số hạng $u_n = u_1 q^{n-1}$ hoặc tổng $S_n = u_1 \\frac{1 - q^n}{1 - q}$ với $q \\neq 1$ (TN Câu 12 [GQ]).",
        specVD:
          "Mô hình hóa và giải quyết bài toán thực tiễn tăng trưởng/suy giảm theo cấp số nhân (lãi kép, dân số, khấu hao, diện tích phân chia hình học) (TLN Câu 1 [MH] – 0,5đ).",
      },

      // =====================================================================
      // CHƯƠNG 3. CÁC SỐ ĐẶC TRƯNG ĐO XU THẾ TRUNG TÂM (12,5% - 1,25đ)
      // =====================================================================
      {
        id: "ag11_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm (12,5% – 1,25đ | 3 Biết, 2 Hiểu, 0 VD)",
        unitTitle: "3.1. Mẫu số liệu ghép nhóm",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C11 (GQ)" },
        tf: {},
        sa: {},
        essay: {},
        competencyCells: {
          td: {},
          gq: { nb: "C11" },
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "TN Câu 11 (Biết – GQ: cỡ mẫu, giá trị đại diện).",
        specNB:
          "Xác định cỡ mẫu $n$, độ dài nhóm, tần số của từng nhóm và giá trị đại diện $c_i = \\frac{a_i + a_{i+1}}{2}$ từ bảng phân bố tần số ghép nhóm (TN Câu 11 [GQ]).",
      },
      {
        id: "ag11_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm (12,5% – 1,25đ | 3 Biết, 2 Hiểu, 0 VD)",
        unitTitle: "3.2. Các số đặc trưng đo xu thế trung tâm",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: {},
        tf: { nb: "2a (TD), 2b (TD)", th: "2c (GQ), 2d (GQ)" },
        sa: {},
        essay: {},
        competencyCells: {
          td: { nb: "2a, 2b" },
          gq: { th: "2c, 2d" },
          mh: {},
          commandsText: "4 lệnh",
        },
        competencyNote:
          "Đ/S Câu 2 [2a (Biết – TD), 2b (Biết – TD), 2c (Hiểu – GQ), 2d (Hiểu – GQ)]: số trung bình, trung vị, tứ phân vị, mốt.",
        specNB:
          "Nhận biết nhóm chứa mốt $M_o$, nhóm chứa trung vị $M_e$, nhóm chứa tứ phân vị $Q_1, Q_2, Q_3$ và công thức số trung bình $\\overline{x}$ của mẫu số liệu ghép nhóm (Đ/S 2a [TD], 2b [TD]).",
        specTH:
          "Tính chính xác số trung bình $\\overline{x}$, trung vị $M_e$, các tứ phân vị $Q_1, Q_3$ và mốt $M_o$ của mẫu số liệu ghép nhóm và giải thích ý nghĩa thống kê (Đ/S 2c [GQ], 2d [GQ]).",
      },

      // =====================================================================
      // CHƯƠNG 4. QUAN HỆ SONG SONG TRONG KHÔNG GIAN (22,5% - 2,25đ)
      // =====================================================================
      {
        id: "ag11_4_1",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (22,5% – 2,25đ | 3 Biết, 1 Hiểu, 1 VD)",
        unitTitle: "4.1. Đường thẳng và mặt phẳng trong không gian",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { th: "C8 (TD)" },
        tf: {},
        sa: {},
        essay: { vd: "Câu 3b (GQ – 0,75đ)" },
        boldEssay: true,
        competencyCells: {
          td: { th: "C8" },
          gq: { vd: "TL3b" },
          mh: {},
          commandsText: "2 lệnh",
        },
        competencyNote:
          "TN Câu 8 (Hiểu – TD: giao tuyến 2 mặt phẳng); Tự luận Câu 3b (VD – GQ, 0,75đ: tìm giao điểm đường thẳng và mặt phẳng — chung hình với Câu 3a).",
        specTH:
          "Xác định giao tuyến của hai mặt phẳng trong hình chóp hoặc hình lăng trụ (TN Câu 8 [TD]).",
        specVD:
          "Tìm giao điểm của đường thẳng và mặt phẳng trong không gian bằng cách chọn mặt phẳng phụ và tìm giao tuyến thích hợp (Tự luận Câu 3b [GQ] – 0,75đ).",
      },
      {
        id: "ag11_4_2",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (22,5% – 2,25đ | 3 Biết, 1 Hiểu, 1 VD)",
        unitTitle: "4.2. Hai đường thẳng song song",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C2 (TD)" },
        tf: {},
        sa: {},
        essay: {},
        competencyCells: {
          td: { nb: "C2" },
          gq: {},
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "TN Câu 2 (Biết – TD).",
        specNB:
          "Nhận biết vị trí tương đối của hai đường thẳng trong không gian (song song, cắt nhau, chéo nhau) và định lí về giao tuyến của ba mặt phẳng (TN Câu 2 [TD]).",
      },
      {
        id: "ag11_4_3",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (22,5% – 2,25đ | 3 Biết, 1 Hiểu, 1 VD)",
        unitTitle: "4.3. Đường thẳng song song mặt phẳng",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "Câu 3a (TD – 0,75đ)" },
        boldEssay: true,
        competencyCells: {
          td: { nb: "TL3a" },
          gq: {},
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "Tự luận Câu 3a (Biết – TD, 0,75đ — chung hình không gian với Câu 3b).",
        specNB:
          "Nhận biết và chứng minh đường thẳng song song với mặt phẳng dựa vào định lí điều kiện đường thẳng song song mặt phẳng (dùng đường trung bình, hình bình hành trong hình chóp) (Tự luận Câu 3a [TD] – 0,75đ).",
      },
      {
        id: "ag11_4_4",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (22,5% – 2,25đ | 3 Biết, 1 Hiểu, 1 VD)",
        unitTitle: "4.4. Hai mặt phẳng song song",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C1 (TD)" },
        tf: {},
        sa: {},
        essay: {},
        competencyCells: {
          td: { nb: "C1" },
          gq: {},
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "TN Câu 1 (Biết – TD).",
        specNB:
          "Nhận biết điều kiện và tính chất của hai mặt phẳng song song, hình lăng trụ, hình hộp và định lí Thalès trong không gian (TN Câu 1 [TD]).",
      },

      // =====================================================================
      // CHƯƠNG 5. GIỚI HẠN. HÀM SỐ LIÊN TỤC (15,0% - 1,50đ)
      // =====================================================================
      {
        id: "ag11_5_1",
        chapterOrder: 5,
        chapterTitle:
          "Chương 5. Giới hạn. Hàm số liên tục (15,0% – 1,50đ | 1 Biết, 2 Hiểu, 1 VD)",
        unitTitle: "5.1. Giới hạn của dãy số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C9 (GQ)" },
        tf: {},
        sa: {},
        essay: {},
        competencyCells: {
          td: {},
          gq: { nb: "C9" },
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "TN Câu 9 (Biết – GQ).",
        specNB:
          "Nhận biết và tính giới hạn hữu hạn cơ bản của dãy số dạng phân thức hữu tỉ hoặc cấp số nhân lùi vô hạn (TN Câu 9 [GQ]).",
      },
      {
        id: "ag11_5_2",
        chapterOrder: 5,
        chapterTitle:
          "Chương 5. Giới hạn. Hàm số liên tục (15,0% – 1,50đ | 1 Biết, 2 Hiểu, 1 VD)",
        unitTitle: "5.2. Giới hạn của hàm số",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { vd: "C3 (GQ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 2 (GQ – 0,75đ)" },
        boldEssay: true,
        competencyCells: {
          td: {},
          gq: { th: "TL2", vd: "C3" },
          mh: {},
          commandsText: "2 lệnh",
        },
        competencyNote:
          "TN Câu 3 (VD – GQ); Tự luận Câu 2 (Hiểu – GQ, 0,75đ: giới hạn dạng vô định hoặc chứa tham số).",
        specTH:
          "Tính giới hạn của hàm số dạng vô định $\\frac{0}{0}$ (phân tích nhân tử hoặc nhân lượng liên hợp) hoặc giới hạn tại vô cực / chứa tham số đơn giản (Tự luận Câu 2 [GQ] – 0,75đ).",
        specVD:
          "Vận dụng kĩ năng khử dạng vô định và quy tắc giới hạn hàm số để giải bài toán giới hạn chứa tham số $a, b$ hoặc tính giá trị biểu thức liên quan đến giới hạn (TN Câu 3 [GQ]).",
      },
      {
        id: "ag11_5_3",
        chapterOrder: 5,
        chapterTitle:
          "Chương 5. Giới hạn. Hàm số liên tục (15,0% – 1,50đ | 1 Biết, 2 Hiểu, 1 VD)",
        unitTitle: "5.3. Hàm số liên tục",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { th: "C7 (GQ)" },
        tf: {},
        sa: {},
        essay: {},
        competencyCells: {
          td: {},
          gq: { th: "C7" },
          mh: {},
          commandsText: "1 lệnh",
        },
        competencyNote: "TN Câu 7 (Hiểu – GQ: nhận dạng hàm số liên tục tại một điểm).",
        specTH:
          "Nhận dạng và xét tính liên tục của hàm số tại một điểm $x_0$ (bao gồm hàm số cho bởi hai công thức hoặc kiểm tra điều kiện $\\lim_{x \\to x_0} f(x) = f(x_0)$) (TN Câu 7 [GQ]).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (40%)",
        detailText:
          "14 lệnh: 7 NLC (1,75đ: C1, C2, C6, C9, C10, C11, C12) + 6 ý Đ/S (1,5đ: 1a, 1b, 2a, 2b, 3a, 3b) + 0 TLN + 1 ý TL (0,75đ: Câu 3a)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu (30%)",
        detailText:
          "8 lệnh: 2 NLC (0,5đ: C7, C8) + 4 ý Đ/S (1,0đ: 1c, 2c, 2d, 3c) + 0 TLN + 2 ý TL (1,5đ: Câu 1, Câu 2)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (30%)",
        detailText:
          "8 lệnh: 3 NLC (0,75đ: C3, C4, C5) + 2 ý Đ/S (0,5đ: 1d, 3d) + 2 TLN (1,0đ: TLN1, TLN2) + 1 ý TL (0,75đ: Câu 3b)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Theo 3 Năng lực (TD / GQ / MH)",
        detailText:
          "TD: 10 lệnh (2,75đ – 27,5%: C1, C2, C6, C8, 1a, 2a, 2b, 3a, 3c, TL3a) | GQ: 17 lệnh (6,00đ – 60,0%: C3, C5, C7, C9, C10, C11, C12, 1b, 1c, 1d, 2c, 2d, 3b, 3d, TL1, TL2, TL3b) | MH: 3 lệnh (1,25đ – 12,5%: C4, TLN1, TLN2)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
      {
        levelLabel: "Tổng cộng (4 phần)",
        detailText:
          "30 câu/ý: 12 NLC (3,0đ) + 3 Đ/S [12 ý] (3,0đ) + 2 TLN (1,0đ) + 3 Tự luận [4 ý × 0,75đ] (3,0đ)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Khung Ma trận & Bảng đặc tả Sở GD&ĐT tỉnh An Giang (Cụm số 05) — Cuối HK1 Toán 11 năm học 2026–2027 (90 phút, 30 câu/ý, 10,0 điểm): Phần I gồm ĐÚNG 12 câu NLC (3,0đ: 7 Biết, 2 Hiểu, 3 VD); Phần II gồm ĐÚNG 3 câu Đúng – Sai / 12 ý (3,0đ: 6 ý Biết, 4 ý Hiểu, 2 ý VD); Phần III gồm ĐÚNG 2 câu Trả lời ngắn (1,0đ: 2 VD thực tiễn); Phần IV gồm ĐÚNG 3 câu Tự luận / 4 ý (3,0đ, mỗi ý 0,75đ: 1 ý Biết, 2 ý Hiểu, 1 ý VD).",
      "Gắn CHÍNH XÁC mã câu hỏi và mã năng lực (TD / GQ / MH) vào trường codeLabel và competencyCode cho từng câu Phần I (mc — ĐÚNG 12 câu theo đúng thứ tự C1→C12): C1 (NB-TD, Hai mặt phẳng song song), C2 (NB-TD, Hai đường thẳng song song), C3 (VD-GQ, Giới hạn của hàm số), C4 (VD-MH, Cấp số cộng thực tiễn), C5 (VD-GQ, Cấp số cộng), C6 (NB-TD, Giá trị lượng giác), C7 (TH-GQ, Hàm số liên tục tại một điểm), C8 (TH-TD, Giao tuyến 2 mặt phẳng), C9 (NB-GQ, Giới hạn dãy số), C10 (NB-GQ, Hàm số lượng giác), C11 (NB-GQ, Mẫu số liệu ghép nhóm: cỡ mẫu/giá trị đại diện), C12 (NB-GQ, Cấp số nhân).",
      "Phần II (tf — ĐÚNG 3 câu = 12 ý, tổng 3,0đ): Câu 1 thuộc Chương 1 Phương trình lượng giác [1a: NB-TD, 1b: NB-GQ, 1c: TH-GQ, 1d: VD-GQ]; Câu 2 thuộc Chương 3 Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm (số trung bình, trung vị, tứ phân vị, mốt — trình bày bảng số liệu ghép nhóm rõ ràng) [2a: NB-TD, 2b: NB-TD, 2c: TH-GQ, 2d: TH-GQ]; Câu 3 thuộc Chương 2 Cấp số cộng [3a: NB-TD, 3b: NB-GQ, 3c: TH-TD, 3d: VD-GQ].",
      "Phần III (sa — ĐÚNG 2 câu × 0,5đ = 1,0đ, đáp số tối đa 4 kí tự): Câu 1 (codeLabel: 'TLN1', level: 'VD', competencyCode: 'MH', Chương 2 Cấp số nhân — bài toán thực tiễn); Câu 2 (codeLabel: 'TLN2', level: 'VD', competencyCode: 'MH', Chương 1 Hàm số lượng giác — bài toán thực tiễn).",
      "Phần IV (essay — ĐÚNG 4 phần tử tương ứng 3 câu / 4 ý, MỖI Ý points = 0.75, tổng Tự luận = ĐÚNG 3.0 điểm):\n  (1) codeLabel: 'Câu 1', level: 'TH', competencyCode: 'GQ', points: 0.75 (Chương 1: Giải phương trình lượng giác cơ bản).\n  (2) codeLabel: 'Câu 2', level: 'TH', competencyCode: 'GQ', points: 0.75 (Chương 5: Tính giới hạn hàm số dạng vô định hoặc chứa tham số).\n  (3) codeLabel: 'Câu 3a', level: 'NB', competencyCode: 'TD', points: 0.75 (Chương 4: Cho hình chóp cụ thể, chứng minh đường thẳng song song mặt phẳng).\n  (4) codeLabel: 'Câu 3b', level: 'VD', competencyCode: 'GQ', points: 0.75 (Chương 4: Sử dụng chung hình chóp ở Câu 3a, tìm giao điểm của đường thẳng và mặt phẳng).",
    ],
    scoringSummaryNote:
      "Phần I (12 NLC × 0,25đ = 3,0đ) + Phần II (3 Đ/S [12 ý] = 3,0đ) + Phần III (2 TLN × 0,5đ = 1,0đ) + Phần IV (3 Tự luận / 4 ý × 0,75đ = 3,0đ) = 10,0đ | 40% Biết (14 lệnh) – 30% Hiểu (8 lệnh) – 30% VD (8 lệnh) | TD (10) – GQ (17) – MH (3).",
  },
];
