const saveAs = (blob: Blob | any, filename: string) => {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !blob) return;
  try {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
      window.URL.revokeObjectURL(url);
    }, 45000);
  } catch (err) {
    console.error('Error saving file:', err);
  }
};
import html2canvas from 'html2canvas';
import { mml2omml } from 'mathml2omml-plus';
import {
  Document,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  TableLayoutType,
  WidthType,
  BorderStyle,
  AlignmentType,
  convertMillimetersToTwip,
  Packer,
  ImportedXmlComponent,
  ImageRun,
  PageBreak,
  VerticalMergeType,
  VerticalAlign,
  ShadingType,
  PageOrientation,
  Footer,
  PageNumber,
  SectionType,
  type ParagraphChild,
  type FileChild,
} from 'docx';
import {
  cleanOptionText,
  fixInlineOptionText,
  sanitizeMathBeforeRender,
  sanitizeLatexString,
  wrapNakedMathEnvironments,
  preProcessMathContent
} from './utils';
import {
  convertBbtTableToSvg,
  autoEnrichTextWithVisuals,
  unflattenMarkdownTables,
  convertMarkdownTableToHtmlTable,
} from './bbtRenderer';
import { getTikzSvg } from '../components/TikzRenderer';
import { normalizeMathText, normalizeArithmeticProgressionFormulas, preprocessMathText, fixAndMergeMathArrows, sanitizeSvgLatexLabels, upgradeShortVectorsInLatex } from './globalMath';
import {
  checkElectronMathTypeAvailable,
  isMathTypeBackgroundExporting,
  beginMathTypeBackgroundExport,
  endMathTypeBackgroundExport,
  sendDocxBlobToElectronMathType,
  showMathTypeWebGuideToast,
  preprocessLatexStringForMathType,
  preprocessMathTokenForMathType,
  wrapSpecialInlineMathForMathType,
  ensureSpaceAfterChoiceLabelsBeforeMath,
  normalizeClassicLatexForMathType,
  sanitizeLatexForMathTypeTextRun,
  MATHTYPE_LOADING_MESSAGE,
  sanitizeUtf8ForDocx,
  sanitizeDocxFilename,
  extractCleanHtmlWithLatex,
  showMathTypeToast,
  upgradeStandaloneInlineMathInDocxBlob,
  extractPlainTableCellValueForMathType,
} from '../utils/mathTypeExport';

export interface ElectronMathTypeBridge {
  isSupported: boolean;
  convertAndSave: (buffer: ArrayBuffer, fileName: string) => Promise<{ success: boolean; error?: string }>;
}

declare global {
  interface Window {
    electronMathType?: ElectronMathTypeBridge;
  }
}

/**
 * Quy đổi các lệnh KaTeX/MathJax đặc thù bên trong công thức sang chuẩn LaTeX cổ điển của MathType:
 * \dfrac và \tfrac -> \frac, \geqslant -> \geq, \leqslant -> \leq.
 */
export function normalizeLatexCommandsForMathType(tex: string): string {
  if (!tex) return '';
  return upgradeShortVectorsInLatex(normalizeClassicLatexForMathType(tex));
}

/**
 * Kiểm tra chuỗi TeX đã được bọc bởi đúng một cặp ngoặc nhọn ngoài cùng {...} hay chưa
 * (tránh nhận nhầm dạng {a} + {b} và tránh bọc trùng {{ABC}}).
 */
function isWrappedInSingleBraceGroup(tex: string): boolean {
  if (!tex.startsWith('{') || !tex.endsWith('}')) return false;
  let depth = 0;
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && i < tex.length - 1) return false;
    }
  }
  return depth === 0;
}

/**
 * Bọc thêm cặp ngoặc nhọn {} cho các công thức inline dạng tên hình học/biến/số/tọa độ
 * (như ${ABC}$, ${12}$, ${Oxy}$, ${d}$, ${(-3; 0)}$, ${5\text{ cm}}$, ${2x - 3y \le -6}$...)
 * để khi chuyển sang MathType (Toggle TeX / Alt + \) luôn nhận diện chuẩn 100%,
 * không bị bỏ sót số hoặc chuỗi chữ cái thường.
 */
function wrapInlineTexForMathType(cleanTex: string): string {
  return wrapSpecialInlineMathForMathType(cleanTex);
}

/**
 * Chuẩn hóa toàn bộ nội dung LaTeX cho MathType Toggle TeX trước khi tạo file .docx ở chế độ 'latex':
 * 1. Bọc số đơn trong ngoặc nhọn (VD: $10$ -> ${10}$).
 * 2. Bọc các khoảng/đoạn bắt đầu bằng $[ trong ngoặc nhọn (VD: $[a; b]$ -> ${[a; b]}$).
 * 3. Chèn dấu cách sau A. B. C. D. nếu dính sát vào $ mở (VD: A.$x$ -> A. $x$).
 * 4. Gỡ cặp $ nếu cụm $...$ chứa chữ tiếng Việt có dấu nhưng không có lệnh LaTeX (\) (lẻ dấu $ tiền tệ).
 * 5. Tách \text{...}/\mathrm{...} chứa chữ tiếng Việt có dấu ra ngoài cặp $...$ và xóa \quad/\qquad thừa.
 */
export function normalizeLatexForMathType(text: string): string {
  if (!text) return '';
  return ensureSpaceAfterChoiceLabelsBeforeMath(preprocessLatexStringForMathType(text));
}

/**
 * Định dạng một token toán học đơn lẻ sang chuỗi chuẩn MathType ($...$ hoặc $$...$$),
 * áp dụng đầy đủ các quy tắc làm sạch cho Toggle TeX (số đơn, khoảng $[, gỡ $ tiền tệ, tách tiếng Việt).
 */
function formatMathTokenForMathType(
  rawTex: string,
  isBlock?: boolean,
  inTableCell?: boolean
): string {
  if (!rawTex) return '';
  return preprocessMathTokenForMathType(rawTex, inTableCell ? false : Boolean(isBlock), {
    inTableCell: Boolean(inTableCell),
  });
}

/**
 * Lưu lại chuỗi văn bản gốc của từng TextRun khi xuất chế độ MathType
 * để kiểm tra chính xác ô bảng có công thức đứng một mình hay có chữ đi kèm.
 */
const MATHTYPE_RUN_TEXT_MAP = new WeakMap<ParagraphChild, string>();

function trackMathTypeTextRun(run: TextRun, text: string): TextRun {
  MATHTYPE_RUN_TEXT_MAP.set(run, text);
  return run;
}

/**
 * Đảm bảo mọi đoạn văn trong ô bảng ở chế độ MathType:
 * - Nếu chỉ có duy nhất 1 công thức phức tạp đứng một mình (`$...$`, không có chữ tiếng Việt/nhãn đi kèm),
 *   tự động đệm 1 khoảng trắng ở đầu và cuối (` $...$ `) để MathType nhận diện Inline,
 *   tránh tuyệt đối popup "Convert To Display Style?" khi chạy MTCommand_ToggleTeX trên Electron.
 */
function ensureTableCellInlineMathPadding(
  runs: ParagraphChild[],
  style: RunStyle,
  options: ExportOptions
): ParagraphChild[] {
  const isMathType = options.mathFormat === 'mathtype' || options.mathFormat === 'latex';
  if (!isMathType || !options.inTableCell || runs.length === 0) {
    return runs;
  }
  if (runs.some((r) => r instanceof ImageRun)) {
    return runs;
  }

  let combined = '';
  for (const r of runs) {
    const tracked = MATHTYPE_RUN_TEXT_MAP.get(r);
    if (tracked === undefined) {
      // Có run không thuộc nhóm text đã theo dõi (VD OMML/khác) -> giữ nguyên
      return runs;
    }
    combined += tracked;
  }

  if (!combined.includes('$')) {
    return runs;
  }

  const soloMatch = combined.match(/^\s*(\$[^$]+\$)\s*$/);
  if (!soloMatch) {
    return runs;
  }

  const result = [...runs];
  const spaceOpts = {
    font: style.font || 'Times New Roman',
    size: style.size || activeDefaultFontSize,
    bold: style.bold,
    italics: style.italics,
    color: style.color,
  };
  if (!combined.startsWith(' ')) {
    result.unshift(trackMathTypeTextRun(new TextRun({ text: ' ', ...spaceOpts }), ' '));
  }
  if (!combined.endsWith(' ')) {
    result.push(trackMathTypeTextRun(new TextRun({ text: ' ', ...spaceOpts }), ' '));
  }
  return result;
}

/**
 * Làm sạch các ký tự phân cách TeX mồ côi trong văn bản thường (ngoài công thức)
 * khi xuất Word chuẩn MathType để tránh MathType Toggle TeX (Alt + \) nuốt mất hình ảnh.
 */
function sanitizePlainTextForMathType(text: string): string {
  if (!text) return '';
  return sanitizeUtf8ForDocx(text)
    .replace(/(?<!\\)\$/g, '')
    .replace(/\\\[/g, '\\ [')
    .replace(/\\\]/g, '\\ ]')
    .replace(/\\\(/g, '\\ (')
    .replace(/\\\)/g, '\\ )');
}

/**
 * Hiển thị Modal hướng dẫn chuyển đổi công thức MathType sau khi tải file .docx trên trình duyệt Web hoặc bản Desktop vỏ cũ.
 */
export function showMathTypeGuideModal(): void {
  if (typeof document === 'undefined') return;

  const existing = document.getElementById('mathtype-export-guide-modal');
  if (existing) {
    existing.remove();
  }

  const overlay = document.createElement('div');
  overlay.id = 'mathtype-export-guide-modal';
  overlay.style.cssText = [
    'position: fixed',
    'inset: 0',
    'background: rgba(15, 23, 42, 0.65)',
    'backdrop-filter: blur(4px)',
    'z-index: 1000000',
    'display: flex',
    'align-items: center',
    'justify-content: center',
    'padding: 16px',
    'font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  ].join(';');

  const card = document.createElement('div');
  card.style.cssText = [
    'background: #ffffff',
    'color: #0f172a',
    'max-width: 520px',
    'width: 100%',
    'border-radius: 16px',
    'box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    'border: 1px solid #e2e8f0',
    'overflow: hidden',
    'animation: mtModalFadeIn 0.2s ease-out',
  ].join(';');

  card.innerHTML = `
    <style>
      @keyframes mtModalFadeIn {
        from { opacity: 0; transform: translateY(8px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
    </style>
    <div style="background: linear-gradient(135deg, #4f46e5, #3730a3); padding: 16px 20px; display: flex; align-items: center; gap: 12px; color: #ffffff;">
      <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.18); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 16px; flex-shrink: 0;">
        ∑
      </div>
      <div>
        <div style="font-size: 16px; font-weight: 700; line-height: 1.3;">Xuất Word (MathType) thành công</div>
        <div style="font-size: 12px; color: #e0e7ff; margin-top: 2px;">Hướng dẫn chuyển đổi nhanh sang đối tượng MathType</div>
      </div>
    </div>
    <div style="padding: 20px;">
      <p style="margin: 0; font-size: 14px; line-height: 1.65; color: #1e293b; font-weight: 500; background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #4f46e5; border-radius: 10px; padding: 14px 16px;">
        Đã tải file Word chuẩn MathType! Để chuyển toàn bộ công thức sang đối tượng MathType trong 1 giây: Mở file Word vừa tải -&gt; Nhấn <strong>Ctrl + A</strong> -&gt; Nhấn tổ hợp phím <strong>Alt + \\</strong> (hoặc bấm nút <strong>Toggle TeX</strong> trên thanh công cụ MathType).
      </p>
      <div style="margin-top: 18px; display: flex; justify-content: flex-end;">
        <button id="mathtype-guide-close-btn" type="button" style="background: #4f46e5; color: #ffffff; border: none; border-radius: 10px; padding: 10px 24px; font-size: 14px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25); transition: background 0.15s;">
          Đã hiểu
        </button>
      </div>
    </div>
  `;

  overlay.appendChild(card);
  document.body.appendChild(overlay);

  const closeModal = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKeyDown);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
      closeModal();
    }
  };

  window.addEventListener('keydown', onKeyDown);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  const closeBtn = card.querySelector('#mathtype-guide-close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }
}

interface RunStyle {
  bold?: boolean;
  italics?: boolean;
  color?: string;
  size?: number;
  font?: string;
  superScript?: boolean;
  subScript?: boolean;
  shadingFill?: string;
}

const PATRIOTISM_TAG_WORD_RE = /^\s*\[Tích hợp giáo dục lòng yêu nước[^\]]*\]\s*:?\s*$/i;

export interface WordExportLayoutOptions {
  layout?: 'standard' | 'two-column';
  showPageNumbers?: boolean;
  hideTableBorders?: boolean;
  noTables?: boolean;
  /** Chế độ xuất công thức: 'omml' (Word Equation mặc định) hoặc 'latex' (giữ $...$/$$...$$ thuần chuẩn MathType, không tạo <m:oMath>) */
  mathMode?: 'omml' | 'latex';
}

interface ExportOptions {
  mathFormat: 'omml' | 'mathtype' | 'latex' | 'image';
  isTwoColumn?: boolean;
  hideTableBorders?: boolean;
  noTables?: boolean;
  inTableCell?: boolean;
  fullWidthHeaderCountRef?: { count: number };
}

const yieldToMain = (ms: number = 0): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
};

let activeOmmlXmlCache: Map<string, string> | null = null;
let activeMathmlOmmlCache: Map<string, string> | null = null;
let activeNormalizeCache: Map<string, string> | null = null;
let activeDefaultFontSize = 24;
let activeDefaultLineSpacing = 288;

function cachedNormalizeAndFixArrows(input: string): string {
  if (!input) return '';
  if (activeNormalizeCache) {
    const hit = activeNormalizeCache.get(input);
    if (hit !== undefined) return hit;
  }
  const normalized = normalizeMathText(input);
  if (activeNormalizeCache && activeNormalizeCache.size < 1500) {
    activeNormalizeCache.set(input, normalized);
    if (normalized !== input && activeNormalizeCache.size < 1500) {
      activeNormalizeCache.set(normalized, normalized);
    }
  }
  return normalized;
}

function extractBalancedTag(
  xml: string,
  startIdx: number,
  tagName: string
): { fullMatch: string; inner: string; endIdx: number } | null {
  const openStart = xml.indexOf(`<${tagName}`, startIdx);
  if (openStart === -1) return null;
  const nextChar = xml[openStart + tagName.length + 1];
  if (nextChar && nextChar !== '>' && !/\s/.test(nextChar) && nextChar !== '/') return null;
  const openClose = xml.indexOf('>', openStart);
  if (openClose === -1) return null;
  if (xml[openClose - 1] === '/') {
    return {
      fullMatch: xml.slice(openStart, openClose + 1),
      inner: '',
      endIdx: openClose + 1,
    };
  }
  const contentStart = openClose + 1;
  let depth = 1;
  const openTagRe = new RegExp(`</?${tagName}(?:\\s[^>]*)?>`, 'g');
  openTagRe.lastIndex = contentStart;
  let m: RegExpExecArray | null;
  while ((m = openTagRe.exec(xml)) !== null) {
    const token = m[0];
    if (token.startsWith('</')) {
      depth--;
      if (depth === 0) {
        return {
          fullMatch: xml.slice(openStart, m.index + token.length),
          inner: xml.slice(contentStart, m.index),
          endIdx: m.index + token.length,
        };
      }
    } else if (!token.endsWith('/>')) {
      depth++;
    }
  }
  return null;
}

const TOP_ACCENT_MAP: Record<string, string> = {
  '\u2192': '\u20D7',
  '\u27F6': '\u20D7',
  '\u20D7': '\u20D7',
  '\u2190': '\u20D6',
  '\u27F5': '\u20D6',
  '\u20D6': '\u20D6',
  '\u2194': '\u20E1',
  '\u27F7': '\u20E1',
  '\u20E1': '\u20E1',
  '^': '\u0302',
  '\u02C6': '\u0302',
  '\u0302': '\u0302',
  '~': '\u0303',
  '\u02DC': '\u0303',
  '\u0303': '\u0303',
};

const OVERBAR_CHARS = new Set(['¯', '\u00AF', '\u0304', '\u0305', '\u2015', '\u2014', '\u2013', '_', '-']);

export const EXAM_END_MARKER_RE =
  /^\s*(?:\*{0,2}|_{0,2})(?:[-–—=*~·•]\s*){2,}H[Ếế]T\.?(?:\s*[-–—=*~·•]){2,}(?:\*{0,2}|_{0,2})\s*$/i;

const UPRIGHT_MATH_OPERATOR_RE =
  /^(?:sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|coth|lim|limsup|liminf|ln|log|lg|exp|max|min|sup|inf|det|deg|dim|gcd|lcm|ker|hom|arg|mod|Pr|Re|Im|dm|cm|mm|km|kg|ml)$/;

/**
 * MathML 3 treats multi-character <mi> (e.g. <mi>cos</mi>, <mi>sin</mi>, <mi>lim</mi>) as upright by default,
 * but mathml2omml-plus only emits <m:rPr><m:nor/></m:rPr> when mathvariant="normal" is explicitly set.
 * Adding explicit mathvariant="normal" guarantees upright trig/log/lim/unit typography in Microsoft Word.
 */
export function normalizeMathmlForOmml(mathml: string): string {
  if (!mathml) return mathml;
  return mathml.replace(
    /<mi(\b(?![^>]*mathvariant=)[^>]*)>([a-zA-Z]{2,})<\/mi>/g,
    (full, attrs, txt) => {
      if (UPRIGHT_MATH_OPERATOR_RE.test(txt)) {
        return `<mi${attrs} mathvariant="normal">${txt}</mi>`;
      }
      return full;
    }
  );
}

/**
 * Normalizes un-escaped math function names (e.g. 10cos\alpha -> 10\cos\alpha, sinx -> \sin x)
 * and glued metric units (e.g. 3072\text{dm}^3 -> 3072\,\text{dm}^3) inside a pure LaTeX string,
 * skipping inside \text{...}, \mathrm{...}, \operatorname{...}.
 */
