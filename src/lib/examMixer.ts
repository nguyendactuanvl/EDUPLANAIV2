import { XLSX } from './xlsxUtils';
import { cleanOptionText } from './utils';

export interface MixerQuestion {
  id: number;
  originalId?: number;
  partNumber?: number;
  originalPartNumber?: number;
  originalSection?: 1 | 2 | 3 | 4;
  type?: "mc" | "tf" | "sa" | "essay" | "MULTIPLE_CHOICE" | "TRUE_FALSE" | "SHORT_ANSWER" | "ESSAY" | string;
  content: string;
  options?: string[];
  correctOptionIndex?: number;
  correctAnswer?: string;
  tfStatements?: { statement: string; correct: boolean }[];
  explanation?: string;
  solution?: string;
  level?: string;
  isRealWorld?: boolean;
  topic?: string;
  subtopic?: string;
  imageUrl?: string;
  hasFigure?: boolean;
  section?: 1 | 2 | 3 | 4;
}

export const SECTION_ROMAN: Record<1 | 2 | 3 | 4, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV"
};

export const SECTION_NAMES: Record<1 | 2 | 3 | 4, string> = {
  1: "PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn",
  2: "PHẦN II. Câu trắc nghiệm đúng sai",
  3: "PHẦN III. Câu trắc nghiệm trả lời ngắn",
  4: "PHẦN IV. Tự luận"
};

export const SECTION_SHORT_NAMES: Record<1 | 2 | 3 | 4, string> = {
  1: "Phần I (Nhiều lựa chọn)",
  2: "Phần II (Đúng/Sai)",
  3: "Phần III (Trả lời ngắn)",
  4: "Phần IV (Tự luận)"
};

/**
 * Phân loại câu hỏi vào một trong 4 phần chuẩn Bộ GD&ĐT 2025
 * Group 1: Trắc nghiệm 4 lựa chọn (MC)
 * Group 2: Trắc nghiệm Đúng / Sai (TF)
 * Group 3: Trắc nghiệm Trả lời ngắn / Điền số (SA)
 * Group 4: Tự luận (Essay)
 */
export function identifyQuestionSection(q: any): 1 | 2 | 3 | 4 {
  const typeStr = String(q.type || '').toUpperCase().trim();

  // Part II: Đúng / Sai
  if (
    typeStr === 'TF' ||
    typeStr === 'TRUE_FALSE' ||
    typeStr === 'ĐÚNG_SAI' ||
    typeStr === 'DUNG_SAI' ||
    typeStr === 'ĐÚNG SAI' ||
    (Array.isArray(q.tfStatements) && q.tfStatements.length >= 2)
  ) {
    return 2;
  }

  // Part III: Trả lời ngắn / Điền số
  if (
    typeStr === 'SA' ||
    typeStr === 'SHORT_ANSWER' ||
    typeStr === 'TRẢ LỜI NGẮN' ||
    typeStr === 'TRA_LOI_NGAN' ||
    typeStr === 'ĐIỀN SỐ' ||
    typeStr === 'DIEN_SO'
  ) {
    return 3;
  }

  // Part IV: Tự luận
  if (
    typeStr === 'ESSAY' ||
    typeStr === 'TỰ LUẬN' ||
    typeStr === 'TU_LUAN' ||
    typeStr === 'TL'
  ) {
    return 4;
  }

  // Part I: Trắc nghiệm 4 lựa chọn
  if (
    typeStr === 'MC' ||
    typeStr === 'MULTIPLE_CHOICE' ||
    typeStr === 'TRẮC NGHIỆM' ||
    (Array.isArray(q.options) && q.options.length >= 2)
  ) {
    return 1;
  }

  // Phân tích nội dung câu hỏi nếu type chưa rõ
  const contentUpper = String(q.content || q.question || '').toUpperCase();
  if (contentUpper.includes('PHẦN II') || contentUpper.includes('ĐÚNG SAI')) return 2;
  if (contentUpper.includes('PHẦN III') || contentUpper.includes('TRẢ LỜI NGẮN') || contentUpper.includes('ĐIỀN SỐ')) return 3;
  if (contentUpper.includes('PHẦN IV') || contentUpper.includes('TỰ LUẬN')) return 4;

  // Nếu không có options và đáp án ngắn (dưới 20 ký tự số/chữ) => Trả lời ngắn
  if (!q.options || q.options.length === 0) {
    if (q.correctAnswer && String(q.correctAnswer).trim().length <= 20) {
      return 3;
    }
    return 4;
  }

  return 1;
}

