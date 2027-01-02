import React, { useMemo } from "react";
import { MarkdownRenderer } from "../../components/MarkdownRenderer";
import type { AiDocTemplateConfig } from "./aiDocTemplates";

interface BeautifiedDocContentProps {
  content: string;
  template: AiDocTemplateConfig;
  stripTables?: boolean;
  isSolutionsSection?: boolean;
  isTwoColumn?: boolean;
}

type DocBlock =
  | { type: "partHeading"; text: string }
  | { type: "question"; label: string; pts?: string; body: string }
  | { type: "optionGroup"; items: Array<{ label: string; text: string }> }
  | { type: "tfItem"; label: string; text: string; isCorrectWord?: "Đúng" | "Sai" | null }
  | { type: "solutionHeading"; label: string; rest: string }
  | { type: "answerLine"; label: string; rest: string }
  | { type: "fbCredit"; text: string }
  | { type: "markdown"; text: string };

function estimateVisibleOptionLength(text: string): number {
  return text
    .replace(/\\(?:frac|dfrac|tfrac|sqrt|left|right|mathbb|mathrm|text|cdot|times|setminus|in|notin|le|ge|leq|geq|neq|ne|infty|pi|sin|cos|tan|cot|lim|to|rightarrow|Rightarrow|Leftrightarrow|dots|cdots|ldots)/g, "XX")
    .replace(/[$\\{}^_]/g, "")
    .replace(/\s+/g, " ")
    .trim().length;
}

