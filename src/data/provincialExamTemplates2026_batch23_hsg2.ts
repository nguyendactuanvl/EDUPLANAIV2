// ============================================================================
// ĐỢT 23 (MỞ RỘNG PHÂN HỆ HSG THPT 2026–2027): 08 MẪU CHUẨN TOÀN QUỐC
//   1. Quảng Trị (150p | 20,0đ | 100% TL | 4 câu lớn 5–5–7–3)
//   2. Bắc Ninh – Cụm liên trường (120p | 20,0đ | 100% TN | 34 câu / 58 lệnh)
//   3. Thanh Hóa (90p | 20,0đ | 100% TN | 32 câu / 50 lệnh)
//   4. Phú Thọ – Cụm trường THPT (120p | 20,0đ | 100% TN | 50 câu / 68 lệnh)
//   5. TP. Hải Phòng (90p | 20,0đ | 100% TN chuẩn 22 câu / 34 lệnh)
//   6. Nghệ An – Bảng A (150p = TN 50p [8,5đ] + TL 100p [11,5đ] | 20,0đ)
//   7. Gia Lai – Chuẩn VMO (2 ngày × 180p | 40,0đ | 100% TL | Không tài liệu/MTCT)
//   8. Khánh Hòa (2 vòng × 180p | 40,0đ | 100% TL | Không tài liệu/MTCT)
// Isolated Additive-Only Data Module — Zero Regression
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

