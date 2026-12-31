/**
 * Deterministic normalizer for Vietnamese exam & official document 2-column headers
 * used exclusively by Module 03 (Chuyển PDF sang Word).
 *
 * Fixes OCR layouts where the top 2-column exam header (Left: Sở/Phòng/Trường/Đề chính thức/Số trang;
 * Right: Kỳ kiểm tra/Năm học/Môn/Thời gian; plus right-aligned Mã đề and Họ và tên) gets:
 *  - stacked onto one side as left-aligned paragraphs,
 *  - glued with broken partial pipe separators like `(Gồm có 04 trang) | KIỂM TRA CUỐI HỌC KỲ I...`,
 *  - emitted as a bordered Markdown pipe table,
 *  - emitted as a misaligned or 1-column HTML table,
 *  - or followed by a bulleted `- Mã đề 0101` and stray orphan `**` markers.
 */

const LEFT_STRONG_RE =
  /^(?:BỘ\s+GIÁO\s+DỤC|SỞ\s+GIÁO\s+DỤC|SỞ\s+GD\s*[&và]+\s*ĐT|PHÒNG\s+GIÁO\s+DỤC|PHÒNG\s+GD\s*[&và]+\s*ĐT|U[ỶY]\s+BAN\s+NHÂN\s+DÂN|UBND\b|TRƯỜNG\s+(?:THPT|THCS|TIỂU\s+HỌC|CHUYÊN|PHỔ\s+THÔNG|ĐẠI\s+HỌC|CAO\s+ĐẲNG|LIÊN\s+CẤP|QUỐC\s+TẾ|DÂN\s+LẬP|TƯ\s+THỤC|PTDTNT|PTDTBT|\S+)|TỔ\s+(?:TOÁN|VẬT\s+L[ÍÝ]|HÓA\s+HỌC|SINH\s+HỌC|NGỮ\s+VĂN|TIẾNG\s+ANH|NGOẠI\s+NGỮ|SỬ|ĐỊA|TIN\s+HỌC|CHUYÊN\s+MÔN|KHTN|KHXH)|BAN\s+CHỈ\s+ĐẠO|HỘI\s+ĐỒNG\s+(?:THI|RA\s+ĐỀ)|ĐỀ\s+(?:CHÍNH\s+THỨC|THAM\s+KHẢO|MINH\s+HỌA|DỰ\s+BỊ|ĐỀ\s+XUẤT|THI\s+CHÍNH\s+THỨC|KIỂM\s+TRA\s+CHÍNH\s+THỨC|LUYỆN\s+TẬP)|\(?\s*(?:Đề\s*(?:thi|kiểm\s*tra)?\s*)?(?:gồm(?:\s+có)?|có)\s*\d+\s*trang\s*\)?|Số\s*:)/i;

const LEFT_GEO_SUBLINE_RE =
  /^(?:TỈNH\s+|THÀNH\s+PHỐ\s+|TP\.?\s+|QUẬN\s+|HUYỆN\s+|THỊ\s+XÃ\s+|XÃ\s+|PHƯỜNG\s+|THỊ\s+TRẤN\s+|CỤM\s+TRƯỜNG\s+|LIÊN\s+TRƯỜNG\s+)/i;

const RIGHT_STRONG_RE =
  /^(?:CỘNG\s+H[ÒO]A\s+XÃ\s+HỘI\s+CHỦ\s+NGHĨA\s+VIỆT\s+NAM|Độc\s+lập\s*[-–—]\s*Tự\s+do\s*[-–—]\s*Hạnh\s+phúc|K[ỲÌ]\s+THI\b|KIỂM\s+TRA\b|ĐỀ\s+KIỂM\s+TRA\b|ĐỀ\s+THI\b(?!\s*(?:CHÍNH\s+THỨC|gồm|có)\b)|KHẢO\s+SÁT\s+CHẤT\s+LƯỢNG|ĐÁNH\s+GIÁ\s+(?:GIỮA|CUỐI|ĐỊNH\s+K[ỲÌ])|TUYỂN\s+SINH\b|TỐT\s+NGHIỆP\b|CHỌN\s+HỌC\s+SINH\s+GIỎI|THI\s+(?:THỬ|CHỌN|HỌC\s+K[ỲÌ]|GIỮA|CUỐI|TUYỂN\s+SINH|TỐT\s+NGHIỆP)|NĂM\s+HỌC\b|KHÓA\s+NGÀY\b|NGÀY\s+THI\b|HỌC\s+K[ỲÌ]\b|Môn(?:\s+(?:thi|kiểm\s+tra|học))?\s*:|MÔN(?:\s+(?:THI|KIỂM\s+TRA|HỌC))?\s*:|Bài\s+thi\s*:|Thời\s+gian(?:\s+làm\s+bài)?\s*:|(?:\(?\s*)?không\s+kể\s+thời\s+gian\s+(?:phát|giao)\s+đề\s*\)?|[^,\n]{2,35},\s*ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4})/i;

