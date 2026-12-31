import { upgradeShortVectorsInLatex } from "../../lib/globalMath";
import type { AiBeautifyOptions, AiDocMetadata } from "./aiDocTemplates";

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

      if (xml.includes("<m:oMathPara")) {
        xml = xml.replace(/<m:oMathPara\b[\s\S]*?<\/m:oMathPara>/gi, (match) => {
          const latex = convertOmmlToLatex(match);
          if (!latex) return match;
          ommlCount++;
          const clean = upgradeShortVectorsInLatex(
            latex.trim().replace(/^\$+|\$+$/g, "").trim()
          );
          return `<w:r><w:t xml:space="preserve">\n$$${clean}$$\n</w:t></w:r>`;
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
          return `<w:r><w:t xml:space="preserve"> $${clean}$ </w:t></w:r>`;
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
          const mime = image.contentType || "image/png";
          const dataUrl = `data:${mime};base64,${base64}`;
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

  const rawText = htmlToCleanMarkdown(html);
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

  out = out.replace(/\(\s*(\\[a-zA-Z]+[^()\n]{0,160})\s*\)/g, (full, inner) => {
    if (LATEX_SIGNAL_RE.test(inner) && !inner.includes("$")) {
      const body = sanitizeFormulaBody(inner);
      fixedCount++;
      return `$${body}$`;
    }
    return full;
  });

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
      collectedSolutions.push(line);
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
  const lines = text.split("\n");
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
        /^(?:#{1,4}\s*)?(?:\*{0,2})(Câu|Bài)\s+(\d+)(\s*\([^)]*\))?\s*[:.]\s*(?:\*{0,2})\s*(.*)$/i
      );
      if (qLineMatch) {
        const kind = qLineMatch[1].toLowerCase() === "bài" ? "Bài" : "Câu";
        const num = qLineMatch[2];
        const pts = qLineMatch[3] ? qLineMatch[3].trim() : "";
        const rest = qLineMatch[4] || "";
        const label = pts ? `**${kind} ${num}** *${pts}*:` : `**${kind} ${num}.**`;
        out.push(rest ? `${label} ${rest}` : label);
        continue;
      }

      const solMatch = trimmed.match(
        /^(?:#{1,4}\s*)?(?:\*{0,2})(Lời\s+giải(?:\s+chi\s+tiết)?|Hướng\s+dẫn\s+(?:giải|chấm)|Đáp\s+án|Đáp\s+số)\s*(?:\*{0,2})\s*[:.]?\s*(.*)$/i
      );
      if (solMatch) {
        const label = solMatch[1].trim();
        const rest = solMatch[2] || "";
        out.push(rest ? `**${label}:** ${rest}` : `**${label}:**`);
        continue;
      }

      const optMatch = trimmed.match(/^(?:[-*•]\s*)?(?:\*{0,2})([A-D])([.)])\s*(?:\*{0,2})\s+(.+)$/);
      if (optMatch) {
        out.push(`**${optMatch[1]}.** ${optMatch[3]}`);
        continue;
      }

      if (
        /^(?:\*{0,2})A[\.\)]\s*.+\s{2,}(?:\*{0,2})B[\.\)]\s*.+/i.test(trimmed) &&
        /\bC[\.\)]/.test(trimmed) &&
        /\bD[\.\)]/.test(trimmed)
      ) {
        line = trimmed.replace(
          /(^|\s{2,}|\t)(?:\*{0,2})([A-D])[\.\)](?:\*{0,2})\s*/g,
          "$1**$2.** "
        );
        out.push(line);
        continue;
      }

      const tfMatch = trimmed.match(/^(?:[-*•]\s*)?(?:\*{0,2})([a-d])\)\s*(?:\*{0,2})\s+(.+)$/);
      if (tfMatch) {
        out.push(`**${tfMatch[1]})** ${tfMatch[2]}`);
        continue;
      }
    }

    if (/^\s*•\s+/.test(line)) {
      out.push(line.replace(/^\s*•\s+/, "- "));
      continue;
    }

    out.push(line);
  }

  return out.join("\n");
}