function chooseOptionColumns(
  items: Array<{ label: string; text: string }>,
  isTwoColumn: boolean
): 1 | 2 | 4 {
  const hasRichBlock = items.some(
    (it) =>
      /\$\$|<img\b|<svg\b|!\[|\\begin\{/i.test(it.text) || it.text.includes("\n")
  );
  if (hasRichBlock) return 1;

  const maxLen = Math.max(...items.map((it) => estimateVisibleOptionLength(it.text)), 0);
  if (isTwoColumn) {
    if (maxLen <= 14) return 2;
    return 1;
  }
  if (items.length === 4 && maxLen <= 18) return 4;
  if (maxLen <= 40) return 2;
  return 1;
}

function parseDocumentBlocks(raw: string): DocBlock[] {
  if (!raw || !raw.trim()) return [];
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: DocBlock[] = [];
  let mdBuf: string[] = [];

  const flushMd = () => {
    const joined = mdBuf.join("\n").trim();
    if (joined) {
      blocks.push({ type: "markdown", text: joined });
    }
    mdBuf = [];
  };

  const partRe = /^(?:#{1,4}\s*)?(?:\*{0,2})\s*(PHẦN\s+(?:I{1,3}|IV|[1-4])\b.*)$/i;
  const questionRe =
    /^(?:\*{2})\s*((?:Câu|Bài)\s+\d+\s*[:.])\s*(?:\*{2})(?:\s*(\*[^*]+\*:?))?\s*(.*)$/i;
  const questionPtsRe =
    /^(?:\*{2})\s*((?:Câu|Bài)\s+\d+)\s*(?:\*{2})\s*(\*[^*]+\*:)\s*(.*)$/i;
  const optionRe = /^(?:\*{2})\s*([A-D]\.)\s*(?:\*{2})\s+(.+)$/;
  const tfRe = /^(?:\*{2})\s*([a-d]\))\s*(?:\*{2})\s+(.+)$/;
  const parenTfRe = /^(?:\*{0,2})\s*\(([a-d])\)\s*(?:\*{0,2})\s*(Đúng|Sai)\b(.*)$/i;
  const solHeadingRe =
    /^(?:\*{2})\s*(Lời\s+giải(?:\s+chi\s+tiết)?|Hướng\s+dẫn\s+(?:giải|chấm))\s*:?\s*(?:\*{2})\s*(.*)$/i;
  const ansLineRe =
    /^(?:\*{2})\s*(Chọn\s+[A-D]|Đáp\s+án|Đáp\s+số)\s*[:.]?\s*(?:\*{2})\s*(.*)$/i;
  const fbCreditRe = /^(?:\*{0,2}|_{0,2})\s*(?:FB|Facebook|GV|Nguồn)\s*[:.]\s*.+$/i;

  let i = 0;
  let inPipeTable = false;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      inPipeTable = false;
      if (mdBuf.length > 0) mdBuf.push("");
      i++;
      continue;
    }

    // Keep Markdown pipe tables and fenced code/display-math blocks inside markdown buffer
    if (/^\|.+\|$/.test(trimmed)) {
      inPipeTable = true;
      mdBuf.push(line);
      i++;
      continue;
    }
    if (inPipeTable) {
      inPipeTable = false;
    }

    if (trimmed.startsWith("$$") || trimmed.startsWith("```") || /^<(?:table|svg|div|img)\b/i.test(trimmed)) {
      mdBuf.push(line);
      i++;
      continue;
    }

    // 1. Part heading
    const pm = trimmed.match(partRe);
    if (pm) {
      flushMd();
      const cleanHeading = pm[1].replace(/\*{1,2}$/g, "").trim();
      blocks.push({ type: "partHeading", text: cleanHeading });
      i++;
      continue;
    }

    // 2. Question heading
    const qPts = trimmed.match(questionPtsRe);
    if (qPts) {
      flushMd();
      blocks.push({
        type: "question",
        label: qPts[1].trim(),
        pts: qPts[2].replace(/^\*|\*:?$/g, "").trim(),
        body: (qPts[3] || "").trim(),
      });
      i++;
      continue;
    }

    const qm = trimmed.match(questionRe);
    if (qm) {
      flushMd();
      blocks.push({
        type: "question",
        label: qm[1].trim(),
        pts: qm[2] ? qm[2].replace(/^\*|\*:?$/g, "").trim() : undefined,
        body: (qm[3] || "").trim(),
      });
      i++;
      continue;
    }

    // 3. Consecutive A/B/C/D options -> group into responsive borderless grid
    const optStart = trimmed.match(optionRe);
    if (optStart) {
      flushMd();
      const items: Array<{ label: string; text: string }> = [];
      let j = i;
      while (j < lines.length) {
        const t = lines[j].trim();
        if (!t) {
          // Allow single blank line between options if next non-empty line is also an option
          let k = j + 1;
          while (k < lines.length && !lines[k].trim()) k++;
          if (k < lines.length && optionRe.test(lines[k].trim())) {
            j = k;
            continue;
          }
          break;
        }
        const om = t.match(optionRe);
        if (!om) break;
        items.push({ label: om[1], text: om[2].trim() });
        j++;
      }
      blocks.push({ type: "optionGroup", items });
      i = j;
      continue;
    }

    // 4. BTN-style "(a) Đúng ..." / "(b) Sai ..." in solution
    const ptf = trimmed.match(parenTfRe);
    if (ptf) {
      flushMd();
      const word = ptf[2].toLowerCase() === "đúng" ? "Đúng" : "Sai";
      blocks.push({
        type: "tfItem",
        label: `(${ptf[1].toLowerCase()})`,
        isCorrectWord: word,
        text: (ptf[3] || "").replace(/^[:.\-\s]+/, "").trim(),
      });
      i++;
      continue;
    }

    // 5. True/False item a) b) c) d)
    const tfm = trimmed.match(tfRe);
    if (tfm) {
      flushMd();
      const bodyText = tfm[2].trim();
      const leadingVerdict = bodyText.match(/^(?:\*{0,2})(Đúng|Sai)(?:\*{0,2})(?:[\s.:–-]+(.*))?$/i);
      blocks.push({
        type: "tfItem",
        label: tfm[1],
        isCorrectWord: leadingVerdict
          ? leadingVerdict[1].toLowerCase() === "đúng"
            ? "Đúng"
            : "Sai"
          : null,
        text: leadingVerdict ? (leadingVerdict[2] || "").trim() : bodyText,
      });
      i++;
      continue;
    }

    // 6. Solution heading
    const sm = trimmed.match(solHeadingRe);
    if (sm) {
      flushMd();
      blocks.push({
        type: "solutionHeading",
        label: sm[1].trim(),
        rest: (sm[2] || "").trim(),
      });
      i++;
      continue;
    }

    // 7. Answer line (Chọn A / Đáp án / Đáp số)
    const am = trimmed.match(ansLineRe);
    if (am) {
      flushMd();
      blocks.push({
        type: "answerLine",
        label: am[1].trim(),
        rest: (am[2] || "").trim(),
      });
      i++;
      continue;
    }

    // 8. Author / FB credit line
    if (fbCreditRe.test(trimmed) && trimmed.length <= 120) {
      flushMd();
      blocks.push({
        type: "fbCredit",
        text: trimmed.replace(/^\*{1,2}|^_{1,2}|\*{1,2}$|_{1,2}$/g, "").trim(),
      });
      i++;
      continue;
    }

    mdBuf.push(line);
    i++;
  }

  flushMd();
  return blocks;
}