function normalizeOperatorsAndUnitsInLatex(tex: string): string {
  if (!tex) return tex;
  const protectedTokens: string[] = [];
  let s = upgradeShortVectorsInLatex(tex).replace(/\\(?:text|mathrm|operatorname|mathbf|mathit|mathsf|mathtt)\s*\{[^{}]*\}/g, (m) => {
    const idx = protectedTokens.length;
    protectedTokens.push(m);
    return `\uE030${idx}\uE031`;
  });

  // Prefix un-escaped standard math operators inside TeX (e.g. 10cos\alpha -> 10\cos \alpha, ln(x) -> \ln(x))
  s = s.replace(
    /(?<![\\a-zA-Z])(arcsin|arccos|arctan|sinh|cosh|tanh|coth|sin|cos|tan|cot|lim|ln|log)(?![a-zA-Z])(?=\s*(?:\d|[A-Za-z]\b|\\|\(|\{|\^|_))/g,
    '\\$1'
  );
  // Handle glued single-letter variable like sinx -> \sin x, cosx -> \cos x
  s = s.replace(
    /(?<![\\a-zA-Z])(arcsin|arccos|arctan|sin|cos|tan|cot)(?=[xyzabtnu](?![a-zA-Z]))/g,
    '\\$1 '
  );
  s = s.replace(
    /\\(sin|cos|tan|cot|lim|ln|log|arcsin|arccos|arctan)(?!h\b)([A-Za-z0-9])(?![a-zA-Z])/g,
    (_m, fn, arg) => `\\${fn} ${arg}`
  );

  s = s.replace(/\uE030(\d+)\uE031/g, (_m, idx) => protectedTokens[Number(idx)] || '');

  // Add crisp thin space between a number and glued upright metric unit (e.g. 3072\text{dm}^3 -> 3072\,\text{dm}^3)
  s = s.replace(
    /(\d)(\\(?:text|mathrm)\s*\{\s*(?:mm|cm|dm|km|m|kg|g|ml|l|s|h|Hz|kHz|MHz|mA|kV|kW|kJ)\s*\})/g,
    '$1\\,$2'
  );
  return s;
}

/**
 * Post-processes OMML generated by mathml2omml-plus:
 * - Fixes { / [ delimiters around <m:eqArr>/<m:m>
 * - Converts <m:groupChr> and <m:limUpp> vectors/hats/tildes (\vec{a}, \overrightarrow{AB}, \widehat{BAD})
 *   into native Word Equation <m:acc> / <m:bar> elements so arrows & hats never drop or shift off-baseline.
 * - Ensures <m:vertJc> on remaining <m:groupChr> (\overbrace/\underbrace).
 */
export function postProcessOmml(omml: string): string {
  if (!omml) return omml;

  let res = omml
    .replace(
      /(?:<m:r(?:\s[^>]*)?>(?:(?!<\/m:r>)[\s\S])*?<m:t(?:\s[^>]*)?>\s*\{\s*<\/m:t>(?:(?!<\/m:r>)[\s\S])*?<\/m:r>\s*)(<(?:m:eqArr|m:m)\b(?:(?!<\/(?:m:eqArr|m:m)>)[\s\S])*?<\/(?:m:eqArr|m:m)>)/g,
      '<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=""/><m:grow m:val="1"/></m:dPr><m:e>$1</m:e></m:d>'
    )
    .replace(
      /(?:<m:r(?:\s[^>]*)?>(?:(?!<\/m:r>)[\s\S])*?<m:t(?:\s[^>]*)?>\s*\[\s*<\/m:t>(?:(?!<\/m:r>)[\s\S])*?<\/m:r>\s*)(<(?:m:eqArr|m:m)\b(?:(?!<\/(?:m:eqArr|m:m)>)[\s\S])*?<\/(?:m:eqArr|m:m)>)/g,
      '<m:d><m:dPr><m:begChr m:val="["/><m:endChr m:val=""/><m:grow m:val="1"/></m:dPr><m:e>$1</m:e></m:d>'
    )
    .replace(/(<m:dPr><m:begChr m:val="[\{\[]"(?:(?!<\/m:d>)[\s\S])*?<m:mcJc m:val=")center(")/g, '$1left$2')
    .replace(/<m:dPr>((?:(?!<m:grow|<\/m:dPr>)[\s\S])*?)<\/m:dPr>/g, '<m:dPr><m:grow m:val="1"/>$1</m:dPr>');

  const fixGroupChr = (input: string): string => {
    let out = '';
    let cursor = 0;
    while (cursor < input.length) {
      const idx = input.indexOf('<m:groupChr>', cursor);
      const idxAttr = input.indexOf('<m:groupChr ', cursor);
      const nextIdx = idx === -1 ? idxAttr : idxAttr === -1 ? idx : Math.min(idx, idxAttr);
      if (nextIdx === -1) {
        out += input.slice(cursor);
        break;
      }
      out += input.slice(cursor, nextIdx);
      const tag = extractBalancedTag(input, nextIdx, 'm:groupChr');
      if (!tag) {
        out += input.slice(nextIdx);
        break;
      }

      const prMatch = tag.inner.match(/<m:groupChrPr\b[^>]*>([\s\S]*?)<\/m:groupChrPr>/);
      const prInner = prMatch ? prMatch[1] : '';
      const chrMatch = prInner.match(/<m:chr\b[^>]*m:val="([^"]*)"/);
      const posMatch = prInner.match(/<m:pos\b[^>]*m:val="([^"]*)"/);
      const chrVal = chrMatch ? chrMatch[1] : '';
      const posVal = posMatch ? posMatch[1] : 'top';

      const eTag = extractBalancedTag(tag.inner, 0, 'm:e');
      const eInner = eTag ? postProcessOmml(eTag.inner) : '';

      if (eTag && posVal === 'top' && TOP_ACCENT_MAP[chrVal]) {
        out += `<m:acc><m:accPr><m:chr m:val="${TOP_ACCENT_MAP[chrVal]}"/></m:accPr><m:e>${eInner}</m:e></m:acc>`;
      } else if (eTag && posVal === 'top' && OVERBAR_CHARS.has(chrVal)) {
        out += `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr><m:e>${eInner}</m:e></m:bar>`;
      } else if (prMatch && eTag) {
        let newPr = prInner;
        if (!/<m:vertJc\b/.test(newPr)) {
          const vertJc = posVal === 'bot' ? 'top' : 'bot';
          newPr += `<m:vertJc m:val="${vertJc}"/>`;
        }
        out += `<m:groupChr><m:groupChrPr>${newPr}</m:groupChrPr><m:e>${eInner}</m:e></m:groupChr>`;
      } else {
        out += tag.fullMatch;
      }

      cursor = tag.endIdx;
    }
    return out;
  };

  const fixLimUpp = (input: string): string => {
    let out = '';
    let cursor = 0;
    while (cursor < input.length) {
      const idx = input.indexOf('<m:limUpp>', cursor);
      const idxAttr = input.indexOf('<m:limUpp ', cursor);
      const nextIdx = idx === -1 ? idxAttr : idxAttr === -1 ? idx : Math.min(idx, idxAttr);
      if (nextIdx === -1) {
        out += input.slice(cursor);
        break;
      }
      out += input.slice(cursor, nextIdx);
      const tag = extractBalancedTag(input, nextIdx, 'm:limUpp');
      if (!tag) {
        out += input.slice(nextIdx);
        break;
      }

      const eTag = extractBalancedTag(tag.inner, 0, 'm:e');
      const limTag = eTag ? extractBalancedTag(tag.inner, eTag.endIdx, 'm:lim') : null;
      if (eTag && limTag) {
        const eInner = postProcessOmml(eTag.inner);
        const limText = limTag.inner.replace(/<[^>]+>/g, '').trim();
        if (TOP_ACCENT_MAP[limText]) {
          out += `<m:acc><m:accPr><m:chr m:val="${TOP_ACCENT_MAP[limText]}"/></m:accPr><m:e>${eInner}</m:e></m:acc>`;
        } else if (OVERBAR_CHARS.has(limText)) {
          out += `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr><m:e>${eInner}</m:e></m:bar>`;
        } else {
          out += `<m:limUpp><m:e>${eInner}</m:e><m:lim>${postProcessOmml(limTag.inner)}</m:lim></m:limUpp>`;
        }
      } else {
        out += tag.fullMatch;
      }

      cursor = tag.endIdx;
    }
    return out;
  };

  res = fixGroupChr(res);
  res = fixLimUpp(res);
  return res;
}

/**
 * Converts a LaTeX formula into a native Word OMML equation component.
 * Uses MathJax (generating MathML) + mathml2omml-plus (generating OMML <m:oMath>)
 * + docx ImportedXmlComponent to embed a real Word Equation.
 */
function latexToOmmlComponent(rawTex: string, isBlock: boolean = false): any {
  if (!rawTex || !rawTex.trim()) {
    return new TextRun({ text: '' });
  }

  let cleanTex = sanitizeLatexString(rawTex.trim())
    .replace(/^\\\[|\\\]$/g, '')
    .replace(/^\\\(|\\\)$/g, '')
    .replace(/^\$+|\$+$/g, '')
    .replace(/^\\\$|\\\$$/g, '')
    .replace(/\\dotfill\b/g, '')
    .replace(/You can't use 'macro parameter character #' in math mode/gi, '')
    .trim();

  if (!cleanTex) {
    return new TextRun({ text: '' });
  }

  // Bảo vệ khỏi lỗi MathJax 'macro parameter character #' khi dấu # xuất hiện trần trong công thức
  cleanTex = cleanTex.replace(/^#{1,6}\s+/gm, '').replace(/(?<!\\)#/g, '\\#');
  cleanTex = normalizeOperatorsAndUnitsInLatex(cleanTex);

  // Tự động đóng môi trường LaTeX bị thiếu \end{...} (như \begin{cases} không có \end{cases})
  const envs = ['cases', 'aligned', 'array', 'matrix', 'pmatrix', 'bmatrix', 'vmatrix', 'Vmatrix', 'split', 'gather', 'align'];
  for (const env of envs) {
    const beginCount = (cleanTex.match(new RegExp(`\\\\begin\\s*\\{${env}\\*?\\}`, 'g')) || []).length;
    const endCount = (cleanTex.match(new RegExp(`\\\\end\\s*\\{${env}\\*?\\}`, 'g')) || []).length;
    if (beginCount > endCount) {
      for (let i = 0; i < beginCount - endCount; i++) {
        cleanTex += ` \\end{${env}}`;
      }
    }
  }

  // Đóng ngoặc nhọn còn thiếu bên trong từng môi trường đa dòng TRƯỚC \end{...} để MathJax không bao giờ báo lỗi Missing \end{cases}
  cleanTex = cleanTex.replace(
    /(\\begin\s*\{(?:cases|aligned|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\})([\s\S]*?)(\\end\s*\{(?:cases|aligned|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\})/gi,
    (full, b, body, e) => {
      const o = (body.match(/(?<!\\)\{/g) || []).length;
      const c = (body.match(/(?<!\\)\}/g) || []).length;
      if (o > c) {
        return `${b}${body}${'}'.repeat(Math.min(20, o - c))}${e}`;
      }
      return full;
    }
  );

  // Đảm bảo không bị thiếu delimiter \right. khi có \left[, \left\{, \left(
  const leftDelims = (cleanTex.match(/\\left\s*[\{\[\(]/g) || []).length;
  const rightDelims = (cleanTex.match(/\\right\s*[.\}\]\)]/g) || []).length;
  if (leftDelims > rightDelims) {
    for (let i = 0; i < leftDelims - rightDelims; i++) {
      cleanTex += ' \\right.';
    }
  }

  // Đảm bảo môi trường đa dòng (aligned, cases, array, matrix, split, gather, align) sử dụng displayMode
  const hasMultlineEnv = /\\begin\s*\{(?:aligned|cases|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\}/.test(cleanTex);
  const effectiveDisplayMode = isBlock || hasMultlineEnv;
  const cacheKey = `${effectiveDisplayMode ? 'B' : 'I'}:${cleanTex}`;

  try {
    if (activeOmmlXmlCache) {
      const cachedOmml = activeOmmlXmlCache.get(cacheKey);
      if (cachedOmml) {
        const comp = ImportedXmlComponent.fromXmlString(cachedOmml);
        return comp && (comp as any).root && (comp as any).root[0] ? (comp as any).root[0] : comp;
      }
    }

    let mathmlHtml = '';
    if (typeof window !== 'undefined' && (window as any).MathJax?.tex2mml) {
      try {
        mathmlHtml = (window as any).MathJax.tex2mml(cleanTex, { display: effectiveDisplayMode });
      } catch (e) {
        console.warn('MathJax.tex2mml conversion error:', e);
      }
    }

    if (mathmlHtml && !/<(?:mjx-)?merror\b/i.test(mathmlHtml) && !/macro parameter character #/i.test(mathmlHtml)) {
      const match = mathmlHtml.match(/<math[\s\S]*?<\/math>/i);
      if (match) {
        const convertFn = typeof mml2omml === 'function' ? mml2omml : ((mml2omml as any)?.mml2omml || (mml2omml as any)?.default || mml2omml);
        const normalizedMathml = normalizeMathmlForOmml(match[0]);
        let omml = convertFn(normalizedMathml);
        if (omml && omml.includes('m:oMath')) {
          const rawOmml = omml;
          const processedOmml = postProcessOmml(omml);
          let comp: any = null;
          let validOmml = processedOmml;
          try {
            comp = ImportedXmlComponent.fromXmlString(processedOmml);
          } catch {
            comp = ImportedXmlComponent.fromXmlString(rawOmml);
            validOmml = rawOmml;
          }

          if (activeOmmlXmlCache && activeOmmlXmlCache.size < 800) {
            activeOmmlXmlCache.set(cacheKey, validOmml);
          }

          const root = comp && (comp as any).root && (comp as any).root[0] ? (comp as any).root[0] : comp;
          return root;
        }
      }
    }
  } catch (err) {
    console.warn('OMML equation conversion error for LaTeX:', rawTex, err);
  }

  // Fallback: styled italic text in Cambria Math (native Word mathematical typography)
  return new TextRun({
    text: normalizeRawMathSymbols(cleanTex.replace(/\\#/g, '#')),
    italics: true,
    font: 'Cambria Math',
    size: activeDefaultFontSize,
  });
}

/**
 * Converts a raw MathML XML string directly into a Word OMML Equation component.
 */
function mathmlToOmmlComponent(mathmlHtml: string): ParagraphChild | null {
  try {
    if (!mathmlHtml || /<(?:mjx-)?merror\b/i.test(mathmlHtml) || /macro parameter character #/i.test(mathmlHtml)) {
      return null;
    }
    const match = mathmlHtml.match(/<math[\s\S]*?<\/math>/i);
    if (!match) return null;
    if (activeMathmlOmmlCache) {
      const cachedOmml = activeMathmlOmmlCache.get(match[0]);
      if (cachedOmml) {
        const comp = ImportedXmlComponent.fromXmlString(cachedOmml);
        return (comp && (comp as any).root && (comp as any).root[0] ? (comp as any).root[0] : comp) as unknown as ParagraphChild;
      }
    }
    const convertFn = typeof mml2omml === 'function' ? mml2omml : ((mml2omml as any)?.mml2omml || (mml2omml as any)?.default || mml2omml);
    const normalizedMathml = normalizeMathmlForOmml(match[0]);
    let omml = convertFn(normalizedMathml);
    if (omml && omml.includes('m:oMath')) {
      const rawOmml = omml;
      const processedOmml = postProcessOmml(omml);
      let comp: any = null;
      let validOmml = processedOmml;
      try {
        comp = ImportedXmlComponent.fromXmlString(processedOmml);
      } catch {
        comp = ImportedXmlComponent.fromXmlString(rawOmml);
        validOmml = rawOmml;
      }

      if (activeMathmlOmmlCache && activeMathmlOmmlCache.size < 800) {
        activeMathmlOmmlCache.set(match[0], validOmml);
      }

      const root = comp && (comp as any).root && (comp as any).root[0] ? (comp as any).root[0] : comp;
      return root;
    }
  } catch (e) {
    console.warn('mathmlToOmmlComponent error:', e);
  }
  return null;
}

/**
 * Converts an SVG element (e.g. from TikZ / geometry diagram / BBT) into a high-res PNG data URL with accurate dimensions.
 */
export async function svgToPngDataUrl(
  svgNode: SVGSVGElement
): Promise<{ dataUrl: string; width: number; height: number }> {
  const rect = svgNode.isConnected ? svgNode.getBoundingClientRect() : { width: 0, height: 0 };
  let width = Math.round(rect.width);
  let height = Math.round(rect.height);

  if (!width || !height) {
    const rawW = (svgNode.getAttribute('width') || '').trim();
    const rawH = (svgNode.getAttribute('height') || '').trim();
    if (rawW && !rawW.includes('%')) {
      const parsedW = parseFloat(rawW);
      if (Number.isFinite(parsedW) && parsedW > 0) width = Math.round(parsedW);
    }
    if (rawH && !rawH.includes('%')) {
      const parsedH = parseFloat(rawH);
      if (Number.isFinite(parsedH) && parsedH > 0) height = Math.round(parsedH);
    }
  }

  if (!width || !height) {
    const vb = (svgNode.getAttribute('viewBox') || '').trim().split(/[\s,]+/);
    if (vb.length === 4) {
      width = width || Math.round(parseFloat(vb[2])) || 480;
      height = height || Math.round(parseFloat(vb[3])) || 200;
    }
  }

  if (!width || width <= 0) width = 500;
  if (!height || height <= 0) height = 200;

  const hasForeignObject = !!svgNode.querySelector('foreignObject');

  if (!hasForeignObject) {
    try {
      const svgClone = svgNode.cloneNode(true) as SVGSVGElement;
      if (!svgClone.getAttribute('xmlns')) {
        svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      }
      if (!svgClone.getAttribute('xmlns:xlink')) {
        svgClone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
      }
      if (!svgClone.getAttribute('viewBox')) {
        svgClone.setAttribute('viewBox', `0 0 ${width} ${height}`);
      }
      svgClone.setAttribute('width', String(width));
      svgClone.setAttribute('height', String(height));
      if (!svgClone.style.color) {
        svgClone.style.color = '#0f172a';
      }

      // Normalize currentColor & CSS variables inside standalone SVG XML so Image rasterization succeeds without falling back to slow html2canvas
      const svgElements = [svgClone, ...Array.from(svgClone.querySelectorAll('*'))];
      for (const svgEl of svgElements) {
        for (const attrName of ['fill', 'stroke', 'stop-color', 'color']) {
          const val = svgEl.getAttribute(attrName);
          if (val && /currentColor/i.test(val)) {
            svgEl.setAttribute(attrName, val.replace(/currentColor/gi, '#0f172a'));
          }
        }
        const styleAttr = svgEl.getAttribute('style');
        if (styleAttr && (/currentColor/i.test(styleAttr) || /var\(/i.test(styleAttr))) {
          svgEl.setAttribute(
            'style',
            styleAttr
              .replace(/currentColor/gi, '#0f172a')
              .replace(/var\([^)]+\)/gi, '#0f172a')
          );
        }
      }

      const svgHtml = new XMLSerializer().serializeToString(svgClone);

      const loadSvgToCanvas = (src: string): Promise<string> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          if (src.startsWith('http://') || src.startsWith('https://')) {
            img.crossOrigin = 'anonymous';
          }
          const timer = setTimeout(() => {
            img.src = '';
            reject(new Error('SVG Image render timeout'));
          }, 3000);

          img.onload = () => {
            clearTimeout(timer);
            try {
              const canvas = document.createElement('canvas');
              const scale = 2; // 2x high resolution
              canvas.width = Math.max(2, width * scale);
              canvas.height = Math.max(2, height * scale);
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error('No canvas context');

              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL('image/png'));
            } catch (err) {
              reject(err);
            }
          };

          img.onerror = (err) => {
            clearTimeout(timer);
            reject(err);
          };

          img.src = src;
        });
      };

      // 1. Try base64 Data URI first (immune to iframe CSP / blob URL restrictions)
      let pngDataUrl = '';
      try {
        const utf8Bytes = new TextEncoder().encode(svgHtml);
        let binary = '';
        for (let i = 0; i < utf8Bytes.length; i++) {
          binary += String.fromCharCode(utf8Bytes[i]);
        }
        const dataUri = 'data:image/svg+xml;base64,' + btoa(binary);
        pngDataUrl = await loadSvgToCanvas(dataUri);
      } catch (_e1) {
        // 2. Try UTF-8 URL-encoded SVG Data URI
        try {
          const utf8Uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgHtml);
          pngDataUrl = await loadSvgToCanvas(utf8Uri);
        } catch (_e2) {
          // 3. Try Blob URL fallback
          const svgBlob = new Blob([svgHtml], { type: 'image/svg+xml;charset=utf-8' });
          const blobUrl = URL.createObjectURL(svgBlob);
          try {
            pngDataUrl = await loadSvgToCanvas(blobUrl);
          } finally {
            URL.revokeObjectURL(blobUrl);
          }
        }
      }

      if (pngDataUrl) {
        return { dataUrl: pngDataUrl, width, height };
      }
    } catch (err) {
      console.warn('Direct SVG to PNG failed, falling back to html2canvas:', err);
    }
  }

  // 4. Fallback: html2canvas on a guaranteed document-connected offscreen host
  // (html2canvas throws "Unable to find element in cloned iframe" on detached nodes)
  let offscreenHost: HTMLDivElement | null = null;
  try {
    offscreenHost = document.createElement('div');
    offscreenHost.style.position = 'fixed';
    offscreenHost.style.left = '-99999px';
    offscreenHost.style.top = '0';
    offscreenHost.style.width = `${width}px`;
    offscreenHost.style.height = `${height}px`;
    offscreenHost.style.backgroundColor = '#ffffff';
    offscreenHost.style.color = '#0f172a';
    offscreenHost.style.pointerEvents = 'none';
    offscreenHost.style.zIndex = '-1';
    offscreenHost.style.overflow = 'hidden';

    const svgForCanvas = svgNode.cloneNode(true) as SVGSVGElement;
    svgForCanvas.setAttribute('width', String(width));
    svgForCanvas.setAttribute('height', String(height));
    if (!svgForCanvas.getAttribute('viewBox')) {
      svgForCanvas.setAttribute('viewBox', `0 0 ${width} ${height}`);
    }
    offscreenHost.appendChild(svgForCanvas);
    document.body.appendChild(offscreenHost);

    const canvas = await withTimeout(
      html2canvas(offscreenHost, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        removeContainer: true,
        ignoreElements: (node: Element) => {
          if (!offscreenHost) return false;
          if (node === offscreenHost || offscreenHost.contains(node)) return false;
          if (node.contains(offscreenHost)) return false;
          if (node.tagName === 'HEAD' || node.closest('head')) return false;
          return true;
        },
      }),
      5000,
      'html2canvas SVG fallback'
    );
    return {
      dataUrl: canvas.toDataURL('image/png'),
      width,
      height,
    };
  } catch (hErr) {
    console.error('All SVG rasterization methods failed:', hErr);
    throw hErr;
  } finally {
    if (offscreenHost && offscreenHost.parentNode) {
      offscreenHost.parentNode.removeChild(offscreenHost);
    }
  }
}

/**
 * Converts a base64 / data URL string to a Uint8Array buffer for docx ImageRun.
 */
function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const b64 = (parts.length > 1 ? parts[1] : parts[0]).replace(/\s+/g, '');
  const binaryString = atob(b64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Verifies actual PNG or JPEG file signature bytes so corrupt/empty/WebP/SVG buffers
 * are never embedded into Word .docx (which causes Word to reject the file as corrupted).
 */
function detectValidImageType(bytes: Uint8Array): 'png' | 'jpg' | null {
  if (!bytes || bytes.length < 16) return null;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }
  // JPEG signature: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }
  return null;
}

/**
 * Extracts plain text from a node, preserving LaTeX formulas.
 */
function getNodeLatexOrText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as HTMLElement;
    const tagName = el.tagName.toUpperCase();

    // Check for preprocessed OMML math token or MathJax container
    if (
      el.classList.contains('omml-math-node') ||
      tagName === 'MJX-CONTAINER' ||
      el.classList.contains('MathJax') ||
      el.classList.contains('MathJax_SVG') ||
      el.classList.contains('mjx-chtml') ||
      el.hasAttribute('data-latex')
    ) {
      let rawAttr = el.getAttribute('data-latex') || el.getAttribute('data-tex') || '';
      let tex = '';
      if (rawAttr) {
        try {
          tex = decodeURIComponent(rawAttr).trim();
        } catch (e) {
          tex = rawAttr.trim();
        }
      }
      if (!tex) {
        const ann =
          el.querySelector("annotation[encoding='application/x-tex']") ||
          el.querySelector('annotation') ||
          el.querySelector("script[type*='math/tex']");
        if (ann?.textContent) tex = ann.textContent.trim();
      }
      const isBlock =
        el.getAttribute('data-block') === '1' ||
        el.getAttribute('display') === 'true' ||
        el.classList.contains('katex-display') ||
        el.classList.contains('math-display');
      if (tex) {
        const cleanTex = tex.replace(/^(?:\$+\s*)+|(?:\s*\$+)+$/g, '').trim();
        if (!cleanTex) return '';
        return isBlock ? `\n\n$$${cleanTex}$$\n\n` : ` $${cleanTex}$ `;
      }
      return '';
    }

    // Check for KaTeX element
    if (el.classList.contains('katex') || el.classList.contains('katex-display')) {
      const ann = el.querySelector("annotation[encoding='application/x-tex']") || el.querySelector("annotation");
      const isBlock = el.classList.contains('katex-display') || !!el.closest('.katex-display');
      if (ann && ann.textContent) {
        const cleanAnn = ann.textContent.trim().replace(/^(?:\$+\s*)+|(?:\s*\$+)+$/g, '').trim();
        if (!cleanAnn) return '';
        return isBlock ? `\n\n$$${cleanAnn}$$\n\n` : ` $${cleanAnn}$ `;
      }
      const texAttr = el.getAttribute('data-tex') || el.getAttribute('data-latex');
      if (texAttr) {
        const cleanAttr = texAttr.trim().replace(/^(?:\$+\s*)+|(?:\s*\$+)+$/g, '').trim();
        if (!cleanAttr) return '';
        return isBlock ? `\n\n$$${cleanAttr}$$\n\n` : ` $${cleanAttr}$ `;
      }
      return '';
    }

    if (tagName === 'BR') {
      return '\n';
    }

    // Guard: ignore internal KaTeX / MathJax assistive structures and SVGs so they never leak raw text
    if (
      el.classList.contains('katex-mathml') ||
      el.classList.contains('katex-html') ||
      tagName === 'MJX-ASSISTIVE-MML' ||
      tagName === 'MJX-MERROR' ||
      tagName === 'MERROR' ||
      tagName === 'MATH' ||
      tagName === 'ANNOTATION' ||
      tagName === 'SEMANTICS' ||
      tagName === 'SVG' ||
      tagName === 'SVG-WRAPPER' ||
      tagName === 'TIKZ-DIAGRAM'
    ) {
      return '';
    }

    let text = '';
    for (let i = 0; i < el.childNodes.length; i++) {
      let part = getNodeLatexOrText(el.childNodes[i]);
      if (!part) continue;
      if (/^\s+\$/.test(part) && (!text || /[\s([{<"'\''“]$/.test(text))) {
        part = part.replace(/^\s+/, '');
      }
      if (/\$ $/.test(text) && /^[.,:;?!%)\]}>"'\''”]/.test(part)) {
        text = text.slice(0, -1);
      } else if (/\s$/.test(text) && /^[ \t]+/.test(part)) {
        part = part.replace(/^[ \t]+/, '');
      }
      text += part;
    }
    return text;
  }
  return '';
}

function getNodesLatexOrText(nodes: Node[]): string {
  let text = '';
  for (const n of nodes) {
    let part = getNodeLatexOrText(n);
    if (!part) continue;
    if (/^\s+\$/.test(part) && (!text || /[\s([{<"'\''“]$/.test(text))) {
      part = part.replace(/^\s+/, '');
    }
    if (/\$ $/.test(text) && /^[.,:;?!%)\]}>"'\''”]/.test(part)) {
      text = text.slice(0, -1);
    } else if (/\s$/.test(text) && /^[ \t]+/.test(part)) {
      part = part.replace(/^[ \t]+/, '');
    }
    text += part;
  }
  return text;
}

/**
 * Strips internal system type tags like (Loại tf), (Loại mcq), [Loại: tf], (Loại Đúng/Sai), etc.
 */
function stripInternalTags(text: string, trimEdges: boolean = true): string {
  if (!text) return '';
  let res = text
    .replace(/You can't use 'macro parameter character #' in math mode/gi, '')
    .replace(/(?<![a-zA-Z0-9_\$])undefined(?![a-zA-Z0-9_\$])/g, '')
    .replace(/\bundefined\b/g, '')
    .replace(/=\s*undefined/g, '=')
    .replace(/___?(?:MATH|ENV|SET_MATH|WRAPPED_MATH|TEXT|VISUAL)_BLOCK_(\d+)___?/gi, '')
    .replace(/___?VISUAL\\?_TOKEN_(\d+)___?/gi, '')
    .replace(/___[A-Z0-9_]+_TOKEN_\d+___/gi, '')
    .replace(/___SET_MATH_TOKEN_\d+___/g, '')
    .replace(/(?<![a-zA-Z0-9_\$])(?:MATH|ENV|SET_MATH|VISUAL)_BLOCK_\d+(?![a-zA-Z0-9_\$])/gi, '')
    .replace(/(Câu\s*\d+)\s*[:\.]?\s*[\(\[]\s*Loại(?:\s*trắc\s*nghiệm|\s*đúng\s*sai|\s*trả\s*lời\s*ngắn|\s*tự\s*luận|[:\s]+[a-z0-9_\-]+)?\s*[\)\]]\s*[:\.]?/gi, '$1:')
    .replace(/[\(\[]\s*Loại(?:\s*trắc\s*nghiệm|\s*đúng\s*sai|\s*trả\s*lời\s*ngắn|\s*tự\s*luận|[:\s]+[a-z0-9_\-]+)?\s*[\)\]]\s*:?/gi, '')
    .replace(/(Câu\s*\d+[:\.])[ \t]*/gi, '$1 ')
    .replace(/[ \t]{2,}/g, ' ');
  return trimEdges ? res.trim() : res;
}

interface TextOrMathToken {
  type: 'text' | 'math';
  content: string;
  isBlock?: boolean;
}

/**
 * Robust tokenizer that splits a string into alternating plain text and LaTeX math tokens.
 * Accurately parses $...$, $$...$$, \(...\), \[...\] without stripping or losing any math content or punctuation.
 * Also catches un-delimited naked math environments (\begin{aligned}, \begin{cases}, \left[...\right.).
 */
function tokenizeTextAndMath(rawText: string): TextOrMathToken[] {
  if (!rawText) return [];
  const tokens: TextOrMathToken[] = [];
  const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$(?!\$)(?:[\s\S]+?)(?<!\$)\$|\\left\s*\[[\s\S]*?\\right\.?|\\begin\{(?:aligned|cases|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\}[\s\S]*?\\end\{(?:aligned|cases|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\})/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = mathRegex.exec(rawText)) !== null) {
    if (match.index > lastIdx) {
      const textPart = rawText.slice(lastIdx, match.index);
      if (textPart) {
        tokens.push({ type: 'text', content: textPart });
      }
    }

    const fullMath = match[0];
    let isBlock = false;
    let cleanMath = fullMath;

    if (fullMath.startsWith('$$') && fullMath.endsWith('$$')) {
      cleanMath = fullMath.slice(2, -2).trim();
      isBlock = true;
    } else if (fullMath.startsWith('$') && fullMath.endsWith('$')) {
      cleanMath = fullMath.slice(1, -1).trim();
      if (/\\begin\{(?:aligned|cases|array|matrix|split|gather|align)\*?\}|\\left\s*\[/i.test(cleanMath) && cleanMath.includes('\n')) {
        isBlock = true;
      }
    } else if (fullMath.startsWith('\\[') && fullMath.endsWith('\\]')) {
      cleanMath = fullMath.slice(2, -2).trim();
      isBlock = true;
    } else if (fullMath.startsWith('\\(') && fullMath.endsWith('\\)')) {
      cleanMath = fullMath.slice(2, -2).trim();
    } else {
      // Naked math environment detected
      cleanMath = fullMath.trim();
      isBlock = cleanMath.includes('\n') || cleanMath.length > 35;
    }

    tokens.push({
      type: 'math',
      content: cleanMath,
      isBlock,
    });

    lastIdx = match.index + fullMath.length;
  }

  if (lastIdx < rawText.length) {
    const trailingPart = rawText.slice(lastIdx);
    if (trailingPart) {
      tokens.push({ type: 'text', content: trailingPart });
    }
  }

  // Sanitize orphan stray $$ or lone trailing $ inside non-math text tokens
  for (const tok of tokens) {
    if (tok.type === 'text') {
      tok.content = tok.content
        .replace(/(?<!\\)\$\$/g, '')
        .replace(/(?<!\\)\$(?=\s*$|[.,;:!?\)\]\s])/g, '');
    }
  }

  return tokens;
}

/**
 * Regex matching math symbols, set symbols, logic operators, arrows, etc.
 * that must be rendered using 'Cambria Math' font to avoid empty square boxes on machines
 * running older Word/Windows where 'Times New Roman' lacks these glyphs.
 */
const MATH_SYMBOL_SPLIT_REGEX = /([\u2100-\u214F\u2190-\u21FF\u2200-\u22FF\u2300-\u23FF\u25A0-\u25FF\u27C0-\u27EF\u27F0-\u27FF\u2900-\u297F\u2980-\u29FF\u2A00-\u2AFF\u2B00-\u2BFF\u00B1\u00D7\u00F7\u00AC\u00B7]|[\uD835][\uDC00-\uDFFF])/g;

const MATH_SYMBOL_CHAR_REGEX = /^([\u2100-\u214F\u2190-\u21FF\u2200-\u22FF\u2300-\u23FF\u25A0-\u25FF\u27C0-\u27EF\u27F0-\u27FF\u2900-\u297F\u2980-\u29FF\u2A00-\u2AFF\u2B00-\u2BFF\u00B1\u00D7\u00F7\u00AC\u00B7]|[\uD835][\uDC00-\uDFFF])+$/;

/**
 * Normalizes raw LaTeX math macros in non-delimited text into standard Unicode math characters.
 */
function normalizeRawMathSymbols(text: string): string {
  if (!text) return '';
  return text
    .replace(/\\mathbb\{R\}|\b\\mathbb\s*R\b/g, 'ℝ')
    .replace(/\\mathbb\{N\}|\b\\mathbb\s*N\b/g, 'ℕ')
    .replace(/\\mathbb\{Z\}|\b\\mathbb\s*Z\b/g, 'ℤ')
    .replace(/\\mathbb\{Q\}|\b\\mathbb\s*Q\b/g, 'ℚ')
    .replace(/\\mathbb\{C\}|\b\\mathbb\s*C\b/g, 'ℂ')
    .replace(/\\forall\b/g, '∀')
    .replace(/\\exists\b/g, '∃')
    .replace(/\\nexists\b/g, '∄')
    .replace(/\\in\b/g, '∈')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\cap\b/g, '∩')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\setminus\b/g, '∖')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\subseteq\b/g, '⊆')
    .replace(/\\supset\b/g, '⊃')
    .replace(/\\supseteq\b/g, '⊇')
    .replace(/\\emptyset\b|\\varnothing\b/g, '∅')
    .replace(/\\le\b|\\leq\b/g, '≤')
    .replace(/\\ge\b|\\geq\b/g, '≥')
    .replace(/\\ne\b|\\neq\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\pm\b/g, '±')
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\to\b|\\rightarrow\b/g, '→')
    .replace(/\\Leftarrow\b/g, '⇐')
    .replace(/\\Rightarrow\b/g, '⇒')
    .replace(/\\Leftrightarrow\b|\\iff\b/g, '⇔')
    .replace(/\\perp\b/g, '⊥')
    .replace(/\\parallel\b/g, '∥');
}

/**
 * Creates TextRun items from a text string.
 * Special mathematical symbols (ℝ, ℕ, ℤ, ∀, ∃, ∈, ∉, ∩, ∪, ∅, ≤, ≥, ≠, etc.)
 * are explicitly assigned font: 'Cambria Math' to prevent empty square boxes on Windows/Office.
 */
function createTextRunsWithMathFont(
  rawText: string,
  style: RunStyle = {},
  skipUnicodeMathConversion: boolean = false
): TextRun[] {
  if (!rawText) return [];
  const collapsedNewlines = sanitizeUtf8ForDocx(rawText).replace(/[\r\n]+/g, ' ');
  if (skipUnicodeMathConversion) {
    return [
      trackMathTypeTextRun(
        new TextRun({
          text: collapsedNewlines,
          font: style.font || 'Times New Roman',
          size: style.size || activeDefaultFontSize,
          bold: style.bold,
          italics: style.italics,
          superScript: style.superScript,
          subScript: style.subScript,
          color: style.color,
          ...(style.shadingFill
            ? {
                shading: {
                  fill: style.shadingFill,
                  type: ShadingType.CLEAR,
                  color: 'auto',
                },
              }
            : {}),
        }),
        collapsedNewlines
      ),
    ];
  }
  const normalized = normalizeRawMathSymbols(collapsedNewlines);
  const parts = normalized.split(MATH_SYMBOL_SPLIT_REGEX);
  const runs: TextRun[] = [];

  for (const part of parts) {
    if (!part) continue;

    const isMathSymbol = MATH_SYMBOL_CHAR_REGEX.test(part);

    runs.push(
      new TextRun({
        text: part,
        font: isMathSymbol ? 'Cambria Math' : (style.font || 'Times New Roman'),
        size: style.size || activeDefaultFontSize,
        bold: style.bold,
        italics: style.italics,
        superScript: style.superScript,
        subScript: style.subScript,
        color: style.color,
        ...(style.shadingFill
          ? {
              shading: {
                fill: style.shadingFill,
                type: ShadingType.CLEAR,
                color: 'auto',
              },
            }
          : {}),
      })
    );
  }

  return runs;
}

function pushMarkdownFormattedTextRuns(
  rawSegment: string,
  style: RunStyle,
  runs: ParagraphChild[],
  skipUnicodeMathConversion: boolean = false
) {
  if (!rawSegment) return;
  // Convert paired **bold** or *italic* if literal markdown markers remain in plain text
  const parts = rawSegment.split(/(\*\*[^*\n]+\*\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      const isPatriotismTag = PATRIOTISM_TAG_WORD_RE.test(inner);
      runs.push(
        ...createTextRunsWithMathFont(
          inner,
          isPatriotismTag
            ? { ...style, bold: true, color: '991B1B', shadingFill: 'FEF2F2' }
            : { ...style, bold: true },
          skipUnicodeMathConversion
        )
      );
    } else {
      runs.push(
        ...createTextRunsWithMathFont(
          part.replace(/\*{2,}/g, ''),
          style,
          skipUnicodeMathConversion
        )
      );
    }
  }
}

function parsePureArrowConnectorToLatex(raw: string): string | null {
  const cleaned = sanitizeUtf8ForDocx(raw).trim().replace(/^\$+|\$+$/g, '').trim();
  if (!cleaned) return null;
  if (cleaned === '⇔' || cleaned === '⟺' || cleaned === '<=>' || /^\\(?:Leftrightarrow|LeftRightArrow|iff)$/i.test(cleaned)) {
    return '\\Leftrightarrow';
  }
  if (cleaned === '⇒' || cleaned === '⟹' || cleaned === '=>' || /^\\(?:Rightarrow|RightArrow|implies)$/i.test(cleaned)) {
    return '\\Rightarrow';
  }
  if (cleaned === '⇐' || cleaned === '⟸' || /^\\(?:Leftarrow|LeftArrow)$/i.test(cleaned)) {
    return '\\Leftarrow';
  }
  if (cleaned === '→' || cleaned === '⟶' || /^\\(?:to|rightarrow)$/i.test(cleaned)) {
    return '\\to';
  }
  return null;
}

/**
 * Converts an array of TextOrMathTokens into Word ParagraphChild runs (TextRun and OMML equations).
 */
function tokensToRuns(
  rawTokens: TextOrMathToken[],
  style: RunStyle = {},
  options: ExportOptions
): ParagraphChild[] {
  const isMathType = options.mathFormat === 'mathtype' || options.mathFormat === 'latex';

  // Clone tokens so we don't mutate input
  let tokens = rawTokens.map(t => ({ ...t }));

  // In MathType ('latex') mode, keep arrow chains (\Leftrightarrow, \Rightarrow, \Leftarrow, ⇔, ⇒, ⇐)
  // merged inside ONE single inline $...$ token so MathType translates the chain as 1 continuous equation.
  if (isMathType && tokens.length > 1) {
    const mergedTokens: TextOrMathToken[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const cur = tokens[i];
      if (cur.type === 'math' && !cur.isBlock) {
        let combined = cur.content.trim();
        while (i + 1 < tokens.length) {
          const next = tokens[i + 1];
          const next2 = i + 2 < tokens.length ? tokens[i + 2] : null;
          // Case 1: math + whitespace + math (where either edge is an arrow)
          if (
            next.type === 'text' &&
            /^[ \t]*$/.test(next.content) &&
            next2 &&
            next2.type === 'math' &&
            !next2.isBlock
          ) {
            const next2Trim = next2.content.trim();
            const curEndsArrow = /(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies))\s*$/.test(combined);
            const next2StartsArrow = /^\s*(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies)(?![a-zA-Z]))/.test(next2Trim);
            if (curEndsArrow || next2StartsArrow) {
              combined = `${combined} ${next2Trim}`;
              i += 2;
              continue;
            }
          }
          // Case 2: math + arrow-only text + math
          if (next.type === 'text' && next2 && next2.type === 'math' && !next2.isBlock) {
            const arrow = parsePureArrowConnectorToLatex(next.content);
            if (arrow) {
              combined = `${combined} ${arrow} ${next2.content.trim()}`;
              i += 2;
              continue;
            }
          }
          // Case 3: math + arrow-only math + math
          if (next.type === 'math' && !next.isBlock) {
            const arrow = parsePureArrowConnectorToLatex(next.content);
            if (arrow && next2 && next2.type === 'math' && !next2.isBlock) {
              combined = `${combined} ${arrow} ${next2.content.trim()}`;
              i += 2;
              continue;
            }
            const nextTrim = next.content.trim();
            const curEndsArrow = /(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies))\s*$/.test(combined);
            const nextStartsArrow = /^\s*(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies)(?![a-zA-Z]))/.test(nextTrim);
            if (curEndsArrow || nextStartsArrow) {
              combined = `${combined} ${nextTrim}`;
              i += 1;
              continue;
            }
          }
          break;
        }
        mergedTokens.push({ type: 'math', content: combined, isBlock: false });
      } else if (
        cur.type === 'text' &&
        i + 1 < tokens.length &&
        tokens[i + 1].type === 'math' &&
        !tokens[i + 1].isBlock
      ) {
        const arrow = parsePureArrowConnectorToLatex(cur.content);
        if (arrow) {
          tokens[i + 1] = {
            type: 'math',
            content: `${arrow} ${tokens[i + 1].content.trim()}`,
            isBlock: false,
          };
          continue;
        }
        mergedTokens.push(cur);
      } else {
        mergedTokens.push(cur);
      }
    }
    tokens = mergedTokens;
  }

  // Ensure spacing between text and math so formulas never stick to Vietnamese words,
  // and strip stray spaces immediately before closing punctuation (.,:;?!%)]})
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === 'math') {
      // Check previous token
      if (i > 0 && tokens[i - 1].type === 'text') {
        tokens[i - 1].content = tokens[i - 1].content.replace(/([([{<"'\''“])[ \t]+$/, '$1');
        const prevContent = tokens[i - 1].content;
        if (prevContent && !/\s$/.test(prevContent) && !/[([{<"'\''“]/.test(prevContent.slice(-1))) {
          tokens[i - 1].content += ' ';
        }
      }
      // Check next token
      if (i < tokens.length - 1 && tokens[i + 1].type === 'text') {
        tokens[i + 1].content = tokens[i + 1].content.replace(/^[ \t]+(?=[.,:;?!%)\]}>"'\''”])/, '');
        const nextContent = tokens[i + 1].content;
        if (nextContent && !/^\s/.test(nextContent) && !/[.,:;?!%)\]}>"'\''”]/.test(nextContent[0])) {
          tokens[i + 1].content = ' ' + tokens[i + 1].content;
        }
      }
    }
  }

  const runs: ParagraphChild[] = [];

  for (const token of tokens) {
    if (token.type === 'text') {
      const safeTokenText = isMathType ? sanitizePlainTextForMathType(token.content) : token.content;
      const qMatch = safeTokenText.match(/^(\s*(?:\*\*)?(?:Câu|Bài)\s*\d+[:\.]?(?:\*\*)?)([\s\S]*)$/i);
      if (qMatch && !style.bold) {
        const cleanLabel = qMatch[1].replace(/\*\*/g, '').trim();
        runs.push(
          ...createTextRunsWithMathFont(
            `${cleanLabel} `,
            {
              ...style,
              bold: true,
              font: style.font || 'Times New Roman',
              size: style.size || activeDefaultFontSize,
            },
            isMathType
          )
        );
        const rest = qMatch[2].replace(/^\s+/, '');
        if (rest) {
          pushMarkdownFormattedTextRuns(rest, style, runs, isMathType);
        }
      } else {
        // Kiểm tra nếu text bắt đầu bằng nhãn phương án A-D (in hoa) hoặc a-d) (Đúng/Sai - giữ nguyên chữ thường!)
        const optMatch = safeTokenText.match(/^(\s*(?:[-*•●]\s*)?(?:\*{0,3})([A-D]\.|[A-D]\)|[a-d]\))(?:\*{0,3})[ \t]*)([\s\S]*)$/);
        const isActivitySubHeader = optMatch && /^[a-d]\)/i.test(optMatch[2]) && /^\s*(?:Mục\s*tiêu|Nội\s*dung|Sản\s*phẩm|Tổ\s*chức\s*thực\s*hiện)\s*:/i.test(optMatch[3]);
        if (optMatch && !style.bold && !isActivitySubHeader) {
          const rawLabel = optMatch[2].trim();
          const cleanLabel = /^[a-d]\)/.test(rawLabel) ? rawLabel.toLowerCase() : rawLabel.toUpperCase();
          runs.push(
            ...createTextRunsWithMathFont(
              `${cleanLabel} `,
              {
                ...style,
                bold: true,
                font: style.font || 'Times New Roman',
                size: style.size || activeDefaultFontSize,
              },
              isMathType
            )
          );
          const hadTrailingSpace = /[ \t]$/.test(optMatch[3]);
          let rest = optMatch[3].replace(/^[\s\*_•●]+/, '').replace(/[\*_]+$/, '');
          if (hadTrailingSpace && rest && !/\s$/.test(rest)) {
            rest += ' ';
          }
          if (rest) {
            pushMarkdownFormattedTextRuns(rest, style, runs, isMathType);
          }
        } else {
          // Chỉ chuẩn hóa nhãn phương án A., B., C., D. IN HOA ở đầu dòng/tách biệt (KHÔNG dùng /i trên lowercase a), b), c), d) và KHÔNG nuốt dấu ngoặc mở '(')
          let cleanedContent = safeTokenText
            .replace(/(^|\n)[ \t]*(?:[-*•●]\s*)?(?:\*{1,3}|<b>)?(?:\(([A-D])\)|([A-D])[\.\:\)])(?:\*{1,3}|<\/b>)?[ \t]*/g, (_m, p1, g1, g2) => `${p1}${g1 || g2}. `)
            .replace(/(?<=\b[A-D][\.\:\)])\s*\*\*+(?=\s|$)/g, '')
            .replace(/\*\*+(?=[A-D][\.\:\)])/g, '');
          pushMarkdownFormattedTextRuns(cleanedContent, style, runs, isMathType);
        }
      }
    } else {
      // Math token
      if (isMathType) {
        const plainTableVal = options.inTableCell
          ? extractPlainTableCellValueForMathType(token.content)
          : null;
        if (plainTableVal !== null) {
          runs.push(
            trackMathTypeTextRun(
              new TextRun({
                text: plainTableVal,
                font: style.font || 'Times New Roman',
                size: style.size || activeDefaultFontSize,
                bold: style.bold,
                italics: style.italics,
                color: style.color,
              }),
              plainTableVal
            )
          );
        } else {
          const mathText = sanitizeLatexForMathTypeTextRun(
            formatMathTokenForMathType(token.content, token.isBlock, options.inTableCell)
          );
          if (mathText) {
            runs.push(
              trackMathTypeTextRun(
                new TextRun({
                  text: mathText,
                  font: style.font || 'Times New Roman',
                  size: style.size || activeDefaultFontSize,
                  bold: style.bold,
                  italics: style.italics,
                  color: style.color,
                }),
                mathText
              )
            );
          }
        }
      } else {
        runs.push(latexToOmmlComponent(token.content, token.isBlock));
      }
    }
  }

  return runs;
}

