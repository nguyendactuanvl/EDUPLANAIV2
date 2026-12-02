export type MatrixPartType = 'mc' | 'tf' | 'sa' | 'essay';
export type CognitiveLevelVN = 'Nhận biết' | 'Thông hiểu' | 'Vận dụng' | 'Vận dụng cao';

export interface MatrixSlotSpec {
  slotIndex: number;
  part: MatrixPartType;
  partNumber: number;
  topic: string;
  subtopic: string;
  level: CognitiveLevelVN;
  questionTypeDesc: string;
  tfSubLevels?: CognitiveLevelVN[];
  points?: number;
  isRealWorld?: boolean;
  requiresVisual?: boolean;
}

export interface ExtractedMatrixBlueprint {
  examName?: string;
  subject?: string;
  grade?: string;
  duration?: number;
  counts: {
    mc: number;
    tf: number;
    sa: number;
    essay: number;
  };
  levelCounts: {
    nb: number;
    th: number;
    vd: number;
    vdc: number;
  };
  topics: string[];
  notes?: string;
  slots: MatrixSlotSpec[];
}

export function normalizeCognitiveLevel(raw?: string): CognitiveLevelVN {
  const s = String(raw || '').toLowerCase().trim();
  if (!s) return 'Nhận biết';
  if (s.includes('cao') || s === 'vdc' || s.includes('vd cao') || s.includes('mức 4')) {
    return 'Vận dụng cao';
  }
  if (s.includes('dụng') || s === 'vd' || s.includes('vận') || s.includes('mức 3')) {
    return 'Vận dụng';
  }
  if (s.includes('hiểu') || s === 'th' || s.includes('mức 2')) {
    return 'Thông hiểu';
  }
  return 'Nhận biết';
}

export function normalizeQuestionPart(raw?: string): MatrixPartType {
  const s = String(raw || '').toLowerCase().trim();
  if (
    s === 'tf' ||
    s === 'true_false' ||
    s === 'true-false' ||
    s.includes('đúng/sai') ||
    s.includes('đúng - sai') ||
    s.includes('đúng sai') ||
    s === 'đ/s' ||
    s === 'đ-s' ||
    s === 'ds' ||
    s === 'phần ii' ||
    s === 'phan ii' ||
    s === '2'
  ) {
    return 'tf';
  }
  if (
    s === 'sa' ||
    s === 'short_answer' ||
    s === 'short-answer' ||
    s === 'tln' ||
    s.includes('trả lời ngắn') ||
    s.includes('điền số') ||
    s.includes('điền khuyết') ||
    s === 'phần iii' ||
    s === 'phan iii' ||
    s === '3'
  ) {
    return 'sa';
  }
  if (
    s === 'essay' ||
    s === 'tl' ||
    s.includes('tự luận') ||
    s === 'tu_luan' ||
    s === 'phần iv' ||
    s === 'phan iv' ||
    s === '4'
  ) {
    return 'essay';
  }
  return 'mc';
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function extractTextFromWordXmlNode(xmlFragment: string): string {
  // Replace tabs and line breaks with readable separators
  const withBreaks = xmlFragment
    .replace(/<w:br[^>]*\/>/g, ' ; ')
    .replace(/<w:tab[^>]*\/>/g, ' ')
    .replace(/<w:cr[^>]*\/>/g, ' ; ');

  // Extract both regular Word text (<w:t>) and OMML math text (<m:t>) in document order
  const tokenRegex = /<(?:w:t|m:t)(?:\s[^>]*)?>([\s\S]*?)<\/(?:w:t|m:t)>/g;
  const parts: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(withBreaks)) !== null) {
    parts.push(decodeXmlEntities(match[1]));
  }
  return parts.join('').replace(/\s+/g, ' ').trim();
}

function extractParagraphsFromXml(xmlFragment: string): string {
  const pRegex = /<w:p\b[^>]*>[\s\S]*?<\/w:p>/g;
  const lines: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = pRegex.exec(xmlFragment)) !== null) {
    const line = extractTextFromWordXmlNode(match[0]);
    if (line) lines.push(line);
  }
  return lines.join(' / ');
}

