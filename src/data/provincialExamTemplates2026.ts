// ============================================================================
// BỘ 09 MẪU KIỂM TRA CUỐI HK1 NĂM HỌC 2026–2027 CHUẨN 05 SỞ GD&ĐT
// TP. Huế (Toán 9, 12) | TP. Hải Phòng (Toán 11, 12) | Tỉnh Phú Thọ (Toán 9, 10, 11)
// Tỉnh Cà Mau (Toán 12 - CV 9921) | Tỉnh Hà Tĩnh (Toán 12 - CV 7991)
// Isolated Additive-Only Data Module
// ============================================================================

import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH2 } from "./provincialExamTemplates2026_batch2";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH3 } from "./provincialExamTemplates2026_batch3";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH4 } from "./provincialExamTemplates2026_batch4";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH5 } from "./provincialExamTemplates2026_batch5";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH6 } from "./provincialExamTemplates2026_batch6";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH7 } from "./provincialExamTemplates2026_batch7";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH8 } from "./provincialExamTemplates2026_batch8";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH9 } from "./provincialExamTemplates2026_batch9";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH10 } from "./provincialExamTemplates2026_batch10";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH11 } from "./provincialExamTemplates2026_batch11";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH12 } from "./provincialExamTemplates2026_batch12";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH13 } from "./provincialExamTemplates2026_batch13";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH14 } from "./provincialExamTemplates2026_batch14";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH15 } from "./provincialExamTemplates2026_batch15";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH16 } from "./provincialExamTemplates2026_batch16";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH17 } from "./provincialExamTemplates2026_batch17";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH18 } from "./provincialExamTemplates2026_batch18";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH19 } from "./provincialExamTemplates2026_batch19";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH20 } from "./provincialExamTemplates2026_batch20";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH21_HSG } from "./provincialExamTemplates2026_batch21_hsg";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH22_LD12 } from "./provincialExamTemplates2026_batch22_ld12";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH23_HSG2 } from "./provincialExamTemplates2026_batch23_hsg2";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH24_GL9 } from "./provincialExamTemplates2026_batch24_gl9";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH25_LD_HSG2 } from "./provincialExamTemplates2026_batch25_ld_hsg2";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH26_SONLA } from "./provincialExamTemplates2026_batch26_sonla";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH27_BACNINH } from "./provincialExamTemplates2026_batch27_bacninh";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH28_VINHLOC } from "./provincialExamTemplates2026_batch28_vinhloc";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH29_TOAN12_CK1_7SO } from "./provincialExamTemplates2026_batch29_toan12_ck1_7so";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH30_TOAN12_CK1_TQ_QNI } from "./provincialExamTemplates2026_batch30_toan12_ck1_tq_qni";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH31_HCM_TS10_2027 } from "./provincialExamTemplates2026_batch31_hcm_ts10_2027";
import { PROVINCIAL_EXAM_TEMPLATES_2026_BATCH32_DN_HSG9 } from "./provincialExamTemplates2026_batch32_dn_hsg9";

export type ProvincialTemplateId =
  | "prov_hue_2026_toan9_ck1"
  | "prov_hue_2026_toan12_ck1"
  | "prov_hp_2026_toan11_ck1"
  | "prov_hp_2026_toan12_ck1"
  | "prov_pt_2026_toan9_ck1"
  | "prov_pt_2026_toan10_ck1"
  | "prov_pt_2026_toan11_ck1"
  | "prov_cm_2026_toan12_ck1"
  | "prov_ht_2026_toan12_ck1"
  | "prov_lc_2026_toan12_ck1"
  | "prov_lc_2026_toan9_ck1"
  | "prov_kh_2026_toan9_ck1"
  | "prov_kh_2026_toan9_ck2"
  | "prov_kh_2026_toan12_ck1"
  | "prov_kh_2026_toan12_ck2"
  | "prov_ls_2026_toan12_ck1"
  | "prov_cm_2026_toan9_ck1"
  | "prov_dt_2026_toan9_ck1"
  | "prov_na_2026_toan12_ck1"
  | "prov_pt_2026_toan12_ck1"
  | "prov_qt_2026_toan9_ck1"
  | "prov_qt_2026_toan12_ck1"
  | "prov_tq_2026_toan12_ck1"
  | "prov_ag_2026_toan9_ck1"
  | "prov_ag_2026_toan9_ck2"
  | "prov_ag_2026_toan11_ck1"
  | "prov_ag_2026_toan12_ck1"
  | "prov_ag_2026_toan12_ck2"
  | "prov_hcm_2026_toan12_ck1"
  | "prov_dn_2026_toan12_ck1"
  | "prov_dn_2026_toan12_ck2"
  | "prov_ct_2026_toan12_ck1"
  | "prov_hn_2026_toan12_ck1"
  | "prov_tn_2026_toan12_ck1"
  | "prov_qni_2026_toan12_ck1"
  | "prov_qni_2026_van12_ck1"
  | "prov_qni_2026_toan9_ck1"
  | "prov_qni_2026_van9_ck1"
  | "prov_qng_2026_toan12_ck1"
  | "prov_hue_2026_tv5_ck1"
  | "prov_hue_2026_toan5_ck1"
  | "prov_db_2026_toan12_ck1"
  | "prov_db_2026_toan12_ck2"
  | "prov_hy_2026_toan12_ck1"
  | "prov_hcm_2026_toan9_ck1"
  | "prov_hcm_2026_toan5_ck1"
  | "prov_hn_2026_tv5_ck1"
  | "prov_hn_2026_toan5_ck1"
  | "prov_hn_2026_van9_ck1"
  | "prov_hn_2026_toan9_ck1"
  | "prov_hn_2026_van12_ck1"
  | "prov_na_2026_tv5_ck1"
  | "prov_na_2026_toan5_ck1"
  | "prov_na_2026_van9_ck1"
  | "prov_na_2026_toan9_ck1"
  | "prov_na_2026_van12_ck1"
  | "prov_dng_2026_toan12_ck1"
  | "prov_dt_2026_toan12_ck1"
  | "prov_gl_2026_toan12_ck1"
  | "prov_hy_2026_toan9_ck1"
  | "prov_hy_2026_van9_ck1"
  | "prov_hy_2026_anh9_ck1"
  | "prov_hy_2026_van12_ck1"
  | "prov_hy_2026_anh12_ck1"
  | "prov_ld_2026_toan12_hsg"
  | "prov_ht_2026_toan12_hsg"
  | "prov_hue_2026_toan12_hsg"
  | "prov_dx_2026_toan12_hsg"
  | "prov_ld_2026_toan12_ck1"
  | "prov_ld_2026_toan12_ck2"
  | "prov_qt_2026_toan12_hsg"
  | "prov_bn_2026_toan12_hsg"
  | "prov_th_2026_toan12_hsg"
  | "prov_pt_2026_toan12_hsg"
  | "prov_hp_2026_toan12_hsg"
  | "prov_na_2026_toan12_hsg"
  | "prov_gl_2026_toan12_hsg"
  | "prov_kh_2026_toan12_hsg"
  | "prov_gl_2026_toan9_ck1"
  | "prov_ld_2026_toan12_hsg_hk1"
  | "prov_sl_2026_toan5_ck1"
  | "prov_sl_2026_tv5_ck1"
  | "prov_sl_2026_toan9_ck1"
  | "prov_sl_2026_van9_ck1"
  | "prov_sl_2026_toan12_ck1"
  | "prov_sl_2026_van12_ck1"
  | "prov_bn_2026_toan11_ck1"
  | "prov_bn_2026_toan12_ck1"
  | "prov_hue_vl_2026_toan10_ck1"
  | "prov_hue_vl_2026_toan11_ck1"
  | "prov_tn_2026_toan12_ck1_chuan"
  | "prov_kh_2026_toan12_ck1_chuan"
  | "prov_hn_2026_toan12_ck1_chuan"
  | "prov_ls_2026_toan12_ck1_chuan"
  | "prov_hcm_2026_toan12_ck1_chuan"
  | "prov_dng_tranphu_2026_toan12_ck1"
  | "prov_dn_2026_toan12_ck1_1202"
  | "prov_tq_2026_toan12_ck1_chuan"
  | "prov_qni_2026_toan12_ck1_chuan"
  | "prov_hcm_2027_toan10_ts"
  | "prov_hcm_2027_van10_ts"
  | "prov_hcm_2027_anh10_ts"
  | "prov_dng_2026_toan9_hsg";

export interface MatrixCellSpec {
  nb?: string;
  th?: string;
  vd?: string;
  vdc?: string;
}

export interface FiveCompetencyRow {
  order: number;
  competencyName: string;
  p1: MatrixCellSpec;
  p2: MatrixCellSpec;
  p3: MatrixCellSpec;
  p4: MatrixCellSpec;
  totalCommands: number;
}

export interface FiveCompetencyMatrixConfig {
  title: string;
  rows: FiveCompetencyRow[];
  totals: {
    p1: MatrixCellSpec;
    p2: MatrixCellSpec;
    p3: MatrixCellSpec;
    p4: MatrixCellSpec;
    totalCommands: number;
    levelSummaryText: string;
  };
}

export interface ReferenceExamStyle {
  codeTitle: string;
  sections: Array<{
    partLabel: string;
    guidance: string;
  }>;
}

export interface CompetencyMatrixConfig {
  enabled: true;
  specialNotes: string[];
  footerCommandTotals: {
    td: MatrixCellSpec;
    gq: MatrixCellSpec;
    mh: MatrixCellSpec;
    totalText: string;
  };
  footerPointTotals?: {
    td: MatrixCellSpec;
    gq: MatrixCellSpec;
    mh: MatrixCellSpec;
    totalText: string;
  };
  footerCompetencySummary: {
    tdText: string;
    gqText: string;
    mhText: string;
    totalText: string;
  };
  footerLevelRowLabel?: string;
  footerLevelSummaryText: string;
}

export interface PrimaryMatrixLevelCell {
  tn?: string;
  tl?: string;
}

export interface PrimaryMatrixRow {
  topicGroup?: string;
  unitTitle: string;
  countM1: PrimaryMatrixLevelCell;
  countM2: PrimaryMatrixLevelCell;
  countM3: PrimaryMatrixLevelCell;
  countTotal: PrimaryMatrixLevelCell;
  pointsM1: PrimaryMatrixLevelCell;
  pointsM2: PrimaryMatrixLevelCell;
  pointsM3: PrimaryMatrixLevelCell;
  pointsTotal: PrimaryMatrixLevelCell;
  rowTotalPointsText: string;
  rowTotalPercentText?: string;
}

export interface PrimaryMatrixTable {
  title: string;
  subtitle?: string;
  rows: PrimaryMatrixRow[];
  footerCounts: {
    m1: PrimaryMatrixLevelCell;
    m2: PrimaryMatrixLevelCell;
    m3: PrimaryMatrixLevelCell;
    total: PrimaryMatrixLevelCell;
    totalQuestionsText: string;
  };
  footerPoints: {
    m1: PrimaryMatrixLevelCell;
    m2: PrimaryMatrixLevelCell;
    m3: PrimaryMatrixLevelCell;
    total: PrimaryMatrixLevelCell;
    totalPointsText: string;
  };
  footerPercents: {
    m1Text: string;
    m2Text: string;
    m3Text: string;
    totalText: string;
  };
}

export interface PrimaryWritingMatrix {
  title: string;
  subtitle?: string;
  taskTitle: string;
  questionCountText: string;
  pointsText: string;
  scopeNote: string;
  readingAloudNote?: string;
}

export interface PrimaryQuestionSpecItem {
  questionNo: string;
  format: "TN" | "TL";
  level: "Mức 1" | "Mức 2" | "Mức 3";
  pointsText: string;
  topic: string;
  requirement: string;
}

export interface PrimaryMatrixConfig {
  legalBasisBadge: string;
  mainTable: PrimaryMatrixTable;
  writingTable?: PrimaryWritingMatrix;
  questionSpecs?: PrimaryQuestionSpecItem[];
}

export interface ProvincialMatrixUnit {
  id: string;
  /** Tiêu đề hàng phân tách giai đoạn (VD: NỬA ĐẦU HỌC KÌ I / NỬA SAU HỌC KÌ I — Quảng Ngãi) */
  stageHeader?: string;
  chapterOrder: number;
  chapterTitle: string;
  unitTitle: string;
  percentText: string;
  pointsText?: string;
  mc: MatrixCellSpec; // Phần I / DT1 / TNKQ 4 lựa chọn
  tf: MatrixCellSpec; // Phần II / DT2 / Đúng-Sai
  sa: MatrixCellSpec; // Phần III / DT3 / Trả lời ngắn
  essay: MatrixCellSpec; // Tự luận (TL)
  boldEssay?: boolean;
  /** Yêu cầu cần đạt chuẩn GDPT 2018 cho bảng Đặc tả */
  specNB?: string;
  specTH?: string;
  specVD?: string;
  specVDC?: string;
  /** Ghi chú liên bài hoặc mã năng lực đặc thù */
  competencyNote?: string;
  /** Ma trận nhóm cột theo 3 Năng lực TD / GQ / MH (Mẫu 16 - Sở GD&ĐT Lạng Sơn) */
  competencyCells?: {
    td?: MatrixCellSpec;
    gq?: MatrixCellSpec;
    mh?: MatrixCellSpec;
    commandsText?: string;
  };
  /** Hỗ trợ gộp ô Phần II (Đúng/Sai), Phần III (TLN), Phần IV (Tự luận) và ô Tổng giữa nhiều Nội dung */
  tfRowSpan?: number;
  tfMergedSkip?: boolean;
  saRowSpan?: number;
  saMergedSkip?: boolean;
  essayRowSpan?: number;
  essayMergedSkip?: boolean;
  percentRowSpan?: number;
  percentMergedSkip?: boolean;
}

export interface ProvincialStructurePart {
  key: "mc" | "tf" | "sa" | "essay";
  shortLabel: string;
  fullLabel: string;
  questionCount: number;
  itemCount: number;
  points: number;
  pointPerItemText: string;
  breakdownText: string; // e.g. "10 NB, 2 TH"
  scoringRule?: string;
}

export interface ProvincialSubSummaryRow {
  levelLabel: string;
  detailText: string;
  pointsText: string;
  percentText: string;
}

export interface HsgMatrixVariant {
  id: string;
  label: string;
  shortTitle: string;
  gradeDistributionText: string;
  essayCount: number;
  mcBreakdown: string;
  tfBreakdown: string;
  essayBreakdown: string;
  summary: string;
  promptNote: string;
}

export interface HsgSessionOption {
  id: string;
  label: string;
  shortTitle: string;
  totalPoints: number;
  durationMinutes: number;
  essayCount: number;
  essayPointsText: string;
  summary: string;
  promptNote: string;
}

