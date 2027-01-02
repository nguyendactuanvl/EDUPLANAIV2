import { exportHtmlToWord, exportToLatexTexFile } from '../../lib/exportUtils';
import type { GroupedQuestionBucket, QuestionItem } from './types';
import {
  convertMarkdownTablesToLatexTabular,
  renderAnswerKeyTableWordHtml,
  renderParsedTableToWordHtml,
  repairBrokenTablesInTopicText,
  splitTextAndMarkdownTables,
} from './topicTableHelper';

export interface TopicExportOptions {
  title: string;
  buckets: GroupedQuestionBucket[];
  imageStore: Record<string, string>;
  includeAnswers?: boolean;
  includeSolutions?: boolean;
  includeSourceBadge?: boolean;
  wordMathMode?: 'omml' | 'mathtype';
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeHtmlAttr(text: string): string {
  return escapeHtml(text)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n/g, '&#10;');
}

function sanitizeFilenameSlug(raw: string): string {
  return (
    String(raw || 'ChuyenDe_Toan')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'ChuyenDe_Toan'
  );
}

/**
 * Matches all standard LaTeX math delimiters ($$...$$, \[...\], \(...\), $...$)
 * as well as naked multi-line math environments (\begin{cases}...\end{cases}, etc.).
 * Respects escaped \$ inside math.
 */
const MATH_TOKEN_RE =
  /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?!\$)(?:\\.|[^$])+?(?<!\\)\$|\\begin\{(cases|aligned|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align|eqnarray|subarray)\*?\}[\s\S]*?\\end\{\2\*?\})/g;

function extractCleanMathToken(fullMatch: string): { latex: string; isBlock: boolean } {
  if (fullMatch.startsWith('$$') && fullMatch.endsWith('$$')) {
    return { latex: fullMatch.slice(2, -2).trim(), isBlock: true };
  }
  if (fullMatch.startsWith('\\[') && fullMatch.endsWith('\\]')) {
    return { latex: fullMatch.slice(2, -2).trim(), isBlock: true };
  }
  if (fullMatch.startsWith('\\(') && fullMatch.endsWith('\\)')) {
    return { latex: fullMatch.slice(2, -2).trim(), isBlock: false };
  }
  if (fullMatch.startsWith('$') && fullMatch.endsWith('$')) {
    const inner = fullMatch.slice(1, -1).trim();
    const isBlock =
      /\\begin\{(?:aligned|cases|array|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|split|gather|align|eqnarray)\*?\}/i.test(
        inner
      ) && inner.includes('\n');
    return { latex: inner, isBlock };
  }
  // Naked environment
  const trimmed = fullMatch.trim();
  return { latex: trimmed, isBlock: trimmed.includes('\n') || trimmed.length > 40 };
}

/**
 * Converts plain text containing LaTeX math and [[IMG_...]] tokens into export-ready HTML
 * with explicit `<span class="omml-math-node" data-latex="..."></span>` elements so:
 * - Multi-line formulas are never broken apart by `<br/>` tags.
 * - `exportHtmlToWord` skips slow/timeout-prone MathJax DOM typesetting on 200-400 questions.
 * - Every formula is routed deterministically to OMML or MathType conversion with zero drops.
 */
function renderInlineTextWithMathAndImagesToHtml(
  text: string,
  imageStore: Record<string, string>
): string {
  if (!text) return '';
  const parts = String(text).split(/(\[\[IMG_[A-Za-z0-9_]+\]\])/g);
  return parts
    .map((part) => {
      const imgMatch = part.match(/^\[\[(IMG_[A-Za-z0-9_]+)\]\]$/);
      if (imgMatch) {
        const dataUrl = imageStore[imgMatch[1]];
        if (dataUrl) {
          // Keep inline <span> so HTML parser never prematurely closes enclosing <p>
          return `<span><img src="${escapeHtmlAttr(
            dataUrl
          )}" style="max-width:420px;max-height:280px;height:auto;vertical-align:middle;" alt="Hình minh họa" /></span>`;
        }
        return '';
      }

      if (!part) return '';
      let out = '';
      let lastIdx = 0;
      MATH_TOKEN_RE.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = MATH_TOKEN_RE.exec(part)) !== null) {
        if (m.index > lastIdx) {
          out += escapeHtml(part.slice(lastIdx, m.index)).replace(/\r?\n/g, '<br/>');
        }
        const { latex, isBlock } = extractCleanMathToken(m[0]);
        if (latex) {
          out += `<span class="omml-math-node" data-latex="${escapeHtmlAttr(
            latex
          )}" data-block="${isBlock ? '1' : '0'}"></span>`;
        }
        lastIdx = m.index + m[0].length;
      }
      if (lastIdx < part.length) {
        out += escapeHtml(part.slice(lastIdx)).replace(/\r?\n/g, '<br/>');
      }
      return out;
    })
    .join('');
}