/**
 * Parses plain text that may contain $...$, $$...$$, \(...\), \[...\] into TextRuns and OMML math components.
 */
function parseTextWithMath(
  text: string,
  style: RunStyle,
  options: ExportOptions,
  trimEdges: boolean = true
): ParagraphChild[] {
  if (!text) return [];
  // Clean \dotfill in raw text
  let safeText = text.replace(/\\dotfill\b/g, '. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .');
  const leadSpace = !trimEdges ? (safeText.match(/^\s+/)?.[0] ? ' ' : '') : '';
  const trailSpace = !trimEdges ? (safeText.match(/\s+$/)?.[0] ? ' ' : '') : '';
  safeText = stripInternalTags(safeText, trimEdges);
  safeText = cachedNormalizeAndFixArrows(safeText);
  if (options.mathFormat === 'mathtype' || options.mathFormat === 'latex') {
    safeText = normalizeLatexForMathType(safeText);
    if (options.inTableCell) {
      // Xóa cặp $$ hoặc $ $ rỗng và tránh $$...$$ lồng nhau trong ô bảng
      safeText = safeText.replace(/(?<!\\)\$\s*\$/g, '');
    }
  }
  if (!trimEdges) {
    if (leadSpace && !/^\s/.test(safeText)) safeText = leadSpace + safeText;
    if (trailSpace && !/\s$/.test(safeText)) safeText = safeText + trailSpace;
  }

  const tokens = tokenizeTextAndMath(safeText);
  return tokensToRuns(tokens, style, options);
}

function isInlineMathElement(node: Node): boolean {
  if (node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as HTMLElement;
  const tagName = el.tagName.toUpperCase();
  return (
    tagName === 'MJX-CONTAINER' ||
    el.classList.contains('MathJax') ||
    el.classList.contains('MathJax_SVG') ||
    el.classList.contains('mjx-chtml') ||
    el.classList.contains('math-inline') ||
    el.classList.contains('katex') ||
    el.classList.contains('katex-display') ||
    el.classList.contains('omml-math-node') ||
    el.hasAttribute('data-latex') ||
    el.hasAttribute('data-tex')
  );
}

function extractInlineMathTexForMerge(node: Node): string | null {
  if (!isInlineMathElement(node)) return null;
  const el = node as HTMLElement;
  const tagName = el.tagName.toUpperCase();
  const isBlock =
    el.classList.contains('katex-display') ||
    el.getAttribute('display') === 'true' ||
    el.getAttribute('data-block') === '1' ||
    (tagName === 'MJX-CONTAINER' && el.getAttribute('display') === 'true');
  if (isBlock) return null;

  let tex = el.getAttribute('data-latex') || el.getAttribute('data-tex') || '';
  if (!tex) {
    const ann =
      el.querySelector("annotation[encoding='application/x-tex']") ||
      el.querySelector('annotation') ||
      el.querySelector("script[type*='math/tex']");
    tex = ann ? ann.textContent || '' : '';
  }
  if (!tex) return null;
  try {
    tex = decodeURIComponent(tex).trim();
  } catch {
    tex = tex.trim();
  }
  return tex ? normalizeClassicLatexForMathType(tex) : null;
}

function isPureWhitespaceInlineNode(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) {
    return /^[ \t]*$/.test(node.textContent || '');
  }
  return false;
}

function extractInlineArrowConnectorFromNode(node: Node): string | null {
  const mathTex = extractInlineMathTexForMerge(node);
  if (mathTex) {
    return parsePureArrowConnectorToLatex(mathTex);
  }
  if (node.nodeType === Node.TEXT_NODE) {
    return parsePureArrowConnectorToLatex(node.textContent || '');
  }
  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();
    if (tag === 'SPAN' && el.children.length === 0) {
      return parsePureArrowConnectorToLatex(el.textContent || '');
    }
  }
  return null;
}

function parseInlineChildSequence(
  childNodes: Node[],
  style: RunStyle,
  options: ExportOptions
): ParagraphChild[] {
  const runs: ParagraphChild[] = [];
  const isMathType = options.mathFormat === 'mathtype' || options.mathFormat === 'latex';
  let prevWasMath = false;

  for (let i = 0; i < childNodes.length; i++) {
    const child = childNodes[i];

    // In MathType ('latex') mode, coalesce consecutive inline math DOM elements connected by
    // arrows (⇔, ⇒, ⇐, →, \Leftrightarrow, \Rightarrow, \Leftarrow) into ONE single $...$ TextRun.
    if (isMathType) {
      let startTex = extractInlineMathTexForMerge(child);
      let consumedEnd = i;
      const startIdx = i;

      // Also handle leading arrow node followed immediately by an inline math node: ⇔ $n = 35$
      if (!startTex) {
        const leadArrow = extractInlineArrowConnectorFromNode(child);
        if (leadArrow) {
          let probe = i + 1;
          while (probe < childNodes.length && isPureWhitespaceInlineNode(childNodes[probe])) {
            probe++;
          }
          if (probe < childNodes.length) {
            const nextTex = extractInlineMathTexForMerge(childNodes[probe]);
            if (nextTex) {
              startTex = `${leadArrow} ${nextTex}`;
              consumedEnd = probe;
            }
          }
        }
      }

      if (startTex) {
        let mergedTex = startTex;
        while (consumedEnd + 1 < childNodes.length) {
          let probe = consumedEnd + 1;
          while (probe < childNodes.length && isPureWhitespaceInlineNode(childNodes[probe])) {
            probe++;
          }
          if (probe >= childNodes.length) break;

          const maybeArrow = extractInlineArrowConnectorFromNode(childNodes[probe]);
          if (maybeArrow) {
            let afterArrow = probe + 1;
            while (afterArrow < childNodes.length && isPureWhitespaceInlineNode(childNodes[afterArrow])) {
              afterArrow++;
            }
            if (afterArrow < childNodes.length) {
              const rhsTex = extractInlineMathTexForMerge(childNodes[afterArrow]);
              if (rhsTex) {
                mergedTex = `${mergedTex} ${maybeArrow} ${rhsTex}`;
                consumedEnd = afterArrow;
                continue;
              }
            }
            // Trailing arrow right after inline math
            mergedTex = `${mergedTex} ${maybeArrow}`;
            consumedEnd = probe;
            continue;
          }

          const adjacentTex = extractInlineMathTexForMerge(childNodes[probe]);
          if (adjacentTex) {
            const curEndsArrow = /(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies))\s*$/.test(mergedTex);
            const nextStartsArrow = /^\s*(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies)(?![a-zA-Z]))/.test(adjacentTex);
            if (curEndsArrow || nextStartsArrow) {
              mergedTex = `${mergedTex} ${adjacentTex}`;
              consumedEnd = probe;
              continue;
            }
          }
          break;
        }

        if (consumedEnd > startIdx) {
          const mathText = sanitizeLatexForMathTypeTextRun(
            formatMathTokenForMathType(mergedTex, false, options.inTableCell)
          );
          if (mathText) {
            if (runs.length > 0 && !prevWasMath && startIdx > 0) {
              const prevTxt = childNodes[startIdx - 1]?.textContent || '';
              if (prevTxt && !/\s$/.test(prevTxt) && !/[([{<"'\''“]$/.test(prevTxt)) {
                runs.push(
                  trackMathTypeTextRun(
                    new TextRun({
                      text: ' ',
                      font: style.font || 'Times New Roman',
                      size: style.size || activeDefaultFontSize,
                    }),
                    ' '
                  )
                );
              }
            }
            runs.push(
              trackMathTypeTextRun(
                new TextRun({
                  text: mathText,
                  font: style.font || 'Times New Roman',
                  size: style.size || activeDefaultFontSize,
                  bold: style.bold,
                  italics: style.italics,
                  color: style.color,
                }),
                mathText
              )
            );
            prevWasMath = true;
          }
          i = consumedEnd;
          continue;
        }
      }
    }

    const currIsMath = isInlineMathElement(child);
    let effectiveChild = child;

    // Never insert/leave space between an inline math node and following closing punctuation (e.g. "$\vec{BD}$ .")
    if (prevWasMath && !currIsMath && child.nodeType === Node.TEXT_NODE) {
      const raw = child.textContent || '';
      if (/^[ \t]+[.,:;?!%)\]}>"'\''”]/.test(raw)) {
        const cleanedText = raw.replace(/^[ \t]+(?=[.,:;?!%)\]}>"'\''”])/, '');
        const cloneText = child.cloneNode(false);
        cloneText.textContent = cleanedText;
        effectiveChild = cloneText;
      }
    }

    const childRuns = parseInlineContent(effectiveChild, style, options);
    if (childRuns.length === 0) continue;

    // Preserve natural word separation across math / inline boundaries
    if (runs.length > 0 && (prevWasMath || currIsMath)) {
      const prevNode = childNodes[i - 1];
      const prevTxt = prevNode?.textContent || '';
      const currTxt = effectiveChild.textContent || '';
      if (currIsMath && !prevWasMath && prevTxt && !/\s$/.test(prevTxt) && !/[([{<"'\''“]$/.test(prevTxt)) {
        runs.push(trackMathTypeTextRun(new TextRun({ text: ' ', font: style.font || 'Times New Roman', size: style.size || activeDefaultFontSize }), ' '));
      } else if (prevWasMath && !currIsMath && currTxt && !/^\s/.test(currTxt) && !/^[.,:;?!%)\]}>"'\''”]/.test(currTxt)) {
        runs.push(trackMathTypeTextRun(new TextRun({ text: ' ', font: style.font || 'Times New Roman', size: style.size || activeDefaultFontSize }), ' '));
      }
    }

    runs.push(...childRuns);
    prevWasMath = currIsMath;
  }
  return runs;
}

/**
 * Parses inline HTML nodes (spans, bold, italic, katex, img, breaks) into ParagraphChild items.
 */
function parseInlineContent(
  node: Node,
  style: RunStyle = {},
  options: ExportOptions
): ParagraphChild[] {
  const runs: ParagraphChild[] = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (!text) return [];
    // If pure whitespace node (including "\n") between inline tags (like " " between </strong> and <strong> or math), preserve a single space
    if (/^\s+$/.test(text)) {
      return [
        trackMathTypeTextRun(
          new TextRun({
            text: ' ',
            font: style.font || 'Times New Roman',
            size: style.size || activeDefaultFontSize,
            bold: style.bold,
            italics: style.italics,
          }),
          ' '
        ),
      ];
    }
    return parseTextWithMath(text, style, options, false);
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as HTMLElement;
    const tagName = el.tagName.toUpperCase();

    // Check if it's a MathJax container, KaTeX element, OMML math node, or has data-latex
    const isMathJaxNode = tagName === 'MJX-CONTAINER' || el.classList.contains('MathJax') || el.classList.contains('MathJax_SVG') || el.classList.contains('mjx-chtml') || el.classList.contains('math-inline');
    const isKaTeXNode = el.classList.contains('katex') || el.classList.contains('katex-display');
    const isOmmlNode = el.classList.contains('omml-math-node');
    const hasMathAttr = el.hasAttribute('data-latex') || el.hasAttribute('data-tex');

    if (isMathJaxNode || isKaTeXNode || isOmmlNode || hasMathAttr) {
      let tex = el.getAttribute('data-latex') || el.getAttribute('data-tex') || '';
      let mathml = el.getAttribute('data-mathml') || '';
      if (!tex) {
        const ann = el.querySelector("annotation[encoding='application/x-tex']") || el.querySelector("annotation") || el.querySelector("script[type*='math/tex']");
        tex = ann ? ann.textContent || '' : '';
      }
      if (!mathml) {
        const m = el.querySelector('math');
        if (m) mathml = new XMLSerializer().serializeToString(m);
      }

      if (tex) {
        try { tex = decodeURIComponent(tex).trim(); } catch { tex = tex.trim(); }
      }
      if (mathml) {
        try { mathml = decodeURIComponent(mathml).trim(); } catch { mathml = mathml.trim(); }
      }

      const isBlock = el.classList.contains('katex-display') || el.classList.contains('math-display') || el.getAttribute('display') === 'true' || el.getAttribute('data-block') === '1' || (tagName === 'MJX-CONTAINER' && el.getAttribute('display') === 'true');

      if (options.mathFormat === 'mathtype' || options.mathFormat === 'latex') {
        if (tex) {
          const plainTableVal = options.inTableCell
            ? extractPlainTableCellValueForMathType(tex)
            : null;
          if (plainTableVal !== null) {
            return [
              trackMathTypeTextRun(
                new TextRun({
                  text: plainTableVal,
                  font: style.font || 'Times New Roman',
                  size: style.size || activeDefaultFontSize,
                  bold: style.bold,
                  italics: style.italics,
                  color: style.color,
                }),
                plainTableVal
              ),
            ];
          }
          const mathText = sanitizeLatexForMathTypeTextRun(
            formatMathTokenForMathType(tex, isBlock, options.inTableCell)
          );
          if (!mathText) return [];
          return [
            trackMathTypeTextRun(
              new TextRun({
                text: mathText,
                font: style.font || 'Times New Roman',
                size: style.size || activeDefaultFontSize,
                bold: style.bold,
                italics: style.italics,
                color: style.color,
              }),
              mathText
            ),
          ];
        }
        // TUYỆT ĐỐI KHÔNG chuyển công thức sang <m:oMath> khi ở chế độ 'latex' / 'mathtype'
        const rawFallbackAttr = el.getAttribute('data-fallback-text') || '';
        let decodedFallback = '';
        if (rawFallbackAttr) {
          try {
            decodedFallback = decodeURIComponent(rawFallbackAttr);
          } catch {
            decodedFallback = rawFallbackAttr;
          }
        }
        const fallbackPlain = (decodedFallback || el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!fallbackPlain) return [];
        const cleanFallback = sanitizePlainTextForMathType(fallbackPlain);
        return [
          trackMathTypeTextRun(
            new TextRun({
              text: cleanFallback,
              font: style.font || 'Times New Roman',
              size: style.size || activeDefaultFontSize,
              bold: style.bold,
              italics: style.italics,
              color: style.color,
            }),
            cleanFallback
          ),
        ];
      }

      if (mathml) {
        const comp = mathmlToOmmlComponent(mathml);
        if (comp) return [comp];
      }

      if (tex) {
        return [latexToOmmlComponent(tex, isBlock)];
      }
    }

    // Guard: ignore internal KaTeX or MathJax assistive structures so they never leak raw text
    if (
      el.classList.contains('katex-mathml') ||
      el.classList.contains('katex-html') ||
      el.tagName === 'MJX-ASSISTIVE-MML' ||
      tagName === 'MJX-MERROR' ||
      tagName === 'MERROR' ||
      tagName === 'MATH' ||
      tagName === 'ANNOTATION' ||
      tagName === 'SEMANTICS'
    ) {
      return [];
    }

    if (tagName === 'STRONG' || tagName === 'B') {
      const isPatriotismTag =
        el.getAttribute('data-patriotism-tag') === 'true' ||
        PATRIOTISM_TAG_WORD_RE.test(el.textContent || '');
      return parseInlineChildSequence(
        Array.from(el.childNodes),
        isPatriotismTag
          ? { ...style, bold: true, color: '991B1B', shadingFill: 'FEF2F2' }
          : { ...style, bold: true },
        options
      );
    }

    if (tagName === 'EM' || tagName === 'I') {
      return parseInlineChildSequence(Array.from(el.childNodes), { ...style, italics: true }, options);
    }

    if (tagName === 'SUP') {
      return parseInlineChildSequence(Array.from(el.childNodes), { ...style, superScript: true }, options);
    }

    if (tagName === 'SUB') {
      return parseInlineChildSequence(Array.from(el.childNodes), { ...style, subScript: true }, options);
    }

    if (tagName === 'BR') {
      return [new TextRun({ break: 1 })];
    }

    if (tagName === 'IMG') {
      const img = el as HTMLImageElement;
      if (img.src && /^data:image\/[a-z0-9.+-]+;base64,/i.test(img.src)) {
        try {
          const bytes = dataUrlToUint8Array(img.src);
          const verifiedImgType = detectValidImageType(bytes);
          if (!verifiedImgType) {
            return [];
          }
          const isCroppedFigure = img.getAttribute('data-cropped-figure') === 'true' || img.hasAttribute('data-page');
          const isBbtFigure = img.getAttribute('data-figure-type') === 'bbt';
          const isUserResized = img.getAttribute('data-user-resized') === 'true';
          const parsedW =
            parseInt(img.getAttribute('data-width') || '', 10) ||
            parseInt(img.getAttribute('width') || '', 10) ||
            img.naturalWidth ||
            420;
          const parsedH =
            parseInt(img.getAttribute('data-height') || '', 10) ||
            parseInt(img.getAttribute('height') || '', 10) ||
            img.naturalHeight ||
            280;
          const rawW = Number.isFinite(parsedW) && parsedW > 0 ? Math.min(4000, parsedW) : 420;
          const rawH = Number.isFinite(parsedH) && parsedH > 0 ? Math.min(4000, parsedH) : 280;

          // Keep cropped PDF/exam figures crisp & never overflowing narrow 2-column print width (~91mm = ~344px)
          const minW = isUserResized
            ? 48
            : options.isTwoColumn
              ? Math.min(rawW, isCroppedFigure ? 145 : 230)
              : (isBbtFigure ? 480 : isCroppedFigure ? 200 : 420);
          const maxW = options.isTwoColumn
            ? (isUserResized ? 320 : 305)
            : (isUserResized ? 620 : (isBbtFigure ? 590 : isCroppedFigure ? 520 : 620));
          const maxH = options.isTwoColumn
            ? (isUserResized ? 380 : 250)
            : (isUserResized ? 640 : (isCroppedFigure ? 400 : 460));

          let finalW = Math.min(maxW, Math.max(rawW, minW));
          let finalH = Math.round(rawH * (finalW / Math.max(1, rawW)));

          if (finalH > maxH) {
            const hScale = maxH / Math.max(1, finalH);
            finalH = maxH;
            finalW = Math.max(isUserResized ? 48 : (options.isTwoColumn ? 110 : 140), Math.round(finalW * hScale));
          }

          finalW = Number.isFinite(finalW) ? Math.max(24, Math.min(maxW, Math.round(finalW))) : 320;
          finalH = Number.isFinite(finalH) ? Math.max(24, Math.min(maxH, Math.round(finalH))) : 200;

          return [
            new ImageRun({
              type: verifiedImgType,
              data: bytes,
              transformation: {
                width: finalW,
                height: finalH,
              },
            }),
          ];
        } catch (e) {
          console.warn('Failed to embed image in run:', e);
        }
      }
      return [];
    }

    // Default container (SPAN, DIV, etc.)
    return parseInlineChildSequence(Array.from(el.childNodes), style, options);
  }

  return runs;
}

/**
 * Strips leading true/false statement letters (a), b), c), d)) so labels are not duplicated.
 * BẮT BUỘC có dấu ngoặc hoặc dấu phân cách để TUYỆT ĐỐI không cắt nhầm chữ cái đầu câu như "Công thức...", "Dãy số...", "Biết rằng...".
 */
function cleanTfText(text: string): string {
  return text
    .replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})(?:\([a-d]\)[\.\:\)]?|[a-d][\.\:\)])(?:\*{0,2})\s*/i, '')
    .trim();
}

const INVISIBLE_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};

/**
 * Parses an uppercase multiple-choice option line (A., B., C., D.) even if its label
 * was accidentally enclosed in $...$ / \(...\) or markdown bold markers.
 */
function matchChoiceOptionText(raw: string): { letter: string; body: string } | null {
  let t = (raw || '').trim();
  if (!t) return null;

  // Case 1: Entire option wrapped inside single/double dollar, e.g. "$A. 7$" -> letter A, body "$7$"
  const wholeWrapped = t.match(/^(?:\$\$?|\\\()\s*(?:[-*•●]\s*)?(?:\*{0,3})?\(?([A-D])\)?[\.\:\)](?:\*{0,3})\s+([\s\S]+?)\s*(?:\$\$?|\\\))$/);
  if (wholeWrapped) {
    const innerBody = wholeWrapped[2].trim();
    return {
      letter: wholeWrapped[1].toUpperCase(),
      body: innerBody ? `$${innerBody}$` : '',
    };
  }

  // Case 2: Only label wrapped inside $...$ / \(...\), e.g. "$A.$ $7$" or "$A.$ Đây là..."
  t = t.replace(/^\s*(?:\$\$?|\\\()\s*(?:[-*•●]\s*)?(?:\*{0,3})?\(?([A-D])\)?([\.\:\)])(?:\*{0,3})?\s*(?:\$\$?|\\\))\s*/, '$1$2 ');

  // Case 3: Standard uppercase label A., B., C., D., (A), A), **A.**
  const m = t.match(/^\s*(?:[-*•●]\s*)?(?:\*{0,3}|\s*)?\(?([A-D])\)?[\.\:\)](?:\*{0,3})[ \t]*([\s\S]*)$/);
  if (!m) return null;

  return {
    letter: m[1].toUpperCase(),
    body: (m[2] || '').trim(),
  };
}

/**
 * Builds plain editable Word paragraphs for multiple choice options (zero <w:tbl> elements).
 */
function buildChoiceParagraphs(
  optionsList: { label: string; node?: Node; text?: string }[],
  options: ExportOptions
): Paragraph[] {
  const cleanOpts = optionsList.slice(0, 4);
  const paragraphs: Paragraph[] = [];

  for (const opt of cleanOpts) {
    let childRuns: ParagraphChild[] = [];
    const imgParagraphs: Paragraph[] = [];

    if (opt.node) {
      const hasImg = opt.node instanceof HTMLElement && !!opt.node.querySelector('img');
      if (hasImg) {
        const cloned = opt.node.cloneNode(true) as HTMLElement;
        const bolds = Array.from(cloned.querySelectorAll('b, strong'));
        for (const b of bolds) {
          if (/^\s*(?:[-*•●]\s*)?(?:\$\$?|\\\()?(?:\*{0,2})[A-D][\.\:\)]?(?:\*{0,2})(?:\$\$?|\\\))?\s*$/i.test(b.textContent || '')) {
            b.remove();
          }
        }
        const imgs = Array.from(cloned.querySelectorAll('img'));
        for (const imgEl of imgs) {
          const imgRuns = parseInlineContent(imgEl, {}, options);
          if (imgRuns.length > 0) {
            imgParagraphs.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: activeDefaultLineSpacing, before: 30, after: 30 },
                children: imgRuns,
              })
            );
          }
          imgEl.remove();
        }
        childRuns = parseInlineContent(cloned, {}, options);
      } else {
        const rawContent = getNodeLatexOrText(opt.node);
        childRuns = parseTextWithMath(cleanOptionText(rawContent), {}, options);
      }
    } else if (opt.text) {
      childRuns = parseTextWithMath(cleanOptionText(opt.text), {}, options);
    }

    paragraphs.push(
      new Paragraph({
        indent: { left: options.isTwoColumn ? 200 : 360 },
        spacing: { line: activeDefaultLineSpacing, before: 20, after: options.isTwoColumn ? 30 : 50 },
        children: [
          new TextRun({
            text: `${opt.label} `,
            bold: true,
            font: 'Times New Roman',
            size: activeDefaultFontSize,
          }),
          ...childRuns,
        ],
      }),
      ...imgParagraphs
    );
  }

  return paragraphs;
}

function buildChoiceBlocks(
  optionsList: { label: string; node?: Node; text?: string }[],
  options: ExportOptions
): (Paragraph | Table)[] {
  if (options.noTables) {
    return buildChoiceParagraphs(optionsList, options);
  }
  return [buildInvisibleChoiceTable(optionsList, options)];
}

/**
 * Builds a borderless Word Table for 4 multiple choice options.
 * Rule: 1 row x 4 cols (25% width each) if short, or 2 rows x 2 cols (50% width each) if long.
 */
