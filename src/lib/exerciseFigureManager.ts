// ============================================================================
// EXERCISE FIGURE MANAGER (Isolated Utility for ExerciseSolver & FullExamSolver)
// Supports scanning, replacing, inserting, and deleting ANY figure inside
// ExerciseSolver / FullExamSolver Markdown:
//   - <img> tags (cropped from PDF/image, DOCX images, AI-redrawn PNGs)
//   - Inline <svg> and <div class="svg-wrapper">...</div> blocks
//   - [GEOM_FIG], [REALWORLD_FIG], [BBT] structured vector blocks
// Zero impact on other app features.
// ============================================================================

export type ExerciseFigureKind = 'img' | 'svg' | 'geom_block' | 'realworld_block' | 'bbt_block';

export interface ExerciseEmbeddedFigure {
  index: number;
  figureId: string;
  kind: ExerciseFigureKind;
  start: number;
  end: number;
  rawMatch: string;
  /** Renderable data URL (PNG/JPEG/SVG data URI) for preview & AI redrawing */
  previewSrc: string;
  /** True if previewSrc is a real raster/SVG data URL that AI Vision can inspect */
  hasVisualSource: boolean;
  alt: string;
  page: number;
  isAiRedrawn: boolean;
  sectionLabel: string;
  surroundingContext: string;
}

export type ExerciseFigureInsertTarget =
  | 'question'
  | 'both'
  | 'solution'
  | { type: 'heading'; headingText: string; headingIndex: number };

const escapeAttr = (val: string): string =>
  String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const svgToDataUrl = (svgStr: string): string => {
  try {
    const clean = svgStr.trim();
    const withXmlns = /xmlns=/.test(clean)
      ? clean
      : clean.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const bytes = new TextEncoder().encode(withXmlns);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return `data:image/svg+xml;base64,${btoa(binary)}`;
  } catch {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
  }
};

/**
 * Builds a clean, Word/PDF/Presentation-compatible <img> tag for an exercise figure.
 */