/**
 * Renders block content (question stem or solution) with full support for Markdown/repaired
 * statistical tables (emitted as sibling `<table>` elements outside `<p>` so Word creates real tables).
 */
function renderBlockWithPrefixAndTablesToHtml(
  prefixHtml: string,
  text: string,
  imageStore: Record<string, string>,
  paragraphStyle: string
): string {
  const segments = splitTextAndMarkdownTables(text || '');
  if (segments.length === 0) {
    return `<p style="${paragraphStyle}">${prefixHtml}</p>`;
  }

  const hasTable = segments.some((s) => s.type === 'table');
  if (!hasTable) {
    return `<p style="${paragraphStyle}">${prefixHtml}${renderInlineTextWithMathAndImagesToHtml(
      repairBrokenTablesInTopicText(text),
      imageStore
    )}</p>`;
  }

  const htmlChunks: string[] = [];
  let prefixUsed = false;

  for (const seg of segments) {
    if (seg.type === 'text') {
      const rendered = renderInlineTextWithMathAndImagesToHtml(seg.text, imageStore);
      if (!prefixUsed) {
        htmlChunks.push(`<p style="${paragraphStyle}">${prefixHtml}${rendered}</p>`);
        prefixUsed = true;
      } else {
        htmlChunks.push(`<p style="${paragraphStyle}">${rendered}</p>`);
      }
    } else {
      if (!prefixUsed) {
        htmlChunks.push(`<p style="${paragraphStyle}">${prefixHtml}</p>`);
        prefixUsed = true;
      }
      htmlChunks.push(
        renderParsedTableToWordHtml(seg.table, (cellText) =>
          renderInlineTextWithMathAndImagesToHtml(cellText, imageStore)
        )
      );
    }
  }

  return htmlChunks.join('\n');
}

/**
 * Waits briefly for MathJax.tex2mml to finish loading from CDN before OMML Word export
 * so formulas are always converted to real Word Equations instead of plain fallback text.
 */
async function waitForMathJaxTex2Mml(maxWaitMs = 4500): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof (window as any).MathJax?.tex2mml === 'function') return;
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    if (typeof (window as any).MathJax?.tex2mml === 'function') return;
    await new Promise((resolve) => window.setTimeout(resolve, 120));
  }
}

/**
 * Normalizes \(...\) and \[...\] delimiters to $...$ / $$...$$ for safe LaTeX .tex export,
 * preventing `exportToLatexTexFile`'s markdown `*...*` -> `\textit{...}` pass from touching math.
 */
function normalizeMathDelimitersForTexExport(text: string): string {
  if (!text) return '';
  let out = '';
  let lastIdx = 0;
  MATH_TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MATH_TOKEN_RE.exec(text)) !== null) {
    if (m.index > lastIdx) {
      out += text.slice(lastIdx, m.index);
    }
    const token = m[0];
    if (token.startsWith('\\(') && token.endsWith('\\)')) {
      out += `$${token.slice(2, -2).trim()}$`;
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      out += `$$${token.slice(2, -2).trim()}$$`;
    } else {
      out += token;
    }
    lastIdx = m.index + token.length;
  }
  if (lastIdx < text.length) {
    out += text.slice(lastIdx);
  }
  return out;
}