export function inferMetadataFromRawText(rawText: string): Partial<AiDocMetadata> {
  const topBlock = rawText.split("\n").slice(0, 18).join("\n");
  const inferred: Partial<AiDocMetadata> = {};

  const titleMatch = topBlock.match(
    /(?:^|\n)\s*(?:#{1,3}\s*)?(?:\*{0,2})((?:ĐỀ\s+(?:KIỂM\s+TRA|THI|CƯƠNG|LUYỆN\s+TẬP)|PHIẾU\s+(?:HỌC\s+TẬP|BÀI\s+TẬP)|HƯỚNG\s+DẪN\s+CHẤM|BÀI\s+TẬP\s+CUỐI\s+TUẦN)[^\n*]{2,90})/i
  );
  if (titleMatch) {
    inferred.examTitle = titleMatch[1].replace(/\*{1,2}/g, "").trim().toUpperCase();
  }

  const subjectMatch = topBlock.match(
    /Môn(?:\s+học)?\s*[:\-]?\s*(Toán(?:\s+học)?|Vật\s+l[íý]|Hóa\s+học|Sinh\s+học|Ngữ\s+văn|Tiếng\s+Anh|Lịch\s+sử|Địa\s+l[íý]|Tin\s+học|GDKT\s*&\s*PL|KHTN)/i
  );
  if (subjectMatch) {
    inferred.subject = subjectMatch[1].trim().toUpperCase();
  }

  const gradeMatch = topBlock.match(/(?:Lớp|Khối|Toán|Vật\s+l[íý]|Hóa\s+học|Sinh\s+học|Ngữ\s+văn|Tiếng\s+Anh)\s*(1[0-2]|[6-9])\b/i);
  if (gradeMatch) {
    inferred.grade = gradeMatch[1];
  }

  const timeMatch = topBlock.match(/Thời\s+gian(?:\s+làm\s+bài)?\s*[:\-]?\s*(\d{1,3}\s*phút)/i);
  if (timeMatch) {
    inferred.duration = timeMatch[1].trim();
  }

  const codeMatch = topBlock.match(/Mã\s+đề(?:\s+thi)?\s*[:\-]?\s*([A-Za-z0-9]{2,6})/i);
  if (codeMatch) {
    inferred.examCode = codeMatch[1].toUpperCase();
  }

  return inferred;
}

function stripRedundantTopTitleLines(text: string): string {
  const lines = text.split("\n");
  let idx = 0;
  let removed = 0;
  while (idx < lines.length && removed < 4) {
    const t = lines[idx].trim();
    if (!t) {
      idx++;
      continue;
    }
    if (
      /^#{1,2}\s+(?:ĐỀ\s+(?:KIỂM\s+TRA|THI|CƯƠNG)|PHIẾU\s+(?:HỌC\s+TẬP|BÀI\s+TẬP)|HƯỚNG\s+DẪN\s+CHẤM)/i.test(
        t
      ) ||
      /^(?:\*{0,2})?(?:Thời\s+gian\s+làm\s+bài|Môn\s*:|Năm\s+học\s*:|Mã\s+đề\s*:)/i.test(t)
    ) {
      idx++;
      removed++;
      continue;
    }
    break;
  }
  return lines.slice(idx).join("\n").trim();
}

export function beautifyAiContent(
  rawText: string,
  options: AiBeautifyOptions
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

  const inferredMetadata = inferMetadataFromRawText(text);

  if (options.stripAiChatter) {
    text = stripAiChatterLines(text);
  }

  let fixedAiDelimiterCount = 0;
  if (options.normalizeMathDelimiters) {
    const mathRes = normalizeAllMathDelimiters(text);
    text = mathRes.text;
    fixedAiDelimiterCount = mathRes.fixedCount;
  }

  if (options.normalizeStructure) {
    text = stripRedundantTopTitleLines(text);
    text = normalizeVietnameseExamStructure(text, options.autoBoldLabels);
  }

  if (options.compactEmptyLines) {
    text = text.replace(/\n{3,}/g, "\n\n").trim();
  }

  const { body, solutions, solutionCount } = processSolutionsMode(text, options.solutionMode);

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
      detectedSourceHint,
    },
    inferredMetadata,
  };
}
