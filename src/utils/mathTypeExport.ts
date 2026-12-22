import { useState, useEffect, useCallback } from 'react';
import JSZip from 'jszip';

/**
 * Safe TypeScript definitions for Electron preload bridge (window.electronAPI).
 * Optional properties ensure zero compilation errors on both Web (Vercel/Vite) and Electron.
 */
export interface ElectronMathTypeExportPayload {
  docxBase64: string;
  fileName: string;
  /** Optional legacy field kept optional for backward compatibility */
  htmlOrLatexContent?: string;
}

export interface ElectronMathTypeExportResult {
  success?: boolean;
  fallback?: boolean;
  message?: string;
  filePath?: string;
  error?: string;
}

export interface ElectronAPI {
  checkMathTypeAvailable?: () => Promise<boolean>;
  exportMathType?: (
    arrayBuffer: ArrayBuffer,
    fileName: string
  ) => Promise<ElectronMathTypeExportResult>;
  exportMathTypeDocx?: (
    payload: ElectronMathTypeExportPayload
  ) => Promise<ElectronMathTypeExportResult>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export type WordMathExportMode = 'omml' | 'mathtype';

export interface MathTypeExportAttemptResult {
  handled: boolean;
  mode: 'electron-mathtype' | 'fallback-omml' | 'web-latex-docx';
  success: boolean;
  fallback?: boolean;
  message?: string;
  filePath?: string;
  error?: string;
}

export const MATHTYPE_LOADING_MESSAGE = 'Đang chuyển công thức sang MathType ở chế độ nền...';
export const MATHTYPE_SUCCESS_MESSAGE = 'Đã xuất xong file Word chuẩn MathType!';
export const MATHTYPE_WEB_GUIDE_MESSAGE =
  'Mở file trong Word -> Nhấn Ctrl + A -> Tab MathType -> Toggle TeX để chuyển toàn bộ sang MathType';

const DEFAULT_CHECK_TIMEOUT_MS = 6000;
const DEFAULT_EXPORT_TIMEOUT_MS = 420000; // 7 phút (đủ cho đề dài nhiều công thức + thời gian chọn thư mục lưu file)

type MathTypeBgListener = (state: { isExporting: boolean; message: string | null }) => void;
let mathTypeExportInFlight = false;
let mathTypeExportMessage: string | null = null;
const mathTypeBgListeners = new Set<MathTypeBgListener>();

function setMathTypeBackgroundState(isExporting: boolean, message: string | null): void {
  mathTypeExportInFlight = isExporting;
  mathTypeExportMessage = message;
  mathTypeBgListeners.forEach((listener) => {
    try {
      listener({ isExporting, message });
    } catch {
      // Ignore listener errors
    }
  });
}

export function isMathTypeBackgroundExporting(): boolean {
  return mathTypeExportInFlight;
}

export function beginMathTypeBackgroundExport(message: string = MATHTYPE_LOADING_MESSAGE): void {
  setMathTypeBackgroundState(true, message);
  showMathTypeLoadingOverlay(message);
}

export function endMathTypeBackgroundExport(dismissToast: boolean = false): void {
  if (dismissToast) {
    hideMathTypeLoadingOverlay();
  }
  setMathTypeBackgroundState(false, null);
}

export function subscribeMathTypeExportState(listener: MathTypeBgListener): () => void {
  mathTypeBgListeners.add(listener);
  return () => {
    mathTypeBgListeners.delete(listener);
  };
}

/**
 * Converts a .docx Blob to a pure Base64 string (without data:...;base64, prefix) safely for large files.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(reader.error || new Error('Không thể chuyển đổi file .docx sang Base64'));
      reader.readAsDataURL(blob);
    });
  }

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Safely checks whether the app is running inside Electron AND MathType is installed/available.
 * Never throws on Web or older Electron shells.
 */
export async function checkElectronMathTypeAvailable(
  timeoutMs: number = DEFAULT_CHECK_TIMEOUT_MS
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const api = window.electronAPI;
  if (!api) {
    return false;
  }
  const hasAnyExportFn =
    typeof api.exportMathTypeDocx === 'function' || typeof api.exportMathType === 'function';
  if (hasAnyExportFn && typeof api.checkMathTypeAvailable !== 'function') {
    return true;
  }
  if (typeof api.checkMathTypeAvailable !== 'function') {
    return false;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race<boolean>([
      Promise.resolve(api.checkMathTypeAvailable()).then((v) => Boolean(v)),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), timeoutMs);
      }),
    ]);
    return Boolean(result);
  } catch (err) {
    console.warn('[MathTypeExport] checkMathTypeAvailable failed:', err);
    return false;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Strips Unicode Replacement Character (U+FFFD), unpaired UTF-16 surrogates, and invalid XML 1.0
 * control characters while normalizing to UTF-8 NFC so generated .docx XML is 100% clean.
 */
export function sanitizeUtf8ForDocx(text: string): string {
  if (!text) return '';
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    // Drop Unicode Replacement Character U+FFFD and BOM/non-characters U+FFFE/U+FFFF
    if (code === 0xfffd || code === 0xfffe || code === 0xffff) {
      continue;
    }
    // Drop invalid XML 1.0 control chars (keep \t=0x09, \n=0x0A, \r=0x0D)
    if (
      (code >= 0x00 && code <= 0x08) ||
      code === 0x0b ||
      code === 0x0c ||
      (code >= 0x0e && code <= 0x1f)
    ) {
      continue;
    }
    // Validate UTF-16 surrogate pairs so lone surrogates never turn into U+FFFD during UTF-8 encoding
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += text[i] + text[i + 1];
        i++;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      continue;
    }
    out += text[i];
  }
  return out.normalize('NFC');
}

const WINDOWS_RESERVED_FILENAME_RE = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i;

/**
 * Produces a safe cross-platform .docx filename (immune to Windows MAX_PATH, reserved names,
 * trailing dots/spaces, control chars, and forbidden path characters that break Word COM / Electron save).
 */
