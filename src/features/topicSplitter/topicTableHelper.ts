/**
 * Utilities for Module 09b (Tách đề theo Chuyên đề / Dạng bài):
 * - Reconstructs broken statistical/frequency tables (stacked lines or pipe-split lines) into clean Markdown tables.
 * - Parses Markdown tables into structured matrices for Word HTML `<table>` export & LaTeX `tabular` export.
 * - Builds clean bordered HTML Answer Key tables (Bảng đáp án) for Word export & preview.
 */

export interface ParsedMarkdownTable {
  headers: string[];
  alignments: Array<'left' | 'center' | 'right'>;
  rows: string[][];
}

export type TextOrTableSegment =
  | { type: 'text'; text: string }
  | { type: 'table'; table: ParsedMarkdownTable };

const INTERVAL_CELL_RE =
  /^(?:\$)?[\[\(]\s*-?\d+(?:[.,]\d+)?\s*[;,]\s*-?\d+(?:[.,]\d+)?\s*[\]\)](?:\$)?$/;
const NUMBER_OR_SHORT_MATH_RE =
  /^(?:\$)?(?:-?\d+(?:[.,]\d+)?%?|[a-zA-Z]\s*=\s*-?\d+(?:[.,]\d+)?|n\s*=\s*\d+|\d+\s*-\s*\d+|<\s*\d+|>\s*\d+|\\le\s*\d+|\\ge\s*\d+|≤\s*\d+|≥\s*\d+)(?:\$)?$/;
const QUESTION_STOP_RE =
  /^(?:\*\*|<b>)?\s*(?:Câu|Bài|PHẦN|Khoảng|Tìm|Tính|Chọn|Hỏi|Xác\s+định|Giá\s+trị|Số\s+trung\s+bình|Trung\s+vị|Tứ\s+phân\s+vị|Mốt|Phương\s+sai|Độ\s+lệch|Mệnh\s+đề|Khẳng\s+định|Phát\s+biểu|Hàm\s+số|Đồ\s+thị|Lời\s+giải|Đáp\s+án|Hướng\s+dẫn|[A-D]\.|[a-d]\))/i;

function cleanCellToken(raw: string): string {
  return String(raw || '')
    .replace(/^\s*\|\s*/, '')
    .replace(/\s*\|\s*$/, '')
    .replace(/^\$\$([\s\S]*?)\$\$$/, '$$$1$$')
    .replace(/\s+/g, ' ')
    .trim();
}

function isStatValueCell(raw: string): boolean {
  const s = cleanCellToken(raw);
  if (!s || s.length > 36) return false;
  if (QUESTION_STOP_RE.test(s)) return false;
  if (INTERVAL_CELL_RE.test(s)) return true;
  if (NUMBER_OR_SHORT_MATH_RE.test(s)) return true;
  // Compact single-cell math formula like $x_1$, $12,5$, $[4;5)$
  if (/^\$[^$\n]{1,28}\$$/.test(s)) return true;
  return false;
}

function isLikelyRowHeaderLabel(raw: string): boolean {
  const s = cleanCellToken(raw);
  if (!s || s.length < 2 || s.length > 52) return false;
  if (QUESTION_STOP_RE.test(s)) return false;
  if (INTERVAL_CELL_RE.test(s) || NUMBER_OR_SHORT_MATH_RE.test(s)) return false;
  if (/\[\[IMG_/.test(s)) return false;
  if (/[?!]$/.test(s)) return false;
  // Typical row headers are short phrases without sentence-ending periods
  if (/\.\s+\S/.test(s)) return false;
  return true;
}

function formatStatCellForMarkdown(raw: string): string {
  const s = cleanCellToken(raw);
  if (!s) return '';
  if (s.startsWith('$') && s.endsWith('$')) return s;
  if (INTERVAL_CELL_RE.test(s)) return `$${s}$`;
  return s;
}

function buildMarkdownTableFromMatrix(matrix: string[][]): string {
  if (matrix.length < 2) return '';
  const colCount = Math.max(...matrix.map((r) => r.length));
  if (colCount < 2) return '';

  const normalizedRows = matrix.map((row) => {
    const padded = [...row];
    while (padded.length < colCount) padded.push('');
    return padded.map((c) => c.replace(/\|/g, '\\|').trim());
  });

  const headerLine = `| ${normalizedRows[0].join(' | ')} |`;
  const sepCols = normalizedRows[0].map((_, idx) => (idx === 0 ? '---' : ':---:'));
  const sepLine = `| ${sepCols.join(' | ')} |`;
  const bodyLines = normalizedRows.slice(1).map((r) => `| ${r.join(' | ')} |`);
  return [headerLine, sepLine, ...bodyLines].join('\n');
}

function convertInlineHtmlTablesToMarkdown(input: string): string {
  if (!input || !/<table\b/i.test(input)) return input;
  return input.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (full, inner: string) => {
    const trMatches = Array.from(inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi));
    if (trMatches.length < 2) return full;
    const matrix: string[][] = [];
    for (const tr of trMatches) {
      const cells = Array.from(tr[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)).map(
        (cm) =>
          cm[1]
            .replace(/<br\s*\/?>/gi, ' ')
            .replace(/<\/?(?:p|div|span|strong|b|em|i|u)[^>]*>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/\s+/g, ' ')
            .trim()
      );
      if (cells.some(Boolean)) matrix.push(cells);
    }
    const md = buildMarkdownTableFromMatrix(matrix);
    return md ? `\n\n${md}\n\n` : full;
  });
}

