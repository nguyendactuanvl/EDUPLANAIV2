// ============================================================================
// ĐỢT 4: MẪU 18 — TOÁN 9 CUỐI HK1 SỞ GD&ĐT TỈNH ĐỒNG THÁP (2026–2027)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1, 2 & 3
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH4: ProvincialExamTemplate[] = [
  // =========================================================================
  // 18. SỞ GD&ĐT TỈNH ĐỒNG THÁP — TOÁN 9 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_dt_2026_toan9_ck1",
    optionLabel:
      "[Sở GD Đồng Tháp 2026-2027] Cuối HK1 - Toán 9 (TNKQ + Tự luận: 90 phút)",
    provinceShort: "Tỉnh Đồng Tháp",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐỒNG THÁP",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận & Bản đặc tả Cuối HK1 Toán 9 – Sở GD&ĐT tỉnh Đồng Tháp (Đại số 65% – Hình học 35%)",
    totalQuestionsText:
      "12 câu TNKQ (TN1–TN12: 3,00đ) + 6 bài Tự luận (TL13–TL18, 13 ý/nhóm ý: 7,00đ) = 10,00 điểm",
    levelRatioText:
      "40% Nhận biết (4,00đ) – 30% Thông hiểu (3,00đ) – 30% Vận dụng (3,00đ) | Đại số 6,50đ (65%) – Hình học 3,50đ (35%)",
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule:
      "Không có dạng thức Đúng – Sai và Trả lời ngắn; gồm 12 câu TNKQ Nhiều lựa chọn (3,00đ) và 6 bài Tự luận TL13–TL18 (7,00đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ (12 câu: TN1–TN12)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN NHIỀU LỰA CHỌN (3,00 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 NB (TN1 – TN12: 100% Nhận biết)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (6 bài: TL13–TL18)",
        fullLabel: "PHẦN II. TỰ LUẬN (7,00 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 7.0,
        pointPerItemText:
          "TL13 (1,50đ); TL14 (1,50đ); TL15 (1,00đ); TL16 (0,75đ); TL17 (1,00đ); TL18 (1,25đ)",
        breakdownText:
          "2 ý NB (1,00đ: TL13a, 13b) | 5 ý/nhóm TH (3,00đ: TL13c, 14a-b, 15a, 16a, 17a) | 6 ý/nhóm VD (3,00đ: TL14c, 15b, 16b, 17b, 18a, 18b-c)",
      },
    ],
    units: [
      // A. PHẦN ĐẠI SỐ (6,50 điểm)
      {
        id: "dt9_1_1",
        chapterOrder: 1,
        chapterTitle: "Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn (1,50đ – 15%)",
        unitTitle:
          "Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn; nghiệm của phương trình, hệ phương trình",
        percentText: "10%",
        pointsText: "1,00đ",
        mc: { nb: "TN1, TN2 (0,50đ)" },
        tf: {},
        sa: {},
        essay: { nb: "TL13a (0,50đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm phương trình bậc nhất hai ẩn, hệ hai phương trình bậc nhất hai ẩn và nghiệm của hệ phương trình (TN1, TN2, TL13a).",
      },
      {
        id: "dt9_1_2",
        chapterOrder: 1,
        chapterTitle: "Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn (1,50đ – 15%)",
        unitTitle:
          "Giải hệ hai phương trình bậc nhất hai ẩn. Giải bài toán bằng cách lập hệ phương trình",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "TL15a (0,50đ)" },
        boldEssay: true,
        specTH:
          "Tính được nghiệm của hệ hai phương trình bậc nhất hai ẩn đơn giản đã cho bằng phương pháp thế hoặc cộng đại số (TL15a).",
      },
      {
        id: "dt9_2_1",
        chapterOrder: 2,
        chapterTitle: "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (1,75đ – 17,5%)",
        unitTitle: "Phương trình quy về phương trình bậc nhất một ẩn",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "TL15b (0,50đ)" },
        boldEssay: true,
        specVD:
          "Giải được phương trình tích có dạng $(a_1x + b_1)(a_2x + b_2) = 0$ (TL15b).",
      },
      {
        id: "dt9_2_2",
        chapterOrder: 2,
        chapterTitle: "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (1,75đ – 17,5%)",
        unitTitle: "Bất đẳng thức và các tính chất",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN3 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL13c (0,50đ)" },
        boldEssay: true,
        specNB: "Nhận biết bất đẳng thức (TN3).",
        specTH:
          "Mô tả và vận dụng tính chất cơ bản của bất đẳng thức: tính chất bắc cầu, liên hệ giữa thứ tự với phép cộng và phép nhân (TL13c).",
      },
      {
        id: "dt9_2_3",
        chapterOrder: 2,
        chapterTitle: "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (1,75đ – 17,5%)",
        unitTitle: "Bất phương trình bậc nhất một ẩn",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { nb: "TL13b (0,50đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết khái niệm và nghiệm của bất phương trình bậc nhất một ẩn (TL13b).",
      },
      {
        id: "dt9_3_1",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn bậc hai và căn bậc ba (3,25đ – 32,5%)",
        unitTitle: "Căn bậc hai và căn thức bậc hai",
        percentText: "15%",
        pointsText: "1,50đ",
        mc: { nb: "TN4, TN5 (0,50đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL14a, b (1,00đ)" },
        boldEssay: true,
        specNB:
          "Xác định căn bậc hai số học của số không âm và điều kiện để căn thức bậc hai có nghĩa (TN4, TN5).",
        specTH:
          "Tính giá trị biểu thức bằng cách đưa thừa số ra ngoài dấu căn, thu gọn các hạng tử hoặc sử dụng hằng đẳng thức $\\sqrt{A^2} = |A|$ (TL14a, b).",
      },
      {
        id: "dt9_3_2",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn bậc hai và căn bậc ba (3,25đ – 32,5%)",
        unitTitle: "Khai căn bậc hai với phép nhân và phép chia",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN6 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { vd: "TL14c (0,50đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết quy tắc khai căn bậc hai một tích các số không âm (TN6).",
        specVD:
          "Phối hợp phép nhân, phép chia, biến đổi mẫu chứa căn và dùng biểu thức liên hợp để tính giá trị biểu thức (TL14c).",
      },
      {
        id: "dt9_3_3",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn bậc hai và căn bậc ba (3,25đ – 32,5%)",
        unitTitle: "Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { th: "TL16a (0,50đ)", vd: "TL16b (0,25đ)" },
        boldEssay: true,
        specTH:
          "Với điều kiện xác định đã cho, biến đổi phân thức chứa căn về biểu thức gọn hơn (TL16a).",
        specVD:
          "Khai thác kết quả rút gọn, kiểm tra giá trị của biến thỏa điều kiện xác định rồi tính giá trị biểu thức (TL16b).",
      },
      {
        id: "dt9_3_4",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn bậc hai và căn bậc ba (3,25đ – 32,5%)",
        unitTitle: "Căn bậc ba và căn thức bậc ba",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "TN7 (0,25đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Xác định căn bậc ba của một số âm là lập phương của một số nguyên (TN7).",
      },
      // B. PHẦN HÌNH HỌC (3,50 điểm)
      {
        id: "dt9_4_1",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Hệ thức lượng trong tam giác vuông (1,50đ – 15%)",
        unitTitle: "Tỉ số lượng giác của góc nhọn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN8 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL17a (0,50đ)" },
        boldEssay: true,
        specNB:
          "Nhận biết giá trị lượng giác của góc nhọn đặc biệt $30^\\circ, 45^\\circ, 60^\\circ$ (TN8).",
        specTH:
          "Dùng giá trị lượng giác đã biết và hệ thức hai góc phụ nhau để tính giá trị biểu thức (TL17a).",
      },
      {
        id: "dt9_4_2",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Hệ thức lượng trong tam giác vuông (1,50đ – 15%)",
        unitTitle: "Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN9 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { vd: "TL17b (0,50đ)" },
        boldEssay: true,
        specNB:
          "Nhận ra hệ thức đúng giữa cạnh và góc nhọn trong tam giác vuông (TN9).",
        specVD:
          "Giải bài toán thực tế từ góc nhìn lên, góc nhìn xuống và chiều cao tòa nhà, tính khoảng cách hai chân công trình và chiều cao tháp (ghi rõ đơn vị, làm tròn đến $0{,}1\\text{ m}$) (TL17b).",
      },
      {
        id: "dt9_5_1",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (2,00đ – 20%)",
        unitTitle: "Mở đầu về đường tròn",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "TN10 (0,25đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "So sánh khoảng cách từ điểm đến tâm với bán kính để xác định vị trí điểm đối với đường tròn (TN10).",
      },
      {
        id: "dt9_5_2",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (2,00đ – 20%)",
        unitTitle: "Cung và dây của một đường tròn",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "TN11 (0,25đ)" },
        tf: {},
        sa: {},
        essay: {},
        specNB:
          "Nhận biết dây, đường kính và tính chất đường kính là dây dài nhất (dạng tìm phát biểu sai) (TN11).",
      },
      {
        id: "dt9_5_3",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (2,00đ – 20%)",
        unitTitle: "Độ dài cung tròn; diện tích hình quạt tròn và hình vành khuyên",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: {},
        tf: {},
        sa: {},
        essay: { vd: "TL18b, c (0,75đ)" },
        boldEssay: true,
        competencyNote:
          "Cùng hình vẽ và giả thiết với TL18a (hai tiếp tuyến cắt nhau tại điểm ngoài đường tròn).",
        specVD:
          "Khai thác tam giác vuông tạo bởi tâm, tiếp điểm và điểm ngoài để tính số đo góc ở tâm; dùng số đo góc và bán kính tính diện tích hình quạt giới hạn bởi hai bán kính và cung nhỏ (TL18b, c).",
      },
      {
        id: "dt9_5_4",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (2,00đ – 20%)",
        unitTitle: "Vị trí tương đối của đường thẳng và đường tròn; của hai đường tròn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "TN12 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { vd: "TL18a (0,50đ)" },
        boldEssay: true,
        competencyNote:
          "Cùng hình vẽ và giả thiết với TL18b, c.",
        specNB:
          "Nhận biết điều kiện tiếp xúc $d = R$ giữa đường thẳng và đường tròn (TN12).",
        specVD:
          "Dùng tính chất hai tiếp tuyến kẻ từ một điểm và hai bán kính bằng nhau để chứng minh vuông góc, song song (TL18a).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết",
        detailText:
          "12 câu TNKQ (TN1–TN12 × 0,25đ = 3,00đ) + 2 ý Tự luận (TL13a: 0,50đ + TL13b: 0,50đ = 1,00đ)",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu",
        detailText:
          "5 ý/nhóm ý Tự luận: TL13c (0,50đ) + TL14a, b (1,00đ) + TL15a (0,50đ) + TL16a (0,50đ) + TL17a (0,50đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText:
          "6 ý/nhóm ý Tự luận: TL14c (0,50đ) + TL15b (0,50đ) + TL16b (0,25đ) + TL17b (0,50đ) + TL18a (0,50đ) + TL18b, c (0,75đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "12 câu TNKQ (3,00đ) + 6 bài Tự luận [TL13–TL18, 13 ý/nhóm ý: 7,00đ] | Đại số 6,50đ (65%) – Hình học 3,50đ (35%)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt khung Ma trận & Đặc tả Cuối HK1 Toán 9 Sở GD&ĐT tỉnh Đồng Tháp (90 phút, Đại số 65% – Hình học 35%): KHÔNG sinh Phần Đúng – Sai (tf = []) và KHÔNG sinh Phần Trả lời ngắn (sa = []).",
      "Phần I (mc): ĐÚNG 12 câu TNKQ Nhiều lựa chọn (codeLabel từ 'TN1' đến 'TN12', 100% mức Nhận biết): TN1–TN2 (khái niệm PT, HPT bậc nhất hai ẩn & nghiệm); TN3 (nhận biết bất đẳng thức); TN4–TN5 (căn bậc hai số học & điều kiện căn thức có nghĩa); TN6 (quy tắc khai căn một tích); TN7 (căn bậc ba của số âm là lập phương số nguyên); TN8 (giá trị lượng giác góc đặc biệt); TN9 (hệ thức đúng cạnh–góc trong tam giác vuông); TN10 (vị trí điểm đối với đường tròn qua so sánh d và R); TN11 (dây, đường kính là dây dài nhất — dạng tìm phát biểu sai); TN12 (điều kiện tiếp xúc d = R).",
      "Phần II (essay): Trả về ĐÚNG 6 phần tử trong mảng essay tương ứng đúng 6 bài Tự luận TL13–TL18 (tổng 7,00 điểm), giữ đúng liên kết nội dung giữa các ý trong cùng 1 bài, với codeLabel và points chính xác:\n  (1) codeLabel: 'Bài 13 (TL13a, b, c)', points: 1.5 — 13a (NB, 0,50đ: nhận biết PT/HPT bậc nhất hai ẩn hoặc kiểm tra cặp số là nghiệm); 13b (NB, 0,50đ: nhận biết BPT bậc nhất một ẩn và nghiệm); 13c (TH, 0,50đ: vận dụng tính chất cơ bản của BĐT — bắc cầu, cộng/nhân với số dương hoặc âm).\n  (2) codeLabel: 'Bài 14 (TL14a, b, c)', points: 1.5 — 14a, b (TH, 1,00đ: tính giá trị biểu thức số chứa căn bậc hai bằng đưa thừa số ra ngoài dấu căn, thu gọn, hoặc dùng $\\\\sqrt{A^2}=|A|$); 14c (VD, 0,50đ: phối hợp nhân/chia, khử mẫu, trục căn thức bằng biểu thức liên hợp).\n  (3) codeLabel: 'Bài 15 (TL15a, b)', points: 1.0 — 15a (TH, 0,50đ: giải hệ hai PT bậc nhất hai ẩn đơn giản); 15b (VD, 0,50đ: giải phương trình tích dạng $(a_1x+b_1)(a_2x+b_2)=0$).\n  (4) codeLabel: 'Bài 16 (TL16a, b)', points: 0.75 — cùng một biểu thức $P(x)$ với ĐKXĐ cho trước: 16a (TH, 0,50đ: rút gọn biểu thức chứa căn); 16b (VD, 0,25đ: khai thác kết quả rút gọn ở 16a, kiểm tra giá trị biến thỏa ĐKXĐ rồi tính giá trị biểu thức).\n  (5) codeLabel: 'Bài 17 (TL17a, b)', points: 1.0 — 17a (TH, 0,50đ: tính giá trị biểu thức lượng giác dùng góc đặc biệt và hai góc phụ nhau); 17b (VD, 0,50đ: bài toán thực tế có góc nhìn lên, góc nhìn xuống và chiều cao tòa nhà, tính khoảng cách giữa hai chân công trình và chiều cao tháp, ghi đơn vị và làm tròn đến $0,1\\\\text{ m}$).\n  (6) codeLabel: 'Bài 18 (TL18a, b, c)', points: 1.25 — cùng một hình vẽ đường tròn tâm $O$ bán kính $R$ và hai tiếp tuyến cắt nhau tại điểm ngoài đường tròn: 18a (VD, 0,50đ: dùng tính chất hai tiếp tuyến cắt nhau và hai bán kính bằng nhau chứng minh vuông góc, song song); 18b, c (VD, 0,75đ: khai thác tam giác vuông tạo bởi tâm, tiếp điểm và điểm ngoài tính số đo góc ở tâm, rồi dùng số đo góc và bán kính tính diện tích hình quạt giới hạn bởi hai bán kính và cung nhỏ).",
    ],
    scoringSummaryNote:
      "TNKQ (12 câu TN1–TN12): 0,25đ/câu = 3,00đ (30% NB) | Tự luận (6 bài TL13–TL18): 7,00đ (NB 1,00đ + TH 3,00đ + VD 3,00đ). Tổng: 40% NB – 30% TH – 30% VD | Đại số 6,50đ (65%) – Hình học 3,50đ (35%).",
  },
];