export function sanitizeDocxFilename(
  rawFilename: string,
  fallbackBase: string = 'TaiLieu_Word'
): string {
  const cleanedRaw = sanitizeUtf8ForDocx(rawFilename || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .replace(/\.(docx?|DOCX?)$/i, '')
    .replace(/[:\\/*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/_+/g, '_')
    .replace(/^[.\s_]+|[.\s_]+$/g, '');

  let base = cleanedRaw || fallbackBase;
  if (WINDOWS_RESERVED_FILENAME_RE.test(base)) {
    base = `${base}_file`;
  }
  if (base.length > 95) {
    base = base.slice(0, 95).replace(/[.\s_-]+$/g, '') || fallbackBase;
  }
  return `${base}.docx`;
}

const UNICODE_MATH_BINARY_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/[⇔⟺]/g, '\\Leftrightarrow'],
  [/[⇒⟹]/g, '\\Rightarrow'],
  [/[⇐⟸]/g, '\\Leftarrow'],
  [/[→⟶]/g, '\\to'],
  [/[≤⩽]/g, '\\le'],
  [/[≥⩾]/g, '\\ge'],
  [/≠/g, '\\ne'],
  [/∈/g, '\\in'],
  [/∉/g, '\\notin'],
  [/±/g, '\\pm'],
  [/[·⋅]/g, '\\cdot'],
  [/×/g, '\\times'],
  [/÷/g, '\\div'],
  [/≈/g, '\\approx'],
  [/≡/g, '\\equiv'],
  [/⊂/g, '\\subset'],
  [/⊆/g, '\\subseteq'],
  [/∪/g, '\\cup'],
  [/∩/g, '\\cap'],
  [/⊥/g, '\\perp'],
  [/∥/g, '\\parallel'],
];

const UNICODE_MATH_ATOM_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/∞/g, '\\infty'],
  [/∅/g, '\\emptyset'],
  [/∀/g, '\\forall'],
  [/∃/g, '\\exists'],
  [/ℝ/g, '\\mathbb{R}'],
  [/ℕ/g, '\\mathbb{N}'],
  [/ℤ/g, '\\mathbb{Z}'],
  [/ℚ/g, '\\mathbb{Q}'],
  [/−/g, '-'],
];

/**
 * Converts all Unicode math symbols (⇔, ⇒, ⇐, →, ≤, ≥, ≠, ∈, ±, ·, ×, ∞, etc.)
 * into standard ASCII LaTeX commands (\Leftrightarrow, \Rightarrow, \Leftarrow, \to,
 * \le, \ge, \ne, \in, \pm, \cdot, \times, \infty) BEFORE Vietnamese text cleaning.
 */
export function convertUnicodeMathSymbolsToLatex(tex: string): string {
  if (!tex) return '';
  let out = sanitizeUtf8ForDocx(tex);

  for (const [pattern, cmd] of UNICODE_MATH_BINARY_MAP) {
    out = out.replace(pattern, ` ${cmd} `);
  }
  for (const [pattern, cmd] of UNICODE_MATH_ATOM_MAP) {
    out = out.replace(pattern, (match, offset: number, full: string) => {
      if (cmd === '-') return '-';
      const prev = offset > 0 ? full[offset - 1] : '';
      const next = offset + match.length < full.length ? full[offset + match.length] : '';
      const needLeadSpace = /[a-zA-Z0-9]/.test(prev);
      const needTrailSpace = /[a-zA-Z]/.test(next);
      return `${needLeadSpace ? ' ' : ''}${cmd}${needTrailSpace ? ' ' : ''}`;
    });
  }

  // Tidy whitespace around converted operators (keep unary +\infty, -\infty, (\pm 1) tight)
  return out
    .replace(/\(\s*\\pm\s+/g, '(\\pm ')
    .replace(/([=+\-(,;\[])\s+\\pm\s+/g, '$1 \\pm ')
    .replace(/([+\-(,;\[])\s+\\infty\b/g, '$1\\infty')
    .replace(/[ \t]{2,}/g, ' ');
}

function unwrapOneArgLatexMacro(tex: string, macroName: string): string {
  const needle = `\\${macroName}`;
  if (!tex.includes(needle)) return tex;
  let out = '';
  let i = 0;
  while (i < tex.length) {
    if (
      tex.startsWith(needle, i) &&
      (i + needle.length >= tex.length || !/[a-zA-Z]/.test(tex[i + needle.length]))
    ) {
      let k = i + needle.length;
      while (k < tex.length && /\s/.test(tex[k])) k++;
      if (k < tex.length && tex[k] === '{') {
        const grp = readBalancedBraces(tex, k);
        if (grp) {
          out += grp.content;
          i = grp.endIdx;
          continue;
        }
      }
    }
    out += tex[i];
    i++;
  }
  return out;
}

function stripColorMacrosForMathType(tex: string): string {
  if (!tex.includes('\\textcolor') && !tex.includes('\\color')) return tex;
  let s = tex;
  // \textcolor{color}{content} -> {content}
  let guard = 0;
  while (s.includes('\\textcolor') && guard++ < 30) {
    const idx = s.indexOf('\\textcolor');
    if (idx < 0) break;
    const afterCmd = idx + '\\textcolor'.length;
    if (afterCmd < s.length && /[a-zA-Z]/.test(s[afterCmd])) break;
    let k = afterCmd;
    while (k < s.length && /\s/.test(s[k])) k++;
    const colorGrp = readBalancedBraces(s, k);
    if (!colorGrp) break;
    let k2 = colorGrp.endIdx;
    while (k2 < s.length && /\s/.test(s[k2])) k2++;
    const bodyGrp = readBalancedBraces(s, k2);
    if (!bodyGrp) break;
    s = s.slice(0, idx) + bodyGrp.content + s.slice(bodyGrp.endIdx);
  }
  // \color{color} -> ''
  guard = 0;
  while (s.includes('\\color') && guard++ < 30) {
    const idx = s.indexOf('\\color');
    if (idx < 0) break;
    const afterCmd = idx + '\\color'.length;
    if (afterCmd < s.length && /[a-zA-Z]/.test(s[afterCmd])) break;
    let k = afterCmd;
    while (k < s.length && /\s/.test(s[k])) k++;
    const colorGrp = readBalancedBraces(s, k);
    if (!colorGrp) break;
    s = s.slice(0, idx) + s.slice(colorGrp.endIdx);
  }
  return s;
}

const MATHTYPE_REPAIR_ENVS = [
  'cases',
  'aligned',
  'array',
  'matrix',
  'pmatrix',
  'bmatrix',
  'vmatrix',
  'Vmatrix',
  'split',
  'gather',
  'align',
] as const;

const KNOWN_CORRUPTIBLE_LATEX_COMMANDS =
  'begin|end|frac|dfrac|tfrac|cfrac|lim|limsup|liminf|sqrt|infty|text|mathrm|textbf|textit|textrm|mbox|hbox|operatorname|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|coth|log|ln|lg|exp|max|min|sup|inf|sum|int|iint|iiint|oint|prod|cdot|times|div|pm|mp|le|ge|ne|leq|geq|neq|leqslant|geqslant|approx|equiv|sim|propto|in|notin|subset|subseteq|supset|supseteq|cup|cap|setminus|emptyset|varnothing|forall|exists|nexists|left|right|vec|overline|underline|widehat|hat|bar|tilde|angle|widehat|triangle|perp|parallel|quad|qquad|Leftrightarrow|Rightarrow|Leftarrow|iff|implies|to|rightarrow|leftarrow|dots|ldots|cdots|ddots|vdots|Delta|delta|alpha|beta|gamma|Gamma|theta|Theta|pi|Pi|lambda|Lambda|mu|sigma|Sigma|omega|Omega|varphi|phi|Phi|mathbb|mathcal|mathbf|mathit|cases';

const PIPE_AS_BACKSLASH_RE = new RegExp(
  `(?<!\\|)\\|(${KNOWN_CORRUPTIBLE_LATEX_COMMANDS})(?![a-zA-Z])`,
  'g'
);

const DOUBLE_BACKSLASH_CMD_RE = new RegExp(
  `\\\\\\\\(${KNOWN_CORRUPTIBLE_LATEX_COMMANDS})(?![a-zA-Z])`,
  'g'
);

const S_WRAPPED_LATEX_RE =
  /(^|[\s:;,.(\[>])S(\\(?:begin|frac|dfrac|tfrac|cfrac|lim|sqrt|int|sum|prod|sin|cos|tan|cot|log|ln|infty|vec|overline|widehat|left|Delta|alpha|beta|gamma|theta|pi|mathrm|text|mathbb)\b[^S$\r\n]*?)S(?=[\s:;,.!?)\]<]|$)/g;

const S_LEAD_DOLLAR_TAIL_RE =
  /(^|[\s:;,.(\[>])S(\\(?:begin|frac|dfrac|tfrac|cfrac|lim|sqrt|int|sum|prod|infty|text|mathrm)\b[^$\r\n]*?)\$/g;

const DOLLAR_LEAD_S_TAIL_RE =
  /(?<!\\)\$([^$\r\n]*?(?:\\end\{[a-zA-Z*]+\}|\\infty|\}))S(?=[\s:;,.!?)\]<]|$)/g;

/**
 * Sanitizes LaTeX content BEFORE writing into `docx` `TextRun` (MathType mode).
 * - NEVER escapes LaTeX special characters (`\`, `_`, `{`, `}`, `^`, `$`).
 * - Fixes corrupted tokens: `|begin{cases}`, `|frac`, `|infty`, `|text` -> `\...`,
 *   `\\lim` -> `\lim`, `\\frac` -> `\frac`, `lfrac` -> `\frac`, `\_` -> `_`,
 *   and `$` corrupted into `S` when wrapping clear LaTeX commands.
 * - Strips all `\r` / `\n` inside `\begin{cases}...\end{cases}` (and aligned/matrix envs)
 *   so formulas stay on ONE single logical line and preserve `\\` row separators.
 * - Normalizes `$\$`, `\$` (delimiter leaks), and `$$` clusters to clean single `$`,
 *   and trims whitespace immediately after opening `$` and before closing `$`.
 */
export function sanitizeLatexForMathTypeTextRun(
  input: string,
  options?: { trimDollarSpaces?: boolean }
): string {
  if (!input) return '';
  const trimDollarSpaces = options?.trimDollarSpaces ?? true;
  let s = sanitizeUtf8ForDocx(input);

  // 1. Repair pipe `|` corrupted in place of backslash `\` before LaTeX commands
  s = s.replace(PIPE_AS_BACKSLASH_RE, '\\$1');

  // 2. Flatten newlines inside \begin{cases}...\end{cases} (and related envs) FIRST
  //    so `\\` row breaks always remain separated from any following command by a space
  s = s.replace(
    /\\begin\s*\{((?:cases|aligned|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?)\}([\s\S]*?)\\end\s*\{\1\}/gi,
    (full) => full.replace(/\r?\n+/g, ' ').replace(/[ \t]{2,}/g, ' ')
  );

  // 3. Repair corrupted doubled backslashes before LaTeX commands (`\\lim` -> `\lim`, `\\frac` -> `\frac`)
  //    (Never touches row separator `\\ ` followed by whitespace/expression!)
  s = s.replace(DOUBLE_BACKSLASH_CMD_RE, '\\$1');

  // 4. Repair OCR/render typo `lfrac` -> `\frac`
  s = s.replace(/(?<![a-zA-Z\\])lfrac(?=\s*\{|\s+\S|\d)/g, '\\frac');

  // 5. Repair escaped underscore `\_` -> `_` (only when not a literal double-backslash row break)
  s = s.replace(/(?<!\\)\\_/g, '_');

  // 6. Repair corrupted delimiters `$\$` and paired `\$...\$` -> single `$`
  //    (Never turn an isolated currency `50\$` into an orphan odd `$`!)
  s = s.replace(/\$\\\$/g, '$');
  s = s.replace(/(?<!\\)\\\$([^$\r\n]+?)(?<!\\)\\\$/g, (_m, inner: string) => `$${inner.trim()}$`);
  s = s.replace(
    /(?<!\\)\\\$(\\(?:begin|frac|dfrac|tfrac|cfrac|lim|sqrt|int|sum|prod|sin|cos|tan|cot|log|ln|infty|vec|overline|widehat|left|Delta|alpha|beta|gamma|theta|pi|mathrm|text|mathbb)\b[^$\r\n]*?)(?<!\\)\$/g,
    (_m, inner: string) => `$${inner.trim()}$`
  );

  // 7. Repair `$` corrupted into `S` around unmistakable LaTeX command expressions
  //    (Never touches Vietnamese words like `Số`, `Sau`, `Suy` or plain `S = ...`)
  s = s
    .replace(S_WRAPPED_LATEX_RE, (_m, lead: string, body: string) => `${lead}$${body}$`)
    .replace(S_LEAD_DOLLAR_TAIL_RE, (_m, lead: string, body: string) => `${lead}$${body}$`)
    .replace(DOLLAR_LEAD_S_TAIL_RE, (_m, body: string) => `$${body}$`);

  // 8. Parity-safe collapse of multi-dollar clusters (`$$`, `$$$`) into clean single `$`
  //    and optional trimming of whitespace right after opening `$` and before closing `$`
  if (trimDollarSpaces && s.includes('$')) {
    // Protect back-to-back inline formulas `$a=1$$b=2$` so `$$` becomes `$ $` instead of corrupting parity!
    s = s.replace(/(?<!\\)\$\$/g, (match, offset: number) => {
      const lineStart = s.lastIndexOf('\n', offset - 1) + 1;
      const before = s.slice(lineStart, offset);
      const after = s.slice(offset + 2);
      const prevChar = offset > lineStart ? s[offset - 1] : '';
      const nextChar = after.length > 0 ? after[0] : '';
      const isAdjacentInlineBoundary =
        Boolean(prevChar) &&
        !/\s/.test(prevChar) &&
        Boolean(nextChar) &&
        !/\s/.test(nextChar) &&
        countUnescapedDollars(before) % 2 === 1 &&
        countUnescapedDollars(after) >= 1;
      return isAdjacentInlineBoundary ? '$ $' : match;
    });

    s = s.replace(/\${2,}/g, '$');
    s = s.replace(/(?<!\\)\$([ \t\u00A0]+)(?=[^$\r\n])/g, (match, _ws: string, offset: number) => {
      const lineStart = s.lastIndexOf('\n', offset - 1) + 1;
      const before = s.slice(lineStart, offset);
      return countUnescapedDollars(before) % 2 === 0 ? '$' : match;
    });
    s = s.replace(/([ \t\u00A0]+)(?<!\\)\$(?![$])/g, (match, _ws: string, offset: number) => {
      const lineStart = s.lastIndexOf('\n', offset) + 1;
      const before = s.slice(lineStart, offset);
      return countUnescapedDollars(before) % 2 === 1 ? '$' : match;
    });
  }

  return s;
}

/**
 * Auto-repairs broken LaTeX syntax that would otherwise cause MathType Toggle TeX
 * to throw a syntax error or stall automated conversion:
 * - Fixes corrupted tokens (`\\lim`, `\\frac`, `lfrac`, `\_`, `|begin{cases}`, `|frac`, `|infty`, `|text`)
 * - Flattens newlines inside `\begin{cases}...\end{cases}` onto a single logical line
 * - Escapes raw unescaped % and # (raw % comments out the closing $ in TeX!)
 * - Closes missing \end{cases}, \end{aligned}, etc.
 * - Balances unmatched { / } braces
 * - Balances unmatched \left / \right delimiters
 */
export function repairLatexSyntaxForMathType(tex: string): string {
  if (!tex) return '';
  let s = sanitizeLatexForMathTypeTextRun(tex);

  // 1. Escape unescaped % (TeX comment char!) and # (TeX macro parameter char!)
  s = s.replace(/(?<!\\)%/g, '\\%').replace(/(?<!\\)#/g, '\\#');

  // 2. Auto-close unclosed standard math environments
  for (const env of MATHTYPE_REPAIR_ENVS) {
    const beginRe = new RegExp(`\\\\begin\\s*\\{${env}\\*?\\}`, 'g');
    const endRe = new RegExp(`\\\\end\\s*\\{${env}\\*?\\}`, 'g');
    const beginCount = (s.match(beginRe) || []).length;
    const endCount = (s.match(endRe) || []).length;
    if (beginCount > endCount) {
      for (let i = 0; i < beginCount - endCount; i++) {
        s += ` \\end{${env}}`;
      }
    }
  }

  // 3. Close missing '}' inside multiline environments BEFORE \end{...}
  s = s.replace(
    /(\\begin\s*\{(?:cases|aligned|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\})([\s\S]*?)(\\end\s*\{(?:cases|aligned|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align)\*?\})/gi,
    (full, b: string, body: string, e: string) => {
      let depth = 0;
      for (let i = 0; i < body.length; i++) {
        if (body[i] === '\\') {
          i++;
          continue;
        }
        if (body[i] === '{') depth++;
        else if (body[i] === '}') depth = Math.max(0, depth - 1);
      }
      if (depth > 0) {
        return `${b}${body}${'}'.repeat(Math.min(20, depth))}${e}`;
      }
      return full;
    }
  );

  // 4. Balance overall top-level { and } (drop stray unmatched '}', append missing '}')
  let balanced = '';
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\') {
      balanced += s.slice(i, i + 2);
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
      balanced += ch;
    } else if (ch === '}') {
      if (depth > 0) {
        depth--;
        balanced += ch;
      }
    } else {
      balanced += ch;
    }
  }
  if (depth > 0) {
    balanced += '}'.repeat(Math.min(20, depth));
  }
  s = balanced;

  // 5. Balance \left ... \right delimiters
  const leftCount = (s.match(/\\left(?![a-zA-Z])\s*(?:\\[\{\}\|]|[\(\[\{\|\.\<\>])/g) || []).length;
  const rightCount = (s.match(/\\right(?![a-zA-Z])\s*(?:\\[\}\}\|]|[\)\]\}\|\.\<\>])/g) || []).length;
  if (leftCount > rightCount) {
    for (let i = 0; i < Math.min(10, leftCount - rightCount); i++) {
      s += ' \\right.';
    }
  } else if (rightCount > leftCount) {
    let extra = rightCount - leftCount;
    s = s.replace(/\\right(?![a-zA-Z])\s*(?=\\[\}\}\|]|[\)\]\}\|\.\<\>])/g, (m) => {
      if (extra > 0) {
        extra--;
        return '';
      }
      return m;
    });
  }

  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

/**
 * Normalizes Unicode math symbols and KaTeX/MathJax-only commands into classic ASCII LaTeX
 * commands fully supported by MathType Toggle TeX (6.9 / 7.x) so MathType NEVER pops up a
 * blocking "Translator Error" dialog inside Microsoft Word / Electron.
 */
export function normalizeClassicLatexForMathType(tex: string): string {
  if (!tex) return '';
  let out = convertUnicodeMathSymbolsToLatex(sanitizeLatexForMathTypeTextRun(tex))
    // Unicode primes, degree, dashes, ellipsis, and common superscripts inside math
    .replace(/″/g, "''")
    .replace(/′/g, "'")
    .replace(/°/g, '^{\\circ}')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '\\ldots ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    // Classic LaTeX command aliases unsupported or flaky in MathType 6.9/7.x
    .replace(/\\(?:d|t|c)frac(?![a-zA-Z])/g, '\\frac')
    .replace(/\\(?:d|t)binom(?![a-zA-Z])/g, '\\binom')
    .replace(/\\geqslant(?![a-zA-Z])/g, '\\ge')
    .replace(/\\leqslant(?![a-zA-Z])/g, '\\le')
    .replace(/\\ge\s+slant(?![a-zA-Z])/g, '\\ge')
    .replace(/\\le\s+slant(?![a-zA-Z])/g, '\\le')
    .replace(/\\(?:LeftRightArrow|Longleftrightarrow|iff)(?![a-zA-Z])/gi, '\\Leftrightarrow')
    .replace(/\\(?:RightArrow|Longrightarrow|implies)(?![a-zA-Z])/g, '\\Rightarrow')
    .replace(/\\(?:LeftArrow|Longleftarrow|impliedby)(?![a-zA-Z])/g, '\\Leftarrow')
    .replace(/\\longrightarrow(?![a-zA-Z])/g, '\\to')
    .replace(/\\longleftarrow(?![a-zA-Z])/g, '\\leftarrow')
    .replace(/\\longleftrightarrow(?![a-zA-Z])/g, '\\leftrightarrow')
    .replace(/\\(?:lvert|rvert)(?![a-zA-Z])/g, '|')
    .replace(/\\(?:lVert|rVert)(?![a-zA-Z])/g, '\\|')
    .replace(/\\degree(?![a-zA-Z])/g, '^{\\circ}')
    .replace(/\\(?:textcelsius|celsius)(?![a-zA-Z])/g, '^{\\circ}\\mathrm{C}')
    .replace(/\\coloneqq(?![a-zA-Z])/g, ':=')
    .replace(/\\overset(?![a-zA-Z])/g, '\\stackrel')
    .replace(/\\mathscr(?![a-zA-Z])/g, '\\mathcal')
    .replace(/\\var(Delta|Omega|Gamma|Phi|Psi|Sigma|Theta|Lambda|Pi|Xi)(?![a-zA-Z])/g, '\\$1')
    .replace(/\\(big|Big|bigg|Bigg)[lrm](?![a-zA-Z])/g, '\\$1')
    .replace(/\\xrightarrow\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g, (_m, top: string) =>
      top.trim() ? `\\stackrel{${top.trim()}}{\\to}` : '\\to'
    )
    .replace(/\\xleftarrow\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}/g, (_m, top: string) =>
      top.trim() ? `\\stackrel{${top.trim()}}{\\leftarrow}` : '\\leftarrow'
    )
    // Environments unsupported in MathType Toggle TeX
    .replace(/\\(begin|end)\s*\{(?:d|r)cases\*?\}/g, '\\$1{cases}')
    .replace(/\\(begin|end)\s*\{(?:align|flalign|alignat)\*?\}/g, '\\$1{aligned}')
    .replace(/\\(begin|end)\s*\{(?:gather|multline|eqnarray)\*?\}/g, '\\$1{aligned}')
    .replace(/\\(?:begin|end)\s*\{equation\*?\}/g, '')
    .replace(/\\(?:displaystyle|textstyle|scriptstyle|scriptscriptstyle|mathstrut)(?![a-zA-Z])/g, '')
    .replace(/\\(?:bm|boldsymbol)(?![a-zA-Z])/g, '\\mathbf')
    .replace(/\\operatorname(?![a-zA-Z])/g, '\\mathrm');

  out = stripColorMacrosForMathType(out);
  out = unwrapOneArgLatexMacro(out, 'boxed');
  out = unwrapOneArgLatexMacro(out, 'cancel');
  out = unwrapOneArgLatexMacro(out, 'hl');
  out = unwrapOneArgLatexMacro(out, 'fbox');
  out = unwrapOneArgLatexMacro(out, 'textnormal');
  out = unwrapOneArgLatexMacro(out, 'emph');
  return out.replace(/[ \t]{2,}/g, ' ').trim();
}

function stripOuterMathDelimiters(raw: string): string {
  let s = (raw || '').trim();
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s
      .replace(/^(?:\$\$|\\\[|\\\(|(?<!\\)\$)+\s*/, '')
      .replace(/\s*(?:\$\$|\\\]|\\\)|(?<!\\)\$)+$/, '')
      .trim();
  }
  return s;
}

const VIETNAMESE_DIACRITIC_RE = /[À-ỹĐđ]/;
const VIETNAMESE_TEXT_MACROS = new Set([
  'text',
  'mathrm',
  'textbf',
  'textit',
  'textrm',
  'mbox',
  'hbox',
  'operatorname',
]);

/**
 * Checks whether a string contains accented Vietnamese characters (NFC-safe).
 */
export function hasVietnameseDiacritics(text: string): boolean {
  if (!text) return false;
  return VIETNAMESE_DIACRITIC_RE.test(text.normalize('NFC'));
}

function unescapeLatexTextContent(raw: string): string {
  return raw
    .replace(/\\(?:qquad|quad)(?![a-zA-Z])/g, ' ')
    .replace(/\\[,;:!\s]/g, ' ')
    .replace(/\\([%&_#{}])/g, '$1')
    .replace(/\\\\/g, ' ')
    .replace(/[ \t]{2,}/g, ' ');
}

function stripEdgeLatexSpacing(math: string): string {
  return math
    .replace(/^(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+/g, '')
    .replace(/(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+$/g, '')
    .trim();
}

function countParenBalance(math: string, openChar: '(' | '[', closeChar: ')' | ']'): number {
  let balance = 0;
  for (let i = 0; i < math.length; i++) {
    const ch = math[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === openChar) balance++;
    else if (ch === closeChar) balance--;
  }
  return balance;
}

function readBalancedBraces(str: string, openIdx: number): { content: string; endIdx: number } | null {
  if (str[openIdx] !== '{') return null;
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return {
          content: str.slice(openIdx + 1, i),
          endIdx: i + 1,
        };
      }
    }
  }
  return null;
}

interface ParsedMathSegment {
  kind: 'math' | 'text';
  value: string;
}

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
 * Wraps inline math expressions that MathType Toggle TeX might otherwise misparse:
 * - Single numbers: $10$ -> ${10}$, $-3,5$ -> ${-3,5}$
 * - Intervals/segments starting with [: $[a; b]$ -> ${[a; b]}$
 * - Contiguous letter-only tokens (no spaces/operators): $Oxy$ -> ${Oxy}$, $Oxyz$ -> ${Oxyz}$, $ABC$ -> ${ABC}$
 */
export function wrapSpecialInlineMathForMathType(cleanInner: string): string {
  if (!cleanInner) return '';
  if (isWrappedInSingleBraceGroup(cleanInner)) return cleanInner;
  if (/\\begin\s*\{/.test(cleanInner)) return cleanInner;

  // 1. Bọc số đơn trong ngoặc nhọn (VD: 10, -5, 3.5, 3,5, 3{,}5 -> {10})
  if (/^[+-]?\d+(?:(?:[.,]|\{,\})\d+)?$/.test(cleanInner)) {
    return `{${cleanInner}}`;
  }

  // 1b. Bọc dãy số / mẫu số liệu / danh sách liệt kê (VD: 2, 4, 6, 8, 10; 1, 2, 3, 4, 5; 1,5; 2,5; 3,5; 1, 2, \dots, n; a, b, c)
  // trong ngoặc nhọn để MathType Toggle TeX (Alt + \) không bỏ qua do không có toán tử.
  const listItem =
    '(?:[+-]?\\d+(?:(?:[.,]|\\{,\\})\\d+)?|[+-]?\\d*[A-Za-z](?:_(?:\\d+|\\{[^}]+\\}))?|\\\\(?:l?dots|cdots)|\\.\\.\\.)';
  const listSep = '(?:\\s*[,;]\\s*(?:\\\\[,;:!\\s]\\s*)*)';
  if (new RegExp(`^${listItem}(?:${listSep}${listItem})+$`).test(cleanInner)) {
    return `{${cleanInner}}`;
  }

  // 2. Bọc khoảng/đoạn bắt đầu bằng [ trong ngoặc nhọn (VD: [a; b], [0; +\infty) -> {[a; b]})
  if (cleanInner.startsWith('[')) {
    return `{${cleanInner}}`;
  }

  // 3. Bọc các cụm chỉ chứa chữ cái viết liền không có dấu cách hay ký hiệu toán (VD: Oxy, Oxyz, ABC, MNP -> {Oxy})
  if (/^[A-Za-z]{2,}$/.test(cleanInner)) {
    return `{${cleanInner}}`;
  }

  return cleanInner;
}

/**
 * Inserts a space after choice labels A. B. C. D. if immediately followed by opening $ (e.g., A.$x$ -> A. $x$).
 */
export function ensureSpaceAfterChoiceLabelsBeforeMath(text: string): string {
  if (!text) return '';
  return text.replace(/(^|[\s(\[>])([A-D]\.)(?=\$)/g, '$1$2 ');
}

/**
 * Kiểm tra xem nội dung toán trong một ô bảng (table cell) có phải là số nguyên,
 * số thập phân đơn giản hoặc khoảng/đoạn số thuần túy (VD: 5, 12, -3,5, 50%, [2; 4), [10; 15), 10 - 15) hay không.
 * Nếu ĐÚNG -> trả về chuỗi văn bản thường sạch đẹp để xuất dạng TextRun (KHÔNG bọc $...$);
 * Nếu có chứa công thức phức tạp (\frac, \sqrt, \lim, ^, _, biến x/y, \in, \pi, \infty...) -> trả về null.
 */
export function extractPlainTableCellValueForMathType(rawTex: string): string | null {
  if (!rawTex) return null;
  let candidate = sanitizeUtf8ForDocx(rawTex).trim();
  // Gỡ toàn bộ cặp $ / $$ / \(...\) / \[...\] bọc ngoài
  candidate = stripOuterMathDelimiters(candidate)
    .replace(/^(?:\$|\\\[|\\\()+/, '')
    .replace(/(?:\$|\\\]|\\\))+$/, '')
    .trim();
  if (!candidate) return null;

  // Gỡ lớp ngoặc nhọn dư thừa bọc cả biểu thức (VD: {7}, {[10; 15)}, {{12}})
  while (isWrappedInSingleBraceGroup(candidate)) {
    candidate = candidate.slice(1, -1).trim();
  }

  // Chuẩn hóa nhẹ ký hiệu khoảng/số LaTeX cơ bản trước khi kiểm tra
  candidate = candidate
    .replace(/\\(?:left|right|big|Big|bigg|Bigg)\b/g, '')
    .replace(/\\[,;:!\s]/g, ' ')
    .replace(/\\text\s*\{\s*([–—\-])\s*\}/g, '$1')
    .replace(/\{\s*,\s*\}/g, ',')
    .replace(/\{\s*\.\s*\}/g, '.')
    .replace(/\\%/g, '%')
    .replace(/[−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  if (!candidate) return null;
  // Nếu còn bất kỳ lệnh LaTeX (\frac, \sqrt, \lim, \in, \pi, \infty...), mũ/chỉ số (^, _), hay chữ cái biến số -> công thức thực thụ!
  if (/[\\^_{}=<>±×÷·∞α-ωΑ-ΩA-Za-z]/.test(candidate)) {
    return null;
  }

  // 1. Số nguyên hoặc số thập phân đơn giản (có thể kèm dấu +/- hoặc %)
  if (/^[+-]?\d+(?:[.,]\d+)?%?$/.test(candidate)) {
    return candidate;
  }

  // 2. Khoảng / đoạn / nửa khoảng số thuần túy: [2; 4), [4; 6), [10; 15), (0; 5], [1,5; 2,5)
  const intervalMatch = candidate.match(
    /^([\[\(])\s*([+-]?\d+(?:[.,]\d+)?)\s*([;,–-])\s*([+-]?\d+(?:[.,]\d+)?)\s*([\]\)])$/
  );
  if (intervalMatch) {
    const [, openBr, leftNum, sep, rightNum, closeBr] = intervalMatch;
    const formattedSep = sep === ';' || sep === ',' ? `${sep} ` : ` ${sep} `;
    return `${openBr}${leftNum}${formattedSep}${rightNum}${closeBr}`;
  }

  // 3. Miền giá trị số nối bằng gạch ngang (VD: 10 - 15, 20–25)
  const rangeMatch = candidate.match(
    /^([+-]?\d+(?:[.,]\d+)?)\s*([–-])\s*([+-]?\d+(?:[.,]\d+)?)$/
  );
  if (rangeMatch) {
    return `${rangeMatch[1]} ${rangeMatch[2]} ${rangeMatch[3]}`;
  }

  return null;
}

/**
 * Preprocesses a single LaTeX math expression (without outer delimiters) for MathType Toggle TeX:
 * - Normalizes classic LaTeX macros (\dfrac -> \frac, \geqslant -> \geq, \leqslant -> \leq).
 * - Unwraps stray $...$ spans containing accented Vietnamese with NO LaTeX backslash command (currency $ leak).
 * - Automatically extracts Vietnamese accented text inside \text{...}, \mathrm{...}, etc. outside $...$,
 *   cleaning redundant \quad / \qquad spacing and moving enclosing parentheses around Vietnamese conditions outside $...$.
 * - Wraps single numbers ($10$ -> ${10}$) and intervals starting with $[ ($[a; b]$ -> ${[a; b]}$) in braces.
 * - Inside table cells (`options.inTableCell === true`): unwraps plain numbers/decimals/numeric intervals to plain text
 *   (NO `$...$`), and guarantees complex formulas use ONLY single `$...$` (never `$$...$$`).
 */
export function preprocessMathTokenForMathType(
  rawTex: string,
  isBlock: boolean = false,
  options?: { inTableCell?: boolean }
): string {
  if (!rawTex) return '';

  const inTableCell = Boolean(options?.inTableCell);
  if (inTableCell) {
    const plainCellValue = extractPlainTableCellValueForMathType(rawTex);
    if (plainCellValue !== null) {
      return plainCellValue;
    }
  }

  const normalizedRaw = sanitizeUtf8ForDocx(rawTex);
  const rawInner = normalizedRaw
    .replace(/^(?:\$\$|\\\[|\\\(|(?<!\\)\$)+/, '')
    .replace(/(?:\$\$|\\\]|\\\)|(?<!\\)\$)+$/, '');
  const hadLeadingSpace = /^[ \t]+/.test(rawInner);
  const hadTrailingSpace = /[ \t]+$/.test(rawInner);

  // Step 0: Quy đổi toàn bộ ký hiệu toán học Unicode (⇔, ⇒, ⇐, →, ≤, ≥, ≠, ∈, ±, ·, ×, ∞)
  // sang lệnh LaTeX ASCII chuẩn TRƯỚC KHI chạy bước kiểm tra / tách tiếng Việt.
  const inner = normalizeClassicLatexForMathType(stripOuterMathDelimiters(normalizedRaw))
    .replace(/(?<!\\)\$/g, '')
    .replace(/\\\[|\\\]|\\\(|\\\)/g, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (!inner) return '';

  // Rule 4: Nếu cụm $...$ chứa chữ tiếng Việt có dấu nhưng KHÔNG chứa lệnh LaTeX (\) (do lẻ dấu $ tiền tệ),
  // gỡ cặp $ để trả về văn bản thuần (giữ nguyên khoảng trắng biên để tránh dính chữ), tránh MathType nuốt chữ tiếng Việt.
  if (VIETNAMESE_DIACRITIC_RE.test(inner) && !inner.includes('\\')) {
    return `${hadLeadingSpace ? ' ' : ''}${inner}${hadTrailingSpace ? ' ' : ''}`;
  }

  // Fast path: pure ASCII / standard math symbols (including \Leftrightarrow, \Rightarrow, \text{cm}, etc.)
  // Always wrap every MathType formula in EXACTLY one single tight `$...$` pair (no `$$...$$`, no inner padding).
  if (!VIETNAMESE_DIACRITIC_RE.test(inner)) {
    const repaired = repairLatexSyntaxForMathType(inner).replace(/\r?\n+/g, ' ').trim();
    if (!repaired) return '';
    return `$${wrapSpecialInlineMathForMathType(repaired)}$`;
  }

  // Step 1: Tokenize inner LaTeX into math vs. Vietnamese text segments at top-level (braceDepth === 0, envDepth === 0)
  const rawSegments: ParsedMathSegment[] = [];
  let mathBuf = '';
  let braceDepth = 0;
  let envDepth = 0;
  let i = 0;

  const flushMath = () => {
    if (mathBuf) {
      rawSegments.push({ kind: 'math', value: mathBuf });
      mathBuf = '';
    }
  };

  while (i < inner.length) {
    const ch = inner[i];

    if (ch === '\\') {
      // Read command name
      let j = i + 1;
      while (j < inner.length && /[a-zA-Z]/.test(inner[j])) {
        j++;
      }
      const cmd = inner.slice(i + 1, j);

      // Track LaTeX environments (\begin{...} / \end{...}) so we never split mid-environment
      if (cmd === 'begin' || cmd === 'end') {
        let k = j;
        while (k < inner.length && /\s/.test(inner[k])) k++;
        const grp = readBalancedBraces(inner, k);
        if (grp) {
          if (cmd === 'begin') envDepth++;
          else envDepth = Math.max(0, envDepth - 1);
          mathBuf += inner.slice(i, grp.endIdx);
          i = grp.endIdx;
          continue;
        }
      }

      // Extract \text{...}, \mathrm{...}, etc. containing Vietnamese diacritics at top-level
      if (braceDepth === 0 && envDepth === 0 && VIETNAMESE_TEXT_MACROS.has(cmd)) {
        let k = j;
        while (k < inner.length && /\s/.test(inner[k])) k++;
        const grp = readBalancedBraces(inner, k);
        if (grp && VIETNAMESE_DIACRITIC_RE.test(grp.content)) {
          flushMath();
          const cleanedText = unescapeLatexTextContent(grp.content);
          if (cleanedText.trim()) {
            rawSegments.push({ kind: 'text', value: cleanedText });
          }
          i = grp.endIdx;
          continue;
        }
      }

      // Escaped single non-letter character (e.g., \, \; \{ \})
      if (j === i + 1 && j < inner.length) {
        mathBuf += inner.slice(i, i + 2);
        i += 2;
      } else {
        mathBuf += inner.slice(i, j);
        i = j;
      }
      continue;
    }

    // Handle redundant top-level brace group wrapping a Vietnamese \text{...}: {\text{với } ...}
    if (ch === '{' && braceDepth === 0 && envDepth === 0) {
      const grp = readBalancedBraces(inner, i);
      if (grp) {
        const trimmedGrp = grp.content.trim();
        const macroMatch = trimmedGrp.match(/^\\(text|mathrm|textbf|textit|textrm|mbox|hbox|operatorname)\s*\{([\s\S]*)\}$/);
        if (macroMatch && VIETNAMESE_DIACRITIC_RE.test(macroMatch[2])) {
          flushMath();
          const cleanedText = unescapeLatexTextContent(macroMatch[2]);
          if (cleanedText.trim()) {
            rawSegments.push({ kind: 'text', value: cleanedText });
          }
          i = grp.endIdx;
          continue;
        }
      }
      braceDepth++;
      mathBuf += ch;
      i++;
      continue;
    }

    if (ch === '{') {
      braceDepth++;
      mathBuf += ch;
      i++;
      continue;
    }

    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      mathBuf += ch;
      i++;
      continue;
    }

    // Extract naked accented Vietnamese words written directly in top-level math without \text{...}
    if (braceDepth === 0 && envDepth === 0 && /[A-Za-zÀ-ỹĐđ]/.test(ch)) {
      let j = i;
      while (j < inner.length && /[A-Za-zÀ-ỹĐđ]/.test(inner[j])) {
        j++;
      }
      const word = inner.slice(i, j);
      if (VIETNAMESE_DIACRITIC_RE.test(word)) {
        flushMath();
        rawSegments.push({ kind: 'text', value: word });
        i = j;
        continue;
      }
      mathBuf += word;
      i = j;
      continue;
    }

    mathBuf += ch;
    i++;
  }
  flushMath();

  // If no top-level Vietnamese text was extracted (e.g., only inside nested \begin{cases}), return safely
  if (!rawSegments.some((s) => s.kind === 'text')) {
    const repaired = repairLatexSyntaxForMathType(inner).replace(/\r?\n+/g, ' ').trim();
    if (!repaired) return '';
    return `$${repaired}$`;
  }

  // Step 2: Merge adjacent text segments separated only by whitespace / spacing macros
  const merged: ParsedMathSegment[] = [];
  for (const seg of rawSegments) {
    if (
      seg.kind === 'math' &&
      merged.length > 0 &&
      merged[merged.length - 1].kind === 'text' &&
      !stripEdgeLatexSpacing(seg.value)
    ) {
      if (!/\s$/.test(merged[merged.length - 1].value)) {
        merged[merged.length - 1].value += ' ';
      }
      continue;
    }
    if (seg.kind === 'text' && merged.length > 0 && merged[merged.length - 1].kind === 'text') {
      const prev = merged[merged.length - 1].value;
      const needsSpace = prev && !/\s$/.test(prev) && !/^[\s.,;:!?)\]}]/.test(seg.value);
      merged[merged.length - 1].value = prev + (needsSpace ? ' ' : '') + seg.value;
    } else {
      merged.push({ ...seg });
    }
  }

  // Step 3: Clean \quad / \qquad / spacing macros & move unmatched enclosing parens/punctuation outside $...$
  const cleaned: ParsedMathSegment[] = [];
  let pendingCloseParens = 0;
  let pendingCloseBrackets = 0;

  for (let idx = 0; idx < merged.length; idx++) {
    const seg = merged[idx];
    const nextSeg = merged[idx + 1];

    if (seg.kind === 'math') {
      let val = seg.value;

      // If preceded by extracted text, strip leading spacing macros & peel leading punctuation/closers
      if (cleaned.length > 0 && cleaned[cleaned.length - 1].kind === 'text') {
        val = val.replace(/^(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+/g, '');

        // Peel leading unmatched closing ) or ] (with optional \right)
        let peeledLeading = true;
        while (peeledLeading) {
          peeledLeading = false;
          const closeParenMatch = val.match(/^(?:\\right\s*)?\)/);
          if (closeParenMatch && (pendingCloseParens > 0 || countParenBalance(val, '(', ')') < 0)) {
            cleaned[cleaned.length - 1].value = cleaned[cleaned.length - 1].value.replace(/\s+$/, '') + ')';
            if (pendingCloseParens > 0) pendingCloseParens--;
            val = val.slice(closeParenMatch[0].length).replace(/^(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+/g, '');
            peeledLeading = true;
            continue;
          }
          const closeBracketMatch = val.match(/^(?:\\right\s*)?\]/);
          if (closeBracketMatch && (pendingCloseBrackets > 0 || countParenBalance(val, '[', ']') < 0)) {
            cleaned[cleaned.length - 1].value = cleaned[cleaned.length - 1].value.replace(/\s+$/, '') + ']';
            if (pendingCloseBrackets > 0) pendingCloseBrackets--;
            val = val.slice(closeBracketMatch[0].length).replace(/^(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+/g, '');
            peeledLeading = true;
            continue;
          }
          const punctMatch = val.match(/^([,;:.!?]+)/);
          if (punctMatch) {
            cleaned[cleaned.length - 1].value =
              cleaned[cleaned.length - 1].value.replace(/\s+$/, '') + punctMatch[1];
            val = val.slice(punctMatch[0].length).replace(/^(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+/g, '');
            peeledLeading = true;
          }
        }
      }

      // If followed by extracted text, strip trailing spacing macros & peel unmatched opening ( or [ and trailing punctuation
      let prependedToNextText = '';
      if (nextSeg && nextSeg.kind === 'text') {
        val = val.replace(/(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+$/g, '');

        const openParenMatch = val.match(/(?:\\left\s*)?\($/);
        if (openParenMatch && countParenBalance(val, '(', ')') > 0) {
          val = val
            .slice(0, val.length - openParenMatch[0].length)
            .replace(/(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+$/g, '');
          prependedToNextText = '(';
          pendingCloseParens++;
        } else {
          const openBracketMatch = val.match(/(?:\\left\s*)?\[$/);
          if (openBracketMatch && countParenBalance(val, '[', ']') > 0) {
            val = val
              .slice(0, val.length - openBracketMatch[0].length)
              .replace(/(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+$/g, '');
            prependedToNextText = '[';
            pendingCloseBrackets++;
          }
        }

        const trailingPunctMatch = val.match(/([,;:])$/);
        if (trailingPunctMatch) {
          val = val
            .slice(0, val.length - 1)
            .replace(/(?:\s|\\(?:qquad|quad)(?![a-zA-Z])|\\[,;:!\s])+$/g, '');
          prependedToNextText = `${trailingPunctMatch[1]} ${prependedToNextText}`.replace(/\s+$/, prependedToNextText ? '' : ' ');
        }
      }

      // If we have pending closing parens/brackets and this math segment ends with an unmatched ) or ], peel it into a trailing text segment
      let trailingTextAfterMath = '';
      let peeledTrailing = true;
      while (peeledTrailing) {
        peeledTrailing = false;
        const endParenMatch = val.match(/(?:\\right\s*)?\)$/);
        if (endParenMatch && pendingCloseParens > 0 && countParenBalance(val, '(', ')') < 0) {
          val = val.slice(0, val.length - endParenMatch[0].length);
          trailingTextAfterMath = ')' + trailingTextAfterMath;
          pendingCloseParens--;
          peeledTrailing = true;
          continue;
        }
        const endBracketMatch = val.match(/(?:\\right\s*)?\]$/);
        if (endBracketMatch && pendingCloseBrackets > 0 && countParenBalance(val, '[', ']') < 0) {
          val = val.slice(0, val.length - endBracketMatch[0].length);
          trailingTextAfterMath = ']' + trailingTextAfterMath;
          pendingCloseBrackets--;
          peeledTrailing = true;
        }
      }

      val = stripEdgeLatexSpacing(val);
      if (val) {
        cleaned.push({ kind: 'math', value: val });
      }
      if (trailingTextAfterMath) {
        cleaned.push({ kind: 'text', value: trailingTextAfterMath });
      }
      if (prependedToNextText && nextSeg && nextSeg.kind === 'text') {
        const nextTrimLead = nextSeg.value.replace(/^\s+/, '');
        nextSeg.value =
          prependedToNextText === '(' || prependedToNextText === '['
            ? `${prependedToNextText}${nextTrimLead}`
            : `${prependedToNextText}${nextSeg.value}`;
      }
    } else {
      const txt = seg.value.replace(/[ \t]{2,}/g, ' ');
      if (txt.trim() || /^[.,;:!?)\]]+$/.test(txt)) {
        if (cleaned.length > 0 && cleaned[cleaned.length - 1].kind === 'text') {
          const prev = cleaned[cleaned.length - 1].value;
          const needsSpace = prev && !/[\s(\[]$/.test(prev) && !/^[\s.,;:!?)\]]/.test(txt);
          cleaned[cleaned.length - 1].value = prev + (needsSpace ? ' ' : '') + txt;
        } else {
          cleaned.push({ kind: 'text', value: txt });
        }
      }
    }
  }

  // Step 4: Reassemble segments cleanly into pure ASCII math (single tight `$...$`) + plain Vietnamese text
  let output = '';

  for (let idx = 0; idx < cleaned.length; idx++) {
    const seg = cleaned[idx];
    if (seg.kind === 'math') {
      const cleanVal = repairLatexSyntaxForMathType(seg.value.trim()).replace(/\r?\n+/g, ' ').trim();
      if (!cleanVal) continue;
      const wrapped = `$${wrapSpecialInlineMathForMathType(cleanVal)}$`;
      if (output && !/[\s(\[{]$/.test(output)) {
        output += ' ';
      }
      output += wrapped;
    } else {
      const textVal = seg.value;
      const trimmedLead = textVal.replace(/^\s+/, '');
      if (!trimmedLead) continue;

      if (!output) {
        output += trimmedLead;
      } else if (/^[.,;:!?)\]}]/.test(trimmedLead)) {
        output = output.replace(/\s+$/, '') + trimmedLead;
      } else {
        if (!/[\s(\[{]$/.test(output)) {
          output += ' ';
        }
        output += trimmedLead;
      }
    }
  }

  return output.replace(/[ \t]{2,}/g, ' ').trim();
}

function normalizeConnectorArrowToLatex(rawArrow: string): string {
  const a = rawArrow.trim().replace(/^\$+|\$+$/g, '').trim();
  if (a === '⇔' || a === '⟺' || a === '<=>' || /^\\(?:Leftrightarrow|LeftRightArrow|iff)$/i.test(a)) {
    return '\\Leftrightarrow';
  }
  if (a === '⇒' || a === '⟹' || a === '=>' || /^\\(?:Rightarrow|RightArrow|implies)$/i.test(a)) {
    return '\\Rightarrow';
  }
  if (a === '⇐' || a === '⟸' || /^\\(?:Leftarrow|LeftArrow)$/i.test(a)) {
    return '\\Leftarrow';
  }
  if (a === '→' || a === '⟶' || /^\\(?:to|rightarrow)$/i.test(a)) {
    return '\\to';
  }
  return a;
}

/**
 * Merges consecutive inline math formulas joined by logical arrows (⇔, ⇒, ⇐, →, \Leftrightarrow,
 * \Rightarrow, \Leftarrow, \iff, \implies, $\Leftrightarrow$, etc.) into ONE single $...$
 * so MathType Toggle TeX translates the entire chain (e.g. "$3n - 5 = 100 \Leftrightarrow 3n = 105 \Leftrightarrow n = 35$")
 * as a single seamless equation.
 */
export function mergeMathArrowChainsForMathType(content: string): string {
  if (!content) return '';
  let s = sanitizeUtf8ForDocx(content);

  // Normalize \(...\) into $...$ first so chains like \(A\) ⇔ \(B\) merge identically to $A$ ⇔ $B$
  s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => {
    const clean = inner.replace(/[\r\n]+/g, ' ').trim();
    return clean ? `$${clean}$` : '';
  });

  const ARROW_TOKEN =
    '(?:[⇔⟺⇒⟹⇐⟸]|<=>|=>|\\\\(?:Leftrightarrow|Rightarrow|Leftarrow|RightArrow|LeftArrow|LeftRightArrow|iff|implies)(?![a-zA-Z]))';

  let prev = '';
  let guard = 0;
  while (prev !== s && guard++ < 25) {
    prev = s;

    // 1. $A$ ⇔ $B$, $A$ \Leftrightarrow $B$, $A$ $\Leftrightarrow$ $B$, $A$ → $B$
    s = s.replace(
      new RegExp(
        `(?<!\\$)\\$([^$\\r\\n]+?)\\$(?!\\$)[ \\t]*(?:(?:(?<!\\$)\\$[ \\t]*(${ARROW_TOKEN}|[→⟶]|\\\\(?:to|rightarrow)(?![a-zA-Z]))[ \\t]*\\$(?!\\$))|(${ARROW_TOKEN}|[→⟶]|\\\\(?:to|rightarrow)(?![a-zA-Z])))[ \\t]*(?<!\\$)\\$([^$\\r\\n]+?)\\$(?!\\$)`,
        'g'
      ),
      (_m, a: string, arrow1: string, arrow2: string, b: string) => {
        const arrowLatex = normalizeConnectorArrowToLatex(arrow1 || arrow2);
        return `$${a.trim()} ${arrowLatex} ${b.trim()}$`;
      }
    );

    // 2. $A \Leftrightarrow$ $B$ or $A$ $\Leftrightarrow B$
    s = s.replace(
      /(?<!\$)\$([^$\r\n]+?)\$(?!\$)[ \t]*(?<!\$)\$([^$\r\n]+?)\$(?!\$)/g,
      (match, a: string, b: string) => {
        const aTrim = a.trim();
        const bTrim = b.trim();
        const aEndsWithArrow = /(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies))\s*$/.test(aTrim);
        const bStartsWithArrow = /^\s*(?:[⇔⟺⇒⟹⇐⟸]|\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies)(?![a-zA-Z]))/.test(bTrim);
        if (aEndsWithArrow || bStartsWithArrow) {
          return `$${aTrim} ${bTrim}$`;
        }
        return match;
      }
    );

    // 3. Leading standalone arrow right before inline math: "⇔ $n = 35$" -> "$\Leftrightarrow n = 35$"
    s = s.replace(
      new RegExp(`(^|[\\s:;,.(\\[])(${ARROW_TOKEN})[ \\t]*(?<!\\$)\\$([^$\\r\\n]+?)\\$(?!\\$)`, 'g'),
      (_m, lead: string, arrow: string, b: string) => {
        const arrowLatex = normalizeConnectorArrowToLatex(arrow);
        return `${lead}$${arrowLatex} ${b.trim()}$`;
      }
    );

    // 4. Trailing standalone arrow right after inline math: "$3n = 105$ ⇔" -> "$3n = 105 \Leftrightarrow$"
    s = s.replace(
      new RegExp(`(?<!\\$)\\$([^$\\r\\n]+?)\\$(?!\\$)[ \\t]*(${ARROW_TOKEN})(?=[\\s:;,.\\])]|$)`, 'g'),
      (_m, a: string, arrow: string) => {
        const arrowLatex = normalizeConnectorArrowToLatex(arrow);
        return `$${a.trim()} ${arrowLatex}$`;
      }
    );
  }

  return s;
}

const OUTSIDE_MATH_UNICODE_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/[⇔⟺]/g, '$\\Leftrightarrow$'],
  [/[⇒⟹]/g, '$\\Rightarrow$'],
  [/[⇐⟸]/g, '$\\Leftarrow$'],
  [/[→⟶]/g, '$\\to$'],
  [/[≤⩽]/g, '$\\le$'],
  [/[≥⩾]/g, '$\\ge$'],
  [/≠/g, '$\\ne$'],
  [/∈/g, '$\\in$'],
  [/±/g, '$\\pm$'],
  [/×/g, '$\\times$'],
  [/∞/g, '$\\infty$'],
];

/**
 * Converts any remaining raw Unicode math symbols OUTSIDE $...$ / $$...$$ into ASCII LaTeX
 * ($...$) so zero raw Unicode math glyphs (like ⇔) can ever leak into .docx in 'latex' mode.
 */
function convertOutsideUnicodeMathToLatex(content: string): string {
  if (!content) return '';
  const parts = content.split(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|(?<!\$)\$(?!\$)[^$\r\n]+?(?<!\$)\$(?!\$))/g);
  for (let i = 0; i < parts.length; i += 2) {
    let seg = parts[i];
    if (!seg) continue;
    // Convert middle dot · / ⋅ between math/numeric operands outside $...$ (e.g. 2 · 3) -> $\cdot$
    seg = seg.replace(/([0-9A-Za-z)\]}])[ \t]*[·⋅][ \t]*([0-9A-Za-z(\[{])/g, '$1 $\\cdot$ $2');
    for (const [pattern, replacement] of OUTSIDE_MATH_UNICODE_MAP) {
      seg = seg.replace(pattern, replacement);
    }
    // Also wrap any naked \Leftrightarrow / \Rightarrow / \Leftarrow outside $...$
    seg = seg.replace(
      /(?<![\\$A-Za-z])(\\(?:Leftrightarrow|Rightarrow|Leftarrow|iff|implies))(?![A-Za-z$])/g,
      (_m, cmd: string) => `$${normalizeConnectorArrowToLatex(cmd)}$`
    );
    parts[i] = seg;
  }
  return parts.join('');
}

interface DollarDelimiterEdit {
  start: number;
  end: number;
  replacement: string;
}

const STANDALONE_MATH_LINE_RE =
  /^([\s\u00A0\u200B\uFEFF]*)((?:(?<!\\)\$[\s\u00A0\u200B\uFEFF]*)+)([^\r\n]*?)((?:[\s\u00A0\u200B\uFEFF]*(?<!\\)\$)+)([\s\u00A0\u200B\uFEFF.,;:]*)$/;

function isUnescapedDollarAt(str: string, idx: number): boolean {
  if (idx < 0 || idx >= str.length || str[idx] !== '$') return false;
  let bsCount = 0;
  for (let k = idx - 1; k >= 0 && str[k] === '\\'; k--) {
    bsCount++;
  }
  return bsCount % 2 === 0;
}

function countUnescapedDollars(str: string, fromIdx: number = 0): number {
  let count = 0;
  for (let i = fromIdx; i < str.length; i++) {
    if (isUnescapedDollarAt(str, i)) count++;
  }
  return count;
}

/**
 * Computes exact non-overlapping character-range edits to normalize `$` / `$$` delimiters on a single line:
 * - For a standalone single-formula line, REPLACES the entire old opening/closing delimiter cluster
 *   (`$`, `$$`, `$$$`, `$ $`, `$ $$`, `$$ $`, etc.) with exact tight `$$...$$` (when upgrading to Display Style
 *   or collapsing excess `$`) — never stacking `$` on top of existing delimiters.
 * - For a non-standalone line (formula inside a sentence or with other text), collapses any stacked/excess
 *   delimiter cluster (`$$$...$$$`, `$ $...$ $`, `$ $$...$$ $`, `$$...$$`, etc.) down to a single tight `$...$`
 *   without disturbing adjacent valid inline pairs like `$a = 1$ $b = 2$`.
 */
function collectDollarDelimiterEditsForLine(
  line: string,
  upgradeStandaloneInline: boolean,
  singleDollarOnly: boolean = true
): DollarDelimiterEdit[] {
  if (!line || !line.includes('$')) return [];

  // 1. Standalone single-formula line (ignoring outer whitespace and optional trailing . , ; :)
  const standaloneMatch = line.match(STANDALONE_MATH_LINE_RE);
  if (standaloneMatch) {
    const lead = standaloneMatch[1];
    const openCluster = standaloneMatch[2];
    const innerRaw = standaloneMatch[3];
    const closeCluster = standaloneMatch[4];
    const trail = standaloneMatch[5] || '';
    const innerTrimmed = innerRaw.trim();

    if (innerTrimmed && countUnescapedDollars(innerRaw) === 0) {
      const openCount = countUnescapedDollars(openCluster);
      const closeCount = countUnescapedDollars(closeCluster);
      const isVietnameseCurrencyLeak =
        openCount === 1 &&
        closeCount === 1 &&
        VIETNAMESE_DIACRITIC_RE.test(innerTrimmed) &&
        !innerTrimmed.includes('\\');

      const openStart = lead.length;
      const innerLeadWsLen = innerRaw.length - innerRaw.trimStart().length;
      const innerTrailWsLen = innerRaw.length - innerRaw.trimEnd().length;
      const openEnd = openStart + openCluster.length + innerLeadWsLen;
      const closeStart = openStart + openCluster.length + innerRaw.length - innerTrailWsLen;
      const closeEnd = openStart + openCluster.length + innerRaw.length + closeCluster.length;

      if (isVietnameseCurrencyLeak) {
        // Unwrap stray $...$ around pure Vietnamese text (no LaTeX command) so MathType never stalls
        return [
          { start: openStart, end: openEnd, replacement: '' },
          { start: closeStart, end: closeEnd, replacement: '' },
        ];
      }

      const useDisplay = !singleDollarOnly && (upgradeStandaloneInline || openCount >= 2 || closeCount >= 2);
      const targetDelim = useDisplay ? '$$' : '$';

      // When upgrading a standalone paragraph to Display Style ($$...$$), absorb any lone trailing
      // punctuation (.,;:) right before closing $$ so ZERO non-whitespace characters sit outside $$
      // (prevents MathType from popping up "Convert To Inline Style?" on lines like "$$x = 1$$.").
      const trailPunct = useDisplay ? trail.replace(/[\s\u00A0\u200B\uFEFF]+/g, '') : '';
      const effectiveCloseEnd = trailPunct ? closeEnd + trail.length : closeEnd;
      const effectiveCloseReplacement = trailPunct ? `${trailPunct}${targetDelim}` : targetDelim;

      const edits: DollarDelimiterEdit[] = [];
      if (line.slice(openStart, openEnd) !== targetDelim) {
        edits.push({ start: openStart, end: openEnd, replacement: targetDelim });
      }
      if (line.slice(closeStart, effectiveCloseEnd) !== effectiveCloseReplacement) {
        edits.push({ start: closeStart, end: effectiveCloseEnd, replacement: effectiveCloseReplacement });
      }
      return edits;
    }
  }

  // 2. Non-standalone line: left-to-right parity-aware scanner to collapse excess $ around inline formulas
  const edits: DollarDelimiterEdit[] = [];
  const HWS_RE = /[ \t\u00A0\u200B\uFEFF]/;
  const BOUNDARY_AFTER_CLOSE_RE = /[\s\u00A0\u200B\uFEFF.,;:!?)\]}]/;
  let i = 0;

  while (i < line.length) {
    if (!isUnescapedDollarAt(line, i)) {
      i++;
      continue;
    }

    // Read opening delimiter cluster (contiguous $ or $ separated only by horizontal spaces)
    const openStart = i;
    let openEnd = i + 1;
    let openCount = 1;
    let openHasSpace = false;

    while (openEnd < line.length) {
      let wsEnd = openEnd;
      while (wsEnd < line.length && HWS_RE.test(line[wsEnd])) wsEnd++;
      if (wsEnd < line.length && isUnescapedDollarAt(line, wsEnd)) {
        if (wsEnd > openEnd) openHasSpace = true;
        openEnd = wsEnd + 1;
        openCount++;
      } else {
        break;
      }
    }

    // Skip inner horizontal whitespace after opening delimiter
    let bodyStart = openEnd;
    while (bodyStart < line.length && HWS_RE.test(line[bodyStart])) bodyStart++;

    // Find next unescaped $ that starts the closing delimiter
    let closeStart = -1;
    for (let k = bodyStart; k < line.length; k++) {
      if (isUnescapedDollarAt(line, k)) {
        closeStart = k;
        break;
      }
    }
    if (closeStart < 0) break;

    let bodyEnd = closeStart;
    while (bodyEnd > bodyStart && HWS_RE.test(line[bodyEnd - 1])) bodyEnd--;
    if (bodyEnd <= bodyStart) {
      i = closeStart + 1;
      continue;
    }

    const bodyText = line.slice(bodyStart, bodyEnd);

    // Read immediately adjacent tight closing $
    let tightEnd = closeStart;
    while (tightEnd < line.length && isUnescapedDollarAt(line, tightEnd)) tightEnd++;
    const tightCount = tightEnd - closeStart;

    let closeEnd = closeStart + 1;
    let closeCount = 1;

    if (openCount === 1) {
      if (
        tightCount >= 2 &&
        (tightEnd === line.length || BOUNDARY_AFTER_CLOSE_RE.test(line[tightEnd])) &&
        countUnescapedDollars(line, closeStart + 1) % 2 === 1
      ) {
        closeEnd = tightEnd;
        closeCount = tightCount;
      }
    } else {
      closeEnd = tightEnd;
      closeCount = tightCount;

      // Absorb trailing spaced closing $ (e.g. "$ $x = 1$ $", "$ $$x = 1$$ $", "$$ $x = 1$ $$")
      while (closeCount < openCount) {
        let wsEnd = closeEnd;
        while (wsEnd < line.length && HWS_RE.test(line[wsEnd])) wsEnd++;
        if (wsEnd >= line.length || !isUnescapedDollarAt(line, wsEnd)) break;

        let nextTightEnd = wsEnd;
        while (nextTightEnd < line.length && isUnescapedDollarAt(line, nextTightEnd)) nextTightEnd++;
        const afterNextIsBoundary =
          nextTightEnd === line.length || BOUNDARY_AFTER_CLOSE_RE.test(line[nextTightEnd]);
        const remainingOdd = countUnescapedDollars(line, closeEnd) % 2 === 1;

        if (openHasSpace || afterNextIsBoundary || remainingOdd) {
          closeCount += nextTightEnd - wsEnd;
          closeEnd = nextTightEnd;
        } else {
          break;
        }
      }
    }

    const isVietnameseCurrencyLeak =
      openCount === 1 &&
      closeCount === 1 &&
      VIETNAMESE_DIACRITIC_RE.test(bodyText) &&
      !bodyText.includes('\\');

    if (!isVietnameseCurrencyLeak) {
      if (line.slice(openStart, bodyStart) !== '$') {
        edits.push({ start: openStart, end: bodyStart, replacement: '$' });
      }
      if (line.slice(bodyEnd, closeEnd) !== '$') {
        edits.push({ start: bodyEnd, end: closeEnd, replacement: '$' });
      }
    }

    i = closeEnd;
  }

  return edits;
}

function applyStringEdits(text: string, edits: DollarDelimiterEdit[]): string {
  if (edits.length === 0) return text;
  let out = text;
  for (let i = edits.length - 1; i >= 0; i--) {
    const { start, end, replacement } = edits[i];
    out = out.slice(0, start) + replacement + out.slice(end);
  }
  return out;
}

/**
 * Final normalization pass that collapses all excess or space-separated `$` delimiter clusters
 * (e.g. `$$$...$$$`, `$ $...$ $`, `$ $$...$$ $`, `$$ $...$ $$`, `$$ ... $$`) into a single canonical pair:
 * - `$$...$$` (tight, no inner whitespace) for standalone single-formula lines / display blocks
 * - `$...$` (tight, no inner whitespace) for inline formulas inside a sentence
 */
export function normalizeExcessDollarDelimitersForMathType(
  content: string,
  options?: { upgradeStandaloneInline?: boolean; singleDollarOnly?: boolean }
): string {
  if (!content || !content.includes('$')) return content || '';
  const singleDollarOnly = options?.singleDollarOnly ?? true;
  const upgradeStandaloneInline = singleDollarOnly ? false : Boolean(options?.upgradeStandaloneInline);
  const blockDelim = singleDollarOnly ? '$' : '$$';

  // 1. Collapse multi-line stacked display delimiter blocks (e.g. "$$$\n...\n$$$" or "$ $$\n...\n$$ $")
  //    and strip internal newlines inside `\begin{cases}...\end{cases}` so formulas stay single-line.
  let normalized = content.replace(
    /(^|\r?\n)([ \t\u00A0\u200B\uFEFF]*)(?:(?<!\\)\$[ \t\u00A0\u200B\uFEFF]*){2,}([^$]*\r?\n[^$]*?)(?:[ \t\u00A0\u200B\uFEFF]*(?<!\\)\$){2,}([ \t\u00A0\u200B\uFEFF.,;:]*)(?=\r?\n|$)/g,
    (full, lead: string, indent: string, body: string, trail: string) => {
      const trimmedBody = body.replace(/\r?\n+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
      if (!trimmedBody) return full;
      return `${lead}${indent}${blockDelim}${trimmedBody}${blockDelim}${trail}`;
    }
  );

  // 2. Normalize each line individually while preserving original line endings
  const parts = normalized.split(/(\r?\n)/);
  for (let idx = 0; idx < parts.length; idx += 2) {
    const line = parts[idx];
    if (!line || !line.includes('$')) continue;
    const edits = collectDollarDelimiterEditsForLine(line, upgradeStandaloneInline, singleDollarOnly);
    if (edits.length > 0) {
      parts[idx] = applyStringEdits(line, edits);
    }
  }

  return parts.join('');
}

/**
 * Preprocesses an entire HTML or plain-text string containing LaTeX delimiters
 * ($$...$$, \[...\], \(...\), $...$) for MathType export (both Web and Electron):
 * 1. Repairs corrupted LaTeX tokens (`|begin{cases}`, `|frac`, `|infty`, `|text`, `\\lim`, `\\frac`, `lfrac`, `\_`, `S...S`, `$\$`, `\$`),
 *    flattens newlines inside `\begin{cases}...\end{cases}` onto ONE logical line, and collapses `$$` -> single `$`.
 * 2. Converts ALL Unicode math symbols (⇔, ⇒, ⇐, →, ≤, ≥, ≠, ∈, ±, ·, ×, ∞) to ASCII LaTeX commands FIRST.
 * 3. Keeps logical arrow chains (\Leftrightarrow, \Rightarrow, \Leftarrow) inside ONE single $...$.
 * 4. Ensures space after A. B. C. D. before opening $.
 * 5. Wraps single numbers ($10$ -> ${10}$), data lists ($2, 4, 6$ -> ${2, 4, 6}$), and intervals ($[a; b]$ -> ${[a; b]}$).
 * 6. Unwraps stray $...$ containing accented Vietnamese with no LaTeX command (\).
 * 7. Separates \text{...} / \mathrm{...} containing accented Vietnamese outside $...$ & removes extra \quad/\qquad.
 * 8. Runs a final delimiter-normalization pass guaranteeing exact single tight `$...$` wrapping with zero inner spaces.
 */
export function preprocessLatexStringForMathType(content: string): string {
  if (!content) return '';

  // Step 0: Repair corrupted LaTeX tokens, flatten \begin{cases} newlines, and collapse excess `$` / `$\$` / `\$` -> single `$`
  const sanitizedInput = sanitizeLatexForMathTypeTextRun(content);

  // Wrap any naked \begin{cases}...\end{cases} sitting outside $...$ so it becomes a single `$...$` formula
  const withCasesWrapped = sanitizedInput.replace(
    /\\begin\s*\{cases\}[\s\S]*?\\end\s*\{cases\}/g,
    (match, offset: number) => {
      const before = sanitizedInput.slice(0, offset);
      const flat = match.replace(/\r?\n+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
      return countUnescapedDollars(before) % 2 === 0 ? `$${flat}$` : flat;
    }
  );

  const preNormalized = normalizeExcessDollarDelimitersForMathType(withCasesWrapped, {
    upgradeStandaloneInline: false,
    singleDollarOnly: true,
  });

  // Step 1: UTF-8 cleanup + merge arrow chains BEFORE per-token processing so ⇔ / \Leftrightarrow never splits
  const merged = mergeMathArrowChainsForMathType(preNormalized);
  const asciiOutside = convertOutsideUnicodeMathToLatex(merged);
  const reMerged = mergeMathArrowChainsForMathType(asciiOutside);

  const replaceInlineMathTokens = (input: string): string => {
    let out = '';
    let i = 0;
    while (i < input.length) {
      if (isUnescapedDollarAt(input, i) && input[i + 1] !== '$') {
        let j = i + 1;
        while (j < input.length && input[j] !== '\r' && input[j] !== '\n') {
          if (isUnescapedDollarAt(input, j)) break;
          j++;
        }
        if (j < input.length && isUnescapedDollarAt(input, j) && input[j + 1] !== '$') {
          const inner = input.slice(i + 1, j);
          if (inner.length > 0) {
            out += preprocessMathTokenForMathType(inner, false);
            i = j + 1;
            continue;
          }
        }
      }
      out += input[i];
      i++;
    }
    return out;
  };

  const spaced = ensureSpaceAfterChoiceLabelsBeforeMath(reMerged);
  const processed = replaceInlineMathTokens(
    spaced
      .replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner: string) =>
        preprocessMathTokenForMathType(inner, false)
      )
      .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) =>
        preprocessMathTokenForMathType(inner, false)
      )
      .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) =>
        preprocessMathTokenForMathType(inner, false)
      )
  );

  // Final pass: guarantee every formula is wrapped in ONE single tight `$...$` with zero leading/trailing inner spaces
  const finalized = normalizeExcessDollarDelimitersForMathType(
    sanitizeLatexForMathTypeTextRun(processed),
    {
      upgradeStandaloneInline: false,
      singleDollarOnly: true,
    }
  );

  return ensureSpaceAfterChoiceLabelsBeforeMath(finalized);
}