const EXAM_CODE_LINE_RE =
  /^(?:[-*•●+]\s*)?(?:M[ãa]\s*đ[ềe](?:\s*thi)?(?:\s*[:\-–—])?\s*[A-Za-z0-9][A-Za-z0-9\-/._]{0,16})$/i;

const EXAM_CODE_INLINE_EXTRACT_RE =
  /\b(M[ãa]\s*đ[ềe](?:\s*thi)?(?:\s*[:\-–—])?\s*[A-Za-z0-9][A-Za-z0-9\-/._]{0,16})\b/i;

const STUDENT_INFO_LINE_RE =
  /^(?:Họ\s*(?:và\s*)?tên(?:\s+(?:thí\s+sinh|học\s+sinh))?\s*[:.]|Số\s+báo\s+danh\s*[:.]|SBD\s*[:.]|Lớp\s*[:.]|Phòng\s+thi\s*[:.])/i;

const BODY_STOP_RE =
  /^(?:PHẦN\s+(?:[IVX]+|\d+)|Câu\s+\d+[\s.:]|Bài\s+\d+[\s.:]|BÀI\s+\d+[\s.:]|I\.\s+(?:TRẮC\s+NGHIỆM|TỰ\s+LUẬN|ĐỌC\s+HIỂU|LÝ\s+THUYẾT|PHẦN)|A\.\s+|1\.\s+|\[CROP_FIG\b|<img\b|<table\b|Hướng\s+dẫn\s+chấm|ĐÁP\s+ÁN\s+VÀ\s+THANG\s+ĐIỂM|BẢNG\s+ĐÁP\s+ÁN)/i;

const DATA_TABLE_SIGNAL_RE =
  /\b(?:STT|TT|Mức\s+độ|Nhận\s+biết|Thông\s+hiểu|Vận\s+dụng|Nội\s+dung\s+kiến\s+thức|Yêu\s+cầu\s+cần\s+đạt|Đáp\s+án|Thang\s+điểm|Câu\s+1\b|Bài\s+1\b)\b/i;

const ORPHAN_DECORATION_RE = /^(?:[\*_~`|\-–—=•●·\s]+)$/;

const cleanInlineHeaderText = (raw: string): string => {
  let s = raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:strong|b|em|i|u|span|p|div|h[1-6])[^>]*>/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();

  // Strip heading hashes and accidental bullet markers on header lines
  s = s.replace(/^#{1,6}\s+/, '').trim();
  s = s.replace(/^[-*•●+]\s+(?=(?:M[ãa]\s*đ[ềe]|SỞ\s+|PHÒNG\s+|BỘ\s+|UBND|TRƯỜNG\s+|ĐỀ\s+|K[ỲÌ]\s+|KIỂM\s+TRA|Môn\b|Thời\s+gian|Họ\s+(?:và\s*)?tên|CỘNG\s+H[ÒO]A|Độc\s+lập|\(?(?:Gồm|Đề)))/i, '');

  // Strip wrapping or stray unmatched bold/italic markdown markers
  s = s.replace(/^\*{1,3}\s*/, '').replace(/\s*\*{1,3}$/, '');
  s = s.replace(/^_{1,2}\s*/, '').replace(/\s*_{1,2}$/, '');
  // Remove any leftover bare ** inside header text
  s = s.replace(/\*\*/g, '').replace(/\s{2,}/g, ' ').trim();
  return s;
};

const escapeHtmlText = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const formatLeftHeaderLineHtml = (line: string, index: number, totalLines: number): string => {
  const safe = escapeHtmlText(line);
  // "(Gồm có 04 trang)", "(Đề thi có 05 trang)" -> italic
  if (/^\(?\s*(?:Đề\s*(?:thi|kiểm\s*tra)?\s*)?(?:gồm(?:\s+có)?|có)\s*\d+\s*trang\s*\)?$/i.test(line)) {
    const withParens = line.startsWith('(') ? safe : `(${safe})`;
    return `<em>${withParens}</em>`;
  }
  // "Số: ..." -> regular
  if (/^Số\s*:/i.test(line)) {
    return safe;
  }
  // First line "SỞ GIÁO DỤC VÀ ĐÀO TẠO" when followed by a province/school line stays clean normal uppercase (official VN format)
  if (
    index === 0 &&
    totalLines >= 2 &&
    /^(?:BỘ\s+GIÁO\s+DỤC|SỞ\s+GIÁO\s+DỤC|PHÒNG\s+GIÁO\s+DỤC|UBND|U[ỶY]\s+BAN\s+NHÂN\s+DÂN)/i.test(line) &&
    !/\b(?:TỈNH|THÀNH\s+PHỐ|TP\.|QUẬN|HUYỆN|THỊ\s+XÃ)\b/i.test(line)
  ) {
    return safe;
  }
  return `<strong>${safe}</strong>`;
};

const formatRightHeaderLineHtml = (line: string): string => {
  const safe = escapeHtmlText(line);
  if (
    /^Thời\s+gian\b/i.test(line) ||
    /^\(?\s*không\s+kể\s+thời\s+gian/i.test(line) ||
    /,\s*ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}/i.test(line)
  ) {
    return `<em>${safe}</em>`;
  }
  if (/^Độc\s+lập\s*[-–—]\s*Tự\s+do\s*[-–—]\s*Hạnh\s+phúc$/i.test(line)) {
    return `<strong><u>${safe}</u></strong>`;
  }
  return `<strong>${safe}</strong>`;
};

const buildBorderlessExamHeaderHtml = (
  leftLines: string[],
  rightLines: string[],
  examCode: string | null,
  studentInfoLines: string[]
): string => {
  const leftHtml = leftLines
    .map((l, i) => formatLeftHeaderLineHtml(l, i, leftLines.length))
    .join('<br/>');
  const rightHtml = rightLines.map((l) => formatRightHeaderLineHtml(l)).join('<br/>');

  const rows: string[] = [
    `<tr>` +
      `<td style="text-align: center; border: none; width: 44%; vertical-align: top;">${leftHtml}</td>` +
      `<td style="text-align: center; border: none; width: 56%; vertical-align: top;">${rightHtml}</td>` +
      `</tr>`,
  ];

  if (examCode) {
    const cleanCode = escapeHtmlText(examCode.replace(/\s+/g, ' ').trim());
    rows.push(
      `<tr>` +
        `<td style="text-align: left; border: none; width: 44%; vertical-align: middle;"></td>` +
        `<td style="text-align: right; border: none; width: 56%; vertical-align: middle; padding-top: 4px;">` +
        `<span style="display: inline-block; border: 1px solid #0f172a; padding: 2px 10px;"><strong>${cleanCode}</strong></span>` +
        `</td>` +
        `</tr>`
    );
  }

  if (studentInfoLines.length > 0) {
    const studentHtml = studentInfoLines.map((l) => escapeHtmlText(l)).join('<br/>');
    rows.push(
      `<tr>` +
        `<td colspan="2" style="text-align: left; border: none; vertical-align: top; padding-top: 6px;">${studentHtml}</td>` +
        `</tr>`
    );
  }

  return (
    `<table class="borderless" style="width: 100%; border: none;">` +
    `<colgroup><col style="width: 44%;" /><col style="width: 56%;" /></colgroup>` +
    `<tbody>${rows.join('')}</tbody>` +
    `</table>`
  );
};

interface ConsumedTrailingMeta {
  examCode: string | null;
  studentInfoLines: string[];
  restText: string;
}

/**
 * Consume optional Mã đề, Họ và tên/SBD, and stray orphan `**` lines immediately following an existing header table.
 */
const consumeTrailingHeaderMeta = (afterTable: string): ConsumedTrailingMeta => {
  const lines = afterTable.split('\n');
  let examCode: string | null = null;
  const studentInfoLines: string[] = [];
  let idx = 0;

  while (idx < lines.length && idx < 12) {
    const raw = lines[idx];
    const trimmed = raw.trim();
    if (!trimmed) {
      idx++;
      continue;
    }
    if (ORPHAN_DECORATION_RE.test(trimmed)) {
      idx++;
      continue;
    }
    const cleaned = cleanInlineHeaderText(trimmed);
    if (!cleaned || ORPHAN_DECORATION_RE.test(cleaned)) {
      idx++;
      continue;
    }
    if (BODY_STOP_RE.test(cleaned)) {
      break;
    }
    if (!examCode && EXAM_CODE_LINE_RE.test(cleaned)) {
      examCode = cleaned.replace(/^[-*•●+]\s*/, '').trim();
      idx++;
      continue;
    }
    if (STUDENT_INFO_LINE_RE.test(cleaned) && studentInfoLines.length < 3) {
      // Check if Mã đề is appended on the same line as student info
      let studentLine = cleaned;
      if (!examCode) {
        const inlineCode = studentLine.match(EXAM_CODE_INLINE_EXTRACT_RE);
        if (inlineCode && inlineCode.index !== undefined && inlineCode.index > 8) {
          examCode = inlineCode[1].trim();
          studentLine = studentLine
            .slice(0, inlineCode.index)
            .replace(/[\s|–—-]+$/, '')
            .trim();
        }
      }
      if (studentLine) studentInfoLines.push(studentLine);
      idx++;
      continue;
    }
    break;
  }

  return {
    examCode,
    studentInfoLines,
    restText: lines.slice(idx).join('\n').trimStart(),
  };
};

const splitTableCellsFromHtml = (tableHtml: string): string[][] => {
  const rows: string[][] = [];
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let trM: RegExpExecArray | null;
  while ((trM = trRe.exec(tableHtml)) !== null) {
    const cells: string[] = [];
    const cellRe = /<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
    let cM: RegExpExecArray | null;
    while ((cM = cellRe.exec(trM[1])) !== null) {
      cells.push(cM[1]);
    }
    if (cells.length > 0) rows.push(cells);
  }
  return rows;
};

const extractLinesFromCellHtml = (cellHtml: string): string[] => {
  const split = cellHtml
    .replace(/<\/(?:p|div|li|h[1-6])>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .split('\n');
  const out: string[] = [];
  for (const part of split) {
    const cleaned = cleanInlineHeaderText(part);
    if (cleaned && !ORPHAN_DECORATION_RE.test(cleaned)) {
      out.push(cleaned);
    }
  }
  return out;
};

/**
 * Classify a flat sequence of candidate header lines (with optional `|` partial splits)
 * into balanced Left column, Right column, Exam Code, and Student Info.
 */
const classifyHeaderLines = (
  rawLines: string[]
): {
  leftLines: string[];
  rightLines: string[];
  examCode: string | null;
  studentInfoLines: string[];
} | null => {
  const leftLines: string[] = [];
  const rightLines: string[] = [];
  let examCode: string | null = null;
  const studentInfoLines: string[] = [];

  let seenRightColumn = false;

  const pushClassifiedSegment = (seg: string, sideHint?: 'left' | 'right') => {
    const cleaned = cleanInlineHeaderText(seg);
    if (!cleaned || ORPHAN_DECORATION_RE.test(cleaned)) return;

    if (!examCode && EXAM_CODE_LINE_RE.test(cleaned)) {
      examCode = cleaned.replace(/^[-*•●+]\s*/, '').trim();
      return;
    }

    if (STUDENT_INFO_LINE_RE.test(cleaned)) {
      let lineText = cleaned;
      if (!examCode) {
        const inlineCode = lineText.match(EXAM_CODE_INLINE_EXTRACT_RE);
        if (inlineCode && inlineCode.index !== undefined && inlineCode.index > 8) {
          examCode = inlineCode[1].trim();
          lineText = lineText
            .slice(0, inlineCode.index)
            .replace(/[\s|–—-]+$/, '')
            .trim();
        }
      }
      if (lineText) studentInfoLines.push(lineText);
      return;
    }

    // Check if an inline Mã đề is glued to the end of a non-student line (e.g. "Thời gian: 90 phút - Mã đề 0101")
    let text = cleaned;
    if (!examCode) {
      const m = text.match(/^(.*?)\s*[-–—|]?\s*(M[ãa]\s*đ[ềe](?:\s*thi)?(?:\s*[:\-–—])?\s*[A-Za-z0-9][A-Za-z0-9\-/._]{0,16})$/i);
      if (m && m[1].trim().length >= 4) {
        text = m[1].replace(/[\s|–—-]+$/, '').trim();
        examCode = m[2].trim();
      }
    }

    if (sideHint === 'left') {
      leftLines.push(text);
      return;
    }
    if (sideHint === 'right') {
      seenRightColumn = true;
      rightLines.push(text);
      return;
    }

    // Explicit Right vs Left classification
    const isStrongLeft = LEFT_STRONG_RE.test(text);
    const isStrongRight = RIGHT_STRONG_RE.test(text);
    const isGeoSubline = LEFT_GEO_SUBLINE_RE.test(text);

    if (isStrongLeft && !isStrongRight) {
      leftLines.push(text);
    } else if (isStrongRight && !isStrongLeft) {
      seenRightColumn = true;
      rightLines.push(text);
    } else if (isGeoSubline && !seenRightColumn) {
      leftLines.push(text);
    } else if (seenRightColumn) {
      rightLines.push(text);
    } else if (leftLines.length > 0 && text.length <= 45) {
      // Short continuation directly under SỞ GIÁO DỤC / TRƯỜNG (e.g. province or school name)
      leftLines.push(text);
    } else {
      rightLines.push(text);
    }
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed || ORPHAN_DECORATION_RE.test(trimmed)) continue;

    // Split broken/partial pipe line like "(Gồm có 04 trang) | KIỂM TRA CUỐI HỌC KỲ I NĂM HỌC 2026 - 2027"
    // Only split outside LaTeX math ($...$) and when there is a single middle pipe separating 2 real segments
    if (!trimmed.includes('$') && trimmed.includes('|')) {
      const strippedPipes = trimmed.replace(/^\|+/, '').replace(/\|+$/, '');
      const parts = strippedPipes
        .split('|')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
      if (parts.length === 2) {
        const leftCandidate = cleanInlineHeaderText(parts[0]);
        const rightCandidate = cleanInlineHeaderText(parts[1]);
        const leftLooksRight = RIGHT_STRONG_RE.test(leftCandidate) && !LEFT_STRONG_RE.test(leftCandidate);
        const rightLooksLeft = LEFT_STRONG_RE.test(rightCandidate) && !RIGHT_STRONG_RE.test(rightCandidate);
        if (leftLooksRight && rightLooksLeft) {
          pushClassifiedSegment(rightCandidate, 'left');
          pushClassifiedSegment(leftCandidate, 'right');
        } else {
          pushClassifiedSegment(parts[0], 'left');
          pushClassifiedSegment(parts[1], 'right');
        }
        continue;
      }
    }

    pushClassifiedSegment(trimmed);
  }

  // Require BOTH sides to have real header content AND genuine Vietnamese exam/official signals
  if (leftLines.length === 0 || rightLines.length === 0) return null;
  const hasLeftSignal = leftLines.some((l) => LEFT_STRONG_RE.test(l) || LEFT_GEO_SUBLINE_RE.test(l));
  const hasRightSignal = rightLines.some((l) => RIGHT_STRONG_RE.test(l));
  if (!hasLeftSignal || !hasRightSignal) return null;

  return { leftLines, rightLines, examCode, studentInfoLines };
};

/**
 * Normalize the top-of-page exam header for a single page chunk.
 */
const normalizeSinglePageExamHeader = (pageText: string): string => {
  const trimmedStart = pageText.trimStart();
  if (!trimmedStart) return pageText;

  // -------------------------------------------------------------------------
  // Case A: Page starts with an existing HTML <table>...</table>
  // -------------------------------------------------------------------------
  const leadingHtmlTableMatch = trimmedStart.match(/^<table\b[\s\S]*?<\/table>/i);
  if (leadingHtmlTableMatch) {
    const tableHtml = leadingHtmlTableMatch[0];
    const afterTable = trimmedStart.slice(tableHtml.length);
    const parsedRows = splitTableCellsFromHtml(tableHtml);
    const maxCols = parsedRows.reduce((m, r) => Math.max(m, r.length), 0);
    const plainTableText = tableHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    const isLikelyExamHeaderTable =
      maxCols >= 1 &&
      maxCols <= 2 &&
      parsedRows.length <= 6 &&
      !DATA_TABLE_SIGNAL_RE.test(plainTableText) &&
      (LEFT_STRONG_RE.test(plainTableText) || /\b(?:SỞ\s+GIÁO\s+DỤC|PHÒNG\s+GIÁO\s+DỤC|BỘ\s+GIÁO\s+DỤC|TRƯỜNG\s+|UBND\b|ĐỀ\s+CHÍNH\s+THỨC)\b/i.test(plainTableText)) &&
      /\b(?:KIỂM\s+TRA|K[ỲÌ]\s+THI|ĐỀ\s+THI|ĐỀ\s+KIỂM\s+TRA|Môn|Thời\s+gian|NĂM\s+HỌC|CỘNG\s+H[ÒO]A)\b/i.test(plainTableText);

    if (isLikelyExamHeaderTable) {
      let leftLines: string[] = [];
      let rightLines: string[] = [];
      let examCode: string | null = null;
      const studentInfoLines: string[] = [];

      if (maxCols === 1) {
        // OCR stuffed the entire header into a single column -> split intelligently
        const allLines = parsedRows.flatMap((r) => r.flatMap(extractLinesFromCellHtml));
        const classified = classifyHeaderLines(allLines);
        if (classified) {
          leftLines = classified.leftLines;
          rightLines = classified.rightLines;
          examCode = classified.examCode;
          studentInfoLines.push(...classified.studentInfoLines);
        }
      } else {
        // 2-column HTML header table: normalize alignment, widths, borderless styling, and absorb Mã đề
        for (const row of parsedRows) {
          if (row.length === 2) {
            const c0Lines = extractLinesFromCellHtml(row[0]);
            const c1Lines = extractLinesFromCellHtml(row[1]);
            for (const l of c0Lines) {
              if (!examCode && EXAM_CODE_LINE_RE.test(l)) {
                examCode = l.replace(/^[-*•●+]\s*/, '').trim();
              } else if (STUDENT_INFO_LINE_RE.test(l)) {
                studentInfoLines.push(l);
              } else {
                leftLines.push(l);
              }
            }
            for (const l of c1Lines) {
              if (!examCode && EXAM_CODE_LINE_RE.test(l)) {
                examCode = l.replace(/^[-*•●+]\s*/, '').trim();
              } else if (STUDENT_INFO_LINE_RE.test(l)) {
                studentInfoLines.push(l);
              } else {
                rightLines.push(l);
              }
            }
          } else if (row.length === 1) {
            const singleLines = extractLinesFromCellHtml(row[0]);
            for (const l of singleLines) {
              if (!examCode && EXAM_CODE_LINE_RE.test(l)) {
                examCode = l.replace(/^[-*•●+]\s*/, '').trim();
              } else if (STUDENT_INFO_LINE_RE.test(l)) {
                studentInfoLines.push(l);
              }
            }
          }
        }
        // If one column ended up empty (all content dumped in column 0 or 1), re-classify!
        if (leftLines.length === 0 || rightLines.length === 0) {
          const allLines = [...leftLines, ...rightLines];
          const classified = classifyHeaderLines(allLines);
          if (classified) {
            leftLines = classified.leftLines;
            rightLines = classified.rightLines;
            if (!examCode && classified.examCode) examCode = classified.examCode;
            if (classified.studentInfoLines.length > 0) studentInfoLines.push(...classified.studentInfoLines);
          }
        }
      }

      if (leftLines.length > 0 && rightLines.length > 0) {
        const trailing = consumeTrailingHeaderMeta(afterTable);
        if (!examCode && trailing.examCode) examCode = trailing.examCode;
        if (trailing.studentInfoLines.length > 0) {
          studentInfoLines.push(...trailing.studentInfoLines);
        }
        const rebuiltTable = buildBorderlessExamHeaderHtml(leftLines, rightLines, examCode, studentInfoLines);
        return trailing.restText ? `${rebuiltTable}\n\n${trailing.restText}` : rebuiltTable;
      }
    }
    return pageText;
  }

  // -------------------------------------------------------------------------
  // Case B: Page starts with a 2-column Markdown pipe table (`| ... | ... |`)
  // -------------------------------------------------------------------------
  const lines = trimmedStart.split('\n');
  if (lines.length >= 2 && /^\s*\|.*\|\s*$/.test(lines[0])) {
    let mdEnd = 0;
    while (mdEnd < lines.length && /^\s*\|.*\|\s*$/.test(lines[mdEnd])) {
      mdEnd++;
    }
    const mdRows = lines.slice(0, mdEnd);
    const leftLines: string[] = [];
    const rightLines: string[] = [];
    let examCode: string | null = null;
    const studentInfoLines: string[] = [];
    let validTwoCol = true;

    for (const row of mdRows) {
      const inner = row.trim().replace(/^\|/, '').replace(/\|$/, '');
      const cells = inner.split('|').map((c) => c.trim());
      if (cells.length !== 2) {
        validTwoCol = false;
        break;
      }
      // Skip separator line like `:---: | :---:`
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      for (const l of extractLinesFromCellHtml(cells[0])) {
        if (!examCode && EXAM_CODE_LINE_RE.test(l)) examCode = l.replace(/^[-*•●+]\s*/, '').trim();
        else if (STUDENT_INFO_LINE_RE.test(l)) studentInfoLines.push(l);
        else leftLines.push(l);
      }
      for (const l of extractLinesFromCellHtml(cells[1])) {
        if (!examCode && EXAM_CODE_LINE_RE.test(l)) examCode = l.replace(/^[-*•●+]\s*/, '').trim();
        else if (STUDENT_INFO_LINE_RE.test(l)) studentInfoLines.push(l);
        else rightLines.push(l);
      }
    }

    const combinedText = [...leftLines, ...rightLines].join(' ');
    if (
      validTwoCol &&
      leftLines.length > 0 &&
      rightLines.length > 0 &&
      !DATA_TABLE_SIGNAL_RE.test(combinedText) &&
      (leftLines.some((l) => LEFT_STRONG_RE.test(l) || LEFT_GEO_SUBLINE_RE.test(l)) &&
        rightLines.some((l) => RIGHT_STRONG_RE.test(l)))
    ) {
      const afterMdTable = lines.slice(mdEnd).join('\n');
      const trailing = consumeTrailingHeaderMeta(afterMdTable);
      if (!examCode && trailing.examCode) examCode = trailing.examCode;
      if (trailing.studentInfoLines.length > 0) studentInfoLines.push(...trailing.studentInfoLines);
      const rebuiltTable = buildBorderlessExamHeaderHtml(leftLines, rightLines, examCode, studentInfoLines);
      return trailing.restText ? `${rebuiltTable}\n\n${trailing.restText}` : rebuiltTable;
    }
  }

  // -------------------------------------------------------------------------
  // Case C: Plain stacked / partial-pipe exam header at top of page
  // -------------------------------------------------------------------------
  // Quick gate: first non-empty line must look like the start of a Vietnamese exam/official header
  const firstCleaned = cleanInlineHeaderText(lines[0] || '');
  const firstLeftPart = firstCleaned.includes('|') ? firstCleaned.split('|')[0].trim() : firstCleaned;
  if (!LEFT_STRONG_RE.test(firstLeftPart) && !LEFT_GEO_SUBLINE_RE.test(firstLeftPart)) {
    return pageText;
  }

  const candidateLines: string[] = [];
  let scanIdx = 0;
  let nonEmptyCount = 0;
  let consumedStudentLine = false;
  let consumedExamCode = false;

  while (scanIdx < lines.length && nonEmptyCount < 16) {
    const raw = lines[scanIdx];
    const trimmed = raw.trim();

    if (!trimmed) {
      scanIdx++;
      continue;
    }

    if (ORPHAN_DECORATION_RE.test(trimmed)) {
      candidateLines.push(trimmed);
      scanIdx++;
      continue;
    }

    const cleaned = cleanInlineHeaderText(trimmed);
    if (!cleaned || ORPHAN_DECORATION_RE.test(cleaned)) {
      scanIdx++;
      continue;
    }

    // Stop immediately before body content (PHẦN I, Câu 1., Bài 1., [CROP_FIG], <table>, etc.)
    if (BODY_STOP_RE.test(cleaned)) {
      break;
    }

    // Never swallow long prose sentences (exam header lines are short & structured)
    if (cleaned.length > 130 && !cleaned.includes('|') && !STUDENT_INFO_LINE_RE.test(cleaned)) {
      break;
    }

    // Check if this line belongs to header metadata
    const isPipeSplit = !trimmed.includes('$') && trimmed.includes('|');
    const isExamCode = EXAM_CODE_LINE_RE.test(cleaned);
    const isStudent = STUDENT_INFO_LINE_RE.test(cleaned);
    const isHeaderLine =
      isPipeSplit ||
      isExamCode ||
      isStudent ||
      LEFT_STRONG_RE.test(cleaned) ||
      LEFT_GEO_SUBLINE_RE.test(cleaned) ||
      RIGHT_STRONG_RE.test(cleaned) ||
      // Short uppercase/title continuation line while still inside the header
      (!consumedStudentLine && !consumedExamCode && nonEmptyCount < 8 && cleaned.length <= 65 && !/[?!]$/.test(cleaned));

    if (!isHeaderLine) {
      break;
    }

    if (isExamCode) consumedExamCode = true;
    if (isStudent) consumedStudentLine = true;

    candidateLines.push(trimmed);
    nonEmptyCount++;
    scanIdx++;
  }

  // Also absorb any trailing orphan `**` / `---` right after the header block
  while (scanIdx < lines.length) {
    const t = lines[scanIdx].trim();
    if (!t || ORPHAN_DECORATION_RE.test(t)) {
      scanIdx++;
      continue;
    }
    break;
  }

  const classified = classifyHeaderLines(candidateLines);
  if (!classified) {
    return pageText;
  }

  const rebuiltHeader = buildBorderlessExamHeaderHtml(
    classified.leftLines,
    classified.rightLines,
    classified.examCode,
    classified.studentInfoLines
  );
  const restText = lines.slice(scanIdx).join('\n').trimStart();
  return restText ? `${rebuiltHeader}\n\n${restText}` : rebuiltHeader;
};

/**
 * Normalize Vietnamese 2-column exam headers at the start of a document (and at the start of
 * any sub-page following `--- [Hết Trang X / Sang Trang Y] ---` in multi-page single-shot output).
 */
export const normalizePdfExamHeaders = (rawText: string): string => {
  if (!rawText || !rawText.trim()) return rawText;

  const pageSepRe = /(^[ \t]*---[ \t]*\[Hết Trang \d+\s*\/\s*Sang Trang \d+\][ \t]*---[ \t]*$)/gm;
  if (!pageSepRe.test(rawText)) {
    return normalizeSinglePageExamHeader(rawText);
  }

  const parts = rawText.split(pageSepRe);
  return parts
    .map((part, idx) => (idx % 2 === 1 ? part : normalizeSinglePageExamHeader(part)))
    .join('');
};