/**
 * Trích xuất cấu trúc đầy đủ (Đoạn văn + Bảng biểu giữ nguyên cột/hàng/ô gộp + Công thức OMML)
 * từ tệp Word (.docx) bằng JSZip. Hoạt động đồng nhất trên cả Browser và Node.js.
 */
export async function extractStructuredDocxFromArrayBuffer(
  data: ArrayBuffer | Uint8Array
): Promise<string> {
  const jszipModule: any = await import('jszip');
  const JSZip = jszipModule?.default || jszipModule;
  const zip = await JSZip.loadAsync(data);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Không tìm thấy word/document.xml trong tệp .docx');
  }
  const xml = await docFile.async('string');

  const bodyMatch = xml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;

  // Walk top-level <w:p> and <w:tbl> blocks in exact order (handling nested tables cleanly)
  const outputBlocks: string[] = [];
  let pos = 0;
  let tableIndex = 0;

  while (pos < bodyXml.length) {
    const nextP = bodyXml.indexOf('<w:p', pos);
    const nextTbl = bodyXml.indexOf('<w:tbl', pos);

    const hasP = nextP !== -1 && (bodyXml[nextP + 4] === '>' || bodyXml[nextP + 4] === ' ' || bodyXml[nextP + 4] === '/');
    const hasTbl = nextTbl !== -1 && (bodyXml[nextTbl + 6] === '>' || bodyXml[nextTbl + 6] === ' ' || bodyXml[nextTbl + 6] === '/');

    if (!hasP && !hasTbl) break;

    if (hasTbl && (!hasP || nextTbl < nextP)) {
      // Find matching </w:tbl> accounting for nested <w:tbl>
      let depth = 0;
      let cursor = nextTbl;
      let endPos = -1;
      const tblTagRe = /<\/?w:tbl(?:\s|>|\/)/g;
      tblTagRe.lastIndex = nextTbl;
      let m: RegExpExecArray | null;
      while ((m = tblTagRe.exec(bodyXml)) !== null) {
        if (m[0].startsWith('</w:tbl')) {
          depth--;
          if (depth === 0) {
            const closeEnd = bodyXml.indexOf('>', m.index);
            endPos = closeEnd !== -1 ? closeEnd + 1 : m.index + m[0].length;
            break;
          }
        } else {
          depth++;
        }
        cursor = m.index + m[0].length;
      }
      if (endPos === -1) {
        pos = cursor + 1;
        continue;
      }

      const tblXml = bodyXml.slice(nextTbl, endPos);
      tableIndex++;
      const rowsXml = tblXml.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g) || [];
      const tableLines: string[] = [`\n[BẢNG ${tableIndex} TRONG MA TRẬN / BẢN ĐẶC TẢ]`];

      // Track vertical merges by column index so merged topic/subtopic labels stay explicit on every row
      const prevRowValues: string[] = [];

      rowsXml.forEach((rowXml, rIdx) => {
        const cellsXml = rowXml.match(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g) || [];
        const rowCells: string[] = [];
        let colCursor = 0;

        cellsXml.forEach((cellXml) => {
          const spanMatch = cellXml.match(/<w:gridSpan\b[^>]*w:val="(\d+)"/);
          const colSpan = spanMatch ? Math.max(1, parseInt(spanMatch[1], 10)) : 1;

          const vMergeMatch = cellXml.match(/<w:vMerge\b([^>]*)\/?>/);
          const isVMergeContinue =
            Boolean(vMergeMatch) && !String(vMergeMatch?.[1] || '').includes('restart');

          let cellText = extractParagraphsFromXml(cellXml).replace(/\|/g, '/').trim();
          if (isVMergeContinue && !cellText && prevRowValues[colCursor]) {
            cellText = `^(${prevRowValues[colCursor]})`;
          } else if (cellText) {
            prevRowValues[colCursor] = cellText;
          }

          if (colSpan > 1) {
            rowCells.push(`${cellText || '-'} [gộp ${colSpan} cột]`);
          } else {
            rowCells.push(cellText || '-');
          }
          colCursor += colSpan;
        });

        if (rowCells.some((c) => c !== '-')) {
          tableLines.push(`| Hàng ${rIdx + 1} | ${rowCells.join(' | ')} |`);
        }
      });

      outputBlocks.push(tableLines.join('\n'));
      pos = endPos;
    } else if (hasP) {
      const closeIdx = bodyXml.indexOf('</w:p>', nextP);
      const selfCloseIdx = bodyXml.indexOf('/>', nextP);
      const tagEndIdx = bodyXml.indexOf('>', nextP);

      if (selfCloseIdx !== -1 && selfCloseIdx < tagEndIdx + 1 && (closeIdx === -1 || selfCloseIdx < closeIdx)) {
        pos = selfCloseIdx + 2;
        continue;
      }
      if (closeIdx === -1) {
        pos = nextP + 4;
        continue;
      }
      const pXml = bodyXml.slice(nextP, closeIdx + 6);
      const pText = extractTextFromWordXmlNode(pXml);
      if (pText) {
        outputBlocks.push(pText);
      }
      pos = closeIdx + 6;
    } else {
      pos += 1;
    }
  }

  return outputBlocks.join('\n').trim();
}

