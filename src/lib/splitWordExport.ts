import { exportHtmlToWord } from "./exportUtils";

export interface DetectedWordPart {
  id: string;
  /** Short normalized part label used in filename, e.g. "Phần I", "Phần II", "Đáp án - Phần I" */
  partLabel: string;
  /** Full heading text detected in the document, e.g. "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn" */
  headingText: string;
  /** Whether this part belongs to an answer/solution block */
  isAnswerSection: boolean;
  /** Cloned HTML string of all nodes belonging to this part */
  html: string;
  /** Approximate character length for UI metadata */
  charCount: number;
}

export interface DetectedWordDocumentParts {
  /** Introductory header HTML appearing before the first detected part (school header, exam title, etc.) */
  preambleHtml: string;
  /** All detected parts in document order */
  parts: DetectedWordPart[];
  /** Strategy that matched ("phan" = explicit Phần I/II/III/IV, "roman" = I./II./III./IV., "topic" = Dạng/Chủ đề/Chương, "fallback" = whole doc) */
  strategy: "phan" | "roman" | "topic" | "fallback";
}

const ARABIC_TO_ROMAN: Record<string, string> = {
  "1": "I",
  "2": "II",
  "3": "III",
  "4": "IV",
  "5": "V",
  "6": "VI",
  "7": "VII",
  "8": "VIII",
  "9": "IX",
  "10": "X",
};

const VALID_ROMAN_NUMERALS = new Set([
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
]);