/**
 * Extracts clean HTML content from a rendered DOM element while restoring all KaTeX / MathJax
 * rendered formulas back to standard LaTeX delimiters ($...$ for inline, $$...$$ for display)
 * and extracting accented Vietnamese text outside math delimiters for MathType Toggle TeX.
 */
export function extractCleanHtmlWithLatex(element: HTMLElement): string {
  if (typeof document === 'undefined' || !element) return '';

  const clone = element.cloneNode(true) as HTMLElement;

  // 1. Remove interactive / non-printable UI chrome
  clone
    .querySelectorAll('.no-print, button, [data-no-export="true"], script:not([type*="math/tex"]), style')
    .forEach((node) => node.remove());

  // 2. Restore KaTeX display blocks -> $$...$$ (with Vietnamese text separated outside)
  clone.querySelectorAll('.katex-display').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const formatted = preprocessMathTokenForMathType(annotation?.textContent || '', true);
    if (formatted) {
      node.replaceWith(document.createTextNode(formatted));
    }
  });

  // 3. Restore KaTeX inline nodes -> $...$ (with Vietnamese text separated outside)
  clone.querySelectorAll('.katex').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const formatted = preprocessMathTokenForMathType(annotation?.textContent || '', false);
    if (formatted) {
      node.replaceWith(document.createTextNode(formatted));
    }
  });

  // 4. Restore MathJax containers (v3 mjx-container) -> $...$ or $$...$$
  clone.querySelectorAll('mjx-container').forEach((node) => {
    const isDisplay =
      node.getAttribute('display') === 'true' ||
      node.getAttribute('jax') === 'CHTML-display' ||
      node.classList.contains('MathJax_Display');
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const rawTex =
      annotation?.textContent ||
      node.getAttribute('data-tex') ||
      node.getAttribute('data-latex') ||
      node.getAttribute('aria-label') ||
      '';
    const formatted = preprocessMathTokenForMathType(rawTex, isDisplay);
    if (formatted) {
      node.replaceWith(document.createTextNode(formatted));
    }
  });

  // 5. Restore explicit math script tags or data-tex / data-latex spans
  clone.querySelectorAll('script[type*="math/tex"]').forEach((node) => {
    const isDisplay = /mode\s*=\s*display/i.test(node.getAttribute('type') || '');
    const formatted = preprocessMathTokenForMathType(node.textContent || '', isDisplay);
    if (formatted) {
      node.replaceWith(document.createTextNode(formatted));
    } else {
      node.remove();
    }
  });

  clone.querySelectorAll('[data-tex], [data-latex]').forEach((node) => {
    const rawTex = node.getAttribute('data-tex') || node.getAttribute('data-latex') || '';
    const isDisplay = node.getAttribute('data-display') === 'true' || node.tagName === 'DIV';
    const formatted = preprocessMathTokenForMathType(rawTex, isDisplay);
    if (formatted) {
      node.replaceWith(document.createTextNode(formatted));
    }
  });

  // 6. Preprocess raw LaTeX delimiters inside text nodes (normalize + extract accented Vietnamese)
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    textNodes.push(cur as Text);
  }
  textNodes.forEach((tn) => {
    const val = tn.nodeValue;
    if (!val) return;
    if (/\$|\\\[|\\\(|\\(?:d|t)frac|\\(?:ge|le)qslant/.test(val)) {
      tn.nodeValue = preprocessLatexStringForMathType(val);
    }
  });

  return clone.innerHTML;
}

/**
 * Strips any illegal XML 1.0 control characters, non-characters (U+FFFD/U+FFFE/U+FFFF),
 * lone UTF-16 surrogates, and illegal numeric character references (&#0;-&#31; except tab/lf/cr)
 * so Microsoft Word & DOMParser never reject word/*.xml as corrupted.
 */
export function sanitizeXml10String(xml: string): string {
  if (!xml) return '';
  const noBadEntities = xml.replace(
    /&#(?:0*[0-8]|0*1[12]|0*1[4-9]|0*2\d|0*3[01]|x0*[0-8bcdefBCDEF]|x0*1[0-9a-fA-F]);/g,
    ''
  );
  let out = '';
  for (let i = 0; i < noBadEntities.length; i++) {
    const code = noBadEntities.charCodeAt(i);
    if (
      code === 0xfffd ||
      code === 0xfffe ||
      code === 0xffff ||
      (code >= 0x00 && code <= 0x08) ||
      code === 0x0b ||
      code === 0x0c ||
      (code >= 0x0e && code <= 0x1f)
    ) {
      continue;
    }
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < noBadEntities.length ? noBadEntities.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += noBadEntities[i] + noBadEntities[i + 1];
        i++;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      continue;
    }
    out += noBadEntities[i];
  }
  return out;
}