/**
 * Bước 1 (Bóc tách Ma trận): Tạo prompt yêu cầu AI đọc & trích xuất chính xác 100%
 * toàn bộ Ma trận & Bản đặc tả từ file giáo viên tải lên thành cấu trúc slot-by-slot JSON.
 */
export function buildMatrixExtractionPrompt(params: {
  fallbackSubject?: string;
  fallbackGrade?: string;
  fallbackDuration?: string | number;
  matrixText?: string;
  teacherExtraNotes?: string;
  fileName?: string;
}): string {
  const {
    fallbackSubject = 'Toán',
    fallbackGrade = '12',
    fallbackDuration = '90',
    matrixText = '',
    teacherExtraNotes = '',
    fileName = ''
  } = params;

  return `Bạn là chuyên gia khảo thí hàng đầu của Bộ Giáo dục và Đào tạo Việt Nam (chương trình GDPT 2018).
NHIỆM VỤ BẮT BUỘC (BƯỚC 1 - TRÍCH XUẤT CHÍNH XÁC 100% MA TRẬN & BẢN ĐẶC TẢ):
Hãy đọc thật kỹ, tỉ mỉ từng dòng, từng cột, từng ô gộp, từng ghi chú trong TỆP MA TRẬN / BẢN ĐẶC TẢ được đính kèm${fileName ? ` (${fileName})` : ''} và trích xuất thành JSON Blueprint chuẩn xác tuyệt đối 100%.

${matrixText ? `DỮ LIỆU MA TRẬN / BẢN ĐẶC TẢ ĐÃ TRÍCH XUẤT TỪ TỆP:\n${matrixText.substring(0, 55000)}\n` : ''}
${teacherExtraNotes ? `GHI CHÚ THÊM CỦA GIÁO VIÊN (nếu có):\n${teacherExtraNotes}\n` : ''}

QUY TẮC VÀNG KHI ĐỌC MA TRẬN ĐỂ KHÔNG SAI LỆCH DÙ CHỈ 1 CÂU HAY 1 MỨC ĐỘ:
1. TỰ ĐỘNG NHẬN DIỆN THÔNG TIN CHUNG TỪ TIÊU ĐỀ MA TRẬN (nếu có):
   - "examName": Tên đề kiểm tra ghi trong ma trận (VD: "ĐỀ KIỂM TRA GIỮA HỌC KÌ I MÔN TOÁN 11").
   - "subject": Tên môn học thực tế trong ma trận (mặc định nếu không ghi: "${fallbackSubject}").
   - "grade": Khối lớp thực tế trong ma trận (chỉ lấy số lớp như "10", "11", "12", mặc định nếu không ghi: "${fallbackGrade}").
   - "duration": Thời gian làm bài tính bằng phút (số nguyên, mặc định nếu không ghi: ${fallbackDuration}).
2. PHÂN BIỆT CHÍNH XÁC 4 PHẦN CẤU TRÚC & SỐ CÂU TỪNG PHẦN:
   - "mc" (Phần I - Trắc nghiệm nhiều phương án lựa chọn / TNKQ 4 lựa chọn / Nhiều lựa chọn): Đếm ĐÚNG tổng số câu có trong ma trận. Nếu cột này = 0 hoặc không có -> counts.mc = 0.
   - "tf" (Phần II - Trắc nghiệm Đúng - Sai / Đúng/Sai):
     * CỰC KỲ QUAN TRỌNG: Trong ma trận chuẩn GDPT 2018 (khung 19 cột), phần Đúng/Sai thường ghi số LỆNH HỎI (mỗi câu Đúng/Sai lớn gồm 4 ý a, b, c, d = 4 lệnh hỏi) hoặc ghi ký hiệu như "II.1a, II.1b, II.1c, II.1d" / "C1a, C1b, C1c, C1d" / "0,25đ x 4 = 1đ" / "2 câu (8 lệnh)".
     * BẮT BUỘC quy đổi về SỐ CÂU LỚN cho counts.tf (mỗi câu lớn = 4 ý a, b, c, d; ví dụ 8 lệnh hỏi = 2 câu tf, 16 lệnh hỏi = 4 câu tf, 4 lệnh hỏi = 1 câu tf; nếu ma trận ghi rõ số câu như "2 câu" hoặc "4 câu" thì lấy đúng số câu đó!).
     * Với mỗi slot "tf", hãy ghi rõ mảng "tfSubLevels" gồm 4 mức độ nhận thức cho 4 ý a), b), c), d) bám sát đúng phân bổ Biết / Hiểu / Vận dụng trong ma trận (VD: ["Nhận biết", "Nhận biết", "Thông hiểu", "Vận dụng"]).
   - "sa" (Phần III - Trắc nghiệm Trả lời ngắn / Điền số / TLN): Đếm ĐÚNG tổng số câu trong ma trận. Nếu không có -> counts.sa = 0.
   - "essay" (Phần IV - Tự luận / TL): Đếm ĐÚNG tổng số câu trong ma trận. Nếu không có -> counts.essay = 0.
   * TUYỆT ĐỐI KHÔNG tự thêm câu vào phần có số lượng = 0 trong ma trận!
3. TRÍCH XUẤT CHÍNH XÁC TỪNG SLOT CÂU HỎI ("slots"):
   - Liệt kê ĐẦY ĐỦ 100% TỪNG CÂU HỎI từ câu 1 đến câu cuối của mỗi phần (KHÔNG gộp, KHÔNG rút gọn!).
   - Sắp xếp theo thứ tự: Toàn bộ câu Phần I ("mc", partNumber = 1..mc) -> Toàn bộ câu Phần II ("tf", partNumber = 1..tf) -> Toàn bộ câu Phần III ("sa", partNumber = 1..sa) -> Toàn bộ câu Phần IV ("essay", partNumber = 1..essay).
   - Mỗi slot BẮT BUỘC ghi chính xác:
     + "slotIndex": số thứ tự tăng dần 1..N
     + "part": "mc" | "tf" | "sa" | "essay"
     + "partNumber": số thứ tự bắt đầu từ 1 TRONG TỪNG PHẦN (VD: Phần I: 1..12; Phần II: 1..2; Phần III: 1..4; Phần IV: 1..3)
     + "topic": Đúng tên Chương / Chủ đề trong ma trận
     + "subtopic": Đúng tên Nội dung / Đơn vị kiến thức trong ma trận
     + "level": Đúng mức độ nhận thức ("Nhận biết" | "Thông hiểu" | "Vận dụng" | "Vận dụng cao") tại đúng ô đó trong ma trận!
     + "questionTypeDesc": Mô tả cụ thể DẠNG BÀI / YÊU CẦU CẦN ĐẠT ghi trong Ma trận & Bản đặc tả cho câu này (VD: "Nhận biết tập xác định của hàm số mũ", "Giải bài toán thực tiễn tối ưu diện tích bằng ứng dụng đạo hàm", "Đọc bảng biến thiên tìm cực trị"). Nếu bản đặc tả có mô tả chi tiết cho ô đó, trích xuất ĐẦY ĐỦ yêu cầu cần đạt đó!
     + "tfSubLevels": (chỉ bắt buộc với part="tf") mảng 4 phần tử mức độ của ý a, b, c, d.
     + "points": điểm của câu đó nếu ma trận có ghi (số thập phân, VD: 0.25, 0.5, 1.0, 1.5).
     + "isRealWorld": true nếu bản đặc tả/ma trận yêu cầu bài toán thực tế/vận dụng thực tiễn cho câu này, ngược lại false.
     + "requiresVisual": true nếu ma trận/bản đặc tả ghi rõ cần đồ thị, bảng biến thiên hoặc hình vẽ, ngược lại false.
4. KIỂM TRA CHÉO TỔNG SỐ CÂU:
   - Tổng số slot có part="mc" PHẢI BẰNG counts.mc.
   - Tổng số slot có part="tf" PHẢI BẰNG counts.tf.
   - Tổng số slot có part="sa" PHẢI BẰNG counts.sa.
   - Tổng số slot có part="essay" PHẢI BẰNG counts.essay.
   - Tổng số slot ở mỗi mức độ Nhận biết / Thông hiểu / Vận dụng / Vận dụng cao PHẢI KHỚP 100% với dòng Tổng cộng của ma trận!

TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON HỢP LỆ THEO MẪU:
{
  "examName": "ĐỀ KIỂM TRA ...",
  "subject": "Toán",
  "grade": "11",
  "duration": 90,
  "counts": { "mc": 12, "tf": 2, "sa": 4, "essay": 3 },
  "levelCounts": { "nb": 10, "th": 7, "vd": 4, "vdc": 0 },
  "topics": ["Chương 1: ...", "Chương 2: ..."],
  "notes": "Ghi chú ngắn về cấu trúc/tỉ lệ điểm đọc được từ ma trận",
  "slots": [
    {
      "slotIndex": 1,
      "part": "mc",
      "partNumber": 1,
      "topic": "Tên chương / chủ đề",
      "subtopic": "Tên nội dung / đơn vị kiến thức",
      "level": "Nhận biết",
      "questionTypeDesc": "Yêu cầu cần đạt / dạng bài cụ thể theo ma trận",
      "points": 0.25,
      "isRealWorld": false,
      "requiresVisual": false
    }
  ]
}`;
}

