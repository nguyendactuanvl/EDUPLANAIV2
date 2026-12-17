import mammoth from 'mammoth';
import { apiFetch } from '../lib/apiFetch';
import type { ProvincialExamTemplate, MatrixCellSpec } from '../data/provincialExamTemplates2026';

export type StudyGuideQuestionFormat =
  | 'TN nhiều lựa chọn'
  | 'Đúng-Sai'
  | 'Trả lời ngắn'
  | 'Tự luận';

export type StudyGuideCognitiveLevel = 'Biết' | 'Hiểu' | 'Vận dụng';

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
    `CẤU TRÚC TỔNG QUÁT: ${template.totalQuestionsText} | Tỉ lệ mức độ: ${template.levelRatioText}`,
  ];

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
  defaultQuestionCount: number = 5
): StudyGuideAnalysisResult {
  const defaultCount = Math.max(1, Math.min(30, Number(defaultQuestionCount) || 5));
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
  const defaultCount = Math.max(1, Math.min(30, Number(params.defaultQuestionCount) || 5));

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

/**
 * Step 2 (Chunked Generation): Calls Gemini API for ONE single Dạng bài at a time
 * to avoid output truncation and support Stop / Resume and single-section Regenerate.
 */
export async function generateStudyGuideSection(params: {
  item: StudyGuideOutlineItem;
  sectionIndex: number;
  totalSections: number;
  meta: StudyGuideOutlineMeta;
  includeTheorySummary: boolean;
  includeSolutions: boolean;
  signal?: AbortSignal;
}): Promise<{
  tom_tat_ly_thuyet: string;
  noi_dung_bai_tap: string;
  dap_an_va_loi_giai: string;
}> {
  const { item, sectionIndex, totalSections, meta, includeTheorySummary, includeSolutions, signal } = params;

  const formatGuideMap: Record<StudyGuideQuestionFormat, string> = {
    'TN nhiều lựa chọn': `Mỗi câu hỏi trắc nghiệm nhiều lựa chọn trình bày phần dẫn trên 1 đoạn riêng, sau đó xuống dòng ghi ĐÚNG 4 phương án trên 4 dòng riêng biệt bắt đầu bằng **A.** , **B.** , **C.** , **D.** (chỉ có duy nhất 1 phương án đúng, các phương án nhiễu hợp lý; không nhắc "như hình vẽ bên" nếu không có bảng biến thiên/hình vẽ đi kèm).`,
    'Đúng-Sai': `Mỗi câu hỏi Đúng - Sai trình bày phần dẫn đề chung trên 1 đoạn riêng, sau đó xuống dòng ghi ĐÚNG 4 mệnh đề nhỏ trên 4 dòng riêng biệt bắt đầu bằng **a)** , **b)** , **c)** , **d)** (có cả mệnh đề Đúng và mệnh đề Sai phân hóa hợp lý theo mức độ ${item.muc_do}).`,
    'Trả lời ngắn': `Mỗi câu hỏi Trả lời ngắn trình bày rõ ràng trên từng đoạn riêng, yêu cầu học sinh tính ra kết quả số gọn đẹp (số nguyên hoặc số thập phân làm tròn rõ quy ước, tối đa 4 ký tự).`,
    'Tự luận': `Mỗi bài Tự luận trình bày đề bài chặt chẽ, rõ ràng yêu cầu cần chứng minh/tính toán, xuống dòng tách rõ các ý a), b) nếu có, phù hợp mức độ ${item.muc_do}.`,
  };

  const systemInstruction = `Bạn là Giáo viên Giỏi & Chuyên gia Biên soạn Đề cương ôn tập chuẩn Chương trình GDPT 2018.
QUY TẮC TOÁN HỌC & TRÌNH BÀY BẮT BUỘC:
1. Tất cả công thức, ký hiệu toán học, biến số đơn lẻ ($x$, $y$, $m$, $a$, $n$...) BẮT BUỘC đặt trong cặp dấu đô-la: $công_thức$ (nội dòng) hoặc $$công_thức$$ (khối riêng).
2. Dùng cú pháp LaTeX chuẩn: \\sin, \\cos, \\tan, \\cot, \\frac{a}{b} (tuyệt đối KHÔNG dùng \\dfrac), \\sqrt{...}, \\pi, \\Leftrightarrow, \\Rightarrow, \\ge, \\le, \\in, \\infty.
3. TUYỆT ĐỐI KHÔNG đặt chữ tiếng Việt có dấu bên trong cặp $...$ hoặc trong \\text{...} (ví dụ viết: "$u_n = u_1 + (n-1)d$ (với $n \\ge 2$)", không viết tiếng Việt trong dấu $).
4. Giữ nguyên tiếng Việt UTF-8 chuẩn, tính toán chính xác 100% về mặt Toán học / chuyên môn và tự kiểm tra lại kỹ đáp số trước khi xuất.
5. Trình bày bằng Markdown thuần (KHÔNG bọc JSON, KHÔNG bọc khối \`\`\`markdown) và PHÂN TÁCH CHÍNH XÁC 3 phần bằng đúng 3 dòng đánh dấu sau:
===TOM_TAT_LY_THUYET===
===NOI_DUNG_BAI_TAP===
===DAP_AN_VA_LOI_GIAI===`;

  const prompt = `Hãy biên soạn chi tiết **Dạng ${sectionIndex + 1}/${totalSections}** cho Đề cương ôn tập sau:
- Đề cương: ${meta.title}
- Môn học: ${meta.subject} | Khối lớp: ${meta.grade} | Học kì: ${meta.semester}
- Chương / Chủ đề: ${item.chu_de}
- Tên dạng bài: ${item.ten_dang_bai}
- Dạng thức câu hỏi: ${item.dang_thuc}
- Mức độ nhận thức: ${item.muc_do}
- Số lượng câu hỏi BẮT BUỘC: ĐÚNG ${item.so_cau} câu (đánh số từ **Câu 1.** đến **Câu ${item.so_cau}.**)
${item.mo_ta_bo_sung ? `- Yêu cầu đặc tả bổ sung từ ma trận: ${item.mo_ta_bo_sung}` : ''}

HÃY XUẤT ĐÚNG CẤU TRÚC 3 PHẦN SAU (không thêm lời chào, không bọc trong JSON hay code block):

===TOM_TAT_LY_THUYET===
${
  includeTheorySummary
    ? `Viết ngắn gọn (4–7 gạch đầu dòng súc tích): công thức trọng tâm và phương pháp giải nhanh dùng LaTeX chuẩn.`
    : `(trống)`
}

===NOI_DUNG_BAI_TAP===
Biên soạn ĐÚNG ${item.so_cau} câu hỏi đánh số **Câu 1.** đến **Câu ${item.so_cau}.**
- ${formatGuideMap[item.dang_thuc]}
- Các câu hỏi trong cùng dạng phải ĐA DẠNG số liệu, hàm số, biểu thức và ngữ cảnh (tuyệt đối không lặp số liệu).
- Bám sát mức độ "${item.muc_do}".
- QUAN TRỌNG: Phần này CHỈ chứa đề bài (dành cho Bản Học sinh), TUYỆT ĐỐI KHÔNG ghi đáp án hay lời giải vào phần này!

===DAP_AN_VA_LOI_GIAI===
${
  includeSolutions
    ? `Cung cấp đáp án chính xác 100% và lời giải ngắn gọn, rõ từng bước trọng tâm cho ĐẦY ĐỦ cả ${item.so_cau} câu (từ Câu 1 đến Câu ${item.so_cau}). Với trắc nghiệm ghi **Câu k: Chọn X.** rồi giải ngắn gọn; với Đúng-Sai ghi rõ a) Đúng/Sai, b) Đúng/Sai, c) Đúng/Sai, d) Đúng/Sai kèm lập luận ngắn gọn; với Trả lời ngắn ghi **Đáp số** + cách tính; với Tự luận trình bày lời giải chuẩn từng bước.`
    : `(trống)`
}`;

  // Use fastMode for Nhận biết / Thông hiểu to cut latency 35-50%, keep deeper reasoning for Vận dụng
  const useFastMode = item.muc_do !== 'Vận dụng';

  const rawOutput = await callGeminiViaApi({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction,
    fastMode: useFastMode,
    signal,
  });

  const parsed = parseStudyGuideSectionOutput(rawOutput, includeTheorySummary, includeSolutions);
  if (!parsed.noi_dung_bai_tap && !parsed.tom_tat_ly_thuyet) {
    throw new Error('AI chưa trả về nội dung bài tập cho dạng này. Vui lòng bấm Thử lại.');
  }

  return parsed;
}