/**
 * Tính số thứ tự câu hỏi bắt đầu lại từ Câu 1 trong từng Phần (Phần I, II, III, IV).
 * Không làm thay đổi id duy nhất của từng câu hỏi.
 */
export function computePerSectionMeta<T extends Record<string, any>>(
  questions: T[]
): Array<{
  question: T;
  globalIndex: number;
  section: 1 | 2 | 3 | 4;
  partNumber: number;
  sectionTotal: number;
  isFirstOfSection: boolean;
}> {
  const sectionTotals: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const resolvedSections = (questions || []).map(
    (q) => ((q.section as 1 | 2 | 3 | 4) || identifyQuestionSection(q)) as 1 | 2 | 3 | 4
  );
  resolvedSections.forEach((sec) => {
    sectionTotals[sec] += 1;
  });

  const counters: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  return (questions || []).map((q, idx) => {
    const sec = resolvedSections[idx];
    counters[sec] += 1;
    const prevSec = idx > 0 ? resolvedSections[idx - 1] : null;
    return {
      question: q,
      globalIndex: idx,
      section: sec,
      partNumber: counters[sec],
      sectionTotal: sectionTotals[sec],
      isFirstOfSection: idx === 0 || prevSec !== sec
    };
  });
}

/**
 * Gom nhóm danh sách câu hỏi theo từng Phần (I, II, III, IV), mỗi phần đánh số từ Câu 1.
 */
export function groupQuestionsBySection<T extends Record<string, any>>(
  questions: T[]
): Array<{
  section: 1 | 2 | 3 | 4;
  sectionName: string;
  shortName: string;
  roman: string;
  items: Array<{ question: T; globalIndex: number; partNumber: number }>;
}> {
  const buckets: Record<1 | 2 | 3 | 4, Array<{ question: T; globalIndex: number; partNumber: number }>> = {
    1: [],
    2: [],
    3: [],
    4: []
  };

  (questions || []).forEach((q, idx) => {
    const sec = ((q.section as 1 | 2 | 3 | 4) || identifyQuestionSection(q)) as 1 | 2 | 3 | 4;
    buckets[sec].push({
      question: q,
      globalIndex: idx,
      partNumber: buckets[sec].length + 1
    });
  });

  return ([1, 2, 3, 4] as const)
    .filter((sec) => buckets[sec].length > 0)
    .map((sec) => ({
      section: sec,
      sectionName: SECTION_NAMES[sec],
      shortName: SECTION_SHORT_NAMES[sec],
      roman: SECTION_ROMAN[sec],
      items: buckets[sec]
    }));
}

/**
 * Trả về nhãn câu hỏi ngắn gọn để tra cứu (VD: "P.I - Câu 1" nếu đề có nhiều phần, hoặc "Câu 1" nếu chỉ có 1 phần).
 */
export function formatPerSectionQuestionLabel(
  section: 1 | 2 | 3 | 4,
  partNumber: number,
  hasMultipleSections = true
): string {
  if (!hasMultipleSections) return `Câu ${partNumber}`;
  return `P.${SECTION_ROMAN[section]} - Câu ${partNumber}`;
}

/**
 * Thuật toán xáo trộn Fisher-Yates (Knuth shuffle)
 * Đảm bảo phân phối ngẫu nhiên đồng đều không thiên vị
 */
export function fisherYatesShuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

/**
 * Trộn thứ tự các phương án A, B, C, D của câu hỏi trắc nghiệm
 * và đồng bộ lại chính xác 100% key đáp án đúng (correctOptionIndex & correctAnswer)
 */
