// ============================================================================
// ĐỢT 5: MẪU 19 — TOÁN 12 CUỐI HK1 SỞ GD&ĐT TỈNH NGHỆ AN (2026–2027)
// 100% TNKQ (34 lệnh / 22 câu) — Ma trận theo 3 Năng lực Toán học (NL1–NL2–NL3)
// Isolated Additive-Only Data Module — appends cleanly after Batch 1–4
// ============================================================================

import type { ProvincialExamTemplate } from "./provincialExamTemplates2026";

export const PROVINCIAL_EXAM_TEMPLATES_2026_BATCH5: ProvincialExamTemplate[] = [
  // =========================================================================
  // 19. SỞ GD&ĐT TỈNH NGHỆ AN — TOÁN 12 — CUỐI HK1 (2026–2027, 3 NĂNG LỰC)
  // =========================================================================
  {
    id: "prov_na_2026_toan12_ck1",
    optionLabel:
      "[Sở GD Nghệ An 2026-2027] Cuối HK1 - Toán 12 (100% TNKQ - Ma trận 3 Năng lực: 90 phút)",
    provinceShort: "Tỉnh Nghệ An",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH NGHỆ AN",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    semesterLabel: "Cuối HK1",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis:
      "Khung Ma trận 3 Năng lực Toán học (100% TNKQ – Tô phiếu TLTN) chuẩn Sở GD&ĐT tỉnh Nghệ An",
    totalQuestionsText:
      "34 lệnh hỏi (22 câu) / 10,00 điểm: 12 NLC (I.1–I.12) + 4 Đ/S (II.1–II.4, 16 lệnh) + 6 TLN (III.1–III.6)",
    levelRatioText:
      "40% Nhận biết (16 lệnh – 4,00đ) – 30% Thông hiểu (10 lệnh – 3,00đ) – 30% Vận dụng (8 lệnh – 3,00đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasCompetencyCodes: true,
    saMaxChars: 4,
    tfScoringRule:
      "Dạng thức 2 (II.1 – II.4) gồm 4 câu Đúng/Sai (16 lệnh a, b, c, d), chấm bậc thang: đúng 1 ý = 0,10đ; đúng 2 ý = 0,25đ; đúng 3 ý = 0,50đ; đúng cả 4 ý = 1,00đ.",
    defaultExamCodes: ["121", "122", "123", "124"],
    competencyMatrix: {
      enabled: true,
      specialNotes: [
        "Hình thức Trắc nghiệm khách quan 100% (tô phiếu TLTN), gồm 3 Dạng thức: Dạng 1 (I.1–I.12: 0,25đ/câu), Dạng 2 (II.1–II.4: chấm bậc thang 0,1–0,25–0,5–1,0), Dạng 3 (III.1–III.6: 0,50đ/câu).",
        "Tỉ lệ phân bố theo 3 Năng lực Toán học: NL1 Tư duy & Lập luận 52,5% (5,25đ) – NL2 Giải quyết vấn đề 22,5% (2,25đ) – NL3 Mô hình hóa 25,0% (2,50đ).",
        "Tất cả 6 lệnh thuộc NL3 (Mô hình hóa Toán học): II.2d, II.3d, III.3, III.4, III.5, III.6 BẮT BUỘC là bài toán thực tiễn.",
      ],
      footerCommandTotals: {
        td: { nb: "16", th: "5", vd: "—" },
        gq: { nb: "—", th: "5", vd: "2" },
        mh: { nb: "—", th: "—", vd: "6" },
        totalText: "34 lệnh (22 câu)",
      },
      footerPointTotals: {
        td: { nb: "4,00", th: "1,25", vd: "—" },
        gq: { nb: "—", th: "1,75", vd: "0,50" },
        mh: { nb: "—", th: "—", vd: "2,50" },
        totalText: "10,00 điểm",
      },
      footerCompetencySummary: {
        tdText: "52,5% (5,25 điểm)",
        gqText: "22,5% (2,25 điểm)",
        mhText: "25,0% (2,50 điểm)",
        totalText: "100% (10,00đ)",
      },
      footerLevelRowLabel: "Đối chiếu mức độ nhận thức (40 – 30 – 30)",
      footerLevelSummaryText:
        "Biết: 16 lệnh = 4,00 điểm (40%)  |  Hiểu: 10 lệnh = 3,00 điểm (30%)  |  Vận dụng (VD): 8 lệnh = 3,00 điểm (30%)  |  10,00 đ (100%)",
    },
    parts: [
      {
        key: "mc",
        shortLabel: "Dạng 1: I.1–I.12 (12 NLC)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (3,00 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "10 NB (I.1–I.4, I.6–I.8, I.10–I.12) + 2 TH (I.5, I.9)",
      },
      {
        key: "tf",
        shortLabel: "Dạng 2: II.1–II.4 (4 Đ/S)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,00 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0đ / câu (0,1 – 0,25 – 0,5 – 1,0)",
        breakdownText: "6 NB + 6 TH + 4 VD (16 lệnh)",
        scoringRule: "Bậc thang 0,1 – 0,25 – 0,5 – 1,0",
      },
      {
        key: "sa",
        shortLabel: "Dạng 3: III.1–III.6 (6 TLN)",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (3,00 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,50 điểm / câu",
        breakdownText: "2 TH (III.1, III.2) + 4 VD Mô hình hóa (III.3–III.6)",
      },
    ],
    units: [
      {
        id: "na12_c1",
        chapterOrder: 1,
        chapterTitle: "CHƯƠNG I. ỨNG DỤNG ĐẠO HÀM",
        unitTitle:
          "1.1. Tính đơn điệu và cực trị; 1.2. GTLN, GTNN; 1.3. Đường tiệm cận; 1.4. Khảo sát sự biến thiên và vẽ đồ thị; 1.5. Ứng dụng đạo hàm giải quyết các bài toán thực tế",
        percentText: "42,5%",
        pointsText: "4,25 điểm",
        mc: { nb: "I.1, I.2, I.3, I.4", th: "I.5" },
        tf: {
          nb: "II.1a, II.1b, II.2a",
          th: "II.1c, II.2b, II.2c",
          vd: "II.1d, II.2d",
        },
        sa: { vd: "III.3, III.5" },
        essay: {},
        competencyNote:
          "NL3 Mô hình hóa (II.2d, III.3, III.5) bắt buộc là bài toán thực tiễn ứng dụng đạo hàm",
        competencyCells: {
          td: {
            nb: "I.1, I.2, I.3, I.4, II.1a, II.1b, II.2a",
            th: "I.5, II.1c, II.2b",
          },
          gq: { th: "II.2c", vd: "II.1d" },
          mh: { vd: "II.2d, III.3, III.5" },
          commandsText: "14 lệnh",
        },
        specNB:
          "Nhận biết tính đơn điệu, cực trị, GTLN/GTNN, đường tiệm cận và dạng đồ thị hàm số từ BBT/đồ thị (I.1–I.4 [NL1-TD]; II.1a, II.1b, II.2a [NL1-TD]).",
        specTH:
          "Xác định khoảng đơn điệu, cực trị, tiệm cận hoặc tương giao của hàm bậc ba/phân thức (I.5, II.1c, II.2b [NL1-TD]); giải bài toán biến thiên/GTLN-GTNN trên đoạn (II.2c [NL2-GQ]).",
        specVD:
          "Giải quyết bài toán chứa tham số hoặc biện luận nghiệm/cực trị nâng cao (II.1d [NL2-GQ]); mô hình hóa và giải bài toán thực tiễn tối ưu bằng đạo hàm (II.2d, III.3, III.5 [NL3-MH]).",
      },
      {
        id: "na12_c2",
        chapterOrder: 2,
        chapterTitle: "CHƯƠNG II. VECTƠ VÀ HỆ TRỤC TỌA ĐỘ",
        unitTitle:
          "2.1. Vectơ trong không gian; 2.2. Hệ trục tọa độ trong không gian; 2.3. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "35,0%",
        pointsText: "3,50 điểm",
        mc: { nb: "I.6, I.7, I.8", th: "I.9" },
        tf: { nb: "II.3a, II.3b", th: "II.3c", vd: "II.3d" },
        sa: { th: "III.1", vd: "III.4, III.6" },
        essay: {},
        competencyNote:
          "NL3 Mô hình hóa (II.3d, III.4, III.6) bắt buộc là bài toán thực tiễn trong không gian Oxyz",
        competencyCells: {
          td: {
            nb: "I.6, I.7, I.8, II.3a, II.3b",
            th: "I.9",
          },
          gq: { th: "II.3c, III.1" },
          mh: { vd: "II.3d, III.4, III.6" },
          commandsText: "11 lệnh",
        },
        specNB:
          "Nhận biết phép toán vectơ trong không gian, tọa độ điểm, tọa độ vectơ, hình chiếu vuông góc trên trục/mặt phẳng tọa độ (I.6, I.7, I.8, II.3a, II.3b [NL1-TD]).",
        specTH:
          "Tính tọa độ tổng/hiệu, trung điểm, trọng tâm, tích vô hướng (I.9 [NL1-TD]); tính độ dài, góc giữa hai vectơ hoặc tìm điểm thỏa điều kiện hình học trong $Oxyz$ (II.3c, III.1 [NL2-GQ]).",
        specVD:
          "Mô hình hóa bài toán thực tiễn định vị không gian 3D (drone, thiết bị bay, cột ăng-ten, cân bằng lực) bằng hệ trục tọa độ $Oxyz$ (II.3d, III.4, III.6 [NL3-MH]).",
      },
      {
        id: "na12_c3",
        chapterOrder: 3,
        chapterTitle: "CHƯƠNG III. CÁC SỐ ĐẶC TRƯNG CỦA MẪU GHÉP NHÓM",
        unitTitle:
          "3.1. Khoảng biến thiên và khoảng tứ phân vị; 3.2. Phương sai và độ lệch chuẩn",
        percentText: "22,5%",
        pointsText: "2,25 điểm",
        mc: { nb: "I.10, I.11, I.12" },
        tf: { nb: "II.4a", th: "II.4b, II.4c", vd: "II.4d" },
        sa: { th: "III.2" },
        essay: {},
        competencyCells: {
          td: {
            nb: "I.10, I.11, I.12, II.4a",
            th: "II.4b",
          },
          gq: { th: "II.4c, III.2", vd: "II.4d" },
          mh: {},
          commandsText: "9 lệnh",
        },
        specNB:
          "Nhận biết công thức và ý nghĩa khoảng biến thiên $R$, tứ phân vị, phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (I.10, I.11, I.12, II.4a [NL1-TD]).",
        specTH:
          "Tính khoảng biến thiên, các tứ phân vị $Q_1, Q_2, Q_3$ và khoảng tứ phân vị $\\Delta_Q$ (II.4b [NL1-TD]); tính phương sai $s^2$ và độ lệch chuẩn $s$ từ bảng số liệu ghép nhóm (II.4c, III.2 [NL2-GQ]).",
        specVD:
          "So sánh mức độ phân tán của hai mẫu số liệu ghép nhóm hoặc phân tích số liệu tìm giá trị bất thường dựa trên $\\Delta_Q$ và $s$ (II.4d [NL2-GQ]).",
      },
    ],
    summarySubTable: [
      {
        levelLabel: "Nhận biết",
        detailText:
          "16 lệnh (NL1-TD): 10 NLC (I.1–I.4, I.6–I.8, I.10–I.12) + 6 lệnh Đ/S (II.1a, II.1b, II.2a, II.3a, II.3b, II.4a)",
        pointsText: "4,00đ",
        percentText: "40%",
      },
      {
        levelLabel: "Thông hiểu",
        detailText:
          "10 lệnh: 5 NL1-TD (I.5, I.9, II.1c, II.2b, II.4b = 1,25đ) + 5 NL2-GQ (II.2c, II.3c, II.4c, III.1, III.2 = 1,75đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Vận dụng",
        detailText:
          "8 lệnh: 2 NL2-GQ (II.1d, II.4d = 0,50đ) + 6 NL3-MH thực tiễn (II.2d, II.3d, III.3, III.4, III.5, III.6 = 2,50đ)",
        pointsText: "3,00đ",
        percentText: "30%",
      },
      {
        levelLabel: "Tổng cộng",
        detailText:
          "34 lệnh (22 câu) | NL1: 52,5% (5,25đ) – NL2: 22,5% (2,25đ) – NL3: 25,0% (2,50đ)",
        pointsText: "10,00đ",
        percentText: "100%",
      },
    ],
    promptConstraints: [
      "Tuân thủ chặt khung Ma trận 3 Năng lực Sở GD&ĐT tỉnh Nghệ An (Toán 12 Cuối HK1, 100% TNKQ, 90 phút, 34 lệnh / 22 câu): KHÔNG sinh Tự luận (essay = []).",
      "Phần I (mc): ĐÚNG 12 câu với codeLabel chính xác từ 'I.1' đến 'I.12': I.1–I.4 (Ch.I, NB, NL1-TD), I.5 (Ch.I, TH, NL1-TD); I.6–I.8 (Ch.II, NB, NL1-TD), I.9 (Ch.II, TH, NL1-TD); I.10–I.12 (Ch.III, NB, NL1-TD).",
      "Phần II (tf): ĐÚNG 4 câu với codeLabel 'II.1', 'II.2', 'II.3', 'II.4', mỗi câu gồm 4 lệnh a, b, c, d với mức độ và mã năng lực chính xác:\n  - II.1 (Ch.I): a (NB, NL1-TD), b (NB, NL1-TD), c (TH, NL1-TD), d (VD, NL2-GQ).\n  - II.2 (Ch.I): a (NB, NL1-TD), b (TH, NL1-TD), c (TH, NL2-GQ), d (VD, NL3-MH — BẮT BUỘC bài toán thực tiễn).\n  - II.3 (Ch.II Oxyz): a (NB, NL1-TD), b (NB, NL1-TD), c (TH, NL2-GQ), d (VD, NL3-MH — BẮT BUỘC bài toán thực tiễn không gian Oxyz).\n  - II.4 (Ch.III Thống kê ghép nhóm): a (NB, NL1-TD), b (TH, NL1-TD), c (TH, NL2-GQ), d (VD, NL2-GQ).",
      "Phần III (sa): ĐÚNG 6 câu với codeLabel chính xác từ 'III.1' đến 'III.6' (mỗi đáp án trường 'answer' tối đa 4 kí tự):\n  - III.1 (Ch.II, TH, NL2-GQ)\n  - III.2 (Ch.III, TH, NL2-GQ)\n  - III.3 (Ch.I, VD, NL3-MH — BẮT BUỘC bài toán thực tiễn ứng dụng đạo hàm)\n  - III.4 (Ch.II, VD, NL3-MH — BẮT BUỘC bài toán thực tiễn không gian Oxyz)\n  - III.5 (Ch.I, VD, NL3-MH — BẮT BUỘC bài toán thực tiễn ứng dụng đạo hàm)\n  - III.6 (Ch.II, VD, NL3-MH — BẮT BUỘC bài toán thực tiễn không gian Oxyz).",
      "Gắn đầy đủ trường competencyCode cho mọi câu/lệnh theo đúng 3 năng lực: 'NL1-TD', 'NL2-GQ', 'NL3-MH'.",
    ],
    scoringSummaryNote:
      "100% TNKQ (34 lệnh / 22 câu): I.1–I.12 (0,25đ/câu = 3,00đ) | II.1–II.4 (bậc thang 0,1–0,25–0,5–1,0 = 4,00đ) | III.1–III.6 (0,50đ/câu = 3,00đ). NL1: 52,5% – NL2: 22,5% – NL3: 25,0% | 40% Biết – 30% Hiểu – 30% VD.",
  },
];
