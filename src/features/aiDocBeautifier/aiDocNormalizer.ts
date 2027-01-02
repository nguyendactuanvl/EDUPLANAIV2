import { upgradeShortVectorsInLatex } from "../../lib/globalMath";
import { getTemplateById, type AiBeautifyOptions, type AiDocMetadata, type AiDocTemplateId } from "./aiDocTemplates";

export interface ExtractedDocumentInfo {
  rawText: string;
  fileName: string;
  fileKind: "docx" | "pdf" | "markdown" | "text" | "html";
  pageCount?: number;
  imageCount: number;
  mathTypeCount: number;
  ommlCount: number;
  notice?: string;
}

export interface BeautifiedDocumentResult {
  bodyMarkdown: string;
  solutionsMarkdown: string;
  fullMarkdown: string;
  stats: {
    questionCount: number;
    partCount: number;
    formulaCount: number;
    fixedAiDelimiterCount: number;
    solutionCount: number;
    imageCount: number;
    tableCount: number;
    rawTableCount: number;
    strippedTableCount: number;
    removedDuplicateHeaderCount: number;
    detectedSourceHint: string;
  };
  inferredMetadata: Partial<AiDocMetadata>;
}

const AI_INTRO_LINE_PATTERNS: RegExp[] = [
  /^(?:chắc\s+chắn\s+rồi|vâng|dạ|tuyệt\s+vời|được\s+thôi|ok|oke|xin\s+chào|chào\s+(?:bạn|thầy|cô))[\s,!.:—-]*/i,
  /^dưới\s+đây\s+là\s+(?:đề|bộ\s+đề|phiếu|đề\s+cương|tài\s+liệu|bài\s+tập|đáp\s+án|nội\s+dung|bản\s+soạn)/i,
  /^(?:tôi|mình|em)\s+(?:đã\s+)?(?:soạn|tạo|chuẩn\s+bị|biên\s+soạn|gửi|thiết\s+kế)\s+(?:giúp|cho|xong)/i,
  /^here\s+is\s+(?:the|your|a)\s+/i,
  /^sure[,!.]?\s+(?:here|i\s+have)/i,
  /^certainly[,!.]?\s+/i,
];

const AI_OUTRO_LINE_PATTERNS: RegExp[] = [
  /^hy\s+vọng\s+(?:đề|tài\s+liệu|phiếu|bài|nội\s+dung|phần)/i,
  /^chúc\s+(?:bạn|thầy|cô|các\s+em)\s+/i,
  /^nếu\s+(?:bạn|thầy|cô)\s+(?:muốn|cần|có\s+nhu\s+cầu|thấy)/i,
  /^(?:bạn|thầy|cô)\s+có\s+muốn\s+(?:tôi|mình|em)\s+/i,
  /^hãy\s+(?:cho\s+(?:tôi|mình)\s+biết|nhắn\s+cho\s+(?:tôi|mình)|nói\s+với)/i,
  /^(?:hope\s+this\s+helps|let\s+me\s+know\s+if\s+you|feel\s+free\s+to\s+ask)/i,
];

const LATEX_SIGNAL_RE =
  /\\(?:frac|dfrac|tfrac|sqrt|vec|overrightarrow|int|sum|prod|lim|sin|cos|tan|cot|log|ln|alpha|beta|gamma|delta|Delta|pi|theta|omega|infty|le|ge|leq|geq|neq|approx|equiv|pm|mp|times|cdot|div|in|notin|subset|cup|cap|emptyset|forall|exists|Rightarrow|Leftrightarrow|rightarrow|leftrightarrow|mathbb|mathrm|text|left|right|begin|end|overline|widehat|angle|perp|parallel)/;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

function htmlTablesToMarkdown(html: string): string {
  return html.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_full, inner) => {
    const rowMatches = Array.from(inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi));
    if (rowMatches.length === 0) return "";
    const matrix: string[][] = [];
    for (const rm of rowMatches) {
      const cells = Array.from(rm[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)).map(
        (cm) =>
          decodeHtmlEntities(
            cm[1]
              .replace(/<br\s*\/?>/gi, " ")
              .replace(/<\/p>\s*<p[^>]*>/gi, " ")
              .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, "**$1**")
              .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, "**$1**")
              .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, "*$1*")
              .replace(/<[^>]+>/g, " ")
          )
            .replace(/\|/g, "\\|")
            .replace(/\s+/g, " ")
            .trim()
      );
      if (cells.length > 0) matrix.push(cells);
    }
    if (matrix.length === 0) return "";
    const colCount = Math.max(...matrix.map((r) => r.length));
    const padded = matrix.map((r) => {
      const copy = [...r];
      while (copy.length < colCount) copy.push("");
      return copy;
    });
    const header = `| ${padded[0].join(" | ")} |`;
    const sep = `| ${padded[0].map(() => "---").join(" | ")} |`;
    const body = padded
      .slice(1)
      .map((r) => `| ${r.join(" | ")} |`)
      .join("\n");
    return `\n\n${header}\n${sep}${body ? "\n" + body : ""}\n\n`;
  });
}

function htmlToCleanMarkdown(html: string): string {
  let out = html || "";

  const imgTokens: string[] = [];
  out = out.replace(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi, (_m, src) => {
    const cleanSrc = String(src || "").trim();
    if (!cleanSrc) return "";
    const idx = imgTokens.length;
    imgTokens.push(`\n\n![Hình minh họa](${cleanSrc})\n\n`);
    return ` __BEAUTIFIER_IMG_${idx}__ `;
  });

  out = htmlTablesToMarkdown(out);

  out = out
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, "\n\n# $1\n\n")
    .replace(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi, "\n\n## $1\n\n")
    .replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, "\n\n### $1\n\n")
    .replace(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi, "\n\n#### $1\n\n");

  out = out
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/(?:ul|ol)>/gi, "\n\n")
    .replace(/<(?:ul|ol)\b[^>]*>/gi, "\n");

  out = out
    .replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**")
    .replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*")
    .replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/gi, "^$1")
    .replace(/<sub\b[^>]*>([\s\S]*?)<\/sub>/gi, "_$1");

  out = out
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|section|article|blockquote)>/gi, "\n\n")
    .replace(/<hr\s*\/?>/gi, "\n\n---\n\n")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "");

  out = decodeHtmlEntities(out);
  out = out.replace(/__BEAUTIFIER_IMG_(\d+)__/g, (_m, idx) => imgTokens[Number(idx)] || "");

  out = out
    .replace(/\*\*\s*\*\*/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return out;
}

