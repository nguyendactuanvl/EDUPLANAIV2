// ============================================================================
// ĐỢT 9: MẪU 28 – 30 (TOÁN 12 — 2026–2027)
// - Mẫu 28: Sở GD&ĐT TP. Hồ Chí Minh — Cuối HK1 Toán 12 (CV 3086/SGDĐT-GDPT)
// - Mẫu 29: Sở GD&ĐT tỉnh Đồng Nai — Cuối HK1 Toán 12 (KH 7209/KH-SGDĐT)
// - Mẫu 30: Sở GD&ĐT tỉnh Đồng Nai — Cuối HK2 Toán 12 (KH 7209/KH-SGDĐT)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–8
// ============================================================================

import type {
  FiveCompetencyMatrixConfig,
  ProvincialExamTemplate,
} from "./provincialExamTemplates2026";

const DONG_NAI_5_COMPETENCY_MATRIX: FiveCompetencyMatrixConfig = {
  title:
    "BẢNG PHÂN HÓA MA TRẬN THEO 05 NĂNG LỰC TOÁN HỌC & 03 CẤP ĐỘ TƯ DUY (NB – TH – VD)",
  rows: [
    {
      order: 1,
      competencyName: "Tư duy và lập luận toán học",
      p1: { nb: "2", th: "2", vd: "1" },
      p2: { nb: "2", th: "1" },
      p3: { nb: "1", th: "1", vd: "1" },
      p4: {},
      totalCommands: 11,
    },
    {
      order: 2,
      competencyName: "Mô hình hóa toán học",
      p1: {},
      p2: { nb: "1", th: "2", vd: "1" },
      p3: {},
      p4: { vd: "1" },
      totalCommands: 5,
    },
    {
      order: 3,
      competencyName: "Giải quyết vấn đề toán học",
      p1: { vd: "1" },
      p2: { nb: "2", th: "1", vd: "2" },
      p3: {},
      p4: { vd: "1" },
      totalCommands: 7,
    },
    {
      order: 4,
      competencyName: "Giao tiếp toán học",
      p1: { nb: "2", th: "2" },
      p2: { nb: "1", vd: "1" },
      p3: { nb: "1" },
      p4: {},
      totalCommands: 7,
    },
    {
      order: 5,
      competencyName: "Sử dụng công cụ, phương tiện học toán",
      p1: { vd: "2" },
      p2: { th: "1", vd: "1" },
      p3: {},
      p4: {},
      totalCommands: 4,
    },
  ],
  totals: {
    p1: { nb: "4", th: "4", vd: "4" },
    p2: { nb: "6", th: "5", vd: "5" },
    p3: { nb: "2", th: "1", vd: "1" },
    p4: { nb: "0", th: "0", vd: "2" },
    totalCommands: 34,
    levelSummaryText:
      "Nhận biết: 12 lệnh (4 P1 + 6 P2 + 2 P3)  |  Thông hiểu: 10 lệnh (4 P1 + 5 P2 + 1 P3)  |  Vận dụng: 12 lệnh (4 P1 + 5 P2 + 1 P3 + 2 P4)  |  Tổng: 34 lệnh – 10,0 điểm",
  },
};

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH9: ProvincialExamTemplate[] = [
  // =========================================================================
  // 28. SỞ GD&ĐT TP. HỒ CHÍ MINH — TOÁN 12 — CUỐI HK1 (CV 3086/SGDĐT-GDPT)
  // =========================================================================
  {
    id: "prov_hcm_2026_toan12_ck1",
    optionLabel:
      "[Sở GD TP. Hồ Chí Minh 2026-2027] Cuối HK1 - Toán 12 (CV 3086 - 100% TNKQ: 4 mức độ NB-TH-VD-VDC)",
    provinceShort: "TP. Hồ Chí Minh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HỒ CHÍ MINH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Công văn số 3086/SGDĐT-GDPT – Sở GD&ĐT TP. Hồ Chí Minh (100% TNKQ – 34 lệnh hỏi – 4 mức độ NB/TH/VD/VDC)",
    totalQuestionsText:
      "34 lệnh hỏi / 10,0 điểm: 12 câu P.I (3,0đ) + 4 câu P.II [16 ý] (4,0đ) + 6 câu P.III (3,0đ)",
    levelRatioText:
      "35% NB (3,5đ) – 40% TH (4,0đ) – 15% VD (1,5đ) – 10% VDC (1,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasFourLevels: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần II (Đúng – Sai): 4 câu / 16 ý, chấm bậc thang chuẩn Bộ GD&ĐT (1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ), tổng 4,0 điểm.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I: 12 NLC (C1–C12)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM 4 LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "10 NB (C1–C10) + 2 TH (C11, C12)",
      },
      {
        key: "tf",
        shortLabel: "Phần II: 4 Đ/S (16 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "8 NB + 6 TH + 2 VD (Câu 1 – Câu 4)",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần III: 6 TLN (C1–C6)",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (3,0 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "3 TH (C1, C4, C6) + 1 VD (C2) + 2 VDC (C3, C5)",
      },
    ],
    units: [
      // Chương I (5,0 điểm)
      {
        id: "hcm12_1_1",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,0 điểm)",
        unitTitle: "Tính đơn điệu và cực trị của hàm số",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "C1, C2", th: "C11" },
        tf: { nb: "1a, 1b, 2a, 2b", th: "1c, 1d, 2c" },
        sa: { th: "TLN C1", vd: "TLN C2" },
        essay: {},
        competencyNote:
          "Đ/S Câu 1 [1a(NB), 1b(NB), 1c(TH), 1d(TH)] & Câu 2 [2a(NB), 2b(NB), 2c(TH), 2d(VD GTLN-GTNN thực tiễn)]; TLN C2 là bài toán thực tiễn.",
        specNB:
          "Nhận biết khoảng đơn điệu, điểm cực trị và giá trị cực trị từ BBT hoặc đồ thị (C1, C2; Đ/S 1a, 1b, 2a, 2b).",
        specTH:
          "Tìm khoảng đơn điệu, điểm cực trị, cực trị hàm hợp/biểu thức tường minh (C11; Đ/S 1c, 1d, 2c; TLN C1).",
        specVD:
          "Vận dụng tính đơn điệu và cực trị giải bài toán thực tiễn (TLN C2).",
      },
      {
        id: "hcm12_1_2",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,0 điểm)",
        unitTitle: "Giá trị lớn nhất – Giá trị nhỏ nhất của hàm số",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C3" },
        tf: { vd: "2d" },
        sa: { vdc: "TLN C3" },
        essay: {},
        specNB:
          "Nhận biết GTLN, GTNN của hàm số trên đoạn $[a; b]$ qua đồ thị hoặc BBT (C3).",
        specVD:
          "Vận dụng GTLN–GTNN giải bài toán thực tiễn (Đ/S 2d).",
        specVDC:
          "Giải bài toán GTLN–GTNN nâng cao/chứa tham số hoặc tối ưu thực tiễn phức hợp (TLN C3).",
      },
      {
        id: "hcm12_1_3",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,0 điểm)",
        unitTitle: "Đường tiệm cận của đồ thị hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C4" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "Kèm các ý nhận biết/tính tiệm cận lồng ghép trong Câu 1 & Câu 2 Đ/S.",
        specNB:
          "Nhận biết đường tiệm cận đứng, tiệm cận ngang và tiệm cận xiên của đồ thị hàm số (C4 và ý liên quan trong Đ/S).",
      },
      {
        id: "hcm12_1_4",
        chapterOrder: 1,
        chapterTitle:
          "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,0 điểm)",
        unitTitle:
          "Khảo sát sự biến thiên, vẽ đồ thị & Ứng dụng thực tiễn",
        percentText: "15%",
        pointsText: "1,5đ",
        mc: { nb: "C5" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote:
          "Kèm bài toán tối ưu kinh tế, kĩ thuật, hình học ở mức VD/VDC (lồng ghép Đ/S 2d, TLN C2, TLN C3).",
        specNB:
          "Nhận dạng đồ thị hàm bậc ba, phân thức bậc nhất/bậc nhất, bậc hai/bậc nhất (C5).",
        specVD:
          "Mô hình hóa bài toán tối ưu kinh tế, kĩ thuật, hình học (kết hợp Đ/S 2d, TLN C2).",
        specVDC:
          "Giải quyết bài toán tối ưu thực tiễn tổng hợp mức vận dụng cao (kết hợp TLN C3).",
      },
      // Chương II (2,75 điểm)
      {
        id: "hcm12_2_1",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (2,75 điểm)",
        unitTitle: "Vectơ trong không gian",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "C6" },
        tf: { nb: "3a, 3b", th: "3c", vd: "3d" },
        sa: { th: "TLN C4", vdc: "TLN C5" },
        essay: {},
        competencyNote:
          "Đ/S Câu 3 [3a(NB), 3b(NB), 3c(TH), 3d(VD)] & TLN C4(TH), TLN C5(VDC cực trị độ dài/mô hình hóa 3D) liên kết cả Chương II.",
        specNB:
          "Nhận biết phép toán vectơ trong không gian, quy tắc hình hộp (C6; Đ/S 3a, 3b).",
        specTH:
          "Tính góc, độ dài, tích vô hướng vectơ trong không gian (Đ/S 3c; TLN C4).",
        specVD:
          "Vận dụng vectơ và tọa độ giải bài toán không gian thực tiễn (Đ/S 3d).",
        specVDC:
          "Giải bài toán cực trị độ dài vectơ hoặc mô hình hóa 3D phức hợp (TLN C5).",
      },
      {
        id: "hcm12_2_2",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (2,75 điểm)",
        unitTitle: "Hệ trục tọa độ Oxyz",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C7" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "Phối hợp với các ý tọa độ trong Đ/S Câu 3 và TLN C4, C5.",
        specNB:
          "Xác định tọa độ điểm, tọa độ vectơ, hình chiếu vuông góc trên trục/mặt phẳng tọa độ trong $Oxyz$ (C7).",
      },
      {
        id: "hcm12_2_3",
        chapterOrder: 2,
        chapterTitle:
          "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (2,75 điểm)",
        unitTitle: "Biểu thức tọa độ của các phép toán vectơ",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { th: "C12" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "Phối hợp với Đ/S 3c, 3d và TLN C4, C5.",
        specTH:
          "Tính tọa độ tổng/hiệu, trung điểm, trọng tâm, tích vô hướng và góc giữa hai vectơ trong $Oxyz$ (C12).",
      },
      // Chương III (2,25 điểm)
      {
        id: "hcm12_3_1",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (2,25 điểm)",
        unitTitle: "Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C8, C9" },
        tf: { nb: "4a, 4b", th: "4c, 4d" },
        sa: { th: "TLN C6" },
        essay: {},
        competencyNote: "Đ/S Câu 4 [4a(NB), 4b(NB), 4c(TH), 4d(TH)] & TLN C6(TH) liên kết Chương III.",
        specNB:
          "Nhận biết công thức khoảng biến thiên $R$, tứ phân vị và nhóm chứa tứ phân vị (C8, C9; Đ/S 4a, 4b).",
        specTH:
          "Tính khoảng tứ phân vị $\\Delta_Q$, phương sai và độ lệch chuẩn của mẫu số liệu ghép nhóm (Đ/S 4c, 4d; TLN C6).",
      },
      {
        id: "hcm12_3_2",
        chapterOrder: 3,
        chapterTitle:
          "Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (2,25 điểm)",
        unitTitle: "Phương sai và độ lệch chuẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C10" },
        tf: {},
        sa: {},
        essay: {},
        competencyNote: "Phối hợp tính toán phương sai/độ lệch chuẩn trong Đ/S 4c, 4d và TLN C6.",
        specNB:
          "Nhận biết công thức phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (C10).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "10 câu P.I (C1–C10) + 8 ý P.II (1a, 1b, 2a, 2b, 3a, 3b, 4a, 4b)",
        pointsText: "3,5đ",
        percentText: "35%",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "2 câu P.I (C11, C12) + 6 ý P.II (1c, 1d, 2c, 3c, 4c, 4d) + 3 câu P.III (C1, C4, C6)",
        pointsText: "4,0đ",
        percentText: "40%",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "2 ý P.II (2d, 3d) + 1 câu P.III (C2 – bài toán thực tiễn)",
        pointsText: "1,5đ",
        percentText: "15%",
      },
      {
        levelLabel: "Vận dụng cao (VDC)",
        detailText: "2 câu P.III (C3 – tối ưu/GTLN-GTNN nâng cao; C5 – cực trị độ dài/mô hình hóa 3D)",
        pointsText: "1,0đ",
        percentText: "10%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh hỏi (12 NLC + 4 Đ/S [16 ý] + 6 TLN) – 100% TNKQ theo CV 3086",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt Công văn 3086/SGDĐT-GDPT Sở GD&ĐT TP. Hồ Chí Minh (Toán 12 Cuối HK1, 90 phút, 100% TNKQ, essay = []):",
      "Phần I (mc): ĐÚNG 12 câu (C1–C12): C1–C2 (NB Đơn điệu & cực trị), C3 (NB GTLN–GTNN), C4 (NB Đường tiệm cận), C5 (NB Khảo sát & nhận dạng đồ thị), C6 (NB Vectơ trong không gian), C7 (NB Hệ trục Oxyz), C8–C9 (NB Khoảng biến thiên & tứ phân vị), C10 (NB Phương sai & độ lệch chuẩn), C11 (TH Đơn điệu & cực trị), C12 (TH Biểu thức tọa độ vectơ Oxyz).",
      "Phần II (tf): ĐÚNG 4 câu (16 ý) theo đúng mức độ: Câu 1 (Chương I: 1a NB, 1b NB, 1c TH, 1d TH — kết hợp đơn điệu, cực trị, tiệm cận); Câu 2 (Chương I: 2a NB, 2b NB, 2c TH, 2d VD bài toán thực tiễn GTLN–GTNN/tối ưu); Câu 3 (Chương II Oxyz: 3a NB, 3b NB, 3c TH, 3d VD thực tiễn không gian); Câu 4 (Chương III Mẫu ghép nhóm: 4a NB, 4b NB, 4c TH, 4d TH — kết hợp khoảng biến thiên, tứ phân vị, phương sai, độ lệch chuẩn).",
      "Phần III (sa): ĐÚNG 6 câu (đáp số tối đa 4 kí tự): C1 (TH: Đơn điệu & cực trị), C2 (VD: Bài toán thực tiễn ứng dụng đạo hàm), C3 (VẬN DỤNG CAO: GTLN–GTNN / tối ưu kinh tế, kĩ thuật, hình học), C4 (TH: Vectơ & tọa độ Oxyz), C5 (VẬN DỤNG CAO: Cực trị độ dài / mô hình hóa 3D trong Oxyz), C6 (TH: Mẫu số liệu ghép nhóm).",
    ],
    scoringSummaryNote:
      "P.I (12 câu): 0,25đ/câu = 3,0đ | P.II (4 câu Đ/S): bậc thang 0,1–0,25–0,5–1,0 = 4,0đ | P.III (6 câu TLN): 0,5đ/câu = 3,0đ. Tỉ lệ CV 3086: 35% NB – 40% TH – 15% VD – 10% VDC.",
  },

  // =========================================================================
  // 29. SỞ GD&ĐT TỈNH ĐỒNG NAI — TOÁN 12 — CUỐI HK1 (KH 7209/KH-SGDĐT)
  // =========================================================================
  {
    id: "prov_dn_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Đồng Nai 2026-2027] Cuối HK1 - Toán 12 (KH 7209 - 4 phần & 5 Năng lực: 90 phút)",
    provinceShort: "Tỉnh Đồng Nai",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐỒNG NAI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Kế hoạch số 7209/KH-SGDĐT – Sở GD&ĐT tỉnh Đồng Nai (Cấu trúc 4 phần – 34 lệnh hỏi – Phân hóa 05 Năng lực Toán học)",
    totalQuestionsText:
      "34 câu/ý hỏi – 10,0 điểm: P1 (12 NLC: 3,0đ) + P2 (4 Đ/S [16 ý]: 4,0đ) + P3 (4 TLN: 2,0đ) + P4 (2 Tự luận: 1,0đ)",
    levelRatioText:
      "12 lệnh NB – 10 lệnh TH – 12 lệnh VD (Phân hóa đủ 05 Năng lực Toán học: TDLL 11 | MHH 5 | GQVĐ 7 | GT 7 | CC 4)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    hasCompetencyCodes: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần 2 (TN Đúng/Sai): 4 câu / 16 ý, chấm bậc thang chuẩn Bộ GD&ĐT (0,1 – 0,25 – 0,5 – 1,0đ/câu), tổng 4,0 điểm.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    fiveCompetencyMatrix: DONG_NAI_5_COMPETENCY_MATRIX,
    parts: [
      {
        key: "mc",
        shortLabel: "Phần 1: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM 4 LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "4 NB + 4 TH + 4 VD",
      },
      {
        key: "tf",
        shortLabel: "Phần 2: 4 Đ/S (16 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "6 NB + 5 TH + 5 VD",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần 3: 4 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (2,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 NB + 1 TH + 1 VD",
      },
      {
        key: "essay",
        shortLabel: "Phần 4: 2 Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 VD (1 MHH + 1 GQVĐ)",
      },
    ],
    units: [
      {
        id: "dn12_hk1_c1",
        chapterOrder: 1,
        chapterTitle:
          "Chương 1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (4,5 điểm – 16 lệnh)",
        unitTitle:
          "Tính đơn điệu & cực trị; GTLN–GTNN; Đường tiệm cận; Khảo sát vẽ đồ thị & Ứng dụng thực tiễn",
        percentText: "45%",
        pointsText: "4,5đ",
        mc: { nb: "2 câu", th: "2 câu", vd: "2 câu" },
        tf: { nb: "3 ý", th: "3 ý", vd: "2 ý" },
        sa: { vd: "1 câu" },
        essay: { vd: "1 câu (0,5đ)" },
        boldEssay: true,
        competencyNote:
          "Tổng 16 lệnh: 6 câu P1 + 8 ý P2 (2 câu Đ/S) + 1 câu P3 + 1 câu P4 (Tự luận VD).",
        specNB:
          "Nhận biết tính đơn điệu, cực trị, GTLN–GTNN, đường tiệm cận và dạng đồ thị (2 P1 + 3 ý P2).",
        specTH:
          "Xác định khoảng đơn điệu, cực trị, GTLN–GTNN, tiệm cận và tính chất đồ thị từ biểu thức/BBT (2 P1 + 3 ý P2).",
        specVD:
          "Vận dụng đạo hàm giải quyết bài toán tham số, tương giao và bài toán tối ưu thực tiễn (2 P1 + 2 ý P2 + 1 P3 + 1 P4 Tự luận 0,5đ).",
      },
      {
        id: "dn12_hk1_c2",
        chapterOrder: 2,
        chapterTitle:
          "Chương 2. Vectơ và hệ tọa độ trong không gian (3,5 điểm – 11 lệnh)",
        unitTitle:
          "Vectơ trong không gian; Hệ trục tọa độ Oxyz; Biểu thức tọa độ các phép toán vectơ",
        percentText: "35%",
        pointsText: "3,5đ",
        mc: { nb: "1 câu", th: "1 câu", vd: "2 câu" },
        tf: { nb: "1 ý", th: "1 ý", vd: "2 ý" },
        sa: { nb: "1 câu", th: "1 câu" },
        essay: { vd: "1 câu (0,5đ)" },
        boldEssay: true,
        competencyNote:
          "Tổng 11 lệnh: 4 câu P1 + 4 ý P2 (1 câu Đ/S) + 2 câu P3 + 1 câu P4 (Tự luận VD).",
        specNB:
          "Nhận biết vectơ, quy tắc hình hộp, tọa độ điểm và vectơ trong $Oxyz$ (1 P1 + 1 ý P2 + 1 P3).",
        specTH:
          "Tính tọa độ tổng/hiệu, tích vô hướng, độ dài và góc giữa hai vectơ trong $Oxyz$ (1 P1 + 1 ý P2 + 1 P3).",
        specVD:
          "Vận dụng hệ trục tọa độ $Oxyz$ và biểu thức tọa độ giải bài toán hình học/thực tiễn 3D (2 P1 + 2 ý P2 + 1 P4 Tự luận 0,5đ).",
      },
      {
        id: "dn12_hk1_c3",
        chapterOrder: 3,
        chapterTitle:
          "Chương 3. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (2,0 điểm – 7 lệnh)",
        unitTitle:
          "Khoảng biến thiên và khoảng tứ phân vị; Phương sai và độ lệch chuẩn",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "1 câu", th: "1 câu" },
        tf: { nb: "2 ý", th: "1 ý", vd: "1 ý" },
        sa: { nb: "1 câu" },
        essay: {},
        competencyNote:
          "Tổng 7 lệnh: 2 câu P1 + 4 ý P2 (1 câu Đ/S) + 1 câu P3 + 0 câu P4.",
        specNB:
          "Nhận biết công thức khoảng biến thiên $R$, tứ phân vị, phương sai $s^2$ và độ lệch chuẩn $s$ (1 P1 + 2 ý P2 + 1 P3).",
        specTH:
          "Tính khoảng tứ phân vị $\\Delta_Q$, phương sai và độ lệch chuẩn từ bảng số liệu ghép nhóm (1 P1 + 1 ý P2).",
        specVD:
          "Phân tích, so sánh mức độ phân tán và giá trị bất thường của dữ liệu thực tiễn (1 ý VD P2).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "4 câu P1 + 6 ý P2 + 2 câu P3 (12 lệnh)",
        pointsText: "3,5đ",
        percentText: "35,3% lệnh",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "4 câu P1 + 5 ý P2 + 1 câu P3 (10 lệnh)",
        pointsText: "2,75đ",
        percentText: "29,4% lệnh",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "4 câu P1 + 5 ý P2 + 1 câu P3 + 2 câu P4 Tự luận (12 lệnh)",
        pointsText: "3,75đ",
        percentText: "35,3% lệnh",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh hỏi (4 phần: 12 P1 + 4 Đ/S [16 ý] + 4 P3 + 2 P4 Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt Kế hoạch 7209/KH-SGDĐT Sở GD&ĐT tỉnh Đồng Nai (Toán 12 Cuối HK1, 90 phút, BẮT BUỘC đủ 4 phần kể cả Phần IV Tự luận 2 câu):",
      "Phần 1 (mc): ĐÚNG 12 câu (4 NB, 4 TH, 4 VD): 6 câu Chương 1 (2 NB, 2 TH, 2 VD), 4 câu Chương 2 (1 NB, 1 TH, 2 VD), 2 câu Chương 3 (1 NB, 1 TH).",
      "Phần 2 (tf): ĐÚNG 4 câu (16 ý: 6 NB, 5 TH, 5 VD): Câu 1 & Câu 2 thuộc Chương 1 (8 ý: 3 NB, 3 TH, 2 VD); Câu 3 thuộc Chương 2 (4 ý: 1 NB, 1 TH, 2 VD); Câu 4 thuộc Chương 3 (4 ý: 2 NB, 1 TH, 1 VD).",
      "Phần 3 (sa): ĐÚNG 4 câu (2 NB, 1 TH, 1 VD; đáp số tối đa 4 kí tự): 1 câu Chương 1 (VD), 2 câu Chương 2 (1 NB, 1 TH), 1 câu Chương 3 (NB).",
      "Phần 4 (essay): ĐÚNG 2 câu Tự luận (mỗi câu points: 0.5, level: 'VD'): Câu 1 (Chương 1 — VD năng lực Mô hình hóa toán học / bài toán tối ưu thực tiễn bằng đạo hàm), Câu 2 (Chương 2 — VD năng lực Giải quyết vấn đề toán học trong hệ trục tọa độ Oxyz).",
      "Gắn mã năng lực vào trường competencyCode cho mọi câu/lệnh theo đúng 05 Năng lực Toán học: 'TDLL' (11 lệnh), 'MHH' (5 lệnh), 'GQVĐ' (7 lệnh), 'GT' (7 lệnh), 'CC' (4 lệnh).",
    ],
    scoringSummaryNote:
      "P1 (12 NLC): 3,0đ | P2 (4 Đ/S – 16 ý): 4,0đ | P3 (4 TLN): 2,0đ | P4 (2 Tự luận × 0,5đ): 1,0đ. Phân hóa theo 05 Năng lực Toán học (KH 7209/KH-SGDĐT).",
  },

  // =========================================================================
  // 30. SỞ GD&ĐT TỈNH ĐỒNG NAI — TOÁN 12 — CUỐI HK2 (KH 7209/KH-SGDĐT)
  // =========================================================================
  {
    id: "prov_dn_2026_toan12_ck2",
    optionLabel:
      "[Sở GD Đồng Nai 2026-2027] Cuối HK2 - Toán 12 (KH 7209 - 4 phần & 5 Năng lực: 90 phút)",
    provinceShort: "Tỉnh Đồng Nai",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH ĐỒNG NAI",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ II – MÔN TOÁN 12",
    semesterLabel: "Cuối HK2",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Kế hoạch số 7209/KH-SGDĐT – Sở GD&ĐT tỉnh Đồng Nai (Cấu trúc 4 phần – 34 lệnh hỏi – Phân hóa 05 Năng lực Toán học)",
    totalQuestionsText:
      "34 câu/ý hỏi – 10,0 điểm: P1 (12 NLC: 3,0đ) + P2 (4 Đ/S [16 ý]: 4,0đ) + P3 (4 TLN: 2,0đ) + P4 (2 Tự luận: 1,0đ)",
    levelRatioText:
      "12 lệnh NB – 10 lệnh TH – 12 lệnh VD (Phân hóa đủ 05 Năng lực Toán học: TDLL 11 | MHH 5 | GQVĐ 7 | GT 7 | CC 4)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    hasCompetencyCodes: true,
    saMaxChars: 4,
    tfScoringRule:
      "Phần 2 (TN Đúng/Sai): 4 câu / 16 ý, chấm bậc thang chuẩn Bộ GD&ĐT (0,1 – 0,25 – 0,5 – 1,0đ/câu), tổng 4,0 điểm.",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    fiveCompetencyMatrix: DONG_NAI_5_COMPETENCY_MATRIX,
    parts: [
      {
        key: "mc",
        shortLabel: "Phần 1: 12 NLC",
        fullLabel: "PHẦN I. TRẮC NGHIỆM 4 LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "4 NB + 4 TH + 4 VD",
      },
      {
        key: "tf",
        shortLabel: "Phần 2: 4 Đ/S (16 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "6 NB + 5 TH + 5 VD",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Phần 3: 4 TLN",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (2,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 NB + 1 TH + 1 VD",
      },
      {
        key: "essay",
        shortLabel: "Phần 4: 2 Tự luận",
        fullLabel: "PHẦN IV. TỰ LUẬN (1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 VD (1 MHH + 1 GQVĐ)",
      },
    ],
    units: [
      {
        id: "dn12_hk2_c4",
        chapterOrder: 1,
        chapterTitle:
          "Chương 4. Nguyên hàm và tích phân (3,5 điểm – 11 lệnh)",
        unitTitle:
          "Nguyên hàm; Tích phân; Ứng dụng hình học của tích phân",
        percentText: "35%",
        pointsText: "3,5đ",
        mc: { nb: "1 câu", th: "1 câu", vd: "2 câu" },
        tf: { nb: "1 ý", th: "1 ý", vd: "2 ý" },
        sa: { nb: "1 câu", th: "1 câu" },
        essay: { vd: "1 câu (0,5đ)" },
        boldEssay: true,
        competencyNote:
          "Tổng 11 lệnh: 4 câu P1 + 4 ý P2 (1 câu Đ/S) + 2 câu P3 + 1 câu P4 (Tự luận VD).",
        specNB:
          "Nhận biết bảng nguyên hàm sơ cấp, tính chất tích phân và công thức diện tích/thể tích (1 P1 + 1 ý P2 + 1 P3).",
        specTH:
          "Tìm nguyên hàm thỏa điều kiện ban đầu và tính tích phân xác định cơ bản (1 P1 + 1 ý P2 + 1 P3).",
        specVD:
          "Vận dụng tích phân tính diện tích hình phẳng, thể tích vật thể tròn xoay và bài toán thực tiễn (2 P1 + 2 ý P2 + 1 P4 Tự luận 0,5đ).",
      },
      {
        id: "dn12_hk2_c5",
        chapterOrder: 2,
        chapterTitle:
          "Chương 5. Phương pháp tọa độ trong không gian (4,5 điểm – 16 lệnh)",
        unitTitle:
          "PT mặt phẳng; PT đường thẳng; Góc trong không gian; PT mặt cầu",
        percentText: "45%",
        pointsText: "4,5đ",
        mc: { nb: "2 câu", th: "2 câu", vd: "2 câu" },
        tf: { nb: "3 ý", th: "3 ý", vd: "2 ý" },
        sa: { vd: "1 câu" },
        essay: { vd: "1 câu (0,5đ)" },
        boldEssay: true,
        competencyNote:
          "Tổng 16 lệnh: 6 câu P1 + 8 ý P2 (2 câu Đ/S) + 1 câu P3 + 1 câu P4 (Tự luận VD).",
        specNB:
          "Nhận biết VTPT mặt phẳng, VTCP đường thẳng, tâm và bán kính mặt cầu (2 P1 + 3 ý P2).",
        specTH:
          "Viết PT mặt phẳng, đường thẳng, mặt cầu; tính góc và khoảng cách trong $Oxyz$ (2 P1 + 3 ý P2).",
        specVD:
          "Vận dụng tổng hợp tọa độ không gian giải bài toán vị trí tương đối, góc, khoảng cách và mô hình thực tiễn (2 P1 + 2 ý P2 + 1 P3 + 1 P4 Tự luận 0,5đ).",
      },
      {
        id: "dn12_hk2_c6",
        chapterOrder: 3,
        chapterTitle:
          "Chương 6. Xác suất có điều kiện (2,0 điểm – 7 lệnh)",
        unitTitle:
          "Xác suất có điều kiện; Công thức xác suất toàn phần và công thức Bayes",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "1 câu", th: "1 câu" },
        tf: { nb: "2 ý", th: "1 ý", vd: "1 ý" },
        sa: { nb: "1 câu" },
        essay: {},
        competencyNote:
          "Tổng 7 lệnh: 2 câu P1 + 4 ý P2 (1 câu Đ/S) + 1 câu P3 + 0 câu P4.",
        specNB:
          "Nhận biết công thức xác suất có điều kiện $P(A|B)$, công thức nhân, xác suất toàn phần và Bayes (1 P1 + 2 ý P2 + 1 P3).",
        specTH:
          "Tính xác suất có điều kiện và xác suất toàn phần bằng sơ đồ cây/bảng phân loại (1 P1 + 1 ý P2).",
        specVD:
          "Vận dụng công thức Bayes giải bài toán xác suất hậu nghiệm thực tiễn (1 ý VD P2).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết (NB)",
        detailText: "4 câu P1 + 6 ý P2 + 2 câu P3 (12 lệnh)",
        pointsText: "3,5đ",
        percentText: "35,3% lệnh",
      },
      {
        levelLabel: "Thông hiểu (TH)",
        detailText: "4 câu P1 + 5 ý P2 + 1 câu P3 (10 lệnh)",
        pointsText: "2,75đ",
        percentText: "29,4% lệnh",
      },
      {
        levelLabel: "Vận dụng (VD)",
        detailText: "4 câu P1 + 5 ý P2 + 1 câu P3 + 2 câu P4 Tự luận (12 lệnh)",
        pointsText: "3,75đ",
        percentText: "35,3% lệnh",
      },
      {
        levelLabel: "Tổng cộng",
        detailText: "34 lệnh hỏi (4 phần: 12 P1 + 4 Đ/S [16 ý] + 4 P3 + 2 P4 Tự luận)",
        pointsText: "10,0đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt Kế hoạch 7209/KH-SGDĐT Sở GD&ĐT tỉnh Đồng Nai (Toán 12 Cuối HK2, 90 phút, BẮT BUỘC đủ 4 phần kể cả Phần IV Tự luận 2 câu):",
      "Phần 1 (mc): ĐÚNG 12 câu (4 NB, 4 TH, 4 VD): 4 câu Chương 4 Nguyên hàm & Tích phân (1 NB, 1 TH, 2 VD), 6 câu Chương 5 Tọa độ Oxyz (2 NB, 2 TH, 2 VD), 2 câu Chương 6 Xác suất có điều kiện (1 NB, 1 TH).",
      "Phần 2 (tf): ĐÚNG 4 câu (16 ý: 6 NB, 5 TH, 5 VD): Câu 1 thuộc Chương 4 (4 ý: 1 NB, 1 TH, 2 VD); Câu 2 & Câu 3 thuộc Chương 5 (8 ý: 3 NB, 3 TH, 2 VD); Câu 4 thuộc Chương 6 (4 ý: 2 NB, 1 TH, 1 VD).",
      "Phần 3 (sa): ĐÚNG 4 câu (2 NB, 1 TH, 1 VD; đáp số tối đa 4 kí tự): 2 câu Chương 4 (1 NB, 1 TH), 1 câu Chương 5 (VD), 1 câu Chương 6 (NB).",
      "Phần 4 (essay): ĐÚNG 2 câu Tự luận (mỗi câu points: 0.5, level: 'VD'): Câu 1 (Chương 4 — VD năng lực Mô hình hóa toán học / bài toán thực tiễn ứng dụng tích phân tính diện tích, thể tích hoặc chuyển động), Câu 2 (Chương 5 — VD năng lực Giải quyết vấn đề toán học về mặt phẳng, đường thẳng, góc hoặc mặt cầu trong Oxyz).",
      "Gắn mã năng lực vào trường competencyCode cho mọi câu/lệnh theo đúng 05 Năng lực Toán học: 'TDLL' (11 lệnh), 'MHH' (5 lệnh), 'GQVĐ' (7 lệnh), 'GT' (7 lệnh), 'CC' (4 lệnh).",
    ],
    scoringSummaryNote:
      "P1 (12 NLC): 3,0đ | P2 (4 Đ/S – 16 ý): 4,0đ | P3 (4 TLN): 2,0đ | P4 (2 Tự luận × 0,5đ): 1,0đ. Phân hóa theo 05 Năng lực Toán học (KH 7209/KH-SGDĐT).",
  },
];