export interface ProvincialExamTemplate {
  id: ProvincialTemplateId;
  optionLabel: string; // Exact label for dropdown
  provinceShort:
    | "TP. Huế"
    | "TP. Hải Phòng"
    | "Tỉnh Phú Thọ"
    | "Tỉnh Cà Mau"
    | "Tỉnh Hà Tĩnh"
    | "Tỉnh Lào Cai"
    | "Tỉnh Khánh Hòa"
    | "Tỉnh Lạng Sơn"
    | "Tỉnh Đồng Tháp"
    | "Tỉnh Nghệ An"
    | "Tỉnh Quảng Trị"
    | "Tỉnh Tuyên Quang"
    | "Tỉnh An Giang"
    | "TP. Hồ Chí Minh"
    | "Tỉnh Đồng Nai"
    | "TP. Cần Thơ"
    | "TP. Hà Nội"
    | "Tỉnh Tây Ninh"
    | "TP. Quảng Ninh"
    | "Tỉnh Quảng Ngãi"
    | "Tỉnh Điện Biên"
    | "Tỉnh Hưng Yên"
    | "TP. Đà Nẵng"
    | "Tỉnh Gia Lai"
    | "Tỉnh Lâm Đồng"
    | "Tỉnh Bình Phước"
    | "Tỉnh Bắc Ninh"
    | "Tỉnh Thanh Hóa"
    | "Tỉnh Sơn La"
    | "Trường THPT Vinh Lộc (TP. Huế)";
  departmentHeader: string; // e.g. "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ"
  schoolSubHeader: string;
  examTitle: string;
  semesterLabel?: string; // e.g. "Cuối HK1" | "Cuối HK2"
  schoolYear: string;
  grade: 5 | 9 | 10 | 11 | 12;
  subject: "Toán" | "Ngữ văn" | "Tiếng Việt" | "Tiếng Anh";
  durationMinutes: number;
  legalBasis: string;
  totalQuestionsText: string;
  levelRatioText: string; // e.g. "40% NB – 30% TH – 30% VD"
  /** Mặc định true cho mọi mẫu có TNKQ (NLC); đặt false cho đề 100% Tự luận như Ngữ văn */
  hasMC?: boolean;
  hasTF: boolean;
  hasSA: boolean;
  hasEssay: boolean;
  /** Hiển thị đầy đủ 4 mức độ nhận thức (NB – TH – VD – VDC), VD: TP. Hồ Chí Minh CV 3086 */
  hasFourLevels?: boolean;
  hasCompetencyCodes?: boolean;
  saMaxChars?: number; // e.g. 4 for Hải Phòng / Lạng Sơn Toán 12
  tfScoringRule: string;
  defaultExamCodes: [string, string, string, string];
  parts: ProvincialStructurePart[];
  units: ProvincialMatrixUnit[];
  summarySubTable?: ProvincialSubSummaryRow[];
  /** Hộp ghi chú quy tắc lựa chọn câu hỏi đặc thù dưới bảng Ma trận (VD: 1*, 1**, 1*** Sở GD&ĐT Tây Ninh) */
  selectionNotes?: {
    title: string;
    items: Array<{ symbol: string; rule: string }>;
  };
  /** Quy tắc bốc thăm / giáo viên tự chọn chương cho các vị trí tùy chọn (VD: 1*, 1**, 1*** Tây Ninh) */
  optionalSelectionRules?: {
    star1Chapters: Array<{ key: string; label: string }>;
    star1PickCount: number;
    star2Chapters: Array<{ key: string; label: string }>;
    star3Chapters: Array<{ key: string; label: string }>;
    defaultSelection: {
      star1: string[];
      star2: string;
      star3: string;
      star3EssayCount: 1 | 2;
    };
  };
  /** Cấu hình Ma trận Cấp Tiểu học chuẩn TT 27/2020 & TT 89/2026 (Mức 1 – Mức 2 – Mức 3, TN/TL, Số câu & Số điểm) */
  primaryMatrix?: PrimaryMatrixConfig;
  /** Cấu hình hiển thị Ma trận nhóm cột theo 3 Năng lực TD/GQ/MH (Mẫu 16 - Lạng Sơn, Mẫu 19 - Nghệ An) */
  competencyMatrix?: CompetencyMatrixConfig;
  /** Bảng phân hóa 05 Năng lực Toán học × 03 cấp độ tư duy (NB – TH – VD) (Mẫu 29 & 30 - Đồng Nai KH 7209) */
  fiveCompetencyMatrix?: FiveCompetencyMatrixConfig;
  /** Khuôn mẫu cấu trúc từng câu trích từ Đề tham khảo chính thức của Sở GD&ĐT (VD: Mã đề 1221 Hà Tĩnh) */
  referenceExamStyle?: ReferenceExamStyle;
  /** Phân loại mẫu đề: kiểm tra định kì (mặc định), Thi HSG THPT thang 20/40, hoặc Tuyển sinh vào lớp 10 */
  category?: "regular" | "hsg_thpt" | "ts10";
  /** Tổng thang điểm của đề (mặc định 10; HSG THPT là 20) */
  totalPoints?: number;
  /** Điểm tối đa cho mỗi câu Đúng – Sai (mặc định 1,0đ; Bảng B Đồng Xoài là 2,0đ) */
  tfPointsPerQuestion?: number;
  /** Chuỗi mô tả thang chấm bậc thang Đúng – Sai (VD: 1 ý: 0,2đ; 2 ý: 0,5đ; 3 ý: 1,0đ; 4 ý: 2,0đ) */
  tfLadderText?: string;
  /** Các mức thời gian làm bài cho phép chọn nhanh (VD: [150, 180] cho HSG THPT) */
  allowDurationChoices?: number[];
  /** Các phương án ma trận cho giáo viên chọn nhanh (VD: 05 PA của Lâm Đồng CV 1499) */
  hsgVariants?: HsgMatrixVariant[];
  /** Tùy chọn buổi thi cho đề 2 ngày / 2 vòng (VD: Gia Lai VMO & Khánh Hòa 40,0đ — chọn Cả 2 hoặc từng ngày/vòng lẻ) */
  hsgSessions?: HsgSessionOption[];
  /** Ghi chú tách thời gian giữa các phần (VD: Nghệ An — TN 50 phút & TL 100 phút) */
  splitSessionNote?: string;
  /** Ghi chú cuối đề (VD: Gia Lai & Khánh Hòa — "Thí sinh KHÔNG được sử dụng tài liệu và máy tính cầm tay.") */
  noCalculatorNote?: string;
  /** Ràng buộc cứng gửi thẳng vào prompt Gemini */
  promptConstraints: string[];
  scoringSummaryNote: string;
}

export type ProvincialProvinceShort = ProvincialExamTemplate["provinceShort"];

export interface ProvinceDirectoryEntry {
  code: string;
  provinceShort: ProvincialProvinceShort;
  region: "Miền Bắc" | "Miền Trung" | "Miền Nam";
  northToSouthOrder: number;
}

/** Danh mục 24 Sở GD&ĐT sắp xếp khoa học từ Bắc vào Nam theo mã hành chính 2 chữ số của Việt Nam */
export const PROVINCE_DIRECTORY_2026: ProvinceDirectoryEntry[] = [
  // MIỀN BẮC
  { code: "01", provinceShort: "TP. Hà Nội", region: "Miền Bắc", northToSouthOrder: 1 },
  { code: "08", provinceShort: "Tỉnh Tuyên Quang", region: "Miền Bắc", northToSouthOrder: 2 },
  { code: "10", provinceShort: "Tỉnh Lào Cai", region: "Miền Bắc", northToSouthOrder: 3 },
  { code: "11", provinceShort: "Tỉnh Điện Biên", region: "Miền Bắc", northToSouthOrder: 4 },
  { code: "14", provinceShort: "Tỉnh Sơn La", region: "Miền Bắc", northToSouthOrder: 5 },
  { code: "20", provinceShort: "Tỉnh Lạng Sơn", region: "Miền Bắc", northToSouthOrder: 6 },
  { code: "22", provinceShort: "TP. Quảng Ninh", region: "Miền Bắc", northToSouthOrder: 7 },
  { code: "25", provinceShort: "Tỉnh Phú Thọ", region: "Miền Bắc", northToSouthOrder: 8 },
  { code: "27", provinceShort: "Tỉnh Bắc Ninh", region: "Miền Bắc", northToSouthOrder: 9 },
  { code: "31", provinceShort: "TP. Hải Phòng", region: "Miền Bắc", northToSouthOrder: 10 },
  { code: "33", provinceShort: "Tỉnh Hưng Yên", region: "Miền Bắc", northToSouthOrder: 11 },
  // MIỀN TRUNG
  { code: "38", provinceShort: "Tỉnh Thanh Hóa", region: "Miền Trung", northToSouthOrder: 12 },
  { code: "40", provinceShort: "Tỉnh Nghệ An", region: "Miền Trung", northToSouthOrder: 13 },
  { code: "42", provinceShort: "Tỉnh Hà Tĩnh", region: "Miền Trung", northToSouthOrder: 14 },
  { code: "45", provinceShort: "Tỉnh Quảng Trị", region: "Miền Trung", northToSouthOrder: 15 },
  { code: "46", provinceShort: "TP. Huế", region: "Miền Trung", northToSouthOrder: 16 },
  { code: "46-VL", provinceShort: "Trường THPT Vinh Lộc (TP. Huế)", region: "Miền Trung", northToSouthOrder: 16.5 },
  { code: "48", provinceShort: "TP. Đà Nẵng", region: "Miền Trung", northToSouthOrder: 17 },
  { code: "51", provinceShort: "Tỉnh Quảng Ngãi", region: "Miền Trung", northToSouthOrder: 18 },
  { code: "56", provinceShort: "Tỉnh Khánh Hòa", region: "Miền Trung", northToSouthOrder: 19 },
  { code: "64", provinceShort: "Tỉnh Gia Lai", region: "Miền Trung", northToSouthOrder: 20 },
  { code: "68", provinceShort: "Tỉnh Lâm Đồng", region: "Miền Trung", northToSouthOrder: 21 },
  // MIỀN NAM
  { code: "70", provinceShort: "Tỉnh Bình Phước", region: "Miền Nam", northToSouthOrder: 22 },
  { code: "72", provinceShort: "Tỉnh Tây Ninh", region: "Miền Nam", northToSouthOrder: 23 },
  { code: "75", provinceShort: "Tỉnh Đồng Nai", region: "Miền Nam", northToSouthOrder: 24 },
  { code: "79", provinceShort: "TP. Hồ Chí Minh", region: "Miền Nam", northToSouthOrder: 25 },
  { code: "87", provinceShort: "Tỉnh Đồng Tháp", region: "Miền Nam", northToSouthOrder: 26 },
  { code: "89", provinceShort: "Tỉnh An Giang", region: "Miền Nam", northToSouthOrder: 27 },
  { code: "92", provinceShort: "TP. Cần Thơ", region: "Miền Nam", northToSouthOrder: 28 },
  { code: "96", provinceShort: "Tỉnh Cà Mau", region: "Miền Nam", northToSouthOrder: 29 },
];

const PROVINCE_META_MAP = new Map<ProvincialProvinceShort, ProvinceDirectoryEntry>(
  PROVINCE_DIRECTORY_2026.map((p) => [p.provinceShort, p])
);

export function getProvinceCode(provinceShort: ProvincialProvinceShort): string {
  return PROVINCE_META_MAP.get(provinceShort)?.code ?? "99";
}

export function getProvinceRegion(provinceShort: ProvincialProvinceShort): string {
  return PROVINCE_META_MAP.get(provinceShort)?.region ?? "Khác";
}