/**
 * Ensures a paragraph segment never ends up with an ODD number of unescaped `$` signs
 * (an unclosed `$` causes MathType Toggle TeX to swallow subsequent paragraphs/images or crash).
 * Returns [] immediately whenever `$` count is already even (zero impact on valid `$...$` / `$$...$$`).
 */
export function collectOrphanDollarCleanupEdits(line: string): DollarDelimiterEdit[] {
  if (!line || !line.includes('$')) return [];
  const positions: number[] = [];
  for (let i = 0; i < line.length; i++) {
    if (isUnescapedDollarAt(line, i)) {
      positions.push(i);
    }
  }
  if (positions.length % 2 === 0) return [];
  if (positions.length === 1) {
    return [{ start: positions[0], end: positions[0] + 1, replacement: '' }];
  }

  // Score removing each candidate unescaped `$` by counting how many resulting pairs look like valid math
  const scoreRemoval = (skipIdx: number): number => {
    const rem = positions.filter((_, idx) => idx !== skipIdx);
    let score = 0;
    for (let k = 0; k < rem.length; k += 2) {
      const a = rem[k];
      const b = rem[k + 1];
      if (b === a + 1) {
        // Adjacent $$ pair (empty between) — valid only if part of $$...$$
        score += 1;
        continue;
      }
      const span = line.slice(a + 1, b);
      const hasVnNoCmd = VIETNAMESE_DIACRITIC_RE.test(span) && !span.includes('\\');
      if (hasVnNoCmd) {
        score -= 10;
      } else if (span.trim().length > 0) {
        score += 4;
      }
    }
    // Bonus if the removed $ looks like currency (e.g. 50$ or $50 followed by space/punctuation)
    const p = positions[skipIdx];
    const prevCh = p > 0 ? line[p - 1] : '';
    const nextCh = p + 1 < line.length ? line[p + 1] : '';
    if (/\d/.test(prevCh) && (!nextCh || /[\s.,;:!?)\]}]/.test(nextCh))) {
      score += 5;
    }
    return score;
  };

  let bestSkipIdx = positions.length - 1;
  let bestScore = scoreRemoval(bestSkipIdx);
  for (let idx = 0; idx < positions.length - 1; idx++) {
    const sc = scoreRemoval(idx);
    if (sc > bestScore) {
      bestScore = sc;
      bestSkipIdx = idx;
    }
  }

  const dropPos = positions[bestSkipIdx];
  return [{ start: dropPos, end: dropPos + 1, replacement: '' }];
}