function isMarkdownTableSepRow(line: string): boolean {
  const t = line.trim();
  if (!t.includes('-')) return false;
  return /^\|?[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|?$/.test(t);
}

function splitMarkdownPipeRow(line: string): string[] {
  let t = line.trim();
  if (t.startsWith('|')) t = t.slice(1);
  if (t.endsWith('|')) t = t.slice(0, -1);
  // Protect pipes inside $...$ math before splitting
  const vault: string[] = [];
  const safe = t.replace(/\$[^$\n]+\$/g, (m) => {
    const idx = vault.length;
    vault.push(m);
    return `\x01M${idx}\x02`;
  });
  return safe.split(/(?<!\\)\|/).map((cell) =>
    cell
      .replace(/\x01M(\d+)\x02/g, (_m, idx) => vault[Number(idx)] || '')
      .replace(/\\\|/g, '|')
      .trim()
  );
}

/**
 * Repairs broken statistical/frequency/data tables inside Module 09b question stems/solutions:
 * 1. Converts any remaining raw HTML `<table>` into Markdown table syntax.
 * 2. Reconstructs vertically stacked statistical tables (e.g., `Thời gian (giờ)\n[4; 5)\n[5; 6)...\nSố học sinh\n| 3\n| 8...`).
 * 3. Normalizes pipe-separated rows missing a `| --- |` header separator into valid Markdown tables.
 */
export function repairBrokenTablesInTopicText(input: string): string {
  if (!input || typeof input !== 'string') return input || '';

  let text = convertInlineHtmlTablesToMarkdown(input.replace(/\r\n/g, '\n'));

  // Pass 1: Repair vertically stacked statistical tables (exact screenshot pattern)
  const lines = text.split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    // Skip already-valid Markdown table blocks untouched
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isMarkdownTableSepRow(lines[i + 1])
    ) {
      out.push(lines[i]);
      i++;
      while (i < lines.length && lines[i].trim().includes('|')) {
        out.push(lines[i]);
        i++;
      }
      continue;
    }

    // Attempt to parse a stacked statistical table starting at line i:
    // Row 0: Header label line followed by N >= 2 interval/value lines
    // Row 1..K: Label line followed by N (or N-1..N+1) numeric/value lines (optionally prefixed with "|")
    if (isLikelyRowHeaderLabel(trimmed) && !trimmed.includes('|')) {
      let cursor = i + 1;
      // Skip up to 1 blank line
      while (cursor < lines.length && !lines[cursor].trim()) cursor++;

      const firstRowCells: string[] = [];
      let hasIntervalInFirstRow = false;
      while (cursor < lines.length) {
        const curT = lines[cursor].trim();
        if (!curT) {
          cursor++;
          continue;
        }
        if (curT === '|') {
          cursor++;
          continue;
        }
        if (isStatValueCell(curT)) {
          if (INTERVAL_CELL_RE.test(cleanCellToken(curT))) {
            hasIntervalInFirstRow = true;
          }
          firstRowCells.push(formatStatCellForMarkdown(curT));
          cursor++;
          continue;
        }
        break;
      }

      if (firstRowCells.length >= 2) {
        const targetColCount = firstRowCells.length;
        const rowsMatrix: string[][] = [[cleanCellToken(trimmed), ...firstRowCells]];
        let scan = cursor;

        while (scan < lines.length) {
          // Skip blank lines or stray single "|"
          let labelIdx = scan;
          while (
            labelIdx < lines.length &&
            (!lines[labelIdx].trim() || lines[labelIdx].trim() === '|')
          ) {
            labelIdx++;
          }
          if (labelIdx >= lines.length) break;

          const labelCandidate = lines[labelIdx].trim();
          // Also allow "| Số học sinh" or "Số học sinh |"
          const cleanedLabel = cleanCellToken(labelCandidate);
          if (!isLikelyRowHeaderLabel(cleanedLabel)) break;

          let valScan = labelIdx + 1;
          const rowVals: string[] = [];
          let sawLeadingPipe = false;

          while (valScan < lines.length && rowVals.length < targetColCount) {
            const vt = lines[valScan].trim();
            if (!vt) {
              valScan++;
              continue;
            }
            if (vt === '|') {
              sawLeadingPipe = true;
              valScan++;
              continue;
            }
            if (/^\|/.test(vt)) sawLeadingPipe = true;
            if (isStatValueCell(vt)) {
              rowVals.push(formatStatCellForMarkdown(vt));
              valScan++;
              continue;
            }
            break;
          }

          // Consume trailing stray "|" right after the row's values
          while (valScan < lines.length && lines[valScan].trim() === '|') {
            valScan++;
          }

          // Accept row if it matches the column count closely
          const minRequired = Math.max(2, targetColCount - 1);
          if (
            rowVals.length >= minRequired &&
            (hasIntervalInFirstRow || sawLeadingPipe || rowVals.length === targetColCount)
          ) {
            rowsMatrix.push([cleanedLabel, ...rowVals]);
            scan = valScan;
            continue;
          }
          break;
        }

        if (rowsMatrix.length >= 2) {
          const mdTable = buildMarkdownTableFromMatrix(rowsMatrix);
          if (mdTable) {
            if (out.length > 0 && out[out.length - 1].trim() !== '') {
              out.push('');
            }
            out.push(mdTable);
            out.push('');
            i = scan;
            continue;
          }
        }
      }
    }

    out.push(lines[i]);
    i++;
  }

  // Pass 2: Normalize pipe-separated multi-row blocks missing a `| --- |` header separator
  const pass2Lines = out.join('\n').split('\n');
  const finalLines: string[] = [];
  let p = 0;

  while (p < pass2Lines.length) {
    const ln = pass2Lines[p];
    const t = ln.trim();
    const pipeCount = (t.replace(/\$[^$\n]+\$/g, '').match(/\|/g) || []).length;

    if (pipeCount >= 2 && !isMarkdownTableSepRow(t)) {
      // Collect consecutive pipe rows
      const block: string[] = [];
      let q = p;
      while (q < pass2Lines.length) {
        const qt = pass2Lines[q].trim();
        const qPipes = (qt.replace(/\$[^$\n]+\$/g, '').match(/\|/g) || []).length;
        if (qPipes >= 2 || isMarkdownTableSepRow(qt)) {
          block.push(pass2Lines[q]);
          q++;
        } else {
          break;
        }
      }

      const alreadyHasSep = block.length >= 2 && isMarkdownTableSepRow(block[1]);
      if (alreadyHasSep) {
        finalLines.push(...block);
        p = q;
        continue;
      }

      // Convert separatorless pipe rows (2+ rows, >=2 cols, not MCQ option line) into a valid Markdown table
      const joinedBlock = block.join('\n');
      const looksLikeMcqOpts = /\bA\.\s+[\s\S]*\bB\.\s+/.test(joinedBlock);
      if (block.length >= 2 && !looksLikeMcqOpts) {
        const matrix = block
          .map((rowLn) => splitMarkdownPipeRow(rowLn))
          .filter((cells) => cells.some(Boolean));
        const mdTable = buildMarkdownTableFromMatrix(matrix);
        if (mdTable) {
          if (finalLines.length > 0 && finalLines[finalLines.length - 1].trim() !== '') {
            finalLines.push('');
          }
          finalLines.push(mdTable);
          finalLines.push('');
          p = q;
          continue;
        }
      }
    }

    finalLines.push(ln);
    p++;
  }

  return finalLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Splits text into alternating plain-text and parsed Markdown table segments.
 */