export function shuffleMultipleChoiceOptions(
  q: MixerQuestion,
  shouldShuffleOptions: boolean
): MixerQuestion {
  if (!q.options || q.options.length === 0) {
    return { ...q };
  }

  const rawOptions = q.options.map(opt => cleanOptionText(opt));

  // Xác định vị trí đáp án đúng ban đầu
  let originalCorrectIdx = q.correctOptionIndex !== undefined ? q.correctOptionIndex : 0;
  if (q.correctAnswer) {
    const ca = String(q.correctAnswer).trim().toUpperCase();
    if (ca.length === 1 && ca >= 'A' && ca <= 'D') {
      originalCorrectIdx = ca.charCodeAt(0) - 65;
    } else {
      const matchIdx = rawOptions.findIndex(o => o.trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase());
      if (matchIdx >= 0) originalCorrectIdx = matchIdx;
    }
  }

  const optionObjects = rawOptions.map((optText, idx) => ({
    text: optText,
    isCorrect: idx === originalCorrectIdx
  }));

  const shuffledObjects = shouldShuffleOptions ? fisherYatesShuffle(optionObjects) : optionObjects;
  const newCorrectIdx = shuffledObjects.findIndex(item => item.isCorrect);
  const finalCorrectIdx = newCorrectIdx >= 0 ? newCorrectIdx : 0;
  const oldCorrectLetter = String.fromCharCode(65 + originalCorrectIdx);
  const finalCorrectLetter = String.fromCharCode(65 + finalCorrectIdx);

  let updatedSolution = q.solution ?? q.explanation ?? "";
  let updatedExplanation = q.explanation ?? q.solution ?? "";

  // Nếu vị trí đáp án thay đổi và có lời giải nhắc trực tiếp đến nhãn đáp án cũ (A, B, C, D)
  if (shouldShuffleOptions && oldCorrectLetter !== finalCorrectLetter) {
    const updateLabel = (text: string) => {
      if (!text) return text;
      let s = text;
      // 1. "chọn (đáp án/phương án) X" hoặc "do đó/vậy chọn X"
      const r1 = new RegExp(`(\\b(?:chọn|chọn\\s+đáp\\s+án|chọn\\s+phương\\s+án|do\\s+đó\\s+chọn|vậy\\s+chọn)\\s+)\\b${oldCorrectLetter}\\b`, 'gi');
      s = s.replace(r1, `$1${finalCorrectLetter}`);

      // 2. "đáp án (đúng là) X"
      const r2 = new RegExp(`(\\b(?:đáp\\s+án(?:\\s+đúng(?:\\s+là)?)?|phương\\s+án(?:\\s+đúng(?:\\s+là)?)?)\\s+)\\b${oldCorrectLetter}\\b`, 'gi');
      s = s.replace(r2, `$1${finalCorrectLetter}`);

      // 3. "\text{chọn } X"
      const r3 = new RegExp(`(\\\\text\\{chọn\\s*\\}\\s*)\\b${oldCorrectLetter}\\b`, 'gi');
      s = s.replace(r3, `$1${finalCorrectLetter}`);

      return s;
    };
    updatedSolution = updateLabel(updatedSolution);
    updatedExplanation = updateLabel(updatedExplanation);
  }

  return {
    ...q,
    options: shuffledObjects.map(item => item.text),
    correctOptionIndex: finalCorrectIdx,
    correctAnswer: finalCorrectLetter,
    solution: updatedSolution,
    explanation: updatedExplanation
  };
}

export interface MixExamConfig {
  numCodes: number; // Số lượng mã đề (VD: 4)
  groupBySection: boolean; // Cố định nhóm theo từng phần chuẩn GDPT (Mặc định: true)
  shuffleQuestions: boolean; // Trộn thứ tự câu hỏi giữa các mã đề (Mặc định: true)
  shuffleOptions: boolean; // Đảo thứ tự phương án A, B, C, D (Mặc định: true)
  shuffleEssay?: boolean; // Trộn thứ tự câu tự luận (Mặc định: false - giữ nguyên thứ tự)
  startCode?: number; // Mã đề bắt đầu (Mặc định: 101)
  customCodes?: string[]; // Danh sách mã đề tuỳ chỉnh (nếu có)
}

export interface ShuffledExamResult {
  code: string;
  questions: MixerQuestion[];
}

/**
 * Hàm trộn đề chính theo đúng 4 bước chuẩn Bộ Giáo Dục:
 * Bước 1: Phân loại câu hỏi thành 4 Group (Phần I, II, III, IV)
 * Bước 2: Xáo trộn Fisher-Yates ĐỘC LẬP bên trong từng Group
 * Bước 3: Ghép nối các nhóm theo đúng thứ tự chuẩn GDPT: [...G1, ...G2, ...G3, ...G4]
 * Bước 4: Giữ id duy nhất (1..N) để định danh, đồng thời đánh số thứ tự `partNumber` bắt đầu từ Câu 1 trong TỪNG PHẦN
 */
