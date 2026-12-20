import mammoth from 'mammoth';
import { apiFetch } from '../lib/apiFetch';
import type { ProvincialExamTemplate, MatrixCellSpec } from '../data/provincialExamTemplates2026';
import {
  unflattenMarkdownTables,
  embedBbtSvgsInText,
  autoEnrichTextWithVisuals,
  generateFunctionGraphSvg,
  generateBbtSvg,
  analyzeFunctionToBbt,
  syntheticBbtFromQuestion,
  generateSyntheticGraphSvg,
} from '../lib/bbtRenderer';

export type StudyGuideQuestionFormat =
  | 'TN nhiều lựa chọn'
  | 'Đúng-Sai'
  | 'Trả lời ngắn'
  | 'Tự luận';

export type StudyGuideCognitiveLevel = 'Biết' | 'Hiểu' | 'Vận dụng';

export type StudyGuideSolutionMode = 'none' | 'brief' | 'detailed';

export interface StudyGuideOutlineItem {
  id: string;
  chu_de: string;
  ten_dang_bai: string;
  dang_thuc: StudyGuideQuestionFormat;
  muc_do: StudyGuideCognitiveLevel;
  so_cau: number;
  mo_ta_bo_sung?: string;
}

export interface StudyGuideOutlineMeta {
  title: string;
  subject: string;
  grade: string;
  semester: string;
  sourceLabel: string;
  departmentHeader?: string;
}

export interface StudyGuideAnalysisResult {
  meta: StudyGuideOutlineMeta;
  items: StudyGuideOutlineItem[];
}

export interface StudyGuideGeneratedSection {
  outlineId: string;
  tom_tat_ly_thuyet: string;
  noi_dung_bai_tap: string;
  dap_an_va_loi_giai: string;
  status: 'idle' | 'generating' | 'done' | 'error';
  error?: string;
  generatedQuestionCount?: number;
  progressText?: string;
  solutionMode?: StudyGuideSolutionMode;
}

export const STUDY_GUIDE_FORMATS: StudyGuideQuestionFormat[] = [
  'TN nhiều lựa chọn',
  'Đúng-Sai',
  'Trả lời ngắn',
  'Tự luận',
];

export const STUDY_GUIDE_LEVELS: StudyGuideCognitiveLevel[] = [
  'Biết',
  'Hiểu',
  'Vận dụng',
];

const STUDY_GUIDE_MODEL = 'gemini-4-hydrogen';

function formatCellSpec(spec?: MatrixCellSpec): string {
  if (!spec) return '';
  const parts: string[] = [];
  if (spec.nb) parts.push(`Biết: ${spec.nb}`);
  if (spec.th) parts.push(`Hiểu: ${spec.th}`);
  if (spec.vd) parts.push(`Vận dụng: ${spec.vd}`);
  if (spec.vdc) parts.push(`Vận dụng cao: ${spec.vdc}`);
  return parts.join(', ');
}

/**
 * Serializes a built-in ProvincialExamTemplate into a detailed structured text representation
 * so Gemini can accurately extract every knowledge unit, format, and cognitive level.
 */
export function serializeProvincialTemplateToText(template: ProvincialExamTemplate): string {
  const lines: string[] = [
    `SỞ GD&ĐT: ${template.departmentHeader}`,
    `KỲ THI / ĐỀ: ${template.examTitle}`,
    `TỈNH/TP: ${template.provinceShort}`,
    `MÔN HỌC: ${template.subject}`,
    `KHỐI LỚP: Lớp ${template.grade}`,
    `HỌC KÌ: ${template.semesterLabel || 'Cuối HK1'} (${template.schoolYear})`,
    `THỜI GIAN: ${template.durationMinutes} phút`,
    `THANG ĐIỂM: ${template.totalPoints ?? 10},0 điểm${template.category === 'hsg_thpt' ? ' (Kỳ thi Học sinh giỏi THPT)' : ''}`,
    `CẤU TRÚC TỔNG QUÁT: ${template.totalQuestionsText} | Tỉ lệ mức độ: ${template.levelRatioText}`,
  ];

  if (template.tfScoringRule && template.hasTF) {
    lines.push(`QUY TẮC CHẤM ĐÚNG – SAI: ${template.tfScoringRule}`);
  }

  if (template.splitSessionNote) {
    lines.push(`PHÂN TÁCH THỜI GIAN THI: ${template.splitSessionNote}`);
  }

  if (template.noCalculatorNote) {
    lines.push(`LƯU Ý PHÒNG THI: ${template.noCalculatorNote}`);
  }

  if (template.hsgSessions?.length) {
    lines.push('\nTÙY CHỌN NGÀY / VÒNG THI HSG:');
    template.hsgSessions.forEach((s) => {
      lines.push(`- ${s.label} (${s.totalPoints},0 điểm, ${s.durationMinutes} phút, ${s.essayCount} câu): ${s.essayPointsText}`);
    });
  }

  if (template.hsgVariants?.length) {
    lines.push('\nCÁC PHƯƠNG ÁN MA TRẬN HSG:');
    template.hsgVariants.forEach((v) => {
      lines.push(`- ${v.label} (${v.gradeDistributionText}): ${v.mcBreakdown}; ${v.tfBreakdown}; ${v.essayBreakdown}`);
    });
  }

  if (template.parts && template.parts.length > 0) {
    lines.push('\nCÁC PHẦN TRONG MA TRẬN:');
    template.parts.forEach((p) => {
      lines.push(`- ${p.fullLabel} (${p.questionCount} câu, ${p.points} điểm): ${p.breakdownText}`);
    });
  }

  if (template.primaryMatrix?.mainTable?.rows?.length) {
    lines.push('\nCHI TIẾT MA TRẬN TIỂU HỌC:');
    template.primaryMatrix.mainTable.rows.forEach((row, idx) => {
      const m1 = [row.countM1.tn ? `TN:${row.countM1.tn}` : '', row.countM1.tl ? `TL:${row.countM1.tl}` : '']
        .filter(Boolean)
        .join(', ');
      const m2 = [row.countM2.tn ? `TN:${row.countM2.tn}` : '', row.countM2.tl ? `TL:${row.countM2.tl}` : '']
        .filter(Boolean)
        .join(', ');
      const m3 = [row.countM3.tn ? `TN:${row.countM3.tn}` : '', row.countM3.tl ? `TL:${row.countM3.tl}` : '']
        .filter(Boolean)
        .join(', ');
      lines.push(
        `${idx + 1}. Chủ đề: ${row.topicGroup || 'Chung'} | Nội dung: ${row.unitTitle} | Mức 1 (Biết): ${m1 || '0'} | Mức 2 (Hiểu): ${m2 || '0'} | Mức 3 (Vận dụng): ${m3 || '0'}`
      );
    });
    if (template.primaryMatrix.questionSpecs?.length) {
      lines.push('\nĐẶC TẢ CÂU HỎI:');
      template.primaryMatrix.questionSpecs.forEach((q) => {
        lines.push(`- Câu ${q.questionNo} (${q.format}, ${q.level}): [${q.topic}] ${q.requirement}`);
      });
    }
  } else if (template.units && template.units.length > 0) {
    lines.push('\nCHI TIẾT CÁC ĐƠN VỊ KIẾN THỨC & ĐẶC TẢ TRONG MA TRẬN:');
    template.units.forEach((u, idx) => {
      const mc = formatCellSpec(u.mc);
      const tf = formatCellSpec(u.tf);
      const sa = formatCellSpec(u.sa);
      const essay = formatCellSpec(u.essay);
      const dist = [
        mc ? `TN nhiều lựa chọn (${mc})` : '',
        tf ? `Đúng-Sai (${tf})` : '',
        sa ? `Trả lời ngắn (${sa})` : '',
        essay ? `Tự luận (${essay})` : '',
      ]
        .filter(Boolean)
        .join(' ; ');

      lines.push(
        `${idx + 1}. Chương/Chủ đề: ${u.chapterTitle} | Đơn vị kiến thức: ${u.unitTitle}${dist ? ` | Phân bổ: ${dist}` : ''}`
      );
      if (u.specNB) lines.push(`   - Yêu cầu Biết: ${u.specNB}`);
      if (u.specTH) lines.push(`   - Yêu cầu Hiểu: ${u.specTH}`);
      if (u.specVD) lines.push(`   - Yêu cầu Vận dụng: ${u.specVD}`);
      if (u.specVDC) lines.push(`   - Yêu cầu Vận dụng cao: ${u.specVDC}`);
    });
  }

  return lines.join('\n');
}

function fileToPureBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = typeof reader.result === 'string' ? reader.result : '';
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(reader.error || new Error('Không thể đọc file tải lên.'));
    reader.readAsDataURL(file);
  });
}

export interface UploadedMatrixPayload {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
  fileName: string;
}

/**
 * Extracts text from .docx/.txt or prepares base64 multimodal inlineData for PDF/image files.
 */
export async function prepareUploadedMatrixFile(file: File): Promise<UploadedMatrixPayload> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer });
    const extracted = (res.value || '').trim();
    if (!extracted) {
      throw new Error('Không đọc được nội dung văn bản trong file Word (.docx). Vui lòng kiểm tra lại file.');
    }
    return {
      text: extracted,
      fileName: file.name,
    };
  }

  if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')) {
    const text = (await file.text()).trim();
    if (!text) {
      throw new Error('File văn bản trống. Vui lòng chọn file có chứa nội dung ma trận.');
    }
    return { text, fileName: file.name };
  }

  if (
    lower.endsWith('.pdf') ||
    file.type === 'application/pdf' ||
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|bmp|gif)$/i.test(lower)
  ) {
    const data = await fileToPureBase64(file);
    const mimeType =
      file.type ||
      (lower.endsWith('.pdf')
        ? 'application/pdf'
        : lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg');
    return {
      inlineData: { mimeType, data },
      fileName: file.name,
    };
  }

  throw new Error('Định dạng file chưa được hỗ trợ. Vui lòng tải lên file Ảnh (PNG/JPG/WEBP), PDF hoặc Word (.docx).');
}

function normalizeQuestionFormat(raw: string): StudyGuideQuestionFormat {
  const s = (raw || '').toLowerCase();
  if (s.includes('đúng') || s.includes('sai') || s.includes('tf') || s.includes('phần ii')) {
    return 'Đúng-Sai';
  }
  if (s.includes('ngắn') || s.includes('short') || s.includes('sa') || s.includes('tln') || s.includes('phần iii')) {
    return 'Trả lời ngắn';
  }
  if (s.includes('tự luận') || s.includes('essay') || s.includes('tl') || s.includes('phần iv')) {
    return 'Tự luận';
  }
  return 'TN nhiều lựa chọn';
}

function normalizeCognitiveLevel(raw: string): StudyGuideCognitiveLevel {
  const s = (raw || '').toLowerCase();
  if (s.includes('vận dụng') || s.includes('vd') || s.includes('mức 3')) return 'Vận dụng';
  if (s.includes('hiểu') || s.includes('th') || s.includes('mức 2')) return 'Hiểu';
  return 'Biết';
}

/**
 * Character-by-character JSON string repairer:
 * - Walks valid escaped pairs (e.g. \\, \", \n, \uXXXX) together so already-escaped `\\s`
 *   is NEVER broken into `\\\s`.
 * - Escapes invalid backslashes inside string literals (e.g. `\sqrt`, `\underline`, `\{`, `\%`).
 * - Escapes raw control characters (newlines/tabs) inside string literals.
 */