function buildInvisibleChoiceTable(
  optionsList: { label: string; node?: Node; text?: string }[],
  options: ExportOptions
): Table {
  // Ensure we have up to 4 options
  const cleanOpts = optionsList.slice(0, 4);

  // Measure content lengths
  const texts = cleanOpts.map((opt) => {
    if (opt.text) return cleanOptionText(opt.text);
    if (opt.node) return cleanOptionText(getNodeLatexOrText(opt.node));
    return '';
  });

  const maxLen = Math.max(...texts.map((t) => t.length), 0);
  const use1Col = options.isTwoColumn ? maxLen > 24 : maxLen > 45;
  const use4Cols = options.isTwoColumn ? maxLen <= 9 : maxLen <= 22;

  const choiceCellOptions: ExportOptions = { ...options, inTableCell: true };

  const createCell = (opt: { label: string; node?: Node; text?: string }, colPct: number) => {
    let childRuns: ParagraphChild[] = [];
    const imgParagraphs: Paragraph[] = [];

    if (opt.node) {
      const hasImg = opt.node instanceof HTMLElement && !!opt.node.querySelector('img');
      if (hasImg) {
        const cloned = opt.node.cloneNode(true) as HTMLElement;
        const bolds = Array.from(cloned.querySelectorAll('b, strong'));
        for (const b of bolds) {
          if (/^\s*(?:[-*•●]\s*)?(?:\$\$?|\\\()?(?:\*{0,2})[A-D][\.\:\)]?(?:\*{0,2})(?:\$\$?|\\\))?\s*$/i.test(b.textContent || '')) {
            b.remove();
          }
        }
        // Tách riêng ảnh ra Paragraph độc lập để MathType Toggle TeX không ảnh hưởng đến ảnh trong phương án
        const imgs = Array.from(cloned.querySelectorAll('img'));
        for (const imgEl of imgs) {
          const imgRuns = parseInlineContent(imgEl, {}, choiceCellOptions);
          if (imgRuns.length > 0) {
            imgParagraphs.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: activeDefaultLineSpacing, before: 30, after: 30 },
                children: imgRuns,
              })
            );
          }
          imgEl.remove();
        }
        childRuns = parseInlineContent(cloned, {}, choiceCellOptions);
      } else {
        const rawContent = getNodeLatexOrText(opt.node);
        childRuns = parseTextWithMath(cleanOptionText(rawContent), {}, choiceCellOptions);
      }
    } else if (opt.text) {
      childRuns = parseTextWithMath(cleanOptionText(opt.text), {}, choiceCellOptions);
    }

    return new TableCell({
      width: { size: colPct, type: WidthType.PERCENTAGE },
      borders: INVISIBLE_BORDER,
      margins: options.isTwoColumn
        ? { top: 30, bottom: 30, left: 40, right: 40 }
        : { top: 60, bottom: 60, left: 80, right: 80 },
      children: [
        new Paragraph({
          spacing: { line: activeDefaultLineSpacing, after: options.isTwoColumn ? 25 : 40 },
          children: [
            new TextRun({
              text: `${opt.label} `,
              bold: true,
              font: 'Times New Roman',
              size: activeDefaultFontSize,
            }),
            ...childRuns,
          ],
        }),
        ...imgParagraphs,
      ],
    });
  };

  const rows: TableRow[] = [];

  if (use1Col) {
    // 1 column x 4 rows
    cleanOpts.forEach((opt) => {
      rows.push(new TableRow({ children: [createCell(opt, 100)] }));
    });
  } else if (use4Cols) {
    const cells = cleanOpts.map((opt) => createCell(opt, 25));
    // Pad to 4 cells if needed
    while (cells.length < 4) {
      cells.push(
        new TableCell({
          width: { size: 25, type: WidthType.PERCENTAGE },
          borders: INVISIBLE_BORDER,
          children: [new Paragraph({ children: [] })],
        })
      );
    }
    rows.push(new TableRow({ children: cells }));
  } else {
    // 2 rows x 2 cols
    const cellA = cleanOpts[0] ? createCell(cleanOpts[0], 50) : new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, borders: INVISIBLE_BORDER, children: [new Paragraph({})] });
    const cellB = cleanOpts[1] ? createCell(cleanOpts[1], 50) : new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, borders: INVISIBLE_BORDER, children: [new Paragraph({})] });
    const cellC = cleanOpts[2] ? createCell(cleanOpts[2], 50) : new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, borders: INVISIBLE_BORDER, children: [new Paragraph({})] });
    const cellD = cleanOpts[3] ? createCell(cleanOpts[3], 50) : new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, borders: INVISIBLE_BORDER, children: [new Paragraph({})] });

    rows.push(new TableRow({ children: [cellA, cellB] }));
    rows.push(new TableRow({ children: [cellC, cellD] }));
  }

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: use1Col ? [9355] : (use4Cols ? [2338, 2339, 2339, 2339] : [4677, 4678]),
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    },
    rows,
  });
}

/**
 * Parses a single statement line text into ParagraphChild items (TextRuns and OMML math components),
 * guaranteeing that 100% of formulas inside $...$ or $$...$$ are preserved with no lost characters,
 * and trailing punctuation (e.g. ".") is never truncated.
 * Sử dụng trực tiếp hàm parseTextWithMath của hệ thống để xử lý nguyên vẹn toàn bộ chuỗi.
 */
function parseStatementRuns(
  statementText: string,
  options: ExportOptions
): ParagraphChild[] {
  let cleanText = (statementText || '').trim();
  // Xóa bỏ nhãn tiền tố của ý (a), b), c), d) nếu có ở đầu chuỗi (BẮT BUỘC có dấu ngoặc hoặc dấu chấm/hai chấm để không cắt nhầm chữ cái đầu câu như "Công thức...", "Dãy số...", "Biết rằng...")
  cleanText = cleanText.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})(?:\([a-d]\)[\.\:\)]?|[a-d][\.\:\)])(?:\*{0,2})\s*/i, '').trim();

  if (!cleanText) {
    return [];
  }

  // Tận dụng chính hàm bóc tách văn bản kèm công thức đang dùng cho đề bài (parseTextWithMath)
  // để xử lý NGUYÊN VẸN toàn bộ chuỗi của từng ý a), b), c), d), bảo toàn công thức toán và dấu chấm kết thúc.
  return parseTextWithMath(cleanText, {}, options);
}

/**
 * Builds separate Paragraphs for True/False statements a), b), c), d) indented by 0.5 cm.
 * Guarantees that every statement has its label, text, and formula seamlessly rendered in a single paragraph.
 * Ghép toàn bộ nhãn a), phần chữ, phần công thức toán (MathRun/OMML) và dấu chấm kết thúc vào CÙNG MỘT ĐỐI TƯỢNG new Paragraph.
 * Tuyệt đối không tạo Paragraph riêng cho dấu chấm . hay ký tự rác.
 */
function buildTrueFalseParagraphs(
  statements: { label: string; node?: Node; text?: string }[],
  options: ExportOptions
): Paragraph[] {
  const out: Paragraph[] = [];
  for (const stmt of statements) {
    let childRuns: ParagraphChild[] = [];
    const imgParagraphs: Paragraph[] = [];

    if (stmt.node) {
      // Check if node contains an image (e.g. geometric figure)
      const hasImg = stmt.node instanceof HTMLElement && !!stmt.node.querySelector('img');
      if (hasImg) {
        const cloned = stmt.node.cloneNode(true) as HTMLElement;
        const bolds = Array.from(cloned.querySelectorAll('b, strong'));
        for (const b of bolds) {
          if (/^\s*(?:[-*]\s*)?(?:\*{0,2})\(?[a-d]\)?[\.\:\)]?(?:\*{0,2})\s*$/i.test(b.textContent || '')) {
            b.remove();
          }
        }
        const imgs = Array.from(cloned.querySelectorAll('img'));
        for (const imgEl of imgs) {
          const imgRuns = parseInlineContent(imgEl, {}, options);
          if (imgRuns.length > 0) {
            imgParagraphs.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 288, before: 60, after: 60 },
                children: imgRuns,
              })
            );
          }
          imgEl.remove();
        }
        childRuns = parseInlineContent(cloned, {}, options);
      } else {
        // Extract complete text + math intact, preserving every formula and trailing punctuation
        const fullContent = getNodeLatexOrText(stmt.node);
        childRuns = parseStatementRuns(fullContent, options);
      }
    } else if (stmt.text) {
      childRuns = parseStatementRuns(stmt.text, options);
    }

    // Ghép toàn bộ nhãn a), phần chữ, phần công thức toán (MathRun/OMML) và dấu chấm kết thúc vào CÙNG MỘT ĐỐI TƯỢNG new Paragraph
    out.push(
      new Paragraph({
        indent: { left: convertMillimetersToTwip(options.isTwoColumn ? 3.5 : 5) },
        spacing: { line: activeDefaultLineSpacing, after: options.isTwoColumn ? 45 : 80 },
        children: [
          new TextRun({
            text: `${stmt.label} `,
            bold: true,
            font: 'Times New Roman',
            size: activeDefaultFontSize,
          }),
          ...childRuns,
        ],
      }),
      ...imgParagraphs
    );
  }
  return out;
}

/**
 * Groups fragmented multiple-choice option paragraphs (A, B, C, D) or stems with trailing A
 * into a single unified invisible choice table for high-fidelity Word export.
 */
function nodeContainsImg(node: Node | undefined): boolean {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
  const el = node as HTMLElement;
  return el.tagName.toUpperCase() === 'IMG' || !!el.querySelector('img');
}

function tryExtractChoiceCluster(
  nodes: Node[],
  idx: number,
  options: ExportOptions
): { consumed: number; items: (Paragraph | Table)[] } | null {
  if (idx >= nodes.length) return null;
  const current = nodes[idx];
  if (current.nodeType !== Node.ELEMENT_NODE) return null;
  const currentEl = current as HTMLElement;
  const currentText = stripInternalTags(getNodeLatexOrText(currentEl)).trim();

  // TH1: Đề bài dính phương án A ở đuôi (ví dụ: "... là A. 15." hoặc "... bằng A. u_5 = 48.")
  // và các node tiếp theo chứa B., C., D. (CHỈ áp dụng chữ IN HOA A, B, C, D)
  // Tuyệt đối không gom khi currentEl chứa hình ảnh (tránh làm rơi ảnh đề bài)
  const stemWithAMatch = !nodeContainsImg(currentEl)
    ? currentText.match(/^(.*?)\s+(?:[-*]\s*)?(?:\*{0,2})A[\.\)](?:\*{0,2})\s*([^\n]+)$/)
    : null;
  if (stemWithAMatch) {
    const nextEls: HTMLElement[] = [];
    for (let j = idx + 1; j < Math.min(idx + 6, nodes.length); j++) {
      if (nodes[j].nodeType === Node.ELEMENT_NODE) {
        const elJ = nodes[j] as HTMLElement;
        const text = stripInternalTags(getNodeLatexOrText(elJ)).trim();
        // Nếu gặp khối chỉ chứa hình ảnh chen giữa -> không nuốt khối ảnh
        if (!text && nodeContainsImg(elJ)) break;
        if (text) nextEls.push(elJ);
      }
    }
    if (nextEls.length >= 3) {
      const tB = stripInternalTags(getNodeLatexOrText(nextEls[0])).trim();
      const tC = stripInternalTags(getNodeLatexOrText(nextEls[1])).trim();
      const tD = stripInternalTags(getNodeLatexOrText(nextEls[2])).trim();
      if (
        /^\s*(?:[-*]\s*)?(?:\*{0,2})B[\.\)]/.test(tB) &&
        /^\s*(?:[-*]\s*)?(?:\*{0,2})C[\.\)]/.test(tC) &&
        /^\s*(?:[-*]\s*)?(?:\*{0,2})D[\.\)]/.test(tD)
      ) {
        const lastConsumedEl = nextEls[2];
        let consumed = 1;
        let hasInterveningImage = false;
        for (let k = idx + 1; k < nodes.length; k++) {
          consumed++;
          if (nodes[k] === lastConsumedEl) break;
          if (!nextEls.includes(nodes[k] as HTMLElement) && nodeContainsImg(nodes[k])) {
            hasInterveningImage = true;
            break;
          }
        }
        if (hasInterveningImage) return null;

        const stemText = stemWithAMatch[1].trim();
        const optA = stemWithAMatch[2].trim();
        const optB = tB.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})B[\.\)](?:\*{0,2})\s*/, '').trim();
        const optC = tC.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})C[\.\)](?:\*{0,2})\s*/, '').trim();
        const optD = tD.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})D[\.\)](?:\*{0,2})\s*/, '').trim();

        const items: (Paragraph | Table)[] = [];
        if (stemText) {
          items.push(new Paragraph({
            spacing: { line: 288, after: 80 },
            children: parseTextWithMath(stemText, {}, options)
          }));
        }
        items.push(...buildChoiceBlocks([
          { label: 'A.', text: optA },
          nodeContainsImg(nextEls[0]) ? { label: 'B.', node: nextEls[0] } : { label: 'B.', text: optB },
          nodeContainsImg(nextEls[1]) ? { label: 'C.', node: nextEls[1] } : { label: 'C.', text: optC },
          nodeContainsImg(nextEls[2]) ? { label: 'D.', node: nextEls[2] } : { label: 'D.', text: optD }
        ], options));

        return { consumed, items };
      }
    }
  }

  // TH2: Node hiện tại là riêng phương án A. ...
  // và 3 node tiếp theo chứa B, C, D (CHỈ áp dụng chữ IN HOA A, B, C, D - không bắt nhầm a), b), c), d) Đúng/Sai)
  const parsedA = matchChoiceOptionText(currentText);
  if (parsedA && parsedA.letter === 'A') {
    const nextEls: HTMLElement[] = [];
    for (let j = idx + 1; j < Math.min(idx + 6, nodes.length); j++) {
      if (nodes[j].nodeType === Node.ELEMENT_NODE) {
        const elJ = nodes[j] as HTMLElement;
        const text = stripInternalTags(getNodeLatexOrText(elJ)).trim();
        if (!text && nodeContainsImg(elJ)) break;
        if (text) nextEls.push(elJ);
      }
    }
    if (nextEls.length >= 3) {
      const parsedB = matchChoiceOptionText(stripInternalTags(getNodeLatexOrText(nextEls[0])).trim());
      const parsedC = matchChoiceOptionText(stripInternalTags(getNodeLatexOrText(nextEls[1])).trim());
      const parsedD = matchChoiceOptionText(stripInternalTags(getNodeLatexOrText(nextEls[2])).trim());
      if (parsedB?.letter === 'B' && parsedC?.letter === 'C' && parsedD?.letter === 'D') {
        const lastConsumedEl = nextEls[2];
        let consumed = 1;
        let hasInterveningImage = false;
        for (let k = idx + 1; k < nodes.length; k++) {
          consumed++;
          if (nodes[k] === lastConsumedEl) break;
          if (!nextEls.includes(nodes[k] as HTMLElement) && nodeContainsImg(nodes[k])) {
            hasInterveningImage = true;
            break;
          }
        }
        if (hasInterveningImage) return null;

        const choiceBlocks = buildChoiceBlocks([
          nodeContainsImg(currentEl) ? { label: 'A.', node: currentEl } : { label: 'A.', text: parsedA.body },
          nodeContainsImg(nextEls[0]) ? { label: 'B.', node: nextEls[0] } : { label: 'B.', text: parsedB.body },
          nodeContainsImg(nextEls[1]) ? { label: 'C.', node: nextEls[1] } : { label: 'C.', text: parsedC.body },
          nodeContainsImg(nextEls[2]) ? { label: 'D.', node: nextEls[2] } : { label: 'D.', text: parsedD.body }
        ], options);

        return { consumed, items: choiceBlocks };
      }
    }
  }

  return null;
}

/**
 * Recursively converts a DOM node or tree into an array of docx FileChild (Paragraph | Table).
 */