const RAW_PROVINCIAL_EXAM_TEMPLATES_2026: ProvincialExamTemplate[] = [
  // =========================================================================
  // 1. SỞ GD&ĐT TP. HUẾ — TOÁN 9 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_hue_2026_toan9_ck1",
    optionLabel: "[Sở GD Huế 2026-2027] Cuối HK1 - Toán 9 (TNKQ + TL)",
    provinceShort: "TP. Huế",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis: "Khung chuẩn Sở GD&ĐT TP. Huế – Đại số 60% / Hình học 40%",
    totalQuestionsText: "24 ý / 10,0 điểm (12 câu TNKQ + 12 ý TL)",
    levelRatioText: "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasTF: false,
    hasSA: false,
    hasEssay: true,
    tfScoringRule: "Không có dạng thức Đúng/Sai; gồm TNKQ 4 lựa chọn và Tự luận.",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ (4 lựa chọn)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM KHÁCH QUAN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 NB",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (TL)",
        fullLabel: "PHẦN II. TỰ LUẬN (7,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 7.0,
        pointPerItemText: "NB-TL: 2 ý × 0,5đ; TH-TL: 6 ý × 0,5đ; VD-TL: 2 ý × 1,0đ + 2 ý × 0,5đ",
        breakdownText: "2 NB (1,0đ), 6 TH (3,0đ), 4 VD (3,0đ)",
      },
    ],
    units: [
      {
        id: "hue9_1",
        chapterOrder: 1,
        chapterTitle: "1. Phương trình và hệ phương trình bậc nhất hai ẩn (12,5%)",
        unitTitle: "PT & HPT bậc nhất hai ẩn; Giải bài toán bằng cách lập HPT",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C1 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { vd: "TL1 (1,0đ)" },
        boldEssay: true,
        specNB: "Nhận biết khái niệm phương trình bậc nhất hai ẩn, nghiệm của hệ hai phương trình bậc nhất hai ẩn.",
        specVD: "Giải quyết bài toán thực tiễn bằng cách lập hệ phương trình bậc nhất hai ẩn (1,0 điểm).",
      },
      {
        id: "hue9_2a",
        chapterOrder: 2,
        chapterTitle: "2. Phương trình và bất phương trình bậc nhất một ẩn (17,5%)",
        unitTitle: "Phương trình quy về phương trình bậc nhất một ẩn",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C2, C3 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL2 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết phương trình tích và điều kiện xác định của phương trình chứa ẩn ở mẫu.",
        specTH: "Giải thành thạo phương trình tích hoặc phương trình chứa ẩn ở mẫu quy về bậc nhất (0,5 điểm).",
      },
      {
        id: "hue9_2b",
        chapterOrder: 2,
        chapterTitle: "2. Phương trình và bất phương trình bậc nhất một ẩn (17,5%)",
        unitTitle: "Bất đẳng thức và bất phương trình bậc nhất một ẩn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C4 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { vd: "TL3 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết thứ tự trên tập số thực, tính chất liên hệ giữa thứ tự và phép cộng/nhân.",
        specVD: "Giải bất phương trình bậc nhất một ẩn gắn với bài toán tìm giá trị nguyên/thực tế (0,5 điểm).",
      },
      {
        id: "hue9_3a",
        chapterOrder: 3,
        chapterTitle: "3. Căn bậc hai và căn bậc ba (30,0%)",
        unitTitle: "Căn bậc hai và căn thức bậc ba",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C5, C6 (0,5đ)" },
        tf: {},
        sa: {},
        essay: { nb: "TL4 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết căn bậc hai số học, căn bậc ba của số thực và điều kiện xác định của căn thức bậc hai.",
      },
      {
        id: "hue9_3b",
        chapterOrder: 3,
        chapterTitle: "3. Căn bậc hai và căn bậc ba (30,0%)",
        unitTitle: "Khai căn bậc hai với phép nhân và phép chia",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C7 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { nb: "TL5 (0,5đ)", th: "TL6 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết quy tắc khai căn một tích, một thương và tính giá trị biểu thức số chứa căn đơn giản.",
        specTH: "Thực hiện phép tính rút gọn biểu thức số sử dụng hằng đẳng thức $\\sqrt{A^2} = |A|$ và khai căn tích/thương.",
      },
      {
        id: "hue9_3c",
        chapterOrder: 3,
        chapterTitle: "3. Căn bậc hai và căn bậc ba (30,0%)",
        unitTitle: "Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C8 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL7 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết phép đưa thừa số ra ngoài/vào trong dấu căn, trục căn thức ở mẫu.",
        specTH: "Rút gọn biểu thức đại số chứa căn thức bậc hai với điều kiện xác định cho trước.",
      },
      {
        id: "hue9_4",
        chapterOrder: 4,
        chapterTitle: "4. Hệ thức lượng trong tam giác vuông (12,5%)",
        unitTitle: "Tỉ số lượng giác của góc nhọn và một số hệ thức về cạnh & góc",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C9 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL8 (0,5đ)", vd: "TL9 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết định nghĩa $\\sin, \\cos, \\tan, \\cot$ của góc nhọn trong tam giác vuông.",
        specTH: "Tính độ dài cạnh hoặc số đo góc của tam giác vuông bằng hệ thức lượng.",
        specVD: "Vận dụng tỉ số lượng giác giải bài toán đo đạc chiều cao/khoảng cách thực tế (0,5 điểm).",
      },
      {
        id: "hue9_5a",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (27,5%)",
        unitTitle: "Mở đầu về đường tròn, cung và dây của một đường tròn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C10 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL10 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết tính đối xứng của đường tròn, đường kính, dây cung và góc ở tâm.",
        specTH: "Chứng minh hoặc tính toán liên quan đến dây cung, khoảng cách từ tâm đến dây và số đo cung.",
      },
      {
        id: "hue9_5b",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (27,5%)",
        unitTitle: "Độ dài cung tròn, diện tích hình quạt tròn và hình vành khuyên",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C11 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { vd: "TL11 (1,0đ)" },
        boldEssay: true,
        specNB: "Nhận biết công thức tính độ dài cung tròn $l = \\frac{\\pi R n}{180}$ và diện tích hình quạt tròn.",
        specVD: "Giải bài toán hình học tổng hợp hoặc thực tiễn tính diện tích hình quạt tròn, hình vành khuyên (1,0 điểm).",
      },
      {
        id: "hue9_5c",
        chapterOrder: 5,
        chapterTitle: "5. Đường tròn (27,5%)",
        unitTitle: "Vị trí tương đối của đường thẳng và đường tròn; hai đường tròn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C12 (0,25đ)" },
        tf: {},
        sa: {},
        essay: { th: "TL12 (0,5đ)" },
        boldEssay: true,
        specNB: "Nhận biết vị trí tương đối giữa đường thẳng và đường tròn, tính chất tiếp tuyến.",
        specTH: "Chứng minh tiếp tuyến hoặc tính độ dài đoạn thẳng dùng tính chất hai tiếp tuyến cắt nhau.",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết (NB)", detailText: "12 câu TNKQ (3,0đ) + 2 ý TL (1,0đ)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Thông hiểu (TH)", detailText: "6 ý TL (mỗi ý 0,5đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng (VD)", detailText: "4 ý TL (2 ý × 1,0đ + 2 ý × 0,5đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Tổng cộng", detailText: "24 ý (12 TNKQ + 12 ý TL) | Đại số 60% – Hình học 40%", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Đề gồm ĐÚNG 2 phần: Phần I (12 câu TNKQ 4 lựa chọn, đều ở mức Nhận biết, mỗi câu 0,25đ) và Phần II (12 ý Tự luận đánh số rõ ràng TL1 đến TL12 kèm điểm số từng ý: TL1 = 1,0đ, TL11 = 1,0đ, các ý còn lại = 0,5đ).",
      "KHÔNG tạo câu Đúng/Sai và KHÔNG tạo câu Trả lời ngắn (mảng tf = [], mảng sa = []).",
      "Bám sát đúng tỉ lệ Đại số 60% (Chương 1, 2, 3) – Hình học 40% (Chương 4, 5) của Sở GD&ĐT TP. Huế.",
    ],
    scoringSummaryNote: "Phần I (TNKQ): 0,25đ/câu (tổng 3,0đ). Phần II (Tự luận): NB-TL 2 ý × 0,5đ = 1,0đ; TH-TL 6 ý × 0,5đ = 3,0đ; VD-TL gồm 2 ý × 1,0đ (HPT thực tế & Hình quạt/Vành khuyên) + 2 ý × 0,5đ = 3,0đ.",
  },

  // =========================================================================
  // 2. SỞ GD&ĐT TP. HUẾ — TOÁN 12 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_hue_2026_toan12_ck1",
    optionLabel: "[Sở GD Huế 2026-2027] Cuối HK1 - Toán 12 (4 dạng thức: DT1-DT2-DT3-TL)",
    provinceShort: "TP. Huế",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HUẾ",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis: "Khung 4 dạng thức chuẩn Sở GD&ĐT TP. Huế (DT1 – DT2 – DT3 – TL)",
    totalQuestionsText: "32 lệnh hỏi (21 câu) / 10,0 điểm",
    levelRatioText: "40% Nhận biết (4,0đ) – 30% Thông hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    tfScoringRule: "Mỗi câu Đúng/Sai có 4 ý a, b, c, d (tối đa 1,0 điểm/câu; đúng 1 ý: 0,1đ; 2 ý: 0,25đ; 3 ý: 0,5đ; 4 ý: 1,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Dạng thức 1 (DT1)",
        fullLabel: "PHẦN I (DT 1). TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "10 NB, 2 TH",
      },
      {
        key: "tf",
        shortLabel: "Dạng thức 2 (DT2)",
        fullLabel: "PHẦN II (DT 2). TRẮC NGHIỆM ĐÚNG – SAI (3,0 điểm)",
        questionCount: 3,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "1,0 điểm / câu (4 ý a, b, c, d)",
        breakdownText: "6 NB, 2 TH, 4 VD",
      },
      {
        key: "sa",
        shortLabel: "Dạng thức 3 (DT3)",
        fullLabel: "PHẦN III (DT 3). TRẮC NGHIỆM TRẢ LỜI NGẮN (2,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "2 TH, 2 VD",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (TL)",
        fullLabel: "PHẦN IV. TỰ LUẬN (2,0 điểm)",
        questionCount: 2,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,5 điểm / ý (1a, 1b, 2a, 2b)",
        breakdownText: "2 TH (1a, 2a), 2 VD (1b, 2b)",
      },
    ],
    units: [
      {
        id: "hue12_1_1",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (32,5%)",
        unitTitle: "1.1. Tính đơn điệu và cực trị của hàm số",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "1, 2" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết khoảng đồng biến, nghịch biến và điểm cực trị của hàm số từ bảng biến thiên hoặc đồ thị.",
      },
      {
        id: "hue12_1_2",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (32,5%)",
        unitTitle: "1.2. GTLN, GTNN của hàm số và đường tiệm cận",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "3" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết GTLN/GTNN của hàm số trên đoạn hoặc đường tiệm cận đứng, tiệm cận ngang, tiệm cận xiên.",
      },
      {
        id: "hue12_1_3",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (32,5%)",
        unitTitle: "1.3. Khảo sát sự biến thiên, vẽ đồ thị và ứng dụng thực tế",
        percentText: "25%",
        pointsText: "2,5đ",
        mc: {},
        tf: { nb: "1a, 1b", vd: "1c, 1d" },
        sa: { vd: "1" },
        essay: { th: "1a", vd: "1b" },
        boldEssay: true,
        specNB: "Xác định tập xác định, đạo hàm, tiệm cận hoặc tâm đối xứng của đồ thị hàm bậc 3 / phân thức (DT2: 1a, 1b).",
        specTH: "Khảo sát sự biến thiên và vẽ đồ thị hàm số (TL: 1a).",
        specVD: "Giải quyết bài toán tối ưu thực tiễn về chi phí, lợi nhuận, thể tích, chuyển động (DT2: 1c, 1d; DT3: 1; TL: 1b).",
      },
      {
        id: "hue12_2_1",
        chapterOrder: 2,
        chapterTitle: "2. Vectơ và hệ trục tọa độ trong không gian Oxyz (50,0%)",
        unitTitle: "2.1. Vectơ và các phép toán vectơ trong không gian",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "4, 5" },
        tf: { nb: "2a, 2b", th: "2c" },
        sa: {},
        essay: {},
        competencyNote: "Câu 2 Đ/S liên bài: 2a, 2b, 2c thuộc mục 2.1; ý 2d thuộc mục 2.2 (Oxyz).",
        specNB: "Nhận biết quy tắc hình hộp, tổng/hiệu/tích vô hướng của hai vectơ trong không gian (DT1: 4, 5; DT2: 2a, 2b).",
        specTH: "Biểu diễn vectơ theo các vectơ cạnh trong hình chóp/hình hộp và tính tích vô hướng/góc (DT2: 2c).",
      },
      {
        id: "hue12_2_2",
        chapterOrder: 2,
        chapterTitle: "2. Vectơ và hệ trục tọa độ trong không gian Oxyz (50,0%)",
        unitTitle: "2.2. Hệ trục tọa độ Oxyz và biểu thức tọa độ các phép toán vectơ",
        percentText: "37,5%",
        pointsText: "3,75đ",
        mc: { nb: "6, 7, 8", th: "9" },
        tf: { nb: "3a, 3b", th: "3c", vd: "2d, 3d" },
        sa: { vd: "2" },
        essay: { th: "2a", vd: "2b" },
        boldEssay: true,
        competencyNote: "BẮT BUỘC: ý 2d của Câu 2 Đ/S thuộc mục 2.2 (gắn hệ trục Oxyz tính tọa độ/khoảng cách).",
        specNB: "Xác định tọa độ điểm, tọa độ vectơ, trung điểm, trọng tâm trong không gian $Oxyz$ (DT1: 6,7,8; DT2: 3a,3b).",
        specTH: "Tính tích vô hướng, góc giữa hai vectơ, độ dài đoạn thẳng bằng tọa độ (DT1: 9; DT2: 3c; TL: 2a).",
        specVD: "Vận dụng hệ tọa độ $Oxyz$ giải quyết bài toán thực tiễn về định vị radar, flycam, cầu cáp, kiến trúc (DT2: 2d, 3d; DT3: 2; TL: 2b).",
      },
      {
        id: "hue12_3",
        chapterOrder: 3,
        chapterTitle: "3. Các số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm (17,5%)",
        unitTitle: "3.1. Khoảng biến thiên, khoảng tứ phân vị, phương sai và độ lệch chuẩn",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "10, 11", th: "12" },
        tf: {},
        sa: { th: "3, 4" },
        essay: {},
        specNB: "Nhận biết công thức khoảng biến thiên $R$, ý nghĩa khoảng tứ phân vị $\\Delta_Q$ và phương sai $s^2$ (DT1: 10, 11).",
        specTH: "Tính chính xác khoảng tứ phân vị $\\Delta_Q$, phương sai $s^2$ và độ lệch chuẩn $s$ từ bảng mẫu số liệu ghép nhóm (DT1: 12; DT3: 3, 4).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết (NB)", detailText: "16 lệnh (10 DT1, 6 DT2)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Thông hiểu (TH)", detailText: "8 lệnh (2 DT1, 2 DT2, 2 DT3, 2 TL)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng (VD)", detailText: "8 lệnh (4 DT2, 2 DT3, 2 TL)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Tổng cộng", detailText: "32 lệnh (21 câu)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "BẮT BUỘC giữ đúng cấu trúc liên bài của Câu 2 Đúng/Sai (DT2): ý 2a, 2b (NB) và 2c (TH) thuộc mục 2.1 (Vectơ & phép toán trong không gian hình học thuần túy); ý 2d (VD) chuyển sang gắn hệ trục tọa độ Oxyz thuộc mục 2.2.",
      "Phần IV (Tự luận) gồm ĐÚNG 2 câu lớn (4 ý nhỏ 0,5đ/ý): Câu 1 (1a: TH khảo sát/vẽ đồ thị hoặc phân tích hàm số; 1b: VD tối ưu thực tế); Câu 2 (2a: TH tọa độ Oxyz; 2b: VD thực tiễn Oxyz).",
      "Đúng số lượng: 12 câu DT1, 3 câu DT2 (12 ý), 4 câu DT3, 2 câu TL (4 ý 1a, 1b, 2a, 2b).",
    ],
    scoringSummaryNote: "DT1: 12 câu × 0,25đ = 3,0đ | DT2: 3 câu × 1,0đ (bậc thang 0,1–0,25–0,5–1,0) = 3,0đ | DT3: 4 câu × 0,5đ = 2,0đ | Tự luận: 4 ý (1a, 1b, 2a, 2b) × 0,5đ = 2,0đ.",
  },

  // =========================================================================
  // 3. SỞ GD&ĐT TP. HẢI PHÒNG — TOÁN 11 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_hp_2026_toan11_ck1",
    optionLabel: "[Sở GD Hải Phòng 2026-2027] Cuối HK1 - Toán 11 (4 dạng thức: TNKQ-ĐS-TLN-TL)",
    provinceShort: "TP. Hải Phòng",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HẢI PHÒNG",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 11",
    schoolYear: "Năm học 2026 – 2027",
    grade: 11,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis: "Khung 4 dạng thức chuẩn Sở GD&ĐT TP. Hải Phòng (TNKQ – Đ/S – TLN – TL)",
    totalQuestionsText: "28 câu/ý / 10,0 điểm",
    levelRatioText: "40% Nhận biết (4,0đ) – 40% Thông hiểu (4,0đ) – 20% Vận dụng (2,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    tfScoringRule: "Phần Đúng/Sai gồm 2 câu (8 ý), tối đa 1,0đ/câu (bậc thang 0,1 – 0,25 – 0,5 – 1,0).",
    defaultExamCodes: ["1101", "1102", "1103", "1104"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ (4 lựa chọn)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 NB",
      },
      {
        key: "tf",
        shortLabel: "Đúng / Sai (ĐS)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0 điểm / câu (8 ý)",
        breakdownText: "4 NB, 4 TH",
      },
      {
        key: "sa",
        shortLabel: "Trả lời ngắn (TLN)",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (2,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "3 TH, 1 VD",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (TL)",
        fullLabel: "PHẦN IV. TỰ LUẬN (3,0 điểm)",
        questionCount: 3,
        itemCount: 4,
        points: 3.0,
        pointPerItemText: "0,75 điểm / ý (3 bài / 4 ý)",
        breakdownText: "2 TH (1,5đ), 2 VD (1,5đ)",
      },
    ],
    units: [
      {
        id: "hp11_1a",
        chapterOrder: 1,
        chapterTitle: "1. Hàm số lượng giác và phương trình lượng giác (5%)",
        unitTitle: "Giá trị lượng giác của góc lượng giác; Công thức lượng giác",
        percentText: "0%",
        pointsText: "0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {},
        specNB: "Không kiểm tra trực tiếp (đã đánh giá ở Giữa HK1).",
      },
      {
        id: "hp11_1b",
        chapterOrder: 1,
        chapterTitle: "1. Hàm số lượng giác và phương trình lượng giác (5%)",
        unitTitle: "Hàm số lượng giác",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C1" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết tập xác định, tập giá trị, tính chẵn lẻ hoặc chu kì tuần hoàn của hàm số lượng giác.",
      },
      {
        id: "hp11_1c",
        chapterOrder: 1,
        chapterTitle: "1. Hàm số lượng giác và phương trình lượng giác (5%)",
        unitTitle: "Phương trình lượng giác cơ bản",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C2" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết công thức nghiệm của phương trình lượng giác cơ bản $\\sin x = m, \\cos x = m, \\tan x = m$.",
      },
      {
        id: "hp11_2a",
        chapterOrder: 2,
        chapterTitle: "2. Dãy số. Cấp số cộng. Cấp số nhân (20%)",
        unitTitle: "Dãy số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C3" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết số hạng của dãy số cho bằng công thức tổng quát hoặc hệ thức truy hồi, tính tăng/giảm.",
      },
      {
        id: "hp11_2b",
        chapterOrder: 2,
        chapterTitle: "2. Dãy số. Cấp số cộng. Cấp số nhân (20%)",
        unitTitle: "Cấp số cộng",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C4" },
        tf: {},
        sa: { th: "TLN1" },
        essay: {},
        specNB: "Nhận biết công sai $d$, số hạng tổng quát $u_n = u_1 + (n-1)d$ của cấp số cộng.",
        specTH: "Tính số hạng hoặc tổng $n$ số hạng đầu $S_n$ của cấp số cộng (TLN1).",
      },
      {
        id: "hp11_2c",
        chapterOrder: 2,
        chapterTitle: "2. Dãy số. Cấp số cộng. Cấp số nhân (20%)",
        unitTitle: "Cấp số nhân",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C5" },
        tf: {},
        sa: {},
        essay: { vd: "Bài 1 (0,75đ)" },
        boldEssay: true,
        specNB: "Nhận biết công bội $q$, số hạng tổng quát $u_n = u_1 q^{n-1}$ của cấp số nhân.",
        specVD: "Vận dụng cấp số nhân giải bài toán thực tế về lãi kép, tăng trưởng dân số hoặc phân rã (Bài 1 TL – 0,75đ).",
      },
      {
        id: "hp11_3a",
        chapterOrder: 3,
        chapterTitle: "3. Các số đặc trưng đo xu thế trung tâm mẫu số liệu ghép nhóm (17,5%)",
        unitTitle: "Số trung bình và mốt của mẫu số liệu ghép nhóm",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C6" },
        tf: { nb: "1a", th: "1b" },
        sa: { th: "TLN2" },
        essay: {},
        specNB: "Nhận biết giá trị đại diện, nhóm chứa mốt và cỡ mẫu $n$ của mẫu số liệu ghép nhóm.",
        specTH: "Tính số trung bình cộng $\\overline{x}$ và mốt $M_o$ của mẫu số liệu ghép nhóm (ĐS 1b, TLN2).",
      },
      {
        id: "hp11_3b",
        chapterOrder: 3,
        chapterTitle: "3. Các số đặc trưng đo xu thế trung tâm mẫu số liệu ghép nhóm (17,5%)",
        unitTitle: "Trung vị và tứ phân vị của mẫu số liệu ghép nhóm",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: {},
        tf: { th: "1c, 1d" },
        sa: {},
        essay: {},
        specTH: "Xác định và tính trung vị $M_e$, tứ phân vị $Q_1, Q_2, Q_3$ từ bảng tần số ghép nhóm (ĐS 1c, 1d).",
      },
      {
        id: "hp11_4a",
        chapterOrder: 4,
        chapterTitle: "4. Giới hạn. Hàm số liên tục (20%)",
        unitTitle: "Giới hạn của dãy số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C7" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết giới hạn hữu hạn cơ bản của dãy số ($\\lim \\frac{1}{n^k} = 0$, $\\lim q^n = 0$ với $|q|<1$).",
      },
      {
        id: "hp11_4b",
        chapterOrder: 4,
        chapterTitle: "4. Giới hạn. Hàm số liên tục (20%)",
        unitTitle: "Giới hạn của hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C8" },
        tf: {},
        sa: { vd: "TLN3" },
        essay: {},
        specNB: "Nhận biết giới hạn hàm số tại một điểm và tại vô cực.",
        specVD: "Tìm tham số $a, b$ thỏa mãn giới hạn dạng vô định $\\frac{0}{0}$ hoặc $\\infty - \\infty$ (TLN3).",
      },
      {
        id: "hp11_4c",
        chapterOrder: 4,
        chapterTitle: "4. Giới hạn. Hàm số liên tục (20%)",
        unitTitle: "Hàm số liên tục",
        percentText: "10%",
        pointsText: "1,0đ",
        mc: { nb: "C9" },
        tf: {},
        sa: {},
        essay: { th: "Bài 2 (0,75đ)" },
        boldEssay: true,
        specNB: "Nhận biết định nghĩa hàm số liên tục tại một điểm $x_0$ và trên khoảng.",
        specTH: "Xét tính liên tục hoặc tìm tham số $m$ để hàm số cho bởi nhiều công thức liên tục tại $x_0$ (Bài 2 TL – 0,75đ).",
      },
      {
        id: "hp11_5",
        chapterOrder: 5,
        chapterTitle: "5. Đường thẳng và mặt phẳng trong không gian (0%)",
        unitTitle: "Đường thẳng và mặt phẳng trong không gian (giữ dòng hiển thị 0)",
        percentText: "0%",
        pointsText: "0đ",
        mc: {},
        tf: {},
        sa: {},
        essay: {},
        specNB: "Giữ dòng chuẩn ma trận Sở Hải Phòng (tỉ trọng 0% ở kì Cuối HK1).",
      },
      {
        id: "hp11_6a",
        chapterOrder: 6,
        chapterTitle: "6. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Hai đường thẳng song song",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: {},
        tf: { nb: "2a" },
        sa: {},
        essay: {},
        specNB: "Nhận biết vị trí tương đối giữa hai đường thẳng trong không gian và giao tuyến song song (ĐS 2a).",
      },
      {
        id: "hp11_6b",
        chapterOrder: 6,
        chapterTitle: "6. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Đường thẳng và mặt phẳng song song",
        percentText: "12,5%",
        pointsText: "1,25đ",
        mc: { nb: "C10" },
        tf: { nb: "2b" },
        sa: {},
        essay: { th: "Bài 3a (0,75đ)" },
        boldEssay: true,
        specNB: "Nhận biết dấu hiệu nhận biết đường thẳng song song với mặt phẳng (C10, ĐS 2b).",
        specTH: "Chứng minh đường thẳng song song với mặt phẳng trong hình chóp (Bài 3a TL – 0,75đ).",
      },
      {
        id: "hp11_6c",
        chapterOrder: 6,
        chapterTitle: "6. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Hai mặt phẳng song song",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "C11" },
        tf: { nb: "2c", th: "2d" },
        sa: { th: "TLN4" },
        essay: { vd: "Bài 3b (0,75đ)" },
        boldEssay: true,
        specNB: "Nhận biết điều kiện hai mặt phẳng song song và định lí Thales trong không gian (C11, ĐS 2c).",
        specTH: "Tính tỉ số đoạn thẳng bằng định lí Thales hoặc xác định giao tuyến hai mặt phẳng song song (ĐS 2d, TLN4).",
        specVD: "Chứng minh hai mặt phẳng song song hoặc xác định thiết diện/tỉ số hình học không gian (Bài 3b TL – 0,75đ).",
      },
      {
        id: "hp11_6d",
        chapterOrder: 6,
        chapterTitle: "6. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Phép chiếu song song",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C12" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết tính chất cơ bản của phép chiếu song song và hình biểu diễn của hình không gian.",
      },
    ],
    summarySubTable: [
      { levelLabel: "Nhận biết (NB)", detailText: "12 TNKQ (3,0đ) + 4 ý Đ/S (1,0đ)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Thông hiểu (TH)", detailText: "4 ý Đ/S (1,0đ) + 3 TLN (1,5đ) + 2 ý TL (1,5đ)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Vận dụng (VD)", detailText: "1 TLN (0,5đ) + 2 ý TL (1,5đ)", pointsText: "2,0đ", percentText: "20%" },
      { levelLabel: "Tổng cộng", detailText: "28 câu/ý (12 TNKQ, 2 Đ/S, 4 TLN, 3 bài/4 ý TL)", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "Đúng 4 phần: Phần I (12 câu TNKQ đều ở mức NB), Phần II (2 câu Đ/S: Câu 1 về Mẫu số liệu ghép nhóm [1a NB, 1b-c-d TH], Câu 2 về Quan hệ song song không gian [2a-b-c NB, 2d TH]), Phần III (4 câu TLN: TLN1 CSC, TLN2 Mốt/TB ghép nhóm, TLN3 VD giới hạn hàm số, TLN4 hai mp song song), Phần IV (3 bài Tự luận / 4 ý × 0,75đ: Bài 1 VD cấp số nhân, Bài 2 TH hàm số liên tục, Bài 3 gồm 3a TH đường thẳng // mp và 3b VD hai mp //).",
    ],
    scoringSummaryNote: "TNKQ: 12 × 0,25đ = 3,0đ | Đ/S: 2 câu × 1,0đ = 2,0đ | TLN: 4 × 0,5đ = 2,0đ | Tự luận: 3 bài / 4 ý × 0,75đ = 3,0đ.",
  },

  // =========================================================================
  // 4. SỞ GD&ĐT TP. HẢI PHÒNG — TOÁN 12 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_hp_2026_toan12_ck1",
    optionLabel: "[Sở GD Hải Phòng 2026-2027] Cuối HK1 - Toán 12 (100% Trắc nghiệm: 3 dạng thức)",
    provinceShort: "TP. Hải Phòng",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HẢI PHÒNG",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis: "Cấu trúc 100% Trắc nghiệm 3 dạng thức – Sở GD&ĐT TP. Hải Phòng",
    totalQuestionsText: "34 câu/lệnh (22 câu lớn) / 10,0 điểm",
    levelRatioText: "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    saMaxChars: 4,
    tfScoringRule: "Phần II (Đúng/Sai): 4 câu × 1,0đ (bậc thang: đúng 1 ý 0,1đ; 2 ý 0,25đ; 3 ý 0,5đ; 4 ý 1,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (NLC)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "10 Biết, 2 Hiểu",
      },
      {
        key: "tf",
        shortLabel: "Phần II (Đ/S)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (bậc thang 0,1–0,25–0,5–1,0)",
        breakdownText: "6 Biết, 6 Hiểu, 4 VD",
      },
      {
        key: "sa",
        shortLabel: "Phần III (TLN)",
        fullLabel: "PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (3,0 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5 điểm / câu (tối đa 4 kí tự)",
        breakdownText: "2 Hiểu, 4 VD",
      },
    ],
    units: [
      {
        id: "hp12_1_1",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35%)",
        unitTitle: "1.1. Tính đơn điệu và cực trị của hàm số",
        percentText: "5%",
        pointsText: "0,5đ",
        mc: { nb: "C1, C2" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết khoảng đơn điệu, điểm cực đại/cực tiểu từ bảng biến thiên hoặc đồ thị hàm số.",
      },
      {
        id: "hp12_1_2",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35%)",
        unitTitle: "1.2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C3" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết GTLN và GTNN của hàm số trên đoạn từ đồ thị hoặc bảng biến thiên.",
      },
      {
        id: "hp12_1_3",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35%)",
        unitTitle: "1.3. Đường tiệm cận, khảo sát sự biến thiên và vẽ đồ thị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C4, C5", th: "C6" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết đường tiệm cận đứng, ngang, xiên và nhận dạng đồ thị hàm bậc 3, phân thức (C4, C5).",
        specTH: "Xác định dấu các hệ số hoặc tính chất đồ thị từ bảng biến thiên/đồ thị cho trước (C6).",
      },
      {
        id: "hp12_1_4",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (35%)",
        unitTitle: "1.4. Ứng dụng đạo hàm giải quyết bài toán thực tiễn",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: {},
        tf: { th: "1a, 1b", vd: "1c, 1d" },
        sa: { th: "C1", vd: "C2" },
        essay: {},
        specTH: "Thiết lập hàm số biểu diễn vận tốc, nồng độ, doanh thu và tính đạo hàm sơ cấp (P.II: 1a, 1b; P.III: C1).",
        specVD: "Tìm GTLN/GTNN tối ưu hóa lợi nhuận, vật liệu, thời gian di chuyển (P.II: 1c, 1d; P.III: C2).",
      },
      {
        id: "hp12_2",
        chapterOrder: 2,
        chapterTitle: "2. Phương pháp tọa độ trong không gian Oxyz (45%)",
        unitTitle: "2.1. Vectơ, hệ trục tọa độ Oxyz và biểu thức tọa độ các phép toán",
        percentText: "45%",
        pointsText: "4,5đ",
        mc: { nb: "C7, C8, C9", th: "C10" },
        tf: { nb: "2a, 2b, 3a, 3b", th: "2c, 2d, 3c", vd: "3d" },
        sa: { th: "C3", vd: "C4, C5" },
        essay: {},
        specNB: "Xác định tọa độ điểm, tọa độ vectơ, hình chiếu, trung điểm, trọng tâm (P.I: C7–C9; P.II: 2a,2b,3a,3b).",
        specTH: "Tính tích vô hướng, góc giữa hai vectơ, độ dài vectơ và phép toán tổng/hiệu (P.I: C10; P.II: 2c,2d,3c; P.III: C3).",
        specVD: "Mô hình hóa hệ trục $Oxyz$ giải bài toán thực tiễn về cân bằng lực, đường bay, góc nhìn (P.II: 3d; P.III: C4, C5).",
      },
      {
        id: "hp12_3",
        chapterOrder: 3,
        chapterTitle: "3. Phân tích và xử lý dữ liệu – Mẫu số liệu ghép nhóm (20%)",
        unitTitle: "3.1. Khoảng biến thiên, khoảng tứ phân vị, phương sai và độ lệch chuẩn",
        percentText: "20%",
        pointsText: "2,0đ",
        mc: { nb: "C11, C12" },
        tf: { nb: "4a, 4b", th: "4c", vd: "4d" },
        sa: { vd: "C6" },
        essay: {},
        specNB: "Nhận biết khoảng biến thiên $R$, số trung bình và công thức phương sai, độ lệch chuẩn (P.I: C11, C12; P.II: 4a, 4b).",
        specTH: "Tính khoảng tứ phân vị $\\Delta_Q$ hoặc độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm (P.II: 4c).",
        specVD: "So sánh mức độ ổn định/phân tán giữa hai mẫu số liệu ghép nhóm thực tế (P.II: 4d; P.III: C6).",
      },
    ],
    summarySubTable: [
      { levelLabel: "Biết", detailText: "10 câu P.I + 6 lệnh P.II", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Hiểu", detailText: "2 câu P.I + 6 lệnh P.II + 2 câu P.III", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng", detailText: "4 lệnh P.II + 4 câu P.III", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Tổng cộng", detailText: "34 câu/lệnh (12 NLC, 4 Đ/S, 6 TLN) – 100% TNKQ", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (KHÔNG có Tự luận, essay = []): 12 câu P.I (NLC), 4 câu P.II (Đ/S, 16 ý), 6 câu P.III (TLN).",
      "RÀNG BUỘC CỨNG PHẦN III (TLN): Mọi đáp án của 6 câu Trả lời ngắn BẮT BUỘC là số có TỐI ĐA 4 KÍ TỰ (tính cả dấu âm '-' và dấu phẩy thập phân ',', ví dụ: '12', '-3,5', '0,25', '128'). Không ra đáp án dài hơn 4 kí tự!",
    ],
    scoringSummaryNote: "P.I (12 câu): 0,25đ/câu = 3,0đ | P.II (4 câu Đ/S): bậc thang 0,1–0,25–0,5–1,0 = 4,0đ | P.III (6 câu TLN, tối đa 4 kí tự): 0,5đ/câu = 3,0đ.",
  },

  // =========================================================================
  // 5. SỞ GD&ĐT TỈNH PHÚ THỌ — TOÁN 9 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_pt_2026_toan9_ck1",
    optionLabel: "[Sở GD Phú Thọ 2026-2027] Cuối HK1 - Toán 9 (100% TNKQ: 60 phút)",
    provinceShort: "Tỉnh Phú Thọ",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH PHÚ THỌ",
    schoolSubHeader: "TRƯỜNG THCS ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 9 (KNTT)",
    schoolYear: "Năm học 2026 – 2027",
    grade: 9,
    subject: "Toán",
    durationMinutes: 60,
    legalBasis: "Khung 100% TNKQ 60 phút – Sở GD&ĐT tỉnh Phú Thọ (SGK KNTT)",
    totalQuestionsText: "32 câu / 38 lệnh / 10,0 điểm",
    levelRatioText: "60% Biết (6,0đ) – 20% Hiểu (2,0đ) – 20% Vận dụng (2,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    tfScoringRule: "Phần II (Đúng/Sai): 2 câu (8 lệnh), CHẤM RIÊNG 0,25 điểm cho mỗi ý trả lời đúng (tổng 2,0đ).",
    defaultExamCodes: ["901", "902", "903", "904"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (28 câu)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (7,0 điểm)",
        questionCount: 28,
        itemCount: 28,
        points: 7.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "24 Biết, 4 Hiểu",
      },
      {
        key: "tf",
        shortLabel: "Phần II (2 câu / 8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "0,25 điểm / ý chấm riêng",
        breakdownText: "4 Hiểu, 4 VD",
      },
      {
        key: "sa",
        shortLabel: "Phần III (2 câu)",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "2 VD",
      },
    ],
    units: [
      {
        id: "pt9_c1_b1",
        chapterOrder: 1,
        chapterTitle: "Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn (20%)",
        unitTitle: "Bài 1. Khái niệm PT và HPT bậc nhất hai ẩn",
        percentText: "5%",
        mc: { nb: "C1, C2" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết phương trình bậc nhất hai ẩn, cặp số là nghiệm của phương trình/hệ phương trình.",
      },
      {
        id: "pt9_c1_b2",
        chapterOrder: 1,
        chapterTitle: "Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn (20%)",
        unitTitle: "Bài 2. Giải hệ hai phương trình bậc nhất hai ẩn",
        percentText: "5%",
        mc: { nb: "C3, C21" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Giải hệ hai phương trình bậc nhất hai ẩn đơn giản bằng phương pháp thế hoặc cộng đại số.",
      },
      {
        id: "pt9_c1_b3",
        chapterOrder: 1,
        chapterTitle: "Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn (20%)",
        unitTitle: "Bài 3. Giải bài toán bằng cách lập hệ phương trình",
        percentText: "10%",
        mc: {},
        tf: { th: "II.1a, II.1b", vd: "II.1c, II.1d" },
        sa: {},
        essay: {},
        specTH: "Biểu diễn các đại lượng chưa biết và lập hệ phương trình từ bài toán có lời văn (II.1a, II.1b).",
        specVD: "Giải hệ phương trình và đối chiếu điều kiện trả lời bài toán thực tiễn (II.1c, II.1d).",
      },
      {
        id: "pt9_c2_b4",
        chapterOrder: 2,
        chapterTitle: "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (22,5%)",
        unitTitle: "Bài 4. Phương trình quy về phương trình bậc nhất một ẩn",
        percentText: "7,5%",
        mc: { nb: "C4, C22", th: "C25" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết phương trình tích và điều kiện xác định của phương trình chứa ẩn ở mẫu (C4, C22).",
        specTH: "Giải phương trình chứa ẩn ở mẫu quy về phương trình bậc nhất (C25).",
      },
      {
        id: "pt9_c2_b5",
        chapterOrder: 2,
        chapterTitle: "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (22,5%)",
        unitTitle: "Bài 5. Bất đẳng thức và tính chất",
        percentText: "7,5%",
        mc: { nb: "C5, C6, C7" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết tính chất liên hệ giữa thứ tự với phép cộng và phép nhân.",
      },
      {
        id: "pt9_c2_b6",
        chapterOrder: 2,
        chapterTitle: "Chương II. Phương trình và bất phương trình bậc nhất một ẩn (22,5%)",
        unitTitle: "Bài 6. Bất phương trình bậc nhất một ẩn",
        percentText: "7,5%",
        mc: { nb: "C8, C9, C23" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết bất phương trình bậc nhất một ẩn và nghiệm của bất phương trình.",
      },
      {
        id: "pt9_c3_b7",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn bậc hai và căn bậc ba (12,5%)",
        unitTitle: "Bài 7. Căn bậc hai và căn thức bậc hai",
        percentText: "10%",
        mc: { nb: "C10", th: "C26" },
        tf: {},
        sa: { vd: "III.1" },
        essay: {},
        specNB: "Nhận biết căn bậc hai số học và điều kiện xác định của căn thức bậc hai (C10).",
        specTH: "Tính giá trị và biến đổi biểu thức chứa căn thức bậc hai dùng $\\sqrt{A^2}=|A|$ (C26).",
        specVD: "Vận dụng rút gọn căn thức tìm giá trị lớn nhất/nhỏ nhất hoặc nghiệm thỏa mãn điều kiện (III.1).",
      },
      {
        id: "pt9_c3_b8",
        chapterOrder: 3,
        chapterTitle: "Chương III. Căn bậc hai và căn bậc ba (12,5%)",
        unitTitle: "Bài 8. Khai căn bậc hai với phép nhân và phép chia",
        percentText: "2,5%",
        mc: { nb: "C11" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Áp dụng công thức khai căn một tích và một thương cho biểu thức số đơn giản.",
      },
      {
        id: "pt9_c4_b11",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Hệ thức lượng trong tam giác vuông (20%)",
        unitTitle: "Bài 11. Tỉ số lượng giác của góc nhọn",
        percentText: "10%",
        mc: { nb: "C12, C13, C24" },
        tf: { th: "II.2a" },
        sa: {},
        essay: {},
        competencyNote: "Câu 2 Đ/S liên bài: II.2a thuộc Bài 11; II.2b, II.2c, II.2d thuộc Bài 12.",
        specNB: "Nhận biết định nghĩa tỉ số lượng giác và quan hệ giữa hai góc phụ nhau (C12, C13, C24).",
        specTH: "Tính tỉ số lượng giác của góc nhọn trong bối cảnh hình học tam giác vuông (II.2a).",
      },
      {
        id: "pt9_c4_b12",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Hệ thức lượng trong tam giác vuông (20%)",
        unitTitle: "Bài 12. Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng",
        percentText: "10%",
        mc: { nb: "C14" },
        tf: { th: "II.2b", vd: "II.2c, II.2d" },
        sa: {},
        essay: {},
        competencyNote: "Tiếp nối Câu 2 Đ/S (II.2b Hiểu; II.2c, II.2d VD).",
        specNB: "Nhận biết hệ thức giữa cạnh và góc trong tam giác vuông (C14).",
        specTH: "Tính độ dài cạnh trong tam giác vuông (II.2b).",
        specVD: "Giải quyết bài toán thực tế về chiều cao, góc nâng/góc hạ (II.2c, II.2d).",
      },
      {
        id: "pt9_c5_b13",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (25%)",
        unitTitle: "Bài 13. Mở đầu về đường tròn",
        percentText: "2,5%",
        mc: { nb: "C15" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết tâm đối xứng, trục đối xứng và vị trí điểm đối với đường tròn.",
      },
      {
        id: "pt9_c5_b14",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (25%)",
        unitTitle: "Bài 14. Cung và dây của một đường tròn",
        percentText: "5%",
        mc: { nb: "C16, C17" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết quan hệ giữa đường kính và dây, số đo cung và góc ở tâm.",
      },
      {
        id: "pt9_c5_b15",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (25%)",
        unitTitle: "Bài 15. Độ dài của cung tròn. Diện tích hình quạt tròn và vành khuyên",
        percentText: "5%",
        mc: { nb: "C18", th: "C27" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết công thức độ dài cung tròn, diện tích hình quạt tròn (C18).",
        specTH: "Tính diện tích hình quạt tròn hoặc hình vành khuyên với số liệu cụ thể (C27).",
      },
      {
        id: "pt9_c5_b16",
        chapterOrder: 5,
        chapterTitle: "Chương V. Đường tròn (25%)",
        unitTitle: "Bài 16. Vị trí tương đối của đường thẳng và đường tròn; hai đường tròn",
        percentText: "12,5%",
        mc: { nb: "C19, C20", th: "C28" },
        tf: {},
        sa: { vd: "III.2" },
        essay: {},
        specNB: "Nhận biết dấu hiệu tiếp tuyến và vị trí tương đối giữa hai đường tròn (C19, C20).",
        specTH: "Tính độ dài đoạn tiếp tuyến hoặc khoảng cách tâm (C28).",
        specVD: "Vận dụng tính chất tiếp tuyến và đường tròn giải bài toán tính toán hình học/thực tiễn (III.2).",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (60 phút, essay = []): 28 câu P.I (C1–C24 mức Biết; C25–C28 mức Hiểu), 2 câu P.II (Đ/S, 8 ý: chấm riêng 0,25đ/ý), 2 câu P.III (III.1, III.2 mức VD).",
      "BẮT BUỘC giữ đúng cấu trúc liên bài của Câu 2 Đ/S (Phần II): ý II.2a thuộc Bài 11 (Tỉ số lượng giác của góc nhọn - Hiểu); ý II.2b (Hiểu) và II.2c, II.2d (VD) thuộc Bài 12 (Hệ thức giữa cạnh và góc trong tam giác vuông & ứng dụng).",
    ],
    scoringSummaryNote: "P.I (28 câu): 0,25đ/câu = 7,0đ | P.II (2 câu / 8 ý): CHẤM RIÊNG 0,25đ/ý đúng = 2,0đ | P.III (2 câu TLN): 0,5đ/câu = 1,0đ.",
  },

  // =========================================================================
  // 6. SỞ GD&ĐT TỈNH PHÚ THỌ — TOÁN 10 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_pt_2026_toan10_ck1",
    optionLabel: "[Sở GD Phú Thọ 2026-2027] Cuối HK1 - Toán 10 (100% TNKQ: 60 phút - KNTT)",
    provinceShort: "Tỉnh Phú Thọ",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH PHÚ THỌ",
    schoolSubHeader: "CỤM CM SỐ 19 – TRƯỜNG THPT MƯỜNG BI",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 10 (KNTT)",
    schoolYear: "Năm học 2026 – 2027",
    grade: 10,
    subject: "Toán",
    durationMinutes: 60,
    legalBasis: "Khung 100% TNKQ 60 phút – Cụm CM số 19, THPT Mường Bi (Sở Phú Thọ)",
    totalQuestionsText: "24 câu / 30 lệnh / 10,0 điểm",
    levelRatioText: "60% Nhận biết (~5,95đ) – 20% Thông hiểu (~2,05đ) – 20% Vận dụng (2,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    tfScoringRule: "Phần II (Đúng/Sai): 2 câu × 1,0đ (bậc thang: đúng 1 ý 0,1đ; 2 ý 0,25đ; 3 ý 0,5đ; 4 ý 1,0đ).",
    defaultExamCodes: ["1001", "1002", "1003", "1004"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (20 câu)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (7,0 điểm)",
        questionCount: 20,
        itemCount: 20,
        points: 7.0,
        pointPerItemText: "0,35 điểm / câu",
        breakdownText: "17 NB (I.1–I.17), 3 TH (I.18–I.20)",
      },
      {
        key: "tf",
        shortLabel: "Phần II (2 câu / 8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0 điểm / câu (bậc thang 0,1–0,25–0,5–1,0)",
        breakdownText: "4 TH, 4 VD",
      },
      {
        key: "sa",
        shortLabel: "Phần III (2 câu)",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "2 VD (III.1, III.2)",
      },
    ],
    units: [
      {
        id: "pt10_c1_b1",
        chapterOrder: 1,
        chapterTitle: "Chương I. Mệnh đề và tập hợp (10,5%)",
        unitTitle: "Bài 1. Mệnh đề",
        percentText: "3,5%",
        mc: { nb: "I.1" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết mệnh đề, mệnh đề phủ định, mệnh đề chứa biến và kí hiệu $\\forall, \\exists$.",
      },
      {
        id: "pt10_c1_b2",
        chapterOrder: 1,
        chapterTitle: "Chương I. Mệnh đề và tập hợp (10,5%)",
        unitTitle: "Bài 2. Tập hợp và các phép toán trên tập hợp",
        percentText: "7,0%",
        mc: { nb: "I.2, I.3" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết tập con, phép hợp, giao, hiệu, phần bù của hai tập hợp số.",
      },
      {
        id: "pt10_c2_b3",
        chapterOrder: 2,
        chapterTitle: "Chương II. Bất phương trình và hệ BPT bậc nhất hai ẩn (15,5%)",
        unitTitle: "Bài 3. Bất phương trình bậc nhất hai ẩn",
        percentText: "3,5%",
        mc: { nb: "I.4" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết bất phương trình bậc nhất hai ẩn và điểm thuộc miền nghiệm.",
      },
      {
        id: "pt10_c2_b4",
        chapterOrder: 2,
        chapterTitle: "Chương II. Bất phương trình và hệ BPT bậc nhất hai ẩn (15,5%)",
        unitTitle: "Bài 4. Hệ bất phương trình bậc nhất hai ẩn",
        percentText: "12,0%",
        mc: { nb: "I.5", th: "I.18" },
        tf: {},
        sa: { vd: "III.1" },
        essay: {},
        specNB: "Nhận biết miền nghiệm của hệ BPT bậc nhất hai ẩn (I.5).",
        specTH: "Xác định miền đa giác nghiệm hoặc giá trị biểu thức $F(x;y)$ tại đỉnh (I.18).",
        specVD: "Giải bài toán quy hoạch tuyến tính thực tiễn tìm lợi nhuận lớn nhất / chi phí nhỏ nhất (III.1).",
      },
      {
        id: "pt10_c3_b5",
        chapterOrder: 3,
        chapterTitle: "Chương III. Hệ thức lượng trong tam giác (24,0%)",
        unitTitle: "Bài 5. Giá trị lượng giác của một góc từ 0° đến 180°",
        percentText: "3,5%",
        mc: { nb: "I.6" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết giá trị lượng giác của góc tù và quan hệ hai góc bù nhau.",
      },
      {
        id: "pt10_c3_b6",
        chapterOrder: 3,
        chapterTitle: "Chương III. Hệ thức lượng trong tam giác (24,0%)",
        unitTitle: "Bài 6. Hệ thức lượng trong tam giác",
        percentText: "20,5%",
        mc: { nb: "I.7, I.8", th: "I.19" },
        tf: { th: "II.1a, II.1b", vd: "II.1c, II.1d" },
        sa: {},
        essay: {},
        specNB: "Nhận biết định lí côsin, định lí sin và các công thức diện tích tam giác (I.7, I.8).",
        specTH: "Tính cạnh, góc, bán kính $R, r$ hoặc diện tích tam giác (I.19, II.1a, II.1b).",
        specVD: "Vận dụng định lí sin/côsin giải quyết bài toán đo đạc thực tiễn khoảng cách, chiều cao (II.1c, II.1d).",
      },
      {
        id: "pt10_c4_b7",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Vectơ (39,5%)",
        unitTitle: "Bài 7. Các khái niệm mở đầu",
        percentText: "3,5%",
        mc: { nb: "I.9" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết vectơ cùng phương, cùng hướng, bằng nhau và độ dài vectơ.",
      },
      {
        id: "pt10_c4_b8",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Vectơ (39,5%)",
        unitTitle: "Bài 8. Tổng và hiệu của hai vectơ",
        percentText: "3,5%",
        mc: { nb: "I.10" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết quy tắc ba điểm, quy tắc hình bình hành và hiệu hai vectơ.",
      },
      {
        id: "pt10_c4_b9",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Vectơ (39,5%)",
        unitTitle: "Bài 9. Tích của một vectơ với một số",
        percentText: "3,5%",
        mc: { nb: "I.11" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết tính chất trung điểm, trọng tâm tam giác và điều kiện ba điểm thẳng hàng.",
      },
      {
        id: "pt10_c4_b10",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Vectơ (39,5%)",
        unitTitle: "Bài 10. Vectơ trong mặt phẳng tọa độ",
        percentText: "20,5%",
        mc: { nb: "I.12, I.13", th: "I.20" },
        tf: { th: "II.2a, II.2b", vd: "II.2c, II.2d" },
        sa: {},
        essay: {},
        specNB: "Xác định tọa độ điểm, tọa độ vectơ, tọa độ trung điểm và trọng tâm trên $Oxy$ (I.12, I.13).",
        specTH: "Thực hiện phép toán tọa độ vectơ và tìm đỉnh hình bình hành (I.20, II.2a, II.2b).",
        specVD: "Vận dụng tọa độ vectơ giải bài toán hình học và định vị chuyển động trên $Oxy$ (II.2c, II.2d).",
      },
      {
        id: "pt10_c4_b11",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Vectơ (39,5%)",
        unitTitle: "Bài 11. Tích vô hướng của hai vectơ",
        percentText: "8,5%",
        mc: { nb: "I.14" },
        tf: {},
        sa: { vd: "III.2" },
        essay: {},
        specNB: "Nhận biết công thức tích vô hướng và biểu thức tọa độ tích vô hướng (I.14).",
        specVD: "Vận dụng tích vô hướng tính công của lực, góc hoặc tìm điểm thỏa mãn điều kiện vuông góc/cực trị (III.2).",
      },
      {
        id: "pt10_c5_b12",
        chapterOrder: 5,
        chapterTitle: "Chương V. Các số đặc trưng của mẫu số liệu không ghép nhóm (10,5%)",
        unitTitle: "Bài 12. Số gần đúng và sai số",
        percentText: "3,5%",
        mc: { nb: "I.15" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết quy tắc làm tròn số gần đúng và độ chính xác $d$.",
      },
      {
        id: "pt10_c5_b13",
        chapterOrder: 5,
        chapterTitle: "Chương V. Các số đặc trưng của mẫu số liệu không ghép nhóm (10,5%)",
        unitTitle: "Bài 13. Các số đặc trưng đo xu thế trung tâm",
        percentText: "3,5%",
        mc: { nb: "I.16" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Tính số trung bình, trung vị, mốt hoặc tứ phân vị của mẫu số liệu không ghép nhóm.",
      },
      {
        id: "pt10_c5_b14",
        chapterOrder: 5,
        chapterTitle: "Chương V. Các số đặc trưng của mẫu số liệu không ghép nhóm (10,5%)",
        unitTitle: "Bài 14. Các số đặc trưng đo độ phân tán",
        percentText: "3,5%",
        mc: { nb: "I.17" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết khoảng biến thiên, khoảng tứ phân vị, phương sai và độ lệch chuẩn.",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (60 phút, essay = []): 20 câu Phần I (I.1–I.17 NB, I.18–I.20 TH, mỗi câu 0,35đ), 2 câu Phần II Đúng/Sai (II.1 về Hệ thức lượng trong tam giác, II.2 về Vectơ trong mặt phẳng tọa độ Oxy; mỗi câu a,b TH và c,d VD), 2 câu Phần III Trả lời ngắn (III.1 VD Hệ BPT bậc nhất hai ẩn, III.2 VD Tích vô hướng).",
    ],
    scoringSummaryNote: "P.I (20 câu): 0,35đ/câu = 7,0đ | P.II (2 câu Đ/S): bậc thang 0,1–0,25–0,5–1,0 = 2,0đ | P.III (2 câu TLN): 0,5đ/câu = 1,0đ.",
  },

  // =========================================================================
  // 7. SỞ GD&ĐT TỈNH PHÚ THỌ — TOÁN 11 — CUỐI HK1 (2026–2027)
  // =========================================================================
  {
    id: "prov_pt_2026_toan11_ck1",
    optionLabel: "[Sở GD Phú Thọ 2026-2027] Cuối HK1 - Toán 11 (100% TNKQ: 60 phút)",
    provinceShort: "Tỉnh Phú Thọ",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH PHÚ THỌ",
    schoolSubHeader: "TRƯỜNG THPT TÂN LẠC",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 11 (KNTT)",
    schoolYear: "Năm học 2026 – 2027",
    grade: 11,
    subject: "Toán",
    durationMinutes: 60,
    legalBasis: "Khung 100% TNKQ 60 phút – THPT Tân Lạc (Sở GD&ĐT tỉnh Phú Thọ)",
    totalQuestionsText: "32 câu / 38 lệnh / 10,0 điểm",
    levelRatioText: "60% Biết (6,0đ) – 20% Hiểu (2,0đ) – 20% Vận dụng (2,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    tfScoringRule: "Phần II (Đúng/Sai): 2 câu (8 lệnh), CHẤM RIÊNG 0,25 điểm cho mỗi ý trả lời đúng (tổng 2,0đ).",
    defaultExamCodes: ["1101", "1102", "1103", "1104"],
    parts: [
      {
        key: "mc",
        shortLabel: "Phần I (28 câu)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (7,0 điểm)",
        questionCount: 28,
        itemCount: 28,
        points: 7.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "24 Biết (I.1–I.24), 4 Hiểu (I.25–I.28)",
      },
      {
        key: "tf",
        shortLabel: "Phần II (2 câu / 8 ý)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "0,25 điểm / ý chấm riêng",
        breakdownText: "4 Hiểu, 4 VD",
      },
      {
        key: "sa",
        shortLabel: "Phần III (2 câu)",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (1,0 điểm)",
        questionCount: 2,
        itemCount: 2,
        points: 1.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "2 VD/VDC (III.1, III.2)",
      },
    ],
    units: [
      {
        id: "pt11_c1_b1",
        chapterOrder: 1,
        chapterTitle: "Chương I. Hàm số lượng giác và phương trình lượng giác (25%)",
        unitTitle: "Bài 1. Giá trị lượng giác của góc lượng giác",
        percentText: "2,5%",
        mc: { nb: "I.1" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Đổi độ – radian, nhận biết dấu các giá trị lượng giác trên đường tròn lượng giác.",
      },
      {
        id: "pt11_c1_b2",
        chapterOrder: 1,
        chapterTitle: "Chương I. Hàm số lượng giác và phương trình lượng giác (25%)",
        unitTitle: "Bài 2. Công thức lượng giác",
        percentText: "5%",
        mc: { nb: "I.2, I.3" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết công thức cộng, công thức nhân đôi và biến đổi tích thành tổng.",
      },
      {
        id: "pt11_c1_b3",
        chapterOrder: 1,
        chapterTitle: "Chương I. Hàm số lượng giác và phương trình lượng giác (25%)",
        unitTitle: "Bài 3. Hàm số lượng giác",
        percentText: "7,5%",
        mc: { nb: "I.4" },
        tf: { th: "II.1a, II.1b" },
        sa: {},
        essay: {},
        competencyNote: "Câu 1 Đ/S liên bài: II.1a-b (Hiểu) thuộc Bài 3; II.1c-d (VD) thuộc Bài 4.",
        specNB: "Nhận biết tập xác định, tính chẵn lẻ, tập giá trị của hàm số lượng giác (I.4).",
        specTH: "Tìm tập giá trị, GTLN/GTNN hoặc tính tuần hoàn của hàm lượng giác (II.1a, II.1b).",
      },
      {
        id: "pt11_c1_b4",
        chapterOrder: 1,
        chapterTitle: "Chương I. Hàm số lượng giác và phương trình lượng giác (25%)",
        unitTitle: "Bài 4. Phương trình lượng giác cơ bản",
        percentText: "10%",
        mc: { nb: "I.5", th: "I.25" },
        tf: { vd: "II.1c, II.1d" },
        sa: {},
        essay: {},
        competencyNote: "Tiếp nối Câu 1 Đ/S: II.1c-d (VD) giải PTLG trên đoạn hoặc bài toán thực tế.",
        specNB: "Nhận biết công thức nghiệm phương trình lượng giác cơ bản (I.5).",
        specTH: "Giải phương trình lượng giác đưa về cơ bản (I.25).",
        specVD: "Tìm số nghiệm trên khoảng/đoạn hoặc vận dụng mô hình dao động điều hòa (II.1c, II.1d).",
      },
      {
        id: "pt11_c2_b5",
        chapterOrder: 2,
        chapterTitle: "Chương II. Dãy số. Cấp số cộng và cấp số nhân (17,5%)",
        unitTitle: "Bài 5. Dãy số",
        percentText: "2,5%",
        mc: { nb: "I.6" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Tìm số hạng thứ $k$ của dãy số và nhận biết tính tăng/giảm, bị chặn.",
      },
      {
        id: "pt11_c2_b6",
        chapterOrder: 2,
        chapterTitle: "Chương II. Dãy số. Cấp số cộng và cấp số nhân (17,5%)",
        unitTitle: "Bài 6. Cấp số cộng",
        percentText: "5%",
        mc: { nb: "I.7, I.8" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết công sai $d$, số hạng tổng quát và tổng $S_n$ của cấp số cộng.",
      },
      {
        id: "pt11_c2_b7",
        chapterOrder: 2,
        chapterTitle: "Chương II. Dãy số. Cấp số cộng và cấp số nhân (17,5%)",
        unitTitle: "Bài 7. Cấp số nhân",
        percentText: "10%",
        mc: { nb: "I.9", th: "I.26" },
        tf: {},
        sa: { vd: "III.1" },
        essay: {},
        specNB: "Nhận biết công bội $q$ và số hạng tổng quát cấp số nhân (I.9).",
        specTH: "Tính tổng $n$ số hạng đầu của cấp số nhân (I.26).",
        specVD: "Giải bài toán thực tế về lãi kép, tăng trưởng dùng cấp số nhân (III.1).",
      },
      {
        id: "pt11_c3_b8",
        chapterOrder: 3,
        chapterTitle: "Chương III. Các số đặc trưng đo xu thế trung tâm mẫu số liệu ghép nhóm (7,5%)",
        unitTitle: "Bài 8. Mẫu số liệu ghép nhóm",
        percentText: "2,5%",
        mc: { nb: "I.10" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết giá trị đại diện, độ dài nhóm và tần số của nhóm.",
      },
      {
        id: "pt11_c3_b9",
        chapterOrder: 3,
        chapterTitle: "Chương III. Các số đặc trưng đo xu thế trung tâm mẫu số liệu ghép nhóm (7,5%)",
        unitTitle: "Bài 9. Các số đặc trưng đo xu thế trung tâm",
        percentText: "5%",
        mc: { nb: "I.11, I.12" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Tính số trung bình và xác định nhóm chứa mốt, nhóm chứa trung vị.",
      },
      {
        id: "pt11_c4_b10",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Bài 10. Đường thẳng và mặt phẳng trong không gian",
        percentText: "7,5%",
        mc: { nb: "I.13, I.14" },
        tf: { vd: "II.2c" },
        sa: {},
        essay: {},
        competencyNote: "Câu 2 Đ/S liên bài: II.2a-b (Bài 11 - Hiểu), II.2c (Bài 10 - VD), II.2d (Bài 13 - VD).",
        specNB: "Nhận biết cách xác định mặt phẳng và giao tuyến của hai mặt phẳng (I.13, I.14).",
        specVD: "Xác định giao điểm đường thẳng với mặt phẳng / thiết diện trong hình chóp (II.2c).",
      },
      {
        id: "pt11_c4_b11",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Bài 11. Hai đường thẳng song song",
        percentText: "10%",
        mc: { nb: "I.15, I.16" },
        tf: { th: "II.2a, II.2b" },
        sa: {},
        essay: {},
        specNB: "Nhận biết vị trí tương đối hai đường thẳng trong không gian (I.15, I.16).",
        specTH: "Chứng minh hai đường thẳng song song hoặc xác định giao tuyến song song (II.2a, II.2b).",
      },
      {
        id: "pt11_c4_b12",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Bài 12. Đường thẳng và mặt phẳng song song",
        percentText: "10%",
        mc: { nb: "I.17", th: "I.27" },
        tf: {},
        sa: { vd: "III.2" },
        essay: {},
        specNB: "Nhận biết dấu hiệu đường thẳng song song với mặt phẳng (I.17).",
        specTH: "Xác định giao tuyến của mặt phẳng chứa đường thẳng song song với mặt phẳng khác (I.27).",
        specVD: "Tính tỉ số đoạn thẳng hoặc diện tích thiết diện liên quan đến quan hệ song song (III.2).",
      },
      {
        id: "pt11_c4_b13",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Bài 13. Hai mặt phẳng song song",
        percentText: "7,5%",
        mc: { nb: "I.18, I.19" },
        tf: { vd: "II.2d" },
        sa: {},
        essay: {},
        specNB: "Nhận biết điều kiện hai mặt phẳng song song và định lí Thales (I.18, I.19).",
        specVD: "Chứng minh hai mặt phẳng song song / áp dụng định lí Thales tính tỉ số (II.2d).",
      },
      {
        id: "pt11_c4_b14",
        chapterOrder: 4,
        chapterTitle: "Chương IV. Quan hệ song song trong không gian (37,5%)",
        unitTitle: "Bài 14. Phép chiếu song song",
        percentText: "2,5%",
        mc: { nb: "I.20" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết hình chiếu song song của đoạn thẳng, tam giác, hình bình hành.",
      },
      {
        id: "pt11_c5_b15",
        chapterOrder: 5,
        chapterTitle: "Chương V. Giới hạn. Hàm số liên tục (12,5%)",
        unitTitle: "Bài 15. Giới hạn của dãy số",
        percentText: "5%",
        mc: { nb: "I.21, I.22" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Tính giới hạn cơ bản của dãy số dạng phân thức bậc nhất/bậc hai và cấp số nhân lùi vô hạn.",
      },
      {
        id: "pt11_c5_b16",
        chapterOrder: 5,
        chapterTitle: "Chương V. Giới hạn. Hàm số liên tục (12,5%)",
        unitTitle: "Bài 16. Giới hạn của hàm số (và liên hệ liên tục)",
        percentText: "7,5%",
        mc: { nb: "I.23, I.24", th: "I.28" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết giới hạn hàm số tại điểm và tại vô cực (I.23, I.24).",
        specTH: "Tính giới hạn dạng vô định $\\frac{0}{0}$ hoặc giới hạn một phía (I.28).",
      },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (60 phút, essay = []): 28 câu P.I (I.1–I.24 Biết; I.25–I.28 Hiểu), 2 câu P.II (Đ/S, 8 ý chấm riêng 0,25đ/ý), 2 câu P.III (III.1 VD Cấp số nhân, III.2 VD Đường thẳng & mp song song).",
      "BẮT BUỘC giữ đúng cấu trúc liên bài của 2 câu Đúng/Sai: Câu 1 Đ/S có II.1a-b (Bài 3: Hàm số LG - Hiểu) và II.1c-d (Bài 4: PTLG - VD); Câu 2 Đ/S (một hình chóp chung) có II.2a-b (Bài 11: Hai đường thẳng // - Hiểu), II.2c (Bài 10: Giao điểm/giao tuyến - VD), II.2d (Bài 13: Hai mặt phẳng // - VD).",
    ],
    scoringSummaryNote: "P.I (28 câu): 0,25đ/câu = 7,0đ | P.II (2 câu / 8 ý): CHẤM RIÊNG 0,25đ/ý đúng = 2,0đ | P.III (2 câu TLN): 0,5đ/câu = 1,0đ.",
  },

  // =========================================================================
  // 8. SỞ GD&ĐT TỈNH CÀ MAU — TOÁN 12 — CUỐI HK1 (CV 9921)
  // =========================================================================
  {
    id: "prov_cm_2026_toan12_ck1",
    optionLabel: "[Sở GD Cà Mau 2026-2027] Cuối HK1 - Toán 12 (CV 9921 - 100% TNKQ, gắn mã Năng lực)",
    provinceShort: "Tỉnh Cà Mau",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH CÀ MAU",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis: "Công văn 9921/SGDĐT-GDTrH ngày 09/12/2026 – Gắn mã Năng lực Toán học (TD/GQ/MH)",
    totalQuestionsText: "22 câu lớn / 34 lệnh / 10,0 điểm",
    levelRatioText: "55% Biết (5,5đ) – 30% Hiểu (3,0đ) – 15% Vận dụng (1,5đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: false,
    hasCompetencyCodes: true,
    tfScoringRule: "DT2 (4 câu Đ/S): 1,0đ/câu (bậc thang: đúng 1 ý 0,1đ; 2 ý 0,25đ; 3 ý 0,5đ; 4 ý 1,0đ).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "DT 1 (NLC)",
        fullLabel: "PHẦN I (DT 1). TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (30%)",
      },
      {
        key: "tf",
        shortLabel: "DT 2 (Đ/S)",
        fullLabel: "PHẦN II (DT 2). TRẮC NGHIỆM ĐÚNG – SAI (4,0 điểm)",
        questionCount: 4,
        itemCount: 16,
        points: 4.0,
        pointPerItemText: "1,0 điểm / câu (16 ý)",
        breakdownText: "2,5 câu Biết [10 ý – 25%], 1 câu Hiểu [4 ý – 10%], 0,5 câu VD [2 ý – 5%]",
      },
      {
        key: "sa",
        shortLabel: "DT 3 (TLN)",
        fullLabel: "PHẦN III (DT 3). TRẢ LỜI NGẮN (3,0 điểm)",
        questionCount: 6,
        itemCount: 6,
        points: 3.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "4 Hiểu [20%], 2 VD [10%]",
      },
    ],
    units: [
      {
        id: "cm12_1_1",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,25đ – 52,5%)",
        unitTitle: "1.1. Tính đơn điệu và cực trị của hàm số",
        percentText: "15%",
        pointsText: "1,50đ",
        mc: { nb: "Câu 1 (TD1.3), Câu 2 (TD1.2)" },
        tf: { nb: "Câu 1a, 1b (TD1.2)" },
        sa: { th: "Câu 1 (GQ3.2)" },
        essay: {},
        competencyNote: "Câu 1 Đ/S liên bài trải qua 1.1 (1a,1b) – 1.2 (1c) – 1.3 (1d).",
        specNB: "Nhận biết tính đơn điệu và cực trị từ đồ thị/bảng biến thiên [TD1.3, TD1.2].",
        specTH: "Giải bài toán tìm giá trị cực trị hoặc tham số đơn điệu [GQ3.2].",
      },
      {
        id: "cm12_1_2",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,25đ – 52,5%)",
        unitTitle: "1.2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "10%",
        pointsText: "1,00đ",
        mc: { nb: "Câu 3 (GQ1.4)" },
        tf: { nb: "Câu 1c (TD1.2)" },
        sa: { th: "Câu 2 (GQ3.2)" },
        essay: {},
        specNB: "Nhận biết GTLN, GTNN của hàm số trên đoạn [GQ1.4, TD1.2].",
        specTH: "Tìm GTLN, GTNN của hàm số bằng đạo hàm [GQ3.2].",
      },
      {
        id: "cm12_1_3",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,25đ – 52,5%)",
        unitTitle: "1.3. Đường tiệm cận của đồ thị hàm số",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "Câu 4 (TD1.1), Câu 5 (TD3.2)" },
        tf: { nb: "Câu 1d (GQ2.1)" },
        sa: {},
        essay: {},
        specNB: "Nhận biết tiệm cận đứng, ngang, xiên từ bảng biến thiên hoặc công thức [TD1.1, TD3.2, GQ2.1].",
      },
      {
        id: "cm12_1_4",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,25đ – 52,5%)",
        unitTitle: "1.4. Khảo sát sự biến thiên và vẽ đồ thị hàm số",
        percentText: "15%",
        pointsText: "1,50đ",
        mc: { nb: "Câu 6 (TD1.2), Câu 7 (TD1.3)" },
        tf: { nb: "Câu 2a, 2b, 2c (GQ2.1)", th: "Câu 2d (GQ3.2)" },
        sa: {},
        essay: {},
        specNB: "Nhận dạng đồ thị, tính đối xứng, giao điểm trục tọa độ của hàm số [TD1.2, TD1.3, GQ2.1].",
        specTH: "Phân tích tương giao hoặc tính chất nâng cao của đồ thị [GQ3.2].",
      },
      {
        id: "cm12_1_5",
        chapterOrder: 1,
        chapterTitle: "1. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,25đ – 52,5%)",
        unitTitle: "1.5. Ứng dụng đạo hàm giải quyết bài toán thực tiễn",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: {},
        tf: {},
        sa: { vd: "Câu 5 (MH2.1)" },
        essay: {},
        specVD: "Mô hình hóa toán học bài toán tối ưu thực tiễn về kinh tế, sản xuất hoặc hình học [MH2.1].",
      },
      {
        id: "cm12_2_1",
        chapterOrder: 2,
        chapterTitle: "2. Vectơ và hệ trục tọa độ trong không gian (3,50đ – 35%)",
        unitTitle: "2.1. Vectơ và các phép toán vectơ trong không gian",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "Câu 8 (TD1.1)" },
        tf: {},
        sa: { th: "Câu 3 (GQ3.2)" },
        essay: {},
        specNB: "Nhận biết tổng, hiệu vectơ, quy tắc hình hộp trong không gian [TD1.1].",
        specTH: "Tính độ dài tổng/hiệu hoặc tích vô hướng vectơ trong không gian [GQ3.2].",
      },
      {
        id: "cm12_2_2",
        chapterOrder: 2,
        chapterTitle: "2. Vectơ và hệ trục tọa độ trong không gian (3,50đ – 35%)",
        unitTitle: "2.2. Tọa độ của vectơ trong không gian",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: { nb: "Câu 9 (GQ1.4), Câu 10 (TD1.2)" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Xác định tọa độ điểm, tọa độ vectơ trong hệ trục $Oxyz$ [GQ1.4, TD1.2].",
      },
      {
        id: "cm12_2_3",
        chapterOrder: 2,
        chapterTitle: "2. Vectơ và hệ trục tọa độ trong không gian (3,50đ – 35%)",
        unitTitle: "2.3. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "Câu 11 (GQ2.2)" },
        tf: { nb: "Câu 3a, 3b, 3c (GQ2.1)", vd: "Câu 3d (GQ3.2)" },
        sa: { th: "Câu 4 (GQ3.2)", vd: "Câu 6 (MH2.1)" },
        essay: {},
        specNB: "Tính tọa độ tổng, hiệu, tích với số, trung điểm, trọng tâm [GQ2.2, GQ2.1].",
        specTH: "Tính góc giữa hai vectơ, tích vô hướng bằng tọa độ [GQ3.2].",
        specVD: "Giải quyết bài toán thực tiễn định vị không gian 3D (flycam, cảm biến, lực căng) [GQ3.2, MH2.1].",
      },
      {
        id: "cm12_3_1",
        chapterOrder: 3,
        chapterTitle: "3. Các số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm (1,25đ – 12,5%)",
        unitTitle: "3.1. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: { nb: "Câu 12 (GQ2.2)" },
        tf: { th: "Câu 4a (GQ3.2)" },
        sa: {},
        essay: {},
        competencyNote: "Câu 4 Đ/S liên bài: 4a thuộc mục 3.1; 4b, 4c, 4d thuộc mục 3.2.",
        specNB: "Tính khoảng biến thiên $R$ của mẫu số liệu ghép nhóm [GQ2.2].",
        specTH: "Tính khoảng tứ phân vị $\\Delta_Q$ [GQ3.2].",
      },
      {
        id: "cm12_3_2",
        chapterOrder: 3,
        chapterTitle: "3. Các số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm (1,25đ – 12,5%)",
        unitTitle: "3.2. Phương sai và độ lệch chuẩn",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: {},
        tf: { th: "Câu 4b, 4c (GQ3.2)", vd: "Câu 4d (GQ3.1)" },
        sa: {},
        essay: {},
        specTH: "Tính phương sai $s^2$ và độ lệch chuẩn $s$ từ bảng ghép nhóm [GQ3.2].",
        specVD: "Đánh giá, so sánh mức độ phân tán dữ liệu thực tiễn [GQ3.1].",
      },
    ],
    summarySubTable: [
      { levelLabel: "Biết", detailText: "12 câu DT1 (30%) + 2,5 câu DT2 [10 ý] (25%)", pointsText: "5,5đ", percentText: "55%" },
      { levelLabel: "Hiểu", detailText: "1 câu DT2 [4 ý] (10%) + 4 câu DT3 (20%)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng", detailText: "0,5 câu DT2 [2 ý] (5%) + 2 câu DT3 (10%)", pointsText: "1,5đ", percentText: "15%" },
      { levelLabel: "Tổng cộng", detailText: "12 DT1 + 4 DT2 (16 ý) + 6 DT3 – Gắn mã TD/GQ/MH", pointsText: "10,0đ", percentText: "100%" },
    ],
    promptConstraints: [
      "100% Trắc nghiệm (essay = []), gắn rõ mã năng lực Toán học (TD1.1, TD1.2, TD1.3, TD3.2, GQ1.4, GQ2.1, GQ2.2, GQ3.1, GQ3.2, MH2.1) vào từng câu/ý theo đúng Bảng đặc tả CV 9921 của Sở GD&ĐT Cà Mau.",
      "BẮT BUỘC giữ đúng cấu trúc liên bài của DT2: Câu 1 Đ/S dùng chung 1 hàm số phân thức/bậc 3 nhưng trải qua 3 bài: 1a, 1b (1.1 Đơn điệu/Cực trị - TD1.2), 1c (1.2 GTLN/GTNN - TD1.2), 1d (1.3 Tiệm cận - GQ2.1); Câu 4 Đ/S dùng chung 1 bảng mẫu số liệu ghép nhóm trải qua 2 bài: 4a (3.1 Khoảng tứ phân vị - GQ3.2) và 4b, 4c (3.2 Phương sai/Độ lệch chuẩn - GQ3.2), 4d (3.2 VD so sánh - GQ3.1).",
    ],
    scoringSummaryNote: "DT1 (12 câu): 0,25đ/câu = 3,0đ | DT2 (4 câu Đ/S): bậc thang 0,1–0,25–0,5–1,0 = 4,0đ | DT3 (6 câu TLN): 0,5đ/câu = 3,0đ. Tỉ lệ: 55% Biết – 30% Hiểu – 15% VD.",
  },

  // =========================================================================
  // 9. SỞ GD&ĐT TỈNH HÀ TĨNH — TOÁN 12 — CUỐI HK1 (CV 7991)
  // =========================================================================
  {
    id: "prov_ht_2026_toan12_ck1",
    optionLabel: "[Sở GD Hà Tĩnh 2026-2027] Cuối HK1 - Toán 12 (CV 7991 - 4 dạng thức: 90 phút)",
    provinceShort: "Tỉnh Hà Tĩnh",
    departmentHeader: "SỞ GIÁO DỤC VÀ ĐÀO TẠO TỈNH HÀ TĨNH",
    schoolSubHeader: "TRƯỜNG THPT ....................................",
    examTitle: "KIỂM TRA CUỐI HỌC KÌ I – MÔN TOÁN 12",
    schoolYear: "Năm học 2026 – 2027",
    grade: 12,
    subject: "Toán",
    durationMinutes: 90,
    legalBasis: "Công văn 7991/BGDĐT-GDTrH – Khung 4 dạng thức Sở GD&ĐT tỉnh Hà Tĩnh",
    totalQuestionsText: "26 lệnh hỏi (21 câu lớn) / 10,0 điểm",
    levelRatioText: "40% Biết (4,0đ) – 30% Hiểu (3,0đ) – 30% Vận dụng (3,0đ)",
    hasTF: true,
    hasSA: true,
    hasEssay: true,
    tfScoringRule: "Phần II (Đúng/Sai): 2 câu (8 ý) × 1,0đ/câu (bậc thang 0,1 – 0,25 – 0,5 – 1,0).",
    defaultExamCodes: ["1201", "1202", "1203", "1204"],
    parts: [
      {
        key: "mc",
        shortLabel: "TNKQ NLC (12 câu)",
        fullLabel: "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN (3,0 điểm)",
        questionCount: 12,
        itemCount: 12,
        points: 3.0,
        pointPerItemText: "0,25 điểm / câu",
        breakdownText: "12 Biết (30%)",
      },
      {
        key: "tf",
        shortLabel: "Đúng – Sai (2 câu)",
        fullLabel: "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (2,0 điểm)",
        questionCount: 2,
        itemCount: 8,
        points: 2.0,
        pointPerItemText: "1,0 điểm / câu (8 ý)",
        breakdownText: "4 Biết, 4 Hiểu (20%)",
      },
      {
        key: "sa",
        shortLabel: "Trả lời ngắn (4 câu)",
        fullLabel: "PHẦN III. TRẢ LỜI NGẮN (2,0 điểm)",
        questionCount: 4,
        itemCount: 4,
        points: 2.0,
        pointPerItemText: "0,5 điểm / câu",
        breakdownText: "4 VD (20%)",
      },
      {
        key: "essay",
        shortLabel: "Tự luận (3 câu)",
        fullLabel: "PHẦN IV. TỰ LUẬN (3,0 điểm)",
        questionCount: 3,
        itemCount: 3,
        points: 3.0,
        pointPerItemText: "1,0 điểm / câu",
        breakdownText: "2 Hiểu, 1 VD (30%)",
      },
    ],
    units: [
      {
        id: "ht12_c1_b1",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,50đ – 55%)",
        unitTitle: "Bài 1. Tính đơn điệu và cực trị của hàm số",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: { nb: "C1, C2" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết khoảng đơn điệu, điểm cực trị của hàm số từ bảng biến thiên hoặc đồ thị.",
      },
      {
        id: "ht12_c1_b2",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,50đ – 55%)",
        unitTitle: "Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C3" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết GTLN, GTNN của hàm số trên đoạn cho trước.",
      },
      {
        id: "ht12_c1_b3",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,50đ – 55%)",
        unitTitle: "Bài 3. Đường tiệm cận của đồ thị hàm số",
        percentText: "5%",
        pointsText: "0,50đ",
        mc: { nb: "C4, C5" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết đường tiệm cận đứng, tiệm cận ngang và tiệm cận xiên của đồ thị hàm số.",
      },
      {
        id: "ht12_c1_b4",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,50đ – 55%)",
        unitTitle: "Bài 4. Khảo sát sự biến thiên và vẽ đồ thị một số hàm số cơ bản",
        percentText: "22,5%",
        pointsText: "2,25đ",
        mc: { nb: "C6" },
        tf: { nb: "1a, 1b", th: "1c, 1d" },
        sa: {},
        essay: { th: "TL1 (1,0đ)" },
        boldEssay: true,
        specNB: "Nhận dạng đồ thị, tâm đối xứng, giao điểm với các trục tọa độ (C6, ĐS 1a, 1b).",
        specTH: "Phân tích biến thiên, tương giao và khảo sát vẽ đồ thị hàm bậc 3 hoặc phân thức (ĐS 1c, 1d; TL1 – 1,0đ).",
      },
      {
        id: "ht12_c1_b5",
        chapterOrder: 1,
        chapterTitle: "Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số (5,50đ – 55%)",
        unitTitle: "Bài 5. Ứng dụng đạo hàm để giải quyết một số vấn đề thực tiễn",
        percentText: "20%",
        pointsText: "2,00đ",
        mc: {},
        tf: {},
        sa: { vd: "TLN1, TLN2" },
        essay: { vd: "TL2 (1,0đ)" },
        boldEssay: true,
        specVD: "Mô hình hóa và tìm giá trị tối ưu trong bài toán kinh tế, vật lí, hình học thực tế (TLN1, TLN2, TL2 – 1,0đ).",
      },
      {
        id: "ht12_c2_b6",
        chapterOrder: 2,
        chapterTitle: "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (3,50đ – 35%)",
        unitTitle: "Bài 6. Vectơ trong không gian",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C7" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết quy tắc cộng, trừ, quy tắc hình hộp và góc giữa hai vectơ trong không gian.",
      },
      {
        id: "ht12_c2_b7",
        chapterOrder: 2,
        chapterTitle: "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (3,50đ – 35%)",
        unitTitle: "Bài 7. Hệ trục tọa độ trong không gian",
        percentText: "15%",
        pointsText: "1,50đ",
        mc: { nb: "C8, C9" },
        tf: { nb: "2a, 2b", th: "2c, 2d" },
        sa: {},
        essay: {},
        specNB: "Xác định tọa độ điểm, tọa độ vectơ, hình chiếu vuông góc trên các trục/mặt phẳng tọa độ (C8, C9; ĐS 2a, 2b).",
        specTH: "Xác định tọa độ đỉnh hình hộp/hình chóp gắn vào hệ trục $Oxyz$ (ĐS 2c, 2d).",
      },
      {
        id: "ht12_c2_b8",
        chapterOrder: 2,
        chapterTitle: "Chương II. Vectơ và hệ trục tọa độ trong không gian Oxyz (3,50đ – 35%)",
        unitTitle: "Bài 8. Biểu thức tọa độ của các phép toán vectơ",
        percentText: "17,5%",
        pointsText: "1,75đ",
        mc: { nb: "C10" },
        tf: {},
        sa: { vd: "TLN3" },
        essay: { th: "TL3 (1,0đ)" },
        boldEssay: true,
        specNB: "Nhận biết công thức tọa độ tổng/hiệu, trung điểm, trọng tâm (C10).",
        specTH: "Tính tích vô hướng, góc giữa hai vectơ, chứng minh vuông góc/tính diện tích bằng tọa độ (TL3 – 1,0đ).",
        specVD: "Vận dụng biểu thức tọa độ giải bài toán thực tiễn định vị 3D / cực trị độ dài (TLN3).",
      },
      {
        id: "ht12_c3_b9",
        chapterOrder: 3,
        chapterTitle: "Chương III. Các số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm (1,00đ – 10%)",
        unitTitle: "Bài 9. Khoảng biến thiên và khoảng tứ phân vị",
        percentText: "7,5%",
        pointsText: "0,75đ",
        mc: { nb: "C11" },
        tf: {},
        sa: { vd: "TLN4" },
        essay: {},
        specNB: "Nhận biết công thức khoảng biến thiên $R$ của mẫu số liệu ghép nhóm (C11).",
        specVD: "Tính khoảng tứ phân vị $\\Delta_Q$ và phân tích số liệu thực tiễn (TLN4).",
      },
      {
        id: "ht12_c3_b10",
        chapterOrder: 3,
        chapterTitle: "Chương III. Các số đặc trưng đo mức độ phân tán mẫu số liệu ghép nhóm (1,00đ – 10%)",
        unitTitle: "Bài 10. Phương sai và độ lệch chuẩn",
        percentText: "2,5%",
        pointsText: "0,25đ",
        mc: { nb: "C12" },
        tf: {},
        sa: {},
        essay: {},
        specNB: "Nhận biết công thức phương sai $s^2$ và độ lệch chuẩn $s$ của mẫu số liệu ghép nhóm.",
      },
    ],
    summarySubTable: [
      { levelLabel: "Biết", detailText: "12 câu NLC (3,0đ) + 4 ý Đ/S (1,0đ)", pointsText: "4,0đ", percentText: "40%" },
      { levelLabel: "Hiểu", detailText: "4 ý Đ/S (1,0đ) + 2 câu TL (2,0đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Vận dụng", detailText: "4 câu TLN (2,0đ) + 1 câu TL (1,0đ)", pointsText: "3,0đ", percentText: "30%" },
      { levelLabel: "Tổng cộng", detailText: "26 lệnh hỏi (21 câu lớn: 12 NLC, 2 Đ/S, 4 TLN, 3 TL)", pointsText: "10,0đ", percentText: "100%" },
    ],
    referenceExamStyle: {
      codeTitle: "Đề tham khảo Mã đề 1221 – Sở GD&ĐT tỉnh Hà Tĩnh",
      sections: [
        {
          partLabel: "Phần I (12 câu NLC – Biết)",
          guidance:
            "C1 (BBT → khoảng đơn điệu); C2 (Đồ thị → điểm/giá trị cực trị); C3 (Đồ thị → GTNN trên đoạn $[a; b]$); C4–C5 (BBT → tìm TCĐ, TCN); C6 (Đồ thị hàm phân thức bậc nhất/bậc nhất → nhận dạng công thức hàm số); C7 (Hình hộp → quy tắc cộng vectơ/quy tắc hình hộp); C8 (Tìm tọa độ điểm từ biểu diễn $\\vec{i}, \\vec{j}, \\vec{k}$); C9 (Xác định điểm thuộc mặt phẳng tọa độ $(Oxy), (Oyz), (Oxz)$); C10 (Tọa độ tổng/hiệu 2 vectơ); C11 (Bảng tần số ghép nhóm → khoảng biến thiên $R$); C12 (Cho phương sai $s^2$ → tìm độ lệch chuẩn $s$).",
        },
        {
          partLabel: "Phần II (2 câu Đúng – Sai)",
          guidance:
            "C1 (Khảo sát hàm số: a) Tập xác định, b) Giá trị hàm số hoặc tiệm cận, c) Đạo hàm và khoảng đơn điệu, d) GTLN của hàm số trên một đoạn); C2 (Tọa độ trong không gian $Oxyz$: a) Tọa độ trung điểm/vectơ, b) Độ dài đoạn thẳng, c) Tích vô hướng hai vectơ, d) Góc hoặc điều kiện vuông góc).",
        },
        {
          partLabel: "Phần III (4 câu Trả lời ngắn – VD)",
          guidance:
            "C1 (Bài toán tối ưu lợi nhuận kinh doanh bằng đạo hàm); C2 (Bài toán tối ưu tổng độ dài đường ống hình học); C3 (Tính khoảng tứ phân vị $\\Delta_Q$ từ mẫu số liệu ghép nhóm, làm tròn đến hàng phần trăm); C4 (Bài toán cân bằng lực căng 3 dây cáp trong không gian $Oxyz$, làm tròn đến hàng phần mười).",
        },
        {
          partLabel: "Phần IV (3 câu Tự luận)",
          guidance:
            "C1 (Hiểu – 1,0đ: Tìm tọa độ các điểm cực trị của hàm số cho trước); C2 (Hiểu – 1,0đ: Hình học tọa độ $Oxyz$ — chứng minh tam giác vuông, tìm tọa độ đỉnh thứ tư của hình chữ nhật và tính diện tích); C3 (Vận dụng – 1,0đ: Mô hình hóa bài toán thực tế kết hợp đồ thị hàm bậc ba và đường thẳng để tìm khoảng cách ngắn nhất).",
        },
      ],
    },
    promptConstraints: [
      "4 dạng thức chuẩn CV 7991 Sở GD&ĐT Hà Tĩnh: Phần I (12 câu NLC đều mức Biết), Phần II (2 câu Đ/S: Câu 1 Bài 4 Khảo sát hàm số [1a,1b Biết; 1c,1d Hiểu], Câu 2 Bài 7 Hệ trục Oxyz [2a,2b Biết; 2c,2d Hiểu]), Phần III (4 câu TLN đều mức VD: TLN1 & TLN2 Ứng dụng đạo hàm thực tiễn, TLN3 Tọa độ Oxyz, TLN4 Khoảng tứ phân vị), Phần IV (3 câu Tự luận × 1,0đ: TL1 Hiểu khảo sát/vẽ đồ thị, TL2 VD tối ưu thực tế đạo hàm, TL3 Hiểu biểu thức tọa độ vectơ Oxyz).",
    ],
    scoringSummaryNote: "NLC (12 câu): 0,25đ/câu = 3,0đ | Đ/S (2 câu): bậc thang 0,1–0,25–0,5–1,0 = 2,0đ | TLN (4 câu): 0,5đ/câu = 2,0đ | Tự luận (3 câu): 1,0đ/câu = 3,0đ.",
  },
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH2,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH3,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH4,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH5,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH6,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH7,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH8,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH9,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH10,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH11,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH12,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH13,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH14,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH15,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH16,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH17,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH18,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH19,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH20,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH21_HSG,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH22_LD12,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH23_HSG2,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH24_GL9,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH25_LD_HSG2,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH26_SONLA,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH27_BACNINH,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH28_VINHLOC,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH29_TOAN12_CK1_7SO,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH30_TOAN12_CK1_TQ_QNI,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH31_HCM_TS10_2027,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH32_DN_HSG9,
];

function getSemesterSortRank(tpl: ProvincialExamTemplate): number {
  const s = `${tpl.semesterLabel || ""} ${tpl.optionLabel}`.toLowerCase();
  if (s.includes("hk2") || s.includes("học kì ii") || s.includes("kỳ 2")) return 2;
  return 1;
}

function getSubjectSortRank(subject: ProvincialExamTemplate["subject"]): number {
  if (subject === "Toán") return 1;
  if (subject === "Tiếng Việt") return 2;
  if (subject === "Ngữ văn") return 3;
  return 4;
}

export type EducationLevelKey = "primary" | "thcs" | "thpt";

export interface EducationLevelInfo {
  key: EducationLevelKey;
  label: string;
  order: number;
}

export function getEducationLevelInfo(
  grade: ProvincialExamTemplate["grade"]
): EducationLevelInfo {
  if (grade === 5) {
    return { key: "primary", label: "Tiểu học (Lớp 5)", order: 1 };
  }
  if (grade === 9) {
    return { key: "thcs", label: "THCS (Lớp 9)", order: 2 };
  }
  return { key: "thpt", label: "THPT (Lớp 10–12)", order: 3 };
}

/** Toàn bộ mẫu Ma trận sắp xếp khoa học từ Bắc vào Nam theo mã tỉnh/TP (cùng tỉnh/TP liền kề, theo cấp học & lớp tăng dần, Toán -> Tiếng Việt -> Ngữ văn, HK1 -> HK2) */
export const PROVINCIAL_EXAM_TEMPLATES_2026: ProvincialExamTemplate[] = [
  ...RAW_PROVINCIAL_EXAM_TEMPLATES_2026,
].sort((a, b) => {
  const metaA = PROVINCE_META_MAP.get(a.provinceShort);
  const metaB = PROVINCE_META_MAP.get(b.provinceShort);
  const orderDiff = (metaA?.northToSouthOrder ?? 999) - (metaB?.northToSouthOrder ?? 999);
  if (orderDiff !== 0) return orderDiff;
  if (a.grade !== b.grade) return a.grade - b.grade;
  const subjDiff = getSubjectSortRank(a.subject) - getSubjectSortRank(b.subject);
  if (subjDiff !== 0) return subjDiff;
  return getSemesterSortRank(a) - getSemesterSortRank(b);
});

export interface ProvincialExamGroup {
  code: string;
  provinceShort: ProvincialProvinceShort;
  region: "Miền Bắc" | "Miền Trung" | "Miền Nam";
  groupLabel: string;
  templates: ProvincialExamTemplate[];
}

export const PROVINCIAL_EXAM_GROUPS_2026: ProvincialExamGroup[] = PROVINCE_DIRECTORY_2026.map(
  (entry) => {
    const templates = PROVINCIAL_EXAM_TEMPLATES_2026.filter(
      (t) => t.provinceShort === entry.provinceShort
    );
    return {
      code: entry.code,
      provinceShort: entry.provinceShort,
      region: entry.region,
      groupLabel: `[${entry.code}] ${entry.provinceShort} — ${entry.region} (${templates.length} mẫu)`,
      templates,
    };
  }
).filter((g) => g.templates.length > 0);

export interface ProvincialExamHierarchyGroup {
  key: string;
  code: string;
  provinceShort: ProvincialProvinceShort;
  region: "Miền Bắc" | "Miền Trung" | "Miền Nam";
  levelKey: EducationLevelKey;
  levelLabel: string;
  groupLabel: string;
  templates: ProvincialExamTemplate[];
}

/** Bộ 13 mẫu chuẩn phân hệ Thi Học sinh giỏi THPT cấp Tỉnh/Thành phố – Môn Toán (Thang 20,0 & 40,0) */
export const PROVINCIAL_HSG_TEMPLATES_2026: ProvincialExamTemplate[] = [
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH21_HSG.slice(0, 1),
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH25_LD_HSG2,
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH21_HSG.slice(1),
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH23_HSG2,
];

/** Bộ 03 mẫu chuẩn phân hệ Tuyển sinh vào lớp 10 THPT (2027–2028) – Sở GD&ĐT TP. Hồ Chí Minh (CV 14084/SGDĐT-QLCL) */
export const PROVINCIAL_TS10_TEMPLATES_2027: ProvincialExamTemplate[] = [
  ...PROVINCIAL_EXAM_TEMPLATES_2026_BATCH31_HCM_TS10_2027,
];

/** Toàn bộ cây phân cấp chuẩn kèm nhóm riêng Tuyển sinh 10 (2027–2028) & Thi HSG THPT ở cuối danh sách */
export const PROVINCIAL_EXAM_HIERARCHY_GROUPS_2026: ProvincialExamHierarchyGroup[] = [
  ...PROVINCIAL_EXAM_GROUPS_2026.flatMap((provGroup) => {
    const levels: EducationLevelKey[] = ["primary", "thcs", "thpt"];
    return levels
      .map((levelKey) => {
        const templates = provGroup.templates.filter(
          (t) =>
            t.category !== "hsg_thpt" &&
            t.category !== "ts10" &&
            getEducationLevelInfo(t.grade).key === levelKey
        );
        if (templates.length === 0) return null;
        const levelInfo = getEducationLevelInfo(templates[0].grade);
        return {
          key: `${provGroup.code}_${levelKey}`,
          code: provGroup.code,
          provinceShort: provGroup.provinceShort,
          region: provGroup.region,
          levelKey,
          levelLabel: levelInfo.label,
          groupLabel: `[${provGroup.code}] ${provGroup.provinceShort} ▸ ${levelInfo.label} (${templates.length} mẫu)`,
          templates,
        };
      })
      .filter((g): g is ProvincialExamHierarchyGroup => g !== null);
  }),
  {
    key: "TS10_2027_HCM",
    code: "TS10",
    provinceShort: "TP. Hồ Chí Minh",
    region: "Miền Nam",
    levelKey: "thcs",
    levelLabel: "Tuyển sinh vào lớp 10 (2027–2028) ▸ Sở GD&ĐT TP. Hồ Chí Minh",
    groupLabel: `★ Tuyển sinh vào lớp 10 (2027–2028) ▸ Sở GD&ĐT TP. Hồ Chí Minh (CV 14084 | ${PROVINCIAL_TS10_TEMPLATES_2027.length} môn)`,
    templates: PROVINCIAL_TS10_TEMPLATES_2027,
  },
  {
    key: "HSG_THPT_20",
    code: "HSG",
    provinceShort: "Tỉnh Lâm Đồng",
    region: "Miền Trung",
    levelKey: "thpt",
    levelLabel: "Thi HSG THPT (Thang 20,0đ / 40,0đ)",
    groupLabel: `★ Thi Học sinh giỏi THPT cấp Tỉnh/TP – Môn Toán (20,0đ / 40,0đ | ${PROVINCIAL_HSG_TEMPLATES_2026.length} mẫu)`,
    templates: PROVINCIAL_HSG_TEMPLATES_2026,
  },
];

export function getProvincialTemplateById(
  id: string
): ProvincialExamTemplate | undefined {
  return PROVINCIAL_EXAM_TEMPLATES_2026.find((t) => t.id === id);
}
