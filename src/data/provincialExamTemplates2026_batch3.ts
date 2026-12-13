// ============================================================================
// ĐỢT 3: MẪU 17 — TOÁN 9 CUỐI HK1 SỞ GD&ĐT TỈNH CÀ MAU (CV 9921 - 2026–2027)
// Phụ lục II – Kèm theo Công văn số 9921/SGDĐT-GDTrH ngày 09/12/2026
// Isolated Additive-Only Data Module — appends cleanly after Batch 1 & Batch 2
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH3: ProvincialExamTemplate[] = [
  // =========================================================================
  // 17. SỞ GD&ĐT TỈNH CÀ MAU — TOÁN 9 — CUỐI HK1 (2026–2027, CV 9921)
  // =========================================================================
  {
    id: "prov_cm_2026_toan9_ck1",
    optionLabel:
      "[Sở GD Cà Mau 2026-2027] Cuối HK1 - Toán 9 (CV 9921 - TNKQ + Tự luận: 90 phút)",
    provinceShort: "Tỉnh Cà Mau",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH CÀ MAU",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục II – Kèm theo Công văn số 9921/SGDĐT-GDTrH ngày 09/12/2026 – Sở GD&ĐT tỉnh Cà Mau",
    totalQuestionsText:
      "24 câu/ý – 10,0 điểm (16 câu TNKQ + 5 câu Tự luận [8 ý: 17a,b; 18a,b; 19; 20; 21a,b,c])",
    levelRatioText:
      "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ) | Tỉ lệ chung: 70% NB+TH, 30% VD",
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Không có dạng thức Đúng – Sai và Trả lời ngắn; gồm 16 câu TNKQ Nhiều lựa chọn (4,0đ) và 5 câu Tự luận (6,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ (16 câu: C1–C16)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN NHIỀU LỰA CHỌN (4,0 điểm)",
        questionCount: 16,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "16 NB (Câu 1 – Câu 16: 100% Nhận biết)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (5 câu / 8 ý)",
        fullLabel: "PHẦN II. TỰ LUẬN (6,0 điểm)",
        questionCount: 5,
        itemCount: 5,
        points: 6.0,
        pointPerItemText: "Câu 17 (1,0đ); Câu 18 (1,5đ); Câu 19 (1,0đ); Câu 20 (0,5đ); Câu 21 (2,0đ)",
        breakdownText: "TH: 3,0đ (18a, 20, 21a,b,c) | VD: 3,0đ (17a, 17b, 18b, 19)",
      },
    ],
    units: [
      {
        id: "cm9_1_1",
        chapterOrder: 1,
        chapterTitle: "1. Phương trình và hệ phương trình (15% – 1,5đ)",
        unitTitle: "Phương trình quy về phương trình bậc nhất một ẩn",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu 17a (0,5đ)" },
        boldEssay: true,
        specVD:
          "Giải phương trình tích $(a_1x + b_1)(a_2x + b_2) = 0$ hoặc phương trình chứa ẩn ở mẫu quy về phương trình bậc nhất một ẩn (Câu 17a – 0,5đ).",
      },
      {
        id: "cm9_1_2",
        chapterOrder: 1,
        chapterTitle: "1. Phương trình và hệ phương trình (15% – 1,5đ)",
        unitTitle: "Hệ phương trình bậc nhất hai ẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu 19 (1,0đ)" },
        boldEssay: true,
        specVD:
          "Giải hệ hai phương trình bậc nhất hai ẩn và giải quyết bài toán thực tiễn đơn giản, quen thuộc bằng cách lập hệ phương trình (Câu 19 – 1,0đ).",
      },
      {
        id: "cm9_2_1",
        chapterOrder: 2,
        chapterTitle: "2. Bất phương trình bậc nhất một ẩn (15% – 1,5đ)",
        unitTitle: "Bất đẳng thức",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "Câu 1, 2 (0,5đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết thứ tự trên tập hợp các số thực, khái niệm bất đẳng thức và tính chất liên hệ giữa thứ tự với phép cộng/nhân (Câu 1, 2).",
      },
      {
        id: "cm9_2_2",
        chapterOrder: 2,
        chapterTitle: "2. Bất phương trình bậc nhất một ẩn (15% – 1,5đ)",
        unitTitle: "Bất phương trình bậc nhất một ẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "Câu 3, 4 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { vd: "Câu 17b (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm và nghiệm của bất phương trình bậc nhất một ẩn (Câu 3, 4).",
        specVD:
          "Giải thành thạo bất phương trình bậc nhất một ẩn và biểu diễn tập nghiệm (Câu 17b – 0,5đ).",
      },
      {
        id: "cm9_3_1",
        chapterOrder: 3,
        chapterTitle: "3. Căn thức (30% – 3,0đ)",
        unitTitle: "Căn bậc hai. Căn bậc ba của số thực",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "Câu 5, 6, 7, 8 (1,0đ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 18a (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm căn bậc hai của số thực không âm và căn bậc ba của một số thực (Câu 5, 6, 7, 8).",
        specTH:
          "Tính giá trị đúng hoặc gần đúng căn bậc hai, căn bậc ba của số hữu tỉ và thực hiện phép tính số học chứa căn (Câu 18a – 0,5đ).",
      },
      {
        id: "cm9_3_2",
        chapterOrder: 3,
        chapterTitle: "3. Căn thức (30% – 3,0đ)",
        unitTitle: "Căn thức bậc hai. Căn thức bậc ba của biểu thức đại số",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "Câu 9, 10 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { vd: "Câu 18b (1,0đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm căn thức bậc hai, điều kiện xác định của căn thức bậc hai và căn thức bậc ba của biểu thức đại số (Câu 9, 10).",
        specVD:
          "Thực hiện các phép biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai: hằng đẳng thức $\\sqrt{A^2} = |A|$, khai căn tích/thương, trục căn thức ở mẫu (Câu 18b – 1,0đ).",
      },
      {
        id: "cm9_4_1",
        chapterOrder: 4,
        chapterTitle: "4. Hệ thức lượng trong tam giác vuông (10% – 1,0đ)",
        unitTitle: "Tỉ số lượng giác của góc nhọn. Hệ thức giữa cạnh và góc trong tam giác vuông",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "Câu 11, 12 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 20 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết các tỉ số lượng giác $\\sin, \\cos, \\tan, \\cot$ của góc nhọn trong tam giác vuông (Câu 11, 12).",
        specTH:
          "Giải thích tỉ số lượng giác các góc đặc biệt $30^\\circ, 45^\\circ, 60^\\circ$, hai góc phụ nhau, vận dụng hệ thức cạnh–góc trong tam giác vuông và tính bằng máy tính cầm tay (Câu 20 – 0,5đ).",
      },
      {
        id: "cm9_5_1",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (30% – 3,0đ)",
        unitTitle: "Đường tròn. Vị trí tương đối của đường thẳng và đường tròn. Tiếp tuyến của đường tròn",
        percentText: "30%",
        pointsText: "3,0đ",
        mc: { nb: "Câu 13, 14, 15, 16 (1,0đ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 21a, b, c (2,0đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết tâm đối xứng, trục đối xứng của đường tròn, góc ở tâm và số đo cung bị chắn (Câu 13, 14, 15, 16).",
        specTH:
          "Vận dụng ba vị trí tương đối giữa đường thẳng và đường tròn, dấu hiệu nhận biết tiếp tuyến, tính chất hai tiếp tuyến cắt nhau, số đo cung và góc ở tâm để giải bài hình học tổng hợp 3 ý (Câu 21a, b, c – 2,0đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết",
        detailText: "16 câu TNKQ Nhiều lựa chọn (Câu 1 – Câu 16 × 0,25đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu",
        detailText: "Tự luận: Câu 18a (0,5đ) + Câu 20 (0,5đ) + Câu 21a, b, c (2,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText: "Tự luận: Câu 17a (0,5đ) + Câu 17b (0,5đ) + Câu 18b (1,0đ) + Câu 19 (1,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "24 câu/ý (16 TNKQ + 5 câu Tự luận [17a–b, 18a–b, 19, 20, 21a–b–c]) | Tỉ lệ chung 70% NB+TH / 30% VD",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt Phụ lục II – Công văn 9921/SGDĐT-GDTrH Sở GD&ĐT tỉnh Cà Mau (Toán 9 Cuối HK1, 90 phút): KHÔNG sinh Phần Đúng – Sai (tf = []) và KHÔNG sinh Phần Trả lời ngắn (sa = []).",
      "Phần I (mc): ĐÚNG 16 câu TNKQ Nhiều lựa chọn (Câu 1 đến Câu 16, 100% mức Nhận biết): Câu 1–2 (Bất đẳng thức), Câu 3–4 (BPT bậc nhất 1 ẩn), Câu 5–8 (Căn bậc hai, căn bậc ba của số thực), Câu 9–10 (Căn thức bậc hai, căn thức bậc ba), Câu 11–12 (Tỉ số lượng giác góc nhọn), Câu 13–16 (Đường tròn, tâm/trục đối xứng, góc ở tâm).",
      "Phần II (essay): Trả về ĐÚNG 5 phần tử trong mảng essay tương ứng đúng 5 câu Tự luận (tổng 6,0 điểm) với codeLabel và points chính xác: (1) codeLabel 'Câu 17 (17a–17b)', points: 1.0 [17a: 0,5đ VD giải PT tích/chứa ẩn ở mẫu quy về bậc nhất; 17b: 0,5đ VD giải BPT bậc nhất một ẩn]; (2) codeLabel 'Câu 18 (18a–18b)', points: 1.5 [18a: 0,5đ TH tính giá trị căn bậc hai/bậc ba của số hữu tỉ; 18b: 1,0đ VD biến đổi đơn giản & rút gọn biểu thức căn thức bậc hai]; (3) codeLabel 'Câu 19', points: 1.0 [VD giải HPT & bài toán thực tiễn lập HPT bậc nhất hai ẩn]; (4) codeLabel 'Câu 20', points: 0.5 [TH hệ thức cạnh–góc tam giác vuông, góc đặc biệt 30°, 45°, 60° hoặc tính bằng MTCT]; (5) codeLabel 'Câu 21 (21a–21b–21c)', points: 2.0 [TH gồm đúng 3 ý a, b, c về vị trí tương đối đường thẳng–đường tròn, tiếp tuyến, tính chất hai tiếp tuyến cắt nhau, góc ở tâm và số đo cung].",
    ],
    scoringSummaryNote:
      "TNKQ (16 câu: C1–C16): 0,25đ/câu = 4,0đ (40% NB) | Tự luận (5 câu / 8 ý: 17a–b, 18a–b, 19, 20, 21a–b–c): 6,0đ (3,0đ TH + 3,0đ VD). Tỉ lệ chung: 70% NB+TH, 30% VD.",
  },
];