async function parseDomToDocxChildren(
  root: HTMLElement,
  options: ExportOptions
): Promise<FileChild[]> {
  const result: FileChild[] = [];
  let processedNodeCount = 0;

  // Helper to process child nodes of an element
  async function processNode(node: Node): Promise<void> {
    if (++processedNodeCount % 12 === 0) {
      await yieldToMain();
    }
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').trim();
      // Không tạo Paragraph riêng cho dấu chấm . hay ký tự rác
      if (txt && !/^[.,:;?!]+$/.test(txt)) {
        result.push(
          new Paragraph({
            spacing: { line: 288, after: 80 },
            children: parseTextWithMath(txt, {}, options),
          })
        );
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tagName = el.tagName.toUpperCase();

    // 0.0 Direct standalone <img> or inline/display math node inside a block container
    if (tagName === 'IMG') {
      const imgRuns = parseInlineContent(el, {}, options);
      if (imgRuns.length > 0) {
        result.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: 288, before: 100, after: 100 },
            children: imgRuns,
          })
        );
      }
      return;
    }

    if (isInlineMathElement(el)) {
      const mathRuns = parseInlineContent(el, {}, options);
      if (mathRuns.length > 0) {
        const isBlockMath =
          el.getAttribute('data-block') === '1' ||
          el.getAttribute('display') === 'true' ||
          el.classList.contains('katex-display') ||
          el.classList.contains('math-display');
        result.push(
          new Paragraph({
            alignment: isBlockMath ? AlignmentType.CENTER : AlignmentType.LEFT,
            spacing: { line: 288, after: 80 },
            children: mathRuns,
          })
        );
      }
      return;
    }

    // 0. Page Breaks
    const isExplicitDivider =
      (el.classList.contains('page-break') || 
       el.classList.contains('docx-page-break') ||
       el.getAttribute('data-page-break') === 'true' ||
       el.style.pageBreakBefore === 'always' || 
       el.style.pageBreakAfter === 'always' || 
       el.style.breakBefore === 'page' || 
       el.style.breakAfter === 'page') &&
      !el.textContent?.trim() &&
      el.children.length === 0;

    if (isExplicitDivider) {
      result.push(
        new Paragraph({
          children: [new PageBreak()],
        })
      );
      return;
    }

    // Element has page-break-before style but contains child content (e.g. export-solution-block):
    // Insert a PageBreak into docx first, then CONTINUE processing the element and all its children!
    if (
      el.style.pageBreakBefore === 'always' || 
      el.style.breakBefore === 'page' ||
      el.classList.contains('page-break-before')
    ) {
      result.push(
        new Paragraph({
          children: [new PageBreak()],
        })
      );
    }

    // 0.5. Structured A4 Worksheet Header Box (render as crisp 4-col grid bordered Word Table)
    if (el.hasAttribute('data-docx-worksheet-header')) {
      const department = sanitizeUtf8ForDocx(el.getAttribute('data-department') || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO');
      const school = sanitizeUtf8ForDocx(el.getAttribute('data-school') || 'TRƯỜNG THPT: ................................................');
      const subjectGroup = sanitizeUtf8ForDocx(el.getAttribute('data-subject-group') || 'TỔ CHUYÊN MÔN: TOÁN - TIN HỌC');
      const teacher = sanitizeUtf8ForDocx(el.getAttribute('data-teacher') || 'Giáo viên: ................................................');
      const title = sanitizeUtf8ForDocx(el.getAttribute('data-title') || 'PHIẾU HỌC TẬP');
      const lesson = sanitizeUtf8ForDocx(el.getAttribute('data-lesson') || '');
      const meta = sanitizeUtf8ForDocx(el.getAttribute('data-meta') || '');

      if (options.noTables) {
        const headerParas: Paragraph[] = [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: 240, after: 30 },
            children: [new TextRun({ text: `${department} — ${school}`, bold: true, font: 'Times New Roman', size: 22 })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: 240, after: 60 },
            children: [new TextRun({ text: `${subjectGroup} | ${teacher}`, italics: true, font: 'Times New Roman', size: 21 })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { line: 260, before: 40, after: 40 },
            children: [new TextRun({ text: title.toUpperCase(), bold: true, font: 'Times New Roman', size: 28 })],
          }),
        ];
        if (lesson) {
          headerParas.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: 240, after: 40 },
              children: parseTextWithMath(lesson, { bold: true, size: 23 }, options),
            })
          );
        }
        if (meta) {
          headerParas.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: 240, after: 60 },
              children: parseTextWithMath(meta, { italics: true, size: 21 }, options),
            })
          );
        }
        headerParas.push(
          new Paragraph({
            spacing: { line: 260, before: 40, after: 120 },
            children: [
              new TextRun({
                text: 'Họ và tên học sinh: .........................................................   Lớp: ................   Ngày: ..../..../202...',
                italics: true,
                font: 'Times New Roman',
                size: 22,
              }),
            ],
          })
        );
        result.push(...headerParas);
        if (options.fullWidthHeaderCountRef && result.length > 0) {
          options.fullWidthHeaderCountRef.count = result.length;
        }
        return;
      }

      const noBorderSide = { style: BorderStyle.NONE, size: 0, color: 'auto' };
      const boxOuter = options.hideTableBorders ? noBorderSide : { style: BorderStyle.SINGLE, size: 12, color: '1E293B' };
      const boxInner = options.hideTableBorders ? noBorderSide : { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' };
      const boxDashed = options.hideTableBorders ? noBorderSide : { style: BorderStyle.DOTTED, size: 6, color: '64748B' };

      const headerTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: options.isTwoColumn ? [2693, 2693, 2693, 2693] : [2338, 2339, 2339, 2339],
        borders: {
          top: boxOuter,
          bottom: boxOuter,
          left: boxOuter,
          right: boxOuter,
          insideHorizontal: boxInner,
          insideVertical: boxInner,
        },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 2,
                width: { size: 50, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 100, bottom: 100, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 240, after: 30 },
                    children: [new TextRun({ text: department.toUpperCase(), bold: true, font: 'Times New Roman', size: 21, color: '334155' })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 240, after: 30 },
                    children: [new TextRun({ text: school.toUpperCase(), bold: true, font: 'Times New Roman', size: 23, color: '0F172A' })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 240, after: 30 },
                    children: [new TextRun({ text: subjectGroup.toUpperCase(), bold: true, font: 'Times New Roman', size: 20, color: '475569' })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 240, after: 0 },
                    children: [new TextRun({ text: teacher, bold: true, font: 'Times New Roman', size: 21, color: '1E293B' })],
                  }),
                ],
              }),
              new TableCell({
                columnSpan: 2,
                width: { size: 50, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 100, bottom: 100, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 260, after: 40 },
                    children: [new TextRun({ text: title.toUpperCase(), bold: true, font: 'Times New Roman', size: 26, color: '0F172A' })],
                  }),
                  ...(lesson
                    ? [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          spacing: { line: 260, after: 40 },
                          children: [new TextRun({ text: lesson.toUpperCase(), bold: true, font: 'Times New Roman', size: 22, color: '065F46' })],
                        }),
                      ]
                    : []),
                  ...(meta
                    ? [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          spacing: { line: 240, after: 0 },
                          children: [new TextRun({ text: meta, font: 'Times New Roman', size: 20, color: '475569' })],
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 4,
                width: { size: 100, type: WidthType.PERCENTAGE },
                margins: { top: 90, bottom: 90, left: 120, right: 120 },
                borders: {
                  top: boxInner,
                  bottom: boxDashed,
                  left: boxOuter,
                  right: boxOuter,
                },
                children: [
                  new Paragraph({
                    spacing: { line: 260, after: 0 },
                    children: [
                      new TextRun({ text: 'Họ và tên học sinh: ', bold: true, font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: '...............................................   ', font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: 'Lớp: ', bold: true, font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: '..............   ', font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: 'STT: ', bold: true, font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: '......   ', font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: 'Ngày nộp: ', bold: true, font: 'Times New Roman', size: 22 }),
                      new TextRun({ text: '....../....../202...', font: 'Times New Roman', size: 22 }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 1,
                width: { size: 25, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.CENTER,
                shading: { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' },
                margins: { top: 90, bottom: 90, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 240, after: 40 },
                    children: [new TextRun({ text: 'ĐIỂM SỐ', bold: true, font: 'Times New Roman', size: 21, color: '334155' })],
                  }),
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { line: 260, after: 0 },
                    children: [new TextRun({ text: '......... / 10', bold: true, italics: true, font: 'Times New Roman', size: 26, color: '64748B' })],
                  }),
                ],
              }),
              new TableCell({
                columnSpan: 3,
                width: { size: 75, type: WidthType.PERCENTAGE },
                margins: { top: 90, bottom: 90, left: 140, right: 140 },
                children: [
                  new Paragraph({
                    spacing: { line: 240, after: 120 },
                    children: [new TextRun({ text: 'Lời phê & Nhận xét của Thầy / Cô:', bold: true, font: 'Times New Roman', size: 21, color: '1E293B' })],
                  }),
                  new Paragraph({
                    spacing: { line: 240, after: 160 },
                    border: { bottom: { style: BorderStyle.DOTTED, size: 6, color: '94A3B8' } },
                    children: [new TextRun({ text: ' ', font: 'Times New Roman', size: 20 })],
                  }),
                  new Paragraph({
                    spacing: { line: 240, after: 20 },
                    border: { bottom: { style: BorderStyle.DOTTED, size: 6, color: '94A3B8' } },
                    children: [new TextRun({ text: ' ', font: 'Times New Roman', size: 20 })],
                  }),
                ],
              }),
            ],
          }),
        ],
      });

      const isAtVeryTop = result.length === 0;
      result.push(headerTable);
      result.push(new Paragraph({ spacing: { after: options.isTwoColumn ? 60 : 120 }, children: [] }));
      if (options.isTwoColumn && isAtVeryTop && options.fullWidthHeaderCountRef) {
        options.fullWidthHeaderCountRef.count = result.length;
      }
      return;
    }

    // 0.6. 2-Column Infographic Grid (render side by side as a 50/50 Word Table, or unwrap linearly in native 2-column paper-saving mode)
    if (el.hasAttribute('data-docx-2col-grid')) {
      const colEls = Array.from(el.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
      if (colEls.length >= 2) {
        const willRenderAsTable = !(options.isTwoColumn || options.noTables);
        const gridChildOptions: ExportOptions = willRenderAsTable ? { ...options, inTableCell: true } : options;
        const leftChildren = await parseDomToDocxChildren(colEls[0], gridChildOptions);
        const rightChildren = await parseDomToDocxChildren(colEls[1], gridChildOptions);
        if (!willRenderAsTable) {
          result.push(...leftChildren, ...rightChildren);
          return;
        }
        const gridBorder = options.hideTableBorders
          ? { style: BorderStyle.NONE, size: 0, color: 'auto' }
          : { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' };
        result.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            columnWidths: [4677, 4678],
            borders: {
              top: gridBorder,
              bottom: gridBorder,
              left: gridBorder,
              right: gridBorder,
              insideHorizontal: gridBorder,
              insideVertical: gridBorder,
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    borders: options.hideTableBorders ? INVISIBLE_BORDER : undefined,
                    margins: { top: 120, bottom: 120, left: 140, right: 140 },
                    children: (leftChildren.length > 0 ? leftChildren : [new Paragraph({ children: [] })]) as (Paragraph | Table)[],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    borders: options.hideTableBorders ? INVISIBLE_BORDER : undefined,
                    margins: { top: 120, bottom: 120, left: 140, right: 140 },
                    children: (rightChildren.length > 0 ? rightChildren : [new Paragraph({ children: [] })]) as (Paragraph | Table)[],
                  }),
                ],
              }),
            ],
          })
        );
        result.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
        return;
      }
    }

    // 0.7. Worksheet Dotted Answer Lines (.worksheet-dotted-lines / data-docx-dotted-lines)
    if (el.hasAttribute('data-docx-dotted-lines') || el.classList.contains('worksheet-dotted-lines')) {
      const attrCount = parseInt(el.getAttribute('data-docx-dotted-lines') || '0', 10);
      const childLines = el.querySelectorAll('.worksheet-dotted-line').length;
      const lineCount = Math.max(1, Math.min(20, attrCount || childLines || 3));
      const label = el.getAttribute('data-label')?.trim();
      if (label) {
        result.push(
          new Paragraph({
            spacing: { line: 260, before: 60, after: 40 },
            children: [
              new TextRun({ text: label, bold: true, italics: true, font: 'Times New Roman', size: 22, color: '475569' }),
            ],
          })
        );
      }
      for (let i = 0; i < lineCount; i++) {
        result.push(
          new Paragraph({
            spacing: {
              line: 340,
              before: i === 0 && !label ? 40 : 0,
              after: i === lineCount - 1 ? 100 : 80,
            },
            border: {
              bottom: { style: BorderStyle.DOTTED, size: 6, color: '64748B' },
            },
            children: [new TextRun({ text: ' ', font: 'Times New Roman', size: 22 })],
          })
        );
      }
      return;
    }

    // 1. Headings
    if (/^H[1-6]$/.test(tagName)) {
      const headingRaw = stripInternalTags(getNodeLatexOrText(el)).trim();
      if (!headingRaw || (headingRaw.length < 6 && /^[\\\/.,:;?!\s]+$/.test(headingRaw))) return;
      const level = parseInt(tagName[1], 10);
      const isH1 = level === 1;
      const isH2 = level === 2;
      const isCenteredHeading =
        isH1 ||
        EXAM_END_MARKER_RE.test(headingRaw) ||
        /\btext-center\b/.test(el.className || '') ||
        /text-align\s*:\s*center/i.test(el.getAttribute('style') || '');
      const size = isH1 ? 28 : isH2 ? 26 : 24;
      const runs = parseInlineContent(el, { bold: true, size }, options);

      result.push(
        new Paragraph({
          spacing: { line: 288, before: isH1 ? 180 : 120, after: 80 },
          alignment: isCenteredHeading ? AlignmentType.CENTER : AlignmentType.LEFT,
          children: runs,
        })
      );
      return;
    }

    // 2. Question blocks (.question-block)
    if (el.classList.contains('question-block')) {
      // Find question prompt and any options/tf inside
      const children = Array.from(el.children);
      for (const child of children) {
        await processNode(child);
      }
      return;
    }

    // 3. Tables
    if (tagName === 'TABLE') {
      const className = el.className || '';
      const style = el.getAttribute('style') || '';

      // Check if it's an options table
      if (className.includes('options-table')) {
        const cells = Array.from(el.querySelectorAll('td'));
        if (cells.length >= 2) {
          const optsList = cells.map((td, idx) => {
            const label = ['A.', 'B.', 'C.', 'D.'][idx] || `${String.fromCharCode(65 + idx)}.`;
            return { label, node: td };
          });
          result.push(...buildChoiceBlocks(optsList, options));
          return;
        }
      }

      // Check if it's a True/False table
      if (className.includes('tf-table')) {
        const rows = Array.from(el.querySelectorAll('tr'));
        const stmts: { label: string; node?: Node }[] = [];
        rows.forEach((tr, idx) => {
          const tds = Array.from(tr.querySelectorAll('td'));
          const label = ['a)', 'b)', 'c)', 'd)'][idx] || `${String.fromCharCode(97 + idx)})`;
          if (tds.length >= 2) {
            stmts.push({ label, node: tds[1] });
          } else if (tds.length === 1) {
            stmts.push({ label, node: tds[0] });
          }
        });
        if (stmts.length > 0) {
          result.push(...buildTrueFalseParagraphs(stmts, options));
          return;
        }
      }

      // Flatten all general HTML tables into clean editable paragraphs when noTables is true
      if (options.noTables) {
        const trElements = Array.from(el.querySelectorAll('tr'));
        for (const tr of trElements) {
          const cells = Array.from(tr.querySelectorAll(':scope > th, :scope > td')) as HTMLElement[];
          if (cells.length === 0) continue;
          const isHeaderRow = cells.every((c) => c.tagName.toUpperCase() === 'TH');
          const hasComplexCell = cells.some((c) => c.querySelector('img, p, div, ul, ol, br'));
          if (!hasComplexCell) {
            const lineRuns: ParagraphChild[] = [];
            let nonEmptyCount = 0;
            for (const cell of cells) {
              const cellRuns = parseInlineContent(cell, { bold: isHeaderRow }, options);
              if (cellRuns.length > 0) {
                if (nonEmptyCount > 0) {
                  lineRuns.push(
                    new TextRun({
                      text: '   |   ',
                      font: 'Times New Roman',
                      size: activeDefaultFontSize,
                      color: '64748B',
                    })
                  );
                }
                lineRuns.push(...cellRuns);
                nonEmptyCount++;
              }
            }
            if (lineRuns.length > 0) {
              result.push(
                new Paragraph({
                  spacing: { line: activeDefaultLineSpacing, before: isHeaderRow ? 80 : 30, after: 50 },
                  children: lineRuns,
                })
              );
            }
          } else {
            for (const cell of cells) {
              const cellBlocks = await parseDomToDocxChildren(cell, options);
              result.push(...cellBlocks);
            }
          }
        }
        return;
      }

      // General Tables (Header table, Matrix, Candidate box, etc.)
      const isStructurallyBorderless =
        className.includes('borderless') ||
        style.includes('border: none') ||
        style.includes('border:none');
      const isBorderless = isStructurallyBorderless || Boolean(options.hideTableBorders);

      const borderConfig = isBorderless
        ? INVISIBLE_BORDER
        : {
            top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
            left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
            right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
          };

      try {
      const getDirectTableRows = (tblEl: HTMLElement): HTMLElement[] => {
        const directRows: HTMLElement[] = [];
        for (const child of Array.from(tblEl.children)) {
          const t = child.tagName.toUpperCase();
          if (t === 'TR') {
            directRows.push(child as HTMLElement);
          } else if (t === 'THEAD' || t === 'TBODY' || t === 'TFOOT') {
            for (const sub of Array.from(child.children)) {
              if (sub.tagName.toUpperCase() === 'TR') {
                directRows.push(sub as HTMLElement);
              }
            }
          }
        }
        return directRows.length > 0 ? directRows : Array.from(tblEl.querySelectorAll('tr'));
      };

      const trElements = getDirectTableRows(el);
      if (trElements.length === 0) return;

      const numRows = trElements.length;
      interface GridCell {
        cellEl: HTMLElement;
        isOrigin: boolean;
        originR: number;
        originC: number;
        rowSpan: number;
        colSpan: number;
        isContinue: boolean;
      }
      const grid: (GridCell | null)[][] = Array.from({ length: numRows }, () => []);

      const getRowDirectCells = (tr: HTMLElement): HTMLElement[] => {
        const directCells = Array.from(tr.children).filter(
          (ch) => ch.tagName.toUpperCase() === 'TH' || ch.tagName.toUpperCase() === 'TD'
        ) as HTMLElement[];
        return directCells.length > 0 ? directCells : (Array.from(tr.querySelectorAll('th, td')) as HTMLElement[]);
      };

      const getRowOwnColSpan = (cells: HTMLElement[]): number =>
        cells.reduce((sum, cell) => {
          const raw = parseInt(cell.getAttribute('colspan') || '1', 10);
          return sum + (Number.isFinite(raw) && raw >= 1 ? Math.min(50, raw) : 1);
        }, 0);

      // Determine authoritative expected column count from <colgroup> / <thead> / row-0 <th> or max row own colspan
      const cgCols = Array.from(el.querySelectorAll(':scope > colgroup > col, :scope > col')).reduce((sum, colEl) => {
        const rawSpan = parseInt(colEl.getAttribute('span') || '1', 10);
        return sum + (Number.isFinite(rawSpan) && rawSpan >= 1 ? rawSpan : 1);
      }, 0);
      const firstRowCells = getRowDirectCells(trElements[0]);
      const firstRowIsHeader =
        trElements[0].parentElement?.tagName.toUpperCase() === 'THEAD' ||
        (firstRowCells.length > 0 && firstRowCells.every((c) => c.tagName.toUpperCase() === 'TH'));
      const headerRowCols = firstRowIsHeader ? getRowOwnColSpan(firstRowCells) : 0;
      const maxOwnRowCols = trElements.reduce((m, tr) => Math.max(m, getRowOwnColSpan(getRowDirectCells(tr))), 0);
      const expectedCols = Math.max(
        1,
        headerRowCols >= 2 ? headerRowCols : cgCols >= 2 ? cgCols : maxOwnRowCols
      );

      let maxCols = 0;
      for (let r = 0; r < numRows; r++) {
        const tr = trElements[r];
        const cells = getRowDirectCells(tr);
        const rowOwnCols = getRowOwnColSpan(cells);

        // Collect active vertical spans occupying row r from earlier rows
        const activeSpansAtR = new Map<string, { originR: number; originC: number; colSpan: number }>();
        for (let cc = 0; cc < (grid[r]?.length || 0); cc++) {
          const existing = grid[r][cc];
          if (existing && existing.isContinue) {
            const key = `${existing.originR}:${existing.originC}`;
            if (!activeSpansAtR.has(key)) {
              activeSpansAtR.set(key, {
                originR: existing.originR,
                originC: existing.originC,
                colSpan: existing.colSpan,
              });
            }
          }
        }

        let occupiedCount = Array.from(activeSpansAtR.values()).reduce((acc, s) => acc + s.colSpan, 0);

        // Guard against over-counted rowspan spilling into full/overflowing rows
        if (activeSpansAtR.size > 0 && (rowOwnCols >= expectedCols || occupiedCount + rowOwnCols > expectedCols)) {
          const firstCellText = (cells[0]?.textContent || '').replace(/\s+/g, ' ').trim();
          const startsNewColZero =
            cells.length > 0 &&
            (cells[0].tagName.toUpperCase() === 'TH' ||
              /^(?:câu|bài|phần|chương|mục|tt|stt|hoạt\s*động|bước|tiết)\s*(?:\d+|[IVXLCDM]+)\b/i.test(firstCellText));

          const spansToCheck = Array.from(activeSpansAtR.values()).sort((a, b) =>
            rowOwnCols >= expectedCols || startsNewColZero ? a.originC - b.originC : b.originC - a.originC
          );

          for (const span of spansToCheck) {
            if (rowOwnCols < expectedCols && occupiedCount + rowOwnCols <= expectedCols) break;
            const newRowSpan = Math.max(1, r - span.originR);
            for (let rr = span.originR; rr < r; rr++) {
              for (let cc = span.originC; cc < span.originC + span.colSpan; cc++) {
                if (grid[rr][cc]) grid[rr][cc]!.rowSpan = newRowSpan;
              }
            }
            for (let rr = r; rr < numRows; rr++) {
              for (let cc = span.originC; cc < span.originC + span.colSpan; cc++) {
                const cellAt = grid[rr][cc];
                if (cellAt && cellAt.originR === span.originR && cellAt.originC === span.originC) {
                  grid[rr][cc] = null;
                }
              }
            }
            occupiedCount -= span.colSpan;
          }
        }

        let c = 0;
        for (const cellEl of cells) {
          while (grid[r][c]) {
            c++;
          }
          const rawColSpan = parseInt(cellEl.getAttribute('colspan') || '1', 10);
          const rawRowSpan = parseInt(cellEl.getAttribute('rowspan') || '1', 10);
          const colSpan = Number.isFinite(rawColSpan) && rawColSpan >= 1 ? Math.min(expectedCols, rawColSpan) : 1;
          const rowSpan = Number.isFinite(rawRowSpan) && rawRowSpan >= 1 ? Math.min(numRows - r, rawRowSpan) : 1;

          for (let rr = r; rr < r + rowSpan && rr < numRows; rr++) {
            for (let cc = c; cc < c + colSpan; cc++) {
              grid[rr][cc] = {
                cellEl,
                isOrigin: rr === r && cc === c,
                originR: r,
                originC: c,
                rowSpan,
                colSpan,
                isContinue: rr > r,
              };
            }
          }
          c += colSpan;
          if (c > maxCols) maxCols = c;
        }
      }
      maxCols = Math.max(1, maxCols);

      const parseCssColorToHex = (rawColor?: string | null): string | undefined => {
        if (!rawColor) return undefined;
        const c = rawColor.trim().toLowerCase();
        if (!c || c === 'transparent' || c === 'none' || c === 'inherit' || c === 'initial' || c === 'white' || c === '#fff' || c === '#ffffff') {
          return undefined;
        }
        const hex6 = c.match(/^#([0-9a-f]{6})$/i);
        if (hex6) return hex6[1].toUpperCase();
        const hex3 = c.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
        if (hex3) return `${hex3[1]}${hex3[1]}${hex3[2]}${hex3[2]}${hex3[3]}${hex3[3]}`.toUpperCase();
        const rgb = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i);
        if (rgb) {
          const alpha = rgb[4] !== undefined ? parseFloat(rgb[4]) : 1;
          if (alpha <= 0.05) return undefined;
          const rVal = Math.min(255, Math.max(0, parseInt(rgb[1], 10)));
          const gVal = Math.min(255, Math.max(0, parseInt(rgb[2], 10)));
          const bVal = Math.min(255, Math.max(0, parseInt(rgb[3], 10)));
          if (rVal >= 252 && gVal >= 252 && bVal >= 252) return undefined;
          return [rVal, gVal, bVal].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
        }
        return undefined;
      };

      const resolveCellBorders = (cellStyleStr: string, cellCls: string) => {
        if (isBorderless || cellCls.includes('borderless') || /(?:^|;)\s*border\s*:\s*(?:none|0)\b/i.test(cellStyleStr)) {
          return INVISIBLE_BORDER;
        }
        const noneSide = { style: BorderStyle.NONE, size: 0, color: 'auto' };
        const solidSide = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
        return {
          top: /border-top\s*:\s*(?:none|0)\b/i.test(cellStyleStr) ? noneSide : solidSide,
          bottom: /border-bottom\s*:\s*(?:none|0)\b/i.test(cellStyleStr) ? noneSide : solidSide,
          left: /border-left\s*:\s*(?:none|0)\b/i.test(cellStyleStr) ? noneSide : solidSide,
          right: /border-right\s*:\s*(?:none|0)\b/i.test(cellStyleStr) ? noneSide : solidSide,
        };
      };

      const resolveCellAlignment = (cellEl: HTMLElement, isDense: boolean, textLen: number) => {
        const cellStyle = cellEl.getAttribute('style') || '';
        const alignAttr = (cellEl.getAttribute('align') || '').trim().toLowerCase();
        const cellClass = cellEl.className || '';
        if (/text-align\s*:\s*center/i.test(cellStyle) || alignAttr === 'center' || cellClass.includes('text-center')) {
          return AlignmentType.CENTER;
        }
        if (/text-align\s*:\s*right/i.test(cellStyle) || alignAttr === 'right' || cellClass.includes('text-right')) {
          return AlignmentType.RIGHT;
        }
        if (/text-align\s*:\s*justify/i.test(cellStyle) || alignAttr === 'justify' || cellClass.includes('text-justify')) {
          return AlignmentType.JUSTIFIED;
        }
        if (/text-align\s*:\s*left/i.test(cellStyle) || alignAttr === 'left' || cellClass.includes('text-left')) {
          return AlignmentType.LEFT;
        }
        if (cellEl.tagName.toUpperCase() === 'TH' || (isDense && textLen <= 15)) {
          return AlignmentType.CENTER;
        }
        return AlignmentType.LEFT;
      };

      const resolveCellVerticalAlign = (cellEl: HTMLElement, rowSpan: number, hasMultiLine: boolean) => {
        const cellStyle = cellEl.getAttribute('style') || '';
        const valignAttr = (cellEl.getAttribute('valign') || '').trim().toLowerCase();
        const cellClass = cellEl.className || '';
        if (/vertical-align\s*:\s*top/i.test(cellStyle) || valignAttr === 'top' || cellClass.includes('align-top')) {
          return VerticalAlign.TOP;
        }
        if (/vertical-align\s*:\s*bottom/i.test(cellStyle) || valignAttr === 'bottom' || cellClass.includes('align-bottom')) {
          return VerticalAlign.BOTTOM;
        }
        if (/vertical-align\s*:\s*middle/i.test(cellStyle) || valignAttr === 'middle' || cellClass.includes('align-middle')) {
          return VerticalAlign.CENTER;
        }
        if (cellEl.tagName.toUpperCase() === 'TH' || rowSpan > 1 || !hasMultiLine) {
          return VerticalAlign.CENTER;
        }
        return VerticalAlign.TOP;
      };

      const rows: TableRow[] = [];
      const isDenseTable = maxCols >= 8;
      const isTwoColTopHeader = Boolean(
        options.isTwoColumn &&
          isStructurallyBorderless &&
          result.length === 0 &&
          options.fullWidthHeaderCountRef &&
          options.fullWidthHeaderCountRef.count === 0
      );
      const isTwoColBodyTable = Boolean(options.isTwoColumn && !isTwoColTopHeader);
      // Exact usable page width in DXA (A4 Portrait 210mm - 25mm left - 20mm right = 165mm ≈ 9354 DXA;
      // 2-col column usable width = (11906 - 1134 - 454)/2 = 5159 DXA -> use 4960 DXA to prevent any overflow)
      const tableTotalWidthDxa = isTwoColBodyTable ? 4960 : 9354;
      const minColWidthDxa = isTwoColBodyTable ? 180 : 240;
      const twoColFontSize = maxCols >= 6 ? 15 : maxCols >= 4 ? 17 : maxCols >= 3 ? 18 : 19;

      // Build exact per-column weight array (Priority: <colgroup>/<col> -> explicit cell widths -> specialized/content-proportional weights)
      const colWeightsRaw: Array<number | null> = new Array(maxCols).fill(null);

      // 1. Read explicit <colgroup><col style="width: ...%" /></colgroup>
      const directColEls: HTMLElement[] = [];
      for (const child of Array.from(el.children)) {
        const ct = child.tagName.toUpperCase();
        if (ct === 'COLGROUP') {
          for (const colChild of Array.from(child.children)) {
            if (colChild.tagName.toUpperCase() === 'COL') directColEls.push(colChild as HTMLElement);
          }
        } else if (ct === 'COL') {
          directColEls.push(child as HTMLElement);
        }
      }
      if (directColEls.length > 0) {
        let colIdx = 0;
        for (const colEl of directColEls) {
          const spanAttr = parseInt(colEl.getAttribute('span') || '1', 10);
          const span = Number.isFinite(spanAttr) && spanAttr >= 1 ? spanAttr : 1;
          const colStyle = colEl.getAttribute('style') || '';
          const colWAttr = colEl.getAttribute('width') || '';
          const pctM = colStyle.match(/(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)%/i) || colWAttr.match(/^(\d+(?:\.\d+)?)%$/);
          const wVal = pctM ? parseFloat(pctM[1]) : null;
          for (let s = 0; s < span && colIdx < maxCols; s++, colIdx++) {
            if (wVal && wVal > 0) colWeightsRaw[colIdx] = wVal;
          }
        }
      }

      // 2. Fill missing explicit widths from colSpan === 1 cell style/width attributes
      for (let r = 0; r < numRows; r++) {
        for (let c = 0; c < maxCols; c++) {
          if (colWeightsRaw[c] !== null) continue;
          const cellInfo = grid[r][c];
          if (!cellInfo || !cellInfo.isOrigin || cellInfo.colSpan !== 1) continue;
          const st = cellInfo.cellEl.getAttribute('style') || '';
          const wAttr = cellInfo.cellEl.getAttribute('width') || '';
          const pctM = st.match(/(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)%/i) || wAttr.match(/^(\d+(?:\.\d+)?)%$/);
          if (pctM) {
            const val = parseFloat(pctM[1]);
            if (val > 0 && val <= 100) colWeightsRaw[c] = val;
          }
        }
      }

      // 3. Compute final normalized column weights summing to 100
      let finalColWeights: number[] = [];
      const explicitCount = colWeightsRaw.filter((v) => v !== null && v > 0).length;
      if (explicitCount > 0) {
        const knownSum = colWeightsRaw.reduce<number>((acc, v) => acc + (v && v > 0 ? v : 0), 0);
        const missingCount = maxCols - explicitCount;
        const fallbackEach = missingCount > 0 ? Math.max(4, (100 - knownSum) / missingCount) : 0;
        const rawFilled = colWeightsRaw.map((v) => (v && v > 0 ? v : fallbackEach));
        const totalSum = rawFilled.reduce((a, b) => a + b, 0) || 100;
        finalColWeights = rawFilled.map((v) => (v / totalSum) * 100);
      } else if (maxCols >= 18) {
        const vWeights = [4, 16, 16, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 3.6, 4.6, 4.6, 4.6, 7];
        const filled = Array.from({ length: maxCols }, (_, idx) => vWeights[idx] ?? 4);
        const s = filled.reduce((a, b) => a + b, 0);
        finalColWeights = filled.map((v) => (v / s) * 100);
      } else if (maxCols >= 9 && maxCols <= 15) {
        const col0MaxLen = Array.from({ length: numRows }, (_, r) => ((grid[r][0]?.cellEl?.textContent || '').trim().length)).reduce((a, b) => Math.max(a, b), 0);
        if (col0MaxLen <= 14) {
          const rest = 88 / (maxCols - 1);
          finalColWeights = Array.from({ length: maxCols }, (_, idx) => (idx === 0 ? 12 : rest));
        } else {
          finalColWeights = new Array(maxCols).fill(100 / maxCols);
        }
      } else if (isStructurallyBorderless && maxCols === 2) {
        finalColWeights = [45, 55];
      } else {
        // Content-proportional column sizing: narrow columns (STT, Điểm, Câu) stay crisp while content columns get generous room
        const colScores = new Array(maxCols).fill(4);
        for (let r = 0; r < numRows; r++) {
          for (let c = 0; c < maxCols; c++) {
            const ci = grid[r][c];
            if (!ci || !ci.isOrigin || ci.colSpan !== 1) continue;
            const txt = (ci.cellEl.textContent || '').replace(/\s+/g, ' ').trim();
            const hasListOrBreak = Boolean(ci.cellEl.querySelector('br, ul, ol, p, img'));
            const score = Math.min(180, txt.length + (hasListOrBreak ? 24 : 0));
            if (score > colScores[c]) colScores[c] = score;
          }
        }
        // Soft square-root compression prevents a single huge cell from starving numeric columns
        const weighted = colScores.map((sc) => Math.max(2.6, Math.sqrt(Math.max(4, sc))));
        const wSum = weighted.reduce((a, b) => a + b, 0) || maxCols;
        const minPct = Math.min(8, Math.floor(60 / maxCols));
        const clamped = weighted.map((w) => Math.max(minPct, (w / wSum) * 100));
        const cSum = clamped.reduce((a, b) => a + b, 0) || 100;
        finalColWeights = clamped.map((w) => (w / cSum) * 100);
      }

      // Convert finalColWeights into exact integer DXA widths summing to tableTotalWidthDxa
      const colWidthsDxa = finalColWeights.map((pct) => Math.max(minColWidthDxa, Math.round((pct / 100) * tableTotalWidthDxa)));
      const dxaDiff = tableTotalWidthDxa - colWidthsDxa.reduce((a, b) => a + b, 0);
      if (dxaDiff !== 0 && colWidthsDxa.length > 0) {
        let widestIdx = 0;
        for (let i = 1; i < colWidthsDxa.length; i++) {
          if (colWidthsDxa[i] > colWidthsDxa[widestIdx]) widestIdx = i;
        }
        colWidthsDxa[widestIdx] = Math.max(minColWidthDxa, colWidthsDxa[widestIdx] + dxaDiff);
      }

      const getSpannedWidthDxa = (startCol: number, span: number): number => {
        let sum = 0;
        for (let k = startCol; k < startCol + span && k < colWidthsDxa.length; k++) {
          sum += colWidthsDxa[k];
        }
        return Math.max(minColWidthDxa, sum || Math.round((span / maxCols) * tableTotalWidthDxa));
      };

      for (let r = 0; r < numRows; r++) {
        if (r > 0 && r % 4 === 0) await yieldToMain();
        const rowCells: TableCell[] = [];
        const tr = trElements[r];
        const trStyle = tr.getAttribute('style') || '';
        const trBgHex = parseCssColorToHex(
          trStyle.match(/background(?:-color)?\s*:\s*([^;]+)/i)?.[1] || tr.getAttribute('bgcolor')
        );
        const directRowOrigins: HTMLElement[] = [];
        for (let cc = 0; cc < maxCols; cc++) {
          if (grid[r][cc]?.isOrigin) directRowOrigins.push(grid[r][cc]!.cellEl);
        }
        const isHeader =
          !isStructurallyBorderless &&
          (tr.closest('thead') !== null ||
            (directRowOrigins.length > 0 && directRowOrigins.every((cellNode) => cellNode.tagName.toUpperCase() === 'TH')));

        let rowMaxTextLen = 0;
        let c = 0;
        while (c < maxCols) {
          const cellInfo = grid[r][c];
          if (!cellInfo) {
            // Pad missing trailing grid slot so every Word row has aligned right border
            rowCells.push(
              new TableCell({
                width: { size: getSpannedWidthDxa(c, 1), type: WidthType.DXA },
                borders: borderConfig,
                children: [new Paragraph({})],
              })
            );
            c++;
            continue;
          }

          // In Word OOXML, a cell with columnSpan covers all colSpan columns in that row.
          // Skip columns that are part of the span horizontally.
          if (!cellInfo.isOrigin && !cellInfo.isContinue) {
            c++;
            continue;
          }
          if (cellInfo.isContinue && c > 0 && grid[r][c - 1]?.cellEl === cellInfo.cellEl) {
            c++;
            continue;
          }

          const { cellEl, rowSpan, colSpan, isContinue } = cellInfo;
          const cellWidthDxa = getSpannedWidthDxa(c, colSpan);
          const cellStyle = cellEl.getAttribute('style') || '';
          const cellClass = cellEl.className || '';
          const cellBorders = resolveCellBorders(cellStyle, cellClass);
          const isHeaderCell = cellEl.tagName.toUpperCase() === 'TH';
          const explicitCellBgHex =
            parseCssColorToHex(
              cellStyle.match(/background(?:-color)?\s*:\s*([^;]+)/i)?.[1] || cellEl.getAttribute('bgcolor')
            ) || trBgHex;
          const cellShading =
            !isBorderless && (explicitCellBgHex || isHeaderCell)
              ? { fill: explicitCellBgHex || 'EFF6FF', type: ShadingType.CLEAR }
              : undefined;

          if (isContinue) {
            rowCells.push(
              new TableCell({
                verticalMerge: VerticalMergeType.CONTINUE,
                columnSpan: colSpan > 1 ? colSpan : undefined,
                width: { size: cellWidthDxa, type: WidthType.DXA },
                borders: cellBorders,
                shading: cellShading,
                children: [new Paragraph({})],
              })
            );
          } else {
            const textContent = (cellEl.textContent || '').trim();
            if (textContent.length > rowMaxTextLen) rowMaxTextLen = textContent.length;
            const cellAlignment = resolveCellAlignment(cellEl, isDenseTable, textContent.length);
            const cellOptions: ExportOptions = { ...options, inTableCell: true };
            const cellBaseStyle: RunStyle = {
              bold: isHeaderCell ? true : undefined,
              size: isTwoColBodyTable
                ? twoColFontSize
                : isDenseTable
                ? (maxCols >= 15 ? 17 : (c === 0 ? 18 : 20))
                : activeDefaultFontSize,
              font: 'Times New Roman',
            };

            const applyDenseStyle = (runs: ParagraphChild[]) => {
              if (isDenseTable || isTwoColBodyTable) {
                const targetSize = isTwoColBodyTable
                  ? twoColFontSize
                  : (maxCols >= 15 ? 17 : (c === 0 ? 18 : 20));
                runs.forEach((run) => {
                  if (run instanceof ImageRun) return;
                  (run as any).options = {
                    ...(run as any).options,
                    size: targetSize,
                    font: 'Times New Roman',
                  };
                });
              }
            };

            const formatCellRuns = (elTarget: Element) => {
              const rawRuns = parseInlineContent(elTarget, isHeaderCell ? { bold: true } : {}, cellOptions);
              const runs = ensureTableCellInlineMathPadding(rawRuns, cellBaseStyle, cellOptions);
              applyDenseStyle(runs);
              return runs;
            };

            const cellParagraphs: Paragraph[] = [];
            const cellHasImg = !!cellEl.querySelector('img');
            const cellChildren = Array.from(cellEl.children);
            const hasBlockChildren = cellChildren.some((ch) => /^(DIV|P|H[1-6]|BR|UL|OL)$/i.test(ch.tagName));

            if (cellHasImg || hasBlockChildren) {
              // Duyệt đầy đủ childNodes (bao gồm <br/>, <p>, <div>, <ul>/<ol>/<li>, <img>) để giữ nguyên 100% bố cục trong ô bảng
              let inlineBuf: Node[] = [];
              const flushInlineBuf = () => {
                if (inlineBuf.length === 0) return;
                const rawRuns = parseInlineChildSequence(inlineBuf, isHeaderCell ? { bold: true } : {}, cellOptions);
                inlineBuf = [];
                const runs = ensureTableCellInlineMathPadding(rawRuns, cellBaseStyle, cellOptions);
                applyDenseStyle(runs);
                if (runs.length > 0) {
                  cellParagraphs.push(
                    new Paragraph({
                      spacing: { line: isDenseTable ? 220 : 276, after: isDenseTable ? 10 : 40 },
                      alignment: cellAlignment,
                      children: runs,
                    })
                  );
                }
              };

              const emitCellNode = (cn: Node) => {
                if (cn.nodeType === Node.ELEMENT_NODE) {
                  const cnEl = cn as HTMLElement;
                  const cnTag = cnEl.tagName.toUpperCase();
                  if (cnTag === 'BR') {
                    flushInlineBuf();
                    return;
                  }
                  if (cnTag === 'IMG') {
                    flushInlineBuf();
                    const imgRuns = parseInlineContent(cnEl, {}, cellOptions);
                    if (imgRuns.length > 0) {
                      cellParagraphs.push(
                        new Paragraph({
                          spacing: { line: 288, before: 60, after: 60 },
                          alignment: AlignmentType.CENTER,
                          children: imgRuns,
                        })
                      );
                    }
                    return;
                  }
                  if (cnTag === 'UL' || cnTag === 'OL') {
                    flushInlineBuf();
                    const listItems = Array.from(cnEl.children).filter((li) => li.tagName.toUpperCase() === 'LI');
                    listItems.forEach((li, liIdx) => {
                      const prefixTxt = cnTag === 'OL' ? `${liIdx + 1}. ` : '• ';
                      const liRuns = parseInlineContent(li, isHeaderCell ? { bold: true } : {}, cellOptions);
                      applyDenseStyle(liRuns);
                      const bulletRun = new TextRun({
                        text: prefixTxt,
                        font: 'Times New Roman',
                        size: isDenseTable ? (maxCols >= 15 ? 17 : 20) : activeDefaultFontSize,
                        bold: isHeaderCell,
                      });
                      cellParagraphs.push(
                        new Paragraph({
                          spacing: { line: isDenseTable ? 220 : 276, after: isDenseTable ? 10 : 35 },
                          indent: { left: 220, hanging: 160 },
                          alignment: cellAlignment === AlignmentType.CENTER ? AlignmentType.LEFT : cellAlignment,
                          children: [bulletRun, ...liRuns],
                        })
                      );
                    });
                    return;
                  }
                  if (/^(DIV|P|H[1-6])$/.test(cnTag)) {
                    flushInlineBuf();
                    const nestedImgs = Array.from(cnEl.querySelectorAll('img'));
                    if (nestedImgs.length > 0) {
                      const textOnlyClone = cnEl.cloneNode(true) as HTMLElement;
                      textOnlyClone.querySelectorAll('img').forEach(im => im.remove());
                      const rawTxtRuns = parseInlineContent(textOnlyClone, isHeaderCell ? { bold: true } : {}, cellOptions);
                      const txtRuns = ensureTableCellInlineMathPadding(rawTxtRuns, cellBaseStyle, cellOptions);
                      applyDenseStyle(txtRuns);
                      if (txtRuns.length > 0) {
                        cellParagraphs.push(
                          new Paragraph({
                            spacing: { line: isDenseTable ? 220 : 276, after: isDenseTable ? 10 : 40 },
                            alignment: cellAlignment,
                            children: txtRuns,
                          })
                        );
                      }
                      for (const imgEl of nestedImgs) {
                        const imgRuns = parseInlineContent(imgEl, {}, cellOptions);
                        if (imgRuns.length > 0) {
                          cellParagraphs.push(
                            new Paragraph({
                              spacing: { line: 288, before: 60, after: 60 },
                              alignment: AlignmentType.CENTER,
                              children: imgRuns,
                            })
                          );
                        }
                      }
                    } else {
                      const runs = formatCellRuns(cnEl);
                      if (runs.length > 0) {
                        cellParagraphs.push(
                          new Paragraph({
                            spacing: { line: isDenseTable ? 220 : 288, after: isDenseTable ? 10 : 40 },
                            alignment: cellAlignment,
                            children: runs,
                          })
                        );
                      }
                    }
                    return;
                  }
                }
                inlineBuf.push(cn);
              };

              for (const cn of Array.from(cellEl.childNodes)) {
                emitCellNode(cn);
              }
              flushInlineBuf();
            } else {
              const runs = formatCellRuns(cellEl);
              cellParagraphs.push(
                new Paragraph({
                  spacing: { line: isDenseTable ? 220 : 288, after: isDenseTable ? 10 : 40 },
                  alignment: cellAlignment,
                  children: runs,
                })
              );
            }

            const cellVerticalAlign = resolveCellVerticalAlign(cellEl, rowSpan, cellParagraphs.length > 1 || hasBlockChildren);

            rowCells.push(
              new TableCell({
                verticalMerge: rowSpan > 1 ? VerticalMergeType.RESTART : undefined,
                columnSpan: colSpan > 1 ? colSpan : undefined,
                verticalAlign: cellVerticalAlign,
                width: { size: cellWidthDxa, type: WidthType.DXA },
                borders: cellBorders,
                shading: cellShading,
                margins: isDenseTable || isTwoColBodyTable
                  ? { top: 30, bottom: 30, left: (c === 0 ? 25 : 32), right: (c === 0 ? 25 : 32) }
                  : isBorderless
                  ? { top: 40, bottom: 40, left: 60, right: 60 }
                  : { top: 80, bottom: 80, left: 100, right: 100 },
                children: cellParagraphs.length > 0 ? cellParagraphs : [new Paragraph({})],
              })
            );
          }

          c += colSpan;
        }

        if (rowCells.length > 0) {
          rows.push(
            new TableRow({
              tableHeader: isHeader,
              cantSplit: rowMaxTextLen < 420,
              children: rowCells,
            })
          );
        }
      }

      if (rows.length > 0) {
        result.push(
          new Table({
            width: { size: tableTotalWidthDxa, type: WidthType.DXA },
            columnWidths: colWidthsDxa,
            layout: TableLayoutType.FIXED,
            borders: isBorderless
              ? {
                  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
                }
              : {
                  top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                  left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                  right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
                },
            rows,
          })
        );
        if (
          options.isTwoColumn &&
          isStructurallyBorderless &&
          result.length === 1 &&
          options.fullWidthHeaderCountRef &&
          options.fullWidthHeaderCountRef.count === 0
        ) {
          options.fullWidthHeaderCountRef.count = result.length;
        }
      }
      } catch (tableErr) {
        console.warn('Table conversion error, falling back to plain paragraphs:', tableErr);
        const fallbackRows = Array.from(el.querySelectorAll('tr'));
        for (const tr of fallbackRows) {
          const lineTxt = stripInternalTags(getNodeLatexOrText(tr)).trim();
          if (lineTxt) {
            result.push(
              new Paragraph({
                spacing: { line: activeDefaultLineSpacing, after: 60 },
                children: parseTextWithMath(lineTxt, {}, options),
              })
            );
          }
        }
      }
      return;
    }

    // 4. Lists (UL / OL)
    if (tagName === 'UL' || tagName === 'OL') {
      const isOrderedList = tagName === 'OL';
      const olStart = isOrderedList ? (parseInt(el.getAttribute('start') || '1', 10) || 1) : 1;
      const rawItems = Array.from(el.querySelectorAll(':scope > li'));
      // Lọc bỏ hoàn toàn các thẻ <li> rỗng hoặc chỉ chứa dấu chấm/bullet rác để không tạo dấu chấm đen mồ côi trong Word
      const items = rawItems.filter((li) => {
        if (li.querySelector('img')) return true;
        const txt = stripInternalTags(getNodeLatexOrText(li)).trim();
        return txt.length > 0 && !/^[-*•●.\s]+$/.test(txt);
      });
      if (items.length === 0) return;

      const itemLatexTexts = items.map((li) => stripInternalTags(getNodeLatexOrText(li)).trim());
      const parsedChoiceItems = itemLatexTexts.map((t) => matchChoiceOptionText(t));

      // Check if this UL represents multiple choice options A, B, C, D (uppercase sequence A, B...)
      const isChoiceList =
        items.length >= 2 &&
        items.length <= 4 &&
        parsedChoiceItems.every((p, idx) => p !== null && p.letter === String.fromCharCode(65 + idx));

      if (isChoiceList) {
        const optsList = items.map((li, idx) => {
          const parsed = parsedChoiceItems[idx]!;
          const label = `${parsed.letter}.`;
          if (li.querySelector('img')) {
            return { label, node: li };
          }
          return { label, text: parsed.body };
        });
        result.push(...buildChoiceBlocks(optsList, options));
        return;
      }

      // Check if this UL represents True/False statements a), b), c), d) (lowercase sequence a, b...)
      const isTfList =
        items.length >= 2 &&
        items.length <= 4 &&
        itemLatexTexts.every((t, idx) => {
          const expected = String.fromCharCode(97 + idx);
          return new RegExp(`^\\s*(?:[-*•●]\\s*)?(?:\\*{0,3})?\\(?${expected}\\)?[\\.\\)]`).test(t);
        });

      if (isTfList) {
        const stmts = items.map((li, idx) => {
          const label = ['a)', 'b)', 'c)', 'd)'][idx] || `${String.fromCharCode(97 + idx)})`;
          return { label, node: li };
        });
        result.push(...buildTrueFalseParagraphs(stmts, options));
        return;
      }

      // Standard list items (Kiểm tra nếu item là câu hỏi trắc nghiệm hoặc bắt đầu bằng Câu/Bài/PHẦN/Phương án thì không chèn bullet tròn)
      const mcRegex = /^(.*?)\s*(?:[-*•●]\s*)?(?:\*{0,3})A[\.\:\)](?:\*{0,3})\s+([\s\S]*?)(?:[-*•●]\s*)?(?:\*{0,3})B[\.\:\)](?:\*{0,3})\s+([\s\S]*?)(?:[-*•●]\s*)?(?:\*{0,3})(?<![a-zA-Z0-9_\$\\\(])C[\.\:\)](?:\*{0,3})\s+([\s\S]*?)(?:[-*•●]\s*)?(?:\*{0,3})(?<![a-zA-Z0-9_\$\\\(])D[\.\:\)](?:\*{0,3})\s+([\s\S]*)$/;

      for (let i = 0; i < items.length; i++) {
        const li = items[i];
        const rawText = itemLatexTexts[i];
        const ordNum = olStart + i;
        const hasExplicitNumber = /^\s*(?:\*{0,3})?(?:Câu\s*\d+|Bài\s*\d+|\d+[\.\)\:])/i.test(rawText);
        const canMatchMc =
          !li.querySelector('img') &&
          rawText.length <= 3000 &&
          /A[\.\:\)]/.test(rawText) &&
          /B[\.\:\)]/.test(rawText) &&
          /C[\.\:\)]/.test(rawText) &&
          /D[\.\:\)]/.test(rawText);
        const mcMatch = canMatchMc ? rawText.match(mcRegex) : null;

        if (mcMatch) {
          let stemText = stripInternalTags(mcMatch[1].trim());
          const optA = mcMatch[2].trim();
          const optB = mcMatch[3].trim();
          const optC = mcMatch[4].trim();
          const optD = mcMatch[5].trim();

          if (isOrderedList && !hasExplicitNumber) {
            const keepOriginalNum = !!el.closest('[data-preserve-original-numbering="true"]');
            const prefix = keepOriginalNum ? `**${ordNum}.**` : `**Câu ${ordNum}.**`;
            stemText = stemText ? `${prefix} ${stemText}` : prefix;
          }

          if (stemText) {
            result.push(
              new Paragraph({
                spacing: { line: 288, after: 80 },
                children: parseTextWithMath(stemText, {}, options),
              })
            );
          }

          result.push(
            ...buildChoiceBlocks(
              [
                { label: 'A.', text: optA },
                { label: 'B.', text: optB },
                { label: 'C.', text: optC },
                { label: 'D.', text: optD },
              ],
              options
            )
          );
          continue;
        }

        // Kiểm tra nếu 4 item liên tiếp là A., B., C., D. -> Gom thành bảng phương án ẩn (không bao giờ có bullet ●)
        if (i + 3 < items.length) {
          const next4Parsed = [
            parsedChoiceItems[i],
            parsedChoiceItems[i + 1],
            parsedChoiceItems[i + 2],
            parsedChoiceItems[i + 3],
          ];
          const is4Opts = next4Parsed.every((p, idx) => p !== null && p.letter === String.fromCharCode(65 + idx));
          if (is4Opts) {
            const optsList = next4Parsed.map((parsed, idx) => {
              const liNode = items[i + idx];
              const label = `${parsed!.letter}.`;
              if (liNode.querySelector('img')) {
                return { label, node: liNode };
              }
              return { label, text: parsed!.body };
            });
            result.push(...buildChoiceBlocks(optsList, options));
            i += 3;
            continue;
          }
        }

        const isQuestionItem = /^\s*(?:\*\*)?(?:Câu|Bài)\s*\d+/i.test(rawText);
        const isSectionItem = /^\s*(?:\*\*)?(?:PHẦN\s*(?:[1-4]|I{1,3}|IV)\b|Đáp\s*án|Lời\s*giải|Hướng\s*dẫn)/i.test(rawText);
        const isChoiceItem =
          parsedChoiceItems[i] !== null ||
          /^\s*(?:[-*•●]\s*)?(?:\*{0,3}|\s*)?\(?[a-d]\)?[\.\:\)]/.test(rawText);
        if (li.querySelector('img')) {
          const liClone = li.cloneNode(true) as HTMLElement;
          const liImgs = Array.from(liClone.querySelectorAll('img'));
          const imgParas: Paragraph[] = [];
          for (const imgEl of liImgs) {
            const imgRuns = parseInlineContent(imgEl, {}, options);
            if (imgRuns.length > 0) {
              imgParas.push(
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { line: 288, before: 80, after: 80 },
                  children: imgRuns,
                })
              );
            }
            imgEl.remove();
          }
          const textRuns = parseInlineContent(liClone, {}, options);
          if (textRuns.length > 0) {
            if (isOrderedList && !hasExplicitNumber && !isSectionItem && !isChoiceItem) {
              textRuns.unshift(...createTextRunsWithMathFont(`${ordNum}. `, { bold: true }));
            }
            result.push(
              new Paragraph({
                bullet: (isOrderedList || isQuestionItem || isChoiceItem || isSectionItem) ? undefined : { level: 0 },
                spacing: { line: 288, after: (isQuestionItem || isOrderedList) ? 80 : 60 },
                children: textRuns,
              })
            );
          }
          result.push(...imgParas);
          continue;
        }

        const runs = parseInlineContent(li, {}, options);
        if (runs.length === 0) continue;

        if (isOrderedList && !hasExplicitNumber && !isSectionItem && !isChoiceItem) {
          runs.unshift(...createTextRunsWithMathFont(`${ordNum}. `, { bold: true }));
        }

        result.push(
          new Paragraph({
            bullet: (isOrderedList || isQuestionItem || isChoiceItem || isSectionItem) ? undefined : { level: 0 },
            spacing: { line: 288, after: (isQuestionItem || isOrderedList) ? 80 : 60 },
            children: runs,
          })
        );
      }
      return;
    }

    // 5. Paragraphs (<P>) or Question stem containers (ONLY if leaf node without block children or nested block descendants)
    const BLOCK_DESCENDANT_SELECTOR =
      'div:not(.omml-math-node):not(.math-display), p, table, ul, ol, h1, h2, h3, h4, h5, h6, hr, blockquote, section, article, pre, figure';
    const hasBlockChildren =
      Array.from(el.children).some((c) =>
        /^(DIV|P|TABLE|UL|OL|H[1-6]|HR|SECTION|ARTICLE|BLOCKQUOTE|PRE|FIGURE|CENTER)$/i.test(c.tagName)
      ) || !!el.querySelector(BLOCK_DESCENDANT_SELECTOR);

    // Check if this container is a Multiple Choice Options grid or True/False block (2-4 child option elements)
    const blockChoiceChildren = Array.from(el.children).filter(c => /^(DIV|P|LI)$/i.test(c.tagName));
    if (blockChoiceChildren.length >= 2 && blockChoiceChildren.length <= 4) {
      const childTexts = blockChoiceChildren.map(c => stripInternalTags(getNodeLatexOrText(c)).trim());
      const parsedBlockChoices = childTexts.map(t => matchChoiceOptionText(t));
      const isGridChoice = parsedBlockChoices.every((p, i) => p !== null && p.letter === String.fromCharCode(65 + i));
      if (isGridChoice) {
        const optsList = blockChoiceChildren.map((c, i) => {
          const parsed = parsedBlockChoices[i]!;
          const label = `${parsed.letter}.`;
          if (c.querySelector('img')) {
            return { label, node: c };
          }
          return { label, text: parsed.body };
        });
        result.push(...buildChoiceBlocks(optsList, options));
        return;
      }

      const isGridTf = childTexts.every((t, i) => {
        const expectedLetter = String.fromCharCode(97 + i);
        return new RegExp(`^\\s*(?:[-*]\\s*)?(?:\\*{0,2})[${expectedLetter}][\\.\\:\\)]`).test(t);
      });
      if (isGridTf) {
        const stmts = blockChoiceChildren.map((c, i) => {
          const label = `${String.fromCharCode(97 + i)})`;
          return { label, node: c };
        });
        result.push(...buildTrueFalseParagraphs(stmts, options));
        return;
      }
    }

    if ((tagName === 'P' || tagName === 'DIV') && !hasBlockChildren) {
      const splitNodesByBr = (container: HTMLElement): Node[][] => {
        const lines: Node[][] = [[]];
        const childArr = Array.from(container.childNodes);
        const isPreLine =
          container.classList.contains('whitespace-pre-line') ||
          !!container.closest('.whitespace-pre-line, .export-solution-block');
        const NEW_BLOCK_HEAD_RE = /^\s*(?:\*{0,2}(?:Câu|Bài)\s+\d+\s*[:.]|PHẦN\s+(?:I{1,3}|IV|[1-4])\b|[a-d]\)\s*(?:Đúng|Sai|\*{0,2}[A-ZÀ-Ỹ])|(?:UBND\b|SỞ\s+GIÁO\s+DỤC|PHÒNG\s+GIÁO\s+DỤC|TRƯỜNG\s+|ĐỀ\s+(?:THAM\s+KHẢO|KIỂM\s+TRA|THI|CHÍNH\s+THỨC)|\(Đề\s+thi\s+gồm|[Kk][ÌìỲỳ]\s+THI\b|CẤP\s+(?:THÀNH\s+PHỐ|TỈNH|HUYỆN|QUẬN|TRƯỜNG)|NĂM\s+HỌC\b|[Mm]ôn\s*thi\s*:|[Tt]hời\s*gian\s*:|[-–—]{2,}\s*HẾT|[Hh]ọ\s+và\s+tên\s+thí\s+sinh\s*:))/;

        for (let idx = 0; idx < childArr.length; idx++) {
          const child = childArr[idx];
          if (child.nodeType === Node.ELEMENT_NODE && (child as HTMLElement).tagName.toUpperCase() === 'BR') {
            lines.push([]);
            continue;
          }
          if (child.nodeType === Node.TEXT_NODE && (child.textContent || '').includes('\n')) {
            const segs = (child.textContent || '').split('\n');
            for (let sIdx = 0; sIdx < segs.length; sIdx++) {
              const seg = segs[sIdx];
              if (sIdx > 0) {
                const prevTail = segs[sIdx - 1] || (sIdx === 1 && idx > 0 ? (childArr[idx - 1]?.textContent || '') : '');
                const isPrepositionRef = /(?:^|\s)(?:từ|theo|ở|tại|xem|như|của|trong|với|sau|trước|giống)\s*$/i.test(prevTail);
                const nextSiblingText = sIdx === segs.length - 1 ? (childArr[idx + 1]?.textContent || '') : '';
                const candidateHead = seg.trim() ? seg : nextSiblingText;
                if (!isPrepositionRef && (isPreLine || NEW_BLOCK_HEAD_RE.test(candidateHead))) {
                  lines.push([]);
                } else {
                  lines[lines.length - 1].push(document.createTextNode(' '));
                }
              }
              if (seg) {
                lines[lines.length - 1].push(document.createTextNode(seg));
              }
            }
            continue;
          }
          lines[lines.length - 1].push(child);
        }
        return lines.filter(group =>
          group.some(
            n =>
              (n.textContent || '').trim() !== '' ||
              (n.nodeType === Node.ELEMENT_NODE &&
                ((n as HTMLElement).matches?.('img, .omml-math-node') ||
                  !!(n as HTMLElement).querySelector?.('img, .omml-math-node')))
          )
        );
      };

      const hasImgs = !!el.querySelector('img');
      if (hasImgs) {
        const rawText = stripInternalTags(getNodeLatexOrText(el));
        if (rawText) {
          const textRuns = parseInlineChildSequence(
            Array.from(el.childNodes).filter(
              c =>
                !(
                  c.nodeType === Node.ELEMENT_NODE &&
                  ((c as HTMLElement).tagName.toUpperCase() === 'IMG' || !!(c as HTMLElement).querySelector?.('img'))
                )
            ),
            {},
            options
          );
          if (textRuns.length > 0) {
            result.push(
              new Paragraph({
                spacing: { line: 288, after: 80 },
                children: textRuns,
              })
            );
          }
        }
        const stemImgs = Array.from(el.querySelectorAll('img'));
        for (const imgEl of stemImgs) {
          const imgRuns = parseInlineContent(imgEl, {}, options);
          if (imgRuns.length > 0) {
            result.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { line: 288, before: 100, after: 100 },
                children: imgRuns,
              })
            );
          }
        }
        return;
      }

      const lineGroups = splitNodesByBr(el);

      // Process each <br>-separated line inside P / DIV without merging consecutive lines or dropping <strong>/<em>
      for (let liIdx = 0; liIdx < lineGroups.length; liIdx++) {
        const groupNodes = lineGroups[liIdx];
        const rawText = stripInternalTags(getNodesLatexOrText(groupNodes));
        if (!rawText || (rawText.length < 6 && /^[\\\/.,:;?!\s]+$/.test(rawText))) continue;

        // Check 4 consecutive lines inside same DIV/P for A. B. C. D.
        if (liIdx + 3 < lineGroups.length && /^\s*(?:[-*]\s*)?(?:\*{0,2})A[\.\)]/.test(rawText)) {
          const tB = stripInternalTags(getNodesLatexOrText(lineGroups[liIdx + 1])).trim();
          const tC = stripInternalTags(getNodesLatexOrText(lineGroups[liIdx + 2])).trim();
          const tD = stripInternalTags(getNodesLatexOrText(lineGroups[liIdx + 3])).trim();
          if (
            /^\s*(?:[-*]\s*)?(?:\*{0,2})B[\.\)]/.test(tB) &&
            /^\s*(?:[-*]\s*)?(?:\*{0,2})C[\.\)]/.test(tC) &&
            /^\s*(?:[-*]\s*)?(?:\*{0,2})D[\.\)]/.test(tD)
          ) {
            result.push(
              ...buildChoiceBlocks(
                [
                  { label: 'A.', text: rawText.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})A[\.\)](?:\*{0,2})\s*/, '').trim() },
                  { label: 'B.', text: tB.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})B[\.\)](?:\*{0,2})\s*/, '').trim() },
                  { label: 'C.', text: tC.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})C[\.\)](?:\*{0,2})\s*/, '').trim() },
                  { label: 'D.', text: tD.replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})D[\.\)](?:\*{0,2})\s*/, '').trim() },
                ],
                options
              )
            );
            liIdx += 3;
            continue;
          }
        }

        // Check embedded multiple-choice A. ... B. ... C. ... D. ... inside single line
        const mcRegex = /^(.*?)\s*(?:[-*]\s*)?(?:\*{0,2})A[\.\)](?:\*{0,2})\s+([\s\S]*?)(?:[-*]\s*)?(?:\*{0,2})B[\.\)](?:\*{0,2})\s+([\s\S]*?)(?:[-*]\s*)?(?:\*{0,2})(?<![a-zA-Z0-9_\$\\\(])C[\.\)](?:\*{0,2})\s+([\s\S]*?)(?:[-*]\s*)?(?:\*{0,2})(?<![a-zA-Z0-9_\$\\\(])D[\.\)](?:\*{0,2})\s+([\s\S]*)$/;
        const canMatchInlineMc =
          rawText.length <= 3000 &&
          /A[\.\)]/.test(rawText) &&
          /B[\.\)]/.test(rawText) &&
          /C[\.\)]/.test(rawText) &&
          /D[\.\)]/.test(rawText);
        const mcMatch = canMatchInlineMc ? rawText.match(mcRegex) : null;
        if (mcMatch && !/\([^)]*A\.[^)]*B\.[^)]*\)/.test(rawText)) {
          const stemText = stripInternalTags(mcMatch[1].trim());
          const optA = mcMatch[2].trim();
          const optB = mcMatch[3].trim();
          const optC = mcMatch[4].trim();
          const optD = mcMatch[5].trim();

          if (stemText) {
            result.push(
              new Paragraph({
                spacing: { line: 288, after: 80 },
                children: parseTextWithMath(stemText, {}, options),
              })
            );
          }

          let nextSib = el.nextElementSibling;
          while (nextSib && nextSib.tagName === 'P' && !nextSib.textContent?.trim()) {
            nextSib = nextSib.nextElementSibling;
          }
          const nextIsChoiceContainer =
            nextSib &&
            (nextSib.tagName === 'UL' ||
              nextSib.tagName === 'OL' ||
              nextSib.classList.contains('question-choices') ||
              nextSib.classList.contains('choices-grid') ||
              nextSib.classList.contains('options-table'));

          if (!nextIsChoiceContainer || liIdx < lineGroups.length - 1) {
            result.push(
              ...buildChoiceBlocks(
                [
                  { label: 'A.', text: optA },
                  { label: 'B.', text: optB },
                  { label: 'C.', text: optC },
                  { label: 'D.', text: optD },
                ],
                options
              )
            );
          }
          continue;
        }

        const inSolutionBlock = !!el.closest('.export-solution-block');

        // Check embedded True/False statements a) ... b) ... c) ... d) ... inside single line
        const tfRegex = /^(.*?)\s*(?:[-*]\s*)?(?:\*{0,2})a[\.\)](?:\*{0,2})\s+([\s\S]*?)(?:[-*]\s*)?(?:\*{0,2})b[\.\)](?:\*{0,2})\s+([\s\S]*?)(?:[-*]\s*)?(?:\*{0,2})(?<![a-zA-Z0-9_\$\\\(])c[\.\)](?:\*{0,2})\s+([\s\S]*?)(?:[-*]\s*)?(?:\*{0,2})(?<![a-zA-Z0-9_\$\\\(])d[\.\)](?:\*{0,2})\s+([\s\S]*)$/;
        const canMatchInlineTf =
          !inSolutionBlock &&
          rawText.length <= 3000 &&
          /a[\.\)]/.test(rawText) &&
          /b[\.\)]/.test(rawText) &&
          /c[\.\)]/.test(rawText) &&
          /d[\.\)]/.test(rawText);
        const tfMatch = canMatchInlineTf ? rawText.match(tfRegex) : null;
        if (tfMatch && !/Mục\s*tiêu|Nội\s*dung|Sản\s*phẩm|Tổ\s*chức/i.test(rawText)) {
          const stemText = stripInternalTags(tfMatch[1].trim());
          if (stemText) {
            result.push(
              new Paragraph({
                spacing: { line: 288, after: 80 },
                children: parseTextWithMath(stemText, {}, options),
              })
            );
          }
          result.push(
            ...buildTrueFalseParagraphs(
              [
                { label: 'a)', text: tfMatch[2].trim() },
                { label: 'b)', text: tfMatch[3].trim() },
                { label: 'c)', text: tfMatch[4].trim() },
                { label: 'd)', text: tfMatch[5].trim() },
              ],
              options
            )
          );
          continue;
        }

        // Check individual True/False statement (starts with lowercase a), b), c), d)) - NOT activity subheaders (a) Mục tiêu:) and NOT inside solution blocks where essay sub-parts a), b) have multi-line steps at margin 0
        const singleTfMatch = !inSolutionBlock ? rawText.match(/^\s*(?:\*{0,2})([a-d])\)[\.\:]?(?:\*{0,2})\s+([\s\S]*)$/) : null;
        if (singleTfMatch && !/^(?:Mục\s*tiêu|Nội\s*dung|Sản\s*phẩm|Tổ\s*chức\s*thực\s*hiện|Kỹ\s*năng|Nhận\s*diện)\s*:/i.test(singleTfMatch[2])) {
          const label = `${singleTfMatch[1].toLowerCase()})`;
          const stmtText = singleTfMatch[2];
          result.push(
            ...buildTrueFalseParagraphs([{ label, text: stmtText }], options)
          );
          continue;
        }

        // Center exam-end markers such as "----- HẾT -----", "-----Hết-----", "------ HẾT ------"
        if (EXAM_END_MARKER_RE.test(rawText)) {
          const cleanMarker = rawText.replace(/^\s*(?:\*{1,2}|_{1,2})|(?:\*{1,2}|_{1,2})\s*$/g, '').trim();
          result.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: activeDefaultLineSpacing, before: options.isTwoColumn ? 140 : 200, after: options.isTwoColumn ? 80 : 120 },
              children: [
                new TextRun({
                  text: cleanMarker,
                  bold: true,
                  font: 'Times New Roman',
                  size: activeDefaultFontSize,
                }),
              ],
            })
          );
          continue;
        }

        // Default paragraph rendering preserving inline HTML (<strong>, <em>, <u>, <sup>, <sub>, OMML math)
        const isExplicitlyCentered =
          /\btext-center\b/.test(el.className || '') ||
          /text-align\s*:\s*center/i.test(el.getAttribute('style') || '');
        const runs = parseInlineChildSequence(groupNodes, {}, options);
        if (runs.length > 0) {
          result.push(
            new Paragraph({
              alignment: isExplicitlyCentered ? AlignmentType.CENTER : undefined,
              spacing: { line: activeDefaultLineSpacing, after: options.isTwoColumn ? 50 : 80 },
              children: runs,
            })
          );
          if (
            options.isTwoColumn &&
            options.fullWidthHeaderCountRef &&
            options.fullWidthHeaderCountRef.count > 0 &&
            result.length - 1 === options.fullWidthHeaderCountRef.count &&
            /^\s*(?:Họ\s+và\s+tên|Số\s+báo\s+danh|SBD|Mã\s*đề)\b/i.test(rawText)
          ) {
            options.fullWidthHeaderCountRef.count = result.length;
          }
        }
      }
      return;
    }

    const childNodes = Array.from(el.childNodes);
    const BLOCK_CONTAINER_TAG_RE =
      /^(DIV|P|TABLE|UL|OL|H[1-6]|HR|IMG|SECTION|ARTICLE|MAIN|HEADER|FOOTER|ASIDE|FIGURE|FIGCAPTION|BLOCKQUOTE|PRE|CENTER|DETAILS|DL)$/;
    const isBlockChildNode = (n: Node): boolean => {
      if (n.nodeType !== Node.ELEMENT_NODE) return false;
      const elNode = n as HTMLElement;
      const t = elNode.tagName.toUpperCase();
      if (BLOCK_CONTAINER_TAG_RE.test(t)) return true;
      // Never flatten an inline element (e.g. unclosed <u>, <em>, <span>) that wraps block descendants into a single paragraph
      return !!elNode.querySelector(BLOCK_DESCENDANT_SELECTOR);
    };
    const inlinePending: Node[] = [];
    const flushInlinePending = () => {
      if (inlinePending.length === 0) return;
      const meaningful = inlinePending.some(
        (n) =>
          (n.textContent || '').trim() !== '' ||
          (n.nodeType === Node.ELEMENT_NODE &&
            (isInlineMathElement(n) || !!(n as HTMLElement).querySelector?.('img, .omml-math-node')))
      );
      if (meaningful) {
        const inlineRawText = stripInternalTags(getNodesLatexOrText(inlinePending)).trim();
        const hasInlineMedia = inlinePending.some(
          (n) =>
            n.nodeType === Node.ELEMENT_NODE &&
            (isInlineMathElement(n) || !!(n as HTMLElement).querySelector?.('img, .omml-math-node'))
        );
        if (!hasInlineMedia && (!inlineRawText || (inlineRawText.length < 6 && /^[\\\/.,:;?!\s]+$/.test(inlineRawText)))) {
          inlinePending.length = 0;
          return;
        }
        if (EXAM_END_MARKER_RE.test(inlineRawText)) {
          const cleanMarker = inlineRawText.replace(/^\s*(?:\*{1,2}|_{1,2})|(?:\*{1,2}|_{1,2})\s*$/g, '').trim();
          result.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: activeDefaultLineSpacing, before: options.isTwoColumn ? 140 : 200, after: options.isTwoColumn ? 80 : 120 },
              children: [
                new TextRun({
                  text: cleanMarker,
                  bold: true,
                  font: 'Times New Roman',
                  size: activeDefaultFontSize,
                }),
              ],
            })
          );
          inlinePending.length = 0;
          return;
        }
        const runs = parseInlineChildSequence(inlinePending, {}, options);
        if (runs.length > 0) {
          result.push(
            new Paragraph({
              spacing: { line: activeDefaultLineSpacing, after: options.isTwoColumn ? 50 : 80 },
              children: runs,
            })
          );
        }
      }
      inlinePending.length = 0;
    };

    for (let i = 0; i < childNodes.length; i++) {
      const cn = childNodes[i];
      if (!isBlockChildNode(cn)) {
        inlinePending.push(cn);
        continue;
      }
      flushInlinePending();
      const cluster = tryExtractChoiceCluster(childNodes, i, options);
      if (cluster) {
        result.push(...cluster.items);
        i += cluster.consumed - 1;
        continue;
      }
      await processNode(cn);
    }
    flushInlinePending();
  }

  const rootChildren = Array.from(root.childNodes);
  for (let i = 0; i < rootChildren.length; i++) {
    const cluster = tryExtractChoiceCluster(rootChildren, i, options);
    if (cluster) {
      result.push(...cluster.items);
      i += cluster.consumed - 1;
      continue;
    }
    await processNode(rootChildren[i]);
  }

  return result;
}