export const BeautifiedDocContent: React.FC<BeautifiedDocContentProps> = ({
  content,
  template,
  stripTables = false,
  isSolutionsSection = false,
  isTwoColumn = false,
}) => {
  const blocks = useMemo(() => parseDocumentBlocks(content), [content]);

  if (blocks.length === 0) return null;

  const isStrongOrBtn = template.id === "strong_group" || template.id === "btn_group";

  return (
    <div
      className="space-y-2.5 text-[14px] leading-[1.68] text-slate-900"
      style={{ color: "#0f172a", lineHeight: 1.68 }}
    >
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "partHeading": {
            return (
              <div
                key={idx}
                className="pt-3 pb-1 font-bold text-[14.5px] uppercase tracking-[0.01em]"
                style={{
                  color: template.partHeadingColor,
                  fontWeight: 700,
                  textDecoration: template.partHeadingUnderline ? "underline" : "none",
                  textUnderlineOffset: template.partHeadingUnderline ? "3px" : undefined,
                  marginTop: idx === 0 ? "4px" : "14px",
                  marginBottom: "6px",
                }}
              >
                <MarkdownRenderer content={block.text} inline className="inline" />
              </div>
            );
          }

          case "question": {
            return (
              <div
                key={idx}
                className="pt-1.5 text-justify"
                style={{
                  marginTop: "8px",
                  marginBottom: "4px",
                  textAlign: "justify",
                }}
              >
                <span
                  className="font-bold mr-1.5"
                  style={{ color: template.questionLabelColor, fontWeight: 700 }}
                >
                  {block.label}
                </span>
                {block.pts && (
                  <span
                    className="italic text-slate-700 mr-1.5"
                    style={{ fontStyle: "italic", color: "#334155" }}
                  >
                    ({block.pts.replace(/^\(|\)$/g, "")}):
                  </span>
                )}
                {block.body && <MarkdownRenderer content={block.body} inline className="inline" />}
              </div>
            );
          }

          case "optionGroup": {
            if (stripTables) {
              return (
                <div
                  key={idx}
                  className="space-y-1 pl-2"
                  style={{ marginTop: "2px", marginBottom: "6px", paddingLeft: "8px" }}
                >
                  {block.items.map((opt, oi) => (
                    <div key={oi} className="leading-[1.6]">
                      <span
                        className="font-bold mr-1.5"
                        style={{ color: template.optionLabelColor, fontWeight: 700 }}
                      >
                        {opt.label}
                      </span>
                      <MarkdownRenderer content={opt.text} inline className="inline" />
                    </div>
                  ))}
                </div>
              );
            }

            const cols = chooseOptionColumns(block.items, isTwoColumn);
            const gridColsClass =
              cols === 4
                ? "grid-cols-2 sm:grid-cols-4"
                : cols === 2
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1";

            return (
              <div
                key={idx}
                className={`grid ${gridColsClass} gap-x-5 gap-y-1.5 pl-2 my-1`}
                style={{ marginTop: "3px", marginBottom: "6px", paddingLeft: "8px" }}
              >
                {block.items.map((opt, oi) => (
                  <div
                    key={oi}
                    className="flex items-baseline gap-1.5 min-w-0 leading-[1.58]"
                  >
                    <span
                      className="font-bold shrink-0"
                      style={{ color: template.optionLabelColor, fontWeight: 700 }}
                    >
                      {opt.label}
                    </span>
                    <span className="min-w-0 break-words">
                      <MarkdownRenderer content={opt.text} inline className="inline" />
                    </span>
                  </div>
                ))}
              </div>
            );
          }

          case "tfItem": {
            const useGreenParen =
              template.solutionTfFormat === "green_paren" &&
              (isSolutionsSection || block.isCorrectWord !== null);
            const displayLabel =
              useGreenParen && !block.label.startsWith("(")
                ? `(${block.label.replace(/\)$/, "")})`
                : block.label;
            const labelColor = useGreenParen ? "#15803D" : template.tfLabelColor;

            return (
              <div
                key={idx}
                className="pl-3 text-justify leading-[1.64]"
                style={{
                  paddingLeft: template.hangingIndent ? "18px" : "12px",
                  marginTop: "2px",
                  marginBottom: "2px",
                  textAlign: "justify",
                }}
              >
                <span
                  className="font-bold mr-1.5"
                  style={{ color: labelColor, fontWeight: 700 }}
                >
                  {displayLabel}
                  {block.isCorrectWord ? ` ${block.isCorrectWord}` : ""}
                </span>
                {block.text && <MarkdownRenderer content={block.text} inline className="inline" />}
              </div>
            );
          }

          case "solutionHeading": {
            if (template.solutionHeadingCentered && !block.rest) {
              return (
                <div
                  key={idx}
                  className="text-center font-bold pt-2 pb-1 text-[14px]"
                  style={{
                    textAlign: "center",
                    color: template.solutionHeadingColor,
                    fontWeight: 700,
                    marginTop: "8px",
                    marginBottom: "4px",
                  }}
                >
                  {block.label}
                </div>
              );
            }
            return (
              <div
                key={idx}
                className="pt-1.5 text-justify"
                style={{ marginTop: "6px", marginBottom: "3px" }}
              >
                <span
                  className="font-bold mr-1.5"
                  style={{
                    color: template.solutionHeadingColor,
                    fontWeight: 700,
                    textDecoration: isStrongOrBtn ? "none" : undefined,
                  }}
                >
                  {block.label}:
                </span>
                {block.rest && <MarkdownRenderer content={block.rest} inline className="inline" />}
              </div>
            );
          }

          case "answerLine": {
            return (
              <div
                key={idx}
                className="pt-1 font-semibold"
                style={{ marginTop: "4px", marginBottom: "4px" }}
              >
                <span
                  className="font-bold mr-1.5"
                  style={{ color: template.solutionHeadingColor, fontWeight: 700 }}
                >
                  {block.label}
                  {/^Chọn\s+[A-D]$/i.test(block.label) ? "" : ":"}
                </span>
                {block.rest && <MarkdownRenderer content={block.rest} inline className="inline" />}
              </div>
            );
          }

          case "fbCredit": {
            return (
              <div
                key={idx}
                className={
                  template.fbCreditAlign === "right"
                    ? "text-right italic text-[12.5px] text-slate-600 pt-1"
                    : "text-left italic text-[12.5px] text-slate-600 pt-1"
                }
                style={{
                  textAlign: template.fbCreditAlign,
                  fontStyle: "italic",
                  fontSize: "12.5px",
                  color: "#475569",
                }}
              >
                {block.text}
              </div>
            );
          }

          case "markdown":
          default: {
            const tableFitClasses = isTwoColumn
              ? "[&_table]:w-full [&_table]:max-w-full [&_table]:min-w-0 [&_table]:table-fixed [&_table]:text-[11px] [&_table]:leading-tight [&_table]:break-inside-avoid [&_th]:px-1 [&_th]:py-1 [&_td]:px-1 [&_td]:py-1 [&_th]:break-words [&_td]:break-words [&_th]:whitespace-normal [&_td]:whitespace-normal [&_.overflow-x-auto]:overflow-hidden [&_.overflow-x-auto]:my-2 [&_table_mjx-container]:!text-[85%] [&_mjx-container]:max-w-full [&_mjx-container]:overflow-x-auto"
              : "";
            return (
              <div
                key={idx}
                className={
                  stripTables
                    ? `[&_table]:border-collapse [&_th]:border-0 [&_td]:border-0 [&_p]:my-1.5 ${tableFitClasses}`
                    : `[&_p]:my-1.5 ${tableFitClasses}`
                }
              >
                <MarkdownRenderer content={block.text} />
              </div>
            );
          }
        }
      })}
    </div>
  );
};