export function buildTopicExportDomElement(options: TopicExportOptions): HTMLDivElement {
  const {
    title,
    buckets,
    imageStore,
    includeAnswers = true,
    includeSolutions = false,
    includeSourceBadge = true,
  } = options;

  const container = document.createElement('div');
  // Pre-tokenized `<span class="omml-math-node" data-latex="...">` nodes avoid MathJax DOM timeout
  container.className = 'tex2jax_ignore';
  container.setAttribute('data-no-auto-graph', 'true');
  container.style.fontFamily = '"Times New Roman", serif';
  container.style.fontSize = '12pt';
  container.style.lineHeight = '1.45';
  container.style.color = '#000000';

  const htmlParts: string[] = [];
  htmlParts.push(
    `<h1 style="text-align:center;font-size:16pt;font-weight:bold;text-transform:uppercase;margin:0 0 8px 0;">${escapeHtml(
      title
    )}</h1>`
  );
  const totalQ = buckets.reduce((acc, b) => acc + b.questions.length, 0);
  htmlParts.push(
    `<p style="text-align:center;font-style:italic;margin:0 0 16px 0;">Tổng hợp ${buckets.length} chuyên đề/dạng bài — ${totalQ} câu hỏi (Chương trình GDPT 2018)</p>`
  );

  buckets.forEach((bucket, bIdx) => {
    htmlParts.push(
      `<h2 style="font-size:13.5pt;font-weight:bold;margin:16px 0 6px 0;color:#0f172a;border-bottom:1.5px solid #1e3a8a;padding-bottom:3px;">${bIdx + 1}. ${escapeHtml(
        bucket.title
      )} (${bucket.questions.length} câu)</h2>`
    );
    if (bucket.subtitle && bucket.subtitle !== bucket.typeId && !bucket.isOther) {
      htmlParts.push(
        `<p style="font-size:10.5pt;font-style:italic;color:#475569;margin:0 0 8px 0;">${escapeHtml(
          bucket.subtitle
        )}</p>`
      );
    }

    bucket.questions.forEach((q, qIdx) => {
      const qNum = qIdx + 1;
      const metaTagParts: string[] = [];
      if (q.level) metaTagParts.push(q.level);
      if (includeSourceBadge) metaTagParts.push(`${q.sourceCode} - Câu ${q.originalNumber}`);
      const metaStr = metaTagParts.length
        ? ` <span style="font-weight:normal;font-style:italic;font-size:10.5pt;color:#475569;">[${escapeHtml(
            metaTagParts.join(' • ')
          )}]</span>`
        : '';

      htmlParts.push(`<div style="margin:8px 0 10px 0;">`);
      htmlParts.push(
        renderBlockWithPrefixAndTablesToHtml(
          `<strong>Câu ${qNum}.</strong>${metaStr} `,
          q.stem || q.rawContent,
          imageStore,
          'margin:0 0 4px 0;'
        )
      );

      if (q.kind === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
        const optsHtml = q.options
          .map((opt) => {
            const labelHtml =
              includeAnswers && opt.isCorrect
                ? `<strong><u>${escapeHtml(opt.label)}.</u></strong>`
                : `<strong>${escapeHtml(opt.label)}.</strong>`;
            return `<span style="margin-right:18px;">${labelHtml} ${renderInlineTextWithMathAndImagesToHtml(
              opt.text,
              imageStore
            )}</span>`;
          })
          .join(' ');
        htmlParts.push(`<p style="margin:2px 0 4px 18px;">${optsHtml}</p>`);
      } else if (q.kind === 'tf' && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
        q.tfStatements.forEach((st) => {
          const mark =
            includeAnswers && st.isCorrect !== undefined
              ? ` <strong>(${st.isCorrect ? 'Đúng' : 'Sai'})</strong>`
              : '';
          htmlParts.push(
            `<p style="margin:1px 0 2px 18px;"><strong>${escapeHtml(
              st.label
            )})</strong> ${renderInlineTextWithMathAndImagesToHtml(st.text, imageStore)}${mark}</p>`
          );
        });
      } else if (q.kind === 'sa' && includeAnswers && q.correctAnswer) {
        htmlParts.push(
          `<p style="margin:2px 0 2px 18px;"><em>Đáp án ngắn:</em> <strong>${renderInlineTextWithMathAndImagesToHtml(
            q.correctAnswer,
            imageStore
          )}</strong></p>`
        );
      }

      if (includeSolutions && q.solution) {
        htmlParts.push(
          renderBlockWithPrefixAndTablesToHtml(
            '<strong><em>Lời giải:</em></strong> ',
            q.solution,
            imageStore,
            'margin:4px 0 2px 18px;color:#1e293b;'
          )
        );
      }
      htmlParts.push(`</div>`);
    });

    if (includeAnswers) {
      const answered = bucket.questions
        .map((q, idx) => ({ num: idx + 1, ans: (q.correctAnswer || '').trim() }))
        .filter((item) => Boolean(item.ans));
      if (answered.length > 0) {
        htmlParts.push(
          renderAnswerKeyTableWordHtml(answered, (cellText) =>
            renderInlineTextWithMathAndImagesToHtml(cellText, imageStore)
          )
        );
      }
    }
  });

  container.innerHTML = htmlParts.join('\n');
  return container;
}