export function sanitizeExtractedBlueprint(
  raw: any,
  fallback: { subject?: string; grade?: string; duration?: number | string } = {}
): ExtractedMatrixBlueprint | null {
  if (!raw || typeof raw !== 'object') return null;
  const rawSlots = Array.isArray(raw.slots) ? raw.slots : [];
  if (rawSlots.length === 0) return null;

  const grouped: Record<MatrixPartType, MatrixSlotSpec[]> = {
    mc: [],
    tf: [],
    sa: [],
    essay: []
  };

  rawSlots.forEach((s: any) => {
    if (!s || typeof s !== 'object') return;
    const part = normalizeQuestionPart(s.part || s.type);
    const level = normalizeCognitiveLevel(s.level || s.cognitiveLevel);
    const topic = String(s.topic || 'Chủ đề trọng tâm').trim();
    const subtopic = String(s.subtopic || s.knowledgeUnit || topic).trim();
    const questionTypeDesc = String(
      s.questionTypeDesc || s.requirement || s.description || `${level}: ${subtopic}`
    ).trim();

    const tfSubLevels =
      part === 'tf' && Array.isArray(s.tfSubLevels) && s.tfSubLevels.length > 0
        ? s.tfSubLevels.slice(0, 4).map((l: any) => normalizeCognitiveLevel(String(l)))
        : undefined;

    grouped[part].push({
      slotIndex: 0,
      part,
      partNumber: grouped[part].length + 1,
      topic,
      subtopic,
      level,
      questionTypeDesc,
      tfSubLevels:
        tfSubLevels && tfSubLevels.length === 4
          ? tfSubLevels
          : part === 'tf'
          ? ['Nhận biết', 'Nhận biết', 'Thông hiểu', 'Vận dụng']
          : undefined,
      points: typeof s.points === 'number' && !isNaN(s.points) ? s.points : undefined,
      isRealWorld: Boolean(s.isRealWorld),
      requiresVisual: Boolean(s.requiresVisual)
    });
  });

  const orderedSlots: MatrixSlotSpec[] = [
    ...grouped.mc,
    ...grouped.tf,
    ...grouped.sa,
    ...grouped.essay
  ].map((slot, idx) => ({
    ...slot,
    slotIndex: idx + 1
  }));

  if (orderedSlots.length === 0) return null;

  const counts = {
    mc: grouped.mc.length,
    tf: grouped.tf.length,
    sa: grouped.sa.length,
    essay: grouped.essay.length
  };

  const levelCounts = { nb: 0, th: 0, vd: 0, vdc: 0 };
  orderedSlots.forEach((slot) => {
    if (slot.level === 'Nhận biết') levelCounts.nb++;
    else if (slot.level === 'Thông hiểu') levelCounts.th++;
    else if (slot.level === 'Vận dụng') levelCounts.vd++;
    else levelCounts.vdc++;
  });

  const topicsSet = new Set<string>();
  if (Array.isArray(raw.topics)) {
    raw.topics.forEach((t: any) => {
      const cleaned = String(t || '').trim();
      if (cleaned) topicsSet.add(cleaned);
    });
  }
  orderedSlots.forEach((s) => {
    if (s.topic) topicsSet.add(s.topic);
  });

  const rawGrade = String(raw.grade || fallback.grade || '').trim();
  const gradeDigits = rawGrade.match(/\d+/)?.[0] || rawGrade;

  const parsedDuration = Number(raw.duration);
  const fallbackDur = Number(fallback.duration);

  return {
    examName: typeof raw.examName === 'string' && raw.examName.trim() ? raw.examName.trim() : undefined,
    subject: typeof raw.subject === 'string' && raw.subject.trim() ? raw.subject.trim() : fallback.subject,
    grade: gradeDigits || String(fallback.grade || '12'),
    duration: !isNaN(parsedDuration) && parsedDuration > 0 ? parsedDuration : (!isNaN(fallbackDur) && fallbackDur > 0 ? fallbackDur : 90),
    counts,
    levelCounts,
    topics: Array.from(topicsSet),
    notes: typeof raw.notes === 'string' ? raw.notes.trim() : undefined,
    slots: orderedSlots
  };
}

