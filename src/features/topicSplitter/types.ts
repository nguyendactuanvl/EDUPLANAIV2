export type CognitiveLevel = 'NB' | 'TH' | 'VD' | 'VDC';

export type CurriculumScope = 'G10' | 'G11' | 'G12' | 'ALL';

export type GroupingMode = 'topic' | 'type';

export type QuestionKind = 'mcq' | 'tf' | 'sa' | 'essay';

export interface QuestionOption {
  label: string; // A, B, C, D
  text: string;
  isCorrect?: boolean;
}

export interface QuestionTfStatement {
  label: string; // a, b, c, d
  text: string;
  isCorrect?: boolean;
}

export interface QuestionItem {
  /** Mã câu duy nhất, ví dụ: D1_C1, D2_C14 */
  id: string;
  /** Chỉ số đề nguồn (1-based) */
  sourceIndex: number;
  /** Mã đề rút gọn: D1, D2... */
  sourceCode: string;
  /** Tên file đề gốc hoặc "Văn bản dán #1" */
  sourceFile: string;
  /** Số thứ tự câu gốc trong đề nguồn */
  originalNumber: number;
  /** Dạng câu hỏi */
  kind: QuestionKind;
  /** Toàn bộ nội dung gốc (giữ nguyên 100% công thức, A/B/C/D, lời giải, token ảnh [[IMG_...]]) */
  rawContent: string;
  /** Phần đề bài (chưa gồm đáp án/lời giải) */
  stem: string;
  /** Phương án A/B/C/D (nếu là MCQ) */
  options?: QuestionOption[];
  /** Mệnh đề a/b/c/d (nếu là Đúng/Sai) */
  tfStatements?: QuestionTfStatement[];
  /** Đáp án ngắn hoặc ký tự đáp án đúng */
  correctAnswer?: string;
  /** Lời giải chi tiết (nếu có) */
  solution?: string;
  /** Danh sách token ảnh thuộc câu hỏi này, vd: ['IMG_0_D1'] */
  imageTokens: string[];
  /** Nhãn dạng bài đã gắn bởi AI hoặc sửa tay */
  typeId?: string;
  /** Mức độ tư duy */
  level?: CognitiveLevel;
  /** Đã được giáo viên chỉnh tay */
  manuallyEdited?: boolean;
  /** Đã chạy qua AI gắn nhãn hay chưa */
  tagged?: boolean;
  /** Đánh dấu câu bị lỗi lô AI (chưa có phản hồi) */
  tagError?: string;
}

export interface SourceDocumentSummary {
  sourceIndex: number;
  sourceCode: string;
  fileName: string;
  format: 'docx' | 'pdf' | 'txt' | 'tex' | 'paste';
  questionCount: number;
  imageCount: number;
  mathTypeFormulaCount?: number;
  notice?: string;
}

export interface CurriculumTypeMeta {
  typeId: string;
  typeName: string;
  typeOrder: number;
  topicId: string;
  topicName: string;
  topicOrder: number;
  grade: number;
  gradeId: string;
  gradeName: string;
  gradeOrder: number;
}

export interface CurriculumTopicMeta {
  topicId: string;
  topicName: string;
  topicOrder: number;
  grade: number;
  gradeId: string;
  gradeName: string;
  gradeOrder: number;
  types: Array<{ id: string; name: string; order: number }>;
}

export interface GroupedQuestionBucket {
  /** Khóa nhóm (topicId hoặc typeId hoặc 'OTHER') */
  groupKey: string;
  /** Tiêu đề hiển thị */
  title: string;
  /** Tiêu đề phụ (vd tên chủ đề cha khi gom theo dạng bài) */
  subtitle?: string;
  /** Khối lớp */
  gradeName: string;
  gradeId: string;
  gradeOrder: number;
  topicId: string;
  topicOrder: number;
  topicName: string;
  typeId?: string;
  typeOrder: number;
  typeName?: string;
  isOther: boolean;
  questions: QuestionItem[];
}

export interface BatchTaggingProgress {
  phase: 'idle' | 'running' | 'paused' | 'waiting' | 'retrying' | 'done' | 'cancelled' | 'error';
  currentBatch: number;
  totalBatches: number;
  processedQuestions: number;
  totalQuestions: number;
  taggedCount: number;
  otherCount: number;
  failedBatchCount: number;
  statusMessage: string;
  retryAttempt?: number;
  retryMax?: number;
  waitSeconds?: number;
}