async function extractFromDocxFile(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedDocumentInfo> {
  onProgress?.("Đang giải nén file Word (.docx) và đọc công thức OMML / MathType...");
  const [
    { default: JSZip },
    mammothMod,
    { replaceMathTypeObjectsInDocxXml },
    { convertOmmlToLatex },
  ] = await Promise.all([
    import("jszip"),
    import("mammoth"),
    import("../../utils/mathtypeMtefParser"),
    import("../../lib/utils"),
  ]);
  const mammoth = (mammothMod as any).default || mammothMod;

  const arrayBuffer = await file.arrayBuffer();
  let processedBuffer = arrayBuffer;
  let mathTypeCount = 0;
  let ommlCount = 0;
  const fallbackImages: Record<string, string> = {};
  let unparsedMt = 0;

  try {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const docXmlFile = zip.file("word/document.xml");
    if (docXmlFile) {
      let xml = await docXmlFile.async("string");

      const mtRes = await replaceMathTypeObjectsInDocxXml(zip, xml);
      xml = mtRes.xml;
      mathTypeCount = mtRes.convertedCount;
      unparsedMt = mtRes.unparsedCount;
      Object.assign(fallbackImages, mtRes.fallbackImages);

      const escapeXmlText = (raw: string): string =>
        String(raw || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

      if (xml.includes("<m:oMathPara")) {
        xml = xml.replace(/<m:oMathPara\b[\s\S]*?<\/m:oMathPara>/gi, (match) => {
          const latex = convertOmmlToLatex(match);
          if (!latex) return match;
          ommlCount++;
          const clean = upgradeShortVectorsInLatex(
            latex.trim().replace(/^\$+|\$+$/g, "").trim()
          );
          return `<w:r><w:t xml:space="preserve">\n$$${escapeXmlText(clean)}$$\n</w:t></w:r>`;
        });
      }

      if (xml.includes("<m:oMath")) {
        xml = xml.replace(/<m:oMath\b[\s\S]*?<\/m:oMath>/gi, (match) => {
          const latex = convertOmmlToLatex(match);
          if (!latex) return match;
          ommlCount++;
          const clean = upgradeShortVectorsInLatex(
            latex.trim().replace(/^\$+|\$+$/g, "").trim()
          );
          return `<w:r><w:t xml:space="preserve"> $${escapeXmlText(clean)}$ </w:t></w:r>`;
        });
      }

      zip.file("word/document.xml", xml);
      processedBuffer = await zip.generateAsync({ type: "arraybuffer" });
    }
  } catch (err) {
    console.warn("DOCX math preprocessing fallback:", err);
  }

  onProgress?.("Đang dựng lại văn bản, bảng biểu và hình ảnh...");
  const imageStore: Record<string, string> = {};
  let imgCounter = 0;

  const mammothResult = await mammoth.convertToHtml(
    { arrayBuffer: processedBuffer },
    {
      styleMap: ["b => strong", "i => em"],
      convertImage: mammoth.images.imgElement((image: any) => {
        return image.read("base64").then((base64: string) => {
          const id = `IMG_${imgCounter++}`;
          const mime = (image.contentType || "image/png").trim();
          const cleanBase64 = String(base64 || "").replace(/\s+/g, "");
          const dataUrl = `data:${mime};base64,${cleanBase64}`;
          imageStore[id] = dataUrl;
          return { src: dataUrl };
        });
      }),
    }
  );

  let html = mammothResult.value || "";

  for (const [mtKey, dataUrl] of Object.entries(fallbackImages)) {
    imgCounter++;
    html = html.split(`[[${mtKey}]]`).join(`<img src="${dataUrl}" alt="Công thức" />`);
  }

  const rawText = repairPiecewiseFunctionTables(htmlToCleanMarkdown(html));
  const notice =
    unparsedMt > 0
      ? `Có ${unparsedMt} công thức MathType dạng ảnh vector cũ chưa chứa dữ liệu MTEF; thầy/cô có thể kiểm tra lại ở khung xem trước.`
      : undefined;

  return {
    rawText,
    fileName: file.name,
    fileKind: "docx",
    imageCount: imgCounter,
    mathTypeCount,
    ommlCount,
    notice,
  };
}

async function extractFromPdfFile(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedDocumentInfo> {
  const { extractPdfContentForShuffler } = await import("../../utils/shufflerPdfParser");
  const arrayBuffer = await file.arrayBuffer();
  const parsed = await extractPdfContentForShuffler(arrayBuffer, { onProgress });

  let content = parsed.content || "";
  let embeddedImages = 0;
  for (const [tokenId, dataUrl] of Object.entries(parsed.imageStore || {})) {
    if (!dataUrl) continue;
    const tokenPattern = new RegExp(`\\[\\[${tokenId}\\]\\]`, "g");
    if (tokenPattern.test(content)) {
      content = content.replace(tokenPattern, `\n\n![Hình minh họa](${dataUrl})\n\n`);
      embeddedImages++;
    }
  }

  return {
    rawText: content.trim(),
    fileName: file.name,
    fileKind: "pdf",
    pageCount: parsed.pageCount,
    imageCount: embeddedImages,
    mathTypeCount: 0,
    ommlCount: 0,
    notice: parsed.notice,
  };
}

export async function extractUploadedAiDocument(
  file: File,
  onProgress?: (msg: string) => void
): Promise<ExtractedDocumentInfo> {
  const lower = (file.name || "").toLowerCase();

  if (lower.endsWith(".docx")) {
    return extractFromDocxFile(file, onProgress);
  }
  if (lower.endsWith(".pdf")) {
    return extractFromPdfFile(file, onProgress);
  }
  if (lower.endsWith(".html") || lower.endsWith(".htm")) {
    onProgress?.("Đang đọc tài liệu HTML...");
    const text = await file.text();
    const rawText = htmlToCleanMarkdown(text);
    const imageCount = (rawText.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length;
    return {
      rawText,
      fileName: file.name,
      fileKind: "html",
      imageCount,
      mathTypeCount: 0,
      ommlCount: 0,
    };
  }
  if (lower.endsWith(".doc")) {
    throw new Error(
      "Định dạng Word cũ (.doc) chưa được hỗ trợ trực tiếp trên trình duyệt. Thầy/cô vui lòng mở bằng Word và Lưu dưới dạng .docx (hoặc .pdf) rồi tải lại."
    );
  }

  onProgress?.("Đang đọc nội dung văn bản...");
  const text = await file.text();
  return {
    rawText: text.replace(/\r\n/g, "\n").trim(),
    fileName: file.name,
    fileKind: lower.endsWith(".md") ? "markdown" : "text",
    imageCount: (text.match(/!\[[^\]]*\]\([^)]+\)/g) || []).length,
    mathTypeCount: 0,
    ommlCount: 0,
  };
}

function sanitizeFormulaBody(inner: string): string {
  let s = (inner || "").trim();
  if (!s) return "";

  s = s.replace(
    /\\\\(frac|dfrac|tfrac|sqrt|vec|overrightarrow|sin|cos|tan|cot|log|ln|lim|int|sum|prod|alpha|beta|gamma|delta|Delta|pi|theta|omega|infty|le|ge|leq|geq|neq|approx|pm|mp|times|cdot|div|in|notin|subset|cup|cap|emptyset|forall|exists|Rightarrow|Leftrightarrow|rightarrow|leftrightarrow|mathbb|mathrm|text|left|right|begin|end|overline|widehat|angle|perp|parallel|quad|qquad|setminus)/g,
    "\\$1"
  );

  s = s
    .replace(/\\dfrac\b/g, "\\frac")
    .replace(/\\tfrac\b/g, "\\frac")
    .replace(/\\leqslant\b/g, "\\le")
    .replace(/\\geqslant\b/g, "\\ge")
    .replace(/\\leq\b/g, "\\le")
    .replace(/\\geq\b/g, "\\ge")
    .replace(/\\neq\b/g, "\\neq")
    .replace(/≥/g, "\\ge ")
    .replace(/≤/g, "\\le ")
    .replace(/≠/g, "\\neq ")
    .replace(/±/g, "\\pm ")
    .replace(/×/g, "\\times ")
    .replace(/·/g, "\\cdot ")
    .replace(/∞/g, "\\infty ")
    .replace(/⇒/g, "\\Rightarrow ")
    .replace(/⇔/g, "\\Leftrightarrow ")
    .replace(/→/g, "\\rightarrow ")
    .replace(/∈/g, "\\in ")
    .replace(/∉/g, "\\notin ")
    .replace(/∀/g, "\\forall ")
    .replace(/∃/g, "\\exists ")
    .replace(/π/g, "\\pi ")
    .replace(/ℝ/g, "\\mathbb{R}")
    .replace(/ℤ/g, "\\mathbb{Z}")
    .replace(/ℕ/g, "\\mathbb{N}")
    .replace(/ℚ/g, "\\mathbb{Q}");

  s = s.replace(
    /(?<![\\a-zA-Z])(?:\\mathbb\{R\}|R)\s*(?:\\setminus|\\\\|\\)?\s*\\\{/g,
    "\\mathbb{R} \\setminus \\{"
  );

  // Repair glued trig/lim products often emitted by OMML/Word extractors
  s = s
    .replace(/(?<![\\a-zA-Z])sin\s*([a-zA-Z])\s*sin\s*([a-zA-Z])(?![a-zA-Z])/g, "\\sin $1 \\sin $2")
    .replace(/(?<![\\a-zA-Z])cos\s*([a-zA-Z])\s*cos\s*([a-zA-Z])(?![a-zA-Z])/g, "\\cos $1 \\cos $2")
    .replace(/(?<![\\a-zA-Z])sin\s*([a-zA-Z])\s*cos\s*([a-zA-Z])(?![a-zA-Z])/g, "\\sin $1 \\cos $2")
    .replace(/(?<![\\a-zA-Z])cos\s*([a-zA-Z])\s*sin\s*([a-zA-Z])(?![a-zA-Z])/g, "\\cos $1 \\sin $2")
    .replace(/(?<![\\a-zA-Z])(?:khi)(?=[xyztabcmXYZTABCM]\b|[xyztabcm]\s*[<>]|\\)/gi, " \\text{khi } ")
    .replace(/(?:\\lim|(?<![\\a-zA-Z])lim)\s*([a-zA-Z])\s*\\to\s*([^\s{]+)\s*(?=[a-zA-Z\\(])/g, "\\lim_{$1 \\to $2} ");

  // Repair Word OMML unclosed piecewise brace like:
  // `f(x) = { \frac{{x}^{2}-4}{x-2} khi x>2 2x+m khi x\le 2`
  if (
    !s.includes("\\begin{cases}") &&
    /\{\s*(?!\s*\})/.test(s) &&
    /(?:\\text\{khi\s*\}|\bkhi\b)/i.test(s)
  ) {
    const braceOpenCount = (s.replace(/\\\{/g, "").match(/\{/g) || []).length;
    const braceCloseCount = (s.replace(/\\\}/g, "").match(/\}/g) || []).length;
    if (braceOpenCount > braceCloseCount) {
      const mPiece = s.match(
        /^([\s\S]*?=\s*)\{\s*([\s\S]+?)(?:\\text\{khi\s*\}|\bkhi\b)\s*([xyztabcmXYZTABCM]\s*(?:\\leq|\\geq|\\le|\\ge|\\neq|\\ne|[<>=]|!=)\s*[^\s}]+)\s+([\s\S]+?)(?:\\text\{khi\s*\}|\bkhi\b)\s*([xyztabcmXYZTABCM]\s*(?:\\leq|\\geq|\\le|\\ge|\\neq|\\ne|[<>=]|!=)\s*[^\s}]+)\s*\}?\s*$/i
      );
      if (mPiece) {
        s = `${mPiece[1]}\\begin{cases} ${mPiece[2].trim()} & \\text{khi } ${mPiece[3].trim()} \\\\ ${mPiece[4].trim()} & \\text{khi } ${mPiece[5].trim()} \\end{cases}`;
      }
    }
  }

  s = upgradeShortVectorsInLatex(s);

  return s.trim();
}

function unwrapOuterCodeFence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:markdown|md|latex|tex|text)?\s*\n([\s\S]*?)\n```\s*$/i);
  if (match && match[1].trim().length > 40) {
    return match[1].trim();
  }
  return text;
}

/**
 * Clean stray/unclosed HTML layout wrappers (e.g. unclosed `<div style="text-align: center;">`
 * from PDF OCR or AI copy-paste) so alignment never leaks into questions/options and raw
 * HTML blocks never break Markdown bold parsing (`**Câu 1.**`).
 */
function cleanStrayHtmlLayoutTags(text: string): string {
  if (!text || !text.includes("<")) return text;

  const protectedTokens: string[] = [];
  const protect = (raw: string) => {
    const idx = protectedTokens.length;
    protectedTokens.push(raw);
    return `__HTML_SAFE_TOK_${idx}__`;
  };

  let out = text;
  // Protect math blocks, media, SVGs, and tables
  out = out.replace(
    /\$\$[\s\S]*?\$\$|\$[^$\n]+?\$|<svg-wrapper\b[\s\S]*?<\/svg-wrapper>|<svg\b[\s\S]*?<\/svg>|<table\b[\s\S]*?<\/table>|<img\b[^>]*>/gi,
    (m) => protect(m)
  );

  // Convert <div style="text-align: center;"> / <center> blocks cleanly:
  // Keep centering ONLY for short non-question title blocks (1-4 lines before blank line or first question),
  // and always ensure a properly closed block so it never leaks into Câu 1, A., B., C., D.
  const lines = out.split("\n");
  const rebuilt: string[] = [];
  const isExamBodyLine = (ln: string) =>
    /^(?:#{1,4}\s*)?(?:[-*•]\s*)?(?:\*{0,2})(?:(?:Câu|Bài|Question|Problem)\s+\d+|PHẦN\s+(?:I{1,3}|IV|[1-4])\b|[A-D][\.\)]\s+|[a-d]\)\s+)/i.test(
      ln.trim()
    );

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (/^<(?:div\b[^>]*text-align\s*:\s*center[^>]*|center\b[^>]*)>$/i.test(trimmed)) {
      const titleLines: string[] = [];
      let j = i + 1;
      let closedExplicitly = false;
      while (j < lines.length && titleLines.length < 5) {
        const cur = lines[j].trim();
        if (/^<\/(?:div|center)>$/i.test(cur)) {
          closedExplicitly = true;
          j++;
          break;
        }
        if (!cur) {
          break;
        }
        if (isExamBodyLine(cur)) {
          break;
        }
        const cleanedLine = cur
          .replace(/<\/(?:div|center)>$/i, "")
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<\/?(?:strong|b)>/gi, "**")
          .replace(/<\/?(?:em|i)>/gi, "*")
          .replace(/<\/?(?:p|span|font|div|center)\b[^>]*>/gi, "")
          .trim();
        if (/<\/(?:div|center)>$/i.test(cur)) {
          if (cleanedLine) titleLines.push(...cleanedLine.split("\n").map((s) => s.trim()).filter(Boolean));
          closedExplicitly = true;
          j++;
          break;
        }
        if (cleanedLine) {
          titleLines.push(...cleanedLine.split("\n").map((s) => s.trim()).filter(Boolean));
        }
        j++;
      }

      if (titleLines.length > 0 && titleLines.length <= 5 && !titleLines.some(isExamBodyLine)) {
        const formattedTitle = titleLines
          .map((tl, idx) => {
            const plain = tl.replace(/^\*{1,2}|\*{1,2}$/g, "").trim();
            return idx === 0
              ? `<div style="font-weight:700;font-size:15.5px;letter-spacing:0.01em;">${plain}</div>`
              : `<div style="font-size:14.5px;margin-top:2px;">${plain}</div>`;
          })
          .join("");
        rebuilt.push(`<div style="text-align:center;margin:6px 0 14px 0;">${formattedTitle}</div>`);
        rebuilt.push("");
        i = closedExplicitly ? j : j;
        continue;
      }
      // If it didn't wrap a short title, just drop the stray opening tag
      i++;
      continue;
    }

    // Inline <div style="text-align:center">Title</div> on a single line
    const singleCentered = trimmed.match(
      /^<(?:div\b[^>]*text-align\s*:\s*center[^>]*|center\b[^>]*)>([\s\S]*?)<\/(?:div|center)>$/i
    );
    if (singleCentered && !isExamBodyLine(singleCentered[1])) {
      const inner = singleCentered[1]
        .replace(/<br\s*\/?>/gi, "<br/>")
        .replace(/<\/?(?:p|span|font|div|center)\b[^>]*>/gi, "")
        .trim();
      if (inner) {
        rebuilt.push(`<div style="text-align:center;margin:6px 0 12px 0;font-weight:700;">${inner}</div>`);
        rebuilt.push("");
      }
      i++;
      continue;
    }

    // Keep dotted-line helper divs intact; strip other stray layout divs/center/p tags
    if (/data-docx-dotted-lines|no-print/i.test(rawLine)) {
      rebuilt.push(rawLine);
      i++;
      continue;
    }

    let cleaned = rawLine
      .replace(/<\/?(?:div|center|section|article|header|footer|p|span|font)\b[^>]*>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n");
    rebuilt.push(cleaned);
    i++;
  }

  out = rebuilt.join("\n");
  out = out.replace(/__HTML_SAFE_TOK_(\d+)__/g, (_m, idx) => protectedTokens[Number(idx)] || "");
  return out;
}

function stripAiChatterLines(text: string): string {
  const lines = text.split("\n");

  let start = 0;
  let checkedTop = 0;
  while (start < lines.length && checkedTop < 6) {
    const trimmed = lines[start].trim();
    if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) {
      start++;
      continue;
    }
    if (AI_INTRO_LINE_PATTERNS.some((re) => re.test(trimmed))) {
      start++;
      checkedTop++;
      while (start < lines.length && (!lines[start].trim() || /^[-*_]{3,}$/.test(lines[start].trim()))) {
        start++;
      }
      continue;
    }
    break;
  }

  let end = lines.length - 1;
  let checkedBottom = 0;
  while (end >= start && checkedBottom < 6) {
    const trimmed = lines[end].trim();
    if (!trimmed || /^[-*_]{3,}$/.test(trimmed)) {
      end--;
      continue;
    }
    if (AI_OUTRO_LINE_PATTERNS.some((re) => re.test(trimmed))) {
      end--;
      checkedBottom++;
      while (end >= start && (!lines[end].trim() || /^[-*_]{3,}$/.test(lines[end].trim()))) {
        end--;
      }
      continue;
    }
    break;
  }

  return lines.slice(start, end + 1).join("\n").trim();
}

function normalizeAllMathDelimiters(text: string): { text: string; fixedCount: number } {
  let out = text;
  let fixedCount = 0;

  const mediaTokens: string[] = [];
  out = out.replace(/!\[[^\]]*\]\([^)]+\)|<img\b[^>]*>/gi, (m) => {
    const idx = mediaTokens.length;
    mediaTokens.push(m);
    return `__SAFE_MEDIA_${idx}__`;
  });

  out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner) => {
    const body = sanitizeFormulaBody(inner);
    if (!body) return "";
    fixedCount++;
    return `\n$$\n${body}\n$$\n`;
  });

  out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner) => {
    const body = sanitizeFormulaBody(inner);
    if (!body) return "";
    fixedCount++;
    return `$${body}$`;
  });

  // Bridge Word/MathType split inline math where plain-text operators/subscripts sit between two `$...$` blocks
  // e.g. `$(S_n):S_n$ =u_{1}+u_{2}+...+$u_n$` -> `$(S_n):S_n = u_{1}+u_{2}+\dots+u_n$`
  const mathBridgeToken =
    "(?:[a-zA-Z](?:_(?:\\{[^{}\\n]+\\}|[0-9a-zA-Z]+)|\\^(?:\\{[^{}\\n]+\\}|[0-9a-zA-Z]+))|\\\\[a-zA-Z]+|\\d+(?:[.,]\\d+)?|\\.{3}|…|[=+\\-*/<>^_()])";
  const bridgeBetweenInlineMathRe = new RegExp(
    `(?<!\\$)\\$(?!\\$)([^$\\n]+?)(?<!\\$)\\$(?!\\$)([ \\t]*(?:[=+\\-<>]|\\\\(?:cdot|times|pm|le|ge|ne))[ \\t]*(?:${mathBridgeToken}[ \\t]*)*)(?<!\\$)\\$(?!\\$)([^$\\n]+?)(?<!\\$)\\$(?!\\$)`,
    "g"
  );
  for (let pass = 0; pass < 4; pass++) {
    const prev = out;
    out = out.replace(bridgeBetweenInlineMathRe, (full, left, mid, right) => {
      if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ|]/i.test(mid)) {
        return full;
      }
      const cleanMid = mid.replace(/\.\.\.|…/g, "\\dots ").trim();
      fixedCount++;
      return `$${left.trim()} ${cleanMid} ${right.trim()}$`;
    });
    if (out === prev) break;
  }

  // Absorb trailing plain-text math RHS directly attached to an inline formula
  // e.g. `$\lim_{n\to+\infty}(S_n-7)$=3` or `$(S_n):S_n$ =u_{1}+u_{2}+...+u_n`
  const trailingMathRhsRe = new RegExp(
    `(?<!\\$)\\$(?!\\$)([^$\\n]+?)(?<!\\$)\\$(?!\\$)[ \\t]*([=<>][ \\t]*(?:-?\\d+(?:[.,]\\d+)?|(?:${mathBridgeToken}[ \\t]*){2,}))(?![\\wÀ-ỹ$])`,
    "g"
  );
  out = out.replace(trailingMathRhsRe, (full, left, rhs) => {
    if (left.includes("|") || /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ|]/i.test(rhs)) {
      return full;
    }
    const trimmedRhs = rhs.trim();
    if (!trimmedRhs || trimmedRhs.length > 120) return full;
    const cleanRhs = trimmedRhs.replace(/\.\.\.|…/g, "\\dots ");
    fixedCount++;
    return `$${left.trim()} ${cleanRhs}$`;
  });

  // Protect already-delimited $$...$$ and $...$ math before running bare ChatGPT [...] / (\cmd...) fallback converters
  // so expressions like `$u_n = 3 \cdot \left(\frac{1}{2}\right)^{n-1}$` are NEVER split inside `\left(...\right)`.
  const existingMathTokens: string[] = [];
  out = out.replace(/\$\$[\s\S]*?\$\$|(?<!\$)\$(?!\$)[^$\n]+?(?<!\$)\$(?!\$)/g, (m) => {
    const idx = existingMathTokens.length;
    existingMathTokens.push(m);
    return `__SAFE_EXISTING_MATH_${idx}__`;
  });

  // Wrap standalone unwrapped subscript sequence chains (e.g. `S_n=u_{1}+u_{2}+...+u_n`)
  out = out.replace(
    /(?<![\\$\wÀ-ỹ])([a-zA-Z]_(?:\{[^{}\n]+\}|[0-9a-zA-Z]+)(?:\s*[=+\-]\s*(?:[a-zA-Z]_(?:\{[^{}\n]+\}|[0-9a-zA-Z]+)|\d+|\.{3}|…|\\(?:dots|cdots|ldots)))+)(?![\wÀ-ỹ$])/g,
    (full) => {
      const clean = full.replace(/\.\.\.|…/g, "\\dots ").trim();
      fixedCount++;
      return `$${clean}$`;
    }
  );

  out = out.replace(
    /^[ \t]*\[[ \t]*([^\n\]]+)[ \t]*\][ \t]*$/gm,
    (full, inner) => {
      if (LATEX_SIGNAL_RE.test(inner) && !/^IMG_\d+$/.test(inner.trim())) {
        const body = sanitizeFormulaBody(inner);
        fixedCount++;
        return `\n$$\n${body}\n$$\n`;
      }
      return full;
    }
  );

  out = out.replace(
    /(?<!\\(?:left|big|Big|bigg|Bigg))\(\s*(\\[a-zA-Z]+[^()\n]{0,160})\s*\)/g,
    (full, inner) => {
      if (
        LATEX_SIGNAL_RE.test(inner) &&
        !inner.includes("$") &&
        !/\\(?:left|right)\b/.test(inner)
      ) {
        const body = sanitizeFormulaBody(inner);
        fixedCount++;
        return `$${body}$`;
      }
      return full;
    }
  );

  out = out.replace(
    /__SAFE_EXISTING_MATH_(\d+)__/g,
    (_m, idx) => existingMathTokens[Number(idx)] || ""
  );

  const envNames = "cases|aligned|align\\*?|gather\\*?|pmatrix|bmatrix|vmatrix|matrix|array";
  const bareEnvRe = new RegExp(
    `(\\$\\$[\\s\\S]*?\\$\\$|\\$[^\\$\\n]+?\\$)|(\\\\begin\\{(?:${envNames})\\}[\\s\\S]*?\\\\end\\{(?:${envNames})\\})`,
    "g"
  );
  out = out.replace(bareEnvRe, (match, existingMath, bareEnv) => {
    if (existingMath) return existingMath;
    if (bareEnv) {
      fixedCount++;
      return `\n$$\n${sanitizeFormulaBody(bareEnv)}\n$$\n`;
    }
    return match;
  });

  out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner) => {
    const cleaned = sanitizeFormulaBody(inner);
    if (!cleaned) return "";
    if (cleaned !== inner.trim()) fixedCount++;
    return `\n$$\n${cleaned}\n$$\n`;
  });

  out = out.replace(/(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g, (full, inner) => {
    if (/^\d+(?:[.,]\d+)?\s*(?:USD|VND|đ|triệu|nghìn)/i.test(inner.trim())) {
      return full;
    }
    const cleaned = sanitizeFormulaBody(inner);
    if (!cleaned) return "";
    if (cleaned !== inner) fixedCount++;
    return `$${cleaned}$`;
  });

  out = out.replace(/(^|\s)(\*{0,2}[A-Da-d][\.\:\)]\*{0,2})(\$)/gm, "$1$2 $3");
  out = out.replace(/__SAFE_MEDIA_(\d+)__/g, (_m, idx) => mediaTokens[Number(idx)] || "");

  return { text: out, fixedCount };
}

function processSolutionsMode(
  text: string,
  mode: AiBeautifyOptions["solutionMode"]
): { body: string; solutions: string; solutionCount: number } {
  const lines = text.split("\n");
  const solutionHeaderRe =
    /^\s*(?:#{1,4}\s*)?(?:[-*•]\s*)?(?:\*{1,2})?(?:Lời\s+giải(?:\s+chi\s+tiết)?|Hướng\s+dẫn\s+(?:giải|chấm)|Đáp\s+án(?:\s+chi\s+tiết|\s+đúng)?|Giải\s+thích|Đáp\s+số|Phân\s+tích\s+đáp\s+án|Chọn\s+(?:đáp\s+án\s+)?[A-D]\.?)\s*(?:\*{1,2})?\s*[:.]?/i;
  const questionStartRe =
    /^\s*(?:#{1,4}\s*)?(?:\*{0,2})(?:Câu|Bài|Question|Problem)\s+(\d+)(?:\s*\([^)]*\))?\s*[:.)]/i;
  const partStartRe =
    /^\s*(?:#{1,4}\s*)?(?:\*{0,2})(?:PHẦN\s+(?:I{1,3}|IV|[1-4])|[IVX]+\.\s+|A\.\s+KIẾN\s+THỨC|B\.\s+CÁC\s+DẠNG|C\.\s+BÀI\s+TẬP)/i;
  const trailingAnswerBlockHeaderRe =
    /^\s*(?:#{1,4}\s*)?(?:\*{0,2})(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s+VÀ\s+HƯỚNG\s+DẪN\s+CHẤM|HƯỚNG\s+DẪN\s+CHẤM(?:\s+CHI\s+TIẾT)?|ĐÁP\s+ÁN\s+CHI\s+TIẾT|LỜI\s+GIẢI\s+CHI\s+TIẾT)\b/i;

  let solutionCount = 0;
  for (const ln of lines) {
    if (solutionHeaderRe.test(ln) || trailingAnswerBlockHeaderRe.test(ln)) {
      solutionCount++;
    }
  }

  if (mode === "inline") {
    return { body: text, solutions: "", solutionCount };
  }

  const bodyLines: string[] = [];
  const collectedSolutions: string[] = [];
  let inSolutionBlock = false;
  let inTrailingAnswerSection = false;
  let currentQuestionLabel = "";
  let currentSolBuffer: string[] = [];

  const flushSolutionBuffer = () => {
    const joined = currentSolBuffer.join("\n").trim();
    if (joined) {
      if (currentQuestionLabel && !/^\s*(?:\*{0,2})(?:Câu|Bài)\s+\d+/i.test(joined)) {
        collectedSolutions.push(`**${currentQuestionLabel}.** ${joined}`);
      } else {
        collectedSolutions.push(joined);
      }
    }
    currentSolBuffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!inTrailingAnswerSection && trailingAnswerBlockHeaderRe.test(trimmed)) {
      flushSolutionBuffer();
      inSolutionBlock = false;
      inTrailingAnswerSection = true;
      const bareHeading = trimmed
        .replace(/^#{1,4}\s*/, "")
        .replace(/^\*{1,3}|\*{1,3}$/g, "")
        .replace(/[:.\-—–\s]+$/g, "")
        .trim();
      const isGenericSolutionTitle =
        /^(?:đáp\s+án(?:\s*(?:&|và|-|–|—)\s*(?:hướng\s+dẫn\s+(?:giải|chấm)|lời\s+giải(?:\s+chi\s+tiết)?)(?:\s+chi\s+tiết)?)?|lời\s+giải(?:\s+chi\s+tiết)?(?:\s*(?:&|và|-|–|—)\s*hướng\s+dẫn\s+(?:giải|chấm)(?:\s+chi\s+tiết)?)?|hướng\s+dẫn\s+(?:giải|chấm)(?:\s+chi\s+tiết)?|bảng\s+đáp\s+án\s+và\s+(?:lời\s+giải|hướng\s+dẫn\s+(?:giải|chấm))(?:\s+chi\s+tiết)?)$/i.test(
          bareHeading
        );
      if (!isGenericSolutionTitle) {
        collectedSolutions.push(line);
      }
      continue;
    }

    if (inTrailingAnswerSection) {
      collectedSolutions.push(line);
      continue;
    }

    const qMatch = trimmed.match(questionStartRe);
    if (qMatch) {
      if (inSolutionBlock) {
        flushSolutionBuffer();
        inSolutionBlock = false;
      }
      const isBai = /Bài/i.test(trimmed.slice(0, 12));
      currentQuestionLabel = `${isBai ? "Bài" : "Câu"} ${qMatch[1]}`;
      bodyLines.push(line);
      continue;
    }

    if (partStartRe.test(trimmed)) {
      if (inSolutionBlock) {
        flushSolutionBuffer();
        inSolutionBlock = false;
      }
      currentQuestionLabel = "";
      bodyLines.push(line);
      continue;
    }

    if (!inSolutionBlock && solutionHeaderRe.test(trimmed)) {
      inSolutionBlock = true;
      currentSolBuffer.push(line);
      continue;
    }

    if (inSolutionBlock) {
      if (/^[-*_]{3,}$/.test(trimmed)) {
        flushSolutionBuffer();
        inSolutionBlock = false;
        continue;
      }
      currentSolBuffer.push(line);
    } else {
      bodyLines.push(line);
    }
  }

  flushSolutionBuffer();

  const body = bodyLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const solutions =
    mode === "hide" ? "" : collectedSolutions.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();

  return { body, solutions, solutionCount };
}

function normalizeVietnameseExamStructure(
  text: string,
  autoBoldLabels: boolean
): string {
  const normalizedInput = text.replace(
    /(\*{0,2}\s*MÃ\s+ĐỀ(?:\s+THI)?\s*[:.]?\s*[A-Za-z0-9\-]+)\s*(?=(?:\*{0,2})PHẦN\s+(?:I{1,3}|IV|[1-4])\b)/gi,
    (_m, codePart) => {
      const trimmedCode = codePart.trim();
      const balanced =
        trimmedCode.startsWith("**") && !trimmedCode.endsWith("**")
          ? `${trimmedCode}**`
          : trimmedCode;
      return `${balanced}\n\n`;
    }
  );
  const lines = normalizedInput.split("\n");
  const out: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const trimmed = line.trim();

    if (/^(?:#{1,4}\s*)?(?:\*{0,2})PHẦN\s+(?:I{1,3}|IV|[1-4])\b/i.test(trimmed)) {
      const cleaned = trimmed
        .replace(/^#{1,4}\s*/, "")
        .replace(/^\*{1,2}|\*{1,2}$/g, "")
        .trim();
      out.push("");
      out.push(`### ${cleaned}`);
      out.push("");
      continue;
    }

    if (autoBoldLabels) {
      const qLineMatch = trimmed.match(
        /^(?:#{1,4}\s*)?(?:[-*•]\s+)?(?:\*{0,3}\s*)(Câu|Bài)\s+(\d+)(\s*\([^)]*\))?(?:\s*\*{0,3})\s*[:.]?\s*(?:\*{0,3})(.*)$/i
      );
      if (qLineMatch && /[:.]|\*{2}/.test(trimmed.slice(0, 24))) {
        const kind = qLineMatch[1].toLowerCase() === "bài" ? "Bài" : "Câu";
        const num = qLineMatch[2];
        const pts = qLineMatch[3] ? qLineMatch[3].trim() : "";
        let rest = (qLineMatch[4] || "").trim();
        // Clean stray unmatched bold asterisks when AI wrapped the whole question line in **...**
        rest = rest.replace(/^\*{1,3}\s*/, "");
        const boldPairCount = (rest.match(/\*\*/g) || []).length;
        if (boldPairCount % 2 === 1 && /\*\*\s*$/.test(rest)) {
          rest = rest.replace(/\*\*\s*$/, "").trim();
        }
        const label = pts ? `**${kind} ${num}** *${pts}*:` : `**${kind} ${num}.**`;
        out.push(rest ? `${label} ${rest}` : label);
        continue;
      }

      const solMatch = trimmed.match(
        /^(?:#{1,4}\s*)?(?:[-*•]\s+)?(?:\*{0,3}\s*)(Lời\s+giải(?:\s+chi\s+tiết)?|Hướng\s+dẫn\s+(?:giải|chấm)|Đáp\s+án|Đáp\s+số)(?:\s*\*{0,3})\s*[:.]?\s*(?:\*{0,3})(.*)$/i
      );
      if (solMatch) {
        const label = solMatch[1].trim();
        let rest = (solMatch[2] || "").trim().replace(/^\*{1,3}\s*/, "");
        const boldPairCount = (rest.match(/\*\*/g) || []).length;
        if (boldPairCount % 2 === 1 && /\*\*\s*$/.test(rest)) {
          rest = rest.replace(/\*\*\s*$/, "").trim();
        }
        out.push(rest ? `**${label}:** ${rest}` : `**${label}:**`);
        continue;
      }

      // Split multiple choices crammed on one line (e.g. "A. $2$   B. $4$   C. $-2$   D. $6$" or "A. ...   B. ...")
      const hasMultiOptionsOnLine =
        /^(?:[-*•]\s*)?(?:\*{0,3})[AC][\.\)](?:\*{0,3})\s+.+\s{2,}(?:\*{0,3})[BD][\.\)](?:\*{0,3})\s+/i.test(
          trimmed
        );
      if (hasMultiOptionsOnLine) {
        const mathVault: string[] = [];
        const masked = trimmed.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+?\$/g, (m) => {
          const idx = mathVault.length;
          mathVault.push(m);
          return `__OPT_MATH_${idx}__`;
        });
        const splitChunks = masked
          .split(/(?=(?:^|\s{2,}|\t)(?:\*{0,3})[A-D][\.\)](?:\*{0,3})\s+)/)
          .map((seg) =>
            seg
              .trim()
              .replace(/__OPT_MATH_(\d+)__/g, (_m, i) => mathVault[Number(i)] || "")
          )
          .filter(Boolean);
        if (splitChunks.length >= 2) {
          for (const chunk of splitChunks) {
            const cm = chunk.match(
              /^(?:[-*•]\s*)?(?:\*{0,3}\s*)([A-D])(?:\s*\*{0,3})([.)])\s*(?:\*{0,3})\s*(.+)$/
            );
            if (cm) {
              out.push(`**${cm[1]}.** ${cm[3].trim()}`);
            } else {
              out.push(chunk);
            }
          }
          continue;
        }
      }

      const optMatch = trimmed.match(/^(?:[-*•]\s*)?(?:\*{0,3}\s*)([A-D])(?:\s*\*{0,3})([.)])\s*(?:\*{0,3})\s*(.+)$/);
      if (optMatch) {
        let optBody = optMatch[3].trim().replace(/^\*{1,3}\s*/, "");
        const boldPairCount = (optBody.match(/\*\*/g) || []).length;
        if (boldPairCount % 2 === 1 && /\*\*\s*$/.test(optBody)) {
          optBody = optBody.replace(/\*\*\s*$/, "").trim();
        }
        out.push(`**${optMatch[1]}.** ${optBody}`);
        continue;
      }

      const tfMatch = trimmed.match(/^(?:[-*•]\s*)?(?:\*{0,3}\s*)([a-d])(?:\s*\*{0,3})\)\s*(?:\*{0,3})\s*(.+)$/);
      if (tfMatch) {
        let tfBody = tfMatch[2].trim().replace(/^\*{1,3}\s*/, "");
        const boldPairCount = (tfBody.match(/\*\*/g) || []).length;
        if (boldPairCount % 2 === 1 && /\*\*\s*$/.test(tfBody)) {
          tfBody = tfBody.replace(/\*\*\s*$/, "").trim();
        }
        out.push(`**${tfMatch[1]})** ${tfBody}`);
        continue;
      }
    }

    if (/^\s*•\s+/.test(line)) {
      out.push(line.replace(/^\s*•\s+/, "- "));
      continue;
    }

    out.push(line);
  }

  // Final safety pass: ensure bold question/option labels never have internal padding spaces
  // or missing trailing space (which causes CommonMark to render literal **Câu 1.**)
  return out
    .join("\n")
    .replace(/\*\*[ \t]*((?:Câu|Bài)\s+\d+\s*[:.]?)[ \t]*\*\*(?=\S)/gi, "**$1** ")
    .replace(/\*\*[ \t]*((?:Câu|Bài)\s+\d+\s*[:.]?)[ \t]*\*\*/gi, "**$1**")
    .replace(/\*\*[ \t]*([A-D]\.|[a-d]\))[ \t]*\*\*(?=\S)/g, "**$1** ")
    .replace(/\*\*[ \t]*([A-D]\.|[a-d]\))[ \t]*\*\*/g, "**$1**");
}