const NO_CALC_NOTE =
  "Thí sinh KHÔNG được sử dụng tài liệu và máy tính cầm tay.";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH23_HSG2: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT QUẢNG TRỊ — HSG TỈNH LỚP 12 (150 phút | 20,0đ | TL 100%)
  // =========================================================================
  {
    id: "prov_qt_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 20,0đ • Quảng Trị 2026-2027] HSG Tỉnh 12 (150p • 100% TL • 4 câu 5–5–7–3)",
    provinceShort: "Tỉnh Quảng Trị",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH QUẢNG TRỊ",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI TỈNH LỚP 12 THPT",
    examTitle: "THI CHỌN HỌC SINH GIỎI TỈNH LỚP 12 – MÔN TOÁN",
    semesterLabel: "HSG Cấp Tỉnh",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 150,
    category: "hsg_thpt",
    totalPoints: 20,
    allowDurationChoices: [150, 180],
    legalBasis:
      "Cấu trúc chuẩn Kỳ thi chọn HSG tỉnh lớp 12 năm học 2026–2027 của Sở GD&ĐT tỉnh Quảng Trị — Tự luận 100% (4 câu lớn: 5,0 – 5,0 – 7,0 – 3,0)",
    totalQuestionsText: "04 câu Tự luận lớn (tỉ trọng 5,0 – 5,0 – 7,0 – 3,0) = 20,0 điểm",
    levelRatioText: "Phân hóa HSG Tỉnh: 0% Biết – 30% Thông hiểu (6,0đ) – 70% Vận dụng (14,0đ)",
    hasMC: false,
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule: "Đề thi Tự luận 100% (không có trắc nghiệm khách quan).",
    defaultExamCodes: ["QT01", "QT02", "QT03", "QT04"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận: 4 câu lớn",
        fullLabel: "PHẦN TỰ LUẬN (04 câu lớn: 5,0 – 5,0 – 7,0 – 3,0 = 20,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 20.0,
        pointPerItemText: "C1: 5,0đ | C2: 5,0đ | C3: 7,0đ | C4: 3,0đ",
        breakdownText: "Mỗi câu lớn gồm 2 ý rõ ràng, bám sát cấu trúc đề chính thức Quảng Trị",
      },
    ],
    units: [
      {
        id: "qt_hsg_c1",
        chapterOrder: 1,
        chapterTitle: "CÂU 1 (5,0đ): MŨ – LÔGARIT & DÃY SỐ THỰC TIỄN",
        unitTitle: "Câu 1 (5,0đ): (1) PT/BPT mũ – lôgarit đưa về bậc hai; (2) Dãy số kết hợp CSC & CSN theo năm",
        percentText: "25%",
        pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 1 (5,0đ)" }, boldEssay: true,
        specVD:
          "(1) Giải PT/BPT mũ hoặc lôgarit đưa về phương trình/BPT bậc hai. (2) Bài toán thực tiễn dãy số kết hợp CSC & CSN theo năm, tìm thời điểm và giá trị doanh thu lớn nhất.",
      },
      {
        id: "qt_hsg_c2",
        chapterOrder: 2,
        chapterTitle: "CÂU 2 (5,0đ): HÀM SỐ & TỐI ƯU HÓA CHI PHÍ",
        unitTitle: "Câu 2 (5,0đ): (1) Hàm siêu việt/phân thức chứa tham số; (2) Tối ưu hình hộp không nắp",
        percentText: "25%",
        pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 2 (5,0đ)" }, boldEssay: true,
        specVD:
          "(1) Hàm siêu việt hoặc phân thức chứa tham số (điều kiện tiếp tuyến, cực trị). (2) Tối ưu hóa chi phí thực tiễn hình hộp chữ nhật không nắp (diện tích đáy, mặt bên và chi phí ống dẫn dọc các cạnh).",
      },
      {
        id: "qt_hsg_c3",
        chapterOrder: 3,
        chapterTitle: "CÂU 3 (7,0đ): LƯỢNG GIÁC THỰC TIỄN & HÌNH HỌC KHÔNG GIAN",
        unitTitle: "Câu 3 (7,0đ): (1) Đo chiều cao tháp từ 2 vị trí; (2) Hình chóp đáy hình thang vuông",
        percentText: "35%",
        pointsText: "7,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 3 (7,0đ)" }, boldEssay: true,
        specVD:
          "(1) Bài toán thực tiễn đo chiều cao tháp từ 2 vị trí quan sát. (2) Hình học không gian cổ điển (hình chóp có cạnh bên vuông góc đáy, đáy hình thang vuông: tính thể tích, khoảng cách điểm đến mặt phẳng và $\\sin/\\cos$ góc nhị diện).",
      },
      {
        id: "qt_hsg_c4",
        chapterOrder: 4,
        chapterTitle: "CÂU 4 (3,0đ): TỔ HỢP & XÁC SUẤT NÂNG CAO",
        unitTitle: "Câu 4 (3,0đ): (1) Đếm đa giác đều $n$ đỉnh chia hết; (2) Cực trị tổng hiệu đỉnh kề & XS",
        percentText: "15%",
        pointsText: "3,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 4 (3,0đ)" }, boldEssay: true,
        specVD:
          "(1) Đếm tổ hợp trên đa giác đều $n$ đỉnh gắn điều kiện chia hết. (2) Cực trị tổng hiệu các số trên đỉnh kề nhau kết hợp tính xác suất.",
      },
    ],
    promptConstraints: [
      "Đề thi HSG tỉnh lớp 12 – Sở GD&ĐT Quảng Trị (2026–2027), 150 phút, 100% TỰ LUẬN, thang điểm 20,0.",
      "Các mảng \"mc\", \"tf\", \"sa\" PHẢI để rỗng [].",
      "Mảng \"essay\" có ĐÚNG 4 câu (codeLabel \"Câu 1\"..\"Câu 4\") với points lần lượt: 5.0, 5.0, 7.0, 3.0 (tổng = 20.0đ).",
      "Mỗi câu lớn gồm đúng 2 ý (1) và (2) theo đúng chủ đề đặc tả Quảng Trị; lời giải chia thang điểm chi tiết đến 0,25đ.",
    ],
    scoringSummaryNote: "Thang 20,0 (150 phút) — 100% Tự luận: Câu 1 (5,0đ) + Câu 2 (5,0đ) + Câu 3 (7,0đ) + Câu 4 (3,0đ).",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT BẮC NINH (CỤM LIÊN TRƯỜNG) — HSG TOÁN 12 (120p | 20,0đ | TN 100%)
  // =========================================================================
  {
    id: "prov_bn_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 20,0đ • Bắc Ninh Cụm LT] HSG Toán 12 (120p • 100% TN • 34 câu / 58 lệnh)",
    provinceShort: "Tỉnh Bắc Ninh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH BẮC NINH",
    schoolSubHeader: "CỤM LIÊN TRƯỜNG THPT — KHẢO SÁT HSG TOÁN 12",
    examTitle: "KHẢO SÁT CHỌN HỌC SINH GIỎI TOÁN 12 – CỤM LIÊN TRƯỜNG",
    semesterLabel: "HSG Cấp Tỉnh",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 120,
    category: "hsg_thpt",
    totalPoints: 20,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
    allowDurationChoices: [90, 120],
    legalBasis:
      "Cấu trúc Cụm liên trường Sở GD&ĐT tỉnh Bắc Ninh năm học 2026–2027 — Trắc nghiệm 100% (34 câu / 58 lệnh hỏi, thang điểm 20,0)",
    totalQuestionsText:
      "34 câu / 58 lệnh – 20,0đ: 20 NLC×0,3đ (6,0đ) + 8 Đ/S [32 ý]×1,0đ (8,0đ) + 6 TLN×1,0đ (6,0đ)",
    levelRatioText: "Phân hóa HSG Cụm liên trường: 0% Biết – 35% Hiểu (7,0đ) – 65% Vận dụng (13,0đ)",
    hasMC: true, hasTF: true, hasSA: true, hasEssay: false, saMaxChars: 6,
    tfScoringRule:
      "Phần II (08 câu / 32 ý × 1,0đ = 8,0đ): bậc thang 1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ.",
    defaultExamCodes: ["BN01", "BN02", "BN03", "BN04"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 20 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (20 câu × 0,3đ = 6,0 điểm)",
        questionCount: 20, itemCount: 20, points: 6.0,
        pointPerItemText: "0,30 điểm / câu",
        breakdownText: "GH(1), Hàm số & tối ưu(6), Mũ–Log & Dãy(2), TP & V tròn xoay(2), HHKG(1), Oxyz(4), MSL(2), TH–XS(2)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 8 Đ/S (32 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (08 câu / 32 ý × 1,0đ = 8,0 điểm)",
        questionCount: 8, itemCount: 32, points: 8.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "Log căn; Vectơ tứ diện đều; TP chuyển động; Kinh tế; Radar Oxyz; Bậc 3 hàm hợp; TH–XS; Lăng trụ đứng",
        scoringRule: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 1,0đ = 6,0 điểm)",
        questionCount: 6, itemCount: 6, points: 6.0,
        pointPerItemText: "1,00 điểm / câu",
        breakdownText: "PT hàm & TP; XS lưới ô vuông; BPT mũ–log nguyên; Tỉ số V lập phương; Oxyz 2 vật thể; Tối ưu chi phí",
      },
    ],
    units: [
      {
        id: "bn_hsg_mc",
        chapterOrder: 1,
        chapterTitle: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (20 câu × 0,3đ = 6,0đ)",
        unitTitle: "8 mảng chuyên đề chuẩn Bắc Ninh",
        percentText: "30%", pointsText: "6,0đ",
        mc: { th: "10", vd: "10" }, tf: {}, sa: {}, essay: {},
        specVD: "Giới hạn (1), Hàm số & tối ưu (6), Mũ–Lôgarit & Dãy số (2), Nguyên hàm–Tích phân & Thể tích tròn xoay (2), HHKG khoảng cách (1), Tọa độ Oxyz (4), Thống kê MSL ghép nhóm (2), Tổ hợp–Xác suất (2).",
      },
      {
        id: "bn_hsg_tf",
        chapterOrder: 2,
        chapterTitle: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (08 câu / 32 ý = 8,0đ)",
        unitTitle: "8 bài toán liên hoàn chuyên sâu",
        percentText: "40%", pointsText: "8,0đ",
        mc: {}, tf: { th: "12 ý", vd: "20 ý" }, sa: {}, essay: {},
        specVD: "C1: Hàm lôgarit chứa căn; C2: Vectơ & cực trị tứ diện đều; C3: Tích phân chuyển động thực tế; C4: Tối ưu kinh tế; C5: Mô hình hóa Oxyz (ra đa/máy bay); C6: Hàm bậc ba & đơn điệu hàm hợp; C7: Tổ hợp–Xác suất chia hết/tam giác; C8: Lăng trụ đứng (góc nhị diện, thiết diện, thể tích).",
      },
      {
        id: "bn_hsg_sa",
        chapterOrder: 3,
        chapterTitle: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 1,0đ = 6,0đ)",
        unitTitle: "6 câu phân hóa cao",
        percentText: "30%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: { vd: "6" }, essay: {},
        specVD: "C1: Phương trình hàm & tích phân; C2: Xác suất đường đi trên lưới ô vuông; C3: Đếm cặp nguyên BPT mũ–lôgarit; C4: Tỉ số thể tích cắt khối lập phương; C5: Mô hình hóa Oxyz (chuyển động 2 vật thể); C6: Tối ưu chi phí sản xuất.",
      },
    ],
    promptConstraints: [
      "Đề HSG Toán 12 Cụm liên trường Bắc Ninh (2026–2027), 120 phút, 100% TRẮC NGHIỆM, thang điểm 20,0.",
      "Mảng \"essay\" PHẢI để rỗng [].",
      "mc: ĐÚNG 20 câu (×0,3đ = 6,0đ) đúng số câu từng chủ đề. tf: ĐÚNG 8 câu / 32 ý (×1,0đ = 8,0đ) đúng 8 chủ đề. sa: ĐÚNG 6 câu (×1,0đ = 6,0đ) đúng 6 chủ đề.",
      "Tổng toàn đề ĐÚNG 20,0đ (34 câu / 58 lệnh hỏi).",
    ],
    scoringSummaryNote: "Thang 20,0 (120 phút) — TN 100%: 20 NLC×0,3đ (6,0đ) + 8 Đ/S×1,0đ (8,0đ; 0,1–0,25–0,5–1,0) + 6 TLN×1,0đ (6,0đ).",
  },

  // =========================================================================
  // 3. SỞ GD&ĐT THANH HÓA — HSG TỈNH THPT (90p | 20,0đ | TN 100% | 32 câu/50 lệnh)
  // =========================================================================
  {
    id: "prov_th_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 20,0đ • Thanh Hóa 2026-2027] HSG Tỉnh THPT (90p • 100% TN • 32 câu / 50 lệnh)",
    provinceShort: "Tỉnh Thanh Hóa",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH THANH HÓA",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI CẤP TỈNH THPT",
    examTitle: "THI CHỌN HỌC SINH GIỎI CẤP TỈNH THPT – MÔN TOÁN",
    semesterLabel: "HSG Cấp Tỉnh",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    category: "hsg_thpt",
    totalPoints: 20,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
    allowDurationChoices: [90, 120],
    legalBasis:
      "Cấu trúc chuẩn Kỳ thi chọn HSG tỉnh THPT năm học 2026–2027 của Sở GD&ĐT tỉnh Thanh Hóa — Trắc nghiệm 100% liên khối 11–12 (32 câu / 50 lệnh hỏi)",
    totalQuestionsText:
      "32 câu / 50 lệnh – 20,0đ: 20 NLC×0,4đ (8,0đ) + 6 Đ/S [24 ý]×1,0đ (6,0đ) + 6 TLN×1,0đ (6,0đ)",
    levelRatioText: "Liên khối 11–12 chuẩn HSG Tỉnh: 0% Biết – 35% Hiểu (7,0đ) – 65% Vận dụng (13,0đ)",
    hasMC: true, hasTF: true, hasSA: true, hasEssay: false, saMaxChars: 6,
    tfScoringRule:
      "Phần II (06 câu / 24 ý × 1,0đ = 6,0đ): bậc thang 1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ.",
    defaultExamCodes: ["TH01", "TH02", "TH03", "TH04"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 20 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (20 câu × 0,4đ = 8,0 điểm)",
        questionCount: 20, itemCount: 20, points: 8.0,
        pointPerItemText: "0,40 điểm / câu",
        breakdownText: "MSL(2), Dãy–CSN(2), LG(2), Mũ–Log(2), Hàm số & TC(3), Vectơ & Oxyz(6), HHKG(1), TH–XS(2)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 6 Đ/S (24 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (06 câu / 24 ý × 1,0đ = 6,0 điểm)",
        questionCount: 6, itemCount: 24, points: 6.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "Euler/xếp hàng; So sánh nam/nữ; Log bậc 2; Lăng trụ xiên; Chi phí biên; Cực trị KC chóp",
        scoringRule: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 1,0đ = 6,0 điểm)",
        questionCount: 6, itemCount: 6, points: 6.0,
        pointPerItemText: "1,00 điểm / câu",
        breakdownText: "Tham số TC; Tỉ số đoạn thẳng; Đèn lồng chóp đều; Quỹ thiện nguyện 2 tầng; BPT mũ–log ∀a>0; Oxyz bệ hộp",
      },
    ],
    units: [
      {
        id: "th_hsg_mc",
        chapterOrder: 1,
        chapterTitle: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (20 câu = 8,0đ)",
        unitTitle: "Liên khối 11–12 chuẩn Thanh Hóa",
        percentText: "40%", pointsText: "8,0đ",
        mc: { th: "10", vd: "10" }, tf: {}, sa: {}, essay: {},
        specVD: "Thống kê MSL ghép nhóm (2), Dãy số–CSN (2), Lượng giác (2), Mũ–Lôgarit (2), Hàm số & tiệm cận (3), Vectơ & Oxyz – lực căng dây cân bằng & cực trị độ dài (6), HHKG góc đường–mặt (1), Tổ hợp–Xác suất (2).",
      },
      {
        id: "th_hsg_tf",
        chapterOrder: 2,
        chapterTitle: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (06 câu / 24 ý = 6,0đ)",
        unitTitle: "6 câu liên hoàn phân hóa",
        percentText: "30%", pointsText: "6,0đ",
        mc: {}, tf: { th: "10 ý", vd: "14 ý" }, sa: {}, essay: {},
        specVD: "C1: Tổ hợp–Xác suất (chia kẹo Euler, xếp hàng); C2: Thống kê so sánh 2 mẫu nam/nữ; C3: Hàm lôgarit bậc hai; C4: Lăng trụ xiên (góc nhị diện, khoảng cách); C5: Tối ưu chi phí trung bình & chi phí biên; C6: Vectơ & cực trị khoảng cách trong hình chóp.",
      },
      {
        id: "th_hsg_sa",
        chapterOrder: 3,
        chapterTitle: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu = 6,0đ)",
        unitTitle: "6 bài toán thực tiễn & phân loại",
        percentText: "30%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: { vd: "6" }, essay: {},
        specVD: "C1: Tham số số đường tiệm cận; C2: Tỉ số đoạn thẳng giao điểm mặt phẳng trong hình chóp; C3: Xác suất tô màu/đánh số đèn lồng chóp đều; C4: Tối ưu lợi nhuận & quỹ thiện nguyện 2 tầng; C5: BPT mũ–lôgarit đúng với mọi $a>0$ & GTNN; C6: Mô hình hóa Oxyz khối chóp trên bệ hộp.",
      },
    ],
    promptConstraints: [
      "Đề HSG tỉnh THPT – Sở GD&ĐT Thanh Hóa (2026–2027), 90 phút, 100% TRẮC NGHIỆM liên khối 11–12, thang điểm 20,0.",
      "Mảng \"essay\" PHẢI để rỗng [].",
      "mc: ĐÚNG 20 câu (×0,4đ = 8,0đ); tf: ĐÚNG 6 câu / 24 ý (×1,0đ = 6,0đ); sa: ĐÚNG 6 câu (×1,0đ = 6,0đ). Bám sát chính xác chủ đề từng câu.",
    ],
    scoringSummaryNote: "Thang 20,0 (90 phút) — TN 100%: 20 NLC×0,4đ (8,0đ) + 6 Đ/S×1,0đ (6,0đ; 0,1–0,25–0,5–1,0) + 6 TLN×1,0đ (6,0đ).",
  },

  // =========================================================================
  // 4. SỞ GD&ĐT PHÚ THỌ (CỤM TRƯỜNG THPT) — HSG TOÁN 12 (120p | 20,0đ | 50 câu)
  // =========================================================================
  {
    id: "prov_pt_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 20,0đ • Phú Thọ Cụm THPT] HSG Toán 12 (120p • 100% TN • 50 câu / 68 lệnh)",
    provinceShort: "Tỉnh Phú Thọ",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH PHÚ THỌ",
    schoolSubHeader: "CỤM TRƯỜNG THPT — KHẢO SÁT HSG TOÁN 12",
    examTitle: "KHẢO SÁT CHỌN HỌC SINH GIỎI TOÁN 12 – CỤM TRƯỜNG THPT",
    semesterLabel: "HSG Cấp Tỉnh",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 120,
    category: "hsg_thpt",
    totalPoints: 20,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
    allowDurationChoices: [90, 120],
    legalBasis:
      "Cấu trúc Cụm trường THPT Sở GD&ĐT tỉnh Phú Thọ năm học 2026–2027 — Trắc nghiệm 100% (50 câu / 68 lệnh hỏi, thang điểm 20,0)",
    totalQuestionsText:
      "50 câu / 68 lệnh – 20,0đ: 32 NLC×0,25đ (8,0đ) + 6 Đ/S [24 ý]×1,0đ (6,0đ) + 12 TLN×0,5đ (6,0đ)",
    levelRatioText: "Bao quát sâu 11–12: 0% Biết – 35% Hiểu (7,0đ) – 65% Vận dụng (13,0đ)",
    hasMC: true, hasTF: true, hasSA: true, hasEssay: false, saMaxChars: 6,
    tfScoringRule:
      "Phần II (06 câu / 24 ý × 1,0đ = 6,0đ): bậc thang 1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ.",
    defaultExamCodes: ["PT01", "PT02", "PT03", "PT04"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 32 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (32 câu × 0,25đ = 8,0 điểm)",
        questionCount: 32, itemCount: 32, points: 8.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "LG(2), Dãy(2), Mũ–Log(3), Hàm số(7), TP(4), HHKG & Vectơ(10), MSL(2), TH–XS(2)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 6 Đ/S (24 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (06 câu / 24 ý × 1,0đ = 6,0 điểm)",
        questionCount: 6, itemCount: 24, points: 6.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "Logistic; Tàu điện 3 giai đoạn; Cắt gỗ TP/tiếp tuyến; Hình hộp thoi; Số 6 chữ số; Đa giác 18 đỉnh",
        scoringRule: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 12 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (12 câu × 0,5đ = 6,0 điểm)",
        questionCount: 12, itemCount: 12, points: 6.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "12 bài toán thực tiễn & phân hóa sâu (QHTT nguyên, fractal, f(f(x)), lưới 4×4, lập phương...)",
      },
    ],
    units: [
      {
        id: "pt_hsg_mc",
        chapterOrder: 1,
        chapterTitle: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (32 câu × 0,25đ = 8,0đ)",
        unitTitle: "Bao quát toàn diện 8 mảng chuyên đề",
        percentText: "40%", pointsText: "8,0đ",
        mc: { th: "16", vd: "16" }, tf: {}, sa: {}, essay: {},
        specVD: "Lượng giác (2), Dãy số–CSC–CSN (2), Mũ–Lôgarit (3), Hàm số & tối ưu (7), Nguyên hàm–Tích phân (4), HHKG & Vectơ (10), Thống kê tìm tần số ẩn (2), Tổ hợp–Xác suất truy hồi/số chính phương (2).",
      },
      {
        id: "pt_hsg_tf",
        chapterOrder: 2,
        chapterTitle: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (06 câu / 24 ý = 6,0đ)",
        unitTitle: "6 câu liên hoàn HSG",
        percentText: "30%", pointsText: "6,0đ",
        mc: {}, tf: { th: "10 ý", vd: "14 ý" }, sa: {}, essay: {},
        specVD: "C1: Mô hình tăng trưởng logistic & lợi nhuận; C2: Tích phân chuyển động tàu điện 3 giai đoạn; C3: Tích phân & tiếp tuyến tối ưu diện tích cắt gỗ; C4: Hình hộp thoi (khoảng cách, thể tích); C5: Tổ hợp đếm số 6 chữ số; C6: Xác suất chọn 3 đỉnh đa giác đều 18 đỉnh.",
      },
      {
        id: "pt_hsg_sa",
        chapterOrder: 3,
        chapterTitle: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (12 câu × 0,5đ = 6,0đ)",
        unitTitle: "12 bài toán phân hóa cao",
        percentText: "30%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: { th: "3", vd: "9" }, essay: {},
        specVD: "1) Quy hoạch tuyến tính nguyên; 2) Hàm lượng giác vòng quay; 3) Giới hạn diện tích fractal; 4) Cực trị thể tích tứ diện; 5) Mức cường độ âm (lôgarit); 6) Cực trị hàm hợp $f(f(x))$; 7) Tối ưu hành lang vuông góc; 8) Thể tích tròn xoay; 9) Thể tích thiết diện lập phương; 10) Cân bằng lực căng 3 dây; 11) Đếm tam giác vuông cân trên lưới $4\\times4$; 12) Đếm đường đi trên cạnh lập phương.",
      },
    ],
    promptConstraints: [
      "Đề HSG Toán 12 Cụm trường THPT Phú Thọ (2026–2027), 120 phút, 100% TRẮC NGHIỆM, thang điểm 20,0 (50 câu / 68 lệnh).",
      "Mảng \"essay\" PHẢI để rỗng [].",
      "mc: ĐÚNG 32 câu (×0,25đ = 8,0đ); tf: ĐÚNG 6 câu / 24 ý (×1,0đ = 6,0đ); sa: ĐÚNG 12 câu (×0,5đ = 6,0đ). Bám sát chính xác chủ đề từng câu.",
    ],
    scoringSummaryNote: "Thang 20,0 (120 phút) — TN 100%: 32 NLC×0,25đ (8,0đ) + 6 Đ/S×1,0đ (6,0đ; 0,1–0,25–0,5–1,0) + 12 TLN×0,5đ (6,0đ).",
  },

  // =========================================================================
  // 5. SỞ GD&ĐT TP. HẢI PHÒNG — HSG TP THPT (90p | 20,0đ | 22 câu / 34 lệnh)
  // =========================================================================
  {
    id: "prov_hp_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 20,0đ • TP. Hải Phòng] HSG TP (90p • 100% TN chuẩn 22 câu / 34 lệnh)",
    provinceShort: "TP. Hải Phòng",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HẢI PHÒNG",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI THÀNH PHỐ CẤP THPT",
    examTitle: "THI CHỌN HỌC SINH GIỎI THÀNH PHỐ THPT – MÔN TOÁN",
    semesterLabel: "HSG Cấp TP",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    category: "hsg_thpt",
    totalPoints: 20,
    tfPointsPerQuestion: 2.0,
    tfLadderText: "1 ý: 0,2đ; 2 ý: 0,5đ; 3 ý: 1,0đ; 4 ý: 2,0đ",
    allowDurationChoices: [90, 120],
    legalBasis:
      "Cấu trúc chuẩn Kỳ thi HSG Thành phố THPT năm học 2026–2027 của Sở GD&ĐT TP. Hải Phòng — Trắc nghiệm 100% định dạng 22 câu / 34 lệnh (quy đổi thang 20,0)",
    totalQuestionsText:
      "22 câu / 34 lệnh – 20,0đ: 12 NLC×0,5đ (6,0đ) + 4 Đ/S [16 ý]×2,0đ (8,0đ) + 6 TLN×1,0đ (6,0đ)",
    levelRatioText: "Định dạng TN THPT mới – Độ khó HSG TP: 0% Biết – 35% Hiểu (7,0đ) – 65% Vận dụng (13,0đ)",
    hasMC: true, hasTF: true, hasSA: true, hasEssay: false, saMaxChars: 6,
    tfScoringRule:
      "Phần II (04 câu / 16 ý × 2,0đ = 8,0đ): bậc thang 1 ý: 0,2đ; 2 ý: 0,5đ; 3 ý: 1,0đ; 4 ý: 2,0đ.",
    defaultExamCodes: ["HP01", "HP02", "HP03", "HP04"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu × 0,5đ = 6,0 điểm)",
        questionCount: 12, itemCount: 12, points: 6.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "Oxy(1), Log(1), LG(1), Truy hồi(1), Hàm số & thuế(2), HHKG(3), MSL(1), XS(2)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 4 Đ/S (16 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý × 2,0đ = 8,0 điểm)",
        questionCount: 4, itemCount: 16, points: 8.0,
        pointPerItemText: "2,0đ / câu (0,2 – 0,5 – 1,0 – 2,0)",
        breakdownText: "QHTT sản xuất; Lăng trụ thang cân; Lương CSN + vay trả góp; Hàm bậc 3 hợp/TC",
        scoringRule: "1 ý: 0,2đ; 2 ý: 0,5đ; 3 ý: 1,0đ; 4 ý: 2,0đ",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 1,0đ = 6,0 điểm)",
        questionCount: 6, itemCount: 6, points: 6.0,
        pointPerItemText: "1,00 điểm / câu",
        breakdownText: "Hồ bán nguyệt; BPT log nguyên; Q3 thực tiễn; Tam giác; KC hộp CN; Ngũ giác đều & CSN",
      },
    ],
    units: [
      {
        id: "hp_hsg_mc",
        chapterOrder: 1,
        chapterTitle: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (12 câu × 0,5đ = 6,0đ)",
        unitTitle: "12 câu phủ đều độ khó HSG",
        percentText: "30%", pointsText: "6,0đ",
        mc: { th: "6", vd: "6" }, tf: {}, sa: {}, essay: {},
        specVD: "Tọa độ Oxy (1), Lôgarit (1), Lượng giác (1), Dãy số truy hồi (1), Hàm số & tối ưu lợi nhuận sau thuế (2), HHKG – chóp cụt đều/thiết diện/nhị diện (3), Thống kê (1), Xác suất thực tiễn trận đấu & mật mã (2).",
      },
      {
        id: "hp_hsg_tf",
        chapterOrder: 2,
        chapterTitle: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (04 câu / 16 ý × 2,0đ = 8,0đ)",
        unitTitle: "4 bài toán thực tiễn & tổng hợp",
        percentText: "40%", pointsText: "8,0đ",
        mc: {}, tf: { th: "6 ý", vd: "10 ý" }, sa: {}, essay: {},
        specVD: "C1: Quy hoạch tuyến tính sản xuất; C2: Lăng trụ đứng đáy hình thang cân (thiết diện vuông góc, thể tích, khoảng cách); C3: Tài chính tăng bậc lương CSN kết hợp vay lãi kép trả góp; C4: Hàm bậc ba (hàm hợp, tiệm cận, cực trị).",
      },
      {
        id: "hp_hsg_sa",
        chapterOrder: 3,
        chapterTitle: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (06 câu × 1,0đ = 6,0đ)",
        unitTitle: "6 câu phân hóa mạnh",
        percentText: "30%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: { vd: "6" }, essay: {},
        specVD: "C1: Tối ưu thời gian di chuyển hồ bán nguyệt; C2: Đếm tham số BPT lôgarit & điểm nguyên; C3: Tứ phân vị $Q_3$ thực tiễn; C4: Hệ thức lượng tam giác (trọng tâm, bán kính nội tiếp); C5: Cực trị khoảng cách trong hình hộp chữ nhật; C6: Tô màu ngũ giác đều kết hợp CSN.",
      },
    ],
    promptConstraints: [
      "Đề HSG Thành phố THPT – TP. Hải Phòng (2026–2027), 90 phút, 100% TRẮC NGHIỆM chuẩn 22 câu / 34 lệnh, thang điểm 20,0.",
      "Mảng \"essay\" PHẢI để rỗng [].",
      "mc: ĐÚNG 12 câu (×0,5đ = 6,0đ); tf: ĐÚNG 4 câu / 16 ý (×2,0đ = 8,0đ; thang 0,2–0,5–1,0–2,0); sa: ĐÚNG 6 câu (×1,0đ = 6,0đ).",
    ],
    scoringSummaryNote: "Thang 20,0 (90 phút) — TN 100% chuẩn 22 câu: 12 NLC×0,5đ (6,0đ) + 4 Đ/S×2,0đ (8,0đ; 0,2–0,5–1,0–2,0) + 6 TLN×1,0đ (6,0đ).",
  },

  // =========================================================================
  // 6. SỞ GD&ĐT NGHỆ AN — HSG TỈNH 12 BẢNG A (150p = TN 50p + TL 100p | 20,0đ)
  // =========================================================================
  {
    id: "prov_na_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 20,0đ • Nghệ An Bảng A] HSG Tỉnh 12 (Tách 50p TN [8,5đ] + 100p TL [11,5đ])",
    provinceShort: "Tỉnh Nghệ An",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NGHỆ AN",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI TỈNH LỚP 12 – BẢNG A",
    examTitle: "THI CHỌN HỌC SINH GIỎI TỈNH LỚP 12 BẢNG A – MÔN TOÁN",
    semesterLabel: "HSG Bảng A",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 150,
    category: "hsg_thpt",
    totalPoints: 20,
    tfPointsPerQuestion: 1.0,
    tfLadderText: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
    splitSessionNote:
      "Tách rõ 2 phần thi độc lập: PHẦN A. TRẮC NGHIỆM (50 phút – 8,5 điểm) và PHẦN B. TỰ LUẬN (100 phút – 11,5 điểm).",
    legalBasis:
      "Cấu trúc chuẩn Kỳ thi chọn HSG tỉnh lớp 12 Bảng A năm học 2026–2027 của Sở GD&ĐT tỉnh Nghệ An — Tách 2 phần: TN 50 phút (8,5đ) + TL 100 phút (11,5đ)",
    totalQuestionsText:
      "20,0đ (150p): A. TN [50p – 8,5đ: 12 NLC + 4 Đ/S + 2 TLN] + B. Tự luận [100p – 11,5đ: 5 câu]",
    levelRatioText: "Bảng A HSG Tỉnh: 0% Biết – 30% Thông hiểu (6,0đ) – 70% Vận dụng (14,0đ)",
    hasMC: true, hasTF: true, hasSA: true, hasEssay: true, saMaxChars: 6,
    tfScoringRule:
      "Phần A.II (04 câu / 16 ý × 1,0đ = 4,0đ): bậc thang 1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ.",
    defaultExamCodes: ["NA01", "NA02", "NA03", "NA04"],
    parts: [
      {
        key: "mc",
        shortLabel: "A.I: 12 NLC (50p)",
        fullLabel: "A. TRẮC NGHIỆM (50 phút – 8,5đ) — PHẦN I. NHIỀU LỰA CHỌN (12 câu × 0,25đ = 3,0đ)",
        questionCount: 12, itemCount: 12, points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "CSC–CSN(2), Q1(1), Vectơ & Oxyz(2), Hàm số & thuốc(2), Mũ–Log & con lắc(2), HHKG(2), XS(1)",
      },
      {
        key: "tf",
        shortLabel: "A.II: 4 Đ/S (16 ý)",
        fullLabel: "A. TRẮC NGHIỆM — PHẦN II. ĐÚNG – SAI (04 câu / 16 ý × 1,0đ = 4,0 điểm)",
        questionCount: 4, itemCount: 16, points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "Hình lập phương; Phân thức 2/1; XS gắn chip khung vuông; Nồng độ thuốc trong máu",
        scoringRule: "1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ",
      },
      {
        key: "sa",
        shortLabel: "A.III: 2 TLN",
        fullLabel: "A. TRẮC NGHIỆM — PHẦN III. TRẢ LỜI NGẮN (02 câu × 0,75đ = 1,5 điểm)",
        questionCount: 2, itemCount: 2, points: 1.5,
        pointPerItemText: "0,75 điểm / câu",
        breakdownText: "Tối ưu lợi nhuận kinh doanh; Cực trị đường cao khung lều tứ diện",
      },
      {
        key: "essay",
        shortLabel: "B. Tự luận: 5 câu (100p)",
        fullLabel: "B. PHẦN TỰ LUẬN (100 phút – 05 câu = 11,5 điểm)",
        questionCount: 5, itemCount: 5, points: 11.5,
        pointPerItemText: "I: 3,5đ | II: 2,0đ | III: 3,5đ | IV: 1,5đ | V: 1,0đ",
        breakdownText: "3,5 + 2,0 + 3,5 + 1,5 + 1,0 = 11,5 điểm",
      },
    ],
    units: [
      {
        id: "na_hsg_mc", chapterOrder: 1,
        chapterTitle: "A. PHẦN TRẮC NGHIỆM (50 phút – 8,5đ | 18 câu / 30 lệnh)",
        unitTitle: "Phần I (12 câu – 3,0đ): NLC tổng hợp",
        percentText: "15%", pointsText: "3,0đ",
        mc: { th: "7", vd: "5" }, tf: {}, sa: {}, essay: {},
        specVD: "CSC–CSN (2), Thống kê $Q_1$ (1), Vectơ & Oxyz (2), Hàm số & tối ưu liều thuốc (2), Mũ–Lôgarit & con lắc lượng giác (2), HHKG đa diện/nhị diện (2), Xác suất (1).",
      },
      {
        id: "na_hsg_tf", chapterOrder: 1,
        chapterTitle: "A. PHẦN TRẮC NGHIỆM (50 phút – 8,5đ | 18 câu / 30 lệnh)",
        unitTitle: "Phần II (4 câu / 16 ý – 4,0đ): 4 ngữ cảnh chuyên sâu",
        percentText: "20%", pointsText: "4,0đ",
        mc: {}, tf: { th: "6 ý", vd: "10 ý" }, sa: {}, essay: {},
        specVD: "C1: Hình lập phương; C2: Hàm phân thức bậc 2/bậc 1; C3: Xác suất gắn chip khung vuông; C4: Mô hình nồng độ thuốc trong máu.",
      },
      {
        id: "na_hsg_sa", chapterOrder: 1,
        chapterTitle: "A. PHẦN TRẮC NGHIỆM (50 phút – 8,5đ | 18 câu / 30 lệnh)",
        unitTitle: "Phần III (2 câu – 1,5đ): Tối ưu hóa thực tiễn",
        percentText: "7,5%", pointsText: "1,5đ",
        mc: {}, tf: {}, sa: { vd: "2" }, essay: {},
        specVD: "C1: Tối ưu lợi nhuận kinh doanh; C2: Cực trị đường cao khung lều tứ diện.",
      },
      {
        id: "na_hsg_tl_1", chapterOrder: 2,
        chapterTitle: "B. PHẦN TỰ LUẬN (100 phút – 11,5đ | 05 câu)",
        unitTitle: "Câu I (3,5đ): Cực trị hàm trị tuyệt đối & Lãi kép tăng theo CSC",
        percentText: "17,5%", pointsText: "3,5đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu I (3,5đ)" }, boldEssay: true,
        specVD: "(1) Cực trị hàm chứa trị tuyệt đối; (2) Gửi tiết kiệm lãi kép định kỳ tăng dần theo CSC.",
      },
      {
        id: "na_hsg_tl_2", chapterOrder: 2,
        chapterTitle: "B. PHẦN TỰ LUẬN (100 phút – 11,5đ | 05 câu)",
        unitTitle: "Câu II (2,0đ): Tối ưu kinh tế H(x) = L(x)/K(x)",
        percentText: "10%", pointsText: "2,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu II (2,0đ)" }, boldEssay: true,
        specVD: "Tối ưu hóa kinh tế phân hóa sâu theo chỉ số hiệu quả sử dụng vốn $H(x) = \\frac{L(x)}{K(x)}$.",
      },
      {
        id: "na_hsg_tl_3", chapterOrder: 2,
        chapterTitle: "B. PHẦN TỰ LUẬN (100 phút – 11,5đ | 05 câu)",
        unitTitle: "Câu III (3,5đ): HHKG cổ điển (V chóp, góc, điểm cách đều 2 mp)",
        percentText: "17,5%", pointsText: "3,5đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu III (3,5đ)" }, boldEssay: true,
        specVD: "Thể tích khối chóp, góc giữa đường thẳng và mặt phẳng, xác định điểm cách đều 2 mặt phẳng.",
      },
      {
        id: "na_hsg_tl_4", chapterOrder: 2,
        chapterTitle: "B. PHẦN TỰ LUẬN (100 phút – 11,5đ | 05 câu)",
        unitTitle: "Câu IV (1,5đ): Xác suất vòng quay 6 ô",
        percentText: "7,5%", pointsText: "1,5đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu IV (1,5đ)" }, boldEssay: true,
        specVD: "Xác suất vòng quay 6 ô (4 lần quay chia thành 2 nhóm tổng bằng nhau).",
      },
      {
        id: "na_hsg_tl_5", chapterOrder: 2,
        chapterTitle: "B. PHẦN TỰ LUẬN (100 phút – 11,5đ | 05 câu)",
        unitTitle: "Câu V (1,0đ): Cực trị khoảng cách 2 đường chéo nhau trong lăng trụ đều",
        percentText: "5%", pointsText: "1,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu V (1,0đ)" }, boldEssay: true,
        specVD: "Cực trị khoảng cách giữa 2 đường thẳng chéo nhau trong hình lăng trụ đều.",
      },
    ],
    promptConstraints: [
      "Đề HSG tỉnh lớp 12 Bảng A – Sở GD&ĐT Nghệ An (2026–2027), TÁCH RÕ 2 PHẦN: Phần A Trắc nghiệm (50 phút – 8,5đ) và Phần B Tự luận (100 phút – 11,5đ). Tổng = 20,0đ.",
      "mc: ĐÚNG 12 câu (×0,25đ = 3,0đ); tf: ĐÚNG 4 câu / 16 ý (×1,0đ = 4,0đ); sa: ĐÚNG 2 câu (×0,75đ = 1,5đ).",
      "essay: ĐÚNG 5 câu (codeLabel \"Câu I\"..\"Câu V\") với points lần lượt: 3.5, 2.0, 3.5, 1.5, 1.0 (tổng = 11.5đ).",
    ],
    scoringSummaryNote: "Thang 20,0 (Tách 50p TN + 100p TL): A. TN 8,5đ [12 NLC=3,0đ + 4 Đ/S=4,0đ + 2 TLN=1,5đ] | B. TL 11,5đ [3,5+2,0+3,5+1,5+1,0].",
  },

  // =========================================================================
  // 7. SỞ GD&ĐT GIA LAI — HSG TỈNH 12 CHUẨN VMO (2 ngày × 180p | 40,0đ)
  // =========================================================================
  {
    id: "prov_gl_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 40,0đ • Gia Lai Chuẩn VMO] 2 Ngày × 180p (100% TL • Không MTCT)",
    provinceShort: "Tỉnh Gia Lai",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH GIA LAI",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI TỈNH LỚP 12 – CHUẨN VMO",
    examTitle: "THI CHỌN HỌC SINH GIỎI TỈNH LỚP 12 (CHUẨN VMO) – MÔN TOÁN",
    semesterLabel: "HSG Chuẩn VMO",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 180,
    category: "hsg_thpt",
    totalPoints: 40,
    noCalculatorNote: NO_CALC_NOTE,
    allowDurationChoices: [180],
    hsgSessions: [
      {
        id: "both",
        label: "Cả 2 ngày (40,0đ)",
        shortTitle: "Cả 2 ngày (6 câu • 40đ)",
        totalPoints: 40,
        durationMinutes: 180,
        essayCount: 6,
        essayPointsText: "Ngày 1: 7–6–7 (20đ) | Ngày 2: 7–6–7 (20đ)",
        summary: "Tạo trọn bộ 06 câu chuẩn VMO (Ngày 1 & Ngày 2), mỗi ngày 180 phút / 20,0 điểm.",
        promptNote:
          "Tạo TRỌN BỘ CẢ 2 NGÀY (6 câu, tổng 40,0đ): Ngày 1 (Câu 1: 7,0đ; Câu 2: 6,0đ; Câu 3: 7,0đ) và Ngày 2 (Câu 4: 7,0đ; Câu 5: 6,0đ; Câu 6: 7,0đ). Không sử dụng tài liệu và máy tính cầm tay.",
      },
      {
        id: "day1",
        label: "Chỉ Ngày 1 (20,0đ)",
        shortTitle: "Ngày 1 (C1–C3 • 20đ)",
        totalPoints: 20,
        durationMinutes: 180,
        essayCount: 3,
        essayPointsText: "Câu 1: 7,0đ | Câu 2: 6,0đ | Câu 3: 7,0đ",
        summary: "Dãy số truy hồi/ln; Hình học phẳng Olympic (trực tâm, phương tích); Tổ hợp/mã Gray.",
        promptNote:
          "CHỈ tạo NGÀY 1 (ĐÚNG 3 câu, tổng 20,0đ): Câu 1 (7,0đ) Dãy số truy hồi & bất đẳng thức tổng chuỗi gắn $\\ln$; Câu 2 (6,0đ) Hình học phẳng Olympic (phân giác, trực tâm, phương tích – trục đẳng phương); Câu 3 (7,0đ) Tổ hợp rời rạc / quy nạp xây dựng cấu hình (mã Gray).",
      },
      {
        id: "day2",
        label: "Chỉ Ngày 2 (20,0đ)",
        shortTitle: "Ngày 2 (C4–C6 • 20đ)",
        totalPoints: 20,
        durationMinutes: 180,
        essayCount: 3,
        essayPointsText: "Câu 4: 7,0đ | Câu 5: 6,0đ | Câu 6: 7,0đ",
        summary: "PT hàm đa thức; Hình học phẳng (nội/ngoại tiếp, cát tuyến); Số học (ƯCLN, tổng ước).",
        promptNote:
          "CHỈ tạo NGÀY 2 (ĐÚNG 3 câu, tổng 20,0đ): Câu 4 (7,0đ) Phương trình hàm đa thức hệ số thực; Câu 5 (6,0đ) Hình học phẳng Olympic (đường tròn nội – ngoại tiếp, bổ đề cát tuyến, 4 điểm đồng viên); Câu 6 (7,0đ) Số học (ước chung lớn nhất, tổng các ước $\\delta(n)$).",
      },
    ],
    legalBasis:
      "Cấu trúc chuẩn VMO (2 ngày × 180 phút, 40,0đ) – Sở GD&ĐT tỉnh Gia Lai năm học 2026–2027 — Tự luận 100%, KHÔNG sử dụng tài liệu và máy tính cầm tay",
    totalQuestionsText: "2 ngày × 180 phút = 40,0 điểm (Mỗi ngày 3 câu: 7,0 – 6,0 – 7,0 = 20,0đ)",
    levelRatioText: "Olympic VMO: 100% Vận dụng sâu / Chứng minh chặt chẽ (Không MTCT)",
    hasMC: false, hasTF: false, hasSA: false, hasEssay: true,
    tfScoringRule: "Đề thi Tự luận Olympic 100% (không trắc nghiệm, không tài liệu, không máy tính cầm tay).",
    defaultExamCodes: ["GL1", "GL2", "GL3", "GL4"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận VMO: 6 câu (2 ngày)",
        fullLabel: "PHẦN TỰ LUẬN CHUẨN VMO (2 ngày × 3 câu: 7,0 – 6,0 – 7,0 = 40,0 điểm)",
        questionCount: 6, itemCount: 6, points: 40.0,
        pointPerItemText: "Ngày 1: 7–6–7 (20đ) | Ngày 2: 7–6–7 (20đ)",
        breakdownText: "100% chứng minh chặt chẽ — Không tài liệu & Không MTCT",
      },
    ],
    units: [
      {
        id: "gl_d1_c1", chapterOrder: 1,
        chapterTitle: "NGÀY THI THỨ NHẤT (180 phút – 20,0 điểm)",
        unitTitle: "Câu 1 (7,0đ): Dãy số truy hồi & bất đẳng thức tổng chuỗi gắn ln",
        percentText: "17,5%", pointsText: "7,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 1 (7,0đ)" }, boldEssay: true,
        specVD: "Dãy số truy hồi & bất đẳng thức tổng chuỗi gắn $\\ln$.",
      },
      {
        id: "gl_d1_c2", chapterOrder: 1,
        chapterTitle: "NGÀY THI THỨ NHẤT (180 phút – 20,0 điểm)",
        unitTitle: "Câu 2 (6,0đ): Hình học phẳng Olympic (phân giác, trực tâm, phương tích – trục đẳng phương)",
        percentText: "15%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 2 (6,0đ)" }, boldEssay: true,
        specVD: "Hình học phẳng Olympic (phân giác, trực tâm, phương tích – trục đẳng phương).",
      },
      {
        id: "gl_d1_c3", chapterOrder: 1,
        chapterTitle: "NGÀY THI THỨ NHẤT (180 phút – 20,0 điểm)",
        unitTitle: "Câu 3 (7,0đ): Tổ hợp rời rạc / quy nạp xây dựng cấu hình (mã Gray)",
        percentText: "17,5%", pointsText: "7,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 3 (7,0đ)" }, boldEssay: true,
        specVD: "Tổ hợp rời rạc / quy nạp xây dựng cấu hình (mã Gray).",
      },
      {
        id: "gl_d2_c4", chapterOrder: 2,
        chapterTitle: "NGÀY THI THỨ HAI (180 phút – 20,0 điểm)",
        unitTitle: "Câu 4 (7,0đ): Phương trình hàm đa thức hệ số thực",
        percentText: "17,5%", pointsText: "7,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 4 (7,0đ)" }, boldEssay: true,
        specVD: "Phương trình hàm đa thức trên tập hệ số thực $\\mathbb{R}[x]$.",
      },
      {
        id: "gl_d2_c5", chapterOrder: 2,
        chapterTitle: "NGÀY THI THỨ HAI (180 phút – 20,0 điểm)",
        unitTitle: "Câu 5 (6,0đ): Hình học phẳng Olympic (nội–ngoại tiếp, cát tuyến, 4 điểm đồng viên)",
        percentText: "15%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 5 (6,0đ)" }, boldEssay: true,
        specVD: "Đường tròn nội – ngoại tiếp, bổ đề cát tuyến, chứng minh 4 điểm đồng viên.",
      },
      {
        id: "gl_d2_c6", chapterOrder: 2,
        chapterTitle: "NGÀY THI THỨ HAI (180 phút – 20,0 điểm)",
        unitTitle: "Câu 6 (7,0đ): Số học (ƯCLN, tổng các ước δ(n))",
        percentText: "17,5%", pointsText: "7,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "Câu 6 (7,0đ)" }, boldEssay: true,
        specVD: "Số học: ước chung lớn nhất, tổng các ước $\\delta(n)$, đánh giá định giá $p$-adic hoặc chặn số học.",
      },
    ],
    promptConstraints: [
      "Đề HSG chuẩn VMO – Sở GD&ĐT Gia Lai (2026–2027), 100% TỰ LUẬN OLYMPIC, KHÔNG sử dụng tài liệu và máy tính cầm tay.",
      "Các mảng \"mc\", \"tf\", \"sa\" PHẢI để rỗng [].",
      "Tuân thủ CHÍNH XÁC buổi thi giáo viên chọn (Cả 2 ngày = 6 câu / 40,0đ; hoặc Ngày 1 = 3 câu / 20,0đ; hoặc Ngày 2 = 3 câu / 20,0đ) với điểm số 7,0 – 6,0 – 7,0 mỗi ngày.",
      "Chứng minh phải chặt chẽ chuẩn Olympic VMO, tuyệt đối không tạo bài yêu cầu máy tính cầm tay.",
    ],
    scoringSummaryNote: "Thang 40,0 (2 ngày × 180p): Ngày 1 (7–6–7 = 20,0đ) + Ngày 2 (7–6–7 = 20,0đ). Không tài liệu & Không MTCT.",
  },

  // =========================================================================
  // 8. SỞ GD&ĐT KHÁNH HÒA — HSG CẤP TỈNH THPT (2 vòng × 180p | 40,0đ)
  // =========================================================================
  {
    id: "prov_kh_2026_toan12_hsg",
    optionLabel:
      "[HSG THPT • Thang 40,0đ • Khánh Hòa 2 vòng] HSG Tỉnh (2 × 180p • 100% TL • Không MTCT)",
    provinceShort: "Tỉnh Khánh Hòa",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH KHÁNH HÒA",
    schoolSubHeader: "KÌ THI CHỌN HỌC SINH GIỎI CẤP TỈNH THPT",
    examTitle: "THI CHỌN HỌC SINH GIỎI CẤP TỈNH THPT – MÔN TOÁN",
    semesterLabel: "HSG 2 Vòng",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 180,
    category: "hsg_thpt",
    totalPoints: 40,
    noCalculatorNote: NO_CALC_NOTE,
    allowDurationChoices: [180],
    hsgSessions: [
      {
        id: "both",
        label: "Cả 2 vòng (40,0đ)",
        shortTitle: "Cả 2 vòng (9 câu • 40đ)",
        totalPoints: 40,
        durationMinutes: 180,
        essayCount: 9,
        essayPointsText: "V1: 5–3–2–5–5 (20đ) | V2: 4–5–6–5 (20đ)",
        summary: "Tạo trọn bộ cả 2 vòng (9 câu, tổng 40,0đ), mỗi vòng 180 phút / 20,0 điểm.",
        promptNote:
          "Tạo TRỌN BỘ CẢ 2 VÒNG (9 câu, tổng 40,0đ): Vòng 1 (5 câu: 5,0 – 3,0 – 2,0 – 5,0 – 5,0 = 20,0đ) và Vòng 2 (4 câu: 4,0 – 5,0 – 6,0 – 5,0 = 20,0đ). Không sử dụng tài liệu và máy tính cầm tay.",
      },
      {
        id: "round1",
        label: "Chỉ Vòng 1 (20,0đ)",
        shortTitle: "Vòng 1 (5 câu • 20đ)",
        totalPoints: 20,
        durationMinutes: 180,
        essayCount: 5,
        essayPointsText: "5,0 – 3,0 – 2,0 – 5,0 – 5,0 = 20,0đ",
        summary: "PT bậc 4 & BĐT LG; Tham số hệ đường tròn & BPT log; BĐT 3 biến căn; Hình phẳng; Số học.",
        promptNote:
          "CHỈ tạo VÒNG 1 (ĐÚNG 5 câu, tổng 20,0đ): C1 (5,0đ) Giải PT bậc 4 & BĐT lượng giác trong tam giác; C2 (3,0đ) Tham số hệ đường tròn & BPT lôgarit có nghiệm duy nhất; C3 (2,0đ) BĐT đại số 3 biến chứa căn; C4 (5,0đ) Hình học phẳng (trung điểm, phân giác); C5 (5,0đ) Số học dãy số nguyên & tập ước nguyên tố vô hạn.",
      },
      {
        id: "round2",
        label: "Chỉ Vòng 2 (20,0đ)",
        shortTitle: "Vòng 2 (4 câu • 20đ)",
        totalPoints: 20,
        durationMinutes: 180,
        essayCount: 4,
        essayPointsText: "4,0 – 5,0 – 6,0 – 5,0 = 20,0đ",
        summary: "Dãy truy hồi phân thức & GH; PT hàm trên R; Hình Olympic quỹ tích; Tổ hợp / Dirichlet.",
        promptNote:
          "CHỈ tạo VÒNG 2 (ĐÚNG 4 câu, tổng 20,0đ): C1 (4,0đ) Dãy số truy hồi phân thức & giới hạn; C2 (5,0đ) Phương trình hàm trên $\\mathbb{R}$; C3 (6,0đ) Hình học phẳng Olympic (điểm cố định, quỹ tích); C4 (5,0đ) Tổ hợp rời rạc / Nguyên lí Dirichlet ứng dụng.",
      },
    ],
    legalBasis:
      "Cấu trúc chuẩn Kỳ thi HSG cấp tỉnh THPT (2 vòng × 180 phút, 40,0đ) – Sở GD&ĐT tỉnh Khánh Hòa năm học 2026–2027 — Tự luận 100%, KHÔNG sử dụng tài liệu và máy tính cầm tay",
    totalQuestionsText: "2 vòng × 180 phút = 40,0đ (V1: 5 câu 5–3–2–5–5 | V2: 4 câu 4–5–6–5)",
    levelRatioText: "Tự luận Olympic 2 vòng: 100% Vận dụng sâu / Chứng minh (Không MTCT)",
    hasMC: false, hasTF: false, hasSA: false, hasEssay: true,
    tfScoringRule: "Đề thi Tự luận 100% (không trắc nghiệm, không tài liệu, không máy tính cầm tay).",
    defaultExamCodes: ["KH1", "KH2", "KH3", "KH4"],
    parts: [
      {
        key: "essay",
        shortLabel: "Tự luận: 2 vòng (9 câu)",
        fullLabel: "PHẦN TỰ LUẬN 2 VÒNG (V1: 5 câu = 20đ | V2: 4 câu = 20đ | Tổng = 40,0 điểm)",
        questionCount: 9, itemCount: 9, points: 40.0,
        pointPerItemText: "V1: 5–3–2–5–5 | V2: 4–5–6–5",
        breakdownText: "100% Tự luận — Không tài liệu & Không MTCT",
      },
    ],
    units: [
      {
        id: "kh_v1_c1", chapterOrder: 1,
        chapterTitle: "VÒNG 1 (180 phút – 20,0 điểm | 5 câu)",
        unitTitle: "Câu 1 (5,0đ): Giải PT bậc 4 & BĐT lượng giác trong tam giác",
        percentText: "12,5%", pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V1.C1 (5,0đ)" }, boldEssay: true,
        specVD: "Giải phương trình bậc 4 và chứng minh bất đẳng thức lượng giác trong tam giác.",
      },
      {
        id: "kh_v1_c2", chapterOrder: 1,
        chapterTitle: "VÒNG 1 (180 phút – 20,0 điểm | 5 câu)",
        unitTitle: "Câu 2 (3,0đ): Tham số hệ đường tròn & BPT lôgarit có nghiệm duy nhất",
        percentText: "7,5%", pointsText: "3,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V1.C2 (3,0đ)" }, boldEssay: true,
        specVD: "Tìm tham số để hệ đường tròn / BPT lôgarit có nghiệm duy nhất.",
      },
      {
        id: "kh_v1_c3", chapterOrder: 1,
        chapterTitle: "VÒNG 1 (180 phút – 20,0 điểm | 5 câu)",
        unitTitle: "Câu 3 (2,0đ): BĐT đại số 3 biến chứa căn",
        percentText: "5%", pointsText: "2,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V1.C3 (2,0đ)" }, boldEssay: true,
        specVD: "Chứng minh bất đẳng thức đại số 3 biến chứa căn thức (AM-GM, Cauchy-Schwarz, biến đổi tương đương).",
      },
      {
        id: "kh_v1_c4", chapterOrder: 1,
        chapterTitle: "VÒNG 1 (180 phút – 20,0 điểm | 5 câu)",
        unitTitle: "Câu 4 (5,0đ): Hình học phẳng (trung điểm, phân giác)",
        percentText: "12,5%", pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V1.C4 (5,0đ)" }, boldEssay: true,
        specVD: "Hình học phẳng chứng minh tính chất trung điểm, đường phân giác, đồng quy/thẳng hàng.",
      },
      {
        id: "kh_v1_c5", chapterOrder: 1,
        chapterTitle: "VÒNG 1 (180 phút – 20,0 điểm | 5 câu)",
        unitTitle: "Câu 5 (5,0đ): Số học dãy số nguyên & tập ước nguyên tố vô hạn",
        percentText: "12,5%", pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V1.C5 (5,0đ)" }, boldEssay: true,
        specVD: "Dãy số nguyên và chứng minh tập ước nguyên tố là vô hạn.",
      },
      {
        id: "kh_v2_c1", chapterOrder: 2,
        chapterTitle: "VÒNG 2 (180 phút – 20,0 điểm | 4 câu)",
        unitTitle: "Câu 1 (4,0đ): Dãy số truy hồi phân thức & giới hạn",
        percentText: "10%", pointsText: "4,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V2.C1 (4,0đ)" }, boldEssay: true,
        specVD: "Khảo sát tính đơn điệu/chặn và tìm giới hạn dãy số truy hồi phân thức.",
      },
      {
        id: "kh_v2_c2", chapterOrder: 2,
        chapterTitle: "VÒNG 2 (180 phút – 20,0 điểm | 4 câu)",
        unitTitle: "Câu 2 (5,0đ): Phương trình hàm trên R",
        percentText: "12,5%", pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V2.C2 (5,0đ)" }, boldEssay: true,
        specVD: "Giải phương trình hàm xác định trên tập số thực $\\mathbb{R}$.",
      },
      {
        id: "kh_v2_c3", chapterOrder: 2,
        chapterTitle: "VÒNG 2 (180 phút – 20,0 điểm | 4 câu)",
        unitTitle: "Câu 3 (6,0đ): Hình học phẳng Olympic (điểm cố định, quỹ tích)",
        percentText: "15%", pointsText: "6,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V2.C3 (6,0đ)" }, boldEssay: true,
        specVD: "Chứng minh đường đi qua điểm cố định hoặc xác định quỹ tích điểm trong hình học phẳng Olympic.",
      },
      {
        id: "kh_v2_c4", chapterOrder: 2,
        chapterTitle: "VÒNG 2 (180 phút – 20,0 điểm | 4 câu)",
        unitTitle: "Câu 4 (5,0đ): Tổ hợp rời rạc / Nguyên lí Dirichlet ứng dụng",
        percentText: "12,5%", pointsText: "5,0đ",
        mc: {}, tf: {}, sa: {}, essay: { vd: "V2.C4 (5,0đ)" }, boldEssay: true,
        specVD: "Tổ hợp rời rạc và ứng dụng nguyên lí Dirichlet.",
      },
    ],
    promptConstraints: [
      "Đề HSG cấp tỉnh THPT – Sở GD&ĐT Khánh Hòa (2026–2027), 100% TỰ LUẬN, KHÔNG sử dụng tài liệu và máy tính cầm tay.",
      "Các mảng \"mc\", \"tf\", \"sa\" PHẢI để rỗng [].",
      "Tuân thủ CHÍNH XÁC vòng thi giáo viên chọn (Cả 2 vòng = 9 câu / 40,0đ; hoặc Vòng 1 = 5 câu / 20,0đ [5–3–2–5–5]; hoặc Vòng 2 = 4 câu / 20,0đ [4–5–6–5]).",
      "Lời giải trình bày chặt chẽ, rõ ràng, không yêu cầu máy tính cầm tay.",
    ],
    scoringSummaryNote: "Thang 40,0 (2 vòng × 180p): V1 (5–3–2–5–5 = 20,0đ) + V2 (4–5–6–5 = 20,0đ). Không tài liệu & Không MTCT.",
  },
];