export function mixExam(
  originalQuestions: MixerQuestion[],
  config: MixExamConfig
): ShuffledExamResult[] {
  if (!originalQuestions || originalQuestions.length === 0) return [];

  const {
    numCodes = 4,
    groupBySection = true,
    shuffleQuestions = true,
    shuffleOptions = true,
    shuffleEssay = false,
    startCode = 1001,
    customCodes
  } = config;

  const results: ShuffledExamResult[] = [];
  const totalExams = Math.min(Math.max(1, numCodes), 24);

  // Gán nhãn section và thứ tự câu gốc theo từng phần (bắt đầu từ 1 cho mỗi phần)
  const origPartCounters: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const taggedQuestions: MixerQuestion[] = originalQuestions.map((q, idx) => {
    const sec = identifyQuestionSection(q);
    origPartCounters[sec] += 1;
    return {
      ...q,
      originalId: q.id || idx + 1,
      originalSection: sec,
      originalPartNumber: origPartCounters[sec],
      section: sec,
      solution: q.solution ?? q.explanation ?? "",
      explanation: q.explanation ?? q.solution ?? ""
    };
  });

  for (let i = 0; i < totalExams; i++) {
    const code = customCodes && customCodes[i]
      ? customCodes[i]
      : (startCode + i).toString();

    let finalQuestionsForCode: MixerQuestion[] = [];

    if (groupBySection) {
      // BƯỚC 1: Phân loại danh sách câu hỏi thành 4 Group độc lập
      const group1 = taggedQuestions.filter(q => q.section === 1);
      const group2 = taggedQuestions.filter(q => q.section === 2);
      const group3 = taggedQuestions.filter(q => q.section === 3);
      const group4 = taggedQuestions.filter(q => q.section === 4);

      // BƯỚC 2: Xáo trộn Fisher-Yates ĐỘC LẬP bên trong từng Group & đánh số từ Câu 1 cho từng Phần
      const shuffledG1 = shuffleQuestions ? fisherYatesShuffle(group1) : [...group1];
      const g1Processed = shuffledG1.map((q, pIdx) => ({
        ...shuffleMultipleChoiceOptions(q, shuffleOptions),
        partNumber: pIdx + 1
      }));

      // Group 2: Trắc nghiệm Đúng / Sai (giữ nguyên thứ tự các ý a, b, c, d)
      const shuffledG2 = shuffleQuestions ? fisherYatesShuffle(group2) : [...group2];
      const g2Processed = shuffledG2.map((q, pIdx) => ({
        ...q,
        tfStatements: q.tfStatements ? [...q.tfStatements] : undefined,
        partNumber: pIdx + 1
      }));

      // Group 3: Trả lời ngắn / Điền số
      const shuffledG3 = shuffleQuestions ? fisherYatesShuffle(group3) : [...group3];
      const g3Processed = shuffledG3.map((q, pIdx) => ({
        ...q,
        partNumber: pIdx + 1
      }));

      // Group 4: Tự luận
      const shuffledG4 = (shuffleEssay && shuffleQuestions) ? fisherYatesShuffle(group4) : [...group4];
      const g4Processed = shuffledG4.map((q, pIdx) => ({
        ...q,
        partNumber: pIdx + 1
      }));

      // BƯỚC 3: Ghép nối các nhóm lại theo đúng thứ tự chuẩn GDPT
      const combined = [...g1Processed, ...g2Processed, ...g3Processed, ...g4Processed];

      // BƯỚC 4: Giữ id duy nhất 1..N (tránh trùng key/toggle), trong khi partNumber là 1..k riêng cho từng phần
      finalQuestionsForCode = combined.map((q, idx) => ({
        ...q,
        id: idx + 1
      }));
    } else {
      // Khi tắt cố định theo phần (trộn tự do toàn bộ đề)
      const shuffledAll = shuffleQuestions ? fisherYatesShuffle(taggedQuestions) : [...taggedQuestions];
      const partCounters: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
      finalQuestionsForCode = shuffledAll.map((q, idx) => {
        const sec = q.section || identifyQuestionSection(q);
        partCounters[sec] += 1;
        const processed = sec === 1
          ? shuffleMultipleChoiceOptions(q, shuffleOptions)
          : { ...q };
        return {
          ...processed,
          id: idx + 1,
          partNumber: partCounters[sec]
        };
      });
    }

    results.push({
      code,
      questions: finalQuestionsForCode
    });
  }

  return results;
}