/**
 * Post-processes a generated .docx Blob (in MathType 'latex' mode):
 * 1. Sanitizes XML 1.0 characters across all Word XML parts so Microsoft Word never reports corrupt XML.
 * 2. Upgrades standalone single-formula lines ($...$) to tight display-style ($$...$$) and collapses
 *    any stacked/excess $ clusters ($$$...$$$, $ $...$ $) without ever stacking extra $.
 * 3. Neutralizes any odd/unclosed stray `$` per line so MathType Toggle TeX never swallows across paragraphs.
 * 4. Verifies re-serialized XML parses cleanly before committing back into the .docx ZIP.
 */
export async function upgradeStandaloneInlineMathInDocxBlob(docxBlob: Blob): Promise<Blob> {
  if (!docxBlob || docxBlob.size === 0) return docxBlob;

  try {
    const zip = await JSZip.loadAsync(docxBlob);
    const xmlPaths = Object.keys(zip.files).filter((p) =>
      /^word\/(?:document|header\d*|footer\d*|footnotes|endnotes)\.xml$/i.test(p)
    );
    if (xmlPaths.length === 0) return docxBlob;

    const canParseXml =
      typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined';
    const parser = canParseXml ? new DOMParser() : null;
    const serializer = canParseXml ? new XMLSerializer() : null;
    let anyZipChanged = false;

    const collectLineSegments = (pEl: Element): Element[][] => {
      const segments: Element[][] = [[]];
      const walk = (node: Node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const el = node as Element;
        const local = (el.localName || el.nodeName.split(':').pop() || '').toLowerCase();
        // Do not descend into nested paragraphs (e.g. textboxes inside shapes)
        if (local === 'p' && el !== pEl) return;
        if (local === 'br' || local === 'cr') {
          if (segments[segments.length - 1].length > 0) {
            segments.push([]);
          }
          return;
        }
        if (local === 't') {
          segments[segments.length - 1].push(el);
          return;
        }
        const children = el.childNodes;
        for (let i = 0; i < children.length; i++) {
          walk(children[i]);
        }
      };
      walk(pEl);
      return segments.filter((seg) => seg.length > 0);
    };

    const setXmlSpacePreserve = (el: Element) => {
      try {
        el.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
      } catch {
        el.setAttribute('xml:space', 'preserve');
      }
    };

    const collectMathSpanRepairEdits = (line: string): DollarDelimiterEdit[] => {
      if (!line || !line.includes('$')) return [];
      const edits: DollarDelimiterEdit[] = [];
      let i = 0;
      while (i < line.length) {
        if (!isUnescapedDollarAt(line, i)) {
          i++;
          continue;
        }
        const isDisplay = isUnescapedDollarAt(line, i + 1);
        const delimLen = isDisplay ? 2 : 1;
        const bodyStart = i + delimLen;
        let closeStart = -1;
        for (let k = bodyStart; k < line.length; k++) {
          if (isUnescapedDollarAt(line, k)) {
            if (isDisplay) {
              if (isUnescapedDollarAt(line, k + 1)) {
                closeStart = k;
                break;
              }
            } else {
              closeStart = k;
              break;
            }
          }
        }
        if (closeStart < 0) break;

        const rawBody = line.slice(bodyStart, closeStart);
        if (!rawBody.trim()) {
          // Empty math pair like `$ $` or `$$` with nothing inside -> remove safely
          edits.push({ start: i, end: closeStart + delimLen, replacement: '' });
          i = closeStart + delimLen;
          continue;
        }

        // Only mutate formula body when it actually contains unsafe tokens for MathType 6.9/7.x
        const needsRepair =
          /(?<!\\)[%#]/.test(rawBody) ||
          /\\(?:dfrac|tfrac|cfrac|dbinom|tbinom|geqslant|leqslant|lvert|rvert|lVert|rVert|impliedby|Longleftrightarrow|Longrightarrow|Longleftarrow|longrightarrow|longleftarrow|longleftrightarrow|overset|xrightarrow|xleftarrow|mathscr|degree|textcelsius|celsius|coloneqq|boxed|cancel|color|textcolor|displaystyle|textstyle|bm|boldsymbol|operatorname|hl|fbox|textnormal|emph|var(?:Delta|Omega|Gamma|Phi|Psi|Sigma|Theta|Lambda|Pi|Xi)|(?:big|Big|bigg|Bigg)[lrm])(?![a-zA-Z])/.test(
            rawBody
          ) ||
          /\\(?:begin|end)\s*\{(?:d|r)cases|align|gather|multline|eqnarray|equation/.test(rawBody) ||
          /[′″°–—…²³⇔⇒⇐→≤≥≠∈±·×∞]/.test(rawBody) ||
          /[{}]|\\left\b|\\right\b|\\begin\b/.test(rawBody);

        if (needsRepair) {
          const repaired = repairLatexSyntaxForMathType(normalizeClassicLatexForMathType(rawBody));
          if (repaired && repaired !== rawBody) {
            edits.push({ start: bodyStart, end: closeStart, replacement: repaired });
          }
        }
        i = closeStart + delimLen;
      }
      return edits;
    };

    const replaceGlobalRange = (
      tNodes: Element[],
      start: number,
      end: number,
      replacement: string
    ): boolean => {
      if (start < 0 || end < start) return false;
      let cursor = 0;
      let placed = false;
      for (const tNode of tNodes) {
        const text = tNode.textContent || '';
        const len = text.length;
        const nodeStart = cursor;
        const nodeEnd = cursor + len;
        cursor = nodeEnd;

        if (nodeEnd <= start || nodeStart >= end) continue;

        const localStart = Math.max(0, start - nodeStart);
        const localEnd = Math.min(len, end - nodeStart);
        const before = text.slice(0, localStart);
        const after = text.slice(localEnd);
        const nextText = placed ? before + after : before + replacement + after;
        tNode.textContent = nextText;
        if (/^\s|\s$/.test(nextText)) {
          setXmlSpacePreserve(tNode);
        }
        placed = true;
      }
      return placed;
    };

    for (const xmlPath of xmlPaths) {
      const fileEntry = zip.file(xmlPath);
      if (!fileEntry) continue;
      const originalXml = await fileEntry.async('string');
      const cleanedXml = sanitizeXml10String(originalXml);
      let xmlModified = cleanedXml !== originalXml;

      if (!canParseXml || !parser || !serializer || !cleanedXml.includes('$')) {
        if (xmlModified) {
          zip.file(xmlPath, cleanedXml);
          anyZipChanged = true;
        }
        continue;
      }

      const xmlDoc = parser.parseFromString(cleanedXml, 'application/xml');
      if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
        if (xmlModified) {
          zip.file(xmlPath, cleanedXml);
          anyZipChanged = true;
        }
        continue;
      }

      const hasInlineMediaInParagraph = (pEl: Element): boolean => {
        let found = false;
        const inspect = (node: Node) => {
          if (found || node.nodeType !== Node.ELEMENT_NODE) return;
          const el = node as Element;
          const local = (el.localName || el.nodeName.split(':').pop() || '').toLowerCase();
          if (local === 'p' && el !== pEl) return;
          if (
            local === 'drawing' ||
            local === 'pict' ||
            local === 'object' ||
            local === 'omath' ||
            local === 'omathpara' ||
            local === 'fldchar' ||
            local === 'fldsimple' ||
            local === 'instrtext'
          ) {
            found = true;
            return;
          }
          const children = el.childNodes;
          for (let i = 0; i < children.length; i++) {
            inspect(children[i]);
          }
        };
        inspect(pEl);
        return found;
      };

      const isParagraphInsideTableCell = (pEl: Element): boolean => {
        let cur: Node | null = pEl.parentNode;
        while (cur && cur.nodeType === Node.ELEMENT_NODE) {
          const el = cur as Element;
          const local = (el.localName || el.nodeName.split(':').pop() || '').toLowerCase();
          if (local === 'tc') return true;
          cur = cur.parentNode;
        }
        return false;
      };

      const collectTableCellPlainUnwrapEdits = (line: string): DollarDelimiterEdit[] => {
        if (!line || !line.includes('$')) return [];
        const edits: DollarDelimiterEdit[] = [];
        let i = 0;
        while (i < line.length) {
          if (!isUnescapedDollarAt(line, i)) {
            i++;
            continue;
          }
          const openStart = i;
          let openEnd = i;
          while (openEnd < line.length && isUnescapedDollarAt(line, openEnd)) openEnd++;
          const delimCount = openEnd - openStart;

          // Tìm cặp dấu $ đóng tương ứng (ưu tiên khớp số lượng $ mở hoặc $ đơn kế tiếp)
          let closeStart = -1;
          let closeEnd = -1;
          for (let k = openEnd; k < line.length; k++) {
            if (isUnescapedDollarAt(line, k)) {
              let cEnd = k;
              while (cEnd < line.length && isUnescapedDollarAt(line, cEnd)) cEnd++;
              if (delimCount >= 2 && cEnd - k >= 2) {
                closeStart = k;
                closeEnd = cEnd;
                break;
              }
              if (delimCount === 1) {
                closeStart = k;
                closeEnd = cEnd;
                break;
              }
            }
          }
          if (closeStart < 0) {
            // Không tìm thấy cặp đóng cùng bậc: nếu delimCount >= 2 (VD `$$` rỗng ở cuối ô bảng), xóa sạch `$$`
            if (delimCount >= 2 && !line.slice(openEnd).trim()) {
              edits.push({ start: openStart, end: openEnd, replacement: '' });
            }
            break;
          }

          const rawBody = line.slice(openEnd, closeStart);
          if (!rawBody.trim()) {
            // Xóa triệt để cặp `$$` hoặc `$ $` rỗng bên trong ô bảng
            edits.push({ start: openStart, end: closeEnd, replacement: '' });
            i = closeEnd;
            continue;
          }

          const plainValue = extractPlainTableCellValueForMathType(rawBody);
          if (plainValue !== null) {
            // Gỡ hoàn toàn cặp $...$ / $$...$$ quanh số nguyên, số thập phân, khoảng số thuần túy trong ô bảng
            edits.push({ start: openStart, end: closeEnd, replacement: plainValue });
          } else if (delimCount >= 2 || closeEnd - closeStart >= 2) {
            // Ép mọi công thức toán thực thụ trong ô bảng về DUY NHẤT 1 cặp $ đơn (không dùng $$...$$)
            const cleanedInner = rawBody.replace(/^\$+|\$+$/g, '').trim();
            edits.push({
              start: openStart,
              end: closeEnd,
              replacement: cleanedInner ? `$${cleanedInner}$` : '',
            });
          }
          i = closeEnd;
        }
        return edits;
      };

      const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
      let domModified = false;

      for (const pEl of paragraphs) {
        const segments = collectLineSegments(pEl);
        if (segments.length === 0) continue;

        const inTableCell = isParagraphInsideTableCell(pEl);

        // First pass per paragraph: run per-node LaTeX hygiene WITHOUT collapsing `<w:r>` runs
        // (preserves bold/italic/color runs and inline image positions 100%!)
        for (const tNodes of segments) {
          const rawSegText = tNodes.map((n) => n.textContent || '').join('');
          if (!rawSegText.includes('$') && !/(\\[\\]|lfrac|\\_|\|(?:begin|end|frac|infty|text|lim|sqrt))/.test(rawSegText)) {
            continue;
          }
          for (const tNode of tNodes) {
            const origNodeText = tNode.textContent || '';
            if (!origNodeText) continue;
            const cleanedNodeText = sanitizeLatexForMathTypeTextRun(origNodeText, {
              trimDollarSpaces: false,
            });
            if (cleanedNodeText !== origNodeText) {
              tNode.textContent = cleanedNodeText;
              if (/^\s|\s$/.test(cleanedNodeText)) {
                setXmlSpacePreserve(tNode);
              }
              domModified = true;
            }
          }
        }

        // Quy tắc phân biệt đoạn văn thân bài vs ô bảng (<w:tc><w:p>):
        // - Trong ô bảng (<w:tc>):
        //   1. KHÔNG BAO GIỜ bọc $...$ quanh số nguyên, số thập phân đơn giản hay khoảng số thuần túy ([2; 4), [10; 15)...).
        //   2. KHÔNG BAO GIỜ nâng cấp công thức lên $$...$$ (luôn dùng duy nhất 1 cặp $...$ đơn, xóa mọi $$ rỗng/lồng nhau).
        //   3. Nếu ô bảng chỉ có duy nhất 1 công thức phức tạp đứng một mình (không có chữ đi kèm),
        //      tự động đệm 1 khoảng trắng đầu và cuối (` $...$ `) kèm xml:space="preserve" để MathType
        //      nhận diện là Inline và TUYỆT ĐỐI KHÔNG bật hộp thoại "Convert To Display Style?".
        // - Ngoài ô bảng (đoạn thân bài độc lập chỉ có 1 công thức): giữ nguyên cơ chế nâng cấp `$$...$$`.
        const nonEmptySegmentCount = segments.reduce((acc, tNodes) => {
          const txt = tNodes.map((n) => n.textContent || '').join('').trim();
          return acc + (txt.length > 0 ? 1 : 0);
        }, 0);
        const hasMediaInP = hasInlineMediaInParagraph(pEl);
        const allowStandaloneDisplayUpgrade =
          !inTableCell && nonEmptySegmentCount === 1 && !hasMediaInP;

        for (const tNodes of segments) {
          let segmentText = tNodes.map((n) => n.textContent || '').join('');
          if (!segmentText.includes('$')) {
            continue;
          }

          // Clear pure-empty delimiter junk like `$$` or `$ $` (zero formula content)
          if (/^[\s\u00A0\u200B\uFEFF$]+$/.test(segmentText)) {
            if (replaceGlobalRange(tNodes, 0, segmentText.length, '')) {
              domModified = true;
            }
            continue;
          }

          // Trong ô bảng: gỡ trước $...$ quanh số thuần/khoảng số thuần và triệt tiêu $$ rỗng/lồng nhau
          if (inTableCell) {
            const cellPlainEdits = collectTableCellPlainUnwrapEdits(segmentText);
            if (cellPlainEdits.length > 0) {
              let cellChanged = false;
              for (let eIdx = cellPlainEdits.length - 1; eIdx >= 0; eIdx--) {
                const { start, end, replacement } = cellPlainEdits[eIdx];
                if (replaceGlobalRange(tNodes, start, end, replacement)) {
                  cellChanged = true;
                }
              }
              if (cellChanged) {
                domModified = true;
                segmentText = tNodes.map((n) => n.textContent || '').join('');
                if (!segmentText.includes('$')) {
                  continue;
                }
              }
            }
          }

          const edits = collectDollarDelimiterEditsForLine(
            segmentText,
            allowStandaloneDisplayUpgrade,
            inTableCell ? true : !allowStandaloneDisplayUpgrade
          );
          if (edits.length > 0) {
            let segmentChanged = false;
            for (let eIdx = edits.length - 1; eIdx >= 0; eIdx--) {
              const { start, end, replacement } = edits[eIdx];
              if (replaceGlobalRange(tNodes, start, end, replacement)) {
                segmentChanged = true;
              }
            }
            if (segmentChanged) {
              domModified = true;
              segmentText = tNodes.map((n) => n.textContent || '').join('');
            }
          }

          // Final parity guard: if an unclosed/stray odd `$` remains on this line, remove ONLY that orphan `$`
          // so MathType Toggle TeX never swallows text/images across paragraphs.
          const orphanEdits = collectOrphanDollarCleanupEdits(segmentText);
          if (orphanEdits.length > 0) {
            let orphanChanged = false;
            for (let eIdx = orphanEdits.length - 1; eIdx >= 0; eIdx--) {
              const { start, end, replacement } = orphanEdits[eIdx];
              if (replaceGlobalRange(tNodes, start, end, replacement)) {
                orphanChanged = true;
              }
            }
            if (orphanChanged) {
              domModified = true;
              segmentText = tNodes.map((n) => n.textContent || '').join('');
            }
          }

          // Final per-formula MathType syntax safety guard: ensures zero unescaped %/#, unbalanced braces,
          // empty `$ $` pairs, or unsupported KaTeX commands inside `$...$` / `$$...$$` before Word opens.
          const repairEdits = collectMathSpanRepairEdits(segmentText);
          if (repairEdits.length > 0) {
            let repairChanged = false;
            for (let eIdx = repairEdits.length - 1; eIdx >= 0; eIdx--) {
              const { start, end, replacement } = repairEdits[eIdx];
              if (replaceGlobalRange(tNodes, start, end, replacement)) {
                repairChanged = true;
              }
            }
            if (repairChanged) {
              domModified = true;
              segmentText = tNodes.map((n) => n.textContent || '').join('');
            }
          }

          // Hậu kiểm riêng cho ô bảng (<w:tc>):
          // - Nếu sau khi làm sạch vẫn còn số/khoảng thuần được bọc $...$ -> gỡ nốt.
          // - Nếu ô bảng chỉ có duy nhất 1 công thức toán thực thụ đứng một mình -> bọc ` $...$ ` (thêm 1 dấu cách đầu & cuối)
          //   kèm xml:space="preserve" để MTCommand_ToggleTeX nhận diện là Inline, KHÔNG hiện popup "Convert To Display Style?".
          if (inTableCell && nonEmptySegmentCount === 1 && !hasMediaInP && segmentText.includes('$')) {
            const soloMatch = segmentText.match(/^[\s\u00A0\u200B\uFEFF]*(\$[^$]+\$)[\s\u00A0\u200B\uFEFF]*$/);
            if (soloMatch) {
              const soloFormula = soloMatch[1];
              const innerBody = soloFormula.slice(1, -1);
              const plainVal = extractPlainTableCellValueForMathType(innerBody);
              const desired = plainVal !== null ? plainVal : ` ${soloFormula} `;
              if (segmentText !== desired) {
                if (replaceGlobalRange(tNodes, 0, segmentText.length, desired)) {
                  domModified = true;
                }
              } else if (desired.startsWith(' ') || desired.endsWith(' ')) {
                // Đảm bảo node <w:t> đầu/cuối có xml:space="preserve" để Word không tự cắt khoảng trắng biên
                for (const tn of tNodes) {
                  if (/^\s|\s$/.test(tn.textContent || '')) {
                    setXmlSpacePreserve(tn);
                    domModified = true;
                  }
                }
              }
            }
          }
        }
      }

      if (domModified) {
        let serialized = sanitizeXml10String(serializer.serializeToString(xmlDoc));
        const origDeclMatch = cleanedXml.match(/^<\?xml[^>]*\?>/);
        if (origDeclMatch && !serialized.startsWith('<?xml')) {
          serialized = `${origDeclMatch[0]}\n${serialized}`;
        }
        // Round-trip well-formed XML verification so we NEVER write broken XML into the .docx archive
        const verifyDoc = parser.parseFromString(serialized, 'application/xml');
        if (verifyDoc.getElementsByTagName('parsererror').length === 0) {
          zip.file(xmlPath, serialized);
          anyZipChanged = true;
        } else if (xmlModified) {
          zip.file(xmlPath, cleanedXml);
          anyZipChanged = true;
        }
      } else if (xmlModified) {
        zip.file(xmlPath, cleanedXml);
        anyZipChanged = true;
      }
    }

    if (!anyZipChanged) return docxBlob;

    const regenerated = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      compression: 'DEFLATE',
    });
    return regenerated && regenerated.size > 0 ? regenerated : docxBlob;
  } catch (err) {
    console.warn('upgradeStandaloneInlineMathInDocxBlob fallback to original blob:', err);
    return docxBlob;
  }
}

