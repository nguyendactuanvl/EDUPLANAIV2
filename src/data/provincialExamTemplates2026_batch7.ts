// ============================================================================
// ĐỢT 7: MẪU 21 & 22 — SỞ GD&ĐT TỈNH QUẢNG TRỊ (TOÁN 9 & TOÁN 12 - 2026–2027)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–6
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH7: ProvincialExamTemplate[] = [
  // =========================================================================
  // 21. SỞ GD&ĐT TỈNH QUẢNG TRỊ — TOÁN 9 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_qt_2026_toan9_ck1",
    optionLabel:
      "[Sở GD Quảng Trị 2026-2027] Cuối HK1 - Toán 9 (TNKQ + Tự luận: 90 phút)",
    provinceShort: "Tỉnh Quảng Trị",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH QUẢNG TRỊ",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Hội đồng bộ môn Toán THCS – Sở GD&ĐT tỉnh Quảng Trị (90 phút | 40% NB – 30% TH – 20% VD – 10% VDC)",
    totalQuestionsText:
      "21 câu (16 TNKQ: TN1–TN16 [4,0đ] + 5 Tự luận: Câu 17–Câu 21 [6,0đ]) = 10,0 điểm",
    levelRatioText:
      "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 20% Vận dụng (2,0đ) – 10% Vận dụng cao (1,0đ) | Chung: 70% NB+TH, 30% VD+VDC",
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Không có dạng thức Đúng – Sai và Trả lời ngắn; gồm 16 câu TNKQ Nhiều lựa chọn (4,0đ) và 5 câu Tự luận (6,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ (16 câu: TN1–TN16)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN NHIỀU LỰA CHỌN (4,0 điểm)",
        questionCount: 16,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "16 NB (TN1 – TN16: 100% Nhận biết)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (5 bài: Câu 17–21)",
        fullLabel: "PHẦN II. TỰ LUẬN (6,0 điểm)",
        questionCount: 5,
        itemCount: 5,
        points: 6.0,
        pointPerItemText:
          "Câu 17 (1,25đ); Câu 18 (1,25đ); Câu 19 (1,5đ); Câu 20 (1,0đ); Câu 21 (1,0đ)",
        breakdownText: "3,0đ Thông hiểu + 2,0đ Vận dụng + 1,0đ Vận dụng cao",
      },
    ],
    units: [
      {
        id: "qt9_1_1",
        chapterOrder: 1,
        chapterTitle: "1. Phương trình và hệ phương trình (15% – 1,50đ)",
        unitTitle: "Phương trình quy về phương trình bậc nhất một ẩn",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "Câu 18a (0,5đ)" },
        boldEssay: true,
        specVD:
          "Giải phương trình tích hoặc phương trình chứa ẩn ở mẫu quy về phương trình bậc nhất một ẩn (Câu 18a – 0,5đ).",
      },
      {
        id: "qt9_1_2",
        chapterOrder: 1,
        chapterTitle: "1. Phương trình và hệ phương trình (15% – 1,50đ)",
        unitTitle: "Phương trình và hệ phương trình bậc nhất hai ẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "TN1 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 17a (0,75đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm phương trình bậc nhất hai ẩn, hệ hai phương trình bậc nhất hai ẩn và nghiệm của hệ (TN1).",
        specTH:
          "Tính được nghiệm của hệ hai phương trình bậc nhất hai ẩn (Câu 17a – 0,75đ).",
      },
      {
        id: "qt9_2_1",
        chapterOrder: 2,
        chapterTitle: "2. Bất phương trình bậc nhất một ẩn (7,5% – 0,75đ)",
        unitTitle: "Bất đẳng thức. Bất phương trình bậc nhất một ẩn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN2 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 17b (0,5đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết thứ tự trên tập hợp số thực, bất đẳng thức, khái niệm và nghiệm của bất phương trình bậc nhất một ẩn (TN2).",
        specTH:
          "Vận dụng tính chất cơ bản của bất đẳng thức (bắc cầu, liên hệ thứ tự với phép cộng và phép nhân) (Câu 17b – 0,5đ).",
      },
      {
        id: "qt9_3_1",
        chapterOrder: 3,
        chapterTitle: "3. Căn thức (17,5% – 1,75đ)",
        unitTitle: "Căn bậc hai của số thực không âm và căn thức bậc hai",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "TN3, TN4 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { vd: "Câu 18b (0,75đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết căn bậc hai của số thực không âm và điều kiện xác định của căn thức bậc hai (TN3, TN4).",
        specVD:
          "Thực hiện các phép biến đổi đơn giản căn bậc hai/căn thức bậc hai và trục căn thức ở mẫu (Câu 18b – 0,75đ).",
      },
      {
        id: "qt9_3_2",
        chapterOrder: 3,
        chapterTitle: "3. Căn thức (17,5% – 1,75đ)",
        unitTitle: "Căn bậc ba của một số thực và căn thức bậc ba",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "TN5, TN6 (0,5đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khái niệm căn bậc ba của một số thực và căn thức bậc ba (TN5, TN6).",
      },
      {
        id: "qt9_4_1",
        chapterOrder: 4,
        chapterTitle: "4. Hệ thức lượng trong tam giác vuông (27,5% – 2,75đ)",
        unitTitle:
          "Tỉ số lượng giác của góc nhọn. Một số hệ thức về cạnh và góc trong tam giác vuông",
        percentText: "27,5%",
        pointsText: "2,75đ",
        mc: { nb: "TN7, TN8, TN9, TN10, TN11 (1,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "Câu 19a (0,75đ)", vd: "Câu 19b (0,75đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết các tỉ số lượng giác $\\sin, \\cos, \\tan, \\cot$ của góc nhọn và hệ thức cơ bản trong tam giác vuông (TN7–TN11).",
        specTH:
          "Vận dụng tỉ số lượng giác góc đặc biệt $30^\\circ, 45^\\circ, 60^\\circ$, quan hệ hai góc phụ nhau và hệ thức cạnh–góc để tính toán (Câu 19a – 0,75đ).",
        specVD:
          "Giải quyết bài toán thực tiễn gắn với tỉ số lượng giác hoặc giải tam giác vuông (Câu 19b – 0,75đ).",
      },
      {
        id: "qt9_5_1",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (32,5% – 3,25đ)",
        unitTitle: "Đường tròn. Vị trí tương đối của hai đường tròn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN12, TN13, TN14 (0,75đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết tâm đối xứng, trục đối xứng của đường tròn và vị trí tương đối của hai đường tròn (TN12, TN13, TN14).",
      },
      {
        id: "qt9_5_2",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (32,5% – 3,25đ)",
        unitTitle:
          "Vị trí tương đối của đường thẳng và đường tròn. Tiếp tuyến của đường tròn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "Câu 20 (1,0đ)" },
        boldEssay: true,
        specTH:
          "Vận dụng ba vị trí tương đối giữa đường thẳng và đường tròn, dấu hiệu nhận biết tiếp tuyến và tính chất hai tiếp tuyến cắt nhau (Câu 20 – 1,0đ).",
      },
      {
        id: "qt9_5_3",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (32,5% – 3,25đ)",
        unitTitle:
          "Đường tròn, cung và dây; góc ở tâm, số đo cung; độ dài cung tròn, diện tích hình quạt, hình vành khuyên",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "TN15, TN16 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { vd: "Câu 21 [VDC] (1,0đ)" },
        boldEssay: true,
        competencyNote: "Câu 21 (1,0đ): Mức độ Vận dụng cao (bài toán thực tiễn phức hợp về đường tròn/hình quạt/hình viên phân).",
        specNB:
          "Nhận biết dây, cung, góc ở tâm và số đo cung bị chắn (TN15, TN16).",
        specVD:
          "[Vận dụng cao] Giải bài toán thực tiễn phức hợp liên quan đến đường tròn, cung tròn, diện tích hình quạt hoặc hình viên phân (Câu 21 – 1,0đ).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết",
        detailText: "16 câu TNKQ (TN1–TN16 × 0,25đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu",
        detailText:
          "Tự luận: Câu 17a (0,75đ) + Câu 17b (0,5đ) + Câu 19a (0,75đ) + Câu 20 (1,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText:
          "Tự luận: Câu 18a (0,5đ) + Câu 18b (0,75đ) + Câu 19b (0,75đ)",
        pointsText: "2,0đ",
        percentText: "20%",
      },
      {
        levelLabel: "Vận dụng cao",
        detailText: "Tự luận: Câu 21 (bài toán thực tiễn phức hợp về đường tròn/hình quạt/hình viên phân)",
        pointsText: "1,0đ",
        percentText: "10%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "21 câu (16 TNKQ + 5 Tự luận) | Chung: 70% NB+TH, 30% VD+VDC",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt khung Ma trận Toán 9 Cuối HK1 Sở GD&ĐT tỉnh Quảng Trị (90 phút): KHÔNG sinh Phần Đúng – Sai (tf = []) và KHÔNG sinh Phần Trả lời ngắn (sa = []).",
      "Phần I (mc): ĐÚNG 16 câu TNKQ Nhiều lựa chọn với codeLabel từ 'TN1' đến 'TN16' (100% mức Nhận biết): TN1 (PT/HPT bậc nhất hai ẩn), TN2 (BĐT/BPT bậc nhất 1 ẩn), TN3–TN4 (Căn bậc hai & căn thức bậc hai), TN5–TN6 (Căn bậc ba & căn thức bậc ba), TN7–TN11 (Tỉ số lượng giác & hệ thức lượng trong tam giác vuông), TN12–TN14 (Đường tròn, tâm/trục đối xứng, vị trí tương đối 2 đường tròn), TN15–TN16 (Góc ở tâm, cung và dây).",
      "Phần II (essay): Trả về ĐÚNG 5 phần tử trong mảng essay tương ứng đúng Câu 17 đến Câu 21 (tổng 6,0 điểm) với codeLabel và points chính xác:\n  (1) codeLabel: 'Câu 17 (17a–17b)', points: 1.25 — 17a (TH, 0,75đ: giải hệ hai PT bậc nhất hai ẩn); 17b (TH, 0,50đ: tính chất cơ bản của bất đẳng thức).\n  (2) codeLabel: 'Câu 18 (18a–18b)', points: 1.25 — 18a (VD, 0,50đ: giải PT tích hoặc PT chứa ẩn ở mẫu quy về bậc nhất); 18b (VD, 0,75đ: biến đổi đơn giản căn bậc hai/căn thức bậc hai, trục căn thức ở mẫu).\n  (3) codeLabel: 'Câu 19 (19a–19b)', points: 1.5 — 19a (TH, 0,75đ: góc đặc biệt 30°, 45°, 60°, hai góc phụ nhau, hệ thức cạnh–góc); 19b (VD, 0,75đ: bài toán thực tiễn gắn với tỉ số lượng giác/giải tam giác vuông).\n  (4) codeLabel: 'Câu 20', points: 1.0 — TH: hình học chứng minh/tính toán về ba vị trí tương đối giữa đường thẳng và đường tròn, dấu hiệu nhận biết tiếp tuyến và tính chất hai tiếp tuyến cắt nhau.\n  (5) codeLabel: 'Câu 21', points: 1.0 — VẬN DỤNG CAO (level: 'VD'): bài toán thực tiễn phức hợp liên quan đến đường tròn, cung tròn, diện tích hình quạt hoặc hình viên phân.",
    ],
    scoringSummaryNote:
      "TNKQ (16 câu TN1–TN16): 0,25đ/câu = 4,0đ (40% NB) | Tự luận (Câu 17–21): 6,0đ (3,0đ TH + 2,0đ VD + 1,0đ VDC). Chung: 70% NB+TH, 30% VD+VDC.",
  },

  // =========================================================================
  // 22. SỞ GD&ĐT TỈNH QUẢNG TRỊ — TOÁN 12 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_qt_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Quảng Trị 2026-2027] Cuối HK1 - Toán 12 (100% TNKQ - 3 dạng thức: 90 phút)",
    provinceShort: "Tỉnh Quảng Trị",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH QUẢNG TRỊ",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Hội đồng chuyên môn Toán – Sở GD&ĐT tỉnh Quảng Trị (100% TNKQ – 3 dạng thức – 34 lệnh hỏi – 90 phút)",
    totalQuestionsText:
      "34 lệnh hỏi / 10,0 điểm: 12 câu DT1 (3,0đ) + 4 câu DT2 [16 ý] (4,0đ) + 6 câu DT3 (3,0đ)",
    levelRatioText:
      "40% Biết (16 lệnh – 4,0đ) – 30% Hiểu (12 lệnh – 3,0đ) – 30% Vận dụng (6 lệnh [gồm 2 VDC] – 3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule:
      "DT2 (Đúng – Sai) gồm 4 câu / 16 ý, CHẤM 0,25 điểm cho mỗi ý đúng (mỗi câu tối đa 1,0đ, tổng 4,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "DT1: 12 câu NLC",
        fullLabel: "PHẦN I (DẠNG THỨC 1). TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "9 Biết (1–9) + 3 Hiểu (10–12)",
      },
      {
        key: "tf",
        shortLabel: "DT2: 4 câu Đ/S (16 ý)",
        fullLabel: "PHẦN II (DẠNG THỨC 2). TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "0,25 điểm / ý (mỗi câu 1,0đ)",
        breakdownText: "7 Biết + 9 Hiểu (Câu 1 & Câu 4 liên bài)",
        scoringRule: "0,25 điểm / ý đúng (1,0đ / câu)",
      },
      {
        key: "sa",
        shortLabel: "DT3: 6 câu TLN",
        fullLabel: "PHẦN III (DẠNG THỨC 3). TRẮC NGHIỆM TRẢ LỜI NGẮN (3,0 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "4 VD (Câu 1–4) + 2 VDC (Câu 5, Câu 6)",
      },
    ],
    units: [
      // TT 1 – Chương I (30% – 3,0đ)
      {
        id: "qt12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (30% – 3,0đ)",
        unitTitle: "Tính đơn điệu và cực trị của hàm số",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "DT1: 1, 2 (0,5đ)" },
        tf: { nb: "DT2: 1a, 1b (0,5đ)" },
        sa: {},
        essay: {},
        competencyNote:
          "Câu 1 Đ/S liên bài Chương I: 1a, 1b thuộc Đơn điệu/Cực trị (Biết); 1c, 1d thuộc GTLN/GTNN (Hiểu).",
        specNB:
          "Nhận biết tính đồng biến, nghịch biến và điểm/giá trị cực trị của hàm số từ bảng biến thiên hoặc đồ thị (DT1: 1, 2; DT2: 1a, 1b).",
      },
      {
        id: "qt12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (30% – 3,0đ)",
        unitTitle: "Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: { th: "DT2: 1c, 1d (0,5đ)" },
        sa: {},
        essay: {},
        competencyNote: "Tiếp nối Câu 1 Đ/S (1c, 1d mức Hiểu).",
        specTH:
          "Xác định GTLN, GTNN của hàm số trên đoạn $[a; b]$ hoặc khoảng cho trước (DT2: 1c, 1d).",
      },
      {
        id: "qt12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (30% – 3,0đ)",
        unitTitle:
          "Khảo sát và vẽ đồ thị của hàm số (bao gồm Các đường tiệm cận của đồ thị hàm số)",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "DT1: 3, 4 (0,5đ)" },
        tf: {},
        sa: { vd: "DT3: 1 (0,5đ)" },
        essay: {},
        specNB:
          "Nhận biết đường tiệm cận đứng, ngang, xiên và hình dạng đồ thị hàm số bậc ba/phân thức (DT1: 3, 4).",
        specVD:
          "Vận dụng kết quả khảo sát đồ thị hàm số và đường tiệm cận giải bài toán tham số/hình học tọa độ liên quan (DT3: 1).",
      },
      {
        id: "qt12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số (30% – 3,0đ)",
        unitTitle:
          "Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: {},
        sa: { vd: "DT3: 2 (0,5đ)" },
        essay: {},
        specVD:
          "Thiết lập hàm số mô hình hóa và tìm giá trị tối ưu (doanh thu, chi phí, thể tích, khoảng cách) trong bài toán thực tiễn (DT3: 2).",
      },
      // TT 2 – Chương II (50% – 5,0đ)
      {
        id: "qt12_2_1",
        chapterOrder: 2,
        chapterTitle:
          "2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ)",
        unitTitle: "Vectơ trong không gian",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "DT1: 5, 6, 7, 8, 9 (1,25đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết khái niệm vectơ trong không gian, quy tắc ba điểm, quy tắc hình hộp, tích vô hướng và góc giữa hai vectơ (DT1: 5–9).",
      },
      {
        id: "qt12_2_2",
        chapterOrder: 2,
        chapterTitle:
          "2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ)",
        unitTitle: "Hệ trục tọa độ trong không gian",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { th: "DT1: 10 (0,25đ)" },
        tf: { nb: "DT2: 2a, 2b (0,5đ)", th: "DT2: 2c, 2d (0,5đ)" },
        sa: { vd: "DT3: 5 [VDC] (0,5đ)" },
        essay: {},
        competencyNote: "DT3 Câu 5 đạt mức Vận dụng cao (VDC).",
        specNB:
          "Nhận biết tọa độ điểm, vectơ đơn vị $\\vec{i}, \\vec{j}, \\vec{k}$ và hình chiếu vuông góc trên các trục/mặt phẳng tọa độ (DT2: 2a, 2b).",
        specTH:
          "Xác định tọa độ đỉnh hình hộp/hình chóp hoặc tọa độ đối tượng khi gắn hệ trục $Oxyz$ (DT1: 10; DT2: 2c, 2d).",
        specVD:
          "[Vận dụng cao] Giải bài toán định vị không gian 3D hoặc cực trị tọa độ phức hợp trong $Oxyz$ (DT3: 5).",
      },
      {
        id: "qt12_2_3",
        chapterOrder: 2,
        chapterTitle:
          "2. Vectơ và hệ trục tọa độ trong không gian (50% – 5,0đ)",
        unitTitle: "Biểu thức tọa độ của phép toán vectơ",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: { nb: "DT2: 3a, 3b (0,5đ)", th: "DT2: 3c, 3d (0,5đ)" },
        sa: { vd: "DT3: 3 (VD) + 6 [VDC] (1,0đ)" },
        essay: {},
        competencyNote: "DT3 Câu 3 (VD) và DT3 Câu 6 (Vận dụng cao - VDC).",
        specNB:
          "Nhận biết biểu thức tọa độ tổng/hiệu hai vectơ, tích số với vectơ, trung điểm và trọng tâm (DT2: 3a, 3b).",
        specTH:
          "Tính độ dài vectơ, tích vô hướng và góc giữa hai vectơ bằng tọa độ (DT2: 3c, 3d).",
        specVD:
          "Vận dụng biểu thức tọa độ giải bài toán không gian thực tiễn (DT3: 3 – VD) và bài toán cực trị độ dài/tích vô hướng mức Vận dụng cao (DT3: 6 – VDC).",
      },
      // TT 3 – Chương III (20% – 2,0đ)
      {
        id: "qt12_3_1",
        chapterOrder: 3,
        chapterTitle:
          "3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (20% – 2,0đ)",
        unitTitle: "Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { th: "DT1: 11 (0,25đ)" },
        tf: { nb: "DT2: 4a (0,25đ)", th: "DT2: 4b (0,25đ)" },
        sa: {},
        essay: {},
        competencyNote:
          "Câu 4 Đ/S liên bài Chương III: 4a, 4b thuộc Khoảng biến thiên/Tứ phân vị; 4c, 4d thuộc Phương sai/Độ lệch chuẩn.",
        specNB:
          "Nhận biết công thức và ý nghĩa khoảng biến thiên $R$ của mẫu số liệu ghép nhóm (DT2: 4a).",
        specTH:
          "Tính khoảng biến thiên, các tứ phân vị và khoảng tứ phân vị $\\Delta_Q$ của mẫu số liệu ghép nhóm (DT1: 11; DT2: 4b).",
      },
      {
        id: "qt12_3_2",
        chapterOrder: 3,
        chapterTitle:
          "3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (20% – 2,0đ)",
        unitTitle: "Phương sai và độ lệch chuẩn",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { th: "DT1: 12 (0,25đ)" },
        tf: { th: "DT2: 4c, 4d (0,5đ)" },
        sa: { vd: "DT3: 4 (0,5đ)" },
        essay: {},
        competencyNote: "Tiếp nối Câu 4 Đ/S (4c, 4d mức Hiểu).",
        specTH:
          "Tính phương sai $s^2$ và độ lệch chuẩn $s$ từ bảng tần số ghép nhóm (DT1: 12; DT2: 4c, 4d).",
        specVD:
          "Vận dụng phương sai và độ lệch chuẩn phân tích, so sánh mức độ phân tán số liệu thực tiễn (DT3: 4).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Biết",
        detailText:
          "16 lệnh: 9 câu DT1 (1–9 × 0,25đ = 2,25đ) + 7 ý DT2 (1a, 1b, 2a, 2b, 3a, 3b, 4a × 0,25đ = 1,75đ)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Hiểu",
        detailText:
          "12 lệnh: 3 câu DT1 (10–12 × 0,25đ = 0,75đ) + 9 ý DT2 (1c, 1d, 2c, 2d, 3c, 3d, 4b, 4c, 4d × 0,25đ = 2,25đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng (gồm 2 VDC)",
        detailText:
          "6 lệnh DT3: Câu 1–4 (VD: 2,0đ) + Câu 5, Câu 6 (VDC: 1,0đ)",
        pointsText: "3,0đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh (22 câu: 12 DT1 + 4 DT2 [16 ý] + 6 DT3) – 100% TNKQ",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (KHÔNG có Tự luận, essay = []): 12 câu DT1 (0,25đ/câu = 3,0đ), 4 câu DT2 Đúng – Sai (16 ý × 0,25đ/ý = 4,0đ), 6 câu DT3 Trả lời ngắn (0,50đ/câu = 3,0đ).",
      "Phần I (mc): ĐÚNG 12 câu với codeLabel từ 'DT1-1' đến 'DT1-12': Câu 1–2 (Đơn điệu & cực trị, NB), Câu 3–4 (Khảo sát đồ thị & tiệm cận, NB), Câu 5–9 (Vectơ trong không gian, NB), Câu 10 (Hệ trục Oxyz, TH), Câu 11 (Khoảng biến thiên/tứ phân vị ghép nhóm, TH), Câu 12 (Phương sai/độ lệch chuẩn ghép nhóm, TH).",
      "Phần II (tf): ĐÚNG 4 câu với codeLabel 'Câu 1', 'Câu 2', 'Câu 3', 'Câu 4' (tất cả 16 ý chỉ ở mức NB hoặc TH, KHÔNG ra VD ở Phần II) và BẮT BUỘC giữ liên kết liên bài:\n  - Câu 1 (Chương I): ý 1a, 1b thuộc Tính đơn điệu & cực trị (NB); ý 1c, 1d thuộc GTLN & GTNN trên đoạn (TH) trong cùng một ngữ cảnh hàm số.\n  - Câu 2 (Chương II): Hệ trục tọa độ Oxyz — 2a, 2b (NB); 2c, 2d (TH).\n  - Câu 3 (Chương II): Biểu thức tọa độ phép toán vectơ — 3a, 3b (NB); 3c, 3d (TH).\n  - Câu 4 (Chương III): Mẫu số liệu ghép nhóm cùng một bảng số liệu — 4a (Khoảng biến thiên, NB), 4b (Khoảng tứ phân vị, TH); 4c, 4d (Phương sai & Độ lệch chuẩn, TH).",
      "Phần III (sa): ĐÚNG 6 câu với codeLabel 'Câu 1' đến 'Câu 6' (đáp án tối đa 4 kí tự): Câu 1 (VD: Khảo sát đồ thị & tiệm cận), Câu 2 (VD: Ứng dụng đạo hàm thực tiễn), Câu 3 (VD: Biểu thức tọa độ vectơ), Câu 4 (VD: Phương sai & độ lệch chuẩn), Câu 5 (VẬN DỤNG CAO: Hệ trục tọa độ Oxyz phức hợp), Câu 6 (VẬN DỤNG CAO: Biểu thức tọa độ vectơ/cực trị không gian).",
    ],
    scoringSummaryNote:
      "DT1 (12 câu): 0,25đ/câu = 3,0đ | DT2 (4 câu / 16 ý): CHẤM RIÊNG 0,25đ/ý đúng (1,0đ/câu) = 4,0đ | DT3 (6 câu TLN, C5–C6 VDC): 0,50đ/câu = 3,0đ.",
  },
];