/**
 * Trích xuất đáp án chuẩn dạng văn bản cho từng câu hỏi
 */
export function getQuestionAnswerString(q: MixerQuestion): string {
  if (q.type === 'mc' || q.section === 1) {
    if (q.correctOptionIndex !== undefined) {
      return String.fromCharCode(65 + q.correctOptionIndex);
    }
    if (q.correctAnswer) {
      const ca = String(q.correctAnswer).trim().toUpperCase();
      if (ca.length === 1 && ca >= 'A' && ca <= 'D') return ca;
    }
    return 'A';
  }

  if (q.type === 'tf' || q.section === 2) {
    if (q.tfStatements && q.tfStatements.length > 0) {
      return q.tfStatements.map(s => s.correct ? 'Đ' : 'S').join('-');
    }
    return String(q.correctAnswer || 'Đ');
  }

  if (q.type === 'sa' || q.section === 3) {
    return String(q.correctAnswer || '').replace(/<[^>]*>?/gm, '').trim();
  }

  if (q.type === 'essay' || q.section === 4) {
    return 'Tự luận';
  }

  return String(q.correctAnswer || '');
}

/**
 * Tạo ma trận đáp án TNMaker định dạng CSV (đánh số theo từng Phần: P.I - Câu 1, P.II - Câu 1...)
 */
export function generateTNMakerCSV(shuffledExams: ShuffledExamResult[]): string {
  if (!shuffledExams || shuffledExams.length === 0) return '';
  let csvContent = "\uFEFF"; // UTF-8 BOM
  csvContent += "Phần,Câu," + shuffledExams.map(e => e.code).join(",") + "\n";
  const firstMeta = computePerSectionMeta(shuffledExams[0].questions);

  for (let i = 0; i < firstMeta.length; i++) {
    const meta = firstMeta[i];
    const row: (string | number)[] = [
      `Phần ${SECTION_ROMAN[meta.section]}`,
      `Câu ${meta.partNumber}`
    ];
    for (const exam of shuffledExams) {
      const q = exam.questions[i];
      let ans = "";
      if (q.section === 1 || q.type === 'mc') {
        ans = String.fromCharCode(65 + (q.correctOptionIndex !== undefined ? q.correctOptionIndex : 0));
      } else if (q.section === 2 || (q.type === 'tf' && q.tfStatements)) {
        ans = q.tfStatements ? q.tfStatements.map(s => s.correct ? 'D' : 'S').join('') : 'DDDD';
      } else if (q.section === 3 || q.type === 'sa') {
        ans = (q.correctAnswer || '').replace(/<[^>]*>?/gm, '').trim().substring(0, 15);
      } else {
        ans = "TL";
      }
      row.push(ans);
    }
    csvContent += row.join(",") + "\n";
  }

  return csvContent;
}

/**
 * Xuất file Excel Bảng Đáp Án Ma Trận & TNMaker chuyên nghiệp
 * Bao gồm:
 * 1. Bảng Đáp Án Ma Trận (Trực quan, phân biệt rõ từng Phần I, II, III, IV - mỗi phần từ Câu 1)
 * 2. Mẫu Chấm TNMaker (Chuẩn cho App quét phiếu)
 * 3. Bảng Tra Cứu Câu Gốc (Đối chiếu câu gốc sang từng mã đề theo từng Phần)
 */