/**
 * Displays a dedicated loading overlay during Electron MathType conversion.
 */
/**
 * Displays a compact, non-blocking floating toast/badge at the bottom-right corner
 * so teachers can continue scrolling, clicking, and working freely while Word processes in background.
 */
let mathTypeLoadingTimerId: ReturnType<typeof setInterval> | null = null;

function clearMathTypeLoadingTimer(): void {
  if (mathTypeLoadingTimerId !== null) {
    clearInterval(mathTypeLoadingTimerId);
    mathTypeLoadingTimerId = null;
  }
}

export function showMathTypeLoadingOverlay(message: string = MATHTYPE_LOADING_MESSAGE): void {
  if (typeof document === 'undefined') return;
  clearMathTypeLoadingTimer();

  // Remove any legacy fullscreen overlay if present
  const legacyOverlay = document.getElementById('mathtype-electron-loading-overlay');
  if (legacyOverlay) legacyOverlay.remove();

  const existing = document.getElementById('mathtype-export-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'mathtype-export-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.style.cssText = [
    'position: fixed',
    'right: 20px',
    'bottom: 20px',
    'z-index: 1000020',
    'max-width: 420px',
    'width: auto',
    'background: #eef2ff',
    'border: 1px solid #a5b4fc',
    'border-radius: 14px',
    'box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16)',
    'padding: 12px 16px',
    'font-family: system-ui, -apple-system, sans-serif',
    'display: flex',
    'align-items: center',
    'gap: 10px',
    'pointer-events: auto',
    'transition: opacity 0.2s ease, transform 0.2s ease',
  ].join('; ');

  toast.innerHTML = `
    <style>@keyframes mtBgSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
    <div style="width: 18px; height: 18px; border: 2.5px solid #4f46e5; border-bottom-color: transparent; border-radius: 50%; flex-shrink: 0; animation: mtBgSpin 0.85s linear infinite;"></div>
    <div style="min-width: 0;">
      <div id="mathtype-toast-msg" style="font-size: 13px; font-weight: 700; color: #312e81; line-height: 1.4;">${escapeHtml(message)}</div>
      <div id="mathtype-toast-sub" style="font-size: 11.5px; color: #4338ca; line-height: 1.35; margin-top: 2px;">Đang xử lý tự động trong Word + MathType (0s)...</div>
    </div>
  `;

  document.body.appendChild(toast);

  const startedAt = Date.now();
  mathTypeLoadingTimerId = setInterval(() => {
    const subEl = document.getElementById('mathtype-toast-sub');
    if (!subEl || !document.body.contains(toast)) {
      clearMathTypeLoadingTimer();
      return;
    }
    const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
    if (elapsedSec >= 20) {
      subEl.textContent = `Đề có nhiều công thức nên Word đang chuyển lần lượt (${elapsedSec}s)...`;
    } else {
      subEl.textContent = `Đang xử lý tự động trong Word + MathType (${elapsedSec}s)...`;
    }
  }, 1000);
}

export function hideMathTypeLoadingOverlay(): void {
  clearMathTypeLoadingTimer();
  if (typeof document === 'undefined') return;
  const legacyOverlay = document.getElementById('mathtype-electron-loading-overlay');
  if (legacyOverlay) legacyOverlay.remove();
  const toast = document.getElementById('mathtype-export-toast');
  if (toast) toast.remove();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface MathTypeToastOptions {
  variant: 'info' | 'success' | 'warning';
  title: string;
  message: string;
  durationMs?: number;
}

/**
 * Displays a sleek, non-blocking floating toast notification (works across every page/modal).
 */
export function showMathTypeToast({
  variant,
  title,
  message,
  durationMs = 10000,
}: MathTypeToastOptions): void {
  clearMathTypeLoadingTimer();
  if (typeof document === 'undefined') return;

  const existing = document.getElementById('mathtype-export-toast');
  if (existing) existing.remove();

  const palette =
    variant === 'success'
      ? { bg: '#ecfdf5', border: '#6ee7b7', accent: '#059669', titleColor: '#065f46', textColor: '#047857' }
      : variant === 'warning'
      ? { bg: '#fffbeb', border: '#fcd34d', accent: '#d97706', titleColor: '#92400e', textColor: '#b45309' }
      : { bg: '#eef2ff', border: '#a5b4fc', accent: '#4f46e5', titleColor: '#312e81', textColor: '#3730a3' };

  const toast = document.createElement('div');
  toast.id = 'mathtype-export-toast';
  toast.setAttribute('role', 'status');
  toast.style.cssText = [
    'position: fixed',
    'right: 20px',
    'bottom: 20px',
    'z-index: 1000020',
    'max-width: 440px',
    'width: calc(100vw - 32px)',
    `background: ${palette.bg}`,
    `border: 1px solid ${palette.border}`,
    'border-radius: 14px',
    'box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18)',
    'padding: 14px 16px',
    'font-family: system-ui, -apple-system, sans-serif',
    'display: flex',
    'align-items: flex-start',
    'gap: 12px',
    'transition: opacity 0.2s ease, transform 0.2s ease',
  ].join('; ');

  const iconSvg =
    variant === 'success'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
      : variant === 'warning'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;

  toast.innerHTML = `
    <div style="flex-shrink: 0; margin-top: 1px;">${iconSvg}</div>
    <div style="flex: 1; min-width: 0;">
      <div style="font-size: 13.5px; font-weight: 700; color: ${palette.titleColor}; line-height: 1.35;">${escapeHtml(title)}</div>
      <div style="margin-top: 4px; font-size: 12.5px; color: ${palette.textColor}; line-height: 1.5; word-break: break-word;">${escapeHtml(message)}</div>
    </div>
    <button id="mathtype-toast-close" type="button" aria-label="Đóng" style="flex-shrink: 0; background: transparent; border: none; color: ${palette.titleColor}; opacity: 0.7; cursor: pointer; font-size: 18px; line-height: 1; padding: 0 2px;">&times;</button>
  `;

  document.body.appendChild(toast);

  const dismiss = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 180);
  };

  const closeBtn = toast.querySelector('#mathtype-toast-close');
  closeBtn?.addEventListener('click', dismiss);

  if (durationMs > 0) {
    setTimeout(() => {
      if (document.body.contains(toast)) dismiss();
    }, durationMs);
  }
}

