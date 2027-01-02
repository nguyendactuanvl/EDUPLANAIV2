import curriculumJson from '../../data/mathCurriculum2018.json';
import type {
  CognitiveLevel,
  CurriculumScope,
  CurriculumTopicMeta,
  CurriculumTypeMeta,
  GroupedQuestionBucket,
  GroupingMode,
  QuestionItem,
} from './types';

interface RawCurriculumType {
  id: string;
  name: string;
}

interface RawCurriculumTopic {
  id: string;
  order: number;
  name: string;
  types: RawCurriculumType[];
}

interface RawCurriculumGrade {
  grade: number;
  gradeId: string;
  gradeName: string;
  topics: RawCurriculumTopic[];
}

interface RawCurriculumData {
  meta: {
    curriculum: string;
    subject: string;
    subjectCode: string;
    version: string;
    cognitiveLevels: Array<{ code: CognitiveLevel; name: string }>;
  };
  grades: RawCurriculumGrade[];
}

export const MATH_CURRICULUM_2018 = curriculumJson as RawCurriculumData;

export const COGNITIVE_LEVEL_META: Record<
  CognitiveLevel,
  { code: CognitiveLevel; label: string; badgeClass: string; activeClass: string }
> = {
  NB: {
    code: 'NB',
    label: 'Nhận biết',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
  },
  TH: {
    code: 'TH',
    label: 'Thông hiểu',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
    activeClass: 'bg-sky-600 text-white border-sky-600 shadow-xs',
  },
  VD: {
    code: 'VD',
    label: 'Vận dụng',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
  },
  VDC: {
    code: 'VDC',
    label: 'Vận dụng cao',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
  },
};

export const SCOPE_OPTIONS: Array<{
  id: CurriculumScope;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'G10',
    label: 'Toán 10',
    shortLabel: 'Lớp 10',
    description: '9 chủ đề GDPT 2018 lớp 10',
  },
  {
    id: 'G11',
    label: 'Toán 11',
    shortLabel: 'Lớp 11',
    description: '9 chủ đề GDPT 2018 lớp 11',
  },
  {
    id: 'G12',
    label: 'Toán 12',
    shortLabel: 'Lớp 12',
    description: '6 chủ đề GDPT 2018 lớp 12',
  },
  {
    id: 'ALL',
    label: 'Tổng hợp 3 khối (Ôn thi TN THPT)',
    shortLabel: 'Cả 3 khối',
    description: 'Toàn bộ Toán 10, 11 và 12',
  },
];

// Build fast lookup maps once at module load
export const TYPE_LOOKUP_MAP = new Map<string, CurriculumTypeMeta>();
export const TOPIC_LOOKUP_MAP = new Map<string, CurriculumTopicMeta>();
export const ALL_TYPES_LIST: CurriculumTypeMeta[] = [];
export const ALL_TOPICS_LIST: CurriculumTopicMeta[] = [];

MATH_CURRICULUM_2018.grades.forEach((g, gradeIdx) => {
  g.topics.forEach((t) => {
    const topicMeta: CurriculumTopicMeta = {
      topicId: t.id,
      topicName: t.name,
      topicOrder: t.order,
      grade: g.grade,
      gradeId: g.gradeId,
      gradeName: g.gradeName,
      gradeOrder: gradeIdx + 1,
      types: t.types.map((tp, typeIdx) => ({
        id: tp.id,
        name: tp.name,
        order: typeIdx + 1,
      })),
    };
    TOPIC_LOOKUP_MAP.set(t.id, topicMeta);
    ALL_TOPICS_LIST.push(topicMeta);

    t.types.forEach((tp, typeIdx) => {
      const typeMeta: CurriculumTypeMeta = {
        typeId: tp.id,
        typeName: tp.name,
        typeOrder: typeIdx + 1,
        topicId: t.id,
        topicName: t.name,
        topicOrder: t.order,
        grade: g.grade,
        gradeId: g.gradeId,
        gradeName: g.gradeName,
        gradeOrder: gradeIdx + 1,
      };
      TYPE_LOOKUP_MAP.set(tp.id, typeMeta);
      ALL_TYPES_LIST.push(typeMeta);
    });
  });
});

export function getTypesForScope(scope: CurriculumScope): CurriculumTypeMeta[] {
  if (scope === 'ALL') return ALL_TYPES_LIST;
  return ALL_TYPES_LIST.filter((t) => t.gradeId === scope);
}

export function getTopicsForScope(scope: CurriculumScope): CurriculumTopicMeta[] {
  if (scope === 'ALL') return ALL_TOPICS_LIST;
  return ALL_TOPICS_LIST.filter((t) => t.gradeId === scope);
}

/**
 * Compact list sent to Gemini prompt to minimize input tokens:
 * One line per type: "G12_T01_D03: Đường tiệm cận của đồ thị hàm số (ngang, đứng, xiên)"
 */
