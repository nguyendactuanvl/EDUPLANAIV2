// ============================================================================
// BỘ 05 MẪU MA TRẬN SỞ GD&ĐT HƯNG YÊN — CUỐI HK1 NĂM HỌC 2026–2027 (BATCH 19)
// - Cấp THCS (Lớp 9 — Phụ lục 2): Toán 9, Ngữ văn 9, Tiếng Anh 9
// - Cấp THPT (Lớp 12 — Phụ lục 3): Ngữ văn 12, Tiếng Anh 12
//   (Kết hợp với Toán 12 Hưng Yên đã có ở Batch 15 => Đủ trọn bộ 6 môn Hưng Yên)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH19: ProvincialExamTemplate[] = [
  // =========================================================================
  // 59. SỞ GD&ĐT HƯNG YÊN — TOÁN LỚP 9 — CUỐI HK1 (PHỤ LỤC 2 • 2026–2027)
  // =========================================================================
  {
    id: "prov_hy_2026_toan9_ck1",
    optionLabel:
      "[THCS • Sở GD Hưng Yên 2026-2027] Cuối HK1 - Toán 9 (Phụ lục 2 • 3 phần • 28 câu/ý)",
    provinceShort: "Tỉnh Hưng Yên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HƯNG YÊN",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9 (PHỤ LỤC 2)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục 2 – Khung Ma trận chuẩn Sở GD&ĐT Hưng Yên năm học 2026–2027 (Cấu trúc 3 phần: 70% TNKQ – 30% Tự luận • 28 câu/ý)",
    totalQuestionsText:
      "28 câu/ý / 10,0 điểm (16 câu TN + 6 câu TLN + 3–4 câu Tự luận [6 ý])",
    levelRatioText:
      "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: true,
    hasTF: false,
    hasSA: true,
    hasEssay: true,
    tfScoringRule:
      "Cấu trúc 3 phần chuẩn Phụ lục 2 Sở GD&ĐT Hưng Yên (không có Đúng/Sai): Phần I (16 câu TN × 0,25đ = 4,0đ); Phần II (6 câu TLN × 0,5đ = 3,0đ); Phần III (3–4 câu Tự luận, tổng 6 ý = 3,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (TN NLC)",
        fullLabel: "Phần I: Trắc nghiệm nhiều phương án lựa chọn",
        questionCount: 16,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "12 NB, 4 TH, 0 VD (40%)",
      },
      {
        key: "sa",
        shortLabel: "Phần II (TLN)",
        fullLabel: "Phần II: Trắc nghiệm trả lời ngắn",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5đ/câu",
        breakdownText: "2 NB, 2 TH, 2 VD (30%)",
      },
      {
        key: "essay",
        shortLabel: "Phần III (Tự luận)",
        fullLabel: "Phần III: Tự luận (03–04 câu, tổng 06 ý)",
        questionCount: 4,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "6 ý = 3,0đ (0,5đ/ý)",
        breakdownText: "0 NB, 2 ý TH, 4 ý VD (30%)",
      },
    ],
    units: [
      {
        id: "hy9_toan_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Phương trình và hệ hai phương trình bậc nhất hai ẩn (12,5% – 1,25đ – 3 câu/ý)",
        unitTitle:
          "Khái niệm phương trình, hệ hai phương trình bậc nhất hai ẩn; giải hệ phương trình và giải bài toán bằng cách lập hệ phương trình",
        percentText: "12,5% (3 câu/ý)",
        pointsText: "1,25đ",
        mc: { nb: "1" },
        tf: {},
        sa: {},
        essay: { vd: "2 ý" },
        boldEssay: true,
        competencyNote: "Phần I (TN): 1 NB | Phần III (TL): 2 ý VD.",
        specNB:
          "Nhận biết phương trình bậc nhất hai ẩn, hệ hai phương trình bậc nhất hai ẩn và kiểm tra một cặp số có phải nghiệm của hệ phương trình hay không (1 TN).",
        specVD:
          "Giải hệ hai phương trình bậc nhất hai ẩn quy về dạng chuẩn và vận dụng giải bài toán thực tiễn bằng cách lập hệ phương trình bậc nhất hai ẩn (2 ý TL).",
      },
      {
        id: "hy9_toan_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Phương trình và bất phương trình bậc nhất một ẩn (12,5% – 1,25đ – 4 câu/ý)",
        unitTitle:
          "Phương trình quy về phương trình bậc nhất một ẩn; bất đẳng thức và bất phương trình bậc nhất một ẩn",
        percentText: "12,5% (4 câu/ý)",
        pointsText: "1,25đ",
        mc: { nb: "3" },
        tf: {},
        sa: { nb: "1" },
        essay: {},
        competencyNote: "Phần I (TN): 3 NB | Phần II (TLN): 1 NB.",
        specNB:
          "Nhận biết phương trình tích, điều kiện xác định của phương trình chứa ẩn ở mẫu, tính chất cơ bản của bất đẳng thức và nghiệm của bất phương trình bậc nhất một ẩn (3 TN, 1 TLN).",
      },
      {
        id: "hy9_toan_c3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Căn bậc hai và căn bậc ba (32,5% – 3,25đ – 9 câu/ý)",
        unitTitle:
          "Căn bậc hai, căn thức bậc hai; khai căn với phép nhân và phép chia",
        percentText: "17,5% (5 câu/ý)",
        pointsText: "1,75đ",
        mc: { nb: "3" },
        tf: {},
        sa: { nb: "1" },
        essay: { th: "1 ý" },
        boldEssay: true,
        competencyNote:
          "Phần I (TN): 3 NB | Phần II (TLN): 1 NB | Phần III (TL): 1 ý TH.",
        specNB:
          "Nhận biết căn bậc hai số học, điều kiện xác định của $\\sqrt{A}$, hằng đẳng thức $\\sqrt{A^2} = |A|$ và quy tắc khai phương một tích, một thương (3 TN, 1 TLN).",
        specTH:
          "Thực hiện phép tính giá trị biểu thức số chứa căn bậc hai bằng quy tắc khai căn với phép nhân và phép chia (1 ý TL).",
      },
      {
        id: "hy9_toan_c3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Căn bậc hai và căn bậc ba (32,5% – 3,25đ – 9 câu/ý)",
        unitTitle:
          "Biến đổi đơn giản, rút gọn biểu thức chứa căn thức bậc hai; căn bậc ba",
        percentText: "15,0% (4 câu/ý)",
        pointsText: "1,50đ",
        mc: { th: "2" },
        tf: {},
        sa: { th: "1" },
        essay: { vd: "1 ý" },
        boldEssay: true,
        competencyNote:
          "Phần I (TN): 2 TH | Phần II (TLN): 1 TH | Phần III (TL): 1 ý VD.",
        specTH:
          "Trục căn thức ở mẫu, đưa thừa số ra ngoài/vào trong dấu căn, tính căn bậc ba và rút gọn biểu thức chứa căn thức bậc hai ở mức thông hiểu (2 TN, 1 TLN).",
        specVD:
          "Rút gọn tổng hợp biểu thức chứa căn thức bậc hai và giải bài toán phụ (tìm giá trị $x$ thỏa mãn phương trình/bất phương trình, tìm giá trị nguyên hoặc GTLN/GTNN) (1 ý TL).",
      },
      {
        id: "hy9_toan_c4",
        chapterOrder: 4,
        chapterTitle:
          "Chương 4. Hệ thức lượng trong tam giác vuông (10,0% – 1,00đ – 3 câu/ý)",
        unitTitle:
          "Tỉ số lượng giác của góc nhọn; một số hệ thức giữa cạnh và góc trong tam giác vuông và ứng dụng",
        percentText: "10,0% (3 câu/ý)",
        pointsText: "1,00đ",
        mc: { nb: "2" },
        tf: {},
        sa: { vd: "1" },
        essay: {},
        competencyNote: "Phần I (TN): 2 NB | Phần II (TLN): 1 VD.",
        specNB:
          "Nhận biết định nghĩa tỉ số lượng giác $\\sin, \\cos, \\tan, \\cot$ của góc nhọn, quan hệ hai góc phụ nhau và hệ thức giữa cạnh với góc trong tam giác vuông (2 TN).",
        specVD:
          "Vận dụng tỉ số lượng giác và hệ thức giữa cạnh, góc trong tam giác vuông giải bài toán thực tiễn đo chiều cao, khoảng cách, góc nâng/góc hạ (1 TLN).",
      },
      {
        id: "hy9_toan_c5_1",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Đường tròn (32,5% – 3,25đ – 9 câu/ý)",
        unitTitle:
          "Mở đầu về đường tròn; cung và dây; độ dài cung tròn, diện tích hình quạt tròn và hình vành khuyên",
        percentText: "17,5% (5 câu/ý)",
        pointsText: "1,75đ",
        mc: { nb: "3" },
        tf: {},
        sa: { vd: "1" },
        essay: { th: "1 ý" },
        boldEssay: true,
        competencyNote:
          "Phần I (TN): 3 NB | Phần II (TLN): 1 VD | Phần III (TL): 1 ý TH.",
        specNB:
          "Nhận biết tính đối xứng của đường tròn, quan hệ đường kính và dây, góc ở tâm, cung bị chắn và công thức độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên (3 TN).",
        specTH:
          "Tính độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên hoặc chứng minh các yếu tố cơ bản liên quan cung, dây và góc ở tâm (1 ý TL).",
        specVD:
          "Vận dụng công thức độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên giải bài toán thực tiễn liên quan đến hình tròn (1 TLN).",
      },
      {
        id: "hy9_toan_c5_2",
        chapterOrder: 5,
        chapterTitle: "Chương 5. Đường tròn (32,5% – 3,25đ – 9 câu/ý)",
        unitTitle:
          "Vị trí tương đối của đường thẳng và đường tròn; vị trí tương đối của hai đường tròn",
        percentText: "15,0% (4 câu/ý)",
        pointsText: "1,50đ",
        mc: { th: "2" },
        tf: {},
        sa: { th: "1" },
        essay: { vd: "1 ý" },
        boldEssay: true,
        competencyNote:
          "Phần I (TN): 2 TH | Phần II (TLN): 1 TH | Phần III (TL): 1 ý VD.",
        specTH:
          "Xác định vị trí tương đối của đường thẳng và đường tròn, vị trí tương đối của hai đường tròn qua hệ thức giữa $d$ với $R, r$; vận dụng tính chất tiếp tuyến và hai tiếp tuyến cắt nhau (2 TN, 1 TLN).",
        specVD:
          "Chứng minh hình học tổng hợp về tiếp tuyến đường tròn (vuông góc, song song, đẳng thức đoạn thẳng, điểm thẳng hàng hoặc tiếp tuyến chung của hai đường tròn) (1 ý TL).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "12 câu Phần I (3,0đ) + 2 câu Phần II (1,0đ) + 0 ý Phần III",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText:
          "4 câu Phần I (1,0đ) + 2 câu Phần II (1,0đ) + 2 ý Phần III (1,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "0 câu Phần I + 2 câu Phần II (1,0đ) + 4 ý Phần III (2,0đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "28 câu/ý (16 câu TN + 6 câu TLN + 3–4 câu Tự luận [6 ý])",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục 2 Sở GD&ĐT Hưng Yên — Toán 9 Cuối HK1 năm học 2026–2027 (90 phút, 28 câu/ý = 10,0 điểm, KHÔNG có Đúng/Sai — mảng tf để rỗng []).",
      "Cấu trúc 3 phần bắt buộc: Phần I (mc) ĐÚNG 16 câu × 0,25đ = 4,0đ (12 NB, 4 TH, 0 VD); Phần II (sa) ĐÚNG 6 câu × 0,5đ = 3,0đ (2 NB, 2 TH, 2 VD); Phần III (essay) ĐÚNG 6 ý tự luận (tổ chức thành 3–4 câu lớn, mỗi ý 0,5đ = 3,0đ: 0 NB, 2 ý TH, 4 ý VD).",
      "Tỉ trọng 5 Chương bắt buộc chính xác: Chương 1 (12,5% – 1,25đ: 1 TN NB, 2 ý TL VD); Chương 2 (12,5% – 1,25đ: 3 TN NB, 1 TLN NB); Chương 3 (32,5% – 3,25đ: 3 TN NB, 2 TN TH, 1 TLN NB, 1 TLN TH, 1 ý TL TH, 1 ý TL VD); Chương 4 (10,0% – 1,0đ: 2 TN NB, 1 TLN VD); Chương 5 (32,5% – 3,25đ: 3 TN NB, 2 TN TH, 1 TLN TH, 1 TLN VD, 1 ý TL TH, 1 ý TL VD).",
      "Tỉ lệ mức độ nhận thức toàn đề: Nhận biết 40% (4,0đ) – Thông hiểu 30% (3,0đ) – Vận dụng 30% (3,0đ).",
    ],
    scoringSummaryNote:
      "Phần I TNKQ (16 câu × 0,25đ = 4,0đ) + Phần II TLN (6 câu × 0,5đ = 3,0đ) + Phần III Tự luận (6 ý = 3,0đ). Tổng 28 câu/ý = 10,0đ (40% NB – 30% TH – 30% VD).",
  },

  // =========================================================================
  // 60. SỞ GD&ĐT HƯNG YÊN — NGỮ VĂN LỚP 9 — CUỐI HK1 (PHỤ LỤC 2 • 2026–2027)
  // =========================================================================
  {
    id: "prov_hy_2026_van9_ck1",
    optionLabel:
      "[THCS • Sở GD Hưng Yên 2026-2027] Cuối HK1 - Ngữ văn 9 (Phụ lục 2 • Tự luận: Đọc hiểu 4đ + Viết 6đ)",
    provinceShort: "Tỉnh Hưng Yên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HƯNG YÊN",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN NGỮ VĂN 9 (PHỤ LỤC 2)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Ngữ văn",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục 2 – Khung Ma trận chuẩn Sở GD&ĐT Hưng Yên năm học 2026–2027 (Tự luận 100% • Phạm vi Bài 1 đến hết Bài 4 • Ngữ liệu ngoài SGK ≤ 1000 chữ)",
    totalQuestionsText:
      "02 phần (6 câu Tự luận: Phần I Đọc hiểu 5 câu = 4,0đ + Phần II Viết 1 bài văn = 6,0đ) / 10,0 điểm",
    levelRatioText:
      "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề Tự luận 100% môn Ngữ văn 9 (90 phút): Phần I. Đọc hiểu 4,0đ (5 câu: 2 NB = 10%, 2 TH = 20%, 1 VD = 10%) + Phần II. Viết 6,0đ (1 bài văn chấm tích hợp: 30% NB – 10% TH – 20% VD).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 6 câu",
        fullLabel:
          "PHẦN I. ĐỌC HIỂU (4,0 điểm – 5 câu) & PHẦN II. VIẾT (6,0 điểm – 1 bài văn)",
        questionCount: 6,
        itemCount: 6,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 5 câu (4,0đ) + Viết: 1 bài văn (6,0đ)",
        breakdownText: "NB: 40% (4,0đ) | TH: 30% (3,0đ) | VD: 30% (3,0đ)",
      },
    ],
    units: [
      {
        id: "hy9_van_p1",
        chapterOrder: 1,
        chapterTitle:
          "Phần I. Đọc hiểu (4,0 điểm – 40% • Ngữ liệu ngoài SGK tổng độ dài ≤ 1000 chữ)",
        unitTitle:
          "Văn bản văn học hoặc văn bản nghị luận ngoài SGK (Phạm vi Bài 1 đến hết Bài 4)",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "2 câu (10% – 1,0đ)",
          th: "2 câu (20% – 2,0đ)",
          vd: "1 câu (10% – 1,0đ)",
        },
        boldEssay: true,
        competencyNote:
          "05 câu hỏi đọc hiểu (2 NB = 1,0đ; 2 TH = 2,0đ; 1 VD = 1,0đ) • Ngữ liệu ngoài SGK ≤ 1000 chữ.",
        specNB:
          "Nhận biết thể loại, phương thức biểu đạt, đề tài, chi tiết tiêu biểu, nhân vật/hình ảnh hoặc luận đề, luận điểm và yếu tố tiếng Việt trong văn bản đọc hiểu ngoài SGK (2 câu = 1,0đ – 10%).",
        specTH:
          "Phân tích tác dụng của biện pháp tu từ, ý nghĩa chi tiết nghệ thuật/hình ảnh thơ, mối liên hệ giữa luận điểm – lí lẽ – bằng chứng hoặc thông điệp, thái độ của tác giả (2 câu = 2,0đ – 20%).",
        specVD:
          "Rút ra bài học nhận thức/hành động, bày tỏ quan điểm cá nhân hoặc liên hệ thực tiễn đời sống học sinh từ nội dung văn bản (1 câu = 1,0đ – 10%).",
      },
      {
        id: "hy9_van_p2",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (6,0 điểm – 60% • Chấm tích hợp 3 mức độ)",
        unitTitle:
          "Viết bài văn nghị luận về một vấn đề cần giải quyết hoặc viết bài văn nghị luận văn học (phân tích tác phẩm/đoạn trích truyện hoặc thơ)",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "30% (3,0đ)",
          th: "10% (1,0đ)",
          vd: "20% (2,0đ)",
        },
        boldEssay: true,
        competencyNote:
          "01 bài văn (6,0đ) chấm tích hợp: 30% NB (3,0đ) – 10% TH (1,0đ) – 20% VD (2,0đ).",
        specNB:
          "Xác định đúng kiểu bài, vấn đề nghị luận hoặc tác phẩm/đoạn trích cần phân tích; đảm bảo bố cục ba phần mạch lạc, chuẩn chính tả, ngữ pháp và trình bày rõ hệ thống ý cơ bản (3,0đ – 30%).",
        specTH:
          "Triển khai luận điểm rõ ràng, phân tích hợp lí các khía cạnh của vấn đề hoặc giá trị nội dung – nghệ thuật của tác phẩm/đoạn trích (1,0đ – 10%).",
        specVD:
          "Đề xuất giải pháp khả thi, thuyết phục hoặc đánh giá sâu sắc giá trị tác phẩm; diễn đạt giàu cảm xúc, có sáng tạo và liên hệ thực tiễn sắc bén (2,0đ – 20%).",
      },
    ],
    selectionNotes: {
      title:
        "Quy định biên soạn Ngữ liệu & Biểu điểm chuẩn Phụ lục 2 Sở GD&ĐT Hưng Yên",
      items: [
        {
          symbol: "Phạm vi",
          rule: "Kiến thức và kĩ năng từ Bài 1 đến hết Bài 4 theo bộ SGK Ngữ văn 9 thống nhất.",
        },
        {
          symbol: "Ngữ liệu",
          rule: "Bắt buộc sử dụng văn bản ngoài SGK (văn bản văn học hoặc văn bản nghị luận), tổng độ dài ngữ liệu ≤ 1000 chữ, ghi rõ nguồn trích dẫn.",
        },
        {
          symbol: "Tỉ lệ",
          rule: "Nhận biết 40% (Đọc hiểu 10% + Viết 30%) – Thông hiểu 30% (Đọc hiểu 20% + Viết 10%) – Vận dụng 30% (Đọc hiểu 10% + Viết 20%).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "Đọc hiểu: 2 câu (1,0đ – 10%) + Viết tích hợp (3,0đ – 30%)",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "Đọc hiểu: 2 câu (2,0đ – 20%) + Viết tích hợp (1,0đ – 10%)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "Đọc hiểu: 1 câu (1,0đ – 10%) + Viết tích hợp (2,0đ – 20%)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "02 phần tự luận (05 câu Đọc hiểu + 01 bài văn Viết)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục 2 Sở GD&ĐT Hưng Yên — Ngữ văn 9 Cuối HK1 năm học 2026–2027 (90 phút, Tự luận 100% — mảng mc, tf, sa ĐỂ RỖNG []).",
      "Phạm vi kiến thức: Từ Bài 1 đến hết Bài 4 (bộ SGK thống nhất). Ngữ liệu Phần I bắt buộc là văn bản văn học hoặc văn bản nghị luận NGOÀI SGK, tổng độ dài ≤ 1000 chữ, trích dẫn đầy đủ và ghi rõ nguồn/tác giả ngay trong câu mở đầu Phần I.",
      "Mảng essay gồm ĐÚNG 6 mục (tổng 10,0 điểm): Câu 1 (NB, 0,5đ), Câu 2 (NB, 0,5đ), Câu 3 (TH, 1,0đ), Câu 4 (TH, 1,0đ), Câu 5 (VD, 1,0đ) thuộc Phần I. Đọc hiểu (4,0đ); và Câu 6 (VD, 6,0đ) thuộc Phần II. Viết (viết bài văn nghị luận về một vấn đề cần giải quyết hoặc viết bài văn nghị luận văn học phân tích tác phẩm/đoạn trích truyện hoặc thơ).",
      "Hướng dẫn chấm Câu 6 (Phần II. Viết — 6,0đ) bắt buộc phân rã rõ biểu điểm tích hợp: Nhận biết 3,0đ (30%) – Thông hiểu 1,0đ (10%) – Vận dụng 2,0đ (20%), đảm bảo toàn đề đạt chuẩn 40% NB – 30% TH – 30% VD.",
    ],
    scoringSummaryNote:
      "Tự luận 100% (10,0đ): Phần I. Đọc hiểu 4,0đ (5 câu: 2 NB 1,0đ, 2 TH 2,0đ, 1 VD 1,0đ) + Phần II. Viết 6,0đ (30% NB – 10% TH – 20% VD). Tổng: 40% NB – 30% TH – 30% VD.",
  },

  // =========================================================================
  // 61. SỞ GD&ĐT HƯNG YÊN — TIẾNG ANH LỚP 9 — CUỐI HK1 (PHỤ LỤC 2 • 2026–2027)
  // =========================================================================
  {
    id: "prov_hy_2026_anh9_ck1",
    optionLabel:
      "[THCS • Sở GD Hưng Yên 2026-2027] Cuối HK1 - Tiếng Anh 9 (Phụ lục 2 • 32 câu = 8,0đ + 2,0đ Speaking)",
    provinceShort: "Tỉnh Hưng Yên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HƯNG YÊN",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TIẾNG ANH 9 (PHỤ LỤC 2)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Tiếng Anh",
    durationMinutes: 60,
    legalBasis:
      "Phụ lục 2 – Khung Ma trận chuẩn Sở GD&ĐT Hưng Yên năm học 2026–2027 (Bài thi chung 32 câu = 8,0đ [80%] + Speaking tại trường 2,0đ [20%] = 10,0đ • Phạm vi Unit 1–6)",
    totalQuestionsText:
      "32 câu bài thi chung = 8,0 điểm (24 TN + 8 Tự luận × 0,25đ) + 2,0 điểm Speaking tại trường = 10,0 điểm",
    levelRatioText:
      "Bài thi chung 8,0đ (80%): 12 NB (30%) – 10 TH (25%) – 10 VD (25%) | + Speaking tại trường: 2,0đ (20%)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Thang điểm đặc thù Sở GD&ĐT Hưng Yên: Bài kiểm tra chung 60 phút gồm ĐÚNG 32 câu × 0,25đ = 8,0 điểm (80%) [24 câu Trắc nghiệm: Listening 8, Reading 8, Use of Language 8 + 8 câu Tự luận Writing] cộng thêm 2,0 điểm (20%) kỹ năng Speaking do nhà trường tổ chức = 10,0 điểm.",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "Trắc nghiệm (24 câu)",
        fullLabel:
          "Trắc nghiệm (Listening 8 câu + Reading 8 câu + Use of Language 8 câu = 24 câu)",
        questionCount: 24,
        itemCount: 24,
        points: 6.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "12 NB, 10 TH, 2 VD (60% / 6,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận Writing (8 câu)",
        fullLabel:
          "III. Writing — Tự luận (4 câu Rewrite + 4 câu Sentence building = 8 câu)",
        questionCount: 8,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "0 NB, 0 TH, 8 VD (20% / 2,0đ)",
      },
    ],
    units: [
      {
        id: "hy9_anh_listen_1",
        chapterOrder: 1,
        chapterTitle: "I. Listening (20% – 8 câu TN – 2,00đ)",
        unitTitle: "Dạng 1: True / False (Nghe và xác định Đúng/Sai — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: { nb: "2 (5%)", th: "2 (5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "Listening Part 1 (True/False): 2 NB (5%) + 2 TH (5%).",
        specNB:
          "Nghe hiểu thông tin chi tiết rõ ràng (tên, thời gian, địa điểm, sự kiện) trong đoạn hội thoại/độc thoại ngắn về chủ đề Unit 1–6 (2 câu True/False).",
        specTH:
          "Nghe hiểu ý chính, thái độ hoặc thông tin diễn đạt lại (paraphrase) để xác định tính đúng/sai của phát biểu (2 câu True/False).",
      },
      {
        id: "hy9_anh_listen_2",
        chapterOrder: 1,
        chapterTitle: "I. Listening (20% – 8 câu TN – 2,00đ)",
        unitTitle: "Dạng 2: Multiple Choice (Nghe chọn đáp án A, B, C, D — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: { nb: "3 (7,5%)", th: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Listening Part 2 (Multiple Choice): 3 NB (7,5%) + 1 TH (2,5%).",
        specNB:
          "Nghe nhận diện thông tin cụ thể trong đoạn hội thoại/bài nói về chủ đề từ Bài 1 đến Bài 6 (3 câu Multiple Choice).",
        specTH:
          "Nghe hiểu mục đích, nguyên nhân hoặc suy luận thông tin từ ngữ cảnh bài nghe (1 câu Multiple Choice).",
      },
      {
        id: "hy9_anh_read_1",
        chapterOrder: 2,
        chapterTitle: "II. Reading (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Dạng 1: Cloze test — Advertisement / Announcement (Điền từ vào quảng cáo/thông báo — 3 câu)",
        percentText: "7,5% (3 câu)",
        pointsText: "0,75đ",
        mc: { nb: "2 (5%)", th: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Reading Part 1 (Cloze test - advertisement/announcement): 2 NB (5%) + 1 TH (2,5%).",
        specNB:
          "Nhận biết từ loại, mạo từ, giới từ, liên từ hoặc từ vựng cơ bản phù hợp ngữ cảnh quảng cáo/thông báo (2 câu).",
        specTH:
          "Hiểu ngữ cảnh đoạn thông báo/quảng cáo để chọn cấu trúc ngữ pháp hoặc cụm từ thích hợp (1 câu).",
      },
      {
        id: "hy9_anh_read_2",
        chapterOrder: 2,
        chapterTitle: "II. Reading (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Dạng 2: Reading comprehension (Đọc hiểu đoạn văn — 5 câu)",
        percentText: "12,5% (5 câu)",
        pointsText: "1,25đ",
        mc: { nb: "1 (2,5%)", th: "3 (7,5%)", vd: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Reading Part 2 (Reading comprehension): 1 NB (2,5%) + 3 TH (7,5%) + 1 VD (2,5%).",
        specNB:
          "Tìm thông tin chi tiết được nêu trực tiếp trong văn bản đọc hiểu theo chủ đề Unit 1–6 (1 câu).",
        specTH:
          "Hiểu ý chính, nghĩa từ vựng trong ngữ cảnh, đại từ quy chiếu hoặc thông tin đúng/không đúng (NOT true) trong bài đọc (3 câu).",
        specVD:
          "Suy luận ý hàm ẩn, thái độ tác giả hoặc rút ra kết luận hợp lí từ nội dung bài đọc (1 câu).",
      },
      {
        id: "hy9_anh_write_1",
        chapterOrder: 3,
        chapterTitle: "III. Writing (20% – 8 câu Tự luận – 2,00đ)",
        unitTitle:
          "Dạng 1: Sentence transformation / Rewrite (Viết lại câu giữ nguyên nghĩa — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "4 (10%)" },
        boldEssay: true,
        competencyNote: "Writing Part 1 (Rewrite): 4 VD (10% – 1,00đ).",
        specVD:
          "Vận dụng cấu trúc ngữ pháp Unit 1–6 (câu ước wish, question words + to-V, so sánh kép, câu điều kiện loại 1 với modal verbs, cụm động từ, quá khứ tiếp diễn/hiện tại hoàn thành) để viết lại câu đồng nghĩa (4 câu).",
      },
      {
        id: "hy9_anh_write_2",
        chapterOrder: 3,
        chapterTitle: "III. Writing (20% – 8 câu Tự luận – 2,00đ)",
        unitTitle:
          "Dạng 2: Sentence building from suggested words (Viết câu hoàn chỉnh từ từ gợi ý — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "4 (10%)" },
        boldEssay: true,
        competencyNote:
          "Writing Part 2 (Sentence building): 4 VD (10% – 1,00đ).",
        specVD:
          "Vận dụng từ vựng và cấu trúc ngữ pháp trọng tâm từ Bài 1 đến hết Bài 6 để sắp xếp, chia động từ và hoàn thiện câu từ các từ/cụm từ gợi ý (4 câu).",
      },
      {
        id: "hy9_anh_lang",
        chapterOrder: 4,
        chapterTitle: "IV. Use of Language (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Ngữ âm, Từ vựng, Ngữ pháp & Giao tiếp (Phạm vi từ Bài 1 đến hết Bài 6 — 8 câu)",
        percentText: "20,0% (8 câu)",
        pointsText: "2,00đ",
        mc: { nb: "4 (10%)", th: "3 (7,5%)", vd: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Use of Language: 4 NB (10%) + 3 TH (7,5%) + 1 VD (2,5%).",
        specNB:
          "Nhận biết phát âm, trọng âm, từ vựng chủ đề Unit 1–6 và cấu trúc ngữ pháp cơ bản (4 câu).",
        specTH:
          "Vận dụng hiểu biết về cụm động từ (phrasal verbs), thì động từ, so sánh kép, câu ước, cấu trúc question word + to-infinitive và tình huống giao tiếp (3 câu).",
        specVD:
          "Kết hợp ngữ cảnh và kiến thức ngôn ngữ để lựa chọn phương án chính xác ở mức vận dụng (từ vựng nâng cao/collocation/tìm lỗi sai hoặc ngữ pháp phức hợp) (1 câu).",
      },
    ],
    selectionNotes: {
      title:
        "Cơ cấu điểm đặc thù Tiếng Anh 9 — Sở GD&ĐT Hưng Yên (8,0đ bài thi chung + 2,0đ Speaking)",
      items: [
        {
          symbol: "8,0đ (80%)",
          rule: "Bài kiểm tra chung của Sở GD&ĐT Hưng Yên (60 phút) gồm ĐÚNG 32 câu (0,25đ/câu): 24 câu Trắc nghiệm (I. Listening: 8 câu, II. Reading: 8 câu, IV. Use of Language: 8 câu) + 8 câu Tự luận (III. Writing: 4 câu Rewrite + 4 câu Sentence building). TUYỆT ĐỐI KHÔNG tự ý sinh thêm thành 40 câu.",
        },
        {
          symbol: "2,0đ (20%)",
          rule: "Điểm kiểm tra kỹ năng Speaking do các trường THCS tự tổ chức riêng tại trường (tối đa 2,0 điểm). Tổng điểm kiểm tra cuối HK1 = 8,0đ (bài thi chung) + 2,0đ (Speaking) = 10,0 điểm.",
        },
        {
          symbol: "Unit 1–6",
          rule: "Phạm vi kiến thức chuẩn chương trình Tiếng Anh lớp 9 GDPT 2018 từ Bài 1 (Unit 1) đến hết Bài 6 (Unit 6).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText:
          "Listening 5 câu + Reading 3 câu + Use of Language 4 câu = 12 câu TN",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText:
          "Listening 3 câu + Reading 4 câu + Use of Language 3 câu = 10 câu TN",
        pointsText: "2,50đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "Reading 1 câu + Use of Language 1 câu + Writing 8 câu TL = 10 câu",
        pointsText: "2,50đ",
        percentText: "25%",
      },
      {
        levelLabel: "Tổng bài thi chung (Sở)",
        detailText:
          "ĐÚNG 32 câu × 0,25đ (24 câu TN + 8 câu Tự luận Writing) — Thời gian: 60 phút",
        pointsText: "8,00đ",
        percentText: "80%",
      },
      {
        levelLabel: "Kỹ năng Speaking (Trường)",
        detailText:
          "Điểm kiểm tra kỹ năng Nói do nhà trường tổ chức riêng theo khung Sở GD&ĐT",
        pointsText: "2,00đ",
        percentText: "20%",
      },
      {
        levelLabel: "Tổng điểm môn học",
        detailText:
          "Bài thi chung (8,0đ – 32 câu) + Speaking tại trường (2,0đ)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUYỆT ĐỐI CHỈ SINH ĐÚNG 32 CÂU (TỔNG 8,0 ĐIỂM = 32 × 0,25đ) CHO BÀI KIỂM TRA CHUNG 60 PHÚT CỦA SỞ GD&ĐT HƯNG YÊN — KHÔNG TỰ Ý SINH THÊM THÀNH 40 CÂU. (2,0 điểm Speaking do nhà trường tự tổ chức riêng, chỉ ghi chú thích ở phần tổng kết, KHÔNG tạo câu hỏi Speaking làm tăng số câu).",
      "Mảng tf và sa ĐỂ RỖNG []. Phạm vi kiến thức: Chương trình Tiếng Anh lớp 9 GDPT 2018 từ Unit 1 đến hết Unit 6.",
      "Mảng mc gồm ĐÚNG 24 câu Trắc nghiệm (0,25đ/câu = 6,0đ) sắp xếp đúng thứ tự 3 phần: (1) I. LISTENING (Câu 1–8): Câu 1–4 là Dạng 1 True/False (2 NB, 2 TH; options = [\"True\", \"False\"], ghi rõ [AUDIO SCRIPT - PART 1] ngay trong stem Câu 1 để giáo viên sử dụng), Câu 5–8 là Dạng 2 Multiple Choice 4 phương án (3 NB, 1 TH; ghi rõ [AUDIO SCRIPT - PART 2] trong stem Câu 5); (2) II. READING (Câu 9–16): Câu 9–11 là Dạng 1 Cloze test — advertisement/announcement (2 NB, 1 TH; chèn đầy đủ văn bản quảng cáo/thông báo có chỗ trống (9), (10), (11) trong stem Câu 9), Câu 12–16 là Dạng 2 Reading comprehension (1 NB, 3 TH, 1 VD; chèn đầy đủ bài đọc hiểu trong stem Câu 12); (3) IV. USE OF LANGUAGE (Câu 17–24): 4 NB, 3 TH, 1 VD về ngữ âm, từ vựng, ngữ pháp, giao tiếp Unit 1–6.",
      "Mảng essay gồm ĐÚNG 8 câu Tự luận III. WRITING (mỗi câu points = 0.25, tổng 2,0đ, tất cả mức VD): 4 câu đầu (Câu 25–28) là Dạng 1 Sentence transformation / Rewrite (viết lại câu giữ nguyên nghĩa) và 4 câu sau (Câu 29–32) là Dạng 2 Sentence building from suggested words (viết câu hoàn chỉnh từ các từ/cụm từ gợi ý).",
      "Tổng toàn bài thi chung phải khớp chính xác: 12 NB (30%) – 10 TH (25%) – 10 VD (25%) = 32 câu = 8,0 điểm (+ 2,0 điểm Speaking tại trường = 10,0 điểm).",
    ],
    scoringSummaryNote:
      "Bài thi chung (60 phút): ĐÚNG 32 câu × 0,25đ = 8,0đ (80%: 24 TN [Listening 8, Reading 8, Use of Language 8] + 8 TL [Writing]; tỉ lệ 12 NB – 10 TH – 10 VD) + Speaking tại trường: 2,0đ (20%) = 10,0 điểm.",
  },

  // =========================================================================
  // 62. SỞ GD&ĐT HƯNG YÊN — NGỮ VĂN LỚP 12 — CUỐI HK1 (PHỤ LỤC 3 • 2026–2027)
  // =========================================================================
  {
    id: "prov_hy_2026_van12_ck1",
    optionLabel:
      "[THPT • Sở GD Hưng Yên 2026-2027] Cuối HK1 - Ngữ văn 12 (Phụ lục 3 • Tự luận: Đọc hiểu 4đ + Viết 6đ)",
    provinceShort: "Tỉnh Hưng Yên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HƯNG YÊN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN NGỮ VĂN 12 (PHỤ LỤC 3)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Ngữ văn",
    durationMinutes: 90,
    legalBasis:
      "Phụ lục 3 – Khung Ma trận chuẩn Sở GD&ĐT Hưng Yên năm học 2026–2027 (Tự luận 100% • Phạm vi Bài 1 đến hết Bài 4 • Ngữ liệu ngoài SGK ≤ 1200 chữ)",
    totalQuestionsText:
      "02 phần (6 câu Tự luận: Phần I Đọc hiểu 5 câu = 4,0đ + Phần II Viết 1 bài văn = 6,0đ) / 10,0 điểm",
    levelRatioText:
      "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Đề Tự luận 100% môn Ngữ văn 12 (90 phút): Phần I. Đọc hiểu 4,0đ (5 câu: 2 NB = 10%, 2 TH = 20%, 1 VD = 10%) + Phần II. Viết 6,0đ (1 bài văn NLXH hoặc NLVH chấm tích hợp: 30% NB – 10% TH – 20% VD).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận 100%: 6 câu",
        fullLabel:
          "PHẦN I. ĐỌC HIỂU (4,0 điểm – 5 câu) & PHẦN II. VIẾT (6,0 điểm – 1 bài văn)",
        questionCount: 6,
        itemCount: 6,
        points: 10.0,
        pointPerItemText: "Đọc hiểu: 5 câu (4,0đ) + Viết: 1 bài văn (6,0đ)",
        breakdownText: "NB: 40% (4,0đ) | TH: 30% (3,0đ) | VD: 30% (3,0đ)",
      },
    ],
    units: [
      {
        id: "hy12_van_p1",
        chapterOrder: 1,
        chapterTitle:
          "Phần I. Đọc hiểu (4,0 điểm – 40% • Ngữ liệu ngoài SGK tổng độ dài ≤ 1200 chữ)",
        unitTitle:
          "Văn bản văn học hoặc văn bản nghị luận ngoài SGK (Phạm vi Bài 1 đến hết Bài 4)",
        percentText: "40%",
        pointsText: "4,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "2 câu (10% – 1,0đ)",
          th: "2 câu (20% – 2,0đ)",
          vd: "1 câu (10% – 1,0đ)",
        },
        boldEssay: true,
        competencyNote:
          "05 câu hỏi đọc hiểu (2 NB = 1,0đ; 2 TH = 2,0đ; 1 VD = 1,0đ) • Ngữ liệu ngoài SGK ≤ 1200 chữ.",
        specNB:
          "Nhận biết thể loại, ngôi kể/điểm nhìn, nhân vật trữ tình, đề tài, luận đề, luận điểm, thao tác lập luận hoặc biện pháp tu từ và yếu tố ngôn ngữ trong văn bản ngoài SGK (2 câu = 1,0đ – 10%).",
        specTH:
          "Phân tích hiệu quả nghệ thuật của biện pháp tu từ/chi tiết tiêu biểu, vai trò của lí lẽ và dẫn chứng, giá trị tư tưởng hoặc thông điệp chủ đạo của văn bản (2 câu = 2,0đ – 20%).",
        specVD:
          "Đánh giá quan điểm/thái độ của tác giả, rút ra thông điệp có ý nghĩa sâu sắc hoặc liên hệ, phản biện một vấn đề thực tiễn gắn với ngữ liệu (1 câu = 1,0đ – 10%).",
      },
      {
        id: "hy12_van_p2",
        chapterOrder: 2,
        chapterTitle: "Phần II. Viết (6,0 điểm – 60% • Chấm tích hợp 3 mức độ)",
        unitTitle:
          "Viết bài văn nghị luận xã hội hoặc bài văn nghị luận văn học",
        percentText: "60%",
        pointsText: "6,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {
          nb: "30% (3,0đ)",
          th: "10% (1,0đ)",
          vd: "20% (2,0đ)",
        },
        boldEssay: true,
        competencyNote:
          "01 bài văn (6,0đ) chấm tích hợp: 30% NB (3,0đ) – 10% TH (1,0đ) – 20% VD (2,0đ).",
        specNB:
          "Xác định đúng kiểu bài nghị luận xã hội hoặc nghị luận văn học, xác định đúng vấn đề trọng tâm; bảo đảm cấu trúc bài văn 3 phần chuẩn mực, diễn đạt rõ ràng, đúng chính tả – ngữ pháp và nêu được hệ thống luận điểm cơ bản (3,0đ – 30%).",
        specTH:
          "Triển khai luận điểm chặt chẽ, phân tích thuyết phục các phương diện nội dung – nghệ thuật hoặc lí lẽ, bằng chứng xã hội tiêu biểu (1,0đ – 10%).",
        specVD:
          "Thể hiện tư duy phản biện, đánh giá sắc sảo, liên hệ/so sánh mở rộng và đề xuất thông điệp, giải pháp sâu sắc; hành văn giàu sáng tạo, có phong cách cá nhân (2,0đ – 20%).",
      },
    ],
    selectionNotes: {
      title:
        "Quy định biên soạn Ngữ liệu & Biểu điểm chuẩn Phụ lục 3 Sở GD&ĐT Hưng Yên",
      items: [
        {
          symbol: "Phạm vi",
          rule: "Kiến thức và kĩ năng từ Bài 1 đến hết Bài 4 theo bộ SGK Ngữ văn 12 thống nhất.",
        },
        {
          symbol: "Ngữ liệu",
          rule: "Bắt buộc sử dụng văn bản ngoài SGK (văn bản văn học hoặc văn bản nghị luận), tổng độ dài không quá 1200 chữ, ghi rõ nguồn trích dẫn.",
        },
        {
          symbol: "Tỉ lệ",
          rule: "Nhận biết 40% (Đọc hiểu 10% + Viết 30%) – Thông hiểu 30% (Đọc hiểu 20% + Viết 10%) – Vận dụng 30% (Đọc hiểu 10% + Viết 20%).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "Đọc hiểu: 2 câu (1,0đ – 10%) + Viết tích hợp (3,0đ – 30%)",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "Đọc hiểu: 2 câu (2,0đ – 20%) + Viết tích hợp (1,0đ – 10%)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "Đọc hiểu: 1 câu (1,0đ – 10%) + Viết tích hợp (2,0đ – 20%)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "02 phần tự luận (05 câu Đọc hiểu + 01 bài văn Viết)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ tuyệt đối Phụ lục 3 Sở GD&ĐT Hưng Yên — Ngữ văn 12 Cuối HK1 năm học 2026–2027 (90 phút, Tự luận 100% — mảng mc, tf, sa ĐỂ RỖNG []).",
      "Phạm vi kiến thức: Từ Bài 1 đến hết Bài 4 (bộ SGK thống nhất). Ngữ liệu Phần I bắt buộc là văn bản văn học hoặc văn bản nghị luận NGOÀI SGK, tổng độ dài không quá 1200 chữ, trích dẫn đầy đủ và ghi rõ nguồn/tác giả ngay trong câu mở đầu Phần I.",
      "Mảng essay gồm ĐÚNG 6 mục (tổng 10,0 điểm): Câu 1 (NB, 0,5đ), Câu 2 (NB, 0,5đ), Câu 3 (TH, 1,0đ), Câu 4 (TH, 1,0đ), Câu 5 (VD, 1,0đ) thuộc Phần I. Đọc hiểu (4,0đ); và Câu 6 (VD, 6,0đ) thuộc Phần II. Viết (viết bài văn nghị luận xã hội hoặc bài văn nghị luận văn học).",
      "Hướng dẫn chấm Câu 6 (Phần II. Viết — 6,0đ) bắt buộc phân rã rõ biểu điểm tích hợp: Nhận biết 3,0đ (30%) – Thông hiểu 1,0đ (10%) – Vận dụng 2,0đ (20%), đảm bảo toàn đề đạt chuẩn 40% NB – 30% TH – 30% VD.",
    ],
    scoringSummaryNote:
      "Tự luận 100% (10,0đ): Phần I. Đọc hiểu 4,0đ (5 câu: 2 NB 1,0đ, 2 TH 2,0đ, 1 VD 1,0đ) + Phần II. Viết 6,0đ (30% NB – 10% TH – 20% VD). Tổng: 40% NB – 30% TH – 30% VD.",
  },

  // =========================================================================
  // 63. SỞ GD&ĐT HƯNG YÊN — TIẾNG ANH LỚP 12 — CUỐI HK1 (PHỤ LỤC 3 • 2026–2027)
  // =========================================================================
  {
    id: "prov_hy_2026_anh12_ck1",
    optionLabel:
      "[THPT • Sở GD Hưng Yên 2026-2027] Cuối HK1 - Tiếng Anh 12 (Phụ lục 3 • 32 câu = 8,0đ + 2,0đ Speaking)",
    provinceShort: "Tỉnh Hưng Yên",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HƯNG YÊN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TIẾNG ANH 12 (PHỤ LỤC 3)",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Tiếng Anh",
    durationMinutes: 60,
    legalBasis:
      "Phụ lục 3 – Khung Ma trận chuẩn Sở GD&ĐT Hưng Yên năm học 2026–2027 (Bài thi chung 32 câu = 8,0đ [80%] + Speaking tại cơ sở giáo dục 2,0đ [20%] = 10,0đ • Phạm vi Unit 1–5)",
    totalQuestionsText:
      "32 câu bài thi chung = 8,0 điểm (24 TN + 8 Tự luận × 0,25đ) + 2,0 điểm Speaking tại trường = 10,0 điểm",
    levelRatioText:
      "Bài thi chung 8,0đ (80%): 12 NB (30%) – 10 TH (25%) – 10 VD (25%) | + Speaking tại trường: 2,0đ (20%)",
    hasMC: true,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Thang điểm đặc thù Sở GD&ĐT Hưng Yên: Bài kiểm tra chung 60 phút gồm ĐÚNG 32 câu × 0,25đ = 8,0 điểm (80%) [24 câu Trắc nghiệm: Listening 8, Reading 8, Use of Language 8 + 8 câu Tự luận Writing] cộng thêm 2,0 điểm (20%) kỹ năng Speaking do cơ sở giáo dục tổ chức = 10,0 điểm.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Trắc nghiệm (24 câu)",
        fullLabel:
          "Trắc nghiệm (Listening 8 câu + Reading 8 câu + Use of Language 8 câu = 24 câu)",
        questionCount: 24,
        itemCount: 24,
        points: 6.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "12 NB, 10 TH, 2 VD (60% / 6,0đ)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận Writing (8 câu)",
        fullLabel:
          "III. Writing — Tự luận (4 câu Rewrite + 4 câu Sentence building = 8 câu)",
        questionCount: 8,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "0,25đ/câu",
        breakdownText: "0 NB, 0 TH, 8 VD (20% / 2,0đ)",
      },
    ],
    units: [
      {
        id: "hy12_anh_listen_1",
        chapterOrder: 1,
        chapterTitle: "I. Listening (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Dạng 1: Listen and decide TRUE or FALSE (Nghe và xác định Đúng/Sai — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: { nb: "2 (5%)", th: "2 (5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Listening Part 1 (Listen and decide TRUE or FALSE): 2 NB (5%) + 2 TH (5%).",
        specNB:
          "Nghe nhận diện thông tin cụ thể trong đoạn hội thoại/bài nói thuộc các chủ đề Unit 1–5 Tiếng Anh 12 (2 câu TRUE/FALSE).",
        specTH:
          "Nghe hiểu ý chính, thái độ người nói hoặc thông tin diễn đạt tương đương (paraphrase) để xác định TRUE/FALSE (2 câu).",
      },
      {
        id: "hy12_anh_listen_2",
        chapterOrder: 1,
        chapterTitle: "I. Listening (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Dạng 2: Listen and choose the correct answer (Nghe chọn đáp án A, B, C, D — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: { nb: "3 (7,5%)", th: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Listening Part 2 (Listen and choose the correct answer): 3 NB (7,5%) + 1 TH (2,5%).",
        specNB:
          "Nghe xác định chi tiết rõ ràng (số liệu, sự kiện, nhân vật, mục đích) trong bài nghe về chủ đề Unit 1–5 (3 câu Multiple Choice).",
        specTH:
          "Nghe hiểu quan hệ nguyên nhân – kết quả hoặc suy luận thông điệp chính của bài nghe (1 câu Multiple Choice).",
      },
      {
        id: "hy12_anh_read_1",
        chapterOrder: 2,
        chapterTitle: "II. Reading (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Dạng 1: Fill in the gaps of an advertisement / announcement / leaflet (Điền từ vào quảng cáo/thông báo/tờ rơi — 3 câu)",
        percentText: "7,5% (3 câu)",
        pointsText: "0,75đ",
        mc: { nb: "2 (5%)", th: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Reading Part 1 (Advertisement / announcement / leaflet cloze): 2 NB (5%) + 1 TH (2,5%).",
        specNB:
          "Nhận biết từ loại, mạo từ, giới từ, liên từ hoặc từ vựng thông dụng trong văn bản quảng cáo/thông báo/tờ rơi (2 câu).",
        specTH:
          "Hiểu ngữ cảnh của văn bản thông báo/quảng cáo/tờ rơi để chọn cấu trúc ngữ pháp hoặc cụm từ cố định (collocation) phù hợp (1 câu).",
      },
      {
        id: "hy12_anh_read_2",
        chapterOrder: 2,
        chapterTitle: "II. Reading (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Dạng 2: Read the passage and choose the best answer (Đọc hiểu đoạn văn — 5 câu)",
        percentText: "12,5% (5 câu)",
        pointsText: "1,25đ",
        mc: { nb: "1 (2,5%)", th: "3 (7,5%)", vd: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Reading Part 2 (Read the passage and choose the best answer): 1 NB (2,5%) + 3 TH (7,5%) + 1 VD (2,5%).",
        specNB:
          "Tìm kiếm thông tin chi tiết được nêu trực tiếp trong đoạn văn học thuật/đời sống thuộc chủ đề Unit 1–5 (1 câu).",
        specTH:
          "Hiểu ý chính đoạn văn, từ đồng nghĩa/trái nghĩa trong ngữ cảnh, đại từ quy chiếu hoặc nhận diện chi tiết TRUE/NOT TRUE (3 câu).",
        specVD:
          "Suy luận ý hàm ẩn, thái độ/quan điểm tác giả hoặc tổng hợp thông tin để chọn tiêu đề/kết luận phù hợp nhất (1 câu).",
      },
      {
        id: "hy12_anh_write_1",
        chapterOrder: 3,
        chapterTitle: "III. Writing (20% – 8 câu Tự luận – 2,00đ)",
        unitTitle:
          "Dạng 1: Rewrite sentences without changing meanings (Viết lại câu giữ nguyên nghĩa — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "4 (10%)" },
        boldEssay: true,
        competencyNote: "Writing Part 1 (Rewrite): 4 VD (10% – 1,00đ).",
        specVD:
          "Vận dụng kiến thức ngữ pháp trọng tâm Unit 1–5 Tiếng Anh 12 (quá khứ đơn/quá khứ tiếp diễn, hiện tại hoàn thành, mệnh đề quan hệ không xác định dùng which thay thế cả mệnh đề, câu ghép – câu phức, so sánh kép, đảo ngữ/cấu trúc tương đương) để viết lại câu giữ nguyên nghĩa (4 câu).",
      },
      {
        id: "hy12_anh_write_2",
        chapterOrder: 3,
        chapterTitle: "III. Writing (20% – 8 câu Tự luận – 2,00đ)",
        unitTitle:
          "Dạng 2: Use suggested words/phrases to make complete sentences (Viết câu hoàn chỉnh từ từ/cụm từ gợi ý — 4 câu)",
        percentText: "10,0% (4 câu)",
        pointsText: "1,00đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "4 (10%)" },
        boldEssay: true,
        competencyNote:
          "Writing Part 2 (Sentence building): 4 VD (10% – 1,00đ).",
        specVD:
          "Vận dụng từ vựng và cấu trúc ngữ pháp từ Bài 1 đến hết Bài 5 để chia động từ, bổ sung từ chức năng và kết hợp thành câu hoàn chỉnh đúng ngữ pháp, tự nhiên (4 câu).",
      },
      {
        id: "hy12_anh_lang",
        chapterOrder: 4,
        chapterTitle: "IV. Use of Language (20% – 8 câu TN – 2,00đ)",
        unitTitle:
          "Ngữ âm, Từ vựng, Ngữ pháp & Giao tiếp (Phạm vi từ Bài 1 đến hết Bài 5 — 8 câu)",
        percentText: "20,0% (8 câu)",
        pointsText: "2,00đ",
        mc: { nb: "4 (10%)", th: "3 (7,5%)", vd: "1 (2,5%)" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Use of Language: 4 NB (10%) + 3 TH (7,5%) + 1 VD (2,5%).",
        specNB:
          "Nhận biết phát âm, trọng âm, từ vựng chủ đề Unit 1–5 (Life stories, Multicultural world, Green living, Urbanisation, The world of work) và cấu trúc ngữ pháp cơ bản (4 câu).",
        specTH:
          "Vận dụng kiến thức về mạo từ, giới từ theo động từ (verbs with prepositions), mệnh đề quan hệ, thì động từ và câu ghép/câu phức trong ngữ cảnh (3 câu).",
        specVD:
          "Vận dụng kết hợp từ vựng nâng cao, thành ngữ/collocation hoặc cấu trúc ngữ pháp phức hợp giải quyết câu hỏi phân hóa (1 câu).",
      },
    ],
    selectionNotes: {
      title:
        "Cơ cấu điểm đặc thù Tiếng Anh 12 — Sở GD&ĐT Hưng Yên (8,0đ bài thi chung + 2,0đ Speaking)",
      items: [
        {
          symbol: "8,0đ (80%)",
          rule: "Bài kiểm tra chung của Sở GD&ĐT Hưng Yên (60 phút) gồm ĐÚNG 32 câu (0,25đ/câu): 24 câu Trắc nghiệm (I. Listening: 8 câu, II. Reading: 8 câu, IV. Use of Language: 8 câu) + 8 câu Tự luận (III. Writing: 4 câu Rewrite + 4 câu Sentence building). TUYỆT ĐỐI KHÔNG tự ý sinh thêm thành 40 câu.",
        },
        {
          symbol: "2,0đ (20%)",
          rule: "Điểm kiểm tra kỹ năng Speaking do các cơ sở giáo dục THPT tự tổ chức riêng tại trường (tối đa 2,0 điểm). Tổng điểm kiểm tra cuối HK1 = 8,0đ (bài thi chung) + 2,0đ (Speaking) = 10,0 điểm.",
        },
        {
          symbol: "Unit 1–5",
          rule: "Phạm vi kiến thức chuẩn chương trình Tiếng Anh lớp 12 GDPT 2018 (bộ SGK thống nhất) từ Bài 1 (Unit 1) đến hết Bài 5 (Unit 5).",
        },
      ],
    },
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText:
          "Listening 5 câu + Reading 3 câu + Use of Language 4 câu = 12 câu TN",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText:
          "Listening 3 câu + Reading 4 câu + Use of Language 3 câu = 10 câu TN",
        pointsText: "2,50đ",
        percentText: "25%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText:
          "Reading 1 câu + Use of Language 1 câu + Writing 8 câu TL = 10 câu",
        pointsText: "2,50đ",
        percentText: "25%",
      },
      {
        levelLabel: "Tổng bài thi chung (Sở)",
        detailText:
          "ĐÚNG 32 câu × 0,25đ (24 câu TN + 8 câu Tự luận Writing) — Thời gian: 60 phút",
        pointsText: "8,00đ",
        percentText: "80%",
      },
      {
        levelLabel: "Kỹ năng Speaking (Trường)",
        detailText:
          "Điểm kiểm tra kỹ năng Nói do cơ sở giáo dục tổ chức riêng theo khung Sở GD&ĐT",
        pointsText: "2,00đ",
        percentText: "20%",
      },
      {
        levelLabel: "Tổng điểm môn học",
        detailText:
          "Bài thi chung (8,0đ – 32 câu) + Speaking tại trường (2,0đ)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "TUYỆT ĐỐI CHỈ SINH ĐÚNG 32 CÂU (TỔNG 8,0 ĐIỂM = 32 × 0,25đ) CHO BÀI KIỂM TRA CHUNG 60 PHÚT CỦA SỞ GD&ĐT HƯNG YÊN — KHÔNG TỰ Ý SINH THÊM THÀNH 40 CÂU. (2,0 điểm Speaking do cơ sở giáo dục tự tổ chức riêng, chỉ ghi chú thích ở phần tổng kết, KHÔNG tạo câu hỏi Speaking làm tăng số câu).",
      "Mảng tf và sa ĐỂ RỖNG []. Phạm vi kiến thức: Chương trình Tiếng Anh lớp 12 GDPT 2018 (bộ SGK thống nhất) từ Unit 1 đến hết Unit 5.",
      "Mảng mc gồm ĐÚNG 24 câu Trắc nghiệm (0,25đ/câu = 6,0đ) sắp xếp đúng thứ tự 3 phần: (1) I. LISTENING (Câu 1–8): Câu 1–4 là Dạng 1 Listen and decide TRUE or FALSE (2 NB, 2 TH; options = [\"True\", \"False\"], ghi rõ [AUDIO SCRIPT - PART 1] ngay trong stem Câu 1 để giáo viên sử dụng), Câu 5–8 là Dạng 2 Listen and choose the correct answer 4 phương án (3 NB, 1 TH; ghi rõ [AUDIO SCRIPT - PART 2] trong stem Câu 5); (2) II. READING (Câu 9–16): Câu 9–11 là Dạng 1 Fill in the gaps of an advertisement/announcement/leaflet (2 NB, 1 TH; chèn đầy đủ văn bản quảng cáo/thông báo/tờ rơi có chỗ trống (9), (10), (11) trong stem Câu 9), Câu 12–16 là Dạng 2 Read the passage and choose the best answer (1 NB, 3 TH, 1 VD; chèn đầy đủ bài đọc hiểu trong stem Câu 12); (3) IV. USE OF LANGUAGE (Câu 17–24): 4 NB, 3 TH, 1 VD về ngữ âm, từ vựng, ngữ pháp, giao tiếp Unit 1–5.",
      "Mảng essay gồm ĐÚNG 8 câu Tự luận III. WRITING (mỗi câu points = 0.25, tổng 2,0đ, tất cả mức VD): 4 câu đầu (Câu 25–28) là Dạng 1 Rewrite sentences without changing meanings và 4 câu sau (Câu 29–32) là Dạng 2 Use suggested words/phrases to make complete sentences.",
      "Tổng toàn bài thi chung phải khớp chính xác: 12 NB (30%) – 10 TH (25%) – 10 VD (25%) = 32 câu = 8,0 điểm (+ 2,0 điểm Speaking tại cơ sở giáo dục = 10,0 điểm).",
    ],
    scoringSummaryNote:
      "Bài thi chung (60 phút): ĐÚNG 32 câu × 0,25đ = 8,0đ (80%: 24 TN [Listening 8, Reading 8, Use of Language 8] + 8 TL [Writing]; tỉ lệ 12 NB – 10 TH – 10 VD) + Speaking tại trường: 2,0đ (20%) = 10,0 điểm.",
  },
];