/**
 * Case B concise guide toast (Web or machine without MathType installed).
 */
export function showMathTypeWebGuideToast(): void {
  showMathTypeToast({
    variant: 'info',
    title: 'Đã tải file Word (.docx) giữ nguyên công thức LaTeX ($...$ / $$...$$)',
    message: MATHTYPE_WEB_GUIDE_MESSAGE,
    durationMs: 12000,
  });
}

/**
 * Case A fallback notice toast when Electron MathType conversion fails or times out.
 */
export function showMathTypeFallbackToast(reason?: string): void {
  showMathTypeToast({
    variant: 'warning',
    title: 'Đã tự động chuyển sang xuất Word chuẩn Equation (OMML)',
    message: reason
      ? `Chuyển đổi tự động sang MathType chưa hoàn tất (${reason}). Hệ thống đã tự động tải về bản Word Equation (OMML) để thầy cô dùng ngay.`
      : 'Chuyển đổi tự động sang MathType không thành công hoặc quá thời gian. Hệ thống đã tự động tải về bản Word Equation (OMML) để thầy cô dùng ngay.',
    durationMs: 9000,
  });
}

/**
 * Case A success notice toast when Electron MathType conversion succeeds.
 */
export function showMathTypeElectronSuccessToast(filePath?: string): void {
  showMathTypeToast({
    variant: 'success',
    title: MATHTYPE_SUCCESS_MESSAGE,
    message: filePath
      ? `File đã được lưu tại: ${filePath}`
      : 'Toàn bộ công thức đã được chuyển đổi sang đối tượng MathType chuẩn xác.',
    durationMs: 8000,
  });
}