function stripHtmlAndMarkdown(input: string): string {
  return decodeHtmlEntities(
    input
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/^#{1,6}\s*/, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeHeadingCompare(input: string): string {
  return stripHtmlAndMarkdown(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function stripTrailingMetaFromTitle(raw: string): string {
  let cleaned = stripHtmlAndMarkdown(raw)
    .replace(/^[•\-–—|:]+\s*/, "")
    .replace(/\s*[•\-–—|:]+$/, "")
    .trim();

  const suffixPatterns = [
    /\s*[-–—|•(,]*\s*năm\s+học\s*\d{4}\s*[-–—\/]\s*\d{4}\s*\)?$/i,
    /\s*[-–—|•(,]*\s*thời\s+gian(?:\s+làm\s+bài)?\s*[:\-]?\s*\d{1,3}\s*phút.*$/i,
    /\s*[-–—|•(,]*\s*mã\s+đề(?:\s+thi)?\s*[:\-]?\s*[A-Za-z0-9]{1,6}\s*\)?$/i,
    /\s*[-–—|•(,]*\s*\(?\s*không\s+kể\s+thời\s+gian\s+phát\s+đề\s*\)?$/i,
    /\s*[-–—|•]\s*môn(?:\s+học)?\s*[:\-]?\s*(?:toán(?:\s+học)?|vật\s+l[íý]|hóa\s+học|sinh\s+học|ngữ\s+văn|tiếng\s+anh|lịch\s+sử|địa\s+l[íý]|tin\s+học|gdkt\s*&\s*pl|khtn)(?:\s*(?:lớp|khối)?\s*(?:1[0-2]|[6-9]))?$/i,
  ];

  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const re of suffixPatterns) {
      const next = cleaned.replace(re, "").trim();
      if (next !== cleaned && next.length >= 6) {
        cleaned = next;
        changed = true;
      }
    }
    if (!changed) break;
  }

  return cleaned.replace(/\s*[-–—|•:]+$/, "").trim();
}

const GENERIC_FILENAMES_RE =
  /^(?:document|doc|file|output|untitled|export|download|tai\s*lieu|bai\s*tap|new\s*document|scan|copy|van\s*ban|ket\s*qua|temp|tmp|pdf|docx|chua\s*dat\s*ten|\d+)$/i;

export function extractMetadataFromFileName(fileName?: string): Partial<AiDocMetadata> {
  if (!fileName || !fileName.trim()) return {};
  const withoutExt = fileName
    .trim()
    .replace(/\.(docx?|pdf|md|markdown|txt|html?)$/i, "")
    .replace(/[_]+/g, " ")
    .replace(/\s*[-–—]\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();

  if (!withoutExt) return {};
  const result: Partial<AiDocMetadata> = {};

  const subjectMatch = withoutExt.match(
    /(?:môn\s*)?(toán(?:\s+học)?|vật\s+l[íý]|hóa\s+học|sinh\s+học|ngữ\s+văn|tiếng\s+anh|lịch\s+sử|địa\s+l[íý]|tin\s+học|gdkt\s*&\s*pl|khtn)/i
  );
  if (subjectMatch) {
    result.subject = subjectMatch[1].trim().toUpperCase();
  }

  const gradeMatch = withoutExt.match(
    /(?:lớp|khối|toán|vật\s+l[íý]|hóa\s+học|sinh\s+học|ngữ\s+văn|tiếng\s+anh|tin\s+học|khtn)\s*(1[0-2]|[6-9])\b/i
  );
  if (gradeMatch) {
    result.grade = gradeMatch[1];
  }

  const strippedForCheck = normalizeHeadingCompare(
    withoutExt.replace(/\b(?:omml|mathtype|khong\s*bang|2\s*cot|v\d+|final|ban\s*chuan|lam\s*dep|da\s*sua|copy|\(\d+\))\b/gi, "")
  );

  if (
    strippedForCheck.length >= 4 &&
    !GENERIC_FILENAMES_RE.test(strippedForCheck)
  ) {
    const cleanTitle = withoutExt
      .replace(/\s*\(\d+\)\s*$/, "")
      .replace(/\s*(?:_|\s-|\s)\s*(?:omml|mathtype|khongbang|khong bang|2cot|2 cot|lam dep|final)\s*$/i, "")
      .trim();
    const cleaned = stripTrailingMetaFromTitle(cleanTitle);
    if (cleaned.length >= 4) {
      result.examTitle = cleaned.toUpperCase();
    }
  }

  return result;
}

const DOC_TITLE_KEYWORD_RE =
  /^(?:ĐỀ\s+(?:KIỂM\s+TRA|THI(?:\s+THỬ|\s+CHÍNH\s+THỨC|\s+HỌC\s+K[ỲÌI]|\s+GIỮA\s+K[ỲÌI]|\s+CUỐI\s+K[ỲÌI]|\s+TUYỂN\s+SINH|\s+KHẢO\s+SÁT)?|CƯƠNG|LUYỆN\s+TẬP|KHẢO\s+SÁT|MINH\s+HỌA|THAM\s+KHẢO|CHÍNH\s+THỨC|ĐÁNH\s+GIÁ|ÔN\s+TẬP|TỰ\s+LUYỆN|THỰC\s+CHIẾN)|KỲ\s+THI\s+(?:KHẢO\s+SÁT|KIỂM\s+TRA|GIỮA|CUỐI|THỬ|CHÍNH\s+THỨC|TUYỂN\s+SINH|ĐÁNH\s+GIÁ|CHỌN\s+HSG|TỐT\s+NGHIỆP|HỌC\s+K[ỲÌI])|(?:BÀI\s+)?KIỂM\s+TRA\s+(?:GIỮA|CUỐI|ĐỊNH\s+K[ỲÌI]|THƯỜNG\s+XUYÊN|15\s*PHÚT|45\s*PHÚT|1\s*TIẾT|MỘT\s+TIẾT|CHẤT\s+LƯỢNG|KHẢO\s+SÁT)|PHIẾU\s+(?:HỌC\s+TẬP|BÀI\s+TẬP|LUYỆN\s+TẬP|ÔN\s+TẬP)|HƯỚNG\s+DẪN\s+CHẤM|BÀI\s+TẬP\s+(?:CUỐI\s+TUẦN|ÔN\s+TẬP|TỰ\s+LUYỆN|THỰC\s+HÀNH|TRẮC\s+NGHIỆM)|CHUYÊN\s+ĐỀ\b|BÀI\s+GIẢNG\b|GIÁO\s+ÁN\b|KẾ\s+HOẠCH\s+BÀI\s+DẠY\b|ÔN\s+TẬP\b|TÀI\s+LIỆU\b|LÝ\s+THUYẾT\b|TỔNG\s+ÔN\b|ĐÁP\s+ÁN\s+(?:VÀ|&)\s+HƯỚNG\s+DẪN\b)/i;

const EMBEDDED_TITLE_RE =
  /((?:KỲ\s+THI|ĐỀ\s+(?:KIỂM\s+TRA|THI|CƯƠNG|KHẢO\s+SÁT|MINH\s+HỌA|THAM\s+KHẢO|CHÍNH\s+THỨC|LUYỆN\s+TẬP)|PHIẾU\s+(?:HỌC\s+TẬP|BÀI\s+TẬP)|BÀI\s+KIỂM\s+TRA|CHUYÊN\s+ĐỀ)\s+[A-ZÀ-Ỹa-zà-ỹ0-9\s\-–—]{3,90})/i;

const BODY_START_MARKER_RE =
  /^(?:#{1,4}\s*)?(?:\*{0,3}\s*)(?:PHẦN\s+(?:I{1,3}|IV|[1-4])\b|(?:Câu|Bài)\s+\d+\s*(?:\([^)]*\))?\s*[:.]|[A-D]\.\s+\S|[a-d]\)\s+\S|Lưu\s+ý\s*[:\-]|Chú\s+ý\s*[:\-]|Hướng\s+dẫn\s+làm\s+bài\s*[:\-]|Cho\s+(?:hàm\s+số|phương\s+trình|bất\s+phương\s+trình|hệ\s+phương\s+trình|tam\s+giác|hình\s+chóp|tứ\s+diện|lăng\s+trụ|đường\s+tròn|mặt\s+cầu|cấp\s+số|dãy\s+số|hai\s+điểm|vectơ|số\s+phức|đa\s+thức)|Giải\s+(?:phương\s+trình|bất\s+phương\s+trình|hệ\s+phương\s+trình)|Tính\s+(?:giá\s+trị|tích\s+phân|nguyên\s+hàm|đạo\s+hàm|giới\s+hạn|diện\s+tích|thể\s+tích|khoảng\s+cách)|Chứng\s+minh\b|[IVX]+\.\s+\S)/i;

const DEPT_LINE_RE =
  /^(?:SỞ\s+(?:GD\s*(?:&|VÀ)\s*ĐT|GIÁO\s+DỤC\s+(?:&|VÀ)\s+ĐÀO\s+TẠO)|PHÒNG\s+(?:GD\s*(?:&|VÀ)\s*ĐT|GIÁO\s+DỤC\s+(?:&|VÀ)\s+ĐÀO\s+TẠO)|BỘ\s+GIÁO\s+DỤC\s+(?:&|VÀ)\s+ĐÀO\s+TẠO|UBND\s+(?:TỈNH|THÀNH\s+PHỐ|HUYỆN|QUẬN))\b/i;

const SCHOOL_LINE_RE =
  /^(?:TRƯỜNG\s+(?:THPT|THCS|TIỂU\s+HỌC|TCN|CĐ|ĐH|PTDTNT|CHUYÊN|LIÊN\s+CẤP|TƯ\s+THỤC|QUỐC\s+TẾ|TH&THCS|THCS&THPT)|NHÓM\s+(?:TOÁN|VẬT\s+L[ÍÝ]|HÓA|GIÁO\s+VIÊN)|TỔ\s+(?:TOÁN|VẬT\s+L[ÍÝ]|HÓA|KHTN|TỰ\s+NHIÊN|CHUYÊN\s+MÔN))\b/i;

const META_ONLY_LINE_RE =
  /^(?:môn(?:\s+học)?\s*[:\-]|năm\s+học\s*[:\-]?|thời\s+gian(?:\s+làm\s+bài)?\s*[:\-]?|thời\s+lượng\s*[:\-]?|mã\s+đề(?:\s+thi)?\s*[:\-]?|\(\s*không\s+kể\s+thời\s+gian\s+phát\s+đề\s*\)|\(\s*đề\s+(?:thi\s+)?(?:có|gồm)\s+(?:\d+|[._…\s]+)\s*trang\s*\)|họ\s+(?:và\s+)?tên(?:\s+thí\s+sinh|\s+học\s+sinh)?\s*[:.]|số\s+báo\s+danh\s*[:.]|lớp\s*[:.]\s*[._\s]*$|gv\s*[:\-]|giáo\s+viên(?:\s+biên\s+soạn)?\s*[:\-]|người\s+soạn\s*[:\-]|biên\s+soạn\s*[:\-]|đề\s+chính\s+thức$|toán(?:\s+học)?(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|vật\s+l[íý](?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|hóa\s+học(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|sinh\s+học(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|ngữ\s+văn(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|tiếng\s+anh(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|tin\s+học(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$|khtn(?:\s*[-–—]\s*lớp|\s+lớp|\s+khối)?\s*(?:1[0-2]|[6-9])?$)/i;

function isPlaceholderOnlyName(s: string): boolean {
  const withoutLabel = s
    .replace(/^(?:SỞ\s+(?:GD\s*(?:&|VÀ)\s*ĐT|GIÁO\s+DỤC\s+(?:&|VÀ)\s+ĐÀO\s+TẠO)|PHÒNG\s+(?:GD\s*(?:&|VÀ)\s*ĐT|GIÁO\s+DỤC\s+(?:&|VÀ)\s+ĐÀO\s+TẠO)|TRƯỜNG\s+(?:THPT|THCS|TIỂU\s+HỌC))/i, "")
    .replace(/[.\s_…\-–—\/]+/g, "")
    .trim();
  return withoutLabel.length < 2;
}

function extractTopHeaderCandidateLines(rawText: string): string[] {
  const candidates: string[] = [];
  const rawLines = rawText.split("\n");
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^[-*_]{3,}$/.test(trimmed)) {
      if (candidates.length >= 2) break;
      continue;
    }

    // Break out inner lines of centered HTML wrapper blocks
    if (/^<(?:div|center)\b[^>]*>/i.test(trimmed)) {
      const innerParts = trimmed
        .replace(/<\/(?:div|p|center)>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .split("\n")
        .map((p) => stripHtmlAndMarkdown(p))
        .filter(Boolean);
      for (const p of innerParts) {
        if (BODY_START_MARKER_RE.test(p)) return candidates;
        candidates.push(p);
        if (candidates.length >= 24) return candidates;
      }
      continue;
    }

    // Break out Markdown pipe table cells only in the very top header zone
    if (/^\|.*\|$/.test(trimmed)) {
      if (/^\|[\s\-:|]+\|$/.test(trimmed)) continue;
      const cells = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => stripHtmlAndMarkdown(c))
        .filter(Boolean);
      const looksLikeBodyTable = cells.some(
        (c) => BODY_START_MARKER_RE.test(c) || c.length > 260
      );
      if (looksLikeBodyTable) break;
      for (const c of cells) {
        candidates.push(c);
        if (candidates.length >= 24) return candidates;
      }
      continue;
    }

    const plain = stripHtmlAndMarkdown(trimmed);
    if (!plain) continue;
    if (BODY_START_MARKER_RE.test(plain)) break;
    candidates.push(plain);
    if (candidates.length >= 24) break;
  }
  return candidates;
}

export function inferMetadataFromRawText(
  rawText: string,
  fileName?: string
): Partial<AiDocMetadata> {
  const candidates = extractTopHeaderCandidateLines(rawText);
  const topBlock = candidates.join("\n");
  const inferred: Partial<AiDocMetadata> = {};

  for (const line of candidates) {
    // Handle compound table header cells like:
    // "SỞ GD&ĐT ..... / TRƯỜNG THPT ..... KỲ THI KHẢO SÁT CHẤT LƯỢNG HỌC KỲ (Đề thi có ... trang)"
    if (DEPT_LINE_RE.test(line) || SCHOOL_LINE_RE.test(line)) {
      const embeddedTitleMatch = line.match(EMBEDDED_TITLE_RE);
      if (embeddedTitleMatch && !inferred.examTitle) {
        const cleanedTitle = stripTrailingMetaFromTitle(
          embeddedTitleMatch[1].replace(/\(\s*đề\s+(?:thi\s+)?(?:có|gồm)[^)]*\)/gi, "")
        );
        if (cleanedTitle.length >= 6) {
          inferred.examTitle = cleanedTitle.toUpperCase();
        }
      }
      const beforeTitle = embeddedTitleMatch
        ? line.slice(0, embeddedTitleMatch.index).trim()
        : line;
      const slashParts = beforeTitle.split(/\s*\/\s*/).map((s) => s.trim()).filter(Boolean);
      for (const sp of slashParts) {
        if (!inferred.department && DEPT_LINE_RE.test(sp) && sp.length <= 95 && !isPlaceholderOnlyName(sp)) {
          inferred.department = sp.replace(/\s*[-–—]\s*$/, "").trim().toUpperCase();
        } else if (!inferred.schoolName && SCHOOL_LINE_RE.test(sp) && sp.length <= 95 && !isPlaceholderOnlyName(sp)) {
          inferred.schoolName = sp.replace(/\s*[-–—]\s*$/, "").trim().toUpperCase();
        }
      }
      continue;
    }
  }

  // Priority 1: Explicit Vietnamese document title keywords
  if (!inferred.examTitle) {
    for (const line of candidates) {
      const cleanLine = line.replace(/^[•\-–—]+\s*/, "").trim();
      if (cleanLine.length < 4 || cleanLine.length > 150) continue;
      if (DEPT_LINE_RE.test(cleanLine) || SCHOOL_LINE_RE.test(cleanLine)) continue;
      if (DOC_TITLE_KEYWORD_RE.test(cleanLine)) {
        const stripped = stripTrailingMetaFromTitle(
          cleanLine.replace(/\(\s*đề\s+(?:thi\s+)?(?:có|gồm)[^)]*\)/gi, "")
        );
        if (stripped.length >= 4) {
          inferred.examTitle = stripped.toUpperCase();
          break;
        }
      }
    }
  }

  // Priority 2: First Markdown heading (# / ## / ###) in the top header zone
  if (!inferred.examTitle) {
    const rawLines = rawText.split("\n").slice(0, 20);
    for (const line of rawLines) {
      const m = line.trim().match(/^#{1,3}\s+(.+)$/);
      if (!m) continue;
      const heading = stripTrailingMetaFromTitle(m[1]);
      if (
        heading.length >= 4 &&
        heading.length <= 120 &&
        !BODY_START_MARKER_RE.test(heading) &&
        !DEPT_LINE_RE.test(heading) &&
        !SCHOOL_LINE_RE.test(heading) &&
        !META_ONLY_LINE_RE.test(heading)
      ) {
        inferred.examTitle = heading.toUpperCase();
        break;
      }
    }
  }

  // Priority 3: First centered / bold uppercase short title line in top block
  if (!inferred.examTitle) {
    const rawLines = rawText.split("\n").slice(0, 14);
    for (const line of rawLines) {
      const t = line.trim();
      if (!t) continue;
      if (BODY_START_MARKER_RE.test(stripHtmlAndMarkdown(t))) break;
      const isCentered = /^<(?:div|center)\b[^>]*text-align\s*:\s*center/i.test(t);
      const isBoldOnly = /^\*\*[^*]{4,100}\*\*$/.test(t);
      if (!isCentered && !isBoldOnly) continue;
      const parts = t
        .replace(/<\/(?:div|p|center)>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .split("\n")
        .map((p) => stripHtmlAndMarkdown(p))
        .filter(Boolean);
      for (const p of parts) {
        if (
          p.length >= 5 &&
          p.length <= 110 &&
          !DEPT_LINE_RE.test(p) &&
          !SCHOOL_LINE_RE.test(p) &&
          !META_ONLY_LINE_RE.test(p) &&
          !BODY_START_MARKER_RE.test(p)
        ) {
          inferred.examTitle = stripTrailingMetaFromTitle(p).toUpperCase();
          break;
        }
      }
      if (inferred.examTitle) break;
    }
  }

  const subjectMatch = topBlock.match(
    /(?:Môn(?:\s+học)?\s*[:\-]?\s*|\b)(Toán(?:\s+học)?|Vật\s+l[íý]|Hóa\s+học|Sinh\s+học|Ngữ\s+văn|Tiếng\s+Anh|Lịch\s+sử|Địa\s+l[íý]|Tin\s+học|GDKT\s*&\s*PL|KHTN)(?=\s*(?:[-–—,\n]|lớp|khối|1[0-2]|[6-9]|$))/i
  );
  if (subjectMatch) {
    inferred.subject = subjectMatch[1].trim().toUpperCase();
  }

  const gradeMatch = topBlock.match(
    /(?:Lớp|Khối|Toán(?:\s+học)?|Vật\s+l[íý]|Hóa\s+học|Sinh\s+học|Ngữ\s+văn|Tiếng\s+Anh|Lịch\s+sử|Địa\s+l[íý]|Tin\s+học|KHTN)\s*(1[0-2]|[6-9])\b/i
  );
  if (gradeMatch) {
    inferred.grade = gradeMatch[1];
  }

  const timeMatch = topBlock.match(
    /Thời\s+(?:gian(?:\s+làm\s+bài)?|lượng)\s*[:\-]?\s*(\d{1,3}\s*phút)/i
  );
  if (timeMatch) {
    inferred.duration = timeMatch[1].trim();
  }

  const codeMatch = topBlock.match(
    /Mã\s+đề(?:\s+thi)?\s*[:\-]?\s*([A-Za-z0-9]{2,8})/i
  );
  if (codeMatch) {
    inferred.examCode = codeMatch[1].toUpperCase();
  }

  const yearMatch = topBlock.match(
    /Năm\s+học\s*[:\-]?\s*(\d{4})\s*[-–—\/]\s*(\d{4})/i
  );
  if (yearMatch) {
    inferred.schoolYear = `${yearMatch[1]} - ${yearMatch[2]}`;
  }

  const teacherMatch = topBlock.match(
    /(?:^|\n)\s*(?:GV|Giáo\s+viên(?:\s+biên\s+soạn)?|Biên\s+soạn|Người\s+soạn)\s*[:\-]\s*([^\n]{2,60})/i
  );
  if (teacherMatch) {
    const tName = teacherMatch[1].replace(/\s*[|•].*$/, "").trim();
    if (tName.length >= 2) {
      inferred.teacherName = tName;
    }
  }

  // Fallback to filename when the document text lacks an explicit title / subject / grade
  if (fileName) {
    const fromFile = extractMetadataFromFileName(fileName);
    if (!inferred.examTitle && fromFile.examTitle) {
      inferred.examTitle = fromFile.examTitle;
    }
    if (!inferred.subject && fromFile.subject) {
      inferred.subject = fromFile.subject;
    }
    if (!inferred.grade && fromFile.grade) {
      inferred.grade = fromFile.grade;
    }
  }

  return inferred;
}

function isRedundantHeaderLine(
  rawLine: string,
  normTargets: Set<string>,
  inferredMeta: Partial<AiDocMetadata>
): boolean {
  const plain = stripHtmlAndMarkdown(rawLine).trim();
  if (!plain) return false;
  if (/^[-*_]{3,}$/.test(plain)) return true;

  // Never strip real body content or exam instructions
  if (BODY_START_MARKER_RE.test(plain)) return false;

  const normLine = normalizeHeadingCompare(plain);
  if (!normLine) return false;

  // Direct or stripped match against any active/inferred title
  const normStrippedTitle = normalizeHeadingCompare(stripTrailingMetaFromTitle(plain));
  for (const target of normTargets) {
    if (!target || target.length < 4) continue;
    if (normLine === target || normStrippedTitle === target) return true;
    // Allow title + school name or title + grade/year glued together
    if (
      normLine.startsWith(target) &&
      normLine.length <= target.length + 50 &&
      /(?:truong|so\s+gd|nam\s+hoc|mon\s+|lop\s+|thoi\s+gian|ma\s+de|thpt|thcs|tieu\s+hoc)/.test(
        normLine.slice(target.length)
      )
    ) {
      return true;
    }
    if (
      target.startsWith(normLine) &&
      normLine.length >= 10 &&
      normLine.length >= target.length * 0.65
    ) {
      return true;
    }
  }

  if ((DEPT_LINE_RE.test(plain) || SCHOOL_LINE_RE.test(plain)) && plain.length <= 260) {
    return true;
  }
  if (META_ONLY_LINE_RE.test(plain) && plain.length <= 220) return true;
  if (DOC_TITLE_KEYWORD_RE.test(plain) && plain.length <= 160) {
    // Only drop keyword line if it matches/overlaps the extracted header title or is a pure title without question body
    if (!/[?]|:\s*\d+\s*điểm.*(?:cho|tính|tìm|giải)/i.test(plain)) {
      return true;
    }
  }

  if (
    inferredMeta.department &&
    normLine === normalizeHeadingCompare(inferredMeta.department)
  ) {
    return true;
  }
  if (
    inferredMeta.schoolName &&
    normLine === normalizeHeadingCompare(inferredMeta.schoolName)
  ) {
    return true;
  }
  if (
    inferredMeta.teacherName &&
    normLine.includes(normalizeHeadingCompare(inferredMeta.teacherName)) &&
    plain.length <= 80
  ) {
    return true;
  }

  // Compound header lines like "Họ và tên thí sinh: ... Số báo danh: ..."
  if (
    /họ\s+(?:và\s+)?tên/i.test(plain) &&
    /(?:số\s+báo\s+danh|sbd|lớp|điểm|\.{3,})/i.test(plain) &&
    plain.length <= 220
  ) {
    return true;
  }

  // Compound subject / grade / school-year / duration / exam-code cell (even with repeated labels)
  if (
    /(?:môn(?:\s+học)?\s*[:\-]|lớp\s+\d+|năm\s+học\s+\d{4}|thời\s+gian\s+làm\s+bài|mã\s+đề(?:\s+thi)?\s*[:\-]?)/i.test(plain) &&
    plain.length <= 240 &&
    !/\d+\s*[:.)]\s*[A-ZÀ-Ỹ]/.test(plain) &&
    !/(?:câu|bài)\s+\d+/i.test(plain)
  ) {
    return true;
  }

  // Bare "(Đề thi gồm ...)" or "(Không kể thời gian giao đề)"
  if (
    /^\(.*(?:không\s+kể\s+thời\s+gian|đề\s+(?:thi\s+)?(?:gồm|có)\s+(?:\d+|[._…\s]+)\s*trang).*\)$/i.test(
      plain
    )
  ) {
    return true;
  }

  return false;
}

function stripRedundantTopTitleLines(
  text: string,
  inferredMeta: Partial<AiDocMetadata> = {},
  activeTitle?: string
): { text: string; removedCount: number } {
  const normTargets = new Set<string>();
  if (inferredMeta.examTitle) {
    normTargets.add(normalizeHeadingCompare(inferredMeta.examTitle));
    normTargets.add(normalizeHeadingCompare(stripTrailingMetaFromTitle(inferredMeta.examTitle)));
  }
  if (activeTitle && activeTitle.trim()) {
    normTargets.add(normalizeHeadingCompare(activeTitle));
    normTargets.add(normalizeHeadingCompare(stripTrailingMetaFromTitle(activeTitle)));
  }

  const lines = text.split("\n");
  let idx = 0;
  let removed = 0;
  let inspectedNonEmpty = 0;

  while (idx < lines.length && inspectedNonEmpty < 18) {
    const trimmed = lines[idx].trim();
    if (!trimmed) {
      idx++;
      continue;
    }
    inspectedNonEmpty++;

    // Case A: Centered HTML block emitted by cleanStrayHtmlLayoutTags
    if (/^<(?:div|center)\b[^>]*text-align\s*:\s*center/i.test(trimmed)) {
      const innerLines = trimmed
        .replace(/<\/(?:div|p|center)>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .split("\n")
        .map((s) => stripHtmlAndMarkdown(s))
        .filter(Boolean);
      if (
        innerLines.length > 0 &&
        innerLines.every((il) => isRedundantHeaderLine(il, normTargets, inferredMeta))
      ) {
        idx++;
        removed += innerLines.length;
        continue;
      }
      break;
    }

    // Case B: Pure header Markdown pipe table at the very top (e.g., Sở GD&ĐT | Đề kiểm tra)
    if (/^\|.*\|$/.test(trimmed)) {
      let tEnd = idx;
      const tableLines: string[] = [];
      while (tEnd < lines.length && /^\|.*\|$/.test(lines[tEnd].trim())) {
        tableLines.push(lines[tEnd].trim());
        tEnd++;
      }
      const allCells = tableLines
        .filter((tl) => !/^\|[\s\-:|]+\|$/.test(tl))
        .flatMap((tl) =>
          tl
            .slice(1, -1)
            .split("|")
            .map((c) => stripHtmlAndMarkdown(c))
            .filter(Boolean)
        );
      if (
        allCells.length > 0 &&
        allCells.length <= 16 &&
        allCells.every((c) => isRedundantHeaderLine(c, normTargets, inferredMeta))
      ) {
        removed += tableLines.length;
        idx = tEnd;
        continue;
      }
      break;
    }

    // Case C: Bare separator rule directly after/between removed header lines
    if (/^[-*_]{3,}$/.test(trimmed)) {
      if (removed > 0) {
        idx++;
        removed++;
        continue;
      }
      break;
    }

    // Case D: Individual redundant header/title/meta line
    if (isRedundantHeaderLine(trimmed, normTargets, inferredMeta)) {
      idx++;
      removed++;
      continue;
    }

    break;
  }

  // Also strip any orphan leading horizontal rule left right after removed headers
  while (idx < lines.length) {
    const t = lines[idx].trim();
    if (!t) {
      idx++;
      continue;
    }
    if (removed > 0 && /^[-*_]{3,}$/.test(t)) {
      idx++;
      removed++;
      continue;
    }
    break;
  }

  return { text: lines.slice(idx).join("\n").trim(), removedCount: removed };
}

function stripLeadingSolutionHeading(solutions: string): string {
  const lines = solutions.split("\n");
  let idx = 0;
  while (idx < lines.length) {
    const t = lines[idx].trim();
    if (!t) {
      idx++;
      continue;
    }
    if (/^[-*_]{3,}$/.test(t)) {
      idx++;
      continue;
    }
    const bare = stripHtmlAndMarkdown(t)
      .replace(/[:.\-—–\s]+$/g, "")
      .trim();
    if (
      /^(?:đáp\s+án(?:\s*(?:&|và|-|–|—)\s*(?:hướng\s+dẫn\s+(?:giải|chấm)|lời\s+giải(?:\s+chi\s+tiết)?)(?:\s+chi\s+tiết)?)?|lời\s+giải(?:\s+chi\s+tiết)?(?:\s*(?:&|và|-|–|—)\s*hướng\s+dẫn\s+(?:giải|chấm)(?:\s+chi\s+tiết)?)?|hướng\s+dẫn\s+(?:giải|chấm)(?:\s+chi\s+tiết)?|bảng\s+đáp\s+án\s+và\s+(?:lời\s+giải|hướng\s+dẫn\s+(?:giải|chấm))(?:\s+chi\s+tiết)?)$/i.test(
        bare
      )
    ) {
      idx++;
      continue;
    }
    break;
  }
  return lines.slice(idx).join("\n").trim();
}

/**
 * Flatten raw HTML tables and Markdown pipe tables into clean editable plain paragraphs/lines
 * while keeping LaTeX math ($...$, $$...$$, \begin{array}, \begin{cases}), SVGs and images 100% intact.
 */
function flattenTableMatrixToLines(matrix: string[][]): string[] {
  const cleanedRows = matrix
    .map((row) => row.map((cell) => cell.replace(/\\\|/g, "|").replace(/\s+/g, " ").trim()))
    .filter((row) => row.some((c) => c.length > 0));

  if (cleanedRows.length === 0) return [];

  const nonEmptyCells = cleanedRows.flat().filter(Boolean);

  // Case 1a: Word 8-column paired option layout table ("**A. **" | "$x=1$" | "**B. **" | "$x=2$" ...)
  const standaloneOptLabelRe = /^(?:\*{0,3}\s*)([A-D])\s*[\.\)]\s*(?:\*{0,3})$/;
  const pairedOptions: string[] = [];
  let standaloneLabelHits = 0;
  for (const row of cleanedRows) {
    let c = 0;
    while (c < row.length) {
      const lbl = row[c].match(standaloneOptLabelRe);
      if (lbl && c + 1 < row.length && row[c + 1]) {
        standaloneLabelHits++;
        pairedOptions.push(`**${lbl[1]}.** ${row[c + 1].trim()}`);
        c += 2;
        continue;
      }
      c++;
    }
  }
  if (standaloneLabelHits >= 2 && standaloneLabelHits * 2 >= nonEmptyCells.length * 0.6) {
    return pairedOptions;
  }

  // Case 1b: Multiple-choice options layout table (A. ... | B. ... / C. ... | D. ...)
  const optionCellCount = nonEmptyCells.filter((c) =>
    /^(?:\*{0,3}\s*)[A-D]\s*[\.\)]\s*(?:\*{0,3})\s+/.test(c)
  ).length;
  if (optionCellCount >= 2 && optionCellCount >= nonEmptyCells.length * 0.5) {
    return nonEmptyCells.map((c) => {
      const normalized = /^\*\*[^*]+\*\*$/.test(c) ? c.slice(2, -2).trim() : c;
      return normalized.replace(/^(?:\*{0,3}\s*)([A-D])\s*[\.\)]\s*(?:\*{0,3})\s+/, "**$1.** ");
    });
  }

  // Case 2: Quick horizontal answer-key table (e.g. "1.A | 2.B | 3.C..." or "| Câu | 1 | 2 |" + "| Chọn | A | B |")
  if (
    cleanedRows.length === 2 &&
    /^(?:\*{0,2})?(?:Câu|Bài)\b/i.test(cleanedRows[0][0] || "") &&
    cleanedRows[0].length >= 3
  ) {
    const pairs: string[] = [];
    for (let c = 1; c < cleanedRows[0].length; c++) {
      const qNum = cleanedRows[0][c];
      const ans = cleanedRows[1][c] || "";
      if (qNum || ans) {
        pairs.push(`Câu ${qNum.replace(/^Câu\s*/i, "")}: ${ans}`);
      }
    }
    if (pairs.length > 0) {
      return [pairs.join("  ·  ")];
    }
  }

  const allCompactAnswerCells =
    nonEmptyCells.length >= 2 &&
    nonEmptyCells.every((c) => /^\*{0,2}\d{1,2}\s*[.:-]?\s*[A-D]\*{0,2}$/i.test(c));
  if (allCompactAnswerCells) {
    return cleanedRows.map((row) => row.filter(Boolean).join("    "));
  }

  // Case 3: General table — convert rows to clean paragraphs without pipes or table markup
  const result: string[] = [];
  for (const row of cleanedRows) {
    const cells = row.filter(Boolean);
    if (cells.length === 0) continue;
    const hasLongCell = cells.some((c) => c.length > 65);
    if (cells.length === 1 || hasLongCell) {
      result.push(...cells);
    } else {
      result.push(cells.join(" — "));
    }
  }
  return result;
}

export function countTablesInText(rawText: string): number {
  if (!rawText) return 0;
  const masked = rawText.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+?\$/g, " ");
  const htmlTables = (masked.match(/<table\b[\s\S]*?<\/table>/gi) || []).length;
  const mdTables = (
    masked.match(/(?:^|\n)[ \t]*\|[^\n]+\|[ \t]*\n[ \t]*\|[ \t:|\-]+\|[ \t]*(?:\n|$)/g) || []
  ).length;
  return htmlTables + mdTables;
}

export function stripTablesFromMarkdown(input: string): { text: string; strippedCount: number } {
  if (!input) return { text: "", strippedCount: 0 };

  let strippedCount = 0;
  const vault: string[] = [];
  const hold = (raw: string) => {
    const idx = vault.length;
    vault.push(raw);
    return `__NOTBL_SAFE_${idx}__`;
  };

  let out = input;
  // Protect LaTeX math, SVG diagrams, and images
  out = out.replace(
    /\$\$[\s\S]*?\$\$|\$[^$\n]+?\$|<svg-wrapper\b[\s\S]*?<\/svg-wrapper>|<svg\b[\s\S]*?<\/svg>|<img\b[^>]*>/gi,
    (m) => hold(m)
  );

  // 1. Strip raw HTML <table>...</table>
  out = out.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_full, inner) => {
    const rowMatches = Array.from(inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi));
    if (rowMatches.length === 0) return "";
    strippedCount++;
    const matrix: string[][] = [];
    for (const rm of rowMatches) {
      const cells = Array.from(rm[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)).map(
        (cm) =>
          decodeHtmlEntities(
            cm[1]
              .replace(/<br\s*\/?>/gi, " ")
              .replace(/<\/p>\s*<p[^>]*>/gi, " ")
              .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**")
              .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*")
              .replace(/<[^>]+>/g, " ")
          )
            .replace(/\s+/g, " ")
            .trim()
      );
      if (cells.length > 0) matrix.push(cells);
    }
    const flatLines = flattenTableMatrixToLines(matrix);
    return flatLines.length > 0 ? `\n\n${flatLines.join("\n\n")}\n\n` : "\n";
  });

  // 2. Strip Markdown pipe tables
  const lines = out.split("\n");
  const rebuilt: string[] = [];
  const isPipeRow = (ln: string) => /^[ \t]*\|.+\|[ \t]*$/.test(ln);
  const isSepRow = (ln: string) => /^[ \t]*\|[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|?[ \t]*$/.test(ln);

  let i = 0;
  while (i < lines.length) {
    if (isPipeRow(lines[i])) {
      const block: string[] = [];
      let j = i;
      while (j < lines.length && isPipeRow(lines[j])) {
        block.push(lines[j]);
        j++;
      }
      const hasSeparator = block.some(isSepRow);
      if (block.length >= 2 && (hasSeparator || block.every((r) => (r.match(/\|/g) || []).length >= 3))) {
        strippedCount++;
        const matrix: string[][] = [];
        for (const rowLine of block) {
          if (isSepRow(rowLine)) continue;
          const cells = rowLine
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => c.trim());
          matrix.push(cells);
        }
        const flatLines = flattenTableMatrixToLines(matrix);
        if (flatLines.length > 0) {
          rebuilt.push("");
          rebuilt.push(flatLines.join("\n\n"));
          rebuilt.push("");
        }
        i = j;
        continue;
      }
    }
    rebuilt.push(lines[i]);
    i++;
  }

  out = rebuilt.join("\n");
  out = out.replace(/__NOTBL_SAFE_(\d+)__/g, (_m, idx) => vault[Number(idx)] || "");
  out = out.replace(/\n{3,}/g, "\n\n").trim();
  return { text: out, strippedCount };
}

/**
 * Even when stripTables is OFF, unpack pure A/B/C/D option-layout Markdown tables
 * (such as Word's 8-column `| **A. ** | $...$ | **B. ** | ... |` or 4-column `| A. Một. | B. Hai. | ... |`)
 * into clean `**A.** ...` lines so every template renders a crisp auto-fitting
 * 4-col / 2-col / 1-col grid without horizontal scrollbars.
 * Real data/header/answer tables are left untouched.
 */
function unpackOptionLayoutTables(input: string): string {
  if (!input || !input.includes("|")) return input;
  const vault: string[] = [];
  const hold = (raw: string) => {
    const idx = vault.length;
    vault.push(raw);
    return `__OPT_TBL_SAFE_${idx}__`;
  };
  const out = input.replace(
    /\$\$[\s\S]*?\$\$|\$[^$\n]+?\$|<svg-wrapper\b[\s\S]*?<\/svg-wrapper>|<svg\b[\s\S]*?<\/svg>|<img\b[^>]*>/gi,
    (m) => hold(m)
  );

  const lines = out.split("\n");
  const rebuilt: string[] = [];
  const isPipeRow = (ln: string) => /^[ \t]*\|.+\|[ \t]*$/.test(ln);
  const isSepRow = (ln: string) =>
    /^[ \t]*\|[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|?[ \t]*$/.test(ln);
  const standaloneOptLabelRe = /^(?:\*{0,3}\s*)([A-D])\s*([.)])\s*(?:\*{0,3})$/;
  const inlineOptCellRe = /^(?:\*{0,3}\s*)([A-D])\s*([.)])\s*(?:\*{0,3})\s+(.+)$/;

  let i = 0;
  while (i < lines.length) {
    if (isPipeRow(lines[i])) {
      const block: string[] = [];
      let j = i;
      while (j < lines.length && isPipeRow(lines[j])) {
        block.push(lines[j]);
        j++;
      }
      const hasSeparator = block.some(isSepRow);
      if (block.length >= 2 && hasSeparator) {
        const matrix: string[][] = [];
        for (const rowLine of block) {
          if (isSepRow(rowLine)) continue;
          const cells = rowLine
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => c.replace(/\\\|/g, "|").replace(/\s+/g, " ").trim());
          if (cells.some(Boolean)) matrix.push(cells);
        }

        const nonEmpty = matrix.flat().filter(Boolean);
        // Case 1a: paired label + value cells ("**A. **" | "$x=1$")
        const paired: string[] = [];
        let pairHits = 0;
        for (const row of matrix) {
          let c = 0;
          while (c < row.length) {
            const lbl = row[c].match(standaloneOptLabelRe);
            if (lbl && c + 1 < row.length && row[c + 1]) {
              pairHits++;
              paired.push(`**${lbl[1]}.** ${row[c + 1].trim()}`);
              c += 2;
              continue;
            }
            c++;
          }
        }
        if (pairHits >= 2 && pairHits <= 4 && pairHits * 2 >= nonEmpty.length * 0.75) {
          rebuilt.push(...paired);
          i = j;
          continue;
        }

        // Case 1b: combined option cells ("A. Một." | "B. Hai." | "C. Ba." | "D. Vô số.")
        const inlineOpts: string[] = [];
        for (const cell of nonEmpty) {
          const normalized = /^\*\*[^*]+\*\*$/.test(cell) ? cell.slice(2, -2).trim() : cell;
          const m = normalized.match(inlineOptCellRe);
          if (m) inlineOpts.push(`**${m[1]}.** ${m[3].trim()}`);
        }
        if (inlineOpts.length >= 2 && inlineOpts.length <= 4 && inlineOpts.length === nonEmpty.length) {
          rebuilt.push(...inlineOpts);
          i = j;
          continue;
        }
      }
      rebuilt.push(...block);
      i = j;
      continue;
    }
    rebuilt.push(lines[i]);
    i++;
  }

  return rebuilt
    .join("\n")
    .replace(/__OPT_TBL_SAFE_(\d+)__/g, (_m, idx) => vault[Number(idx)] || "");
}

/**
 * Apply template-specific question numbering and punctuation rules:
 * - strong_group: "Câu 1:" (colon), restarts from 1 at each PHẦN and at LỜI GIẢI CHI TIẾT.
 * - btn_group: "Câu 1." (period), continuous numbering across PHẦN (1..N), restarts at LỜI GIẢI CHI TIẾT.
 * - other templates: preserve original numbering unchanged.
 */
function applyTemplateNumberingRules(text: string, templateId?: AiDocTemplateId): string {
  if (!templateId) return text;
  const tpl = getTemplateById(templateId);
  if (tpl.numberingMode === "preserve") return text;

  const lines = text.split("\n");
  const out: string[] = [];
  let counter = 0;
  let inDetailedSolutionSection = false;

  const partHeaderRe =
    /^(?:#{1,4}\s*)?(?:\*{0,2})PHẦN\s+(?:I{1,3}|IV|[1-4])\b/i;
  const solutionSectionRe =
    /^(?:#{1,4}\s*)?(?:\*{0,2})(?:LỜI\s+GIẢI\s+CHI\s+TIẾT|ĐÁP\s+ÁN\s+VÀ\s+HƯỚNG\s+DẪN\s+(?:CHẤM|GIẢI)|HƯỚNG\s+DẪN\s+CHẤM)\b/i;
  const questionRe =
    /^(\*{2})(Câu|Bài)\s+(\d+)(\s*[:.])(\*{2})(.*)$/i;
  const questionPtsRe =
    /^(\*{2})(Câu|Bài)\s+(\d+)(\*{2})\s*(\*[^*]+\*:)(.*)$/i;

  for (const line of lines) {
    const trimmed = line.trim();

    if (solutionSectionRe.test(trimmed)) {
      inDetailedSolutionSection = true;
      counter = 0;
      out.push(line);
      continue;
    }

    if (partHeaderRe.test(trimmed)) {
      if (tpl.numberingMode === "reset_per_part") {
        counter = 0;
      }
      out.push(line);
      continue;
    }

    const qPts = trimmed.match(questionPtsRe);
    if (qPts) {
      counter++;
      const kind = qPts[2].toLowerCase() === "bài" ? "Bài" : "Câu";
      const punct =
        tpl.id === "strong_group"
          ? inDetailedSolutionSection
            ? "."
            : ":"
          : tpl.questionPunctuation;
      out.push(`**${kind} ${counter}${punct}** ${qPts[5]}${qPts[6]}`);
      continue;
    }

    const qm = trimmed.match(questionRe);
    if (qm) {
      counter++;
      const kind = qm[2].toLowerCase() === "bài" ? "Bài" : "Câu";
      const punct =
        tpl.id === "strong_group"
          ? inDetailedSolutionSection
            ? "."
            : ":"
          : tpl.questionPunctuation;
      const rest = (qm[6] || "").trim();
      out.push(rest ? `**${kind} ${counter}${punct}** ${rest}` : `**${kind} ${counter}${punct}**`);
      continue;
    }

    out.push(line);
  }

  return out.join("\n");
}

/**
 * Reconstruct piecewise functions that were split across an opening brace line,
 * a 2-4 row Markdown pipe table (e.g. `| \frac{x^2-4}{x-2} | khi x > 2 |`),
 * and a dangling closing `$` line (e.g. `, với m$ là tham số thực.`)
 * back into clean LaTeX `\begin{cases} ... \end{cases}`.
 */
function repairPiecewiseFunctionTables(text: string): string {
  if (!text || (!text.includes("|") && !text.includes("<table"))) return text;

  // Also normalize raw <table> piecewise blocks directly after an opening `{`
  let working = text.replace(
    /(\$[^$\n]*?=\s*(?:\\left\s*)?\\?\{[ \t]*)\n+(<table\b[\s\S]*?<\/table>)([ \t]*\n*([^\n]*))?/gi,
    (full, prefix, tableHtml, _afterWhole, afterLine) => {
      const trMatches = Array.from(tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi));
      if (trMatches.length < 2 || trMatches.length > 4) return full;
      const rows = trMatches.map((tr) =>
        Array.from(tr[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)).map((td) =>
          decodeHtmlEntities(td[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()
        )
      );
      if (rows.some((r) => r.length === 0 || r.length > 2)) return full;
      const joined = rows.map((r) => r.join(" ")).join(" ");
      if (/\b(?:nhóm|chiều cao|tần số|sở gd|trường thpt|mã đề|thời gian làm bài|đáp án|stt)\b/i.test(joined)) {
        return full;
      }
      if (!/(?:\bkhi\b|\\text\{khi|\bnếu\b|\\frac|\\le|\\ge|\\neq|[<>])/i.test(joined)) {
        return full;
      }
      const cleanExprCell = (c: string) => c.replace(/\$/g, "").trim();
      const cleanCondCell = (c: string) => {
        let s = c.replace(/\$/g, "").trim();
        s = s.replace(/\\text\{\s*(khi|nếu|với)\s*\}/gi, "$1").trim();
        s = s.replace(/^(khi|nếu|với)\s+/i, "\\text{$1 } ");
        s = s.replace(/^(khi|nếu|với)(?=[xyztabcmXYZTABCM]\b|\\)/i, "\\text{$1 } ");
        return s.trim();
      };
      const casesRows = rows
        .map((r) =>
          r.length === 2
            ? `${cleanExprCell(r[0])} & ${cleanCondCell(r[1])}`
            : cleanExprCell(r[0])
        )
        .filter(Boolean);
      const lhs = String(prefix).replace(/^\$/, "").replace(/(?:\\left\s*)?\\?\{\s*$/, "").trim();
      const tail = formatPiecewiseTail(afterLine || "");
      return `$${lhs} \\begin{cases} ${casesRows.join(" \\\\ ")} \\end{cases}$${tail}`;
    }
  );

  const lines = working.split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const openMatch = line.match(/^(.*?)(\$[^$\n]*?=\s*)(?:\\left\s*)?\\?\{\s*$/);
    if (!openMatch) {
      out.push(line);
      i++;
      continue;
    }

    // Skip up to 2 blank lines to locate the pipe table
    let j = i + 1;
    while (j < lines.length && !lines[j].trim() && j - i <= 2) j++;

    const tableLines: string[] = [];
    let k = j;
    while (k < lines.length && /^\|.+\|$/.test(lines[k].trim())) {
      tableLines.push(lines[k].trim());
      k++;
    }

    const dataRows = tableLines
      .filter((tl) => !/^\|[\s\-:|]+\|$/.test(tl))
      .map((tl) =>
        tl
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim())
      );

    if (
      dataRows.length < 2 ||
      dataRows.length > 4 ||
      dataRows.some((r) => r.length === 0 || r.length > 2)
    ) {
      out.push(line);
      i++;
      continue;
    }

    const joined = dataRows.map((r) => r.join(" ")).join(" ");
    const hasBlockedHeader =
      /\b(?:nhóm|chiều cao|tần số|sở gd|trường thpt|mã đề|thời gian làm bài|đáp án|stt)\b/i.test(joined);
    const hasPiecewiseCue =
      /(?:\bkhi\b|\\text\{khi|\bnếu\b|\\frac|\\le|\\ge|\\neq|[<>])/i.test(joined);

    if (hasBlockedHeader || !hasPiecewiseCue) {
      out.push(line);
      i++;
      continue;
    }

    const cleanExprCell = (c: string) => c.replace(/\$/g, "").trim();
    const cleanCondCell = (c: string) => {
      let s = c.replace(/\$/g, "").trim();
      s = s.replace(/\\text\{\s*(khi|nếu|với)\s*\}/gi, "$1").trim();
      s = s.replace(/^(khi|nếu|với)\s+/i, "\\text{$1 } ");
      s = s.replace(/^(khi|nếu|với)(?=[xyztabcmXYZTABCM]\b|\\)/i, "\\text{$1 } ");
      return s.trim();
    };

    const casesRows = dataRows
      .map((r) =>
        r.length === 2
          ? `${cleanExprCell(r[0])} & ${cleanCondCell(r[1])}`
          : cleanExprCell(r[0])
      )
      .filter(Boolean);

    // Peek past blank lines for a dangling `$` tail (e.g. `, với m$ là tham số thực.`)
    let t = k;
    while (t < lines.length && !lines[t].trim() && t - k <= 2) t++;
    let tail = "";
    let nextIdx = k;
    if (t < lines.length && lines[t].includes("$")) {
      const candidate = lines[t].trim();
      if (/^[,;.]\s*(?:với|trong đó|biết|nếu|khi)\b[^$]*\$/i.test(candidate) || /^\$/.test(candidate)) {
        tail = formatPiecewiseTail(candidate);
        nextIdx = t + 1;
      }
    }

    const beforeDollar = openMatch[1];
    const lhs = openMatch[2].replace(/^\$/, "").trim();
    const rebuiltFormula = `$${lhs} \\begin{cases} ${casesRows.join(" \\\\ ")} \\end{cases}$`;
    out.push(`${beforeDollar}${rebuiltFormula}${tail}`);
    i = nextIdx;
  }

  return out.join("\n");
}

function formatPiecewiseTail(rawTail: string): string {
  const s = (rawTail || "").trim();
  if (!s) return "";
  // e.g. `, với m$ là tham số thực.` -> `, với $m$ là tham số thực.`
  const mVar = s.match(/^([,;.]\s*(?:với|trong đó|biết|nếu|khi)\s+)([a-zA-Z](?:\s*,\s*[a-zA-Z])*)\s*\$([\s\S]*)$/i);
  if (mVar) {
    return `${mVar[1]}$${mVar[2].trim()}$${mVar[3]}`;
  }
  // e.g. `$ là tham số thực.` or `$, với $m$ ...`
  const mClose = s.match(/^\$\s*([\s\S]*)$/);
  if (mClose) {
    return mClose[1] ? (mClose[1].startsWith(",") || mClose[1].startsWith(".") || mClose[1].startsWith(";") ? mClose[1] : ` ${mClose[1]}`) : "";
  }
  return ` ${s}`;
}

export function beautifyAiContent(
  rawText: string,
  options: AiBeautifyOptions,
  templateId?: AiDocTemplateId,
  opts?: { fileName?: string; activeExamTitle?: string }
): BeautifiedDocumentResult {
  if (!rawText || !rawText.trim()) {
    return {
      bodyMarkdown: "",
      solutionsMarkdown: "",
      fullMarkdown: "",
      stats: {
        questionCount: 0,
        partCount: 0,
        formulaCount: 0,
        fixedAiDelimiterCount: 0,
        solutionCount: 0,
        imageCount: 0,
        tableCount: 0,
        rawTableCount: 0,
        strippedTableCount: 0,
        removedDuplicateHeaderCount: 0,
        detectedSourceHint: "Chưa có dữ liệu",
      },
      inferredMetadata: {},
    };
  }

  const hasParenMath = /\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/.test(rawText);
  const hasDollarMath = /\$\$[\s\S]+?\$\$|\$[^$\n]+\$/.test(rawText);
  const hasChatGptBracketMath = /^[ \t]*\[[^\n\]]*\\(?:frac|sqrt|int|sum)/m.test(rawText);
  const detectedSourceHint = hasParenMath
    ? "Chuẩn ChatGPT / Claude (\\(...\\), \\[...\\])"
    : hasChatGptBracketMath
    ? "Chuẩn ChatGPT copy-paste ([...])"
    : hasDollarMath
    ? "Chuẩn Gemini / LaTeX ($...$)"
    : "Văn bản / Tài liệu gốc";

  let text = rawText.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ");
  text = unwrapOuterCodeFence(text);
  text = repairPiecewiseFunctionTables(text);
  const rawTableCount = countTablesInText(text);

  let strippedTableCount = 0;
  if (options.stripTables) {
    const stripRes = stripTablesFromMarkdown(text);
    text = stripRes.text;
    strippedTableCount = stripRes.strippedCount;
  }

  text = cleanStrayHtmlLayoutTags(text);

  const inferredMetadata = inferMetadataFromRawText(text, opts?.fileName);

  if (options.stripAiChatter) {
    text = stripAiChatterLines(text);
  }

  let fixedAiDelimiterCount = 0;
  if (options.normalizeMathDelimiters) {
    const mathRes = normalizeAllMathDelimiters(text);
    text = mathRes.text;
    fixedAiDelimiterCount = mathRes.fixedCount;
  }

  let removedDuplicateHeaderCount = 0;
  if (options.normalizeStructure) {
    if (!options.stripTables) {
      text = unpackOptionLayoutTables(text);
    }
    const dedupRes = stripRedundantTopTitleLines(text, inferredMetadata, opts?.activeExamTitle);
    text = dedupRes.text;
    removedDuplicateHeaderCount = dedupRes.removedCount;
    text = normalizeVietnameseExamStructure(text, options.autoBoldLabels);
    text = applyTemplateNumberingRules(text, templateId);
  }

  if (options.compactEmptyLines) {
    text = text.replace(/\n{3,}/g, "\n\n").trim();
  }

  const { body, solutions: rawSolutions, solutionCount } = processSolutionsMode(
    text,
    options.solutionMode
  );
  const solutions = rawSolutions ? stripLeadingSolutionHeading(rawSolutions) : "";

  const fullMarkdown = solutions
    ? `${body}\n\n---\n\n### ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI CHI TIẾT\n\n${solutions}`
    : body;

  const questionMatches = body.match(/(?:^|\n)\s*(?:\*{0,2})(?:Câu|Bài)\s+\d+/gi) || [];
  const partMatches = body.match(/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*{0,2})PHẦN\s+(?:I{1,3}|IV|[1-4])/gi) || [];
  const displayFormulas = fullMarkdown.match(/\$\$[\s\S]*?\$\$/g) || [];
  const inlineFormulas = fullMarkdown.replace(/\$\$[\s\S]*?\$\$/g, "").match(/\$[^$\n]+?\$/g) || [];
  const imageMatches = fullMarkdown.match(/!\[[^\]]*\]\([^)]+\)|<img\b[^>]*>/gi) || [];
  const tableMatches = fullMarkdown.match(/(?:^|\n)\|\s*---+/g) || [];

  return {
    bodyMarkdown: body,
    solutionsMarkdown: solutions,
    fullMarkdown,
    stats: {
      questionCount: questionMatches.length,
      partCount: partMatches.length,
      formulaCount: displayFormulas.length + inlineFormulas.length,
      fixedAiDelimiterCount,
      solutionCount,
      imageCount: imageMatches.length,
      tableCount: tableMatches.length,
      rawTableCount,
      strippedTableCount,
      removedDuplicateHeaderCount,
      detectedSourceHint,
    },
    inferredMetadata,
  };
}