// Matches explicit "PHẦN I", "Phần II.", "PHẦN 3:", "Phần IV - Tự luận", "PHẦN A."
const EXPLICIT_PART_RE =
  /^\s*(?:[#*•▪▸►\-–—]+\s*)?(?:PHẦN|Phần)\s+([IVX]{1,4}|[1-9]|10|[A-D])(?:\s*[:.\-–—)]|\s+|$)/i;

// Matches major Roman section headings "I. MỤC TIÊU", "II. PHƯƠNG PHÁP GIẢI", "III. TIẾN TRÌNH", "IV. PHIẾU HỌC TẬP"
const ROMAN_SECTION_RE =
  /^\s*(?:[#*•▪▸►\-–—]+\s*)?([IVX]{1,4})\s*[.):\-–—]\s+(.+)$/;

// Matches major Answer/Solution divider headings
const ANSWER_DIVIDER_RE =
  /^\s*(?:[#*•▪▸►\-–—]+\s*)?(?:ĐÁP\s*ÁN|HƯỚNG\s*DẪN\s*(?:GIẢI|CHẤM)|LỜI\s*GIẢI\s*CHI\s*TIẾT|BẢNG\s*ĐÁP\s*ÁN)/i;

const DETAILED_SOLUTION_DIVIDER_RE =
  /^\s*(?:[#*•▪▸►\-–—]+\s*)?(?:HƯỚNG\s*DẪN\s*(?:GIẢI|CHẤM)|LỜI\s*GIẢI\s*CHI\s*TIẾT)/i;

// Matches study guide / topic section headings: "DẠNG 1:", "CHỦ ĐỀ 2.", "CHƯƠNG 3:"
const TOPIC_SECTION_RE =
  /^\s*(?:[#*•▪▸►\-–—]+\s*)?(DẠNG|CHỦ\s*ĐỀ|CHƯƠNG|BÀI)\s+([IVX]{1,4}|\d{1,2})\s*[:.\-–—)]/i;

function normalizeText(raw: string): string {
  return String(raw || "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toRomanOrKeep(token: string): string {
  const upper = token.trim().toUpperCase();
  return ARABIC_TO_ROMAN[upper] || upper;
}

/**
 * Extracts the direct text heading candidate of a block element.
 * Avoids misclassifying giant multi-paragraph wrappers or tables as a single heading.
 */
function getElementLeadingLine(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  if (tag === "table" || tag === "ul" || tag === "ol" || tag === "hr" || tag === "svg") {
    return "";
  }
  const fullText = normalizeText(el.textContent || "");
  if (!fullText) return "";
  // Headings can be up to ~220 chars; longer divs are only headings if their first child or first line is short
  const firstLine = normalizeText((el.innerText || el.textContent || "").split(/\r?\n/)[0] || "");
  if (firstLine.length > 0 && firstLine.length <= 220) {
    return firstLine;
  }
  return fullText.length <= 220 ? fullText : "";
}

/**
 * Unwraps nested single-child container divs (e.g., .math-view-container > div > ...)
 * until we reach the actual list of sibling content blocks representing the document flow.
 */
function collectFlowBlocks(rootEl: HTMLElement): HTMLElement[] {
  const blocks: HTMLElement[] = [];

  const isStructuralWrapper = (el: HTMLElement): boolean => {
    const tag = el.tagName.toLowerCase();
    if (tag !== "div" && tag !== "section" && tag !== "article" && tag !== "main") {
      return false;
    }
    if (
      el.classList.contains("svg-wrapper") ||
      el.classList.contains("math-display") ||
      el.classList.contains("worksheet-dotted-lines") ||
      el.hasAttribute("data-docx-dotted-lines") ||
      el.hasAttribute("data-docx-worksheet-header") ||
      el.hasAttribute("data-latex")
    ) {
      return false;
    }
    // Check if this div contains multiple block-level children (h1-h6, p, div, table, ul, ol, hr)
    const childElements = Array.from(el.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement
    );
    if (childElements.length === 0) return false;

    const hasDirectNonEmptyText = Array.from(el.childNodes).some(
      (n) => n.nodeType === Node.TEXT_NODE && Boolean(n.textContent?.trim())
    );
    if (hasDirectNonEmptyText) return false;

    const blockTags = new Set([
      "div",
      "p",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "table",
      "ul",
      "ol",
      "section",
      "article",
      "hr",
      "blockquote",
    ]);
    const hasBlockChildren = childElements.some((c) => blockTags.has(c.tagName.toLowerCase()));
    if (!hasBlockChildren) return false;

    // If this div itself is already a short heading card (like a styled PHẦN I banner), keep it intact!
    const text = normalizeText(el.textContent || "");
    if (text.length <= 220 && EXPLICIT_PART_RE.test(text) && !el.querySelector("table, ul, ol")) {
      // Only keep intact if none of its children individually contain another PHẦN heading
      const innerPartCount = childElements.filter((c) =>
        EXPLICIT_PART_RE.test(getElementLeadingLine(c))
      ).length;
      if (innerPartCount <= 1 && childElements.length <= 3) {
        return false;
      }
    }
    return true;
  };

  const walk = (node: HTMLElement, depth: number) => {
    const children = Array.from(node.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement
    );
    for (const child of children) {
      // Skip hidden UI-only / no-print toolbars
      if (
        child.classList.contains("no-print") ||
        child.getAttribute("data-no-export") === "true" ||
        child.getAttribute("aria-hidden") === "true" ||
        child.tagName.toLowerCase() === "style" ||
        child.tagName.toLowerCase() === "script"
      ) {
        continue;
      }
      if (depth < 6 && isStructuralWrapper(child)) {
        walk(child, depth + 1);
      } else {
        blocks.push(child);
      }
    }
  };

  walk(rootEl, 0);
  return blocks;
}

interface MatchedBoundary {
  blockIndex: number;
  partLabel: string;
  headingText: string;
  isAnswerSection: boolean;
}

function isLikelyRomanHeadingElement(el: HTMLElement, text: string): boolean {
  const tag = el.tagName.toLowerCase();
  if (/^h[1-4]$/.test(tag)) return true;
  if (text.length > 140) return false;
  // Require either bold formatting or uppercase title text so we don't split on random sentences
  const hasBold =
    Boolean(el.querySelector("strong, b")) ||
    el.className.includes("font-bold") ||
    el.className.includes("font-semibold");
  const afterRoman = text.replace(/^\s*(?:[#*•▪▸►\-–—]+\s*)?[IVX]{1,4}\s*[.):\-–—]\s+/, "");
  const isMostlyUpper =
    afterRoman.length >= 3 &&
    afterRoman === afterRoman.toUpperCase() &&
    /[A-ZÀ-Ỹ]/.test(afterRoman);
  return hasBold || isMostlyUpper;
}

/**
 * Inspects a rendered document DOM container and splits it into logical Word parts
 * (Phần I, Phần II, Phần III, Phần IV... or I., II., III., IV. sections).
 */
export function detectWordExportParts(containerEl: HTMLElement | null): DetectedWordDocumentParts {
  if (!containerEl) {
    return { preambleHtml: "", parts: [], strategy: "fallback" };
  }

  const blocks = collectFlowBlocks(containerEl);
  if (blocks.length === 0) {
    return {
      preambleHtml: "",
      parts: [
        {
          id: "part-1",
          partLabel: "Phần I",
          headingText: "Toàn bộ tài liệu",
          isAnswerSection: false,
          html: containerEl.innerHTML,
          charCount: (containerEl.textContent || "").trim().length,
        },
      ],
      strategy: "fallback",
    };
  }

  // Pass 1: Detect explicit "PHẦN I / II / III / IV" (or Phần 1 / 2 / 3 / 4) boundaries
  const phanBoundaries: MatchedBoundary[] = [];
  let inAnswerZone = false;
  let answerZonePrefix: "Đáp án" | "Lời giải" = "Đáp án";
  const seenMainParts = new Set<string>();

  for (let idx = 0; idx < blocks.length; idx++) {
    const el = blocks[idx];
    const line = getElementLeadingLine(el);
    if (!line) continue;

    if (ANSWER_DIVIDER_RE.test(line) && !EXPLICIT_PART_RE.test(line)) {
      inAnswerZone = true;
      answerZonePrefix = DETAILED_SOLUTION_DIVIDER_RE.test(line) ? "Lời giải" : "Đáp án";
      continue;
    }

    const m = line.match(EXPLICIT_PART_RE);
    if (m) {
      // Ensure this is a heading-like element (not a tiny inline mention inside a long question paragraph)
      const fullLen = normalizeText(el.textContent || "").length;
      const isHeadingTag = /^h[1-6]$/.test(el.tagName.toLowerCase());
      const hasStrong =
        Boolean(el.querySelector("strong, b")) ||
        el.className.includes("font-bold") ||
        el.style?.fontWeight === "bold" ||
        Boolean(el.querySelector('[style*="font-weight"]'));
      if (!isHeadingTag && !hasStrong && fullLen > 240) continue;

      const romanCode = toRomanOrKeep(m[1]);
      const baseLabel = `Phần ${romanCode}`;

      // If we encounter "Phần I" again after seeing it once, treat the second cycle as Answer/Solution parts
      if (seenMainParts.has(baseLabel)) {
        inAnswerZone = true;
      } else if (!inAnswerZone) {
        seenMainParts.add(baseLabel);
      }

      phanBoundaries.push({
        blockIndex: idx,
        partLabel: inAnswerZone ? `${answerZonePrefix} - ${baseLabel}` : baseLabel,
        headingText: line,
        isAnswerSection: inAnswerZone,
      });
    }
  }

  // Also check if there is a standalone "ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI" block AFTER the last exam PHẦN
  // that doesn't have its own sub-PHẦN headings — capture it as its own clean part!
  if (phanBoundaries.length >= 1) {
    const lastPhanIdx = phanBoundaries[phanBoundaries.length - 1].blockIndex;
    const hasAnswerPhan = phanBoundaries.some((b) => b.isAnswerSection);
    if (!hasAnswerPhan) {
      for (let idx = lastPhanIdx + 1; idx < blocks.length; idx++) {
        const line = getElementLeadingLine(blocks[idx]);
        if (line && ANSWER_DIVIDER_RE.test(line)) {
          phanBoundaries.push({
            blockIndex: idx,
            partLabel: "Đáp án & Lời giải",
            headingText: line,
            isAnswerSection: true,
          });
          break;
        }
      }
    }
  }

  // Pass 2: If fewer than 2 explicit PHẦN boundaries found, fall back to Roman sections "I.", "II.", "III.", "IV."
  let chosenBoundaries = phanBoundaries;
  let strategy: "phan" | "roman" | "topic" | "fallback" = "phan";

  if (phanBoundaries.length < 2) {
    const romanBoundaries: MatchedBoundary[] = [];
    const seenRoman = new Set<string>();
    let romanAnswerZone = false;

    for (let idx = 0; idx < blocks.length; idx++) {
      const el = blocks[idx];
      const line = getElementLeadingLine(el);
      if (!line) continue;

      if (ANSWER_DIVIDER_RE.test(line) && !ROMAN_SECTION_RE.test(line)) {
        romanAnswerZone = true;
        continue;
      }

      const m = line.match(ROMAN_SECTION_RE);
      if (m) {
        const roman = m[1].toUpperCase();
        if (!VALID_ROMAN_NUMERALS.has(roman)) continue;
        if (!isLikelyRomanHeadingElement(el, line)) continue;

        const baseLabel = `Phần ${roman}`;
        if (seenRoman.has(baseLabel)) {
          romanAnswerZone = true;
        } else if (!romanAnswerZone) {
          seenRoman.add(baseLabel);
        }

        romanBoundaries.push({
          blockIndex: idx,
          partLabel: romanAnswerZone ? `Đáp án - ${baseLabel}` : baseLabel,
          headingText: line,
          isAnswerSection: romanAnswerZone,
        });
      }
    }

    if (romanBoundaries.length >= 2) {
      chosenBoundaries = romanBoundaries;
      strategy = "roman";
    } else {
      // Pass 3: Fall back to "DẠNG 1:", "CHỦ ĐỀ 1:", "CHƯƠNG 1:" headings (e.g., StudyGuideMatrixPage)
      const topicBoundaries: MatchedBoundary[] = [];
      for (let idx = 0; idx < blocks.length; idx++) {
        const el = blocks[idx];
        const tag = el.tagName.toLowerCase();
        const line = getElementLeadingLine(el);
        if (!line) continue;
        const m = line.match(TOPIC_SECTION_RE);
        if (m && (/^h[1-4]$/.test(tag) || el.className.includes("font-bold"))) {
          const rawPrefix = m[1].replace(/\s+/g, " ").trim().toLowerCase();
          const nicePrefix = rawPrefix.charAt(0).toUpperCase() + rawPrefix.slice(1);
          const numToken = m[2].toUpperCase();
          topicBoundaries.push({
            blockIndex: idx,
            partLabel: `${nicePrefix} ${numToken}`,
            headingText: line,
            isAnswerSection: false,
          });
        }
      }

      if (topicBoundaries.length >= 2) {
        chosenBoundaries = topicBoundaries;
        strategy = "topic";
      } else if (phanBoundaries.length === 1) {
        chosenBoundaries = phanBoundaries;
        strategy = "phan";
      } else {
        chosenBoundaries = [];
        strategy = "fallback";
      }
    }
  }

  if (chosenBoundaries.length === 0) {
    return {
      preambleHtml: "",
      parts: [
        {
          id: "part-all",
          partLabel: "Phần I",
          headingText: "Toàn bộ tài liệu (chưa phát hiện tiêu đề Phần I, II, III, IV)",
          isAnswerSection: false,
          html: blocks.map((b) => b.outerHTML).join("\n"),
          charCount: blocks.reduce((acc, b) => acc + (b.textContent || "").trim().length, 0),
        },
      ],
      strategy: "fallback",
    };
  }

  // Deduplicate identical part labels just in case (e.g., two "Đáp án - Phần I")
  const labelCounter = new Map<string, number>();
  const uniquifyLabel = (raw: string): string => {
    const count = (labelCounter.get(raw) || 0) + 1;
    labelCounter.set(raw, count);
    return count === 1 ? raw : `${raw} (${count})`;
  };

  const firstIdx = chosenBoundaries[0].blockIndex;
  const preambleBlocks = blocks.slice(0, firstIdx);
  const preambleHtml = preambleBlocks.map((b) => b.outerHTML).join("\n");

  const parts: DetectedWordPart[] = chosenBoundaries.map((boundary, i) => {
    const start = boundary.blockIndex;
    const end = i + 1 < chosenBoundaries.length ? chosenBoundaries[i + 1].blockIndex : blocks.length;
    const slice = blocks.slice(start, end);
    const html = slice.map((b) => b.outerHTML).join("\n");
    const charCount = slice.reduce((acc, b) => acc + (b.textContent || "").trim().length, 0);
    return {
      id: `word-part-${i + 1}`,
      partLabel: uniquifyLabel(boundary.partLabel),
      headingText: boundary.headingText,
      isAnswerSection: boundary.isAnswerSection,
      html,
      charCount,
    };
  });

  return {
    preambleHtml,
    parts,
    strategy,
  };
}

/**
 * Builds a clean, Windows/macOS-safe filename in the format:
 * "Phần I - <Tên tài liệu hoặc chủ đề>.docx"
 */
export function buildPartWordFilename(
  partLabel: string,
  documentTitle: string,
  mathMode: "omml" | "mathtype" = "omml"
): string {
  const safePart = String(partLabel || "Phần I")
    .replace(/[:\\/*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const safeDocTitle = String(documentTitle || "Tai_lieu_EduPlan_AI")
    .replace(/\.docx?$/i, "")
    .replace(/[:\\/*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90);

  const mathSuffix = mathMode === "mathtype" ? " (MathType)" : "";
  const base = safeDocTitle ? `${safePart} - ${safeDocTitle}` : safePart;
  return `${base}${mathSuffix}.docx`;
}

export interface ExportSplitPartsOptions {
  parts: DetectedWordPart[];
  preambleHtml?: string;
  includePreamble?: boolean;
  documentTitle: string;
  mathMode?: "omml" | "mathtype";
  layoutOpts?: {
    hideTableBorders?: boolean;
    noTables?: boolean;
    layout?: "standard" | "two-column";
    showPageNumbers?: boolean;
  };
  onProgress?: (current: number, total: number, currentFilename: string) => void;
}

/**
 * Exports each selected part as its own separate .docx file using EduPlan AI's existing
 * exportHtmlToWord (full MathJax -> OMML Equation & MathType OLE support).
 */
export async function exportSplitPartsToWord(options: ExportSplitPartsOptions): Promise<number> {
  const {
    parts,
    preambleHtml = "",
    includePreamble = true,
    documentTitle,
    mathMode = "omml",
    layoutOpts,
    onProgress,
  } = options;

  if (!parts || parts.length === 0) return 0;

  let exportedCount = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const filename = buildPartWordFilename(part.partLabel, documentTitle, mathMode);
    onProgress?.(i + 1, parts.length, filename);

    // Build an off-screen DOM host with the exact rendered MathJax SVG & HTML of this part
    const tempHost = document.createElement("div");
    tempHost.className = "math-view-container markdown-body bg-white text-black";
    tempHost.style.position = "fixed";
    tempHost.style.left = "-99999px";
    tempHost.style.top = "0";
    tempHost.style.width = "820px";
    tempHost.style.opacity = "0";
    tempHost.style.pointerEvents = "none";
    tempHost.style.zIndex = "-1";

    const headerChunk =
      includePreamble && preambleHtml && !part.isAnswerSection ? preambleHtml : "";
    tempHost.innerHTML = `${headerChunk}\n${part.html}`;
    document.body.appendChild(tempHost);

    try {
      await exportHtmlToWord(tempHost, filename, mathMode, false, layoutOpts);
      exportedCount++;
    } finally {
      if (tempHost.parentNode) {
        tempHost.parentNode.removeChild(tempHost);
      }
    }

    // Small pause between consecutive browser file downloads so Chrome/Edge does not throttle them
    if (i + 1 < parts.length) {
      await new Promise((resolve) => setTimeout(resolve, 480));
    }
  }

  return exportedCount;
}