export interface SendDocxBlobToElectronOptions {
  docxBlob: Blob;
  fileName: string;
  timeoutMs?: number;
  alreadyMarkedInFlight?: boolean;
  alreadyNormalized?: boolean;
  fallbackToOmml: () => Promise<unknown>;
  onStatusChange?: (status: string | null) => void;
}

/**
 * Sends a complete .docx Blob (built in 'latex' mode preserving A4 layout, headers, tables, PNG graphs,
 * and pure cleaned LaTeX $...$ / $$...$$ with zero <m:oMath>) as Base64 to Electron's MathType bridge.
 *
 * - Non-blocking bottom-right floating toast (never locks the UI).
 * - Timeout defaults to 180000 ms (3 minutes).
 * - Stops silently without OMML fallback if Electron returns "Đã hủy lưu file.".
 * - Automatically falls back to OMML export with a gentle warning toast on error or timeout.
 */
function triggerDirectBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  try {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = sanitizeDocxFilename(filename);
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      if (link.parentNode) link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 45000);
  } catch (err) {
    console.error('[MathTypeExport] Direct fallback download error:', err);
  }
}

export async function sendDocxBlobToElectronMathType(
  options: SendDocxBlobToElectronOptions
): Promise<MathTypeExportAttemptResult> {
  const legacyExportFn =
    typeof window !== 'undefined' && typeof window.electronAPI?.exportMathTypeDocx === 'function'
      ? window.electronAPI.exportMathTypeDocx.bind(window.electronAPI)
      : undefined;
  const modernExportFn =
    typeof window !== 'undefined' && typeof window.electronAPI?.exportMathType === 'function'
      ? window.electronAPI.exportMathType.bind(window.electronAPI)
      : undefined;

  if (!legacyExportFn && !modernExportFn) {
    if (options.alreadyMarkedInFlight) {
      endMathTypeBackgroundExport(true);
    }
    return {
      handled: false,
      mode: 'web-latex-docx',
      success: false,
    };
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_EXPORT_TIMEOUT_MS;
  const cleanFileName = sanitizeDocxFilename(options.fileName);

  if (!options.alreadyMarkedInFlight) {
    if (mathTypeExportInFlight) {
      return {
        handled: true,
        mode: 'electron-mathtype',
        success: false,
        error: 'Đang chuyển đổi MathType ở chế độ nền',
      };
    }
    beginMathTypeBackgroundExport(MATHTYPE_LOADING_MESSAGE);
  } else {
    showMathTypeLoadingOverlay(MATHTYPE_LOADING_MESSAGE);
  }
  options.onStatusChange?.(MATHTYPE_LOADING_MESSAGE);

  // Guarantee every .docx sent to Electron Word/MathType has standalone paragraphs & table cells
  // upgraded to tight $$...$$ (and inline formulas normalized to tight $...$) to eliminate
  // MathType's blocking "Convert To Display Style?" / "Convert To Inline Style?" popups.
  const preparedDocxBlob = options.alreadyNormalized
    ? options.docxBlob
    : await upgradeStandaloneInlineMathInDocxBlob(options.docxBlob);

  const runSafeFallback = async (reason: string): Promise<MathTypeExportAttemptResult> => {
    setMathTypeBackgroundState(false, null);
    options.onStatusChange?.(null);
    try {
      const ommlRes = await options.fallbackToOmml();
      if (ommlRes) {
        showMathTypeFallbackToast(reason);
        return {
          handled: true,
          mode: 'fallback-omml',
          success: true,
          error: reason,
        };
      }
    } catch (fallbackErr) {
      console.warn('[MathTypeExport] OMML fallback failed, delivering clean LaTeX .docx directly:', fallbackErr);
    }
    // Guaranteed last-resort delivery: download the already-validated MathType-ready LaTeX .docx
    triggerDirectBlobDownload(preparedDocxBlob, cleanFileName);
    showMathTypeWebGuideToast();
    return {
      handled: true,
      mode: 'web-latex-docx',
      success: true,
      error: reason,
    };
  };

  const invokeWithTimeout = async (
    promise: Promise<ElectronMathTypeExportResult>
  ): Promise<ElectronMathTypeExportResult> => {
    if (timeoutMs <= 0) return await promise;
    let t: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race<ElectronMathTypeExportResult>([
        promise,
        new Promise<ElectronMathTypeExportResult>((resolve) => {
          t = setTimeout(
            () =>
              resolve({
                success: false,
                error: 'quá thời gian phản hồi',
              }),
            timeoutMs
          );
        }),
      ]);
    } finally {
      if (t !== undefined) clearTimeout(t);
    }
  };

  // Ordered Electron bridges: prefer proven `exportMathTypeDocx` (Base64) first,
  // then `exportMathType` (ArrayBuffer). Never spawn a second concurrent Word COM automation
  // when the first bridge already ran and timed out!
  const bridges: Array<{
    name: string;
    invoke: () => Promise<ElectronMathTypeExportResult>;
  }> = [];

  if (legacyExportFn) {
    bridges.push({
      name: 'exportMathTypeDocx',
      invoke: async () => {
        const docxBase64 = await blobToBase64(preparedDocxBlob);
        return await Promise.resolve(legacyExportFn({ docxBase64, fileName: cleanFileName }));
      },
    });
  }
  if (modernExportFn) {
    bridges.push({
      name: 'exportMathType',
      invoke: async () => {
        const arrayBuffer = await preparedDocxBlob.arrayBuffer();
        return await Promise.resolve(modernExportFn(arrayBuffer, cleanFileName));
      },
    });
  }

  let lastReason = 'lỗi xử lý MathType';
  let lastFallbackResult: ElectronMathTypeExportResult | null = null;
  const isMissingIpcHandlerError = (msg: string): boolean =>
    /no handler registered|not a function|is not supported|invalid ipc|not implemented/i.test(msg);

  try {
    for (let bIdx = 0; bIdx < bridges.length; bIdx++) {
      const bridge = bridges[bIdx];
      try {
        const result = await invokeWithTimeout(bridge.invoke());

        if (result?.success && result?.fallback !== true) {
          setMathTypeBackgroundState(false, null);
          options.onStatusChange?.(null);
          showMathTypeElectronSuccessToast(result.filePath);
          return {
            handled: true,
            mode: 'electron-mathtype',
            success: true,
            filePath: result.filePath,
          };
        }

        const reason = (result?.error || result?.message || 'lỗi xử lý MathType').trim();
        if (/đã\s*hủy\s*lưu\s*file/i.test(reason)) {
          hideMathTypeLoadingOverlay();
          setMathTypeBackgroundState(false, null);
          options.onStatusChange?.(null);
          return {
            handled: true,
            mode: 'electron-mathtype',
            success: false,
            error: reason,
          };
        }

        if (result?.fallback === true) {
          lastFallbackResult = result;
          lastReason = reason;
          console.warn(`[MathTypeExport] ${bridge.name} returned fallback:`, reason);
          continue;
        }

        lastReason = reason;
        console.warn(`[MathTypeExport] ${bridge.name} failed:`, reason);
        // Do NOT launch a second Word COM automation on top of a timed-out or active Word session
        if (!isMissingIpcHandlerError(reason)) {
          break;
        }
      } catch (err: any) {
        const reason = (err?.message || 'lỗi kết nối Electron').trim();
        if (/đã\s*hủy\s*lưu\s*file/i.test(reason)) {
          hideMathTypeLoadingOverlay();
          setMathTypeBackgroundState(false, null);
          options.onStatusChange?.(null);
          return {
            handled: true,
            mode: 'electron-mathtype',
            success: false,
            error: reason,
          };
        }
        lastReason = reason;
        console.error(`[MathTypeExport] ${bridge.name} threw:`, err);
        if (!isMissingIpcHandlerError(reason)) {
          break;
        }
      }
    }

    // If Electron explicitly handled fallback saving itself, show its gentle message without double-downloading OMML
    if (lastFallbackResult) {
      hideMathTypeLoadingOverlay();
      setMathTypeBackgroundState(false, null);
      options.onStatusChange?.(null);
      showMathTypeToast({
        variant: 'info',
        title: 'Thông báo xuất file Word (MathType)',
        message: lastFallbackResult.message || MATHTYPE_WEB_GUIDE_MESSAGE,
        durationMs: 10000,
      });
      return {
        handled: true,
        mode: 'web-latex-docx',
        success: true,
        fallback: true,
        message: lastFallbackResult.message,
        filePath: lastFallbackResult.filePath,
      };
    }

    return await runSafeFallback(lastReason);
  } finally {
    setMathTypeBackgroundState(false, null);
    options.onStatusChange?.(null);
  }
}

export interface RunElectronMathTypeOptions {
  element: HTMLElement;
  fileName: string;
  docxBlob?: Blob;
  htmlOrLatexContent?: string;
  timeoutMs?: number;
  fallbackToOmml: () => Promise<unknown>;
  onStatusChange?: (status: string | null) => void;
}

/**
 * Backward-compatible orchestrator: prefers sending ArrayBuffer via exportMathType (or legacy docxBase64 via exportMathTypeDocx).
 */
export async function runElectronMathTypeExportIfAvailable(
  options: RunElectronMathTypeOptions
): Promise<MathTypeExportAttemptResult> {
  const available = await checkElectronMathTypeAvailable();
  const hasModernApi =
    typeof window !== 'undefined' && typeof window.electronAPI?.exportMathType === 'function';
  const hasLegacyApi =
    typeof window !== 'undefined' && typeof window.electronAPI?.exportMathTypeDocx === 'function';

  if (!available || (!hasModernApi && !hasLegacyApi)) {
    return {
      handled: false,
      mode: 'web-latex-docx',
      success: false,
    };
  }

  if (options.docxBlob) {
    return sendDocxBlobToElectronMathType({
      docxBlob: options.docxBlob,
      fileName: options.fileName,
      timeoutMs: options.timeoutMs,
      fallbackToOmml: options.fallbackToOmml,
      onStatusChange: options.onStatusChange,
    });
  }

  return {
    handled: false,
    mode: 'web-latex-docx',
    success: false,
  };
}

/**
 * Reusable React hook for UI components to query Electron MathType availability
 * and track live non-blocking background MathType export state (to prevent double clicks on export buttons).
 */
export function useMathTypeExport() {
  const [isElectronMathTypeAvailable, setIsElectronMathTypeAvailable] = useState<boolean>(false);
  const [isCheckingMathType, setIsCheckingMathType] = useState<boolean>(true);
  const [isExportingMathType, setIsExportingMathType] = useState<boolean>(mathTypeExportInFlight);
  const [mathTypeStatusMessage, setMathTypeStatusMessage] = useState<string | null>(mathTypeExportMessage);

  useEffect(() => {
    let active = true;
    checkElectronMathTypeAvailable()
      .then((ok) => {
        if (active) setIsElectronMathTypeAvailable(ok);
      })
      .finally(() => {
        if (active) setIsCheckingMathType(false);
      });

    const unsubscribe = subscribeMathTypeExportState(({ isExporting, message }) => {
      if (!active) return;
      setIsExportingMathType(isExporting);
      setMathTypeStatusMessage(message);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const runWithMathTypeState = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T> => {
      setIsExportingMathType(true);
      if (isElectronMathTypeAvailable) {
        setMathTypeStatusMessage(MATHTYPE_LOADING_MESSAGE);
      }
      try {
        return await task();
      } finally {
        setIsExportingMathType(mathTypeExportInFlight);
        setMathTypeStatusMessage(mathTypeExportMessage);
      }
    },
    [isElectronMathTypeAvailable]
  );

  return {
    isElectronMathTypeAvailable,
    isCheckingMathType,
    isExportingMathType,
    mathTypeStatusMessage,
    runWithMathTypeState,
  };
}
