// ============================================================================
// ĐỢT 24: MẪU MA TRẬN KIỂM TRA CUỐI HỌC KÌ I TOÁN 9 — SỞ GD&ĐT GIA LAI (2026–2027)
// Phụ lục 4 • Cấp THCS (Lớp 9) • 90 phút • 10,0 điểm • 29 câu/ý
// 40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (7 lệnh = 3,0đ) – 30% Vận dụng (6 lệnh = 3,0đ)
// Đúng – Sai TUYẾN TÍNH đặc thù: mỗi ý đúng được 0,25đ (1: 0,25đ; 2: 0,5đ; 3: 0,75đ; 4: 1,0đ)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH24_GL9: ProvincialExamTemplate[] = [
  {
    id: "prov_gl_2026_toan9_ck1",
    optionLabel:
      "[THCS • Lớp 9 • Sở GD Gia Lai Phụ lục 4 2026-2027] Cuối HK1 - Toán 9 (Đ/S tuyến tính 0,25đ/ý • 29 lệnh)",
    provinceShort: "Tỉnh Gia Lai",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH GIA LAI",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9 (PHỤ LỤC 4)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    totalPoints: 10,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "Tuyến tính 0,25đ/ý (1 ý: 0,25đ; 2 ý: 0,5đ; 3 ý: 0,75đ; 4 ý: 1,0đ)",
    legalBasis:
      "Phụ lục 4 – Khung Ma trận chuẩn cấp THCS của Sở GD&ĐT tỉnh Gia Lai năm học 2026–2027 (Môn Toán lớp 9 • Cuối HK1 • 29 câu/ý • Đ/S tuyến tính 0,25đ/ý)",
    totalQuestionsText:
      "29 câu/ý – 10,0 điểm: TNKQ 7,0đ (12 NLC + 2 Đ/S [8 ý × 0,25đ] + 4 TLN) + Tự luận 3,0đ (5 câu/ý)",
    levelRatioText:
      "40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (7 lệnh = 3,0đ) – 30% Vận dụng (6 lệnh = 3,0đ)",
    hasMC: true,
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    saMaxChars: 6,
    tfScoringRule:
      "Thang điểm Đúng – Sai TUYẾN TÍNH đặc thù Sở GD&ĐT Gia Lai (Phụ lục 4 – Toán 9): mỗi ý đúng được 0,25đ (đúng 1 ý: 0,25đ; đúng 2 ý: 0,5đ; đúng 3 ý: 0,75đ; đúng 4 ý: 1,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "P.I.1: 12 NLC",
        fullLabel: "PHẦN I.1. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu × 0,25đ = 3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (3,0đ) + 0 Hiểu + 0 VD — 30%",
      },
      {
        key: "tf",
        shortLabel: "P.I.2: 2 Đ/S (0,25đ/ý)",
        fullLabel:
          "PHẦN I.2. TRẮC NGHIỆM ĐÚNG – SAI (02 câu / 8 ý × 0,25đ/ý tuyến tính = 2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "Tuyến tính 0,25đ/ý (1: 0,25đ • 2: 0,5đ • 3: 0,75đ • 4: 1,0đ)",
        breakdownText: "4 ý Biết (1,0đ) + 4 ý Hiểu (1,0đ) — 20%",
        scoringRule: "Tuyến tính: mỗi ý đúng được 0,25đ (1: 0,25đ; 2: 0,5đ; 3: 0,75đ; 4: 1,0đ)",
      },
      {
        key: "sa",
        shortLabel: "P.I.3: 4 TLN",
        fullLabel: "PHẦN I.3. TRẮC NGHIỆM TRẢ LỜI NGẮN (04 câu × 0,5đ = 2,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "0 Biết + 2 Hiểu (1,0đ) + 2 VD (1,0đ) — 20%",
      },
      {
        key: "essay",
        shortLabel: "Phần II: 5 Tự luận",
        fullLabel: "PHẦN II. TỰ LUẬN (05 câu/ý = 3,0 điểm)",
        questionCount: 5,
        itemCount: 5,
        points: 3.0,
        pointPerItemText: "1 câu/ý Hiểu × 1,0đ + 4 câu/ý VD × 0,5đ",
        breakdownText: "1 Hiểu (1,0đ) + 4 VD (2,0đ) — 30%",
      },
    ],
    units: [
      {
        id: "gl9_hk1_c1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn (5% – 0,5đ)",
        unitTitle: "1.1. Phương trình và hệ hai phương trình bậc nhất hai ẩn",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: { nb: "C1, C2" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khái niệm phương trình bậc nhất hai ẩn, nghiệm của phương trình và hệ hai phương trình bậc nhất hai ẩn.",
      },
      {
        id: "gl9_hk1_c2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (25% – 2,5đ)",
        unitTitle: "2.1. Phương trình quy về phương trình bậc nhất một ẩn",
        percentText: "5,0%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "TL1 (0,5đ)" },
        boldEssay: true,
        specVD:
          "Giải phương trình tích hoặc phương trình chứa ẩn ở mẫu quy về phương trình bậc nhất một ẩn (hoặc bài toán thực tiễn liên quan).",
      },
      {
        id: "gl9_hk1_c2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (25% – 2,5đ)",
        unitTitle: "2.2. Bất đẳng thức. Bất phương trình bậc nhất một ẩn",
        percentText: "20,0%",
        pointsText: "2,00đ",
        mc: { nb: "C3, C4" },
        tf: { nb: "2 ý (a, b)", th: "2 ý (c, d)" },
        sa: {},
        essay: { vd: "TL2 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết thứ tự trên tập số thực, tính chất cơ bản của bất đẳng thức và dạng bất phương trình bậc nhất một ẩn.",
        specTH:
          "Xác định nghiệm, kiểm tra giá trị thỏa mãn bất phương trình và so sánh biểu thức bằng tính chất liên hệ giữa thứ tự và phép cộng/nhân.",
        specVD:
          "Giải bất phương trình bậc nhất một ẩn và vận dụng giải bài toán thực tiễn lập bất phương trình.",
      },
      {
        id: "gl9_hk1_c3_1",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn thức (25% – 2,5đ)",
        unitTitle: "3.1. Căn bậc hai và căn bậc ba của số thực",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { nb: "C5, C6" },
        tf: {},
        sa: { th: "C1 (0,5đ)", vd: "C2 (0,5đ)" },
        essay: {},
        specNB:
          "Nhận biết căn bậc hai số học, căn bậc hai và căn bậc ba của một số thực cụ thể.",
        specTH:
          "Tính giá trị biểu thức số chứa căn bậc hai, căn bậc ba bằng phép biến đổi cơ bản.",
        specVD:
          "Giải quyết bài toán thực tiễn (diện tích, thể tích hình lập phương/hình tròn, tốc độ...) liên quan đến căn bậc hai, căn bậc ba của số thực.",
      },
      {
        id: "gl9_hk1_c3_2",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn thức (25% – 2,5đ)",
        unitTitle: "3.2. Căn thức bậc hai và căn thức bậc ba của biểu thức đại số",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: { nb: "C7, C8" },
        tf: {},
        sa: {},
        essay: { vd: "TL3 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết điều kiện xác định của căn thức bậc hai $\\sqrt{A}$ và các hằng đẳng thức căn thức cơ bản.",
        specVD:
          "Rút gọn biểu thức đại số chứa căn thức bậc hai (hoặc tìm $x$ thỏa mãn điều kiện sau khi rút gọn).",
      },
      {
        id: "gl9_hk1_c4_1",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Hệ thức lượng trong tam giác vuông (15% – 1,5đ)",
        unitTitle:
          "4.1. Tỉ số lượng giác của góc nhọn. Một số hệ thức về cạnh và góc trong tam giác vuông",
        percentText: "15,0%",
        pointsText: "1,50đ",
        mc: { nb: "C9, C10" },
        tf: {},
        sa: { th: "C3 (0,5đ)", vd: "C4 (0,5đ)" },
        essay: {},
        specNB:
          "Nhận biết định nghĩa $\\sin, \\cos, \\tan, \\cot$ của góc nhọn và quan hệ giữa tỉ số lượng giác của hai góc phụ nhau.",
        specTH:
          "Tính độ dài cạnh hoặc số đo góc trong tam giác vuông từ hệ thức về cạnh và góc.",
        specVD:
          "Giải quyết bài toán thực tiễn đo chiều cao, khoảng cách, độ dốc sử dụng tỉ số lượng giác và hệ thức trong tam giác vuông.",
      },
      {
        id: "gl9_hk1_c5_1",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (30% – 3,0đ)",
        unitTitle:
          "5.1. Đường tròn; vị trí tương đối của hai đường tròn; cung và dây; độ dài cung tròn, diện tích hình quạt tròn và hình vành khuyên",
        percentText: "20,0%",
        pointsText: "2,00đ",
        mc: { nb: "C11, C12" },
        tf: { nb: "2 ý (a, b)", th: "2 ý (c, d)" },
        sa: {},
        essay: { vd: "TL4 (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm đường tròn, cung và dây, các vị trí tương đối của hai đường tròn, công thức độ dài cung tròn, diện tích hình quạt tròn và hình vành khuyên.",
        specTH:
          "Tính số đo cung, độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên và xác định vị trí tương đối của hai đường tròn theo $d, R, r$.",
        specVD:
          "Vận dụng tính độ dài cung, diện tích hình quạt tròn/hình vành khuyên hoặc tính chất dây – cung trong bài toán thực tiễn/hình học tổng hợp.",
      },
      {
        id: "gl9_hk1_c5_2",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (30% – 3,0đ)",
        unitTitle:
          "5.2. Vị trí tương đối của đường thẳng và đường tròn; tiếp tuyến của đường tròn",
        percentText: "10,0%",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "TL5 (1,0đ)" },
        boldEssay: true,
        specTH:
          "Chứng minh đường thẳng là tiếp tuyến của đường tròn hoặc vận dụng tính chất hai tiếp tuyến cắt nhau để tính đoạn thẳng, góc và chứng minh quan hệ vuông góc/song song.",
      },
    ],
    promptConstraints: [
      "Mẫu chuẩn Sở GD&ĐT tỉnh Gia Lai (Phụ lục 4) — Kiểm tra Cuối HK1 Toán 9 (cấp THCS), năm học 2026–2027, thời gian 90 phút, thang điểm 10,0.",
      "Tổng số lệnh hỏi ĐÚNG 29 câu/ý; tỉ lệ cấp độ tư duy ĐÚNG 40% Biết (16 lệnh = 4,0đ) – 30% Hiểu (7 lệnh = 3,0đ) – 30% Vận dụng (6 lệnh = 3,0đ).",
      "Phần I – Trắc nghiệm khách quan (7,0đ – 70%): (1) Nhiều lựa chọn (mc): ĐÚNG 12 câu × 0,25đ = 3,0đ (12 Biết, 0 Hiểu, 0 VD); (2) Đúng – Sai (tf): ĐÚNG 02 câu (8 ý a, b, c, d) = 2,0đ (4 ý Biết = 1,0đ, 4 ý Hiểu = 1,0đ); (3) Trả lời ngắn (sa): ĐÚNG 04 câu × 0,5đ = 2,0đ (0 Biết, 2 Hiểu = 1,0đ, 2 VD = 1,0đ).",
      "QUY TẮC CHẤM ĐÚNG – SAI TUYẾN TÍNH BẮT BUỘC (Sở GD&ĐT Gia Lai – Phụ lục 4 Toán 9): mỗi ý đúng được ĐÚNG 0,25 điểm (1 ý đúng: 0,25đ; 2 ý đúng: 0,5đ; 3 ý đúng: 0,75đ; 4 ý đúng: 1,0đ). TUYỆT ĐỐI KHÔNG dùng thang phi tuyến 0,1/0,25/0,5/1,0. Ghi rõ quy tắc 0,25đ/ý tuyến tính trong hướng dẫn chấm.",
      "Phần II – Tự luận (essay): ĐÚNG 05 câu/ý = 3,0đ gồm: TL1 (2.1 PT quy về PT bậc nhất một ẩn, VD, points = 0.5), TL2 (2.2 BPT bậc nhất một ẩn, VD, points = 0.5), TL3 (3.2 Căn thức đại số, VD, points = 0.5), TL4 (5.1 Độ dài cung/diện tích hình quạt/vành khuyên hoặc dây-cung, VD, points = 0.5), TL5 (5.2 Vị trí tương đối đường thẳng – đường tròn / tiếp tuyến, Hiểu, points = 1.0).",
      "Phân bổ ĐÚNG tỉ lệ 5 chương: Chương I (5% = 0,5đ: 2 NLC B), Chương II (25% = 2,5đ: 2.1 = 1 TL VD 0,5đ; 2.2 = 2 NLC B + 1 câu Đ/S [2B, 2H] + 1 TL VD 0,5đ), Chương III (25% = 2,5đ: 3.1 = 2 NLC B + 2 TLN [1H, 1VD]; 3.2 = 2 NLC B + 1 TL VD 0,5đ), Chương IV (15% = 1,5đ: 2 NLC B + 2 TLN [1H, 1VD]), Chương V (30% = 3,0đ: 5.1 = 2 NLC B + 1 câu Đ/S [2B, 2H] + 1 TL VD 0,5đ; 5.2 = 1 TL H 1,0đ).",
    ],
    scoringSummaryNote:
      "Thang 10,0 | 29 câu/ý (40% Biết – 30% Hiểu – 30% VD): TNKQ 7,0đ [12 NLC×0,25đ + 2 Đ/S (8 ý TUYẾN TÍNH × 0,25đ/ý) + 4 TLN×0,5đ] + Tự luận 3,0đ [1 Hiểu×1,0đ + 4 VD×0,5đ].",
  },
];