export function buildCompactTypePromptList(scope: CurriculumScope): string {
  return getTypesForScope(scope)
    .map((t) => `${t.typeId}: ${t.typeName}`)
    .join('\n');
}

export function getAllowedTypeIds(scope: CurriculumScope): Set<string> {
  return new Set(getTypesForScope(scope).map((t) => t.typeId));
}

export function resolveTypeMeta(typeId?: string): CurriculumTypeMeta | null {
  if (!typeId || typeId === 'OTHER') return null;
  return TYPE_LOOKUP_MAP.get(typeId) || null;
}

export function normalizeLevel(raw?: string): CognitiveLevel {
  const s = String(raw || '')
    .trim()
    .toUpperCase();
  if (s === 'NB' || s === 'NHẬN BIẾT' || s === 'NHAN BIET') return 'NB';
  if (s === 'TH' || s === 'THÔNG HIỂU' || s === 'THONG HIEU') return 'TH';
  if (s === 'VDC' || s === 'VẬN DỤNG CAO' || s === 'VAN DUNG CAO') return 'VDC';
  if (s === 'VD' || s === 'VẬN DỤNG' || s === 'VAN DUNG') return 'VD';
  return 'TH';
}

/**
 * Reverse-maps each question's `typeId` to curriculum metadata and groups them
 * strictly by GDPT 2018 order (`gradeOrder` -> `topicOrder` -> `typeOrder`),
 * always placing `OTHER` at the very end.
 */
export function groupAndSortQuestions(
  questions: QuestionItem[],
  groupingMode: GroupingMode,
  levelFilter: CognitiveLevel | 'ALL' = 'ALL',
  searchQuery = ''
): GroupedQuestionBucket[] {
  const normSearch = searchQuery.trim().toLowerCase();

  const filtered = questions.filter((q) => {
    if (levelFilter !== 'ALL' && (q.level || 'TH') !== levelFilter) return false;
    if (normSearch) {
      const meta = resolveTypeMeta(q.typeId);
      const haystack = [
        q.id,
        q.sourceFile,
        q.rawContent,
        meta?.topicName || '',
        meta?.typeName || '',
        meta?.gradeName || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(normSearch)) return false;
    }
    return true;
  });

  const buckets = new Map<string, GroupedQuestionBucket>();

  for (const q of filtered) {
    const meta = resolveTypeMeta(q.typeId);
    if (!meta) {
      const key = 'OTHER';
      if (!buckets.has(key)) {
        buckets.set(key, {
          groupKey: key,
          title: 'Khác / Chưa phân loại',
          subtitle: 'Câu hỏi không khớp dạng bài trong phạm vi đã chọn hoặc chưa gắn nhãn AI',
          gradeName: 'Ngoài phạm vi',
          gradeId: 'OTHER',
          gradeOrder: 999,
          topicId: 'OTHER',
          topicOrder: 999,
          topicName: 'Khác / Chưa phân loại',
          typeId: 'OTHER',
          typeOrder: 999,
          typeName: 'Khác / Chưa phân loại',
          isOther: true,
          questions: [],
        });
      }
      buckets.get(key)!.questions.push(q);
      continue;
    }

    if (groupingMode === 'topic') {
      const key = meta.topicId;
      if (!buckets.has(key)) {
        buckets.set(key, {
          groupKey: key,
          title: `${meta.gradeName} • Chủ đề ${meta.topicOrder}: ${meta.topicName}`,
          subtitle: `${meta.topicId}`,
          gradeName: meta.gradeName,
          gradeId: meta.gradeId,
          gradeOrder: meta.gradeOrder,
          topicId: meta.topicId,
          topicOrder: meta.topicOrder,
          topicName: meta.topicName,
          typeOrder: 0,
          isOther: false,
          questions: [],
        });
      }
      buckets.get(key)!.questions.push(q);
    } else {
      const key = meta.typeId;
      if (!buckets.has(key)) {
        buckets.set(key, {
          groupKey: key,
          title: meta.typeName,
          subtitle: `${meta.gradeName} • Chủ đề ${meta.topicOrder}: ${meta.topicName}`,
          gradeName: meta.gradeName,
          gradeId: meta.gradeId,
          gradeOrder: meta.gradeOrder,
          topicId: meta.topicId,
          topicOrder: meta.topicOrder,
          topicName: meta.topicName,
          typeId: meta.typeId,
          typeOrder: meta.typeOrder,
          typeName: meta.typeName,
          isOther: false,
          questions: [],
        });
      }
      buckets.get(key)!.questions.push(q);
    }
  }

  return Array.from(buckets.values()).sort((a, b) => {
    if (a.isOther !== b.isOther) return a.isOther ? 1 : -1;
    if (a.gradeOrder !== b.gradeOrder) return a.gradeOrder - b.gradeOrder;
    if (a.topicOrder !== b.topicOrder) return a.topicOrder - b.topicOrder;
    return a.typeOrder - b.typeOrder;
  });
}