/**
 * Bước 2 (Sinh đề khóa 100%): Chuyển Blueprint đã trích xuất thành bảng phân công
 * từng câu hỏi 1-1 để AI sinh đề chính xác 100% theo đúng ma trận.
 */
export function buildStrictBlueprintGenerationDirective(blueprint: ExtractedMatrixBlueprint): string {
  const partLabels: Record<MatrixPartType, string> = {
    mc: 'PHẦN I - TRẮC NGHIỆM NHIỀU LỰA CHỌN (type: "mc")',
    tf: 'PHẦN II - TRẮC NGHIỆM ĐÚNG/SAI 4 Ý (type: "tf")',
    sa: 'PHẦN III - TRẮC NGHIỆM TRẢ LỜI NGẮN (type: "sa")',
    essay: 'PHẦN IV - TỰ LUẬN (type: "essay")'
  };

  const sections: string[] = [];
  (['mc', 'tf', 'sa', 'essay'] as MatrixPartType[]).forEach((part) => {
    const partSlots = blueprint.slots.filter((s) => s.part === part);
    if (partSlots.length === 0) return;

    const lines = partSlots.map((slot) => {
      const tfDetail =
        part === 'tf' && slot.tfSubLevels?.length === 4
          ? ` | Mức độ 4 ý: a) ${slot.tfSubLevels[0]}, b) ${slot.tfSubLevels[1]}, c) ${slot.tfSubLevels[2]}, d) ${slot.tfSubLevels[3]}`
          : '';
      const rwTag = slot.isRealWorld ? ' | [BỐI CẢNH THỰC TIỄN]' : '';
      const visTag = slot.requiresVisual ? ' | [CẦN BBT/ĐỒ THỊ/HÌNH VẼ]' : '';
      const ptTag = slot.points ? ` | ${slot.points}đ` : '';
      return `  - [Slot #${slot.slotIndex} | Câu ${slot.partNumber} ${part.toUpperCase()}]: Mức độ="${slot.level}"${ptTag} | Chủ đề="${slot.topic}" | Nội dung="${slot.subtopic}" | Dạng bài / Yêu cầu cần đạt: ${slot.questionTypeDesc}${tfDetail}${rwTag}${visTag}`;
    });

    sections.push(`${partLabels[part]} — BẮT BUỘC ĐÚNG ${partSlots.length} CÂU (đánh số từ Câu 1 đến Câu ${partSlots.length}):\n${lines.join('\n')}`);
  });

  return `====================================================================
CHẾ ĐỘ KHÓA CỨNG 100% THEO MA TRẬN & BẢN ĐẶC TẢ ĐÃ TRÍCH XUẤT (BẮT BUỘC TUÂN THỦ TUYỆT ĐỐI)
====================================================================
Tổng số câu BẮT BUỘC: ${blueprint.slots.length} câu — gồm:
- Phần I (mc): ${blueprint.counts.mc} câu
- Phần II (tf): ${blueprint.counts.tf} câu
- Phần III (sa): ${blueprint.counts.sa} câu
- Phần IV (essay): ${blueprint.counts.essay} câu
Phân bổ mức độ: ${blueprint.levelCounts.nb} Nhận biết | ${blueprint.levelCounts.th} Thông hiểu | ${blueprint.levelCounts.vd} Vận dụng | ${blueprint.levelCounts.vdc} Vận dụng cao.

BẢNG PHÂN CÔNG CHI TIẾT TỪNG CÂU (BẮT BUỘC SINH ĐÚNG 1-1 THEO THỨ TỰ TỪ SLOT #1 ĐẾN SLOT #${blueprint.slots.length}):
${sections.join('\n\n')}

QUY TẮC KHÓA CỨNG KHÔNG ĐƯỢC VI PHẠM:
1. Mảng "questions" trả về PHẢI có ĐÚNG ${blueprint.slots.length} phần tử theo đúng thứ tự Slot #1 -> Slot #${blueprint.slots.length}.
2. Mỗi phần tử thứ k PHẢI khớp 100% với Slot #k về: "type", "level", "topic", "subtopic", và ĐÚNG dạng bài / yêu cầu cần đạt của Slot #k!
3. Đối với câu Phần II ("tf"), 4 mệnh đề a), b), c), d) PHẢI đạt đúng mức độ nhận thức được chỉ định trong "Mức độ 4 ý" của slot đó.
4. TUYỆT ĐỐI KHÔNG tự ý thêm bớt câu, KHÔNG đổi mức độ, KHÔNG ra câu lệch khỏi chủ đề/dạng bài trong bảng phân công trên!
5. Ghi kèm "slotIndex": <số slot> và "partNumber": <số câu trong phần bắt đầu từ 1> vào mỗi đối tượng câu hỏi.
====================================================================`;
}