/**
 * Emergency multi-tier fallback builder: if rich DOM-to-DOCX packing ever fails on an extreme
 * or malformed document, extracts clean sanitized paragraphs (preserving all MathType LaTeX
 * $...$ / $$...$$ formulas via extractCleanHtmlWithLatex) and builds a guaranteed-valid .docx Blob.
 */
async function buildSafeFallbackDocxBlob(
  element: HTMLElement,
  isMathTypeMode: boolean
): Promise<Blob> {
  const paragraphs: Paragraph[] = [];
  try {
    const htmlWithLatex = extractCleanHtmlWithLatex(element);
    const tempHost = document.createElement('div');
    tempHost.innerHTML = htmlWithLatex || element.innerHTML || '';
    tempHost
      .querySelectorAll('.no-print, button, [role="button"], script, style, svg, img')
      .forEach((n) => n.remove());

    // Insert line breaks around block elements so plain text preserves paragraph structure
    tempHost.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li, tr, br').forEach((blk) => {
      if (blk.tagName.toUpperCase() === 'BR') {
        blk.replaceWith(document.createTextNode('\n'));
      } else {
        blk.appendChild(document.createTextNode('\n'));
      }
    });

    const rawLines = sanitizeUtf8ForDocx(tempHost.textContent || element.textContent || '')
      .split(/\r?\n+/)
      .map((l) => l.replace(/[ \t]+/g, ' ').trim())
      .filter((l) => l.length > 0);

    for (const line of rawLines) {
      const cleanedLine = isMathTypeMode
        ? sanitizeLatexForMathTypeTextRun(normalizeLatexForMathType(line))
        : sanitizeUtf8ForDocx(line);
      if (!cleanedLine) continue;
      paragraphs.push(
        new Paragraph({
          spacing: { line: 288, after: 80 },
          children: [
            new TextRun({
              text: isMathTypeMode ? cleanedLine : sanitizeUtf8ForDocx(cleanedLine),
              font: 'Times New Roman',
              size: 24,
              color: '000000',
            }),
          ],
        })
      );
    }
  } catch (extractErr) {
    console.warn('Fallback DOM extraction warning:', extractErr);
    const plain = sanitizeUtf8ForDocx(element.textContent || '').trim();
    if (plain) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: isMathTypeMode
                ? sanitizeLatexForMathTypeTextRun(normalizeLatexForMathType(plain))
                : plain,
              font: 'Times New Roman',
              size: 24,
            }),
          ],
        })
      );
    }
  }

  const safeDoc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Times New Roman',
            size: 24,
            color: '000000',
          },
          paragraph: {
            spacing: { line: 288, after: 80 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: {
              top: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
              left: convertMillimetersToTwip(25),
              right: convertMillimetersToTwip(20),
            },
          },
        },
        children: paragraphs.length > 0 ? paragraphs : [new Paragraph({ text: '' })],
      },
    ],
  });

  let fallbackBlob = await Packer.toBlob(safeDoc);
  if (isMathTypeMode) {
    fallbackBlob = await upgradeStandaloneInlineMathInDocxBlob(fallbackBlob);
  }
  return fallbackBlob;
}

