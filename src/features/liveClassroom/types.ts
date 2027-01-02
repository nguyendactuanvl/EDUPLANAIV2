export type LiveActivityType =
  | 'idle'
  | 'wordcloud'
  | 'mcq'
  | 'truefalse'
  | 'shortanswer'
  | 'photo';

export type TrueFalseMode = 'single' | 'four';

export interface LiveActivityState {
  id: string;
  type: LiveActivityType;
  prompt: string;
  slideLabel?: string;
  allowMultiple?: boolean;
  tfMode?: TrueFalseMode;
  correctAnswer?: string;
  locked: boolean;
  resultsVisible: boolean;
  answerRevealed: boolean;
  startedAt: number;
}

export interface LiveParticipant {
  id: string;
  name: string;
  joinedAt: number;
  lastSeenAt: number;
}

export interface LiveSubmission {
  id: string;
  activityId: string;
  activityType: LiveActivityType;
  studentId: string;
  studentName: string;
  value?: string;
  choices?: string[];
  tfValues?: Record<string, boolean>;
  photoDataUrl?: string;
  caption?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudentOwnSubmission {
  id: string;
  value?: string;
  choices?: string[];
  tfValues?: Record<string, boolean>;
  caption?: string;
  hasPhoto?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface LiveSummary {
  total: number;
  counts?: Record<string, any>;
  words?: Array<{ text: string; count: number }>;
  answers?: Array<{ text: string; count: number }>;
}

export interface TeacherLiveRoom {
  code: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  activity: LiveActivityState;
  participantCount: number;
  participants: LiveParticipant[];
  submissions: LiveSubmission[];
}

export interface StudentLiveRoom {
  code: string;
  title: string;
  updatedAt: number;
  version: number;
  activity: LiveActivityState;
  participantCount: number;
  submissionCount: number;
  mySubmissions: StudentOwnSubmission[];
  summary: LiveSummary | null;
}

export interface ActivityMeta {
  type: LiveActivityType;
  label: string;
  shortLabel: string;
  description: string;
  defaultPrompt: string;
}

export const LIVE_ACTIVITY_OPTIONS: ActivityMeta[] = [
  {
    type: 'wordcloud',
    label: 'Đám mây từ',
    shortLabel: 'Đám mây',
    description: 'Khảo sát ý kiến nhanh bằng từ khóa, tự phóng to theo lượt chọn',
    defaultPrompt: 'Em hãy chia sẻ từ khóa / ý kiến của mình về nội dung này:',
  },
  {
    type: 'mcq',
    label: 'Trắc nghiệm A-B-C-D',
    shortLabel: 'A/B/C/D',
    description: 'Học sinh chọn phương án A, B, C hoặc D trực tiếp trên điện thoại',
    defaultPrompt: 'Chọn đáp án đúng nhất cho câu hỏi trên màn chiếu:',
  },
  {
    type: 'truefalse',
    label: 'Đúng / Sai',
    shortLabel: 'Đúng/Sai',
    description: 'Hỗ trợ 1 mệnh đề đơn hoặc 4 ý a, b, c, d chuẩn chương trình 2018',
    defaultPrompt: 'Xác định tính Đúng / Sai cho các mệnh đề trên màn chiếu:',
  },
  {
    type: 'shortanswer',
    label: 'Trả lời ngắn (TLN)',
    shortLabel: 'TLN',
    description: 'Học sinh nhập kết quả số hoặc câu trả lời ngắn, tự gom nhóm trùng',
    defaultPrompt: 'Nhập đáp án ngắn gọn của em:',
  },
  {
    type: 'photo',
    label: 'Chụp ảnh vở bài tập',
    shortLabel: 'Ảnh vở',
    description: 'Học sinh chụp bài làm gửi thẳng lên màn chiếu để GV nhận xét / chấm',
    defaultPrompt: 'Chụp rõ nét bài làm trong vở của em và gửi lên bảng:',
  },
];