/**
 * Tạo prompt sinh bổ sung riêng các slot bị thiếu (nếu AI vô tình trả thiếu câu ở Bước 2)
 * thay vì chèn câu fallback lệch chủ đề ma trận.
 */
export function buildMissingSlotsTopUpPrompt(
  missingSlots: MatrixSlotSpec[],
  blueprint: ExtractedMatrixBlueprint,
  subject: string,
  grade: string
): string {
  const slotLines = missingSlots
    .map((slot) => {
      const tfDetail =
        slot.part === 'tf' && slot.tfSubLevels?.length === 4
          ? ` | Mức độ 4 ý: a) ${slot.tfSubLevels[0]}, b) ${slot.tfSubLevels[1]}, c) ${slot.tfSubLevels[2]}, d) ${slot.tfSubLevels[3]}`
          : '';
      return `- [Slot #${slot.slotIndex} | type="${slot.part}" | Câu ${slot.partNumber}]: Mức độ="${slot.level}" | Chủ đề="${slot.topic}" | Nội dung="${slot.subtopic}" | Dạng bài / Yêu cầu cần đạt: ${slot.questionTypeDesc}${tfDetail}`;
    })
    .join('\n');

  return `Bạn là chuyên gia ra đề môn ${subject} Lớp ${grade} (GDPT 2018 - SGK Kết nối tri thức).
Hãy biên soạn bổ sung ĐÚNG ${missingSlots.length} câu hỏi sau đây để hoàn thiện 100% ma trận "${blueprint.examName || ''}".

DANH SÁCH CÂU HỎI CẦN SINH BỔ SUNG (BẮT BUỘC ĐỦ ${missingSlots.length} CÂU, ĐÚNG 100% TYPE, MỨC ĐỘ VÀ DẠNG BÀI):
${slotLines}

QUY TẮC:
- Mọi công thức, biến số đặt trong $...$ hoặc $$...$$; luôn dùng \\frac thay cho \\dfrac.
- Câu "mc": đúng 4 phương án trong "options" (không ghi A./B./C./D.), "correctOptionIndex" là 0..3.
- Câu "tf": đúng 4 ý trong "tfStatements": [{ "statement": "...", "correct": true/false }].
- Câu "sa": "correctAnswer" là MỘT CON SỐ CỤ THỂ tối đa 4 ký tự (VD: "12", "-3.5", "0.25").
- Câu "essay": bài tự luận hoàn chỉnh kèm "solution" chi tiết từng bước và thang điểm.
- Luôn kèm "slotIndex", "type", "level", "topic", "subtopic", "content", "solution".

TRẢ VỀ DUY NHẤT JSON HỢP LỆ:
{
  "questions": [ ... ]
}`;
}