/**
 * Main export function for converting rendered DOM content to high-fidelity Word .docx files.
 */
export async function exportHtmlToWord(
  element: HTMLElement,
  filename: string,
  mathFormat: 'omml' | 'mathtype' | 'mathml' | 'latex' | 'image' | boolean = 'omml',
  skipDownload: boolean = false,
  layoutOptions?: WordExportLayoutOptions
) {
  if (!element) {
    console.warn('exportHtmlToWord called with null/undefined element.');
    if (!skipDownload) {
      showMathTypeToast({
        variant: 'warning',
        title: 'Chưa có nội dung để xuất file Word',
        message: 'Vui lòng chờ nội dung hiển thị xong rồi bấm xuất lại.',
        durationMs: 5000,
      });
    }
    return null;
  }

  let resolvedMathFormat: 'omml' | 'latex' | 'image' = 'omml';
  if (layoutOptions?.mathMode === 'latex') {
    resolvedMathFormat = 'latex';
  } else if (layoutOptions?.mathMode === 'omml') {
    resolvedMathFormat = 'omml';
  } else if (mathFormat === 'image') {
    resolvedMathFormat = 'image';
  } else if (mathFormat === 'mathtype' || mathFormat === true || mathFormat === 'latex') {
    resolvedMathFormat = 'latex';
  } else {
    resolvedMathFormat = 'omml';
  }

  const isTwoColumnLayout = layoutOptions?.layout === 'two-column';
  const hideTableBorders = Boolean(layoutOptions?.hideTableBorders);
  const noTables = Boolean(layoutOptions?.noTables);
  const showPageNumbers = layoutOptions?.showPageNumbers ?? isTwoColumnLayout;
  activeDefaultFontSize = isTwoColumnLayout ? 21 : 24;
  activeDefaultLineSpacing = isTwoColumnLayout ? 252 : 288;

  const isMathTypeMode = resolvedMathFormat === 'latex';
  const finalFilename = sanitizeDocxFilename(filename);

  // Trường hợp A: Kiểm tra Electron + MathType trước khi dựng file .docx ở chế độ 'latex'.
  // Nếu khả dụng, KHÔNG hiển thị modal che màn hình — chỉ hiện toast nổi gọn nhẹ ở góc dưới bên phải.
  let canUseElectronMathType = false;
  let handedOffToElectron = false;
  if (isMathTypeMode && !skipDownload) {
    const hasElectronExportApi =
      typeof window !== 'undefined' &&
      (typeof window.electronAPI?.exportMathTypeDocx === 'function' ||
        typeof window.electronAPI?.exportMathType === 'function');
    if (hasElectronExportApi) {
      canUseElectronMathType = await checkElectronMathTypeAvailable();
    }
    if (canUseElectronMathType) {
      if (isMathTypeBackgroundExporting()) {
        return new Blob([], {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        });
      }
      beginMathTypeBackgroundExport(MATHTYPE_LOADING_MESSAGE);
    }
  }

  let loadingOverlay: HTMLElement | null = null;
  if (!canUseElectronMathType) {
    loadingOverlay = document.getElementById('word-export-loading');
    if (!loadingOverlay) {
      loadingOverlay = document.createElement('div');
      loadingOverlay.id = 'word-export-loading';
      loadingOverlay.style.position = 'fixed';
      loadingOverlay.style.top = '0';
      loadingOverlay.style.left = '0';
      loadingOverlay.style.width = '100vw';
      loadingOverlay.style.height = '100vh';
      loadingOverlay.style.backgroundColor = 'rgba(255, 255, 255, 0.85)';
      loadingOverlay.style.zIndex = '999999';
      loadingOverlay.style.display = 'flex';
      loadingOverlay.style.flexDirection = 'column';
      loadingOverlay.style.alignItems = 'center';
      loadingOverlay.style.justifyContent = 'center';
      document.body.appendChild(loadingOverlay);
    }
    const modeBadge = noTables
      ? ' (Không dạng bảng)'
      : isTwoColumnLayout
      ? ' (2 cột tiết kiệm giấy)'
      : hideTableBorders
      ? ' (Không kẻ bảng)'
      : '';
    loadingOverlay.innerHTML = `
      <div style="width: 52px; height: 52px; border: 4px solid ${isMathTypeMode ? '#4f46e5' : '#10b981'}; border-bottom-color: transparent; border-radius: 50%; display: inline-block; box-sizing: border-box; animation: rotation 1s linear infinite;"></div>
      <style>@keyframes rotation { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
      <h2 style="margin-top: 20px; color: #0f172a; font-family: 'Times New Roman', serif; font-size: 18px; font-weight: bold;">Đang xử lý xuất file Word (.docx)${modeBadge}...</h2>
      <p style="color: #475569; font-family: sans-serif; font-size: 14px; margin-top: 6px;">${
        isMathTypeMode
          ? 'Đang chuẩn hóa công thức LaTeX tương thích Word MathType và dàn trang...'
          : noTables
            ? 'Đang biên dịch công thức toán chuẩn Equation (OMML) và chuyển toàn bộ nội dung sang đoạn văn bản thuần không dùng bảng...'
            : isTwoColumnLayout
              ? 'Đang biên dịch công thức toán chuẩn Equation (OMML) và dàn trang 2 cột tiết kiệm giấy...'
              : hideTableBorders
                ? 'Đang biên dịch công thức toán chuẩn Equation (OMML) và ẩn toàn bộ đường kẻ bảng...'
                : 'Đang biên dịch công thức toán sang chuẩn Equation (OMML) và dàn trang...'
      }</p>
    `;
    loadingOverlay.style.display = 'flex';
  }

  // Yield briefly so browser paints the loading indicator cleanly before heavy processing starts
  await yieldToMain(25);

  activeOmmlXmlCache = new Map<string, string>();
  activeMathmlOmmlCache = new Map<string, string>();
  activeNormalizeCache = new Map<string, string>();

  // Đồng bộ tiến trình Xuất file Word với MathJax Typeset & gắn data-latex lên mọi mjx-container
  if (typeof window !== 'undefined' && (window as any).MathJax) {
    const mj = (window as any).MathJax;
    if (mj.typesetPromise && (!isMathTypeMode || element.isConnected)) {
      try {
        await withTimeout(
          mj.typesetPromise([element]),
          isMathTypeMode ? 3000 : 8000,
          'MathJax typeset'
        );
      } catch (e) {
        console.warn('MathJax typesetting error before exportHtmlToWord:', e);
      }
      await yieldToMain();
    }
    try {
      const mathList = mj.startup?.document?.math;
      if (mathList) {
        for (const item of mathList) {
          if (item && item.typesetRoot && typeof item.math === 'string') {
            const hasErr = !!item.typesetRoot.querySelector('mjx-merror, merror') || /You can't use 'macro parameter character #'/i.test(item.typesetRoot.textContent || '');
            if (!hasErr) {
              item.typesetRoot.setAttribute('data-latex', item.math);
              item.typesetRoot.setAttribute('data-block', item.display ? '1' : '0');
            } else {
              item.typesetRoot.setAttribute('data-mjx-error', '1');
              item.typesetRoot.setAttribute('data-raw-math', item.math);
            }
          }
        }
      }
    } catch (e) {}
  }

  try {
    const clone = element.cloneNode(true) as HTMLElement;

    // Preserve natural image dimensions & resolved src from live DOM onto detached clone
    const srcImgs = Array.from(element.querySelectorAll('img'));
    const cloneImgs = Array.from(clone.querySelectorAll('img'));
    cloneImgs.forEach((clonedImg, idx) => {
      const srcImg = srcImgs[idx];
      if (!srcImg) return;
      if (!clonedImg.getAttribute('src') && (srcImg.currentSrc || srcImg.src)) {
        clonedImg.src = srcImg.currentSrc || srcImg.src;
      }
      if (!clonedImg.getAttribute('data-width') && srcImg.naturalWidth > 0) {
        clonedImg.setAttribute('data-width', String(srcImg.naturalWidth));
      }
      if (!clonedImg.getAttribute('data-height') && srcImg.naturalHeight > 0) {
        clonedImg.setAttribute('data-height', String(srcImg.naturalHeight));
      }
    });

    // Preserve live <canvas> drawings (JSXGraph, charts, geometry canvases) because cloneNode drops canvas pixel buffers
    const srcCanvases = Array.from(element.querySelectorAll('canvas'));
    const cloneCanvases = Array.from(clone.querySelectorAll('canvas'));
    cloneCanvases.forEach((clonedCvs, idx) => {
      const srcCvs = srcCanvases[idx];
      if (!srcCvs || !clonedCvs.parentNode) return;
      if (srcCvs.width <= 0 || srcCvs.height <= 0) return;
      try {
        const pngUrl = srcCvs.toDataURL('image/png');
        if (pngUrl && pngUrl.startsWith('data:image/png;base64,')) {
          const img = document.createElement('img');
          img.src = pngUrl;
          img.className = 'diagram canvas-diagram';
          const rect = srcCvs.getBoundingClientRect?.();
          const displayW = Math.round(rect?.width || srcCvs.width || 420);
          const displayH = Math.round(rect?.height || srcCvs.height || 260);
          img.setAttribute('width', String(Math.max(40, displayW)));
          img.setAttribute('height', String(Math.max(40, displayH)));
          img.setAttribute('data-width', String(Math.max(40, displayW)));
          img.setAttribute('data-height', String(Math.max(40, displayH)));
          clonedCvs.parentNode.replaceChild(img, clonedCvs);
        }
      } catch (cvsErr) {
        console.warn('Skipping tainted/unreadable canvas during export:', cvsErr);
      }
    });

    // Convert form controls (input, textarea, select) to text spans to preserve all user data
    const srcControls = Array.from(element.querySelectorAll('input, textarea, select'));
    const cloneControls = Array.from(clone.querySelectorAll('input, textarea, select'));
    cloneControls.forEach((clonedCtrl, idx) => {
      const src = srcControls[idx] as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | undefined;
      let val = '';
      if (src) {
        if (src.tagName === 'SELECT') {
          const sel = src as HTMLSelectElement;
          val = sel.options[sel.selectedIndex]?.text || sel.value || '';
        } else {
          val = (src as HTMLInputElement | HTMLTextAreaElement).value ?? src.getAttribute('value') ?? '';
        }
      } else {
        if (clonedCtrl.tagName === 'SELECT') {
          const sel = clonedCtrl as HTMLSelectElement;
          val = sel.options[sel.selectedIndex]?.text || sel.value || '';
        } else {
          val = (clonedCtrl as HTMLInputElement | HTMLTextAreaElement).value ?? clonedCtrl.getAttribute('value') ?? '';
        }
      }

      const span = document.createElement('span');
      span.textContent = val || '';
      if (clonedCtrl.classList.contains('text-center') || (clonedCtrl as HTMLElement).style.textAlign === 'center') {
        span.style.textAlign = 'center';
        span.style.display = 'inline-block';
        span.style.width = '100%';
      }
      if (clonedCtrl.classList.contains('font-bold') || (clonedCtrl as HTMLElement).style.fontWeight === 'bold') {
        span.style.fontWeight = 'bold';
      }
      clonedCtrl.parentNode?.replaceChild(span, clonedCtrl);
    });

    // Remove print-hidden elements, action buttons, and decorative UI Lucide icons
    clone.querySelectorAll('.no-print, button, [role="button"], svg.lucide').forEach(el => el.remove());

    // Unwrap any malformed inline formatting elements (e.g. unclosed <u>, <em>, <strong>, <span>)
    // that wrap block-level elements so Word export NEVER collapses paragraphs/tables into one paragraph
    {
      const invalidInlineSelector = 'u, ins, em, i, strong, b, span, font, mark, s, del, small';
      const blockInsideSelector = 'div:not(.omml-math-node):not(.math-display), p, table, ul, ol, h1, h2, h3, h4, h5, h6, hr, blockquote, section, article, pre, figure';
      let unwrapPass = 0;
      while (unwrapPass++ < 6) {
        const offending = Array.from(clone.querySelectorAll(invalidInlineSelector)).filter(
          (inlineEl) =>
            !inlineEl.classList.contains('omml-math-node') &&
            !inlineEl.classList.contains('math-inline') &&
            !!inlineEl.querySelector(blockInsideSelector)
        );
        if (offending.length === 0) break;
        for (const inlineEl of offending) {
          const parent = inlineEl.parentNode;
          if (!parent) continue;
          while (inlineEl.firstChild) {
            parent.insertBefore(inlineEl.firstChild, inlineEl);
          }
          parent.removeChild(inlineEl);
        }
      }
    }

    // Ensure all print-only and export-solution-block elements are visible during export
    clone.querySelectorAll('.print-only, .only-print, .export-solution-block, .docx-page-break').forEach(el => {
      (el as HTMLElement).style.display = 'block';
      el.classList.remove('print-only', 'only-print', 'hidden');
    });

    // Ensure all details elements (like solution boxes) are opened and visible during export
    clone.querySelectorAll('details').forEach(details => {
      details.setAttribute('open', 'true');
      (details as HTMLElement).style.display = 'block';
    });

    // 0.0 Ensure Question Numbers (Câu 1:, Câu 2:...) and True/False items (a), b)...) in worksheets and exams
    // are merged with question prompt so they are strictly preserved as bold lead-ins in Word export
    // Never merge into an image wrapper div (e.g. CustomImageRenderer) or when inline text already follows firstChild
    const findTextContentContainer = (parentEl: Element, firstChild: Element): Element | null => {
      const hasDirectFollowingText = Array.from(parentEl.childNodes).some(
        (cn) => cn !== firstChild && cn.nodeType === Node.TEXT_NODE && (cn.textContent || '').trim().length > 0
      );
      if (hasDirectFollowingText) return null;
      const candidates = Array.from(parentEl.querySelectorAll('.math-view-container, div, p'));
      for (const cand of candidates) {
        if (cand === firstChild || cand.contains(firstChild)) continue;
        if (cand.querySelector('img') && !(cand.textContent || '').trim()) continue;
        if ((cand.textContent || '').trim().length > 0) return cand;
      }
      return null;
    };

    clone.querySelectorAll('div, li').forEach(qHeader => {
      const firstChild = qHeader.firstElementChild;
      if (!firstChild) return;
      const firstText = (firstChild.textContent || '').trim();
      const qMatch = firstText.match(/^\s*(?:\*\*)?(?:Câu|Bài|Question|Q)\s*\d+[:\.]?(?:\*\*)?\s*$/i);
      if (qMatch) {
        const qNumText = qMatch[0].replace(/\*+/g, '').trim();
        const mathContainer = findTextContentContainer(qHeader, firstChild);
        if (mathContainer) {
          const targetP = mathContainer.querySelector('p') || mathContainer;
          if (targetP && !targetP.textContent?.trim().startsWith(qNumText)) {
            const strong = document.createElement('strong');
            strong.textContent = qNumText + ' ';
            targetP.prepend(strong);
            firstChild.remove();
          }
        }
      }
    });

    clone.querySelectorAll('div, li').forEach(tfItem => {
      const firstChild = tfItem.firstElementChild;
      if (!firstChild) return;
      const firstText = (firstChild.textContent || '').trim();
      const tfMatch = firstText.match(/^\s*(?:\*\*)?[a-d][\)\.](?:\*\*)?\s*$/i);
      if (tfMatch) {
        const tfLabel = tfMatch[0].replace(/\*+/g, '').trim();
        const contentContainer = findTextContentContainer(tfItem, firstChild);
        if (contentContainer) {
          const targetP = contentContainer.querySelector('p') || contentContainer;
          if (targetP && !targetP.textContent?.trim().startsWith(tfLabel)) {
            const strong = document.createElement('strong');
            strong.textContent = tfLabel + ' ';
            targetP.prepend(strong);
            firstChild.remove();
          }
        }
      }
    });

    // 0.1. PRE-PROCESS ALL MATH ELEMENTS (MathJax & KaTeX) IN CLONE INTO LIGHTWEIGHT OMML TOKENS FIRST
    // This MUST run BEFORE walkAndPreprocessTextNodes and SVG rasterization so internal MathML/SVG nodes are never corrupted!
    const mathContainers = Array.from(
      clone.querySelectorAll('mjx-container, .MathJax, .MathJax_SVG, .mjx-chtml, .katex, .katex-display, .math-inline, [data-latex]')
    );

    for (const mc of mathContainers) {
      if (!mc.parentNode) continue;

      const hasMjxError =
        mc.getAttribute('data-mjx-error') === '1' ||
        !!mc.querySelector('mjx-merror, merror') ||
        /You can't use 'macro parameter character #'/i.test(mc.textContent || '');

      if (hasMjxError) {
        // Giải phóng nội dung lỗi MathJax về văn bản thuần đã làm sạch thay vì nhúng thẻ <merror> vào Word
        const rawBroken = mc.getAttribute('data-raw-math') || mc.getAttribute('data-latex') || mc.textContent || '';
        const cleanedFallback = rawBroken
          .replace(/You can't use 'macro parameter character #' in math mode/gi, '')
          .replace(/^#{1,6}\s*/gm, '')
          .replace(/^(?:\$+\s*)+|(?:\s*\$+)+$/g, '')
          .trim();
        mc.parentNode.replaceChild(document.createTextNode(cleanedFallback ? ` $${cleanedFallback}$ ` : ''), mc);
        continue;
      }

      let latex = mc.getAttribute('data-latex') || mc.getAttribute('data-tex') || '';
      if (!latex) {
        const ann =
          mc.querySelector("annotation[encoding='application/x-tex']") ||
          mc.querySelector("annotation") ||
          mc.querySelector("script[type*='math/tex']");
        if (ann?.textContent) latex = ann.textContent;
      }
      if (!latex) {
        const ariaLatex = mc.getAttribute('aria-label') || '';
        if (ariaLatex && /[\\=+\-*/^_0-9]/.test(ariaLatex)) {
          latex = ariaLatex;
        }
      }

      // Check for MathML inside MathJax assistive-mml or direct <math>
      let mathMlStr = '';
      let fallbackText = '';
      const mathEl = mc.querySelector('math') || (mc.tagName === 'MATH' ? mc : null);
      if (mathEl) {
        if (!latex) {
          const subAnn = mathEl.querySelector('annotation');
          if (subAnn?.textContent) latex = subAnn.textContent;
        }
        try {
          mathMlStr = new XMLSerializer().serializeToString(mathEl);
        } catch {}
        fallbackText = (mathEl.textContent || '').replace(/\s+/g, ' ').trim();
      } else if (!latex) {
        fallbackText = (mc.textContent || '').replace(/\s+/g, ' ').trim();
      }

      const isBlock =
        mc.classList.contains('katex-display') ||
        mc.classList.contains('math-display') ||
        mc.getAttribute('display') === 'true' ||
        mc.getAttribute('data-block') === '1' ||
        (mc.tagName === 'MJX-CONTAINER' && mc.getAttribute('display') === 'true');

      if (latex || mathMlStr) {
        const token = document.createElement('span');
        token.className = 'omml-math-node';
        if (latex) {
          const finalLatex = isMathTypeMode ? normalizeLatexCommandsForMathType(latex.trim()) : latex.trim();
          token.setAttribute('data-latex', encodeURIComponent(finalLatex));
        }
        if (mathMlStr && (!isMathTypeMode || !latex)) {
          token.setAttribute('data-mathml', encodeURIComponent(mathMlStr.trim()));
        }
        if (!latex && fallbackText) {
          token.setAttribute('data-fallback-text', encodeURIComponent(fallbackText));
        }
        token.setAttribute('data-block', isBlock ? '1' : '0');
        mc.parentNode.replaceChild(token, mc);
      }
    }

    // 0.2. Pre-process naked math environments & AP formulas in DOM text nodes before word translation
    let walkedCount = 0;
    const walkAndPreprocessTextNodes = async (rootNode: Node) => {
      const stack: Node[] = [rootNode];
      while (stack.length > 0) {
        const node = stack.pop()!;
        if (++walkedCount % 60 === 0) {
          await yieldToMain();
        }
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent || '';
          // Tuyệt đối giữ nguyên text node chỉ chứa khoảng trắng để không làm mất dấu cách sau dấu ':' trước công thức
          if (!text.trim()) continue;
          const parent = node.parentNode;
          if (parent && !['SCRIPT', 'STYLE', 'CODE', 'PRE', 'MATH', 'ANNOTATION', 'SVG'].includes(parent.nodeName.toUpperCase())) {
            const trimmed = text.trim();
            // Không chạy normalizeMathText lên nhãn phương án độc lập (A., B., C., D., a), b)...) hoặc dấu gạch ngang/năm học
            if (
              /^(?:[-*•●]\s*)?(?:\*{0,3})?\(?[A-Da-d]\)?[\.\:\)]?(?:\*{0,3})?$/.test(trimmed) ||
              /^[\s\-–—.,:;!?\/\\•●*()\[\]{}]+$/.test(trimmed) ||
              /^\d{4}\s*[-–—]\s*\d{4}$/.test(trimmed)
            ) {
              continue;
            }
            const hadLeadNl = /^[ \t]*\r?\n/.test(text);
            const hadTrailNl = /\r?\n[ \t]*$/.test(text);
            const hadLeadWs = !hadLeadNl && /^[ \t]+/.test(text);
            const hadTrailWs = !hadTrailNl && /[ \t]+$/.test(text);
            const normalizedOnce = cachedNormalizeAndFixArrows(text);
            // Chỉ chuẩn hóa nhãn phương án A-D đầu dòng (KHÔNG xóa dấu ngoặc mở '(' trong câu văn như (A. 90°, B. 0°))
            const afterLabels = normalizedOnce
              .replace(/(^|\n)[ \t]*(?:[-*•●]\s*)?(?:\*{1,3}|<b>)?(?:\(([A-D])\)|([A-D])[\.\:\)])(?:\*{1,3}|<\/b>)?[ \t]*/g, (_m, p1, g1, g2) => `${p1}${g1 || g2}. `)
              .replace(/(?<=\b[A-D][\.\:\)])\s*\*\*+(?=\s|$)/g, '')
              .replace(/\*\*+(?=[A-D][\.\:\)])/g, '');
            let updated = afterLabels !== normalizedOnce ? fixAndMergeMathArrows(afterLabels) : normalizedOnce;
            if (isMathTypeMode) {
              updated = normalizeLatexForMathType(updated);
            }
            if (hadLeadNl && updated && !/^\r?\n/.test(updated)) updated = '\n' + updated;
            else if (hadLeadWs && updated && !/^\s/.test(updated)) updated = ' ' + updated;
            if (hadTrailNl && updated && !/\r?\n$/.test(updated)) updated = updated + '\n';
            else if (hadTrailWs && updated && !/\s$/.test(updated)) updated = updated + ' ';
            if (updated !== text) {
              node.textContent = updated;
            }
          }
          continue;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          const tag = el.tagName.toUpperCase();
          if (
            el.classList.contains('katex') ||
            el.classList.contains('omml-math-node') ||
            tag === 'MJX-CONTAINER' ||
            tag === 'MATH' ||
            tag === 'SVG' ||
            tag === 'SVG-WRAPPER' ||
            tag === 'TIKZ-DIAGRAM'
          ) {
            continue;
          }

          // Chỉ tự động bổ sung BBT / Đồ thị cho khối thô chưa qua MarkdownRenderer / Step 0.1 (bỏ qua nếu vùng đã đánh dấu data-no-auto-graph)
          if (
            (el.classList.contains('question-block') || el.classList.contains('question-stem') || el.classList.contains('math-view-container')) &&
            !el.classList.contains('markdown-body') &&
            !el.closest('[data-no-auto-graph="true"]')
          ) {
            const html = el.innerHTML;
            if (
              /(?:bảng\s*biến\s*thiên|bảng\s*xét\s*dấu|đồ\s*thị|hình\s*bên|hình\s*vẽ)/i.test(html) &&
              !html.includes('svg-wrapper') &&
              !html.includes('img') &&
              !html.includes('svg') &&
              !html.includes('omml-math-node') &&
              !html.includes('mjx-container') &&
              !html.includes('katex') &&
              !html.includes('data-latex')
            ) {
              const enriched = autoEnrichTextWithVisuals(html);
              if (enriched !== html) {
                el.innerHTML = enriched;
              }
            }
          }

          const children = Array.from(node.childNodes);
          for (let i = children.length - 1; i >= 0; i--) {
            stack.push(children[i]);
          }
        }
      }
    };
    await walkAndPreprocessTextNodes(clone);

    // 1. Pre-process custom SVG and TikZ wrapper elements in clone into high-res PNG images
    const svgWrappers = Array.from(clone.querySelectorAll('svg-wrapper, .svg-wrapper'));
    for (const wrap of svgWrappers) {
      await yieldToMain();
      try {
        let svgCode = '';
        const base64 = wrap.getAttribute('data-svg') || (wrap as HTMLElement).dataset?.svg;
        if (base64) {
          try {
            svgCode = decodeURIComponent(typeof atob !== 'undefined' ? atob(base64) : Buffer.from(base64, 'base64').toString('utf8'));
          } catch (e) {}
        }
        if (!svgCode) {
          const innerSvg = wrap.querySelector('svg');
          if (innerSvg) svgCode = new XMLSerializer().serializeToString(innerSvg);
        }
        if (svgCode) {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = sanitizeSvgLatexLabels(svgCode.trim());
          const svgEl = tempDiv.querySelector('svg') as SVGSVGElement | null;
          if (svgEl) {
            const { dataUrl, width: imgW, height: imgH } = await svgToPngDataUrl(svgEl);
            if (dataUrl && wrap.parentNode) {
              const img = document.createElement('img');
              img.src = dataUrl;
              img.className = 'diagram bbt-diagram';
              img.setAttribute('width', String(imgW));
              img.setAttribute('height', String(imgH));
              img.setAttribute('data-width', String(imgW));
              img.setAttribute('data-height', String(imgH));
              img.style.maxWidth = '480px';
              img.style.height = 'auto';
              wrap.parentNode.replaceChild(img, wrap);
              continue;
            }
          }
        }
      } catch (e) {
        console.error('Error rasterizing svg-wrapper:', e);
      }
    }

    const tikzWrappers = Array.from(clone.querySelectorAll('tikz-diagram, .tikz-wrapper'));
    for (const wrap of tikzWrappers) {
      await yieldToMain();
      try {
        let svgCode = '';
        const base64 = wrap.getAttribute('data-tikz') || (wrap as HTMLElement).dataset?.tikz;
        if (base64) {
          try {
            const tikzCode = decodeURIComponent(typeof atob !== 'undefined' ? atob(base64) : Buffer.from(base64, 'base64').toString('utf8'));
            svgCode = getTikzSvg(tikzCode) || '';
          } catch (e) {}
        }
        if (!svgCode) {
          const innerSvg = wrap.querySelector('svg');
          if (innerSvg) svgCode = new XMLSerializer().serializeToString(innerSvg);
        }
        if (svgCode) {
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = svgCode.trim();
          const svgEl = tempDiv.querySelector('svg') as SVGSVGElement | null;
          if (svgEl) {
            const { dataUrl, width: imgW, height: imgH } = await svgToPngDataUrl(svgEl);
            if (dataUrl && wrap.parentNode) {
              const img = document.createElement('img');
              img.src = dataUrl;
              img.className = 'diagram tikz-diagram';
              img.setAttribute('width', String(imgW));
              img.setAttribute('height', String(imgH));
              img.setAttribute('data-width', String(imgW));
              img.setAttribute('data-height', String(imgH));
              img.style.maxWidth = '480px';
              img.style.height = 'auto';
              wrap.parentNode.replaceChild(img, wrap);
              continue;
            }
          }
        }
      } catch (e) {
        console.error('Error rasterizing tikz-wrapper:', e);
      }
    }

    // 1.1 Convert any remaining standalone SVGs (excluding KaTeX/MathJax glyphs and Lucide/UI button icons) in clone into high-res PNGs
    const clonedSvgs = Array.from(clone.querySelectorAll('svg')).filter((svg) => {
      if (svg.classList.contains('lucide')) return false;
      if (svg.closest('button, .no-print, [data-no-export="true"], .katex, .katex-html, .katex-mathml, math, mjx-container, .MathJax, .MathJax_SVG, .omml-math-node, [data-latex]')) {
        return false;
      }
      return true;
    }) as SVGSVGElement[];

    for (const clonedSvg of clonedSvgs) {
      if (!clonedSvg || !clonedSvg.parentNode) continue;
      try {
        const { dataUrl: pngDataUrl, width: imgW, height: imgH } = await svgToPngDataUrl(clonedSvg);
        if (pngDataUrl) {
          const img = document.createElement('img');
          img.src = pngDataUrl;
          img.className = 'diagram bbt-diagram';
          img.setAttribute('width', String(imgW));
          img.setAttribute('height', String(imgH));
          img.setAttribute('data-width', String(imgW));
          img.setAttribute('data-height', String(imgH));
          img.style.maxWidth = '480px';
          img.style.height = 'auto';

          const wrapper = clonedSvg.closest('.tikz-wrapper, .svg-wrapper');
          if (wrapper && wrapper.parentNode) {
            wrapper.parentNode.replaceChild(img, wrapper);
          } else {
            clonedSvg.parentNode.replaceChild(img, clonedSvg);
          }
        }
      } catch (e) {
        console.error('SVG to PNG conversion error:', e);
      }
      await yieldToMain();
    }

    // 1.2 Scan for any raw TikZ code blocks or BBT tables in clone text nodes that weren't converted
    const pendingVisualConversions: Promise<void>[] = [];
    const convertRawVisualElementsInDom = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const txt = node.textContent || '';
        if (/\\begin\s*\{tikzpicture\}[\s\S]*?\\end\s*\{tikzpicture\}/i.test(txt)) {
          const match = txt.match(/(\\begin\s*\{tikzpicture\}[\s\S]*?\\end\s*\{tikzpicture\})/i);
          if (match && node.parentNode) {
            const svg = getTikzSvg(match[1]);
            if (svg) {
              const tempDiv = document.createElement('div');
              tempDiv.innerHTML = svg;
              const svgEl = tempDiv.querySelector('svg');
              if (svgEl) {
                pendingVisualConversions.push(
                  svgToPngDataUrl(svgEl)
                    .then(({ dataUrl, width, height }) => {
                      const img = document.createElement('img');
                      img.src = dataUrl;
                      img.setAttribute('width', String(width));
                      img.setAttribute('height', String(height));
                      img.style.maxWidth = '480px';
                      img.style.height = 'auto';
                      node.parentNode?.replaceChild(img, node);
                    })
                    .catch(() => {})
                );
              }
            }
          }
        } else if (
          txt.includes('|') &&
          /\|[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|/.test(txt) &&
          node.parentNode &&
          !(node.parentElement && node.parentElement.closest('table, code, pre, mjx-container'))
        ) {
          const unflattened = unflattenMarkdownTables(txt);
          const tableBlockRegex = /((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm;
          if (tableBlockRegex.test(unflattened)) {
            const frag = document.createDocumentFragment();
            let lastIdx = 0;
            tableBlockRegex.lastIndex = 0;
            let m: RegExpExecArray | null;
            let convertedAny = false;
            while ((m = tableBlockRegex.exec(unflattened)) !== null) {
              const before = unflattened.slice(lastIdx, m.index).trim();
              if (before) {
                const p = document.createElement('p');
                p.textContent = before;
                frag.appendChild(p);
              }
              const tblMd = m[1];
              const bbtSvg = convertBbtTableToSvg(tblMd);
              if (bbtSvg) {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = bbtSvg;
                const svgEl = tempDiv.querySelector('svg');
                if (svgEl) {
                  const placeholder = document.createElement('div');
                  frag.appendChild(placeholder);
                  convertedAny = true;
                  pendingVisualConversions.push(
                    svgToPngDataUrl(svgEl)
                      .then(({ dataUrl, width, height }) => {
                        const img = document.createElement('img');
                        img.src = dataUrl;
                        img.className = 'diagram bbt-diagram';
                        img.setAttribute('width', String(width));
                        img.setAttribute('height', String(height));
                        img.style.maxWidth = '480px';
                        img.style.height = 'auto';
                        placeholder.parentNode?.replaceChild(img, placeholder);
                      })
                      .catch(() => {})
                  );
                }
              } else {
                const htmlTbl = convertMarkdownTableToHtmlTable(tblMd);
                if (htmlTbl) {
                  const tempDiv = document.createElement('div');
                  tempDiv.innerHTML = htmlTbl;
                  const tblEl = tempDiv.querySelector('table');
                  if (tblEl) {
                    frag.appendChild(tblEl);
                    convertedAny = true;
                  }
                }
              }
              lastIdx = m.index + m[0].length;
            }
            const after = unflattened.slice(lastIdx).trim();
            if (after) {
              const p = document.createElement('p');
              p.textContent = after;
              frag.appendChild(p);
            }
            if (convertedAny) {
              node.parentNode.replaceChild(frag, node);
            }
          }
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as HTMLElement;
        if (el.tagName === 'TABLE' && !el.classList.contains('borderless') && !el.closest('[data-no-auto-graph="true"]')) {
          const text = el.textContent || '';
          if (/(?:y'|f'\(x\)|\\searrow|\\nearrow)/i.test(text) && /\b(?:x|y)\b/i.test(text)) {
            // This is a BBT table! Convert it to a vector BBT SVG -> PNG image
            const rows = Array.from(el.querySelectorAll('tr')).map(tr => {
              const cells = Array.from(tr.querySelectorAll('th, td')).map(td => td.textContent?.trim() || '');
              return `| ${cells.join(' | ')} |`;
            });
            if (rows.length >= 2) {
              const tableMd = rows.join('\n');
              const svg = convertBbtTableToSvg(tableMd);
              if (svg && el.parentNode) {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = svg;
                const svgEl = tempDiv.querySelector('svg');
                if (svgEl) {
                  pendingVisualConversions.push(
                    svgToPngDataUrl(svgEl)
                      .then(({ dataUrl, width, height }) => {
                        const img = document.createElement('img');
                        img.src = dataUrl;
                        img.className = 'diagram bbt-diagram';
                        img.setAttribute('width', String(width));
                        img.setAttribute('height', String(height));
                        img.style.maxWidth = '480px';
                        img.style.height = 'auto';
                        el.parentNode?.replaceChild(img, el);
                      })
                      .catch(() => {})
                  );
                }
              }
            }
          }
        } else {
          Array.from(node.childNodes).forEach(convertRawVisualElementsInDom);
        }
      }
    };
    convertRawVisualElementsInDom(clone);
    if (pendingVisualConversions.length > 0) {
      await Promise.all(pendingVisualConversions);
    }

    // 2. Pre-process remote/relative/blob/non-PNG-JPEG/oversized images to safe PNG/JPEG data URLs
    const MAX_EMBED_DIM = 1600;
    const MAX_RAW_DATAURL_CHARS = 2_800_000;
    const standardImgs = Array.from(clone.querySelectorAll('img'));
    for (let i = 0; i < standardImgs.length; i++) {
      const img = standardImgs[i];
      if (!img.src) continue;
      const isAlreadyValidPngJpg = /^data:image\/(?:png|jpe?g);base64,/i.test(img.src);
      if (isAlreadyValidPngJpg && img.src.length <= MAX_RAW_DATAURL_CHARS) continue;

      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        const originalImg = new Image();
        if (!img.src.startsWith('data:') && !img.src.startsWith('blob:')) {
          originalImg.crossOrigin = 'Anonymous';
        }

        const base64Data = await withTimeout(
          new Promise<string>((resolve, reject) => {
            originalImg.onload = () => {
              try {
                const natW = originalImg.naturalWidth || originalImg.width || 300;
                const natH = originalImg.naturalHeight || originalImg.height || 150;
                if (natW <= 0 || natH <= 0) {
                  reject(new Error('Zero-sized image'));
                  return;
                }
                const scale = Math.min(1, MAX_EMBED_DIM / Math.max(natW, natH));
                canvas.width = Math.max(2, Math.round(natW * scale));
                canvas.height = Math.max(2, Math.round(natH * scale));
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(originalImg, 0, 0, canvas.width, canvas.height);
                // Re-encode oversized photos as crisp JPEG to keep .docx & Electron IPC payloads light
                const encoded =
                  isAlreadyValidPngJpg && img.src.length > MAX_RAW_DATAURL_CHARS
                    ? canvas.toDataURL('image/jpeg', 0.88)
                    : canvas.toDataURL('image/png');
                resolve(encoded);
              } catch (canvasErr) {
                reject(canvasErr);
              }
            };
            originalImg.onerror = () => reject(new Error('Failed to load image'));
            originalImg.src = img.src;
          }),
          4000,
          'Image rasterization'
        );

        if (base64Data && /^data:image\/(?:png|jpe?g);base64,/i.test(base64Data)) {
          img.src = base64Data;
        }
      } catch (e) {
        if (img.src.startsWith('blob:') && typeof fetch === 'function' && typeof FileReader !== 'undefined') {
          try {
            const resp = await withTimeout(fetch(img.src), 3000, 'Blob image fetch');
            const blob = await resp.blob();
            const fallbackUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result || ''));
              reader.onerror = () => reject(new Error('FileReader failed'));
              reader.readAsDataURL(blob);
            });
            if (/^data:image\/(?:png|jpe?g);base64,/i.test(fallbackUrl)) {
              img.src = fallbackUrl;
              continue;
            }
          } catch {}
        }
        console.warn('Image rasterization skipped for broken/CORS image:', e);
      }
      if (i > 0 && i % 4 === 0) await yieldToMain();
    }

    // 2.5 Pre-process KaTeX elements in clone into lightweight OMML tokens
    // Xử lý các khối display math (.katex-display) trước, sau đó xử lý inline (.katex)
    const displayNodes = Array.from(clone.querySelectorAll('.katex-display'));
    for (const kn of displayNodes) {
      if (!kn.parentNode) continue;
      const ann = kn.querySelector("annotation[encoding='application/x-tex']") || kn.querySelector("annotation");
      let latex = ann?.textContent || kn.getAttribute('data-tex') || kn.getAttribute('data-latex') || '';
      if (!latex) {
        const mathEl = kn.querySelector('math');
        if (mathEl) {
          const subAnn = mathEl.querySelector('annotation');
          if (subAnn?.textContent) latex = subAnn.textContent;
        }
      }
      if (latex) {
        const token = document.createElement('span');
        token.className = 'omml-math-node';
        token.setAttribute('data-latex', encodeURIComponent(latex.trim()));
        token.setAttribute('data-block', '1');
        kn.parentNode.replaceChild(token, kn);
      } else {
        kn.remove();
      }
    }

    const inlineNodes = Array.from(clone.querySelectorAll('.katex'));
    for (const kn of inlineNodes) {
      if (!kn.parentNode) continue;
      const ann = kn.querySelector("annotation[encoding='application/x-tex']") || kn.querySelector("annotation");
      let latex = ann?.textContent || kn.getAttribute('data-tex') || kn.getAttribute('data-latex') || '';
      if (!latex) {
        const mathEl = kn.querySelector('math');
        if (mathEl) {
          const subAnn = mathEl.querySelector('annotation');
          if (subAnn?.textContent) latex = subAnn.textContent;
        }
      }
      if (latex) {
        const token = document.createElement('span');
        token.className = 'omml-math-node';
        token.setAttribute('data-latex', encodeURIComponent(latex.trim()));
        token.setAttribute('data-block', '0');
        kn.parentNode.replaceChild(token, kn);
      } else {
        kn.remove();
      }
    }

    // Triệt tiêu mọi tàn dư của MathML / KaTeX HTML
    const strayKatex = Array.from(clone.querySelectorAll('.katex-mathml, .katex-html, math, semantics'));
    for (const sk of strayKatex) {
      sk.remove();
    }

    // 3. Build docx children from the DOM tree
    const fullWidthHeaderCountRef = { count: 0 };
    const docxChildren = await parseDomToDocxChildren(clone, {
      mathFormat: resolvedMathFormat,
      isTwoColumn: isTwoColumnLayout,
      hideTableBorders,
      noTables,
      fullWidthHeaderCountRef,
    });

    // Check if the document contains wide tables (such as Matrix or Spec tables with >= 8 columns)
    const hasWideTable = Array.from(clone.querySelectorAll('table')).some(tbl => {
      const rows = Array.from(tbl.querySelectorAll('tr'));
      return rows.some(r => r.querySelectorAll('th, td').length >= 8);
    });

    const isMatrixOrSpecDoc =
      !isTwoColumnLayout &&
      !noTables &&
      (hasWideTable ||
        /ma_tran|ban_dac_ta|matrix|spec|vinh_loc|dac_ta/i.test(filename) ||
        clone.querySelector('#competency-matrix-export-wrap, #matrix-table-wrap, #spec-table-wrap, #pedagogical-matrix-export-doc, #pedagogical-inline-full-export, #pedagogical-inline-only-export, #pedagogical-inline-spec-only-export, .matrix-table') !== null);

    const buildPageNumberFooter = () =>
      new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 40, after: 0 },
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1', space: 4 },
            },
            children: [
              new TextRun({ text: 'Trang ', font: 'Times New Roman', size: 19, color: '475569' }),
              new TextRun({ children: [PageNumber.CURRENT], font: 'Times New Roman', size: 19, bold: true, color: '1E293B' }),
              new TextRun({ text: ' / ', font: 'Times New Roman', size: 19, color: '475569' }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Times New Roman', size: 19, color: '475569' }),
            ],
          }),
        ],
      });

    const sections: any[] = [];
    if (isTwoColumnLayout) {
      const twoColPage = {
        size: {
          width: 11906, // A4 portrait width (210mm)
          height: 16838, // A4 portrait height (297mm)
        },
        margin: {
          top: convertMillimetersToTwip(10),
          bottom: convertMillimetersToTwip(13),
          left: convertMillimetersToTwip(10),
          right: convertMillimetersToTwip(10),
          footer: convertMillimetersToTwip(6),
        },
      };
      const twoColColumnConfig = {
        count: 2,
        space: convertMillimetersToTwip(8), // 8mm center gutter
        separate: true, // Crisp vertical dividing line right between the 2 columns
      };

      const safeChildren = docxChildren.length > 0 ? docxChildren : [new Paragraph({ text: '' })];
      const headerCount = fullWidthHeaderCountRef.count;

      if (headerCount > 0 && headerCount < safeChildren.length) {
        // Section 1: Full-width masthead / worksheet header across top of Page 1
        sections.push({
          properties: {
            page: twoColPage,
          },
          footers: showPageNumbers ? { default: buildPageNumberFooter() } : undefined,
          children: safeChildren.slice(0, headerCount),
        });
        // Section 2: Continuous 2-column body with vertical center divider line immediately below header
        sections.push({
          properties: {
            type: SectionType.CONTINUOUS,
            page: twoColPage,
            column: twoColColumnConfig,
          },
          footers: showPageNumbers ? { default: buildPageNumberFooter() } : undefined,
          children: safeChildren.slice(headerCount),
        });
      } else {
        sections.push({
          properties: {
            page: twoColPage,
            column: twoColColumnConfig,
          },
          footers: showPageNumbers ? { default: buildPageNumberFooter() } : undefined,
          children: safeChildren,
        });
      }
    } else {
      const pageProperties = isMatrixOrSpecDoc
        ? {
            page: {
              size: {
                width: 16838, // A4 landscape width (297mm)
                height: 11906, // A4 landscape height (210mm)
                orientation: PageOrientation.LANDSCAPE,
              },
              margin: {
                top: convertMillimetersToTwip(12), // 1.2cm
                bottom: convertMillimetersToTwip(12), // 1.2cm
                left: convertMillimetersToTwip(12), // 1.2cm
                right: convertMillimetersToTwip(12), // 1.2cm
              },
            },
          }
        : {
            page: {
              size: {
                width: 11906, // A4 portrait width (210mm)
                height: 16838, // A4 portrait height (297mm)
              },
              margin: {
                top: convertMillimetersToTwip(20), // 2cm
                bottom: convertMillimetersToTwip(20), // 2cm
                left: convertMillimetersToTwip(25), // 2.5cm
                right: convertMillimetersToTwip(20), // 2cm
              },
            },
          };

      sections.push({
        properties: pageProperties,
        footers: showPageNumbers ? { default: buildPageNumberFooter() } : undefined,
        children: docxChildren.length > 0 ? docxChildren : [new Paragraph({ text: '' })],
      });
    }

    // 4. Create Word Document with exact A4 page layout & typography specs
    const doc = new Document({
      styles: {
        default: {
          document: {
            run: {
              font: 'Times New Roman',
              size: isTwoColumnLayout ? 21 : isMatrixOrSpecDoc ? 20 : 24, // 10.5pt for 2-col compact, 10pt for matrix/spec, 12pt for standard
              color: '000000',
            },
            paragraph: {
              spacing: {
                line: isTwoColumnLayout ? 252 : isMatrixOrSpecDoc ? 240 : 288,
                after: isTwoColumnLayout ? 50 : isMatrixOrSpecDoc ? 20 : 80,
              },
            },
          },
        },
      },
      sections,
    });

    // 5. Generate and download genuine .docx file (with automatic multi-tier recovery if rich packing fails)
    const deliverDocxBlob = async (blobToDeliver: Blob): Promise<Blob> => {
      if (!skipDownload) {
        if (isMathTypeMode) {
          if (canUseElectronMathType) {
            // Desktop (Electron): tự động ưu tiên exportMathTypeDocx (Base64) và fallback sang exportMathType (ArrayBuffer)
            // trước khi rơi về OMML/LaTeX để đảm bảo xuất đúng đối tượng MathType thật.
            handedOffToElectron = true;
            await sendDocxBlobToElectronMathType({
              docxBlob: blobToDeliver,
              fileName: finalFilename,
              alreadyMarkedInFlight: true,
              alreadyNormalized: true,
              fallbackToOmml: () =>
                exportHtmlToWord(element, finalFilename, 'omml', false, {
                  ...layoutOptions,
                  mathMode: 'omml',
                }),
            });
          } else if (typeof window !== 'undefined' && window.electronMathType?.isSupported) {
            try {
              const arrayBuffer = await blobToDeliver.arrayBuffer();
              const result = await window.electronMathType.convertAndSave(arrayBuffer, finalFilename);
              if (!result?.success) {
                console.warn('Electron MathType convertAndSave returned unsuccessful:', result?.error);
                saveAs(blobToDeliver, finalFilename);
                showMathTypeWebGuideToast();
              }
            } catch (bridgeErr) {
              console.error('Electron MathType bridge error, falling back to browser download:', bridgeErr);
              saveAs(blobToDeliver, finalFilename);
              showMathTypeWebGuideToast();
            }
          } else {
            // Trình duyệt Web thường: tải trực tiếp file .docx đã chuẩn hóa LaTeX ($...$ / $$...$$) + toast hướng dẫn
            saveAs(blobToDeliver, finalFilename);
            showMathTypeWebGuideToast();
          }
        } else {
          saveAs(blobToDeliver, finalFilename);
        }
      }
      return blobToDeliver;
    };

    await yieldToMain(10);
    let docBlob = await Packer.toBlob(doc);
    if (!docBlob || docBlob.size === 0) {
      throw new Error('Generated .docx blob is empty');
    }
    if (isMathTypeMode) {
      // Chuẩn hóa XML 1.0, làm sạch LaTeX, nâng cấp dòng/ô bảng chỉ có 1 công thức lên $$...$$ và giữ công thức nội dòng là $...$
      // giúp MathType Toggle TeX chạy mượt 100%, không hiện hộp thoại "Convert To Display Style?" / "Convert To Inline Style?"
      docBlob = await upgradeStandaloneInlineMathInDocxBlob(docBlob);
    }
    await yieldToMain(0);

    return await deliverDocxBlob(docBlob);
  } catch (err) {
    console.error('Primary DOCX export failed, engaging safe recovery builder:', err);
    try {
      const recoveryBlob = await buildSafeFallbackDocxBlob(element, isMathTypeMode);
      if (recoveryBlob && recoveryBlob.size > 0) {
        if (!skipDownload) {
          if (isMathTypeMode && canUseElectronMathType) {
            handedOffToElectron = true;
            await sendDocxBlobToElectronMathType({
              docxBlob: recoveryBlob,
              fileName: finalFilename,
              alreadyMarkedInFlight: true,
              alreadyNormalized: true,
              fallbackToOmml: () =>
                buildSafeFallbackDocxBlob(element, false).then((b) => {
                  saveAs(b, finalFilename);
                  return b;
                }),
            });
          } else {
            saveAs(recoveryBlob, finalFilename);
            if (isMathTypeMode) {
              showMathTypeWebGuideToast();
            }
          }
        }
        return recoveryBlob;
      }
    } catch (recoveryErr) {
      console.error('Safe fallback DOCX export also failed:', recoveryErr);
    }
    if (!skipDownload) {
      showMathTypeToast({
        variant: 'warning',
        title: 'Không thể tạo file Word',
        message: 'Đã có lỗi ngoài ý muốn khi tạo file .docx. Vui lòng thử lại hoặc tải lại trang.',
        durationMs: 7000,
      });
    }
    return null;
  } finally {
    activeOmmlXmlCache = null;
    activeMathmlOmmlCache = null;
    activeNormalizeCache = null;
    activeDefaultFontSize = 24;
    activeDefaultLineSpacing = 288;
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
    }
    if (canUseElectronMathType && !handedOffToElectron) {
      endMathTypeBackgroundExport(true);
    }
  }
}

