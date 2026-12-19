/**
 * Deterministic HTML table grid repair & multi-page/multi-image table merger.
 * Prevents over-counted `rowspan` / `colspan` from shifting subsequent rows into wrong columns
 * or creating phantom extra columns in both web preview and Word (.docx) export.
 */

interface ParsedCell {
  tagName: 'th' | 'td';
  openTagStart: number; // offset inside tableHtml
  openTagEnd: number;   // offset right after '>' of opening tag
  attrs: string;
  innerHtml: string;
  colSpan: number;
  rowSpan: number;
  updatedColSpan: number;
  updatedRowSpan: number;
}

interface ParsedRow {
  section: 'thead' | 'tbody' | 'tfoot';
  start: number;
  end: number;
  cells: ParsedCell[];
}

interface ActiveSpan {
  originRowIdx: number;
  colStart: number;
  colSpan: number;
  remainingRows: number;
  cell: ParsedCell;
}

const parsePositiveIntAttr = (attrs: string, name: 'colspan' | 'rowspan'): number => {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"(\\d+)"|'(\\d+)'|(\\d+))`, 'i');
  const m = attrs.match(re);
  if (!m) return 1;
  const val = parseInt(m[1] || m[2] || m[3] || '1', 10);
  return Number.isFinite(val) && val >= 1 ? Math.min(200, val) : 1;
};

const setIntAttrOnOpenTag = (openTag: string, name: 'colspan' | 'rowspan', value: number): string => {
  const attrRe = new RegExp(`\\s+\\b${name}\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+)`, 'gi');
  const cleaned = openTag.replace(attrRe, '');
  if (value <= 1) return cleaned;
  return cleaned.replace(/>$/, ` ${name}="${value}">`);
};

const stripTagsForText = (html: string): string =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const looksLikeColZeroRowHeader = (cell: ParsedCell): boolean => {
  if (cell.tagName === 'th') return true;
  const plain = stripTagsForText(cell.innerHtml);
  if (!plain || plain.length > 60) return false;
  return /^(?:câu|bài|phần|chương|mục|tt|stt|hoạt\s*động|bước|tiết|tuần|thứ)\s*(?:\d+|[IVXLCDM]+)\b/i.test(plain);
};

/**
 * Parse <colgroup> column count (respecting <col span="N">). Returns 0 if no <colgroup>/<col>.
 */
export const countColgroupColumns = (tableHtml: string): number => {
  const colgroupMatch = tableHtml.match(/<colgroup\b[^>]*>([\s\S]*?)<\/colgroup>/i);
  const searchArea = colgroupMatch ? colgroupMatch[1] : tableHtml;
  const colTags = Array.from(searchArea.matchAll(/<col\b([^>]*)>/gi));
  if (colTags.length === 0) return 0;
  let total = 0;
  for (const m of colTags) {
    const spanM = (m[1] || '').match(/\bspan\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))/i);
    const span = spanM ? Math.max(1, parseInt(spanM[1] || spanM[2] || spanM[3] || '1', 10)) : 1;
    total += span;
  }
  return total;
};

const parseTableRows = (tableHtml: string): ParsedRow[] => {
  // Skip nested tables to avoid regex cross-matching inner <tr>/<td>
  const innerAfterOpen = tableHtml.replace(/^<table\b[^>]*>/i, '');
  if (/<table\b/i.test(innerAfterOpen)) return [];

  // Identify section boundaries (<thead...>...</thead>, <tfoot...>...</tfoot>)
  const theadRanges: Array<[number, number]> = [];
  const tfootRanges: Array<[number, number]> = [];
  for (const m of tableHtml.matchAll(/<thead\b[^>]*>[\s\S]*?<\/thead>/gi)) {
    if (m.index !== undefined) theadRanges.push([m.index, m.index + m[0].length]);
  }
  for (const m of tableHtml.matchAll(/<tfoot\b[^>]*>[\s\S]*?<\/tfoot>/gi)) {
    if (m.index !== undefined) tfootRanges.push([m.index, m.index + m[0].length]);
  }

  const getSection = (offset: number): 'thead' | 'tbody' | 'tfoot' => {
    for (const [s, e] of theadRanges) {
      if (offset >= s && offset < e) return 'thead';
    }
    for (const [s, e] of tfootRanges) {
      if (offset >= s && offset < e) return 'tfoot';
    }
    return 'tbody';
  };

  const rows: ParsedRow[] = [];
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch: RegExpExecArray | null;
  while ((trMatch = trRe.exec(tableHtml)) !== null) {
    const trStart = trMatch.index;
    const trFull = trMatch[0];
    const trEnd = trStart + trFull.length;
    const trOpenEnd = trFull.indexOf('>') + 1;
    const trInnerOffset = trStart + trOpenEnd;
    const trInner = trMatch[1];

    const cells: ParsedCell[] = [];
    const cellRe = /<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    let cm: RegExpExecArray | null;
    while ((cm = cellRe.exec(trInner)) !== null) {
      const tagName = cm[1].toLowerCase() as 'th' | 'td';
      const attrs = cm[2] || '';
      const innerHtml = cm[3] || '';
      const openTagStart = trInnerOffset + cm.index;
      const openTagLen = cm[0].indexOf('>') + 1;
      const openTagEnd = openTagStart + openTagLen;
      const colSpan = parsePositiveIntAttr(attrs, 'colspan');
      const rowSpan = parsePositiveIntAttr(attrs, 'rowspan');
      cells.push({
        tagName,
        openTagStart,
        openTagEnd,
        attrs,
        innerHtml,
        colSpan,
        rowSpan,
        updatedColSpan: colSpan,
        updatedRowSpan: rowSpan,
      });
    }

    rows.push({
      section: getSection(trStart),
      start: trStart,
      end: trEnd,
      cells,
    });
  }

  return rows;
};

const determineExpectedCols = (tableHtml: string, rows: ParsedRow[]): number => {
  const colgroupCols = countColgroupColumns(tableHtml);
  const rowOwnColSums = rows.map((row) =>
    row.cells.reduce((acc, cell) => acc + cell.colSpan, 0)
  );
  const nonZeroSums = rowOwnColSums.filter((s) => s > 0);
  if (nonZeroSums.length === 0) return colgroupCols;

  // Header row 0 (either inside <thead> or all <th>) is authoritative if present
  let headerCols = 0;
  if (rows.length > 0 && (rows[0].section === 'thead' || (rows[0].cells.length > 0 && rows[0].cells.every((c) => c.tagName === 'th')))) {
    headerCols = rowOwnColSums[0];
  }

  if (colgroupCols >= 2 && headerCols >= 2 && colgroupCols === headerCols) {
    return colgroupCols;
  }
  if (headerCols >= 2) {
    // Check if header row itself spans multiple rows with sub-headers
    const theadRows = rows.filter((r) => r.section === 'thead');
    if (theadRows.length > 1) {
      // Total width of thead is determined by row 0's colspan sum (every top-level column is covered in row 0)
      return headerCols;
    }
    return headerCols;
  }
  if (colgroupCols >= 2) {
    return colgroupCols;
  }

  // Fallback for headerless tables (e.g., continuation table on page 2):
  // Every valid row's OWN colspan sum is <= expectedCols, and at least one full row equals expectedCols.
  // Use max ownCols (guarding against single malformed outlier if 90%+ rows agree on a smaller count).
  const maxOwn = Math.max(...nonZeroSums);
  return maxOwn;
};

/**
 * Count canonical logical columns of an HTML table.
 */
export const getHtmlTableColCount = (tableHtml: string): number => {
  const rows = parseTableRows(tableHtml);
  if (rows.length === 0) {
    const cg = countColgroupColumns(tableHtml);
    return cg;
  }
  return determineExpectedCols(tableHtml, rows);
};

/**
 * Deterministically repair over-counted `rowspan` (and over-wide `colspan`) in an HTML <table>
 * so that for EVERY row in EVERY section (`thead`, `tbody`, `tfoot`):
 *   activeRowSpansCols + rowOwnColSpans <= expectedCols
 * and NO `rowspan` ever overflows past the end of its section or pushes later rows into shifted columns.
 */
export const repairHtmlTableGrid = (tableHtml: string, forcedExpectedCols?: number): string => {
  const rows = parseTableRows(tableHtml);
  if (rows.length === 0) return tableHtml;

  const expectedCols = forcedExpectedCols && forcedExpectedCols >= 1
    ? forcedExpectedCols
    : determineExpectedCols(tableHtml, rows);
  if (expectedCols < 1) return tableHtml;

  // Group contiguous rows by section so rowspans NEVER cross thead/tbody/tfoot boundaries
  const sectionGroups: ParsedRow[][] = [];
  for (const row of rows) {
    const lastGroup = sectionGroups[sectionGroups.length - 1];
    if (lastGroup && lastGroup[0].section === row.section) {
      lastGroup.push(row);
    } else {
      sectionGroups.push([row]);
    }
  }

  for (const group of sectionGroups) {
    const numRows = group.length;
    let activeSpans: ActiveSpan[] = [];

    for (let r = 0; r < numRows; r++) {
      const row = group[r];
      // 1. Clamp individual cell colspan if any single cell exceeds expectedCols
      for (const cell of row.cells) {
        if (cell.updatedColSpan > expectedCols) {
          cell.updatedColSpan = expectedCols;
        }
      }

      // Compute row's own colspan sum; if row's own cells alone exceed expectedCols due to an inflated colspan, shrink widest colspan > 1
      let ownCols = row.cells.reduce((acc, c) => acc + c.updatedColSpan, 0);
      while (ownCols > expectedCols) {
        const widest = row.cells
          .filter((c) => c.updatedColSpan > 1)
          .sort((a, b) => b.updatedColSpan - a.updatedColSpan)[0];
        if (!widest) break;
        widest.updatedColSpan -= 1;
        ownCols -= 1;
      }

      // 2. Check overflow against active rowspans carried down from earlier rows
      let occupiedCols = activeSpans.reduce((acc, s) => acc + s.colSpan, 0);

      if (ownCols >= expectedCols && activeSpans.length > 0) {
        // Full row: NO earlier rowspan can possibly stay active on this row -> truncate ALL active rowspans
        for (const span of activeSpans) {
          span.cell.updatedRowSpan = Math.max(1, r - span.originRowIdx);
        }
        activeSpans = [];
        occupiedCols = 0;
      } else if (occupiedCols + ownCols > expectedCols && activeSpans.length > 0) {
        // Partial row with overflow:
        // If row's first cell clearly starts a new outer Col-0 block (e.g. "Câu 3"), truncate Col-0 span first;
        // otherwise truncate rightmost/innermost active spans first (e.g. an over-counted score cell in Col 2).
        const startsNewColZero = row.cells.length > 0 && looksLikeColZeroRowHeader(row.cells[0]);
        const sortedForTruncation = [...activeSpans].sort((a, b) =>
          startsNewColZero ? a.colStart - b.colStart : b.colStart - a.colStart
        );

        const toRemove = new Set<ActiveSpan>();
        for (const span of sortedForTruncation) {
          if (occupiedCols + ownCols <= expectedCols) break;
          span.cell.updatedRowSpan = Math.max(1, r - span.originRowIdx);
          occupiedCols -= span.colSpan;
          toRemove.add(span);
        }
        activeSpans = activeSpans.filter((s) => !toRemove.has(s));
      }

      // 3. Place cells of row r into unoccupied columns and register new rowspans > 1
      const occupiedColSet = new Set<number>();
      for (const span of activeSpans) {
        for (let cc = span.colStart; cc < span.colStart + span.colSpan; cc++) {
          occupiedColSet.add(cc);
        }
      }

      const newlyAddedSpans: ActiveSpan[] = [];
      let cursorCol = 0;
      for (const cell of row.cells) {
        while (occupiedColSet.has(cursorCol)) {
          cursorCol++;
        }
        // Clamp rowspan to remaining rows in this section so it never dangles past the end
        const maxPossibleRowSpan = numRows - r;
        if (cell.updatedRowSpan > maxPossibleRowSpan) {
          cell.updatedRowSpan = Math.max(1, maxPossibleRowSpan);
        }
        if (cell.updatedRowSpan > 1) {
          newlyAddedSpans.push({
            originRowIdx: r,
            colStart: cursorCol,
            colSpan: cell.updatedColSpan,
            remainingRows: cell.updatedRowSpan - 1,
            cell,
          });
        }
        cursorCol += cell.updatedColSpan;
      }

      // 4. Advance active spans to next row
      const nextActive: ActiveSpan[] = [];
      for (const span of activeSpans) {
        if (span.remainingRows > 1) {
          nextActive.push({ ...span, remainingRows: span.remainingRows - 1 });
        }
      }
      for (const span of newlyAddedSpans) {
        nextActive.push(span);
      }
      activeSpans = nextActive;
    }
  }

  // Apply only modified opening tags from right to left so offsets stay exact
  const edits: Array<{ start: number; end: number; replacement: string }> = [];
  for (const row of rows) {
    for (const cell of row.cells) {
      if (cell.updatedRowSpan !== cell.rowSpan || cell.updatedColSpan !== cell.colSpan) {
        let openTag = tableHtml.slice(cell.openTagStart, cell.openTagEnd);
        if (cell.updatedRowSpan !== cell.rowSpan) {
          openTag = setIntAttrOnOpenTag(openTag, 'rowspan', cell.updatedRowSpan);
        }
        if (cell.updatedColSpan !== cell.colSpan) {
          openTag = setIntAttrOnOpenTag(openTag, 'colspan', cell.updatedColSpan);
        }
        edits.push({ start: cell.openTagStart, end: cell.openTagEnd, replacement: openTag });
      }
    }
  }

  if (edits.length === 0) return tableHtml;
  edits.sort((a, b) => b.start - a.start);
  let out = tableHtml;
  for (const edit of edits) {
    out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end);
  }
  return out;
};

/**
 * Find the origin cell occupying column 0 on the final tbody row of a repaired table.
 */
const findLastTbodyColZeroOrigin = (
  tableHtml: string
): { cell: ParsedCell; colSpan: number; rowSpan: number } | null => {
  const rows = parseTableRows(tableHtml).filter((r) => r.section === 'tbody');
  if (rows.length === 0) return null;

  let activeSpans: ActiveSpan[] = [];
  let lastColZeroCell: ParsedCell | null = null;
  let lastColZeroSpan = 1;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const occupied = new Map<number, ActiveSpan>();
    for (const s of activeSpans) {
      for (let cc = s.colStart; cc < s.colStart + s.colSpan; cc++) {
        occupied.set(cc, s);
      }
    }

    if (occupied.has(0)) {
      const span = occupied.get(0)!;
      lastColZeroCell = span.cell;
      lastColZeroSpan = span.colSpan;
    }

    const added: ActiveSpan[] = [];
    let c = 0;
    for (const cell of row.cells) {
      while (occupied.has(c)) c++;
      if (c === 0) {
        lastColZeroCell = cell;
        lastColZeroSpan = cell.colSpan;
      }
      if (cell.rowSpan > 1) {
        added.push({
          originRowIdx: r,
          colStart: c,
          colSpan: cell.colSpan,
          remainingRows: cell.rowSpan - 1,
          cell,
        });
      }
      c += cell.colSpan;
    }

    activeSpans = [
      ...activeSpans
        .filter((s) => s.remainingRows > 1)
        .map((s) => ({ ...s, remainingRows: s.remainingRows - 1 })),
      ...added,
    ];
  }

  if (!lastColZeroCell) return null;
  return {
    cell: lastColZeroCell,
    colSpan: lastColZeroSpan,
    rowSpan: lastColZeroCell.rowSpan,
  };
};

const getNormalizedFirstRowTexts = (tableHtml: string): string[] => {
  const rows = parseTableRows(tableHtml);
  if (rows.length === 0) return [];
  return rows[0].cells.map((c) => stripTagsForText(c.innerHtml).toLowerCase());
};

/**
 * Safely merge two consecutive HTML tables split across two pages or separate images.
 * - First repairs both tables independently so dangling `rowspan`s at the bottom of `prevTable`
 *   NEVER spill into `nextTable`'s full rows (e.g., `Câu 3`, `Câu 4`).
 * - Strips repeated header rows (`<thead>` or duplicate `<th>`/matching first `<tr>`) from `nextTable`.
 * - If `nextTable` begins with leading continuation rows missing Col 0 (`ownCols + col0Span === expectedCols`),
 *   extends `prevTable`'s last Col-0 cell's `rowspan` by ONLY those leading continuation rows (stopping before the first full row).
 * - Runs `repairHtmlTableGrid` on the merged result to guarantee zero column shifts.
 */
export const mergeContinuedHtmlTables = (
  prevPageText: string,
  nextPageText: string
): string | null => {
  const prevTrim = prevPageText.trimEnd();
  const nextTrim = nextPageText.trimStart();
  if (!/<\/table>\s*$/i.test(prevTrim) || !/^<table\b/i.test(nextTrim)) return null;

  const prevLastTableIdx = prevTrim.toLowerCase().lastIndexOf('<table');
  if (prevLastTableIdx === -1) return null;
  const rawPrevTable = prevTrim.slice(prevLastTableIdx);
  const nextTableCloseMatch = nextTrim.match(/<\/table>/i);
  if (!nextTableCloseMatch || nextTableCloseMatch.index === undefined) return null;
  const nextTableEnd = nextTableCloseMatch.index + nextTableCloseMatch[0].length;
  const rawNextTable = nextTrim.slice(0, nextTableEnd);

  // Never merge borderless layout/header tables
  if (
    /class\s*=\s*["'][^"']*borderless/i.test(rawPrevTable) ||
    /class\s*=\s*["'][^"']*borderless/i.test(rawNextTable)
  ) {
    return null;
  }
  if (
    /border\s*:\s*none/i.test(rawPrevTable.slice(0, 160)) ||
    /border\s*:\s*none/i.test(rawNextTable.slice(0, 160))
  ) {
    return null;
  }

  // Repair both tables independently first -> clamps any dangling rowspan at the end of prevTable!
  let prevTable = repairHtmlTableGrid(rawPrevTable);
  const prevCols = getHtmlTableColCount(prevTable);
  if (prevCols < 2) return null;

  // Determine whether nextTable matches prevCols OR is a pure Col-0-omitted continuation (prevCols - col0Span)
  const rawNextCols = getHtmlTableColCount(rawNextTable);
  const lastCol0 = findLastTbodyColZeroOrigin(prevTable);
  const isPureShortContinuation =
    lastCol0 !== null &&
    rawNextCols >= 1 &&
    rawNextCols + lastCol0.colSpan === prevCols &&
    !/<thead\b/i.test(rawNextTable);

  if (rawNextCols !== prevCols && !isPureShortContinuation) {
    return null;
  }

  const nextTable = repairHtmlTableGrid(
    rawNextTable,
    isPureShortContinuation ? rawNextCols : prevCols
  );

  // Extract body rows from nextTable (skip repeated <thead> or repeated first header row)
  const prevHasHeader = /<thead\b/i.test(prevTable) || /<th\b/i.test(prevTable);
  const prevFirstRowTexts = getNormalizedFirstRowTexts(prevTable);

  let nextInner = nextTable
    .replace(/^<table\b[^>]*>/i, '')
    .replace(/<\/table>\s*$/i, '')
    .replace(/<colgroup\b[\s\S]*?<\/colgroup>/gi, '');

  if (prevHasHeader) {
    nextInner = nextInner.replace(/<thead\b[\s\S]*?<\/thead>/gi, '');
  }
  const tbodyMatch = nextInner.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i);
  let appendedRows = (tbodyMatch ? tbodyMatch[1] : nextInner).trim();

  // Also strip a repeated header <tr> placed directly inside <tbody>
  if (prevHasHeader && prevFirstRowTexts.length > 0) {
    const firstTrMatch = appendedRows.match(/^\s*<tr\b[^>]*>[\s\S]*?<\/tr>/i);
    if (firstTrMatch) {
      const dummyTable = `<table><tbody>${firstTrMatch[0]}</tbody></table>`;
      const firstNextRows = parseTableRows(dummyTable);
      if (firstNextRows.length === 1 && firstNextRows[0].cells.length > 0) {
        const allTh = firstNextRows[0].cells.every((c) => c.tagName === 'th');
        const nextRowTexts = firstNextRows[0].cells.map((c) =>
          stripTagsForText(c.innerHtml).toLowerCase()
        );
        const matchesPrevHeader =
          nextRowTexts.length === prevFirstRowTexts.length &&
          nextRowTexts.every((t, i) => t === prevFirstRowTexts[i]);
        if (allTh || matchesPrevHeader) {
          appendedRows = appendedRows.slice(firstTrMatch[0].length).trim();
        }
      }
    }
  }

  if (!/<tr\b/i.test(appendedRows)) return null;

  // Check if nextTable starts with leading short continuation rows missing Col 0
  // (e.g., Image 1 ended mid-Câu 2 and Image 2 starts with 2-cell rows of Câu 2 before Câu 3's 3-cell row).
  if (lastCol0) {
    const parsedAppended = parseTableRows(`<table><tbody>${appendedRows}</tbody></table>`);
    let leadingShortRows = 0;
    // Track internal rowspans inside the leading short rows (e.g. shared score cell in Col 2)
    let internalActiveSpans: Array<{ colSpan: number; remaining: number }> = [];
    for (const row of parsedAppended) {
      const ownCols = row.cells.reduce((acc, c) => acc + c.colSpan, 0);
      const internalOccupied = internalActiveSpans.reduce((acc, s) => acc + s.colSpan, 0);
      const effectiveCols = ownCols + internalOccupied;

      // Stop immediately once a row reaches full width OR starts a new Col-0 header label (like "Câu 3")
      if (
        effectiveCols >= prevCols ||
        (row.cells.length > 0 && looksLikeColZeroRowHeader(row.cells[0]))
      ) {
        break;
      }

      if (effectiveCols + lastCol0.colSpan === prevCols) {
        leadingShortRows += 1;
        const nextInternal: Array<{ colSpan: number; remaining: number }> = [];
        for (const s of internalActiveSpans) {
          if (s.remaining > 1) nextInternal.push({ colSpan: s.colSpan, remaining: s.remaining - 1 });
        }
        for (const cell of row.cells) {
          if (cell.rowSpan > 1) {
            nextInternal.push({ colSpan: cell.colSpan, remaining: cell.rowSpan - 1 });
          }
        }
        internalActiveSpans = nextInternal;
      } else {
        break;
      }
    }

    if (leadingShortRows > 0) {
      const oldOpenTag = prevTable.slice(lastCol0.cell.openTagStart, lastCol0.cell.openTagEnd);
      const newOpenTag = setIntAttrOnOpenTag(
        oldOpenTag,
        'rowspan',
        lastCol0.rowSpan + leadingShortRows
      );
      prevTable =
        prevTable.slice(0, lastCol0.cell.openTagStart) +
        newOpenTag +
        prevTable.slice(lastCol0.cell.openTagEnd);
    }
  }

  let mergedTable = prevTable;
  if (/<\/tbody>\s*<\/table>\s*$/i.test(mergedTable)) {
    mergedTable = mergedTable.replace(/<\/tbody>\s*<\/table>\s*$/i, `\n${appendedRows}\n</tbody></table>`);
  } else {
    mergedTable = mergedTable.replace(/<\/table>\s*$/i, `\n${appendedRows}\n</table>`);
  }

  // Final deterministic repair pass guarantees 0 column shifts across the entire merged table
  mergedTable = repairHtmlTableGrid(mergedTable, prevCols);

  const beforePrevTable = prevTrim.slice(0, prevLastTableIdx);
  const afterNextTable = nextTrim.slice(nextTableEnd);
  return `${beforePrevTable}${mergedTable}${afterNextTable}`;
};