function repairJsonBackslashesAndControlChars(input: string): string {
  let out = '';
  let inString = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (!inString) {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
      i += 1;
      continue;
    }

    // Inside JSON string literal
    if (ch === '"') {
      inString = false;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '\\') {
      const next = input[i + 1];
      if (next === undefined) {
        out += '\\\\';
        i += 1;
        continue;
      }

      // Valid simple JSON escape characters
      if (next === '"' || next === '\\' || next === '/') {
        out += ch + next;
        i += 2;
        continue;
      }

      // Check \uXXXX — only valid if followed by exactly 4 hex digits
      if (next === 'u') {
        const hex = input.slice(i + 2, i + 6);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += '\\u' + hex;
          i += 6;
        } else {
          // LaTeX like \underline, \underbrace, \uparrow -> escape backslash
          out += '\\\\u';
          i += 2;
        }
        continue;
      }

      // Ambiguous JSON escapes (\b, \f, \n, \r, \t) that might be LaTeX commands (\beta, \frac, \neq, \rightarrow, \tan, \text, \times, \to)
      if (next === 'b' || next === 'f' || next === 'n' || next === 'r' || next === 't') {
        const isLikelyLatexCmd =
          (next === 'f' && /^(?:rac|box|orall)/.test(input.slice(i + 2, i + 8))) ||
          (next === 't' && /^(?:an|ext|imes|heta|au|o\b|riangle|op)/.test(input.slice(i + 2, i + 9))) ||
          (next === 'b' && /^(?:eta|inom|ig|ar|egin|oxed|ullet|ot)/.test(input.slice(i + 2, i + 8))) ||
          (next === 'r' && /^(?:ight|ho|m\b|angle|ceil|floor)/.test(input.slice(i + 2, i + 8))) ||
          (next === 'n' && /^(?:eq|abla|u\b|ot|i\b|mid|exists)/.test(input.slice(i + 2, i + 8)));

        if (isLikelyLatexCmd) {
          out += '\\\\' + next;
          i += 2;
        } else {
          out += ch + next;
          i += 2;
        }
        continue;
      }

      // Any other \X (e.g. \sqrt, \sin, \cos, \pi, \ge, \le, \{, \}, \, \;, \%) is invalid JSON -> double the backslash
      out += '\\\\' + next;
      i += 2;
      continue;
    }

    // Raw unescaped control characters inside JSON string
    if (ch === '\n') {
      out += '\\n';
      i += 1;
      continue;
    }
    if (ch === '\r') {
      out += '\\r';
      i += 1;
      continue;
    }
    if (ch === '\t') {
      out += '\\t';
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function tryParseJsonCandidate<T>(candidate: string): T | null {
  try {
    return JSON.parse(candidate) as T;
  } catch {
    try {
      const repaired = repairJsonBackslashesAndControlChars(candidate);
      return JSON.parse(repaired) as T;
    } catch {
      return null;
    }
  }
}

function parseJsonFromAiResponse<T>(rawText: string): T {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const direct = tryParseJsonCandidate<T>(cleaned);
  if (direct !== null) return direct;

  const firstObj = cleaned.indexOf('{');
  const lastObj = cleaned.lastIndexOf('}');
  if (firstObj >= 0 && lastObj > firstObj) {
    const parsedObj = tryParseJsonCandidate<T>(cleaned.slice(firstObj, lastObj + 1));
    if (parsedObj !== null) return parsedObj;
  }

  const firstArr = cleaned.indexOf('[');
  const lastArr = cleaned.lastIndexOf(']');
  if (firstArr >= 0 && lastArr > firstArr) {
    const parsedArr = tryParseJsonCandidate<T>(cleaned.slice(firstArr, lastArr + 1));
    if (parsedArr !== null) return parsedArr;
  }

  throw new Error('AI trả về định dạng chưa hợp lệ. Vui lòng bấm Thử lại.');
}

/**
 * Parses section output formatted with ===TOM_TAT_LY_THUYET=== / ===NOI_DUNG_BAI_TAP=== / ===DAP_AN_VA_LOI_GIAI===
 * markers (completely immune to JSON backslash escaping issues in LaTeX formulas).
 * Also gracefully supports JSON or Vietnamese heading fallbacks if a model ignores markers.
 */
function parseStudyGuideSectionOutput(
  rawOutput: string,
  includeTheorySummary: boolean,
  includeSolutions: boolean
): {
  tom_tat_ly_thuyet: string;
  noi_dung_bai_tap: string;
  dap_an_va_loi_giai: string;
} {
  const cleaned = (rawOutput || '')
    .trim()
    .replace(/^```(?:markdown|md|text)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Strategy 1: Primary delimiter format ===TOM_TAT_LY_THUYET=== / ===NOI_DUNG_BAI_TAP=== / ===DAP_AN_VA_LOI_GIAI===
  const markerRegex =
    /(?:^|\n)\s*={2,}\s*(TOM_TAT_LY_THUYET|NOI_DUNG_BAI_TAP|DAP_AN_VA_LOI_GIAI)\s*={2,}\s*(?:\n|$)/gi;
  const matches: Array<{ key: string; start: number; contentStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = markerRegex.exec(cleaned)) !== null) {
    matches.push({
      key: m[1].toUpperCase(),
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  if (matches.length > 0) {
    const buckets: Record<string, string> = {};
    for (let i = 0; i < matches.length; i++) {
      const cur = matches[i];
      const end = i + 1 < matches.length ? matches[i + 1].start : cleaned.length;
      const body = cleaned.slice(cur.contentStart, end).trim();
      buckets[cur.key] = buckets[cur.key] ? `${buckets[cur.key]}\n\n${body}` : body;
    }

    const stripEmptyToken = (val: string) =>
      /^(\(trống\)|không có|none|null|n\/a|-)$/i.test(val.trim()) ? '' : val.trim();

    return {
      tom_tat_ly_thuyet: includeTheorySummary ? stripEmptyToken(buckets.TOM_TAT_LY_THUYET || '') : '',
      noi_dung_bai_tap: stripEmptyToken(buckets.NOI_DUNG_BAI_TAP || ''),
      dap_an_va_loi_giai: includeSolutions ? stripEmptyToken(buckets.DAP_AN_VA_LOI_GIAI || '') : '',
    };
  }

  // Strategy 2: If model returned JSON anyway, safely parse with repaired scanner
  if (cleaned.startsWith('{') && cleaned.endsWith('}')) {
    const parsedJson = tryParseJsonCandidate<{
      tom_tat_ly_thuyet?: string;
      noi_dung_bai_tap?: string;
      dap_an_va_loi_giai?: string;
    }>(cleaned);
    if (parsedJson) {
      return {
        tom_tat_ly_thuyet: includeTheorySummary ? String(parsedJson.tom_tat_ly_thuyet || '').trim() : '',
        noi_dung_bai_tap: String(parsedJson.noi_dung_bai_tap || '').trim(),
        dap_an_va_loi_giai: includeSolutions ? String(parsedJson.dap_an_va_loi_giai || '').trim() : '',
      };
    }
  }

  // Strategy 3: Fallback split by Vietnamese section headings
  const headingRegex =
    /(?:^|\n)\s*(?:#{1,4}\s*|\*\*)?(?:[I1-3]{1,3}\.\s*)?(TÓM TẮT KIẾN THỨC[^\n]*|BÀI TẬP RÈN LUYỆN[^\n]*|ĐÁP ÁN\s*(?:&|VÀ)\s*LỜI GIẢI[^\n]*)(?:\*\*)?\s*(?:\n|$)/gi;
  const headingMatches: Array<{ type: 'theory' | 'exercises' | 'solutions'; start: number; contentStart: number }> = [];
  let hm: RegExpExecArray | null;
  while ((hm = headingRegex.exec(cleaned)) !== null) {
    const label = hm[1].toUpperCase();
    const type = label.includes('TÓM TẮT')
      ? 'theory'
      : label.includes('ĐÁP ÁN')
      ? 'solutions'
      : 'exercises';
    headingMatches.push({
      type,
      start: hm.index,
      contentStart: hm.index + hm[0].length,
    });
  }

  if (headingMatches.length > 0) {
    let theory = '';
    let exercises = '';
    let solutions = '';
    for (let i = 0; i < headingMatches.length; i++) {
      const cur = headingMatches[i];
      const end = i + 1 < headingMatches.length ? headingMatches[i + 1].start : cleaned.length;
      const body = cleaned.slice(cur.contentStart, end).trim();
      if (cur.type === 'theory') theory = body;
      else if (cur.type === 'exercises') exercises = body;
      else solutions = body;
    }
    return {
      tom_tat_ly_thuyet: includeTheorySummary ? theory : '',
      noi_dung_bai_tap: exercises || cleaned,
      dap_an_va_loi_giai: includeSolutions ? solutions : '',
    };
  }

  // Final fallback: put full text into exercises so nothing is ever lost
  return {
    tom_tat_ly_thuyet: '',
    noi_dung_bai_tap: cleaned,
    dap_an_va_loi_giai: '',
  };
}

function pickDominantLevelFromCell(spec?: MatrixCellSpec): StudyGuideCognitiveLevel {
  if (!spec) return 'Biết';
  const hasVD = Boolean((spec.vd && spec.vd.trim()) || (spec.vdc && spec.vdc.trim()));
  const hasTH = Boolean(spec.th && spec.th.trim());
  const hasNB = Boolean(spec.nb && spec.nb.trim());
  if (hasVD && !hasNB && !hasTH) return 'Vận dụng';
  if (hasTH && !hasNB) return 'Hiểu';
  if (hasNB) return 'Biết';
  if (hasTH) return 'Hiểu';
  if (hasVD) return 'Vận dụng';
  return 'Biết';
}

function hasAnyCellValue(spec?: MatrixCellSpec): boolean {
  if (!spec) return false;
  return Boolean(
    (spec.nb && spec.nb.trim()) ||
      (spec.th && spec.th.trim()) ||
      (spec.vd && spec.vd.trim()) ||
      (spec.vdc && spec.vdc.trim())
  );
}

/**
 * Instant (<10ms) deterministic outline extraction for built-in Provincial GD&ĐT templates.
 * Avoids waiting 10-15s on an AI roundtrip when the matrix structure is already known in-app.
 */
export function extractOutlineFromProvincialTemplate(
  template: ProvincialExamTemplate,
  defaultQuestionCount: number = 3
): StudyGuideAnalysisResult {
  const defaultCount = Math.max(1, Math.min(30, Number(defaultQuestionCount) || 3));
  const items: StudyGuideOutlineItem[] = [];

  if (template.primaryMatrix?.mainTable?.rows?.length) {
    template.primaryMatrix.mainTable.rows.forEach((row, idx) => {
      const chapter = (row.topicGroup || template.primaryMatrix?.mainTable?.title || 'Chủ đề chính').trim();
      const title = (row.unitTitle || `Nội dung ${idx + 1}`).trim();
      const hasTN = Boolean(row.countTotal?.tn && row.countTotal.tn.trim() && row.countTotal.tn.trim() !== '0');
      const hasTL = Boolean(row.countTotal?.tl && row.countTotal.tl.trim() && row.countTotal.tl.trim() !== '0');

      const getLevelForMode = (mode: 'tn' | 'tl'): StudyGuideCognitiveLevel => {
        if (row.countM3?.[mode]?.trim()) return 'Vận dụng';
        if (row.countM2?.[mode]?.trim()) return 'Hiểu';
        return 'Biết';
      };

      if (hasTN) {
        items.push({
          id: `pm_${idx + 1}_tn`,
          chu_de: chapter,
          ten_dang_bai: title,
          dang_thuc: 'TN nhiều lựa chọn',
          muc_do: getLevelForMode('tn'),
          so_cau: defaultCount,
          mo_ta_bo_sung: `Ôn tập trắc nghiệm: ${title} (${chapter})`,
        });
      }
      if (hasTL) {
        items.push({
          id: `pm_${idx + 1}_tl`,
          chu_de: chapter,
          ten_dang_bai: hasTN ? `${title} (Tự luận)` : title,
          dang_thuc: 'Tự luận',
          muc_do: getLevelForMode('tl'),
          so_cau: defaultCount,
          mo_ta_bo_sung: `Ôn tập tự luận: ${title} (${chapter})`,
        });
      }
      if (!hasTN && !hasTL) {
        items.push({
          id: `pm_${idx + 1}_gen`,
          chu_de: chapter,
          ten_dang_bai: title,
          dang_thuc: 'TN nhiều lựa chọn',
          muc_do: 'Biết',
          so_cau: defaultCount,
          mo_ta_bo_sung: title,
        });
      }
    });
  } else if (template.units?.length) {
    template.units.forEach((u, idx) => {
      const chapter = (u.chapterTitle || `Chủ đề ${u.chapterOrder || idx + 1}`).trim();
      const unitTitle = (u.unitTitle || `Đơn vị kiến thức ${idx + 1}`).trim();

      const specForLevel = (lvl: StudyGuideCognitiveLevel): string => {
        const parts: string[] = [];
        if (lvl === 'Biết' && u.specNB) parts.push(`Nhận biết: ${u.specNB}`);
        if (lvl === 'Hiểu' && u.specTH) parts.push(`Thông hiểu: ${u.specTH}`);
        if (lvl === 'Vận dụng' && (u.specVD || u.specVDC)) {
          parts.push(`Vận dụng: ${[u.specVD, u.specVDC].filter(Boolean).join('; ')}`);
        }
        if (parts.length === 0) {
          if (u.specNB) parts.push(u.specNB);
          if (u.specTH) parts.push(u.specTH);
          if (u.specVD) parts.push(u.specVD);
          if (u.specVDC) parts.push(u.specVDC);
        }
        return parts.join(' | ').trim();
      };

      const formatEntries: Array<{ key: string; format: StudyGuideQuestionFormat; cell: MatrixCellSpec }> = [
        { key: 'mc', format: 'TN nhiều lựa chọn', cell: u.mc },
        { key: 'tf', format: 'Đúng-Sai', cell: u.tf },
        { key: 'sa', format: 'Trả lời ngắn', cell: u.sa },
        { key: 'essay', format: 'Tự luận', cell: u.essay },
      ];

      let pushedForUnit = false;
      for (const entry of formatEntries) {
        if (!hasAnyCellValue(entry.cell)) continue;
        const level = pickDominantLevelFromCell(entry.cell);
        items.push({
          id: `${u.id || `u${idx + 1}`}_${entry.key}`,
          chu_de: chapter,
          ten_dang_bai: unitTitle,
          dang_thuc: entry.format,
          muc_do: level,
          so_cau: defaultCount,
          mo_ta_bo_sung: specForLevel(level),
        });
        pushedForUnit = true;
      }

      if (!pushedForUnit) {
        const fallbackLevel: StudyGuideCognitiveLevel = u.specVD || u.specVDC ? 'Vận dụng' : u.specTH ? 'Hiểu' : 'Biết';
        items.push({
          id: `${u.id || `u${idx + 1}`}_default`,
          chu_de: chapter,
          ten_dang_bai: unitTitle,
          dang_thuc: 'TN nhiều lựa chọn',
          muc_do: fallbackLevel,
          so_cau: defaultCount,
          mo_ta_bo_sung: specForLevel(fallbackLevel),
        });
      }
    });
  }

  const meta: StudyGuideOutlineMeta = {
    title: `Đề cương ôn tập ${template.semesterLabel || 'Cuối HK1'} môn ${template.subject} ${template.grade}`,
    subject: template.subject,
    grade: `Lớp ${template.grade}`,
    semester: template.semesterLabel || 'Cuối HK1',
    sourceLabel: `${template.provinceShort} · ${template.subject} ${template.grade} · ${template.semesterLabel || 'Cuối HK1'}`,
    departmentHeader: template.departmentHeader,
  };

  return { meta, items };
}

async function callGeminiViaApi(payload: {
  contents: Array<{ role: string; parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> }>;
  systemInstruction?: string;
  responseMimeType?: string;
  maxOutputTokens?: number;
  fastMode?: boolean;
  signal?: AbortSignal;
}): Promise<string> {
  const response = await apiFetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: payload.signal,
    body: JSON.stringify({
      contents: payload.contents,
      systemInstruction: payload.systemInstruction,
      model: STUDY_GUIDE_MODEL,
      responseMimeType: payload.responseMimeType,
      ...(payload.maxOutputTokens ? { maxOutputTokens: payload.maxOutputTokens } : {}),
      ...(payload.fastMode !== undefined ? { fastMode: payload.fastMode } : {}),
    }),
  });

  if (!response.ok) {
    let errMsg = await response.text();
    try {
      const parsed = JSON.parse(errMsg);
      errMsg = parsed?.error?.message || parsed?.error || errMsg;
    } catch {
      // keep raw text
    }
    throw new Error(errMsg || `Lỗi gọi Gemini API (HTTP ${response.status})`);
  }

  const data = await response.json();
  return String(data?.result || data?.text || '').trim();
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('Đã tạm dừng theo yêu cầu.');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      cleanup();
      const abortErr = new Error('Đã tạm dừng theo yêu cầu.');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };
    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function callGeminiWithRetry(
  payload: Parameters<typeof callGeminiViaApi>[0],
  maxRetries = 2
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (payload.signal?.aborted) {
      const abortErr = new Error('Đã tạm dừng theo yêu cầu.');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    try {
      const text = await callGeminiViaApi(payload);
      if (text) return text;
      throw new Error('AI trả về nội dung trống.');
    } catch (err: any) {
      if (err?.name === 'AbortError' || payload.signal?.aborted) {
        throw err;
      }
      lastError = err;
      if (attempt < maxRetries) {
        const waitMs = 1200 * (attempt + 1) + Math.floor(Math.random() * 500);
        await sleepWithAbort(waitMs, payload.signal);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Không thể kết nối AI sau nhiều lần thử lại.');
}

/**
 * Step 1: Analyzes either a built-in Provincial Matrix or an uploaded file (Image / PDF / DOCX)
 * via Gemini API and returns a structured, editable outline JSON of knowledge forms.
 */
export async function analyzeMatrixToOutline(params: {
  sourceType: 'builtin' | 'upload';
  template?: ProvincialExamTemplate;
  uploaded?: UploadedMatrixPayload;
  defaultQuestionCount?: number;
  customMeta?: {
    subject?: string;
    grade?: string;
    semester?: string;
  };
}): Promise<StudyGuideAnalysisResult> {
  const defaultCount = Math.max(1, Math.min(30, Number(params.defaultQuestionCount) || 3));

  const systemInstruction = `Bạn là Chuyên gia Khảo thí & Biên soạn Tài liệu Ôn tập chuẩn Chương trình GDPT 2018 (Bộ GD&ĐT Việt Nam).
Nhiệm vụ: Phân tích thật kỹ ma trận đề kiểm tra đầu vào và lập Khung Đề cương ôn tập dưới dạng JSON hợp lệ.
QUY TẮC BẮT BUỘC:
1. Trích xuất ĐẦY ĐỦ từng Dạng bài / Đơn vị kiến thức xuất hiện trong ma trận. Nếu một đơn vị kiến thức xuất hiện ở nhiều dạng thức câu hỏi khác nhau (ví dụ vừa có Trắc nghiệm nhiều lựa chọn, vừa có Đúng-Sai hoặc Tự luận), hãy tách thành các dòng dạng bài riêng rõ ràng, gọn gàng (tổng số dòng hợp lý từ 6 đến 18 dạng bài bao phủ 100% nội dung ma trận).
2. Mọi giá trị "dang_thuc" BẮT BUỘC là một trong 4 giá trị chính xác sau:
   - "TN nhiều lựa chọn"
   - "Đúng-Sai"
   - "Trả lời ngắn"
   - "Tự luận"
3. Mọi giá trị "muc_do" BẮT BUỘC là một trong 3 giá trị chính xác sau:
   - "Biết"
   - "Hiểu"
   - "Vận dụng"
4. Mặc định đặt "so_cau": ${defaultCount} cho tất cả các dòng dạng bài.
5. Nếu có công thức toán trong tên dạng bài hoặc mô tả, dùng LaTeX chuẩn đặt trong cặp $...$ (ví dụ $y = ax^3 + bx^2 + cx + d$), dùng \\frac thay cho \\dfrac, không đặt tiếng Việt có dấu trong $...$.
6. CHỈ trả về duy nhất 1 JSON object hợp lệ theo đúng schema, không giải thích thêm ngoài JSON.`;

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  if (params.sourceType === 'upload' && params.uploaded?.inlineData) {
    parts.push({ inlineData: params.uploaded.inlineData });
  }

  let sourceDescription = '';
  if (params.sourceType === 'builtin' && params.template) {
    sourceDescription = serializeProvincialTemplateToText(params.template);
  } else if (params.sourceType === 'upload' && params.uploaded) {
    sourceDescription = params.uploaded.text
      ? `NỘI DUNG MA TRẬN TRÍCH TỪ FILE "${params.uploaded.fileName}":\n${params.uploaded.text}`
      : `Hãy đọc trực tiếp toàn bộ bảng ma trận đề kiểm tra trong tệp đính kèm "${params.uploaded.fileName}" (Ảnh / PDF).`;
  }

  const hintLines: string[] = [];
  if (params.customMeta?.subject) hintLines.push(`Môn học gợi ý: ${params.customMeta.subject}`);
  if (params.customMeta?.grade) hintLines.push(`Khối lớp gợi ý: ${params.customMeta.grade}`);
  if (params.customMeta?.semester) hintLines.push(`Học kì gợi ý: ${params.customMeta.semester}`);

  const userPrompt = `Hãy phân tích ma trận dưới đây và trả về JSON theo đúng cấu trúc sau:
{
  "title": "Tên đề cương ôn tập ngắn gọn, rõ ràng (VD: Đề cương ôn tập Cuối HK1 môn Toán 12)",
  "subject": "Tên môn học (VD: Toán)",
  "grade": "Khối lớp (VD: Lớp 12)",
  "semester": "Học kì (VD: Cuối HK1)",
  "items": [
    {
      "id": "dang_1",
      "chu_de": "Tên Chương / Chủ đề lớn",
      "ten_dang_bai": "Tên dạng toán / đơn vị kiến thức cụ thể",
      "dang_thuc": "TN nhiều lựa chọn",
      "muc_do": "Biết",
      "so_cau": ${defaultCount},
      "mo_ta_bo_sung": "Yêu cầu cần đạt / phạm vi kiến thức chi tiết trích từ ma trận để ra bài tập sát nhất"
    }
  ]
}

${hintLines.length ? `THÔNG TIN GỢI Ý TỪ GIÁO VIÊN:\n${hintLines.join('\n')}\n` : ''}
DỮ LIỆU MA TRẬN ĐẦU VÀO:
${sourceDescription}`;

  parts.push({ text: userPrompt });

  const rawOutput = await callGeminiViaApi({
    contents: [{ role: 'user', parts }],
    systemInstruction,
    responseMimeType: 'application/json',
    fastMode: true,
  });

  const parsed = parseJsonFromAiResponse<{
    title?: string;
    subject?: string;
    grade?: string;
    semester?: string;
    items?: Array<Record<string, any>>;
  }>(rawOutput);

  const rawItems = Array.isArray(parsed)
    ? (parsed as Array<Record<string, any>>)
    : Array.isArray(parsed?.items)
    ? parsed.items
    : [];

  if (rawItems.length === 0) {
    throw new Error('Không trích xuất được dạng bài nào từ ma trận. Vui lòng kiểm tra lại file hoặc thử lại.');
  }

  const normalizedItems: StudyGuideOutlineItem[] = rawItems.map((row, idx) => ({
    id: String(row.id || `dang_${idx + 1}_${Date.now()}`),
    chu_de: String(row.chu_de || row.chapter || 'Chủ đề chung').trim(),
    ten_dang_bai: String(row.ten_dang_bai || row.name || `Dạng bài ${idx + 1}`).trim(),
    dang_thuc: normalizeQuestionFormat(String(row.dang_thuc || '')),
    muc_do: normalizeCognitiveLevel(String(row.muc_do || '')),
    so_cau: Math.max(1, Math.min(30, Number(row.so_cau) || defaultCount)),
    mo_ta_bo_sung: row.mo_ta_bo_sung ? String(row.mo_ta_bo_sung).trim() : '',
  }));

  const tpl = params.template;
  const meta: StudyGuideOutlineMeta = {
    title:
      (parsed?.title && String(parsed.title).trim()) ||
      (tpl
        ? `Đề cương ôn tập ${tpl.semesterLabel || 'Cuối HK1'} — ${tpl.subject} ${tpl.grade}`
        : `Đề cương ôn tập theo Ma trận (${params.uploaded?.fileName || 'Tải lên'})`),
    subject: (parsed?.subject && String(parsed.subject).trim()) || tpl?.subject || params.customMeta?.subject || 'Toán',
    grade:
      (parsed?.grade && String(parsed.grade).trim()) ||
      (tpl ? `Lớp ${tpl.grade}` : params.customMeta?.grade || 'Lớp 12'),
    semester:
      (parsed?.semester && String(parsed.semester).trim()) ||
      tpl?.semesterLabel ||
      params.customMeta?.semester ||
      'Cuối HK1',
    sourceLabel: tpl
      ? `${tpl.provinceShort} · ${tpl.subject} ${tpl.grade} · ${tpl.semesterLabel || 'Cuối HK1'}`
      : `Tệp tải lên: ${params.uploaded?.fileName || 'Ma trận riêng'}`,
    departmentHeader: tpl?.departmentHeader,
  };

  return { meta, items: normalizedItems };
}

interface ParsedQuestionBlock {
  originalNumber: number;
  body: string;
}

const QUESTION_HEADER_LINE_RE =
  /^\s*(?:#{1,4}\s*)?(?:[-*•]\s*)?(?:\*{1,2})?\s*(?:Câu|Bài|Question)\s*(?:số\s*)?(\d+)\s*(?:\*{1,2})?\s*([.:)\-–—]?)\s*(?:\*{1,2})?\s*(.*)$/i;

/**
 * Splits a Markdown exercise or solution section into individual numbered question blocks.
 * Strictly requires question markers to appear at the start of a line so inline references
 * ("theo Câu 1...") never split a question in half.
 */
export function splitMarkdownQuestionBlocks(markdown: string): ParsedQuestionBlock[] {
  const normalized = (markdown || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: ParsedQuestionBlock[] = [];
  let currentNum: number | null = null;
  let currentLines: string[] = [];

  for (const line of lines) {
    const match = line.match(QUESTION_HEADER_LINE_RE);
    if (match) {
      const num = parseInt(match[1], 10);
      const sep = match[2] || '';
      const rest = (match[3] || '').trim();
      // Guard against accidental list/reference lines without punctuation or content
      const looksLikeHeading =
        !Number.isNaN(num) &&
        num > 0 &&
        num <= 200 &&
        (Boolean(sep) || rest.length === 0 || /^\*{0,2}[A-ZĐÀ-Ỹ0-9($\\[]/u.test(rest));

      if (looksLikeHeading) {
        if (currentNum !== null) {
          blocks.push({
            originalNumber: currentNum,
            body: currentLines.join('\n').trim(),
          });
        }
        currentNum = num;
        currentLines = [line];
        continue;
      }
    }

    if (currentNum !== null) {
      currentLines.push(line);
    }
  }

  if (currentNum !== null) {
    blocks.push({
      originalNumber: currentNum,
      body: currentLines.join('\n').trim(),
    });
  }

  return blocks.filter((b) => b.body.length > 0);
}

/**
 * Counts how many numbered questions appear in a generated Markdown exercise/solution section.
 */
export function countQuestionsInMarkdown(markdown: string): number {
  return splitMarkdownQuestionBlocks(markdown).length;
}

/**
 * Renumbers the leading heading of a single question block to `**Câu {targetNumber}.** ...`
 * (or `**Câu {targetNumber}:** ...` for solution blocks) while preserving all content intact.
 */
function renumberQuestionBlock(blockBody: string, targetNumber: number, isSolution: boolean): string {
  const lines = blockBody.replace(/\r\n/g, '\n').split('\n');
  if (lines.length === 0) return blockBody;

  const first = lines[0];
  const match = first.match(QUESTION_HEADER_LINE_RE);
  if (!match) return blockBody;

  let rest = (match[3] || '').trim();
  // Clean stray leading bold closing stars if original was `**Câu 1.**` with trailing `**`
  rest = rest.replace(/^\*{1,2}\s*/, '');
  const prefix = isSolution ? `**Câu ${targetNumber}:**` : `**Câu ${targetNumber}.**`;
  lines[0] = rest ? `${prefix} ${rest}` : prefix;
  return lines.join('\n').trim();
}

/**
 * Detects whether a question block is obviously cut off / incomplete (e.g., MC without options).
 */
function isQuestionBlockComplete(
  blockBody: string,
  format: StudyGuideQuestionFormat,
  isLastBlockInBatch: boolean
): boolean {
  const trimmed = blockBody.trim();
  if (trimmed.length < 12) return false;
  // Reject lazy placeholder stubs like "Tương tự các câu trên..."
  if (/tương tự\s+(?:các\s+)?câu\s+(?:trên|1|trước)/i.test(trimmed) && trimmed.length < 120) {
    return false;
  }

  if (format === 'TN nhiều lựa chọn') {
    const hasA = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}A[.)]\*{0,2}\s+/m.test(trimmed);
    const hasB = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}B[.)]\*{0,2}\s+/m.test(trimmed);
    const hasC = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}C[.)]\*{0,2}\s+/m.test(trimmed);
    const hasD = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}D[.)]\*{0,2}\s+/m.test(trimmed);
    if (!hasA || !hasB || !hasC || !hasD) return false;
  } else if (format === 'Đúng-Sai') {
    const hasA = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}a[.)]\*{0,2}\s+/im.test(trimmed);
    const hasB = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}b[.)]\*{0,2}\s+/im.test(trimmed);
    const hasC = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}c[.)]\*{0,2}\s+/im.test(trimmed);
    const hasD = /(?:^|\n|\s)(?:[-*•]\s*)?\*{0,2}d[.)]\*{0,2}\s+/im.test(trimmed);
    if (!hasA || !hasB || !hasC || !hasD) return false;
  }

  // If it's the last block and ends with an unclosed $ delimiter (odd number of single $), likely truncated
  if (isLastBlockInBatch) {
    const withoutDisplay = trimmed.replace(/\$\$[\s\S]*?\$\$/g, '');
    const singleDollarCount = (withoutDisplay.match(/(?<!\\)\$/g) || []).length;
    if (singleDollarCount % 2 === 1) return false;
  }

  return true;
}

function getOptimalBatchSize(
  format: StudyGuideQuestionFormat,
  level: StudyGuideCognitiveLevel,
  solutionMode: StudyGuideSolutionMode = 'none'
): number {
  const isLightweight = solutionMode !== 'detailed';
  if (format === 'Đúng-Sai') {
    if (isLightweight) return level === 'Vận dụng' ? 3 : 4;
    return level === 'Vận dụng' ? 2 : 3;
  }
  if (format === 'Tự luận') {
    if (isLightweight) return level === 'Vận dụng' ? 3 : 5;
    return level === 'Vận dụng' ? 2 : 3;
  }
  // TN nhiều lựa chọn & Trả lời ngắn
  if (isLightweight) return level === 'Vận dụng' ? 7 : 9;
  return level === 'Vận dụng' ? 5 : 6;
}

function buildExistingQuestionsDigest(exerciseMap: Map<number, string>): string {
  if (exerciseMap.size === 0) return '';
  const entries = Array.from(exerciseMap.entries()).sort((a, b) => a[0] - b[0]);
  const recent = entries.slice(-12);
  return recent
    .map(([num, body]) => {
      const firstLine = body
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 2)
        .join(' ')
        .replace(/\s+/g, ' ')
        .slice(0, 140);
      return `- Câu ${num}: ${firstLine}`;
    })
    .join('\n');
}

function serializeQuestionMap(map: Map<number, string>): string {
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, body]) => body)
    .join('\n\n');
}

function stripQuestionHeadingPrefix(raw: string): string {
  return (raw || '')
    .replace(/^\s*(?:\*{0,2})\s*(?:Câu|Bài|Question)\s*(?:số\s*)?\d+\s*(?:\*{0,2})\s*[.:)\-–—]?\s*(?:\*{0,2})\s*/i, '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function escapeMarkdownTableCell(val: string): string {
  return (val || '').replace(/\|/g, '\\|').trim();
}

/**
 * Formats collected per-question brief answers into a clean, compact Markdown answer table
 * (renders cleanly in preview and exports smoothly to Word OMML & MathType).
 */
export function formatBriefSolutionsAsTable(
  solutionMap: Map<number, string>,
  format: StudyGuideQuestionFormat
): string {
  if (solutionMap.size === 0) return '';
  const entries = Array.from(solutionMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([num, body]) => ({
      num,
      raw: body,
      value: stripQuestionHeadingPrefix(body),
    }));

  if (format === 'TN nhiều lựa chọn') {
    const normalized = entries.map((e) => {
      const m = e.value.match(/(?:Chọn\s*)?(?:\*{0,2})([A-D])(?:\*{0,2})(?:[\s.)]|$)/i);
      return { num: e.num, cell: m ? `**${m[1].toUpperCase()}**` : escapeMarkdownTableCell(e.value.slice(0, 24)) };
    });
    const chunks: string[] = [];
    const perRow = 10;
    for (let i = 0; i < normalized.length; i += perRow) {
      const slice = normalized.slice(i, i + perRow);
      const header = `| Câu | ${slice.map((s) => s.num).join(' | ')} |`;
      const align = `| :---: | ${slice.map(() => ':---:').join(' | ')} |`;
      const row = `| **Đáp án** | ${slice.map((s) => s.cell).join(' | ')} |`;
      chunks.push([header, align, row].join('\n'));
    }
    return chunks.join('\n\n');
  }

  if (format === 'Đúng-Sai') {
    const parsedRows = entries.map((e) => {
      const extractBool = (letter: string): string | null => {
        const re = new RegExp(
          `(?:^|[\\s,;|])\\*{0,2}${letter}[.)]\\*{0,2}\\s*(Đúng|Sai|Đ|S|True|False|T|F)(?=$|[\\s,;.|:)])`,
          'i'
        );
        const m = e.value.match(re);
        if (!m) return null;
        const tok = m[1].toUpperCase();
        return tok.startsWith('Đ') || tok.startsWith('T') ? 'Đ' : 'S';
      };
      const a = extractBool('a');
      const b = extractBool('b');
      const c = extractBool('c');
      const d = extractBool('d');
      return { num: e.num, a, b, c, d, fallback: e.value };
    });

    if (parsedRows.every((r) => r.a && r.b && r.c && r.d)) {
      const lines = [
        '| Câu | Ý a) | Ý b) | Ý c) | Ý d) |',
        '| :---: | :---: | :---: | :---: | :---: |',
        ...parsedRows.map((r) => `| **Câu ${r.num}** | ${r.a} | ${r.b} | ${r.c} | ${r.d} |`),
      ];
      return lines.join('\n');
    }

    return [
      '| Câu | Đáp án vắn tắt |',
      '| :---: | :--- |',
      ...entries.map((e) => `| **Câu ${e.num}** | ${escapeMarkdownTableCell(e.value)} |`),
    ].join('\n');
  }

  if (format === 'Trả lời ngắn') {
    const cleaned = entries.map((e) => ({
      num: e.num,
      cell: escapeMarkdownTableCell(e.value.replace(/^(?:Đáp\s*số|Đáp\s*án|KQ)\s*[:.]?\s*/i, '')),
    }));
    const allShort = cleaned.every((c) => c.cell.length <= 18);
    if (allShort && cleaned.length >= 2) {
      const chunks: string[] = [];
      const perRow = 6;
      for (let i = 0; i < cleaned.length; i += perRow) {
        const slice = cleaned.slice(i, i + perRow);
        const header = `| Câu | ${slice.map((s) => s.num).join(' | ')} |`;
        const align = `| :---: | ${slice.map(() => ':---:').join(' | ')} |`;
        const row = `| **Đáp số** | ${slice.map((s) => s.cell).join(' | ')} |`;
        chunks.push([header, align, row].join('\n'));
      }
      return chunks.join('\n\n');
    }
    return [
      '| Câu | Đáp số |',
      '| :---: | :--- |',
      ...cleaned.map((c) => `| **Câu ${c.num}** | ${c.cell} |`),
    ].join('\n');
  }

  // Tự luận: compact 2-column table of final results / brief key points
  return [
    '| Câu | Đáp số / Ý chính vắn tắt |',
    '| :---: | :--- |',
    ...entries.map((e) =>
      `| **Câu ${e.num}** | ${escapeMarkdownTableCell(e.value.replace(/^(?:Đáp\s*số|Đáp\s*án)\s*[:.]?\s*/i, ''))} |`
    ),
  ].join('\n');
}

function hydrateBriefTableIntoSolutionMap(
  markdown: string,
  maxNum: number,
  targetMap: Map<number, string>
): void {
  const lines = (markdown || '').replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 2) continue;

    // Horizontal table: | Câu | 1 | 2 | 3 | followed by separator + | **Đáp án** | A | B | C |
    if (/^Câu$/i.test(cells[0]) && /^\d+$/.test(cells[1]) && i + 2 < lines.length) {
      const valueCells = lines[i + 2].split('|').slice(1, -1).map((c) => c.trim());
      for (let cIdx = 1; cIdx < cells.length && cIdx < valueCells.length; cIdx++) {
        const num = parseInt(cells[cIdx], 10);
        if (!Number.isNaN(num) && num >= 1 && num <= maxNum && !targetMap.has(num) && valueCells[cIdx]) {
          targetMap.set(num, `**Câu ${num}:** ${valueCells[cIdx].replace(/^\*{1,2}|\*{1,2}$/g, '')}`);
        }
      }
      i += 2;
      continue;
    }

    // Vertical table: | **Câu 1** | ... |
    const rowNumMatch = cells[0].match(/Câu\s*(\d+)/i);
    if (rowNumMatch) {
      const num = parseInt(rowNumMatch[1], 10);
      if (!Number.isNaN(num) && num >= 1 && num <= maxNum && !targetMap.has(num)) {
        if (cells.length === 5) {
          targetMap.set(num, `**Câu ${num}:** a) ${cells[1]}, b) ${cells[2]}, c) ${cells[3]}, d) ${cells[4]}`);
        } else if (cells[1]) {
          targetMap.set(num, `**Câu ${num}:** ${cells[1]}`);
        }
      }
    }
  }
}

const MENTIONS_GIVEN_BBT_RE =
  /(?:(?:có|cho|với|theo|từ|nhìn\s*vào|dựa\s*vào|quan\s*sát)\s+(?:bảng\s*(?:biến\s*thiên|xét\s*dấu)|\bBBT\b)|(?:bảng\s*(?:biến\s*thiên|xét\s*dấu)|\bBBT\b)\s*(?:(?:như\s*)?(?:sau|sau\s*đây|dưới\s*đây|bên\s*dưới|ở\s*dưới|hình\s*(?:bên|vẽ)|trên)|:|của\s*hàm\s*số[^.?\n]*:))/i;

const ASKS_TO_DRAW_BBT_ONLY_RE =
  /(?:lập\s*bảng\s*biến\s*thiên|vẽ\s*bảng\s*biến\s*thiên|khảo\s*sát\s*sự\s*biến\s*thiên)/i;

const MENTIONS_GIVEN_GRAPH_RE =
  /(?:đồ\s*thị\s*(?:của\s*hàm\s*số\s*[^.?\n]{0,36}\s*)?(?:như\s*hình|ở\s*hình|trong\s*hình|hình\s*(?:bên|vẽ)|sau\s*đây|dưới\s*đây|bên\s*dưới|sau\s*:)|đường\s*cong\s*(?:ở\s*hình|trong\s*hình|hình\s*(?:bên|vẽ)|bên\s*dưới|dưới\s*đây|sau)|(?:cho|có|dựa\s*vào|từ|quan\s*sát)\s+đồ\s*thị\s*(?:hàm\s*số\s*)?(?:như\s*hình|ở\s*hình|hình\s*(?:bên|vẽ)|sau|dưới\s*đây|bên\s*dưới|\$?y\s*=\s*f\s*\(\s*x\s*\)\$?)|hình\s*vẽ\s*(?:bên|dưới\s*đây|sau)|hình\s*bên\s*(?:là|biểu\s*diễn|cho|mô\s*tả)|là\s*đồ\s*thị\s*của\s*hàm\s*số)/i;

const NON_FUNCTION_GRAPH_TOPIC_RE =
  /(?:hình\s*chóp|lăng\s*trụ|tứ\s*diện|tam\s*giác|hình\s*vuông|hình\s*chữ\s*nhật|hình\s*thang\s*cong|hình\s*thang|đường\s*tròn|mặt\s*cầu|hình\s*nón|hình\s*trụ|con\s*lắc|vận\s*động\s*viên|mẫu\s*số\s*liệu|bảng\s*tần\s*số|phân\s*bố\s*xác\s*suất|biến\s*ngẫu\s*nhiên|biểu\s*đồ\s*(?:cột|tròn|tần\s*số|hình\s*quạt))/i;

const PLACEHOLDER_VISUAL_TAG_RE =
  /!\[([^\]]*)\]\([^)]*\)|<img[^>]*src=["'](?!data:|http|\/)[^"']*["'][^>]*>|\[(?:HINH_ANH|BBT|Hình\s*vẽ|Bảng\s*biến\s*thiên|Đồ\s*thị(?:\s*hàm\s*số)?)(?:\[[^\]]*\]|[^\]])*\]/gi;

function encodeSvgToDataAttr(svg: string): string {
  if (!svg) return '';
  return typeof btoa !== 'undefined'
    ? btoa(encodeURIComponent(svg))
    : Buffer.from(encodeURIComponent(svg), 'utf8').toString('base64');
}

function hasEmbeddedVisual(text: string): boolean {
  return (
    text.includes('svg-wrapper') ||
    text.includes('<img') ||
    text.includes('data:image/') ||
    text.includes('<svg') ||
    text.includes('\\begin{tikzpicture}')
  );
}

function cleanFormulaCandidate(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/^\$+|\$+$/g, '')
    .replace(/^(?:y|f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\))\s*=\s*/i, '')
    .replace(/[.;,]+$/, '')
    .trim();
}

function insertSvgTagIntoQuestion(block: string, svgTag: string, anchorPattern?: RegExp): string {
  const placeholderRe = new RegExp(PLACEHOLDER_VISUAL_TAG_RE.source, 'gi');
  if (placeholderRe.test(block)) {
    return block.replace(placeholderRe, `\n\n${svgTag}\n\n`);
  }
  const optionStartRe = /(\n\s*(?:\*{0,2}|[-*•]\s*)?(?:A[.)]|a\))\*{0,2}\s+)/;
  if (optionStartRe.test(block)) {
    return block.replace(optionStartRe, `\n\n${svgTag}\n\n$1`);
  }
  if (anchorPattern && anchorPattern.test(block)) {
    return block.replace(anchorPattern, `$1\n\n${svgTag}\n\n`);
  }
  return `${block.trim()}\n\n${svgTag}`;
}

function extractMcOptionsFromBlock(block: string): string[] {
  const lines = (block || '').replace(/\r\n/g, '\n').split('\n');
  const opts: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^(?:[-*•]\s*)?\*{0,2}[A-D][.)]\*{0,2}\s+/.test(trimmed)) {
      opts.push(trimmed.replace(/^(?:[-*•]\s*)?\*{0,2}([A-D][.)])\*{0,2}\s+/, '$1 '));
    }
  }
  return opts;
}

function extractPlottableExpressionFromOption(opt: string): string | null {
  const stripped = (opt || '')
    .replace(/^(?:[-*•]\s*)?\*{0,2}[A-Da-d][.)]\*{0,2}\s*/, '')
    .trim();
  const explicitMatch =
    stripped.match(/(?:y|f\s*\(\s*x\s*\))\s*=\s*([^,;.\n$]+)/i) ||
    stripped.match(/\$([^$]+)\$/);
  const candidate = cleanFormulaCandidate(explicitMatch ? explicitMatch[1] : stripped);
  if (!candidate || !/[xX]/.test(candidate)) return null;
  if (/(?:nào|đồng\s*biến|nghịch\s*biến|cực\s*đại|cực\s*tiểu|tiệm\s*cận)/i.test(candidate)) {
    return null;
  }
  return candidate;
}

/**
 * Ensures every Study Guide question that includes a Markdown BBT table, explicit
 * `[GRAPH_FUNC: ...]` / `[BBT_FUNC: ...]` tag, or references a BBT / function graph
 * renders a valid, decodable `<svg-wrapper data-svg="...">` in preview AND Word export.
 */
export function enrichStudyGuideQuestionVisuals(
  questionBody: string,
  _format: StudyGuideQuestionFormat,
  matchedSolution?: string
): string {
  if (!questionBody || !questionBody.trim()) return questionBody;

  // 1. Convert any Markdown BBT tables (even flattened onto 1 line) to vector SVG wrappers
  let processed = embedBbtSvgsInText(unflattenMarkdownTables(questionBody));

  // 2. Resolve explicit [GRAPH_FUNC: ...] tags emitted by AI
  processed = processed.replace(/\[GRAPH_FUNC\s*:\s*([^\]]+)\]/gi, (_full, rawExpr: string) => {
    const expr = cleanFormulaCandidate(rawExpr);
    if (!expr) return '';
    try {
      const svg = generateFunctionGraphSvg(expr, processed);
      if (svg) {
        const b64 = encodeSvgToDataAttr(svg);
        if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
      }
    } catch {
      // fall through to strip broken tag
    }
    return '';
  });

  // 3. Resolve explicit [BBT_FUNC: ...] tags emitted by AI
  processed = processed.replace(/\[BBT_FUNC\s*:\s*([^\]]+)\]/gi, (_full, rawExpr: string) => {
    const expr = cleanFormulaCandidate(rawExpr);
    if (!expr) return '';
    try {
      const bbt = analyzeFunctionToBbt(expr);
      if (bbt) {
        const svg = generateBbtSvg(bbt);
        if (svg) {
          const b64 = encodeSvgToDataAttr(svg);
          if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
        }
      }
    } catch {
      // fall through to strip broken tag
    }
    return '';
  });

  if (hasEmbeddedVisual(processed)) {
    return processed.replace(/\n{3,}/g, '\n\n').trim();
  }

  const isNonGraphTopic = NON_FUNCTION_GRAPH_TOPIC_RE.test(processed);
  const needsBbt =
    !isNonGraphTopic &&
    MENTIONS_GIVEN_BBT_RE.test(processed) &&
    !ASKS_TO_DRAW_BBT_ONLY_RE.test(processed);
  const needsGraph = !isNonGraphTopic && MENTIONS_GIVEN_GRAPH_RE.test(processed);

  if (!needsBbt && !needsGraph) {
    return processed.replace(/\n{3,}/g, '\n\n').trim();
  }

  const extractedOptions = extractMcOptionsFromBlock(processed);

  // 4. Delegate to shared autoEnrichTextWithVisuals (uses stem formula, matched solution, or synthetic BBT/graph)
  try {
    processed = autoEnrichTextWithVisuals(
      processed,
      false,
      extractedOptions.length > 0 ? extractedOptions : undefined,
      undefined,
      matchedSolution
    );
  } catch {
    // keep going to deterministic safety net below
  }

  // 5. Final Dangling-Visual Safety Net: never leave "có bảng biến thiên như sau" or "như hình vẽ bên" without a visual
  if (!hasEmbeddedVisual(processed) && needsBbt) {
    try {
      const bbt = syntheticBbtFromQuestion(
        processed,
        extractedOptions.length > 0 ? extractedOptions : undefined
      );
      const svg = bbt ? generateBbtSvg(bbt) : '';
      const b64 = encodeSvgToDataAttr(svg);
      if (b64) {
        processed = insertSvgTagIntoQuestion(
          processed,
          `<svg-wrapper data-svg="${b64}"></svg-wrapper>`,
          /((?:bảng\s*(?:biến\s*thiên|xét\s*dấu)|\bBBT\b)[^:\n]*[:.)])/i
        );
      }
    } catch {
      // ignore
    }
  }

  if (!hasEmbeddedVisual(processed) && needsGraph) {
    let graphSvg: string | null = null;
    try {
      graphSvg = generateSyntheticGraphSvg(
        processed,
        extractedOptions.length > 0 ? extractedOptions : undefined,
        undefined,
        matchedSolution
      );
    } catch {
      graphSvg = null;
    }

    // If no solution was generated (e.g., default student-only mode), plot a valid option function if available
    if (!graphSvg && extractedOptions.length > 0) {
      for (const opt of extractedOptions) {
        const expr = extractPlottableExpressionFromOption(opt);
        if (!expr) continue;
        try {
          const svg = generateFunctionGraphSvg(expr, processed);
          if (svg) {
            graphSvg = svg;
            break;
          }
        } catch {
          // try next option
        }
      }
    }

    // Fallback representative curve for abstract y = f(x) graph-reading questions
    if (!graphSvg) {
      const lower = processed.toLowerCase();
      const fallbackExpr =
        lower.includes('tiệm cận') || lower.includes('phân thức') || lower.includes('ax+b')
          ? '(2x-1)/(x-1)'
          : lower.includes('trùng phương') || lower.includes('bậc 4') || lower.includes('bậc bốn')
          ? 'x^4 - 2x^2'
          : lower.includes('parabol') || lower.includes('bậc 2') || lower.includes('bậc hai')
          ? 'x^2 - 2x - 1'
          : 'x^3 - 3x + 1';
      try {
        graphSvg = generateFunctionGraphSvg(fallbackExpr, processed);
      } catch {
        graphSvg = null;
      }
    }

    if (graphSvg) {
      const b64 = encodeSvgToDataAttr(graphSvg);
      if (b64) {
        processed = insertSvgTagIntoQuestion(
          processed,
          `<svg-wrapper data-svg="${b64}"></svg-wrapper>`,
          /((?:đồ\s*thị|đường\s*cong|hình\s*(?:bên|vẽ))[^:\n]*[:.)])/i
        );
      }
    }
  }

  return processed.replace(/\n{3,}/g, '\n\n').trim();
}

function enrichStudyGuideSolutionVisuals(solutionBody: string): string {
  if (!solutionBody || !solutionBody.trim()) return solutionBody;
  let processed = embedBbtSvgsInText(unflattenMarkdownTables(solutionBody));
  processed = processed.replace(/\[GRAPH_FUNC\s*:\s*([^\]]+)\]/gi, (_full, rawExpr: string) => {
    const expr = cleanFormulaCandidate(rawExpr);
    if (!expr) return '';
    try {
      const svg = generateFunctionGraphSvg(expr, processed);
      if (svg) {
        const b64 = encodeSvgToDataAttr(svg);
        if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
      }
    } catch {
      // strip broken tag
    }
    return '';
  });
  return processed.replace(/\n{3,}/g, '\n\n').trim();
}

export interface StudyGuideSectionProgress {
  generatedQuestions: number;
  targetQuestions: number;
  stageText: string;
  tom_tat_ly_thuyet: string;
  noi_dung_bai_tap: string;
  dap_an_va_loi_giai: string;
}

/**
 * Step 2 (Smart Batched + Auto-Top-Up Generation):
 * Generates ONE Dạng bài cleanly in optimal batches, verifies the exact number of questions
 * and solutions against `item.so_cau`, and automatically tops up any missing questions or
 * missing solutions so the teacher ALWAYS receives 100% of requested items.
 */
export async function generateStudyGuideSection(params: {
  item: StudyGuideOutlineItem;
  sectionIndex: number;
  totalSections: number;
  meta: StudyGuideOutlineMeta;
  includeTheorySummary: boolean;
  includeSolutions: boolean;
  solutionMode?: StudyGuideSolutionMode;
  existingSection?: {
    tom_tat_ly_thuyet?: string;
    noi_dung_bai_tap?: string;
    dap_an_va_loi_giai?: string;
  };
  onProgress?: (progress: StudyGuideSectionProgress) => void;
  signal?: AbortSignal;
}): Promise<{
  tom_tat_ly_thuyet: string;
  noi_dung_bai_tap: string;
  dap_an_va_loi_giai: string;
  generatedQuestionCount: number;
  solutionMode: StudyGuideSolutionMode;
}> {
  const {
    item,
    sectionIndex,
    totalSections,
    meta,
    includeTheorySummary,
    includeSolutions,
    existingSection,
    onProgress,
    signal,
  } = params;

  const effectiveSolutionMode: StudyGuideSolutionMode =
    params.solutionMode ?? (includeSolutions ? 'detailed' : 'none');
  const wantsSolutions = effectiveSolutionMode !== 'none';
  const isBriefSolutions = effectiveSolutionMode === 'brief';
  const useFastMode = effectiveSolutionMode !== 'detailed';

  const targetCount = Math.max(1, Math.min(50, Math.floor(Number(item.so_cau) || 1)));
  const batchSize = getOptimalBatchSize(item.dang_thuc, item.muc_do, effectiveSolutionMode);

  const formatGuideMap: Record<StudyGuideQuestionFormat, string> = {
    'TN nhiều lựa chọn': `Mỗi câu hỏi trắc nghiệm nhiều lựa chọn trình bày phần dẫn trên 1 đoạn riêng, sau đó xuống dòng ghi ĐÚNG 4 phương án trên 4 dòng riêng biệt bắt đầu bằng **A.** , **B.** , **C.** , **D.** (chỉ có duy nhất 1 phương án đúng, các phương án nhiễu hợp lý; nếu câu hỏi dùng bảng biến thiên hoặc đồ thị thì BẮT BUỘC vẽ bảng biến thiên Markdown hoặc ghi thẻ [GRAPH_FUNC: ...] ngay trong phần dẫn, tuyệt đối không đặt 4 hình/BBT vào các phương án A, B, C, D).`,
    'Đúng-Sai': `Mỗi câu hỏi Đúng - Sai trình bày phần dẫn đề chung trên 1 đoạn riêng, sau đó xuống dòng ghi ĐÚNG 4 mệnh đề nhỏ trên 4 dòng riêng biệt bắt đầu bằng **a)** , **b)** , **c)** , **d)** (có cả mệnh đề Đúng và mệnh đề Sai phân hóa hợp lý theo mức độ ${item.muc_do}).`,
    'Trả lời ngắn': `Mỗi câu hỏi Trả lời ngắn trình bày rõ ràng trên từng đoạn riêng, yêu cầu học sinh tính ra kết quả số gọn đẹp (số nguyên hoặc số thập phân làm tròn rõ quy ước, tối đa 4 ký tự).`,
    'Tự luận': `Mỗi bài Tự luận trình bày đề bài chặt chẽ, rõ ràng yêu cầu cần chứng minh/tính toán, xuống dòng tách rõ các ý a), b) nếu có, phù hợp mức độ ${item.muc_do}.`,
  };

  const activeMarkers: string[] = [];
  if (includeTheorySummary) activeMarkers.push('===TOM_TAT_LY_THUYET===');
  activeMarkers.push('===NOI_DUNG_BAI_TAP===');
  if (wantsSolutions) activeMarkers.push('===DAP_AN_VA_LOI_GIAI===');

  const systemInstruction = `Bạn là Giáo viên Giỏi & Chuyên gia Biên soạn Đề cương ôn tập chuẩn Chương trình GDPT 2018.