export function splitTextAndMarkdownTables(input: string): TextOrTableSegment[] {
  const repaired = repairBrokenTablesInTopicText(input);
  if (!repaired) return [];

  const lines = repaired.split('\n');
  const segments: TextOrTableSegment[] = [];
  let textBuf: string[] = [];

  const flushText = () => {
    const joined = textBuf.join('\n').trim();
    if (joined) {
      segments.push({ type: 'text', text: joined });
    }
    textBuf = [];
  };

  let i = 0;
  while (i < lines.length) {
    const cur = lines[i];
    const next = i + 1 < lines.length ? lines[i + 1] : '';
    const curPipes = (cur.replace(/\$[^$\n]+\$/g, '').match(/\|/g) || []).length;

    if (curPipes >= 1 && isMarkdownTableSepRow(next)) {
      flushText();
      const headers = splitMarkdownPipeRow(cur);
      const sepCells = splitMarkdownPipeRow(next);
      const alignments: Array<'left' | 'center' | 'right'> = headers.map((_, idx) => {
        const raw = (sepCells[idx] || '').trim();
        if (raw.startsWith(':') && raw.endsWith(':')) return 'center';
        if (raw.endsWith(':')) return 'right';
        return idx === 0 ? 'left' : 'center';
      });

      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length) {
        const rowLine = lines[j].trim();
        if (!rowLine) break;
        const rPipes = (rowLine.replace(/\$[^$\n]+\$/g, '').match(/\|/g) || []).length;
        if (rPipes < 1) break;
        const cells = splitMarkdownPipeRow(rowLine);
        while (cells.length < headers.length) cells.push('');
        rows.push(cells.slice(0, headers.length));
        j++;
      }

      if (headers.length >= 2 && rows.length >= 1) {
        segments.push({
          type: 'table',
          table: { headers, alignments, rows },
        });
        i = j;
        continue;
      }
    }

    textBuf.push(cur);
    i++;
  }

  flushText();
  return segments;
}