export function buildExerciseFigureImgTag(params: {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  page?: number;
  isAiRedrawn?: boolean;
  figureId?: string;
}): string {
  const cleanSrc = String(params.src || '').trim().replace(/[\r\n]+/g, '');
  const alt = escapeAttr(params.alt || 'Hình vẽ minh họa bài toán');
  const figId = escapeAttr(params.figureId || `exfig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const pageAttr = params.page && params.page > 0 ? ` data-page="${Math.round(params.page)}"` : '';
  const aiAttr = params.isAiRedrawn ? ' data-ai-redrawn="1"' : '';
  const wAttr = params.width && params.width > 0 ? ` width="${Math.round(params.width)}"` : '';
  const hAttr = params.height && params.height > 0 ? ` height="${Math.round(params.height)}"` : '';
  const maxW = params.width && params.width > 0 ? Math.min(540, Math.max(220, Math.round(params.width))) : 480;

  return `<img src="${cleanSrc}" alt="${alt}" data-fig-id="${figId}"${pageAttr}${aiAttr}${wAttr}${hAttr} style="max-width: ${maxW}px; height: auto;" class="mx-auto my-3 rounded-lg border border-slate-200 shadow-sm bg-white block" />`;
}

/**
 * Finds the nearest section or question heading above a character offset in Markdown.
 */
function findNearestHeading(markdown: string, offset: number): string {
  const before = markdown.slice(Math.max(0, offset - 2800), offset);
  const headingMatches: { pos: number; label: string }[] = [];

  const mdHeadingRe = /(?:^|\n)(#{1,4})\s+([^\n]+)/g;
  let m: RegExpExecArray | null;
  while ((m = mdHeadingRe.exec(before)) !== null) {
    const clean = m[2].replace(/\*+/g, '').trim();
    if (clean) headingMatches.push({ pos: m.index, label: clean });
  }

  const boldQRe = /(?:^|\n)\s*\*\*\s*((?:Câu|Bài|Question|Problem)\s*\d+[^*\n]{0,40})\*\*/gi;
  while ((m = boldQRe.exec(before)) !== null) {
    const clean = m[1].replace(/[:.]+$/, '').trim();
    if (clean) headingMatches.push({ pos: m.index, label: clean });
  }

  if (headingMatches.length === 0) return 'Đề bài / Lời giải';
  headingMatches.sort((a, b) => a.pos - b.pos);
  const last = headingMatches[headingMatches.length - 1].label;
  return last.length > 52 ? `${last.slice(0, 52)}...` : last;
}

/**
 * Extracts clean surrounding mathematical text around a span [start, end] for AI vision/text context.
 */
function extractContextAroundSpan(markdown: string, start: number, end: number, maxChars = 2000): string {
  const before = markdown.slice(Math.max(0, start - 1500), start);
  const after = markdown.slice(end, Math.min(markdown.length, end + 1000));

  const qBoundaryRe = /(?:^|\n)(?:#{2,3}\s+|\*\*\s*)(?:Câu|Bài|Question|Problem|Đề bài)\b/gi;
  let lastStart = 0;
  let bm: RegExpExecArray | null;
  while ((bm = qBoundaryRe.exec(before)) !== null) {
    lastStart = bm.index;
  }

  const stripVisuals = (s: string) =>
    s
      .replace(/<img\b[^>]*>/gi, '[Hình minh họa]')
      .replace(/<div[^>]*class=["'][^"']*svg-wrapper[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '[Hình vector]')
      .replace(/<svg\b[\s\S]*?<\/svg>/gi, '[Hình vector]')
      .trim();

  const cleanBefore = stripVisuals(lastStart > 0 ? before.slice(lastStart) : before.slice(-900));
  const nextQMatch = after.match(/\n(?:#{2,3}\s+|\*\*\s*)(?:Câu|Bài|Question|Problem)\s*\d+/i);
  const cleanAfter = stripVisuals(
    nextQMatch && typeof nextQMatch.index === 'number' ? after.slice(0, nextQMatch.index) : after.slice(0, 700)
  );

  return `${cleanBefore}\n[VỊ TRÍ HÌNH MINH HỌA]\n${cleanAfter}`.trim().slice(0, maxChars);
}

/**
 * Scans ALL figures inside a Markdown solution in exact document order without overlapping matches.
 */
export function scanExerciseFigures(markdown: string): ExerciseEmbeddedFigure[] {
  if (!markdown || !markdown.trim()) return [];

  interface RawMatch {
    kind: ExerciseFigureKind;
    start: number;
    end: number;
    raw: string;
  }

  const candidates: RawMatch[] = [];

  const collect = (re: RegExp, kind: ExerciseFigureKind) => {
    let m: RegExpExecArray | null;
    while ((m = re.exec(markdown)) !== null) {
      candidates.push({
        kind,
        start: m.index,
        end: m.index + m[0].length,
        raw: m[0],
      });
    }
  };

  // 1. <div class="svg-wrapper">...<svg>...</svg>...</div> (outer wrapper first so inner svg doesn't double count)
  collect(/<div\b[^>]*class=["'][^"']*svg-wrapper[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, 'svg');
  // 2. Standalone <svg>...</svg>
  collect(/<svg\b[\s\S]*?<\/svg>/gi, 'svg');
  // 3. <img> tags
  collect(/<img\b[^>]*>/gi, 'img');
  // 4. Structured vector blocks generated by AI
  collect(/\[GEOM_FIG\][\s\S]*?\[\/GEOM_FIG\]/gi, 'geom_block');
  collect(/\[REALWORLD_FIG\][\s\S]*?\[\/REALWORLD_FIG\]/gi, 'realworld_block');
  collect(/\[BBT\][\s\S]*?\[\/BBT\]/gi, 'bbt_block');

  // Sort by start ascending, then longest match first so wrappers swallow inner tags
  candidates.sort((a, b) => (a.start !== b.start ? a.start - b.start : b.end - a.end));

  const nonOverlapping: RawMatch[] = [];
  let cursorEnd = -1;
  for (const cand of candidates) {
    if (cand.start >= cursorEnd) {
      nonOverlapping.push(cand);
      cursorEnd = cand.end;
    }
  }

  return nonOverlapping.map((item, index) => {
    let previewSrc = '';
    let hasVisualSource = false;
    let alt = `Hình minh họa ${index + 1}`;
    let page = 1;
    let isAiRedrawn = false;
    let figureId = `exfig_${index + 1}`;

    if (item.kind === 'img') {
      const srcM = item.raw.match(/\bsrc=["']([^"']+)["']/i);
      const altM = item.raw.match(/\balt=["']([^"']*)["']/i);
      const pageM = item.raw.match(/\bdata-page=["'](\d+)["']/i);
      const idM = item.raw.match(/\bdata-fig-id=["']([^"']+)["']/i);
      previewSrc = srcM?.[1] || '';
      hasVisualSource = Boolean(previewSrc && (previewSrc.startsWith('data:image/') || previewSrc.startsWith('http')));
      alt = altM?.[1]?.trim() || `Hình ảnh ${index + 1}`;
      page = pageM ? Math.max(1, parseInt(pageM[1], 10)) : 1;
      isAiRedrawn = /\bdata-ai-redrawn=["']1["']/i.test(item.raw);
      figureId = idM?.[1] || `exfig_img_${index + 1}`;
    } else if (item.kind === 'svg') {
      const svgInner = item.raw.match(/<svg\b[\s\S]*?<\/svg>/i)?.[0] || item.raw;
      previewSrc = svgToDataUrl(svgInner);
      hasVisualSource = true;
      alt = `Hình vẽ vector SVG ${index + 1}`;
      isAiRedrawn = true;
      figureId = `exfig_svg_${index + 1}`;
    } else if (item.kind === 'geom_block') {
      alt = `Hình học vector [GEOM_FIG] ${index + 1}`;
      figureId = `exfig_geom_${index + 1}`;
    } else if (item.kind === 'realworld_block') {
      alt = `Hình minh họa thực tế ${index + 1}`;
      figureId = `exfig_rw_${index + 1}`;
    } else if (item.kind === 'bbt_block') {
      alt = `Bảng biến thiên [BBT] ${index + 1}`;
      figureId = `exfig_bbt_${index + 1}`;
    }

    return {
      index,
      figureId,
      kind: item.kind,
      start: item.start,
      end: item.end,
      rawMatch: item.raw,
      previewSrc,
      hasVisualSource,
      alt,
      page,
      isAiRedrawn,
      sectionLabel: findNearestHeading(markdown, item.start),
      surroundingContext: extractContextAroundSpan(markdown, item.start, item.end),
    };
  });
}

/**
 * Deletes the N-th detected figure from the Markdown cleanly without disturbing math/text.
 */
export function deleteFigureFromMarkdown(markdown: string, targetIndex: number): string {
  const figures = scanExerciseFigures(markdown);
  const fig = figures[targetIndex];
  if (!fig) return markdown;

  const before = markdown.slice(0, fig.start).replace(/[ \t]*\n{3,}$/, '\n\n');
  const after = markdown.slice(fig.end).replace(/^\n{3,}/, '\n\n');
  return `${before}${after}`.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Replaces the N-th detected figure with a new HTML tag / block cleanly.
 */
export function replaceFigureInMarkdown(
  markdown: string,
  targetIndex: number,
  replacementHtml: string
): string {
  const figures = scanExerciseFigures(markdown);
  const fig = figures[targetIndex];
  if (!fig) return markdown;

  const before = markdown.slice(0, fig.start);
  const after = markdown.slice(fig.end);
  const prefix = before.endsWith('\n\n') || !before ? '' : '\n\n';
  const suffix = after.startsWith('\n\n') || !after ? '' : '\n\n';
  return `${before}${prefix}${replacementHtml}${suffix}${after}`.replace(/\n{4,}/g, '\n\n');
}

/**
 * Deletes ALL detected figures from Markdown.
 */
export function deleteAllFiguresFromMarkdown(markdown: string): string {
  const figures = scanExerciseFigures(markdown);
  if (figures.length === 0) return markdown;
  let result = markdown;
  for (let i = figures.length - 1; i >= 0; i--) {
    const f = figures[i];
    result = `${result.slice(0, f.start)}${result.slice(f.end)}`;
  }
  return result.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Lists insertable question/section headings inside a Markdown solution (great for FullExamSolver).
 */
export function extractInsertableHeadings(markdown: string): { label: string; index: number; offset: number }[] {
  if (!markdown) return [];
  const results: { label: string; index: number; offset: number }[] = [];
  const re = /(?:^|\n)(#{2,3})\s+([^\n]+)/g;
  let m: RegExpExecArray | null;
  let idx = 0;
  while ((m = re.exec(markdown)) !== null) {
    const text = m[2].replace(/\*+/g, '').trim();
    if (!text) continue;
    // Skip Quick Answer Key tables
    if (/^(?:Bảng đáp án|Quick Answer Key|Đáp án nhanh)/i.test(text)) continue;
    results.push({
      label: text.length > 56 ? `${text.slice(0, 56)}...` : text,
      index: idx++,
      offset: m.index + m[0].length,
    });
  }
  return results;
}

/**
 * Inserts a new figure tag at the chosen location inside an exercise / full exam Markdown.
 */
export function insertFigureIntoMarkdown(
  markdown: string,
  imgHtml: string,
  target: ExerciseFigureInsertTarget
): string {
  if (!markdown.trim()) return imgHtml;
  const block = `\n\n${imgHtml}\n\n`;

  if (typeof target === 'object' && target.type === 'heading') {
    const headings = extractInsertableHeadings(markdown);
    const chosen = headings[target.headingIndex];
    if (chosen) {
      return `${markdown.slice(0, chosen.offset)}${block}${markdown.slice(chosen.offset)}`.replace(/\n{4,}/g, '\n\n');
    }
  }

  const questionHeadingRe = /(##\s*(?:Đề bài|Đề thi|Câu hỏi|Problem(?:\s+Statement)?|Question(?:s)?|Exercise)[^\n]*\n)([\s\S]*?)(?=\n##\s*(?:Lời giải|Đáp án|Hướng dẫn giải|(?:Detailed\s+)?Solution(?:s)?|Answer(?:s)?)|$)/i;
  const solutionHeadingRe = /(##\s*(?:Lời giải(?:\s+chi\s+tiết)?|Hướng dẫn giải|(?:Detailed\s+)?Solution(?:s)?|Đáp án)[^\n]*\n)/i;

  if (target === 'solution') {
    if (solutionHeadingRe.test(markdown)) {
      return markdown.replace(solutionHeadingRe, (_m, h2) => `${h2}${block}`).replace(/\n{4,}/g, '\n\n');
    }
    return `${markdown}${block}`.replace(/\n{4,}/g, '\n\n');
  }

  let updated = markdown;
  if (questionHeadingRe.test(updated)) {
    updated = updated.replace(questionHeadingRe, (_m, h2, body) => `${h2}${body.trim()}${block}`);
  } else {
    updated = `${imgHtml}\n\n${updated}`;
  }

  if (target === 'both' && solutionHeadingRe.test(updated)) {
    updated = updated.replace(solutionHeadingRe, (_m, h2) => `${h2}${block}`);
  }

  return updated.replace(/\n{4,}/g, '\n\n');
}

/**
 * Renders any image/SVG data URL onto a crisp PNG data URL so AI Vision API
 * (which accepts image/png and image/jpeg, not image/svg+xml) can inspect & redraw it.
 */
export async function ensureRasterPngForAi(dataUrl: string): Promise<string> {
  if (!dataUrl) return '';
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(dataUrl)) {
    return dataUrl;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return dataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = Math.min(1400, Math.max(420, img.naturalWidth || 640));
        const h = Math.min(1400, Math.max(280, img.naturalHeight || 480));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