QUY TẮC TOÁN HỌC, HÌNH VẼ BBT/ĐỒ THỊ, SỐ LƯỢNG & TRÌNH BÀY BẮT BUỘC:
1. Tất cả công thức, ký hiệu toán học, biến số đơn lẻ ($x$, $y$, $m$, $a$, $n$...) BẮT BUỘC đặt trong cặp dấu đô-la: $công_thức$ (nội dòng) hoặc $$công_thức$$ (khối riêng).
2. Dùng cú pháp LaTeX chuẩn: \\sin, \\cos, \\tan, \\cot, \\frac{a}{b} (tuyệt đối KHÔNG dùng \\dfrac), \\sqrt{...}, \\pi, \\Leftrightarrow, \\Rightarrow, \\ge, \\le, \\in, \\infty.
3. TUYỆT ĐỐI KHÔNG đặt chữ tiếng Việt có dấu bên trong cặp $...$ hoặc trong \\text{...} (ví dụ viết: "$u_n = u_1 + (n-1)d$ (với $n \\ge 2$)", không viết tiếng Việt trong dấu $).
4. Giữ nguyên tiếng Việt UTF-8 chuẩn, tính toán chính xác 100% về mặt Toán học / chuyên môn và tự kiểm tra lại kỹ đáp số trước khi xuất.
5. QUY TẮC BẢNG BIẾN THIÊN (BBT) & ĐỒ THỊ HÀM SỐ (CỰC KỲ QUAN TRỌNG):
   - Khi câu hỏi có đề cập đến bảng biến thiên / bảng xét dấu (ví dụ "Cho hàm số $y = f(x)$ có bảng biến thiên như sau:"), BẮT BUỘC phải vẽ đầy đủ bảng Markdown 3 dòng chuẩn ngay dưới phần dẫn (trước các phương án A, B, C, D hoặc a, b, c, d), ví dụ:
| $x$ | $-\infty$ | | $-1$ | | $1$ | | $+\infty$ |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| $y'$ | | $+$ | $0$ | $-$ | $0$ | $+$ | |
| $y$ | $-\infty$ | $\nearrow$ | $2$ | $\searrow$ | $-2$ | $\nearrow$ | $+\infty$ |
   - Khi câu hỏi có đề cập đến đồ thị hàm số ("có đồ thị như hình vẽ bên", "đường cong ở hình bên là đồ thị của hàm số nào..."), BẮT BUỘC chèn đúng 1 dòng thẻ [GRAPH_FUNC: <biểu thức đại số theo x>] ngay dưới phần dẫn (ví dụ: [GRAPH_FUNC: x^3 - 3x + 1] hoặc [GRAPH_FUNC: (2x-1)/(x-1)]), biểu thức này phải KHỚP 100% với đề bài và đáp án đúng để hệ thống tự động vẽ hình vector SVG chính xác.
   - TUYỆT ĐỐI KHÔNG viết "có bảng biến thiên như sau:" hoặc "như hình vẽ bên" mà bỏ trống không vẽ bảng Markdown BBT hay không chèn thẻ [GRAPH_FUNC: ...].
6. CHỐNG TÓM TẮT & ĐỦ 100% SỐ CÂU: BẮT BUỘC viết ĐẦY ĐỦ từng câu từ câu bắt đầu đến câu kết thúc được yêu cầu. TUYỆT ĐỐI CẤM dừng sớm, bỏ bớt câu, viết "..." hay ghi "(tương tự các câu trên)".
7. Trình bày bằng Markdown thuần (KHÔNG bọc JSON, KHÔNG bọc khối \`\`\`markdown, KHÔNG dùng thẻ HTML inline) và PHÂN TÁCH CHÍNH XÁC bằng đúng ${activeMarkers.length === 1 ? 'dòng đánh dấu sau' : `${activeMarkers.length} dòng đánh dấu sau`}:
${activeMarkers.join('\n')}`;

  let theorySummary = includeTheorySummary ? (existingSection?.tom_tat_ly_thuyet || '').trim() : '';
  const rawExerciseMap = new Map<number, string>();
  const exerciseMap = new Map<number, string>();
  const solutionMap = new Map<number, string>();

  // Hydrate existing valid questions/solutions when topping up an incomplete section
  if (existingSection?.noi_dung_bai_tap) {
    const existingEx = splitMarkdownQuestionBlocks(existingSection.noi_dung_bai_tap);
    existingEx.forEach((blk, i) => {
      if (i + 1 <= targetCount && isQuestionBlockComplete(blk.body, item.dang_thuc, false)) {
        const renumbered = renumberQuestionBlock(blk.body, i + 1, false);
        rawExerciseMap.set(i + 1, renumbered);
        exerciseMap.set(i + 1, renumbered);
      }
    });
  }
  if (wantsSolutions && existingSection?.dap_an_va_loi_giai) {
    const existingSol = splitMarkdownQuestionBlocks(existingSection.dap_an_va_loi_giai);
    existingSol.forEach((blk, i) => {
      const targetNum = blk.originalNumber >= 1 && blk.originalNumber <= targetCount ? blk.originalNumber : i + 1;
      if (targetNum <= exerciseMap.size && !solutionMap.has(targetNum)) {
        const renumberedSol = renumberQuestionBlock(blk.body, targetNum, true);
        solutionMap.set(
          targetNum,
          isBriefSolutions ? renumberedSol : enrichStudyGuideSolutionVisuals(renumberedSol)
        );
      }
    });
    if (isBriefSolutions && solutionMap.size === 0) {
      hydrateBriefTableIntoSolutionMap(existingSection.dap_an_va_loi_giai, exerciseMap.size, solutionMap);
    }
  }
  // Ensure any hydrated exercise missing a BBT/graph visual gets enriched immediately
  for (const [num, rawBody] of rawExerciseMap.entries()) {
    if (!hasEmbeddedVisual(rawBody)) {
      exerciseMap.set(
        num,
        enrichStudyGuideQuestionVisuals(rawBody, item.dang_thuc, solutionMap.get(num))
      );
    }
  }

  const formatFinalSolutions = () => {
    if (!wantsSolutions || solutionMap.size === 0) return '';
    return isBriefSolutions
      ? formatBriefSolutionsAsTable(solutionMap, item.dang_thuc)
      : serializeQuestionMap(solutionMap);
  };

  const emitProgress = (stageText: string) => {
    onProgress?.({
      generatedQuestions: exerciseMap.size,
      targetQuestions: targetCount,
      stageText,
      tom_tat_ly_thuyet: theorySummary,
      noi_dung_bai_tap: serializeQuestionMap(exerciseMap),
      dap_an_va_loi_giai: formatFinalSolutions(),
    });
  };

  const briefAnswerInstructionByFormat: Record<StudyGuideQuestionFormat, string> = {
    'TN nhiều lựa chọn': `CHỈ ghi 1 dòng cực ngắn cho mỗi câu đúng mẫu: **Câu k:** A (chỉ chữ cái A, B, C hoặc D; TUYỆT ĐỐI KHÔNG giải thích).`,
    'Đúng-Sai': `CHỈ ghi 1 dòng cực ngắn cho mỗi câu đúng mẫu: **Câu k:** a) Đ, b) S, c) Đ, d) S (chỉ Đ hoặc S; TUYỆT ĐỐI KHÔNG giải thích).`,
    'Trả lời ngắn': `CHỈ ghi 1 dòng cực ngắn cho mỗi câu đúng mẫu: **Câu k:** <đáp số ngắn gọn> (TUYỆT ĐỐI KHÔNG trình bày bước giải).`,
    'Tự luận': `CHỈ ghi 1 dòng cực ngắn cho mỗi câu đúng mẫu: **Câu k:** <đáp số / kết quả chốt ngắn gọn> (TUYỆT ĐỐI KHÔNG giải dài dòng).`,
  };

  const maxBatchIterations = Math.ceil(targetCount / batchSize) + 4;
  let consecutiveNoGain = 0;

  // === PASS 1: BATCHED GENERATION + AUTO TOP-UP UNTIL ALL `targetCount` QUESTIONS EXIST ===
  for (let iter = 0; iter < maxBatchIterations && exerciseMap.size < targetCount; iter++) {
    if (signal?.aborted) {
      const abortErr = new Error('Đã tạm dừng theo yêu cầu.');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    const startNum = exerciseMap.size + 1;
    const remaining = targetCount - exerciseMap.size;
    const currentBatchCount = Math.min(batchSize, remaining);
    const endNum = startNum + currentBatchCount - 1;
    const needTheoryNow = includeTheorySummary && !theorySummary;
    const isTopUp = iter > 0;

    emitProgress(
      targetCount > batchSize || isTopUp
        ? `Đang soạn Câu ${startNum}–${endNum} / ${targetCount} câu (${item.dang_thuc})...`
        : `Đang biên soạn ${targetCount} câu (${item.dang_thuc} — ${item.muc_do})...`
    );

    const existingDigest = buildExistingQuestionsDigest(exerciseMap);
    const diversityHint = existingDigest
      ? `\nCÁC CÂU ĐÃ SOẠN TRƯỚC ĐÓ (CHỈ ĐỂ TRÁNH TRÙNG LẶP — TUYỆT ĐỐI KHÔNG VIẾT LẠI CÁC CÂU NÀY, HÃY DÙNG SỐ LIỆU/HÀM SỐ/NGỮ CẢNH KHÁC HOÀN TOÀN):\n${existingDigest}\n`
      : '';

    const sectionBlocks: string[] = [];
    if (needTheoryNow) {
      sectionBlocks.push(
        `===TOM_TAT_LY_THUYET===\nViết ngắn gọn (4–6 gạch đầu dòng súc tích): công thức trọng tâm và phương pháp giải nhanh dùng LaTeX chuẩn.`
      );
    }

    sectionBlocks.push(
      `===NOI_DUNG_BAI_TAP===\nBiên soạn ĐÚNG ${currentBatchCount} câu hỏi, đánh số rõ ràng từ **Câu ${startNum}.** đến **Câu ${endNum}.** (bắt buộc đủ cả ${currentBatchCount} câu, không được thiếu bất kỳ câu nào).\n- ${formatGuideMap[item.dang_thuc]}\n- Các câu hỏi phải ĐA DẠNG số liệu, hàm số, biểu thức và ngữ cảnh (tuyệt đối không trùng lặp).\n- Bám sát mức độ "${item.muc_do}".\n- QUAN TRỌNG: Phần này CHỈ chứa đề bài (dành cho Bản Học sinh), TUYỆT ĐỐI KHÔNG ghi đáp án hay lời giải vào phần này!`
    );

    if (wantsSolutions) {
      const solGuide = isBriefSolutions
        ? `CHẾ ĐỘ ĐÁP ÁN VẮN TẮT (SIÊU NHANH): Cung cấp đáp án chính xác 100% cho ĐẦY ĐỦ cả ${currentBatchCount} câu từ **Câu ${startNum}:** đến **Câu ${endNum}:**. ${briefAnswerInstructionByFormat[item.dang_thuc]}`
        : `Cung cấp đáp án chính xác 100% và lời giải ngắn gọn, rõ từng bước trọng tâm cho ĐẦY ĐỦ cả ${currentBatchCount} câu từ **Câu ${startNum}:** đến **Câu ${endNum}:**. Với trắc nghiệm ghi **Câu k:** Chọn X. rồi giải ngắn gọn; với Đúng-Sai ghi rõ a) Đúng/Sai, b) Đúng/Sai, c) Đúng/Sai, d) Đúng/Sai kèm lập luận ngắn gọn; với Trả lời ngắn ghi **Đáp số** + cách tính; với Tự luận trình bày lời giải chuẩn từng bước.`;
      sectionBlocks.push(`===DAP_AN_VA_LOI_GIAI===\n${solGuide}`);
    }

    const prompt = `Hãy biên soạn **Dạng ${sectionIndex + 1}/${totalSections}** cho Đề cương ôn tập sau:
- Đề cương: ${meta.title}
- Môn học: ${meta.subject} | Khối lớp: ${meta.grade} | Học kì: ${meta.semester}
- Chương / Chủ đề: ${item.chu_de}
- Tên dạng bài: ${item.ten_dang_bai}
- Dạng thức câu hỏi: ${item.dang_thuc}
- Mức độ nhận thức: ${item.muc_do}
- Phạm vi câu hỏi BẮT BUỘC TRONG LƯỢT NÀY: ĐÚNG **${currentBatchCount} câu**, đánh số chính xác liên tục từ **Câu ${startNum}.** đến **Câu ${endNum}.** (thuộc tổng ${targetCount} câu của dạng bài này)
${item.mo_ta_bo_sung ? `- Yêu cầu đặc tả bổ sung từ ma trận: ${item.mo_ta_bo_sung}` : ''}
${diversityHint}
HÃY XUẤT ĐÚNG CẤU TRÚC SAU (không thêm lời chào, không bọc trong JSON hay code block, KHÔNG dừng sớm trước Câu ${endNum}, KHÔNG xuất thêm mục nào không yêu cầu):

${sectionBlocks.join('\n\n')}`;

    const rawOutput = await callGeminiWithRetry(
      {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        systemInstruction,
        maxOutputTokens: useFastMode ? 8192 : 16384,
        fastMode: useFastMode,
        signal,
      },
      2
    );

    const parsed = parseStudyGuideSectionOutput(rawOutput, needTheoryNow, wantsSolutions);

    if (needTheoryNow && parsed.tom_tat_ly_thuyet) {
      theorySummary = parsed.tom_tat_ly_thuyet;
    }

    const incomingExBlocks = splitMarkdownQuestionBlocks(parsed.noi_dung_bai_tap);
    const incomingSolBlocks = wantsSolutions
      ? splitMarkdownQuestionBlocks(parsed.dap_an_va_loi_giai)
      : [];

    // Build lookup of incoming solutions by their originalNumber AND positional index
    const solByOrigNum = new Map<number, string>();
    incomingSolBlocks.forEach((sb) => {
      if (!solByOrigNum.has(sb.originalNumber)) {
        solByOrigNum.set(sb.originalNumber, sb.body);
      }
    });

    const prevCount = exerciseMap.size;
    let addedInThisBatch = 0;

    for (let i = 0; i < incomingExBlocks.length && exerciseMap.size < targetCount; i++) {
      const blk = incomingExBlocks[i];
      const isLast = i === incomingExBlocks.length - 1;
      if (!isQuestionBlockComplete(blk.body, item.dang_thuc, isLast)) {
        continue;
      }
      // Cap additions per batch to currentBatchCount to avoid runaway extras
      if (addedInThisBatch >= currentBatchCount) break;

      const assignedNum = exerciseMap.size + 1;
      let matchedSolForEnrich: string | undefined;

      if (wantsSolutions) {
        const matchedSol =
          solByOrigNum.get(blk.originalNumber) ||
          (incomingSolBlocks[i] ? incomingSolBlocks[i].body : undefined);
        if (matchedSol && !solutionMap.has(assignedNum)) {
          const renumberedSol = renumberQuestionBlock(matchedSol, assignedNum, true);
          matchedSolForEnrich = renumberedSol;
          solutionMap.set(
            assignedNum,
            isBriefSolutions ? renumberedSol : enrichStudyGuideSolutionVisuals(renumberedSol)
          );
        }
      }

      const renumberedEx = renumberQuestionBlock(blk.body, assignedNum, false);
      rawExerciseMap.set(assignedNum, renumberedEx);
      exerciseMap.set(
        assignedNum,
        enrichStudyGuideQuestionVisuals(renumberedEx, item.dang_thuc, matchedSolForEnrich)
      );
      addedInThisBatch += 1;
    }

    // Edge case: AI generated a single-question response without explicit "Câu k." header (only for 1-question batch)
    if (addedInThisBatch === 0 && currentBatchCount === 1 && parsed.noi_dung_bai_tap.trim().length > 20) {
      const wrappedBody = `**Câu ${startNum}.** ${parsed.noi_dung_bai_tap.trim()}`;
      if (isQuestionBlockComplete(wrappedBody, item.dang_thuc, false)) {
        let matchedSolForEnrich: string | undefined;
        if (wantsSolutions && parsed.dap_an_va_loi_giai.trim()) {
          const solText = parsed.dap_an_va_loi_giai.trim();
          const renumberedSol = /^\*{0,2}Câu\s+\d+/i.test(solText)
            ? renumberQuestionBlock(solText, startNum, true)
            : `**Câu ${startNum}:** ${solText}`;
          matchedSolForEnrich = renumberedSol;
          solutionMap.set(
            startNum,
            isBriefSolutions ? renumberedSol : enrichStudyGuideSolutionVisuals(renumberedSol)
          );
        }
        rawExerciseMap.set(startNum, wrappedBody);
        exerciseMap.set(
          startNum,
          enrichStudyGuideQuestionVisuals(wrappedBody, item.dang_thuc, matchedSolForEnrich)
        );
        addedInThisBatch = 1;
      }
    }

    if (exerciseMap.size === prevCount) {
      consecutiveNoGain += 1;
      if (consecutiveNoGain >= 2) {
        break;
      }
    } else {
      consecutiveNoGain = 0;
      emitProgress(
        exerciseMap.size < targetCount
          ? `Đã soạn ${exerciseMap.size}/${targetCount} câu — đang soạn tiếp...`
          : wantsSolutions && solutionMap.size < exerciseMap.size
          ? `Đã soạn đủ ${exerciseMap.size}/${targetCount} câu — đang hoàn thiện đáp án...`
          : `Đã hoàn thành đủ ${exerciseMap.size}/${targetCount} câu.`
      );
    }
  }

  // === PASS 2: GUARANTEE 100% SOLUTIONS FOR EVERY GENERATED QUESTION ===
  if (wantsSolutions && exerciseMap.size > 0) {
    const missingSolNums: number[] = [];
    for (let k = 1; k <= exerciseMap.size; k++) {
      if (!solutionMap.has(k)) missingSolNums.push(k);
    }

    const solBatchSize = isBriefSolutions ? Math.max(batchSize, 10) : Math.max(batchSize, 5);
    for (let offset = 0; offset < missingSolNums.length; offset += solBatchSize) {
      if (signal?.aborted) {
        const abortErr = new Error('Đã tạm dừng theo yêu cầu.');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      const chunkNums = missingSolNums.slice(offset, offset + solBatchSize);
      emitProgress(
        isBriefSolutions
          ? `Đang bổ sung đáp án vắn tắt (${chunkNums.map((n) => `Câu ${n}`).join(', ')})...`
          : `Đang bổ sung đáp án & lời giải (${chunkNums.map((n) => `Câu ${n}`).join(', ')})...`
      );

      const questionsText = chunkNums
        .map((n) => exerciseMap.get(n) || '')
        .filter(Boolean)
        .join('\n\n');

      const solPrompt = isBriefSolutions
        ? `Hãy cung cấp ĐÁP ÁN VẮN TẮT CHÍNH XÁC 100% cho TẤT CẢ ${chunkNums.length} câu hỏi dưới đây thuộc môn ${meta.subject} (${meta.grade}), dạng bài "${item.ten_dang_bai}" (${item.dang_thuc}):

${questionsText}

YÊU CẦU BẮT BUỘC:
- ${briefAnswerInstructionByFormat[item.dang_thuc]}
- Đủ tất cả các câu theo đúng số thứ tự (${chunkNums.map((n) => `**Câu ${n}:**`).join(', ')}).
- Chỉ xuất trực tiếp nội dung dưới dấu đánh dấu:
===DAP_AN_VA_LOI_GIAI===`
        : `Hãy viết ĐÁP ÁN CHÍNH XÁC 100% VÀ LỜI GIẢI CHI TIẾT NGẮN GỌN cho TẤT CẢ ${chunkNums.length} câu hỏi dưới đây thuộc môn ${meta.subject} (${meta.grade}), dạng bài "${item.ten_dang_bai}" (${item.dang_thuc}):

${questionsText}

YÊU CẦU BẮT BUỘC:
- Trình bày đầy đủ lời giải cho ĐÚNG từng câu theo đúng số thứ tự (${chunkNums.map((n) => `**Câu ${n}:**`).join(', ')}).
- Không bỏ sót câu nào, dùng LaTeX chuẩn $...$ / $$...$$, dùng \\frac thay \\dfrac, không viết tiếng Việt trong dấu $.
- Chỉ xuất trực tiếp nội dung dưới dấu đánh dấu:
===DAP_AN_VA_LOI_GIAI===`;

      try {
        const solRaw = await callGeminiWithRetry(
          {
            contents: [{ role: 'user', parts: [{ text: solPrompt }] }],
            systemInstruction,
            maxOutputTokens: isBriefSolutions ? 4096 : 16384,
            fastMode: isBriefSolutions,
            signal,
          },
          1
        );

        const parsedSol = parseStudyGuideSectionOutput(solRaw, false, true);
        const solSource = parsedSol.dap_an_va_loi_giai || parsedSol.noi_dung_bai_tap || solRaw;
        const solBlocks = splitMarkdownQuestionBlocks(solSource);
        const solByNum = new Map<number, string>();
        solBlocks.forEach((sb) => {
          if (!solByNum.has(sb.originalNumber)) {
            solByNum.set(sb.originalNumber, sb.body);
          }
        });

        chunkNums.forEach((num, idx) => {
          const found = solByNum.get(num) || solBlocks[idx]?.body;
          if (found) {
            const renumberedSol = renumberQuestionBlock(found, num, true);
            solutionMap.set(
              num,
              isBriefSolutions ? renumberedSol : enrichStudyGuideSolutionVisuals(renumberedSol)
            );
            // Re-enrich raw question with the newly obtained exact solution if it relied on synthetic visual matching
            const rawEx = rawExerciseMap.get(num);
            if (rawEx && !/\[(?:GRAPH_FUNC|BBT_FUNC)\s*:/i.test(rawEx) && !hasEmbeddedVisual(rawEx)) {
              exerciseMap.set(
                num,
                enrichStudyGuideQuestionVisuals(rawEx, item.dang_thuc, renumberedSol)
              );
            }
          }
        });
      } catch (solErr: any) {
        if (solErr?.name === 'AbortError' || signal?.aborted) throw solErr;
        // Keep already-generated exercises even if a secondary solution top-up fails
      }
    }
  }

  const finalExercises = serializeQuestionMap(exerciseMap);
  const finalSolutions = formatFinalSolutions();

  if (!finalExercises && !theorySummary) {
    throw new Error('AI chưa trả về nội dung bài tập cho dạng này. Vui lòng bấm Thử lại.');
  }

  return {
    tom_tat_ly_thuyet: theorySummary,
    noi_dung_bai_tap: finalExercises,
    dap_an_va_loi_giai: finalSolutions,
    generatedQuestionCount: exerciseMap.size,
    solutionMode: effectiveSolutionMode,
  };
}