export async function exportTopicBucketsToWord(options: TopicExportOptions): Promise<void> {
  const mode = options.wordMathMode === 'mathtype' ? 'mathtype' : 'omml';
  if (mode === 'omml') {
    await waitForMathJaxTex2Mml(4500);
  }
  const tempEl = buildTopicExportDomElement(options);
  tempEl.style.position = 'fixed';
  tempEl.style.left = '-99999px';
  tempEl.style.top = '0';
  tempEl.style.width = '760px';
  document.body.appendChild(tempEl);

  try {
    const fileBase = sanitizeFilenameSlug(options.title);
    const suffix = mode === 'mathtype' ? '_MathType' : '_OMML';
    const resultBlob = await exportHtmlToWord(tempEl, `${fileBase}${suffix}.docx`, mode, false, {
      mathMode: mode === 'mathtype' ? 'latex' : 'omml',
    });
    if (!resultBlob) {
      throw new Error(
        'Không thể tạo file Word (.docx). Vui lòng thử lại hoặc xuất sang định dạng LaTeX (.tex).'
      );
    }
  } finally {
    tempEl.remove();
  }
}

export function exportTopicBucketsToLatex(options: TopicExportOptions): void {
  const {
    title,
    buckets,
    includeAnswers = true,
    includeSolutions = false,
    includeSourceBadge = true,
  } = options;

  const lines: string[] = [];
  lines.push(`# ${title}`);
  lines.push('');

  buckets.forEach((bucket, bIdx) => {
    lines.push(`## ${bIdx + 1}. ${bucket.title} (${bucket.questions.length} câu)`);
    if (bucket.subtitle && bucket.subtitle !== bucket.typeId && !bucket.isOther) {
      lines.push(`*${bucket.subtitle}*`);
    }
    lines.push('');

    bucket.questions.forEach((q: QuestionItem, qIdx: number) => {
      const qNum = qIdx + 1;
      const metaTags: string[] = [];
      if (q.level) metaTags.push(q.level);
      if (includeSourceBadge) metaTags.push(`${q.sourceCode} - Câu ${q.originalNumber}`);
      const metaPrefix = metaTags.length ? ` [${metaTags.join(' • ')}]` : '';

      const stemText = convertMarkdownTablesToLatexTabular(
        normalizeMathDelimitersForTexExport(q.stem || q.rawContent).replace(
          /\[\[IMG_[A-Za-z0-9_]+\]\]/g,
          '% [Hình vẽ minh họa từ đề gốc]'
        )
      );
      lines.push(`**Câu ${qNum}.**${metaPrefix} ${stemText}`);

      if (q.kind === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
        q.options.forEach((opt) => {
          const mark = includeAnswers && opt.isCorrect ? ' *(Đáp án đúng)*' : '';
          lines.push(
            `- **${opt.label}.** ${normalizeMathDelimitersForTexExport(opt.text)}${mark}`
          );
        });
      } else if (q.kind === 'tf' && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
        q.tfStatements.forEach((st) => {
          const mark =
            includeAnswers && st.isCorrect !== undefined
              ? ` **(${st.isCorrect ? 'Đúng' : 'Sai'})**`
              : '';
          lines.push(
            `- **${st.label})** ${normalizeMathDelimitersForTexExport(st.text)}${mark}`
          );
        });
      } else if (q.kind === 'sa' && includeAnswers && q.correctAnswer) {
        lines.push(`*Đáp án ngắn:* **${normalizeMathDelimitersForTexExport(q.correctAnswer)}**`);
      }

      if (includeSolutions && q.solution) {
        lines.push(
          `*Lời giải:* ${convertMarkdownTablesToLatexTabular(
            normalizeMathDelimitersForTexExport(q.solution)
          )}`
        );
      }
      lines.push('');
    });

    if (includeAnswers) {
      const answered = bucket.questions
        .map((q, idx) => ({
          num: idx + 1,
          ans: q.correctAnswer ? normalizeMathDelimitersForTexExport(q.correctAnswer) : '',
        }))
        .filter((item) => Boolean(item.ans));
      if (answered.length > 0) {
        lines.push(
          `**Đáp án nhanh:** ${answered.map((a) => `Câu ${a.num}: ${a.ans}`).join(' | ')}`
        );
        lines.push('');
      }
    }
  });

  const fileBase = sanitizeFilenameSlug(title);
  exportToLatexTexFile(lines.join('\n'), `${fileBase}.tex`);
}