/**
 * Đối chiếu kết quả AI sinh ra với Blueprint theo từng phần để đảm bảo:
 * - Đúng thứ tự Phần I -> II -> III -> IV
 * - Mỗi câu giữ chuẩn topic, subtopic, level, type, partNumber từ slot tương ứng
 * - Phát hiện chính xác các slot bị thiếu (nếu có) để sinh bổ sung chuẩn xác
 */
export function reconcileQuestionsWithBlueprint(
  questions: any[],
  blueprint: ExtractedMatrixBlueprint
): { reconciled: any[]; missingSlots: MatrixSlotSpec[] } {
  const byPart: Record<MatrixPartType, any[]> = {
    mc: [],
    tf: [],
    sa: [],
    essay: []
  };

  (questions || []).forEach((q) => {
    if (!q) return;
    const part = normalizeQuestionPart(q.type);
    byPart[part].push(q);
  });

  const reconciled: any[] = [];
  const missingSlots: MatrixSlotSpec[] = [];
  const sectionMap: Record<MatrixPartType, 1 | 2 | 3 | 4> = {
    mc: 1,
    tf: 2,
    sa: 3,
    essay: 4
  };

  (['mc', 'tf', 'sa', 'essay'] as MatrixPartType[]).forEach((part) => {
    const partSlots = blueprint.slots.filter((s) => s.part === part);
    const pool = [...byPart[part]];

    partSlots.forEach((slot) => {
      // Prefer exact slotIndex match if model returned it
      let matchedIdx = pool.findIndex((q) => Number(q.slotIndex) === slot.slotIndex);
      if (matchedIdx === -1 && pool.length > 0) {
        matchedIdx = 0;
      }

      if (matchedIdx !== -1) {
        const matched = pool.splice(matchedIdx, 1)[0];
        reconciled.push({
          ...matched,
          slotIndex: slot.slotIndex,
          type: slot.part,
          section: sectionMap[slot.part],
          partNumber: slot.partNumber,
          topic: slot.topic || matched.topic || 'Chủ đề trọng tâm',
          subtopic: slot.subtopic || matched.subtopic || 'Nội dung kiến thức',
          level: slot.level || normalizeCognitiveLevel(matched.level),
          matrixRequirement: slot.questionTypeDesc,
          isRealWorld: Boolean(matched.isRealWorld || slot.isRealWorld)
        });
      } else {
        missingSlots.push(slot);
      }
    });
  });

  // Sort strictly by slotIndex and assign unique sequential id (1..N) while keeping partNumber (1..k per section)
  reconciled.sort((a, b) => (a.slotIndex || 0) - (b.slotIndex || 0));
  return { reconciled, missingSlots };
}