/**
 * Generates a Word .docx Blob directly from an HTML element without triggering browser download
 */
export async function generateDocxBlobFromElement(
  element: HTMLElement,
  mathFormat: 'omml' | 'mathtype' | 'image' = 'omml'
): Promise<Blob | null> {
  try {
    const docBlob = await exportHtmlToWord(element, 'temp_drive_file.docx', mathFormat, true);
    return docBlob;
  } catch (e) {
    console.error('Lỗi tạo Word Blob cho Google Drive:', e);
    return null;
  }
}

/**
 * Chụp ảnh element hiển thị (Poster/Infographic/Worksheet) xuất ra file PNG chất lượng cao (2x scale)
 */
export async function exportElementToImage(
  element: HTMLElement | null,
  filename: string = "Poster_PhieuHocTap.png"
): Promise<void> {
  if (!element) return;

  // Đồng bộ tiến trình Xuất ảnh với MathJax Typeset
  if (typeof window !== 'undefined' && (window as any).MathJax && (window as any).MathJax.typesetPromise) {
    try {
      await (window as any).MathJax.typesetPromise();
    } catch (e) {
      console.warn('MathJax typesetting error before exportElementToImage:', e);
    }
  }

  const clone = element.cloneNode(true) as HTMLElement;
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '-9999px';
  const naturalWidth = element.offsetWidth > 850 ? element.offsetWidth : 850;
  container.style.width = `${naturalWidth}px`;
  container.style.background = '#ffffff';

  container.appendChild(clone);
  document.body.appendChild(container);

  // Clean OKLCH and complex modern CSS colors so html2canvas renders without errors
  const cleanColors = (el: HTMLElement) => {
    if (el.nodeType !== Node.ELEMENT_NODE) return;
    const computed = window.getComputedStyle(el);
    const props = [
      'color', 'backgroundColor', 'borderColor', 
      'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
      'textDecorationColor', 'outlineColor', 'fill', 'stroke'
    ];
    props.forEach(prop => {
      const val = computed[prop as any];
      if (val && (val.includes('oklch') || val.includes('oklab') || val.includes('color('))) {
        try {
          const cvs = document.createElement('canvas');
          cvs.width = 1; cvs.height = 1;
          const ctx = cvs.getContext('2d');
          if (ctx) {
            ctx.fillStyle = val;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            el.style[prop as any] = `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${d[3] / 255})`;
          }
        } catch (e) {}
      }
    });
    Array.from(el.children).forEach(child => cleanColors(child as HTMLElement));
  };

  try {
    cleanColors(clone);
    const canvas = await html2canvas(clone, {
      scale: 2, // HiDPI 2x scale for sharp posters/text
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });
    
    canvas.toBlob((blob) => {
      if (blob) {
        const cleanImgName = (filename.endsWith('.png') ? filename : `${filename}.png`).replace(/[:\\/*?"<>|]+/g, '_');
        saveAs(blob, cleanImgName);
      }
    }, 'image/png');
  } catch (err) {
    console.error('Lỗi khi xuất ảnh Poster:', err);
    throw err;
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

/**
 * Chuyển đổi nội dung văn bản / đề thi Markdown sang file mã nguồn LaTeX chuẩn (.tex)
 * và tự động kích hoạt tải xuống cho giáo viên.
 */
export function exportToLatexTexFile(
  markdownText: string, 
  filename: string = 'TaiLieu_DaChuyenDoi.tex'
): void {
  if (!markdownText) return;

  let body = markdownText.trim();

  // 1. Chuyển đổi các trang phân đoạn
  body = body.replace(/--- \[[^\]]*\] ---/g, '\n\\newpage\n');

  // 2. Chuyển đổi tiêu đề
  body = body.replace(/^#\s+(.*$)/gm, '\\section*{$1}');
  body = body.replace(/^##\s+(.*$)/gm, '\\subsection*{$1}');
  body = body.replace(/^###\s+(.*$)/gm, '\\subsubsection*{$1}');

  // 3. Chuyển đổi định dạng chữ in đậm và in nghiêng ngoài math
  const mathBlocks: string[] = [];
  body = body.replace(/(\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$)/g, (match) => {
    mathBlocks.push(match);
    return `___TEX_MATH_${mathBlocks.length - 1}___`;
  });

  // Chuyển đổi **text** -> \textbf{text}
  body = body.replace(/\*\*(.*?)\*\*/g, '\\textbf{$1}');
  // Chuyển đổi *text* -> \textit{text}
  body = body.replace(/\*([^\*\n]+)\*/g, '\\textit{$1}');

  // Khôi phục math blocks
  body = body.replace(/___TEX_MATH_(\d+)___/g, (_m, idx) => mathBlocks[Number(idx)] || '');

  // 4. Tạo document LaTeX hoàn chỉnh chuẩn Việt Nam
  const texContent = `% =========================================================
% TÀI LIỆU CHUYỂN ĐỔI SỐ HÓA LATEX (ĐỊNH DẠNG CHUẨN VIỆT NAM)
% =========================================================
\\documentclass[12pt,a4paper]{article}
\\usepackage[utf8]{vietnam}
\\usepackage[utf8]{inputenc}
\\usepackage{amsmath,amssymb,amsfonts,amsbsy}
\\usepackage{graphicx}
\\usepackage{geometry}
\\geometry{a4paper, left=2cm, right=2cm, top=2cm, bottom=2cm}
\\usepackage{multicol}
\\usepackage{array}
\\usepackage{tabularx}
\\usepackage{enumitem}

\\title{Tài liệu Số hóa từ PDF/Ảnh}
\\author{Hệ thống Trợ lý Soạn giảng \\& Đề thi GDPT 2018}
\\date{\\today}

\\begin{document}

${body}

\\end{document}
`;

  // Trigger file download
  const blob = new Blob([texContent], { type: 'text/x-tex;charset=utf-8' });
  if (typeof window !== 'undefined') {
    saveAs(blob, filename.endsWith('.tex') ? filename : `${filename}.tex`);
  }
}

/**
 * Tự động trích xuất và tải về toàn bộ hình ảnh (BBT, Đồ thị, Bảng xét dấu, Hình 3D) 
 * từ vùng hiển thị đề thi/phiếu học tập dưới dạng bộ ảnh PNG HD sắc nét.
 */
export async function downloadAllExamImagesFromElement(
  element: HTMLElement,
  prefix: string = 'Hinh_Anh_De_Thi'
): Promise<number> {
  if (!element) return 0;

  let count = 0;
  const downloadedHashes = new Set<string>();

  // 0. Chuyển đổi các bảng BBT / Bảng xét dấu dạng HTML table sang SVG trước khi trích xuất
  const tables = Array.from(element.querySelectorAll('table'));
  for (const tableEl of tables) {
    if (tableEl.classList.contains('borderless')) continue;
    const text = tableEl.textContent || '';
    if (/(?:y'|f'\(x\)|\\searrow|\\nearrow|\+|\-)/i.test(text) && /\b(?:x|y)\b/i.test(text)) {
      try {
        const rows = Array.from(tableEl.querySelectorAll('tr')).map(tr => {
          const cells = Array.from(tr.querySelectorAll('th, td')).map(td => td.textContent?.trim() || '');
          return `| ${cells.join(' | ')} |`;
        });
        if (rows.length >= 2) {
          const tableMd = rows.join('\n');
          const svgCode = convertBbtTableToSvg(tableMd);
          if (svgCode) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = svgCode.trim();
            const svgEl = tempDiv.querySelector('svg');
            if (svgEl) {
              const { dataUrl } = await svgToPngDataUrl(svgEl);
              if (dataUrl && !downloadedHashes.has(dataUrl.slice(0, 100))) {
                downloadedHashes.add(dataUrl.slice(0, 100));
                count++;
                const link = document.createElement('a');
                link.download = `${prefix}_Cau_${count < 10 ? '0' + count : count}_BangBienThien.png`;
                link.href = dataUrl;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }
            }
          }
        }
      } catch (e) {
        console.warn('Failed to extract table as BBT SVG:', e);
      }
    }
  }

  // 1. Tải các thẻ svg-wrapper / tikz-wrapper / svg (loại trừ các biểu tượng MathJax/KaTeX nhỏ và icon UI)
  const svgWrappers = Array.from(element.querySelectorAll('svg-wrapper, .svg-wrapper, tikz-diagram, .tikz-wrapper, svg')).filter(el => {
    if (el.classList.contains('lucide')) return false;
    return !el.closest('button, .no-print, [data-no-export="true"], .katex, .katex-html, .katex-mathml, math, mjx-container, .MathJax, .omml-math-node');
  });

  for (let i = 0; i < svgWrappers.length; i++) {
    const wrap = svgWrappers[i];
    let svgCode = '';

    const base64 = wrap.getAttribute('data-svg') || wrap.getAttribute('data-tikz');
    if (base64) {
      try {
        svgCode = decodeURIComponent(typeof atob !== 'undefined' ? atob(base64) : Buffer.from(base64, 'base64').toString('utf8'));
      } catch (e) {}
    }

    if (!svgCode) {
      const innerSvg = wrap.tagName === 'SVG' ? (wrap as SVGSVGElement) : wrap.querySelector('svg');
      if (innerSvg) {
        svgCode = new XMLSerializer().serializeToString(innerSvg);
      }
    }

    if (svgCode) {
      try {
        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.top = '-9999px';
        tempDiv.innerHTML = svgCode.trim();
        document.body.appendChild(tempDiv);

        const svgEl = tempDiv.querySelector('svg') as SVGSVGElement | null;
        if (svgEl) {
          const { dataUrl } = await svgToPngDataUrl(svgEl);
          if (dataUrl && !downloadedHashes.has(dataUrl.slice(0, 100))) {
            downloadedHashes.add(dataUrl.slice(0, 100));
            count++;
            const link = document.createElement('a');
            link.download = `${prefix}_Hinh_${count < 10 ? '0' + count : count}_DoThi_BBT.png`;
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }
        }
        document.body.removeChild(tempDiv);
      } catch (e) {
        console.error('Error downloading SVG image:', e);
      }
    }
  }

  // 2. Trích xuất các khung JSXGraph hoặc Canvas vẽ đồ thị
  const canvases = Array.from(element.querySelectorAll('canvas, .jxgbox'));
  for (const cvs of canvases) {
    try {
      let dataUrl = '';
      if (cvs instanceof HTMLCanvasElement) {
        dataUrl = cvs.toDataURL('image/png');
      } else {
        const renderedCvs = await html2canvas(cvs as HTMLElement, { scale: 2, backgroundColor: '#ffffff' });
        dataUrl = renderedCvs.toDataURL('image/png');
      }

      if (dataUrl && !downloadedHashes.has(dataUrl.slice(0, 100))) {
        downloadedHashes.add(dataUrl.slice(0, 100));
        count++;
        const link = document.createElement('a');
        link.download = `${prefix}_VeDoThi_JSXGraph_${count < 10 ? '0' + count : count}.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (e) {
      console.warn('Canvas rasterization failed:', e);
    }
  }

  // 3. Tải các thẻ <img> chứa dataUrl hoặc blob
  const imgElements = Array.from(element.querySelectorAll('img')).filter(img => img.src && (img.src.startsWith('data:') || img.src.startsWith('blob:')));
  for (let i = 0; i < imgElements.length; i++) {
    const img = imgElements[i];
    if (!downloadedHashes.has(img.src.slice(0, 100))) {
      downloadedHashes.add(img.src.slice(0, 100));
      count++;
      const link = document.createElement('a');
      link.download = `${prefix}_Anh_${count < 10 ? '0' + count : count}.png`;
      link.href = img.src;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  return count;
}