/**
 * Renders a parsed Markdown table into a crisp bordered HTML `<table>` suitable for Word (.docx) export.
 */
export function renderParsedTableToWordHtml(
  table: ParsedMarkdownTable,
  renderCellInline: (cellText: string) => string
): string {
  const { headers, alignments, rows } = table;
  const headerCells = headers
    .map((h, idx) => {
      const align = alignments[idx] || (idx === 0 ? 'left' : 'center');
      return `<th style="border:1px solid #0f172a;padding:5px 8px;background-color:#f1f5f9;font-weight:bold;text-align:${align};vertical-align:middle;">${renderCellInline(
        h
      )}</th>`;
    })
    .join('');

  const bodyRows = rows
    .map((row) => {
      const tds = row
        .map((cell, idx) => {
          const align = alignments[idx] || (idx === 0 ? 'left' : 'center');
          const weight = idx === 0 ? 'font-weight:bold;' : '';
          return `<td style="border:1px solid #0f172a;padding:5px 8px;${weight}text-align:${align};vertical-align:middle;">${renderCellInline(
            cell
          )}</td>`;
        })
        .join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  return `<table data-original-table="true" style="border-collapse:collapse;margin:8px auto;width:auto;min-width:68%;border:1px solid #0f172a;font-size:11.5pt;"><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

/**
 * Builds a clean bordered HTML Answer Key table (Bảng đáp án) for Word (.docx) export.
 */
export function renderAnswerKeyTableWordHtml(
  items: Array<{ num: number; ans: string }>,
  renderCellInline: (cellText: string) => string
): string {
  if (!items || items.length === 0) return '';

  const maxAnsLen = Math.max(...items.map((it) => it.ans.trim().length), 0);
  const titleHtml = `<p style="margin:10px 0 4px 0;font-size:11pt;font-weight:bold;text-transform:uppercase;color:#0f172a;">BẢNG ĐÁP ÁN</p>`;

  // Compact answers (MCQ A/B/C/D or short numbers <= 8 chars): horizontal 10-column grid blocks
  if (maxAnsLen <= 8) {
    const chunkSize = 10;
    const tables: string[] = [];
    for (let start = 0; start < items.length; start += chunkSize) {
      const chunk = items.slice(start, start + chunkSize);
      const qRow = chunk
        .map(
          (it) =>
            `<th style="border:1px solid #0f172a;padding:4px 6px;background-color:#f1f5f9;font-weight:bold;text-align:center;">${it.num}</th>`
        )
        .join('');
      const aRow = chunk
        .map(
          (it) =>
            `<td style="border:1px solid #0f172a;padding:4px 6px;font-weight:bold;text-align:center;color:#1e3a8a;">${renderCellInline(
              it.ans
            )}</td>`
        )
        .join('');

      tables.push(
        `<table data-original-table="true" style="border-collapse:collapse;margin:4px 0 8px 0;width:100%;border:1px solid #0f172a;font-size:10.5pt;"><tbody><tr><th style="border:1px solid #0f172a;padding:4px 8px;background-color:#e2e8f0;font-weight:bold;text-align:left;width:72px;">Câu</th>${qRow}</tr><tr><th style="border:1px solid #0f172a;padding:4px 8px;background-color:#f8fafc;font-weight:bold;text-align:left;width:72px;">Đáp án</th>${aRow}</tr></tbody></table>`
      );
    }
    return titleHtml + tables.join('\n');
  }

  // Longer answers (True/False `a:Đ, b:S, c:Đ, d:S` or multi-term short answers): clean 2-pair (4-col) bordered table
  const half = Math.ceil(items.length / 2);
  const rowsHtml: string[] = [];
  for (let r = 0; r < half; r++) {
    const left = items[r];
    const right = items[r + half];
    rowsHtml.push(
      `<tr>` +
        `<td style="border:1px solid #0f172a;padding:4px 8px;font-weight:bold;text-align:center;background-color:#f8fafc;width:10%;">Câu ${left.num}</td>` +
        `<td style="border:1px solid #0f172a;padding:4px 8px;text-align:left;width:40%;">${renderCellInline(left.ans)}</td>` +
        `<td style="border:1px solid #0f172a;padding:4px 8px;font-weight:bold;text-align:center;background-color:#f8fafc;width:10%;">${right ? `Câu ${right.num}` : ''}</td>` +
        `<td style="border:1px solid #0f172a;padding:4px 8px;text-align:left;width:40%;">${right ? renderCellInline(right.ans) : ''}</td>` +
        `</tr>`
    );
  }

  return (
    titleHtml +
    `<table data-original-table="true" style="border-collapse:collapse;margin:4px 0 8px 0;width:100%;border:1px solid #0f172a;font-size:10.5pt;"><thead><tr><th style="border:1px solid #0f172a;padding:4px 8px;background-color:#e2e8f0;text-align:center;">Câu</th><th style="border:1px solid #0f172a;padding:4px 8px;background-color:#e2e8f0;text-align:left;">Đáp án</th><th style="border:1px solid #0f172a;padding:4px 8px;background-color:#e2e8f0;text-align:center;">Câu</th><th style="border:1px solid #0f172a;padding:4px 8px;background-color:#e2e8f0;text-align:left;">Đáp án</th></tr></thead><tbody>${rowsHtml.join('')}</tbody></table>`
  );
}

/**
 * Converts Markdown tables inside a text string into clean LaTeX `\begin{tabular}` environments for `.tex` export.
 */
export function convertMarkdownTablesToLatexTabular(input: string): string {
  const segments = splitTextAndMarkdownTables(input);
  if (segments.length === 0) return input;
  if (segments.every((s) => s.type === 'text')) return input;

  return segments
    .map((seg) => {
      if (seg.type === 'text') return seg.text;
      const { headers, alignments, rows } = seg.table;
      const colSpec =
        '|' +
        alignments
          .map((a) => (a === 'left' ? 'l' : a === 'right' ? 'r' : 'c'))
          .join('|') +
        '|';
      const headerRow = headers.map((h) => `\\textbf{${h}}`).join(' & ') + ' \\\\ \\hline';
      const bodyRows = rows.map((r) => r.join(' & ') + ' \\\\ \\hline');
      return [
        '\\begin{center}',
        `\\begin{tabular}{${colSpec}}`,
        '\\hline',
        headerRow,
        ...bodyRows,
        '\\end{tabular}',
        '\\end{center}',
      ].join('\n');
    })
    .join('\n\n');
}
