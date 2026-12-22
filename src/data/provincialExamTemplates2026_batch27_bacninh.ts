// ============================================================================
// ĐỢT 27: BỘ 02 MẪU MA TRẬN KIỂM TRA CUỐI HK1 NĂM HỌC 2026–2027 — SỞ GD&ĐT TỈNH BẮC NINH
// - Toán lớp 11 (Cuối HK1): 90p | 10,0đ | 70% TNKQ + 30% TL | 30 lệnh hỏi | 50% Biết – 30% Hiểu – 20% VD
// - Toán lớp 12 (Cuối HK1): 90p | 10,0đ | 100% TNKQ (3 dạng thức) | 34 lệnh hỏi | 50% Biết – 30% Hiểu – 20% VD
//   (ĐẶC THÙ: Có Chương Nguyên hàm 25% ngay trong HK1)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH27_BACNINH: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT TỈNH BẮC NINH — TOÁN LỚP 11 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_bn_2026_toan11_ck1",
    optionLabel:
      "[THPT • Sở GD Bắc Ninh 2026-2027] Cuối HK1 - Toán 11 (70% TNKQ + 30% TL • 30 lệnh • 50-30-20)",
    provinceShort: "Tỉnh Bắc Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH BẮC NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 11",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 11,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận Kiểm tra Cuối HK1 năm học 2026–2027 của Sở GD&ĐT tỉnh Bắc Ninh (70% TNKQ + 30% Tự luận • 30 lệnh hỏi • Tỉ lệ 50% Biết – 30% Hiểu – 20% Vận dụng)",
    totalQuestionsText:
      "30 lệnh hỏi / 10,0 điểm (12 câu TN NLC + 02 câu/8 ý Đ/S + 04 câu TLN + 06 câu/ý Tự luận)",
    levelRatioText:
      "50% Biết (18 lệnh = 5,0đ) – 30% Hiểu (8 lệnh = 3,0đ) – 20% Vận dụng (4 lệnh = 2,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    tfScoringRule:
      "Phần II (Đúng – Sai) gồm 02 câu / 8 ý (4 Biết, 4 Hiểu = 2,0 điểm; mỗi câu tối đa 1,0đ theo thang điểm lũy tiến: đúng 1 ý = 0,1đ; 2 ý = 0,25đ; 3 ý = 0,5đ; 4 ý = 1,0đ).",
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
        breakdownText: "12 Biết, 0 Hiểu, 0 VD",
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
        breakdownText: "4 Biết (1,0đ), 4 Hiểu (1,0đ), 0 VD",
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
        breakdownText: "1 Biết (0,5đ), 2 Hiểu (1,0đ), 1 VD (0,5đ)",
      },
      {
        key: "essay",
        shortLabel: "Phần IV – Tự luận",
        fullLabel:
          "PHẦN IV. TỰ LUẬN (06 câu/ý × 0,5đ = 3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5 điểm / câu (ý)",
        breakdownText: "1 Biết (0,5đ), 2 Hiểu (1,0đ), 3 VD (1,5đ)",
      },
    ],
    units: [
      // Chương 1: 17,5% (1,75đ) | 3 Biết, 1 Hiểu, 1 VD
      {
        id: "bn11_c1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (17,5% – 1,75đ)",
        unitTitle: "1.1. Công thức lượng giác",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C1)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết công thức cộng, công thức nhân đôi, công thức biến đổi tích thành tổng và tổng thành tích.",
      },
      {
        id: "bn11_c1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (17,5% – 1,75đ)",
        unitTitle: "1.2. Hàm số lượng giác",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C2)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tập xác định, tập giá trị, tính chẵn lẻ, tính tuần hoàn và đồ thị các hàm số $\\sin x, \\cos x, \\tan x, \\cot x$.",
      },
      {
        id: "bn11_c1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Hàm số lượng giác và phương trình lượng giác (17,5% – 1,75đ)",
        unitTitle: "1.3. Phương trình lượng giác cơ bản & ứng dụng",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "1 (C3)" },
        tf: {},
        sa: { th: "1 (TLN1)" },
        essay: { vd: "1 (TL1)" },
        boldEssay: true,
        competencyNote: "Cả Chương 1: 3 Biết (3 TN), 1 Hiểu (1 TLN), 1 VD (1 TL) = 1,75đ (17,5%).",
        specNB:
          "Nhận biết công thức nghiệm của phương trình lượng giác cơ bản $\\sin x = m, \\cos x = m, \\tan x = m, \\cot x = m$ (C3).",
        specTH:
          "Giải phương trình lượng giác đưa về dạng cơ bản và tìm nghiệm thỏa mãn điều kiện thuộc khoảng/đoạn cho trước (TLN1 – 0,5đ).",
        specVD:
          "Vận dụng hàm số và phương trình lượng giác giải quyết bài toán thực tiễn về dao động điều hòa, thủy triều, vòng quay đu quay hoặc bài toán tham số (TL1 – 0,5đ).",
      },

      // Chương 2: 17,5% (1,75đ) | 3 Biết, 1 Hiểu, 1 VD
      {
        id: "bn11_c2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số. Cấp số cộng. Cấp số nhân (17,5% – 1,75đ)",
        unitTitle: "2.1. Dãy số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C4)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết cách cho dãy số, tính số hạng cụ thể và nhận biết dãy số tăng, giảm, bị chặn.",
      },
      {
        id: "bn11_c2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số. Cấp số cộng. Cấp số nhân (17,5% – 1,75đ)",
        unitTitle: "2.2. Cấp số cộng",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C5)" },
        tf: {},
        sa: {},
        essay: { th: "1 (TL2)" },
        boldEssay: true,
        specNB:
          "Nhận biết định nghĩa, công sai $d$, số hạng tổng quát $u_n = u_1 + (n-1)d$ của cấp số cộng (C5).",
        specTH:
          "Xác định các yếu tố $u_1, d, u_n$ và tính tổng $n$ số hạng đầu $S_n$ của cấp số cộng (hoặc cấp số nhân) (TL2 – 0,5đ).",
      },
      {
        id: "bn11_c2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Dãy số. Cấp số cộng. Cấp số nhân (17,5% – 1,75đ)",
        unitTitle: "2.3. Cấp số nhân",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C6)" },
        tf: {},
        sa: { vd: "1 (TLN2)" },
        essay: {},
        competencyNote: "Cả Chương 2: 3 Biết (3 TN), 1 Hiểu (1 TL), 1 VD (1 TLN) = 1,75đ (17,5%).",
        specNB:
          "Nhận biết định nghĩa, công bội $q$, số hạng tổng quát $u_n = u_1 q^{n-1}$ của cấp số nhân (C6).",
        specVD:
          "Vận dụng kiến thức cấp số cộng / cấp số nhân giải bài toán thực tiễn về lãi kép, tăng trưởng, tiết kiệm hoặc xếp tầng (TLN2 – 0,5đ).",
      },

      // Chương 3: 10,0% (1,0đ) | 2 Biết, 2 Hiểu
      {
        id: "bn11_c3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo xu thế trung tâm của MSL ghép nhóm (10,0% – 1,0đ)",
        unitTitle:
          "3.1. Số trung bình, mốt, trung vị và tứ phân vị của mẫu số liệu ghép nhóm",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: {},
        tf: { nb: "2 ý (1a, 1b)", th: "2 ý (1c, 1d)" },
        sa: {},
        essay: {},
        competencyNote: "Trọn 01 câu Đúng – Sai (4 ý: 1a, 1b Biết; 1c, 1d Hiểu) = 1,0đ (10,0%).",
        specNB:
          "Nhận biết cỡ mẫu $n$, độ dài nhóm, giá trị đại diện $c_i$, nhóm chứa mốt và nhóm chứa trung vị từ bảng MSL ghép nhóm (1a, 1b).",
        specTH:
          "Tính chính xác số trung bình $\\overline{x}$, mốt $M_o$, trung vị $M_e$ và các tứ phân vị $Q_1, Q_2, Q_3$ của mẫu số liệu ghép nhóm (1c, 1d).",
      },

      // Chương 4: 37,5% (3,75đ) | 6 Biết, 4 Hiểu, 1 VD
      {
        id: "bn11_c4_1",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (37,5% – 3,75đ)",
        unitTitle: "4.1. Hai đường thẳng song song trong không gian",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C7)" },
        tf: {},
        sa: {},
        essay: { nb: "1 (TL3)" },
        boldEssay: true,
        specNB:
          "Nhận biết vị trí tương đối của hai đường thẳng trong không gian, tính chất song song và tìm giao tuyến của hai mặt phẳng chứa hai đường thẳng song song (C7, TL3 – 0,5đ).",
      },
      {
        id: "bn11_c4_2",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (37,5% – 3,75đ)",
        unitTitle: "4.2. Đường thẳng và mặt phẳng song song",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "1 (C8)" },
        tf: { nb: "2 ý (2a, 2b)", th: "2 ý (2c, 2d)" },
        sa: {},
        essay: { th: "1 (TL4)" },
        boldEssay: true,
        specNB:
          "Nhận biết điều kiện và tính chất đường thẳng song song với mặt phẳng trên mô hình hình chóp, hình lăng trụ (C8; Đ/S 2a, 2b).",
        specTH:
          "Chứng minh đường thẳng song song với mặt phẳng, xác định giao tuyến song song và thiết diện cơ bản (Đ/S 2c, 2d; TL4 – 0,5đ).",
      },
      {
        id: "bn11_c4_3",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Quan hệ song song trong không gian (37,5% – 3,75đ)",
        unitTitle: "4.3. Hai mặt phẳng song song & phép chiếu song song",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "1 (C9)" },
        tf: {},
        sa: { th: "1 (TLN3)" },
        essay: { vd: "1 (TL5)" },
        boldEssay: true,
        competencyNote:
          "Cả Chương 4: 6 Biết (3 TN, 2 Đ/S, 1 TL), 4 Hiểu (2 Đ/S, 1 TLN, 1 TL), 1 VD (1 TL) = 3,75đ (37,5%).",
        specNB:
          "Nhận biết điều kiện hai mặt phẳng song song, định lí Thalès trong không gian và tính chất hình lăng trụ, hình hộp (C9).",
        specTH:
          "Vận dụng định lí Thalès hoặc tính chất song song tính tỉ số đoạn thẳng, chu vi/diện tích thiết diện (TLN3 – 0,5đ).",
        specVD:
          "Chứng minh hai mặt phẳng song song kết hợp tính tỉ số đoạn thẳng / bài toán hình học không gian tổng hợp hoặc thực tiễn (TL5 – 0,5đ).",
      },

      // Chương 5: 17,5% (1,75đ) | 4 Biết, 0 Hiểu, 1 VD
      {
        id: "bn11_c5_1",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Giới hạn. Hàm số liên tục (17,5% – 1,75đ)",
        unitTitle: "5.1. Giới hạn của dãy số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C10)" },
        tf: {},
        sa: { nb: "1 (TLN4)" },
        essay: {},
        specNB:
          "Nhận biết và tính được các giới hạn hữu hạn cơ bản của dãy số ($\\lim \\frac{a n + b}{c n + d}$, $\\lim q^n$ với $|q|<1$, tổng cấp số nhân lùi vô hạn) (C10, TLN4 – 0,5đ).",
      },
      {
        id: "bn11_c5_2",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Giới hạn. Hàm số liên tục (17,5% – 1,75đ)",
        unitTitle: "5.2. Giới hạn của hàm số và hàm số liên tục",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: { nb: "2 (C11, C12)" },
        tf: {},
        sa: {},
        essay: { vd: "1 (TL6)" },
        boldEssay: true,
        competencyNote: "Cả Chương 5: 4 Biết (3 TN, 1 TLN), 0 Hiểu, 1 VD (1 TL) = 1,75đ (17,5%).",
        specNB:
          "Nhận biết giới hạn hữu hạn/vô cực của hàm số tại một điểm, tại vô cực và điều kiện hàm số liên tục tại một điểm (C11, C12).",
        specVD:
          "Tìm tham số $m$ để hàm số cho bởi nhiều công thức liên tục trên $\\mathbb{R}$ hoặc vận dụng giới hạn giải bài toán khử dạng vô định $\\frac{0}{0}$ chứa căn thức / bài toán thực tiễn (TL6 – 0,5đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "18 lệnh (12 TN NLC + 4 ý Đ/S + 1 TLN + 1 ý TL)",
        pointsText: "5,0đ",
        percentText: "50%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "8 lệnh (4 ý Đ/S + 2 TLN + 2 ý TL)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "4 lệnh (1 TLN + 3 ý TL)",
        pointsText: "2,0đ",
        percentText: "20%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "30 lệnh hỏi (70% TNKQ + 30% Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Khung Ma trận Cuối HK1 Toán 11 (2026–2027) của Sở GD&ĐT Bắc Ninh: 30 lệnh hỏi, tỉ lệ ĐÚNG 50% Biết (18 lệnh = 5,0đ) – 30% Hiểu (8 lệnh = 3,0đ) – 20% Vận dụng (4 lệnh = 2,0đ).",
      "Cơ cấu ĐÚNG 4 phần (70% TNKQ + 30% Tự luận): Phần I gồm 12 câu TN NLC (12 Biết, 0,25đ/câu = 3,0đ); Phần II gồm 02 câu Đúng – Sai / 8 ý (mỗi câu 2 Biết + 2 Hiểu, 0 VD = 2,0đ); Phần III gồm 04 câu Trả lời ngắn (1 Biết, 2 Hiểu, 1 VD × 0,5đ = 2,0đ); Phần IV gồm 06 câu/ý Tự luận (1 Biết, 2 Hiểu, 3 VD × 0,5đ = 3,0đ).",
      "Phân bổ ĐÚNG 5 Chương: Chương 1 Hàm số & PT lượng giác (17,5%: 3 TN Biết [CTLG, HSLG, PTLG cơ bản] + 1 TLN Hiểu + 1 TL VD); Chương 2 Dãy số – CSC – CSN (17,5%: 3 TN Biết [Dãy số, CSC, CSN] + 1 TLN VD + 1 TL Hiểu); Chương 3 MSL ghép nhóm (10%: trọn Câu 1 Đ/S gồm 2 Biết, 2 Hiểu); Chương 4 Quan hệ song song trong không gian (37,5%: 3 TN Biết [2 đt //, đt & mp //, 2 mp //] + trọn Câu 2 Đ/S [2 Biết, 2 Hiểu] + 1 TLN Hiểu + 3 ý TL [1 Biết, 1 Hiểu, 1 VD]); Chương 5 Giới hạn & Liên tục (17,5%: 3 TN Biết [1 GH dãy, 2 GH hàm] + 1 TLN Biết + 1 TL VD).",
    ],
    scoringSummaryNote:
      "Thang 10,0đ (30 lệnh hỏi • 50% Biết – 30% Hiểu – 20% VD): Phần I (12 câu × 0,25đ = 3,0đ) | Phần II (02 câu / 8 ý × 1,0đ = 2,0đ; lũy tiến 0,1–0,25–0,5–1,0đ) | Phần III (04 câu × 0,5đ = 2,0đ) | Phần IV Tự luận (06 câu/ý × 0,5đ = 3,0đ).",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT TỈNH BẮC NINH — TOÁN LỚP 12 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_bn_2026_toan12_ck1",
    optionLabel:
      "[THPT • Sở GD Bắc Ninh 2026-2027] Cuối HK1 - Toán 12 (100% TNKQ 3 dạng thức • Có Nguyên hàm 25% • 50-30-20)",
    provinceShort: "Tỉnh Bắc Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH BẮC NINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN LỚP 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    legalBasis:
      "Khung Ma trận Kiểm tra Cuối HK1 năm học 2026–2027 của Sở GD&ĐT tỉnh Bắc Ninh — 100% Trắc nghiệm khách quan (3 dạng thức TN THPT • 34 lệnh hỏi • 50% Biết – 30% Hiểu – 20% VD • Có Chương Nguyên hàm 25%)",
    totalQuestionsText:
      "34 lệnh hỏi (22 câu) / 10,0 điểm — Trắc nghiệm khách quan 100% (12 TN NLC + 04 câu/16 ý Đ/S + 06 TLN)",
    levelRatioText:
      "50% Biết (20 lệnh = 5,0đ) – 30% Hiểu (9 lệnh = 3,0đ) – 20% Vận dụng (5 lệnh = 2,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "Dạng thức 2 (Đúng – Sai) gồm 04 câu / 16 ý (9 Biết, 5 Hiểu, 2 VD = 4,0 điểm; mỗi câu tối đa 1,0đ theo chuẩn TN THPT: đúng 1 ý = 0,1đ; 2 ý = 0,25đ; 3 ý = 0,5đ; 4 ý = 1,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Dạng thức 1 – TN Nhiều lựa chọn",
        fullLabel:
          "PHẦN I (DẠNG THỨC 1). TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (12 câu × 0,25đ = 3,0 điểm – 30%)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "11 Biết (2,75đ), 1 Hiểu (0,25đ), 0 VD",
      },
      {
        key: "tf",
        shortLabel: "Dạng thức 2 – TN Đúng – Sai",
        fullLabel:
          "PHẦN II (DẠNG THỨC 2). TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý = 4,0 điểm – 40%)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (4 ý a, b, c, d)",
        breakdownText: "9 Biết (2,25đ), 5 Hiểu (1,25đ), 2 VD (0,5đ)",
        scoringRule:
          "Đúng 1 ý: 0,1đ | Đúng 2 ý: 0,25đ | Đúng 3 ý: 0,5đ | Đúng 4 ý: 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Dạng thức 3 – TN Trả lời ngắn",
        fullLabel:
          "PHẦN III (DẠNG THỨC 3). TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 0,5đ = 3,0 điểm – 30%)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5 điểm / câu (tối đa 4 kí tự)",
        breakdownText: "0 Biết, 3 Hiểu (1,5đ), 3 VD (1,5đ)",
      },
    ],
    units: [
      // Chương 1: Ứng dụng đạo hàm (35% – 3,5đ)
      {
        id: "bn12_c1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35% – 3,5đ)",
        unitTitle: "1.1. Tính đơn điệu và cực trị của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C1)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khoảng đồng biến, nghịch biến và điểm cực đại, cực tiểu của hàm số qua bảng biến thiên hoặc đồ thị.",
      },
      {
        id: "bn12_c1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35% – 3,5đ)",
        unitTitle: "1.2. Giá trị lớn nhất, giá trị nhỏ nhất của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C2)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết GTLN, GTNN của hàm số liên tục trên đoạn $[a; b]$ từ đồ thị, bảng biến thiên hoặc công thức đơn giản.",
      },
      {
        id: "bn12_c1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35% – 3,5đ)",
        unitTitle: "1.3. Đường tiệm cận của đồ thị hàm số",
        percentText: "10,0%",
        pointsText: "1,0đ",
        mc: { nb: "1 (C3)" },
        tf: { nb: "3 ý (1a, 1b, 1c)" },
        sa: {},
        essay: {},
        competencyNote:
          "Câu 1 Đ/S liên bài mục 1.3 & 1.4: 3 ý Biết (1a, 1b, 1c) thuộc Đường tiệm cận; 1 ý Hiểu (1d) thuộc Khảo sát & vẽ đồ thị.",
        specNB:
          "Nhận biết đường tiệm cận đứng, tiệm cận ngang và tiệm cận xiên của đồ thị hàm phân thức (C3; Đ/S 1a, 1b, 1c).",
      },
      {
        id: "bn12_c1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35% – 3,5đ)",
        unitTitle: "1.4. Khảo sát sự biến thiên và vẽ đồ thị hàm số",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "1 (C4)" },
        tf: { th: "1 ý (1d)" },
        sa: {},
        essay: {},
        specNB:
          "Nhận diện đồ thị hàm số bậc ba, hàm phân thức $y = \\frac{ax+b}{cx+d}$, $y = \\frac{ax^2+bx+c}{mx+n}$ và tâm đối xứng (C4).",
        specTH:
          "Phân tích đặc điểm hình học, tính chất biến thiên, tương giao hoặc dấu hệ số từ đồ thị / công thức hàm số (Đ/S 1d).",
      },
      {
        id: "bn12_c1_5",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35% – 3,5đ)",
        unitTitle: "1.5. Ứng dụng đạo hàm giải quyết bài toán thực tiễn",
        percentText: "15,0%",
        pointsText: "1,5đ",
        mc: {},
        tf: { nb: "2 ý (2a, 2b)", th: "1 ý (2c)", vd: "1 ý (2d)" },
        sa: { vd: "1 (TLN1)" },
        essay: {},
        specNB:
          "Đọc mô hình hàm số thực tế (chi phí, doanh thu, vận tốc, nồng độ thuốc, thể tích...) và tính giá trị ban đầu / đạo hàm (Đ/S 2a, 2b).",
        specTH:
          "Tìm thời điểm đạt cực trị hoặc tốc độ biến thiên tức thời của đại lượng trong bài toán thực tiễn (Đ/S 2c).",
        specVD:
          "Giải quyết bài toán tối ưu hóa thực tế về lợi nhuận tối đa, chi phí tối thiểu, diện tích/thể tích tối ưu (Đ/S 2d; TLN1 – 0,5đ).",
      },

      // Chương 2: Nguyên hàm (25% – 2,5đ) — ĐẶC THÙ BẮC NINH HK1
      {
        id: "bn12_c2_1",
        chapterOrder: 2,
        chapterTitle: "Chương 2. Nguyên hàm (25% – 2,5đ • Đặc thù HK1 Bắc Ninh)",
        unitTitle: "2.1. Nguyên hàm và các tính chất cơ bản của nguyên hàm",
        percentText: "20,0%",
        pointsText: "2,0đ",
        mc: { nb: "1 (C5)", th: "1 (C6)" },
        tf: { nb: "2 ý (3a, 3b)", th: "2 ý (3c, 3d)" },
        sa: { th: "1 (TLN2)" },
        essay: {},
        competencyNote:
          "BẮT BUỘC có đủ Chương Nguyên hàm (25%) trong đề thi và đề cương ôn tập Cuối HK1 Toán 12 Bắc Ninh.",
        specNB:
          "Nhận biết khái niệm nguyên hàm $F'(x) = f(x)$, bảng nguyên hàm của các hàm số sơ cấp (đa thức, lũy thừa, mũ, lượng giác) và tính chất tuyến tính (C5; Đ/S 3a, 3b).",
        specTH:
          "Tìm họ nguyên hàm của hàm số bằng biến đổi đại số/lượng giác cơ bản và xác định nguyên hàm $F(x)$ thỏa mãn điều kiện ban đầu $F(x_0) = y_0$ để tính $F(x_1)$ (C6; Đ/S 3c, 3d; TLN2 – 0,5đ).",
      },
      {
        id: "bn12_c2_2",
        chapterOrder: 2,
        chapterTitle: "Chương 2. Nguyên hàm (25% – 2,5đ • Đặc thù HK1 Bắc Ninh)",
        unitTitle: "2.2. Ứng dụng nguyên hàm vào bài toán thực tế",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { vd: "1 (TLN3)" },
        essay: {},
        specVD:
          "Vận dụng nguyên hàm giải bài toán thực tiễn về chuyển động (tìm quãng đường $s(t)$ từ vận tốc $v(t)$ hoặc vận tốc từ gia tốc $a(t)$), tốc độ tăng trưởng, lưu lượng bơm nước hoặc doanh thu biên (TLN3 – 0,5đ).",
      },

      // Chương 3: Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (10% – 1,0đ)
      {
        id: "bn12_c3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (10% – 1,0đ)",
        unitTitle: "3.1. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "1 (C7)" },
        tf: {},
        sa: { th: "1 (TLN4)" },
        essay: {},
        specNB:
          "Nhận biết công thức và tính khoảng biến thiên $R$ từ bảng mẫu số liệu ghép nhóm (C7).",
        specTH:
          "Tính chính xác khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ của mẫu số liệu ghép nhóm (làm tròn theo yêu cầu) (TLN4 – 0,5đ).",
      },
      {
        id: "bn12_c3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của MSL ghép nhóm (10% – 1,0đ)",
        unitTitle: "3.2. Phương sai và độ lệch chuẩn",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C8)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết công thức, ý nghĩa và mối liên hệ giữa phương sai $s^2$ và độ lệch chuẩn $s = \\sqrt{s^2}$ của mẫu số liệu ghép nhóm (C8).",
      },

      // Chương 4: Vectơ và hệ trục tọa độ trong không gian (30% – 3,0đ)
      {
        id: "bn12_c4_1",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Vectơ và hệ trục tọa độ trong không gian (30% – 3,0đ)",
        unitTitle: "4.1. Vectơ và các phép toán vectơ trong không gian",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "1 (C9)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tổng, hiệu, tích vectơ với một số, quy tắc hình hộp và tích vô hướng của hai vectơ trong không gian (C9).",
      },
      {
        id: "bn12_c4_2",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Vectơ và hệ trục tọa độ trong không gian (30% – 3,0đ)",
        unitTitle: "4.2. Hệ trục tọa độ, tọa độ điểm và tọa độ vectơ",
        percentText: "5,0%",
        pointsText: "0,5đ",
        mc: { nb: "2 (C10, C11)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tọa độ điểm, hình chiếu vuông góc lên các trục/mặt phẳng tọa độ và tọa độ vectơ $\\overrightarrow{AB}$, $\\vec{u} = x\\vec{i} + y\\vec{j} + z\\vec{k}$ trong $Oxyz$ (C10, C11).",
      },
      {
        id: "bn12_c4_3",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Vectơ và hệ trục tọa độ trong không gian (30% – 3,0đ)",
        unitTitle: "4.3. Biểu thức tọa độ các phép toán vectơ & ứng dụng thực tiễn",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "1 (C12)" },
        tf: { nb: "2 ý (4a, 4b)", th: "1 ý (4c)", vd: "1 ý (4d)" },
        sa: { th: "1 (TLN5)", vd: "1 (TLN6)" },
        essay: {},
        specNB:
          "Nhận biết tọa độ tổng/hiệu vectơ, trung điểm, trọng tâm tam giác và công thức tích vô hướng trong $Oxyz$ (C12; Đ/S 4a, 4b).",
        specTH:
          "Tính độ dài đoạn thẳng, góc giữa hai vectơ, tìm tọa độ điểm thỏa mãn điều kiện hình học trong $Oxyz$ (Đ/S 4c; TLN5 – 0,5đ).",
        specVD:
          "Vận dụng hệ tọa độ $Oxyz$ và phép toán vectơ giải quyết bài toán thực tiễn về định vị radar, flycam, lực căng dây treo, thiết kế mái nhà/cầu cáp (Đ/S 4d; TLN6 – 0,5đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết (NB)",
        detailText: "20 lệnh (11 DT1 + 9 ý DT2)",
        pointsText: "5,0đ",
        percentText: "50%",
      },
      {
        levelLabel: "Hiểu (TH)",
        detailText: "9 lệnh (1 DT1 + 5 ý DT2 + 3 DT3)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "5 lệnh (2 ý DT2 + 3 DT3)",
        pointsText: "2,0đ",
        percentText: "20%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh hỏi (22 câu) — 100% Trắc nghiệm khách quan",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUÂN THỦ TUYỆT ĐỐI Khung Ma trận Cuối HK1 Toán 12 (2026–2027) của Sở GD&ĐT Bắc Ninh: 100% TRẮC NGHIỆM KHÁCH QUAN (3 dạng thức TN THPT, KHÔNG có Tự luận -> mảng essay = []), 34 lệnh hỏi (22 câu), tỉ lệ ĐÚNG 50% Biết (20 lệnh = 5,0đ) – 30% Hiểu (9 lệnh = 3,0đ) – 20% Vận dụng (5 lệnh = 2,0đ).",
      "Cơ cấu ĐÚNG 3 dạng thức: Dạng thức 1 gồm 12 câu TN NLC (11 Biết, 1 Hiểu, 0 VD × 0,25đ = 3,0đ); Dạng thức 2 gồm 04 câu Đúng – Sai / 16 ý (9 Biết, 5 Hiểu, 2 VD = 4,0đ); Dạng thức 3 gồm 06 câu Trả lời ngắn (0 Biết, 3 Hiểu, 3 VD × 0,5đ = 3,0đ; đáp án số tối đa 4 kí tự).",
      "BẮT BUỘC CÓ ĐẦY ĐỦ CHƯƠNG NGUYÊN HÀM (25% = 2,5 điểm) NGAY TRONG CUỐI HK1: gồm 2 câu TN NLC (1 Biết C5, 1 Hiểu C6 — câu Hiểu duy nhất của Phần I!), 1 câu Đ/S trọn 4 ý (2 Biết 3a, 3b + 2 Hiểu 3c, 3d), 1 câu TLN Hiểu (tính giá trị nguyên hàm F(x1) biết F(x0)), và 1 câu TLN VD (ứng dụng nguyên hàm vào bài toán thực tế chuyển động/kinh tế/lưu lượng).",
      "Phân bổ ĐÚNG 4 Chương: Chương 1 Ứng dụng đạo hàm (35%: 4 TN Biết [Đơn điệu & cực trị, GTLN/GTNN, Tiệm cận, Khảo sát] + Câu 1 Đ/S [3 ý Biết tiệm cận + 1 ý Hiểu khảo sát] + Câu 2 Đ/S [2 Biết, 1 Hiểu, 1 VD ứng dụng thực tế] + 1 TLN VD thực tế); Chương 2 Nguyên hàm (25%); Chương 3 MSL ghép nhóm (10%: 2 TN Biết + 1 TLN Hiểu khoảng tứ phân vị); Chương 4 Vectơ & Oxyz (30%: 4 TN Biết + Câu 4 Đ/S [2 Biết, 1 Hiểu, 1 VD] + 2 TLN [1 Hiểu, 1 VD]).",
    ],
    scoringSummaryNote:
      "Thang 10,0đ — 100% TNKQ (34 lệnh hỏi • 50% Biết – 30% Hiểu – 20% VD): Dạng thức 1 (12 câu × 0,25đ = 3,0đ) | Dạng thức 2 (04 câu / 16 ý × 1,0đ = 4,0đ; lũy tiến 0,1–0,25–0,5–1,0đ) | Dạng thức 3 (06 câu × 0,5đ = 3,0đ). Có đủ Chương Nguyên hàm (25%).",
  },
];