export function exportTNMakerExcelFile(shuffledExams: ShuffledExamResult[], examName: string): void {
  if (!shuffledExams || shuffledExams.length === 0) {
    alert("Chưa có mã đề nào được trộn để xuất bảng đáp án.");
    return;
  }

  try {
    const workbook = XLSX.utils.book_new();
    const firstMeta = computePerSectionMeta(shuffledExams[0].questions);
    const numQuestions = firstMeta.length;

    // SHEET 1: BẢNG ĐÁP ÁN MA TRẬN TỔNG HỢP (Đánh số Câu 1 lại cho từng Phần)
    const matrixData: any[] = [];
    for (let i = 0; i < numQuestions; i++) {
      const meta = firstMeta[i];
      const rowObj: any = {
        "Phần": SECTION_SHORT_NAMES[meta.section] || `Phần ${meta.section}`,
        "Câu": `Câu ${meta.partNumber}`
      };

      for (const exam of shuffledExams) {
        const q = exam.questions[i];
        rowObj[`Mã ${exam.code}`] = getQuestionAnswerString(q);
      }
      matrixData.push(rowObj);
    }

    const wsMatrix = XLSX.utils.json_to_sheet(matrixData);
    wsMatrix['!cols'] = [
      { wch: 24 }, // Phần
      { wch: 10 }, // Câu
      ...shuffledExams.map(() => ({ wch: 14 })) // Các mã đề
    ];
    XLSX.utils.book_append_sheet(workbook, wsMatrix, "Ma Trận Đáp Án");

    // SHEET 2: ĐỊNH DẠNG TNMAKER CHUẨN
    const tnmakerData: any[] = [];
    for (let i = 0; i < numQuestions; i++) {
      const meta = firstMeta[i];
      const rowObj: any = {
        "Phần": `P.${SECTION_ROMAN[meta.section]}`,
        "Câu": meta.partNumber
      };
      for (const exam of shuffledExams) {
        const q = exam.questions[i];
        let ans = "";
        if (q.section === 1 || q.type === 'mc') {
          ans = String.fromCharCode(65 + (q.correctOptionIndex !== undefined ? q.correctOptionIndex : 0));
        } else if (q.section === 2 || (q.type === 'tf' && q.tfStatements)) {
          ans = q.tfStatements ? q.tfStatements.map(s => s.correct ? 'D' : 'S').join('') : 'DDDD';
        } else if (q.section === 3 || q.type === 'sa') {
          ans = (q.correctAnswer || '').replace(/<[^>]*>?/gm, '').trim().substring(0, 15);
        } else {
          ans = "TL";
        }
        rowObj[exam.code] = ans;
      }
      tnmakerData.push(rowObj);
    }

    const wsTNMaker = XLSX.utils.json_to_sheet(tnmakerData);
    wsTNMaker['!cols'] = [
      { wch: 8 },
      { wch: 8 },
      ...shuffledExams.map(() => ({ wch: 12 }))
    ];
    XLSX.utils.book_append_sheet(workbook, wsTNMaker, "TNMaker Form");

    // SHEET 3: BẢNG ĐỐI CHIẾU CÂU HỎI ĐỀ GỐC (theo từng Phần)
    const crossRefData: any[] = [];
    // Lấy danh sách câu gốc theo thứ tự originalId tăng dần từ mã đề đầu tiên
    const origRefs = [...shuffledExams[0].questions]
      .sort((a, b) => (a.originalId || 0) - (b.originalId || 0));

    for (let i = 0; i < origRefs.length; i++) {
      const origQ = origRefs[i];
      const origId = origQ.originalId || i + 1;
      const origSec = (origQ.originalSection || origQ.section || identifyQuestionSection(origQ)) as 1 | 2 | 3 | 4;
      const origPartNum = origQ.originalPartNumber || (i + 1);
      const rowObj: any = {
        "Phần": SECTION_SHORT_NAMES[origSec] || `Phần ${origSec}`,
        "Câu Đề Gốc": `P.${SECTION_ROMAN[origSec]} - Câu ${origPartNum}`
      };

      for (const exam of shuffledExams) {
        const examMeta = computePerSectionMeta(exam.questions);
        const found = examMeta.find(m => (m.question.originalId || 0) === origId);
        rowObj[`Vị trí ở Mã ${exam.code}`] = found
          ? `P.${SECTION_ROMAN[found.section]} - Câu ${found.partNumber}`
          : '-';
      }
      crossRefData.push(rowObj);
    }

    const wsCrossRef = XLSX.utils.json_to_sheet(crossRefData);
    wsCrossRef['!cols'] = [
      { wch: 24 },
      { wch: 18 },
      ...shuffledExams.map(() => ({ wch: 18 }))
    ];
    XLSX.utils.book_append_sheet(workbook, wsCrossRef, "Đối Chiếu Đề Gốc");

    const cleanTitle = (examName || "De_Thi").replace(/[^\w\s\u00C0-\u1EF9]/gi, '').replace(/\s+/g, '_');
    XLSX.writeFile(workbook, `Bang_Dap_An_${cleanTitle}.xlsx`);
  } catch (err: any) {
    console.error("Lỗi xuất file Excel đáp án:", err);
    alert("Đã xảy ra lỗi khi tạo file Excel đáp án: " + (err?.message || ""));
  }
}
