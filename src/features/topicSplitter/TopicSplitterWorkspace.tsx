import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  FolderTree,
  Upload,
  FileText,
  Trash2,
  Sparkles,
  Pause,
  Play,
  Square,
  ChevronDown,
  ChevronRight,
  Download,
  FileCode2,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ImageIcon,
  Layers,
  Key,
  RefreshCw,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardPaste,
  SlidersHorizontal,
  Edit3,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import MathView from '../../components/MathView';
import { getActiveApiKeyPool, hasActiveApiKey } from '../../services/geminiService';
import {
  COGNITIVE_LEVEL_META,
  SCOPE_OPTIONS,
  getTopicsForScope,
  getTypesForScope,
  groupAndSortQuestions,
  ALL_TOPICS_LIST,
} from './curriculumIndex';
import {
  parsePastedExamText,
  parseSingleExamFile,
} from './questionSplitterParser';
import {
  runBatchTopicTagging,
  type TagAssignment,
} from './batchTaggingEngine';
import {
  exportTopicBucketsToLatex,
  exportTopicBucketsToWord,
} from './topicExportHelpers';
import { repairBrokenTablesInTopicText } from './topicTableHelper';
import type {
  BatchTaggingProgress,
  CognitiveLevel,
  CurriculumScope,
  GroupedQuestionBucket,
  GroupingMode,
  QuestionItem,
  SourceDocumentSummary,
} from './types';

function replaceImageTokensForPreview(
  text: string,
  imageStore: Record<string, string>
): string {
  const repaired = repairBrokenTablesInTopicText(text || '');
  if (!repaired || !repaired.includes('[[IMG_')) return repaired;
  return repaired.replace(/\[\[(IMG_[A-Za-z0-9_]+)\]\]/g, (_full, key) => {
    const src = imageStore[key];
    if (!src) return '';
    return `\n<img src="${src}" alt="Hình vẽ minh họa" />\n`;
  });
}

const INITIAL_PROGRESS: BatchTaggingProgress = {
  phase: 'idle',
  currentBatch: 0,
  totalBatches: 0,
  processedQuestions: 0,
  totalQuestions: 0,
  taggedCount: 0,
  otherCount: 0,
  failedBatchCount: 0,
  statusMessage: '',
};

const PER_GROUP_RENDER_CHUNK = 30;

interface LazyQuestionCardProps {
  q: QuestionItem;
  displayIndex: number;
  imageStore: Record<string, string>;
  showAnswers: boolean;
  showSolutions: boolean;
  allTopicsForSelect: typeof ALL_TOPICS_LIST;
  onUpdateTag: (questionId: string, typeId: string, level: CognitiveLevel) => void;
}

const LazyQuestionCard: React.FC<LazyQuestionCardProps> = React.memo(
  ({
    q,
    displayIndex,
    imageStore,
    showAnswers,
    showSolutions,
    allTopicsForSelect,
    onUpdateTag,
  }) => {
    const [isEditingTag, setIsEditingTag] = useState(false);
    const level: CognitiveLevel = q.level || 'TH';
    const levelMeta = COGNITIVE_LEVEL_META[level];
    const stemPreview = useMemo(
      () => replaceImageTokensForPreview(q.stem || q.rawContent, imageStore),
      [q.stem, q.rawContent, imageStore]
    );
    const solutionPreview = useMemo(
      () =>
        showSolutions && q.solution
          ? replaceImageTokensForPreview(q.solution, imageStore)
          : '',
      [showSolutions, q.solution, imageStore]
    );

    return (
      <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 hover:border-sky-300 dark:hover:border-sky-700/70 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-blue-600 text-white text-xs font-bold tabular-nums">
              Câu {displayIndex}.
            </span>
            <span
              className={cn(
                'inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold',
                levelMeta.badgeClass
              )}
              title={levelMeta.label}
            >
              {level} • {levelMeta.label}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium">
              <FileText className="w-3 h-3 text-slate-400" />
              {q.sourceCode} • Câu gốc {q.originalNumber}
            </span>
            {q.imageTokens.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium">
                <ImageIcon className="w-3 h-3" />
                {q.imageTokens.length} ảnh
              </span>
            )}
            {q.manuallyEdited && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                Đã sửa tay
              </span>
            )}
            {q.tagError && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-medium"
                title={q.tagError}
              >
                <AlertCircle className="w-3 h-3" />
                Lỗi AI
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsEditingTag((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 hover:text-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-300 border border-transparent hover:border-sky-200 dark:hover:border-sky-800 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            {isEditingTag ? 'Đóng sửa nhãn' : 'Đổi nhãn'}
          </button>
        </div>

        {isEditingTag && (
          <div className="mb-3 p-2.5 rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 flex flex-col sm:flex-row gap-2">
            <select
              value={q.typeId || 'OTHER'}
              onChange={(e) => onUpdateTag(q.id, e.target.value, level)}
              className="flex-1 min-w-0 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="OTHER">OTHER — Khác / Chưa phân loại</option>
              {allTopicsForSelect.map((topic) => (
                <optgroup
                  key={topic.topicId}
                  label={`${topic.gradeName} • CĐ ${topic.topicOrder}: ${topic.topicName}`}
                >
                  {topic.types.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.id} — {tp.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <select
              value={level}
              onChange={(e) =>
                onUpdateTag(q.id, q.typeId || 'OTHER', e.target.value as CognitiveLevel)
              }
              className="sm:w-36 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="NB">NB — Nhận biết</option>
              <option value="TH">TH — Thông hiểu</option>
              <option value="VD">VD — Vận dụng</option>
              <option value="VDC">VDC — Vận dụng cao</option>
            </select>
          </div>
        )}

        <div className="text-[14.5px] text-slate-900 dark:text-slate-100 leading-relaxed">
          <MathView content={stemPreview} preserveOriginalNumbering />
        </div>

        {q.kind === 'mcq' && Array.isArray(q.options) && q.options.length > 0 && (
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-1">
            {q.options.map((opt) => {
              const isRight = showAnswers && opt.isCorrect;
              return (
                <div
                  key={opt.label}
                  className={cn(
                    'flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg text-[14px] border',
                    isRight
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-200'
                      : 'bg-slate-50/70 border-slate-100 text-slate-800 dark:bg-slate-800/40 dark:border-slate-800 dark:text-slate-200'
                  )}
                >
                  <span
                    className={cn(
                      'font-bold shrink-0',
                      isRight ? 'underline text-emerald-700 dark:text-emerald-300' : ''
                    )}
                  >
                    {opt.label}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <MathView
                      content={replaceImageTokensForPreview(opt.text, imageStore)}
                      inline
                      preserveOriginalNumbering
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {q.kind === 'tf' && Array.isArray(q.tfStatements) && q.tfStatements.length > 0 && (
          <div className="mt-2.5 space-y-1.5 pl-1">
            {q.tfStatements.map((st) => (
              <div
                key={st.label}
                className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[14px]"
              >
                <span className="font-bold text-slate-700 dark:text-slate-200 shrink-0">
                  {st.label})
                </span>
                <div className="flex-1 min-w-0">
                  <MathView
                    content={replaceImageTokensForPreview(st.text, imageStore)}
                    inline
                    preserveOriginalNumbering
                  />
                </div>
                {showAnswers && st.isCorrect !== undefined && (
                  <span
                    className={cn(
                      'shrink-0 px-2 py-0.5 rounded text-[11px] font-bold',
                      st.isCorrect
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    )}
                  >
                    {st.isCorrect ? 'Đúng' : 'Sai'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        {q.kind === 'sa' && showAnswers && q.correctAnswer && (
          <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            Đáp án ngắn: <span className="font-mono">{q.correctAnswer}</span>
          </div>
        )}

        {showSolutions && solutionPreview && (
          <div className="mt-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-[11px] font-bold uppercase tracking-wide text-sky-700 dark:text-sky-400 mb-1">
              Lời giải chi tiết
            </div>
            <div className="text-[13.5px] text-slate-800 dark:text-slate-200 leading-relaxed">
              <MathView content={solutionPreview} preserveOriginalNumbering />
            </div>
          </div>
        )}
      </div>
    );
  }
);

export function TopicSplitterWorkspace() {
  const [inputMode, setInputMode] = useState<'files' | 'paste'>('files');
  const [sources, setSources] = useState<SourceDocumentSummary[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [imageStore, setImageStore] = useState<Record<string, string>>({});
  const [pasteLabel, setPasteLabel] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [isParsingFiles, setIsParsingFiles] = useState(false);
  const [parseStatusText, setParseStatusText] = useState('');
  const [uploadErrors, setUploadErrors] = useState<Array<{ fileName: string; reason: string }>>([]);
  const [isDragging, setIsDragging] = useState(false);
  const nextSourceIndexRef = useRef(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [scope, setScope] = useState<CurriculumScope>('G12');
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('topic');
  const [batchSize, setBatchSize] = useState<number>(18);

  const [progress, setProgress] = useState<BatchTaggingProgress>(INITIAL_PROGRESS);
  const isPausedRef = useRef(false);
  const isCancelledRef = useRef(false);
  const [apiKeyCount, setApiKeyCount] = useState(() => getActiveApiKeyPool().length);

  const [levelFilter, setLevelFilter] = useState<CognitiveLevel | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAnswers, setShowAnswers] = useState(true);
  const [showSolutions, setShowSolutions] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [groupRenderLimits, setGroupRenderLimits] = useState<Record<string, number>>({});
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setToastMsg({ type, text });
    window.setTimeout(() => {
      setToastMsg((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  useEffect(() => {
    const refreshKeys = () => setApiKeyCount(getActiveApiKeyPool().length);
    window.addEventListener('api-key-updated', refreshKeys);
    window.addEventListener('api-key-pool-updated', refreshKeys);
    window.addEventListener('storage', refreshKeys);
    return () => {
      window.removeEventListener('api-key-updated', refreshKeys);
      window.removeEventListener('api-key-pool-updated', refreshKeys);
      window.removeEventListener('storage', refreshKeys);
    };
  }, []);

  const scopedTypesCount = useMemo(() => getTypesForScope(scope).length, [scope]);
  const scopedTopicsCount = useMemo(() => getTopicsForScope(scope).length, [scope]);
  const scopedTopicsForSelect = useMemo(() => getTopicsForScope(scope), [scope]);

  const groupedBuckets = useMemo(
    () => groupAndSortQuestions(questions, groupingMode, levelFilter, searchQuery),
    [questions, groupingMode, levelFilter, searchQuery]
  );

  const stats = useMemo(() => {
    let tagged = 0;
    let other = 0;
    let nb = 0;
    let th = 0;
    let vd = 0;
    let vdc = 0;
    for (const q of questions) {
      if (q.tagged || q.manuallyEdited) {
        if (q.typeId && q.typeId !== 'OTHER') tagged++;
        else other++;
      }
      if (q.level === 'NB') nb++;
      else if (q.level === 'TH') th++;
      else if (q.level === 'VD') vd++;
      else if (q.level === 'VDC') vdc++;
    }
    return {
      totalFiles: sources.length,
      totalQuestions: questions.length,
      totalImages: Object.keys(imageStore).length,
      tagged,
      other,
      nb,
      th,
      vd,
      vdc,
      untagged: questions.filter((q) => !q.tagged && !q.manuallyEdited).length,
    };
  }, [questions, sources.length, imageStore]);

  const isRunning =
    progress.phase === 'running' ||
    progress.phase === 'waiting' ||
    progress.phase === 'retrying' ||
    progress.phase === 'paused';

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const allFiles = Array.from(fileList || []);
    if (allFiles.length === 0) return;

    const supportedRe = /\.(docx|doc|pdf|txt|tex|md|html|htm)$/i;
    const supportedMimes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain',
      'text/markdown',
      'text/html',
      'application/x-tex',
    ];

    const validFiles: File[] = [];
    const batchErrors: Array<{ fileName: string; reason: string }> = [];

    for (const f of allFiles) {
      const mime = (f.type || '').toLowerCase();
      if (supportedRe.test(f.name) || supportedMimes.includes(mime)) {
        validFiles.push(f);
      } else {
        batchErrors.push({
          fileName: f.name,
          reason: 'Định dạng chưa hỗ trợ (hỗ trợ .docx, .pdf, .txt, .tex, .md, .html).',
        });
      }
    }

    if (validFiles.length === 0) {
      setUploadErrors(batchErrors);
      showToast('error', 'Vui lòng chọn file .docx, .pdf, .txt, .tex, .md hoặc .html.');
      return;
    }

    setIsParsingFiles(true);
    setUploadErrors(batchErrors);
    const addedSummaries: SourceDocumentSummary[] = [];
    const addedQuestions: QuestionItem[] = [];
    const addedImages: Record<string, string> = {};

    try {
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        setParseStatusText(`Đang tách đề (${i + 1}/${validFiles.length}): ${file.name}…`);
        const srcIdx = nextSourceIndexRef.current++;
        try {
          const parsed = await parseSingleExamFile(file, srcIdx, {
            onProgress: (status) =>
              setParseStatusText(`(${i + 1}/${validFiles.length}) ${file.name}: ${status}`),
          });
          addedSummaries.push(parsed.summary);
          addedQuestions.push(...parsed.questions);
          Object.assign(addedImages, parsed.imageStore);
        } catch (err: any) {
          const reason = err?.message || 'Lỗi không xác định khi đọc file.';
          batchErrors.push({ fileName: file.name, reason });
          setUploadErrors([...batchErrors]);
          showToast('error', `Không đọc được file "${file.name}": ${reason}`);
        }
      }

      if (addedSummaries.length > 0) {
        setSources((prev) => [...prev, ...addedSummaries]);
        setQuestions((prev) => [...prev, ...addedQuestions]);
        setImageStore((prev) => ({ ...prev, ...addedImages }));
        showToast(
          'success',
          `Đã nạp ${addedSummaries.length} đề thi — tách thành công ${addedQuestions.length} câu hỏi!`
        );
      }
    } finally {
      setIsParsingFiles(false);
      setParseStatusText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPastedExam = () => {
    if (!pasteText.trim()) {
      showToast('error', 'Hãy dán nội dung đề thi trước khi nhấn Tách câu.');
      return;
    }
    const srcIdx = nextSourceIndexRef.current++;
    const parsed = parsePastedExamText(pasteText, srcIdx, pasteLabel);
    if (parsed.questions.length === 0) {
      showToast('error', 'Chưa nhận diện được câu hỏi. Hãy đảm bảo có nhãn "Câu 1.", "Bài 1." hoặc \\begin{ex}...');
      return;
    }
    setSources((prev) => [...prev, parsed.summary]);
    setQuestions((prev) => [...prev, ...parsed.questions]);
    setPasteText('');
    setPasteLabel('');
    showToast(
      'success',
      `Đã tách "${parsed.summary.fileName}" thành ${parsed.questions.length} câu hỏi!`
    );
  };

  const handleRemoveSource = (sourceIndex: number) => {
    if (isRunning) return;
    const target = sources.find((s) => s.sourceIndex === sourceIndex);
    setSources((prev) => prev.filter((s) => s.sourceIndex !== sourceIndex));
    setQuestions((prev) => prev.filter((q) => q.sourceIndex !== sourceIndex));
    if (target) {
      const suffix = `_${target.sourceCode}`;
      setImageStore((prev) => {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!k.endsWith(suffix)) next[k] = v;
        }
        return next;
      });
    }
  };

  const handleClearAll = () => {
    if (isRunning) return;
    setSources([]);
    setQuestions([]);
    setImageStore({});
    setUploadErrors([]);
    setExpandedKeys(new Set());
    setGroupRenderLimits({});
    setProgress(INITIAL_PROGRESS);
    nextSourceIndexRef.current = 1;
  };

  const applyBatchAssignments = useCallback(
    (assignments: TagAssignment[], failedIds: string[], errorMessage?: string) => {
      const map = new Map<string, TagAssignment>();
      for (const a of assignments) map.set(a.id, a);
      const failSet = new Set(failedIds);

      setQuestions((prev) =>
        prev.map((q) => {
          const hit = map.get(q.id);
          if (hit) {
            return {
              ...q,
              typeId: hit.typeId,
              level: hit.level,
              tagged: true,
              tagError: undefined,
            };
          }
          if (failSet.has(q.id)) {
            return {
              ...q,
              typeId: q.manuallyEdited ? q.typeId : 'OTHER',
              level: q.level || 'TH',
              tagged: true,
              tagError: errorMessage || 'AI không trả về nhãn cho câu này',
            };
          }
          return q;
        })
      );
    },
    []
  );

  const startTagging = async (mode: 'all' | 'other_only') => {
    if (questions.length === 0) {
      showToast('error', 'Chưa có câu hỏi nào. Vui lòng nạp đề ở Bước 1.');
      return;
    }
    if (!hasActiveApiKey()) {
      window.dispatchEvent(new CustomEvent('show-api-key-modal'));
      showToast('info', 'Vui lòng cấu hình Gemini API Key để bắt đầu phân loại AI.');
      return;
    }

    const targets =
      mode === 'other_only'
        ? questions.filter(
            (q) => !q.manuallyEdited && (!q.tagged || !q.typeId || q.typeId === 'OTHER' || q.tagError)
          )
        : questions.filter((q) => !q.manuallyEdited);

    if (targets.length === 0) {
      showToast('info', 'Tất cả câu hỏi đều đã được gắn nhãn hợp lệ!');
      return;
    }

    isPausedRef.current = false;
    isCancelledRef.current = false;

    const finalResult = await runBatchTopicTagging({
      questions: targets,
      scope,
      batchSize,
      interBatchDelayMs: 1500,
      controller: {
        isPaused: () => isPausedRef.current,
        isCancelled: () => isCancelledRef.current,
      },
      onProgress: (p) => setProgress(p),
      onBatchComplete: applyBatchAssignments,
    });

    if (finalResult.phase === 'done') {
      showToast('success', finalResult.statusMessage);
    } else if (finalResult.phase === 'error') {
      showToast('error', finalResult.statusMessage);
    }
  };

  const handleTogglePause = () => {
    if (!isRunning) return;
    isPausedRef.current = !isPausedRef.current;
    setProgress((prev) => ({
      ...prev,
      phase: isPausedRef.current ? 'paused' : 'running',
      statusMessage: isPausedRef.current
        ? `Đang tạm dừng ở lô ${prev.currentBatch}/${prev.totalBatches} — ${prev.processedQuestions}/${prev.totalQuestions} câu`
        : `Tiếp tục phân loại lô ${prev.currentBatch}/${prev.totalBatches}…`,
    }));
  };

  const handleCancel = () => {
    isCancelledRef.current = true;
    isPausedRef.current = false;
  };

  const handleUpdateQuestionTag = useCallback(
    (questionId: string, typeId: string, level: CognitiveLevel) => {
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === questionId
            ? {
                ...q,
                typeId,
                level,
                manuallyEdited: true,
                tagged: true,
                tagError: undefined,
              }
            : q
        )
      );
    },
    []
  );

  const toggleGroup = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedKeys(new Set(groupedBuckets.map((b) => b.groupKey)));
  };

  const collapseAll = () => {
    setExpandedKeys(new Set());
  };

  const handleExportWord = async (
    bucketsToExport: GroupedQuestionBucket[],
    title: string,
    mode: 'omml' | 'mathtype',
    busyKey: string
  ) => {
    if (bucketsToExport.length === 0) return;
    setExportingKey(busyKey);
    try {
      await exportTopicBucketsToWord({
        title,
        buckets: bucketsToExport,
        imageStore,
        includeAnswers: showAnswers,
        includeSolutions: showSolutions,
        includeSourceBadge: true,
        wordMathMode: mode,
      });
      showToast(
        'success',
        `Đã xuất file Word (${mode === 'mathtype' ? 'MathType' : 'OMML'}): ${title}`
      );
    } catch (err: any) {
      showToast('error', `Lỗi xuất Word: ${err?.message || 'Không xác định'}`);
    } finally {
      setExportingKey(null);
    }
  };

  const handleExportLatex = (
    bucketsToExport: GroupedQuestionBucket[],
    title: string
  ) => {
    if (bucketsToExport.length === 0) return;
    try {
      exportTopicBucketsToLatex({
        title,
        buckets: bucketsToExport,
        imageStore,
        includeAnswers: showAnswers,
        includeSolutions: showSolutions,
        includeSourceBadge: true,
      });
      showToast('success', `Đã tải xuống file LaTeX (.tex): ${title}`);
    } catch (err: any) {
      showToast('error', `Lỗi xuất LaTeX: ${err?.message || 'Không xác định'}`);
    }
  };

  const progressPct =
    progress.totalQuestions > 0
      ? Math.min(100, Math.round((progress.processedQuestions / progress.totalQuestions) * 100))
      : 0;

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 p-3 sm:p-5 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {toastMsg && (
          <div
            className={cn(
              'fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-sm font-medium',
              toastMsg.type === 'success' && 'bg-emerald-600 text-white border-emerald-500',
              toastMsg.type === 'error' && 'bg-rose-600 text-white border-rose-500',
              toastMsg.type === 'info' && 'bg-slate-800 text-white border-slate-700'
            )}
          >
            {toastMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toastMsg.text}</span>
          </div>
        )}

        <div className="rounded-2xl bg-gradient-to-r from-[#132c56] via-[#173a70] to-[#1d4ed8] text-white p-5 sm:p-6 shadow-md border border-sky-400/20">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-white/15 ring-1 ring-white/25 flex items-center justify-center shrink-0">
                <FolderTree className="w-6 h-6 text-sky-200" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                  Tách đề theo Chuyên đề / Dạng bài (GDPT 2018)
                </h1>
                <p className="text-xs sm:text-sm text-sky-100/85 mt-1 max-w-3xl">
                  Xử lý cùng lúc 10+ đề thi (200–400 câu hỏi): tách câu cục bộ ngay trên trình duyệt,
                  gắn nhãn AI theo lô tiết kiệm token và xuất trọn bộ hoặc từng chuyên đề ra Word
                  (OMML / MathType) &amp; LaTeX.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0">
              <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-lg font-bold tabular-nums leading-tight">{stats.totalFiles}</div>
                <div className="text-[11px] text-sky-100/80">Đề nguồn</div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-lg font-bold tabular-nums leading-tight">{stats.totalQuestions}</div>
                <div className="text-[11px] text-sky-100/80">Tổng số câu</div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-lg font-bold tabular-nums leading-tight text-emerald-300">
                  {stats.tagged}
                </div>
                <div className="text-[11px] text-sky-100/80">Đã phân loại</div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
                <div className="text-lg font-bold tabular-nums leading-tight text-amber-200">
                  {stats.totalImages}
                </div>
                <div className="text-[11px] text-sky-100/80">Ảnh/Hình vẽ</div>
              </div>
            </div>
          </div>
        </div>

        {/* STEP 1 */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-900/50">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                Nạp nhiều đề &amp; Tách câu cục bộ
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInputMode('files')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors',
                  inputMode === 'files'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                )}
              >
                <Upload className="w-3.5 h-3.5" />
                Tải nhiều file
              </button>
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors',
                  inputMode === 'paste'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                )}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                Dán văn bản
              </button>
              {sources.length > 0 && (
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa hết
                </button>
              )}
            </div>
          </div>

          <div className="p-5 space-y-4">
            {inputMode === 'files' ? (
              <label
                htmlFor="topic-splitter-file-input"
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    handleFilesSelected(e.dataTransfer.files);
                  }
                }}
                className={cn(
                  'block rounded-xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all',
                  isDragging
                    ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                    : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/40',
                  isParsingFiles && 'pointer-events-none opacity-80'
                )}
              >
                <input
                  id="topic-splitter-file-input"
                  ref={fileInputRef}
                  type="file"
                  multiple
                  disabled={isParsingFiles}
                  accept=".docx,.pdf,.txt,.tex,.md,.html,.htm,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  className="sr-only"
                  onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
                />
                {isParsingFiles ? (
                  <div className="flex flex-col items-center gap-2 text-blue-700 dark:text-blue-300">
                    <Loader2 className="w-8 h-8 animate-spin" />
                    <p className="text-sm font-semibold">{parseStatusText || 'Đang bóc tách đề thi…'}</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Kéo thả cùng lúc nhiều file đề thi (.docx, .pdf, .txt, .tex) hoặc bấm để chọn
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                      Tự động bảo toàn 100% công thức Toán (OMML, MathType, LaTeX), đáp án A/B/C/D,
                      câu Đúng/Sai, lời giải và hình ảnh đi kèm (hỗ trợ cả .docx, .pdf, .txt, .tex, .md, .html).
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-2px_rgba(37,99,235,0.4)] transition-all hover:-translate-y-0.5">
                      <Upload className="w-3.5 h-3.5" />
                      Chọn file từ máy tính
                    </span>
                  </div>
                )}
              </label>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={pasteLabel}
                    onChange={(e) => setPasteLabel(e.target.value)}
                    placeholder="Tên đề (tuỳ chọn), ví dụ: Đề thi thử Sở Hà Nội 2026"
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddPastedExam}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shadow-xs"
                  >
                    <Layers className="w-4 h-4" />
                    Tách &amp; Thêm vào danh sách
                  </button>
                </div>
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={6}
                  placeholder="Dán nội dung đề thi (hỗ trợ cả định dạng Câu 1. ... A. ... B. ... hoặc mã LaTeX \begin{ex}...\end{ex})…"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {uploadErrors.length > 0 && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3.5 text-xs text-rose-800 dark:text-rose-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    Có {uploadErrors.length} file chưa đọc được:
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadErrors([])}
                    className="text-rose-600 dark:text-rose-300 hover:underline font-medium cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
                <ul className="list-disc pl-5 space-y-1">
                  {uploadErrors.map((e, i) => (
                    <li key={`${e.fileName}-${i}`}>
                      <strong>{e.fileName}:</strong> {e.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {sources.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold">
                    Đã nạp {sources.length} đề thi — Tổng cộng{' '}
                    <span className="text-blue-600 dark:text-blue-400 font-bold">
                      {stats.totalQuestions} câu hỏi
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sources.map((src) => (
                    <div
                      key={src.sourceIndex}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                      title={src.notice || src.fileName}
                    >
                      <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px]">
                        {src.sourceCode}
                      </span>
                      <span className="font-medium text-slate-800 dark:text-slate-100 max-w-[190px] truncate">
                        {src.fileName}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {src.questionCount} câu
                      </span>
                      {src.imageCount > 0 && (
                        <span className="text-indigo-600 dark:text-indigo-400 tabular-nums">
                          • {src.imageCount} ảnh
                        </span>
                      )}
                      {src.mathTypeFormulaCount ? (
                        <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                          • {src.mathTypeFormulaCount} MT
                        </span>
                      ) : null}
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => handleRemoveSource(src.sourceIndex)}
                        className="text-slate-400 hover:text-rose-500 disabled:opacity-40 cursor-pointer"
                        title="Xóa đề này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* STEP 2 & STEP 3 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2.5 bg-slate-50/60 dark:bg-slate-900/50">
              <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                Cấu hình phân loại (GDPT 2018)
              </h2>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Phạm vi khối lớp
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SCOPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isRunning}
                      onClick={() => setScope(opt.id)}
                      className={cn(
                        'p-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60',
                        scope === opt.id
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 ring-1 ring-blue-500'
                          : 'border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700'
                      )}
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {opt.shortLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {opt.id === 'ALL' ? 'Ôn thi TN THPT' : opt.label}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                    Mức độ gom nhóm
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGroupingMode('topic')}
                      className={cn(
                        'px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors',
                        groupingMode === 'topic'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300'
                      )}
                    >
                      Theo Chủ đề
                      <span className="block text-[10px] font-normal opacity-80">
                        topicId ({scopedTopicsCount})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupingMode('type')}
                      className={cn(
                        'px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors',
                        groupingMode === 'type'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300'
                      )}
                    >
                      Theo Dạng bài
                      <span className="block text-[10px] font-normal opacity-80">
                        typeId ({scopedTypesCount})
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Kích thước mỗi lô AI
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[15, 18, 20].map((size) => (
                      <button
                        key={size}
                        type="button"
                        disabled={isRunning}
                        onClick={() => setBatchSize(size)}
                        className={cn(
                          'py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-60 tabular-nums',
                          batchSize === size
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                        )}
                      >
                        {size} câu
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/70 text-[11.5px] text-sky-900 dark:text-sky-200">
                Tối ưu Token: mỗi lượt gọi chỉ gửi rút gọn{' '}
                <strong>{scopedTypesCount} dạng bài</strong> ({scope === 'ALL' ? 'Toán 10–11–12' : scope}) •
                nghỉ <strong>1,5s</strong> giữa các lô.
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                  Gắn nhãn AI theo lô
                </h2>
              </div>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('show-api-key-modal'))}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                title="Quản lý xoay vòng API Key"
              >
                <Key className="w-3 h-3" />
                {apiKeyCount > 0 ? `${apiKeyCount} key` : 'Chưa có key'}
              </button>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={isRunning || questions.length === 0}
                  onClick={() => startTagging('all')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-bold shadow-sm disabled:opacity-50 cursor-pointer transition-all"
                >
                  {isRunning ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {isRunning ? 'Đang chạy…' : `Phân loại AI (${questions.length} câu)`}
                </button>

                {!isRunning && (stats.other > 0 || stats.untagged > 0) && stats.tagged > 0 && (
                  <button
                    type="button"
                    onClick={() => startTagging('other_only')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Chạy lại các câu chưa khớp / lỗi ({stats.other + stats.untagged} câu)
                  </button>
                )}

                {progress.phase !== 'idle' && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span
                        className={cn(
                          'font-semibold truncate',
                          progress.phase === 'retrying' && 'text-amber-600 dark:text-amber-400',
                          progress.phase === 'error' && 'text-rose-600 dark:text-rose-400',
                          progress.phase === 'done' && 'text-emerald-600 dark:text-emerald-400',
                          (progress.phase === 'running' ||
                            progress.phase === 'waiting' ||
                            progress.phase === 'paused') &&
                            'text-blue-700 dark:text-blue-300'
                        )}
                      >
                        {progress.statusMessage}
                      </span>
                      <span className="font-bold tabular-nums shrink-0 text-slate-700 dark:text-slate-200">
                        {progressPct}%
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          progress.phase === 'done' && 'bg-emerald-500',
                          progress.phase === 'error' && 'bg-rose-500',
                          progress.phase === 'retrying' && 'bg-amber-500',
                          progress.phase === 'paused' && 'bg-slate-500',
                          (progress.phase === 'running' || progress.phase === 'waiting') &&
                            'bg-blue-600'
                        )}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-3 tabular-nums">
                        <span>
                          Khớp: <strong className="text-emerald-600">{progress.taggedCount}</strong>
                        </span>
                        <span>
                          Khác: <strong className="text-slate-700 dark:text-slate-200">{progress.otherCount}</strong>
                        </span>
                        {progress.failedBatchCount > 0 && (
                          <span className="text-rose-600">
                            Lỗi lô: <strong>{progress.failedBatchCount}</strong>
                          </span>
                        )}
                      </div>

                      {isRunning && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleTogglePause}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer font-semibold"
                          >
                            {progress.phase === 'paused' ? (
                              <>
                                <Play className="w-3 h-3 text-emerald-600" />
                                Tiếp tục
                              </>
                            ) : (
                              <>
                                <Pause className="w-3 h-3 text-amber-600" />
                                Tạm dừng
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleCancel}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 cursor-pointer font-semibold"
                          >
                            <Square className="w-3 h-3" />
                            Hủy
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Tự động xoay vòng key trong danh sách và thử lại 3 lần (3s → 6s → 12s) nếu gặp lỗi
                giới hạn 429. Câu đã sửa tay được giữ nguyên không bị ghi đè.
              </p>
            </div>
          </section>
        </div>

        {/* STEP 4 */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-900/50">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                4
              </span>
              <h2 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                Xem trước theo {groupingMode === 'topic' ? 'Chủ đề' : 'Dạng bài'} &amp; Xuất file
              </h2>
              {groupedBuckets.length > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold tabular-nums">
                  {groupedBuckets.length} nhóm
                </span>
              )}
            </div>

            {groupedBuckets.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exportingKey !== null}
                  onClick={() =>
                    handleExportWord(
                      groupedBuckets,
                      `TachDe_Theo_${groupingMode === 'topic' ? 'ChuDe' : 'DangBai'}_${scope}`,
                      'omml',
                      '__ALL_OMML__'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {exportingKey === '__ALL_OMML__' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Word (OMML) trọn bộ
                </button>
                <button
                  type="button"
                  disabled={exportingKey !== null}
                  onClick={() =>
                    handleExportWord(
                      groupedBuckets,
                      `TachDe_Theo_${groupingMode === 'topic' ? 'ChuDe' : 'DangBai'}_${scope}`,
                      'mathtype',
                      '__ALL_MT__'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {exportingKey === '__ALL_MT__' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Word (MathType) trọn bộ
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleExportLatex(
                      groupedBuckets,
                      `TachDe_Theo_${groupingMode === 'topic' ? 'ChuDe' : 'DangBai'}_${scope}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  LaTeX (.tex)
                </button>
              </div>
            )}
          </div>

          <div className="p-5 space-y-4">
            {questions.length > 0 && (
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLevelFilter('ALL')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors',
                      levelFilter === 'ALL'
                        ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    )}
                  >
                    Tất cả ({questions.length})
                  </button>
                  {(['NB', 'TH', 'VD', 'VDC'] as CognitiveLevel[]).map((lvl) => {
                    const meta = COGNITIVE_LEVEL_META[lvl];
                    const count =
                      lvl === 'NB'
                        ? stats.nb
                        : lvl === 'TH'
                        ? stats.th
                        : lvl === 'VD'
                        ? stats.vd
                        : stats.vdc;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setLevelFilter(lvl)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors tabular-nums',
                          levelFilter === lvl ? meta.activeClass : meta.badgeClass
                        )}
                      >
                        {lvl} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm nội dung, mã câu…"
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100 w-48 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showAnswers}
                      onChange={(e) => setShowAnswers(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Đáp án
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showSolutions}
                      onChange={(e) => setShowSolutions(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    Lời giải
                  </label>
                  <button
                    type="button"
                    onClick={expandAll}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    title="Mở tất cả nhóm"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                    Mở hết
                  </button>
                  <button
                    type="button"
                    onClick={collapseAll}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    title="Thu gọn tất cả để tiết kiệm RAM"
                  >
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                    Thu gọn
                  </button>
                </div>
              </div>
            )}

            {questions.length === 0 ? (
              <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                <FolderTree className="w-10 h-10 mx-auto mb-2 opacity-35" />
                <p className="text-sm font-medium">Chưa có dữ liệu câu hỏi.</p>
                <p className="text-xs mt-1">
                  Hãy tải lên file đề thi (.docx, .txt, .tex) hoặc dán văn bản ở Bước 1 để bắt đầu.
                </p>
              </div>
            ) : groupedBuckets.length === 0 ? (
              <div className="py-10 text-center text-slate-500 dark:text-slate-400 text-sm">
                Không có câu hỏi nào khớp bộ lọc hiện tại.
              </div>
            ) : (
              <div className="space-y-3">
                {groupedBuckets.map((bucket) => {
                  const isOpen = expandedKeys.has(bucket.groupKey);
                  const renderLimit =
                    groupRenderLimits[bucket.groupKey] || PER_GROUP_RENDER_CHUNK;
                  const visibleQuestions = isOpen
                    ? bucket.questions.slice(0, renderLimit)
                    : [];
                  const remainingCount = bucket.questions.length - visibleQuestions.length;

                  return (
                    <div
                      key={bucket.groupKey}
                      className={cn(
                        'rounded-xl border overflow-hidden transition-colors',
                        bucket.isOther
                          ? 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/30'
                          : 'border-slate-200 dark:border-slate-700/90 bg-white dark:bg-slate-900'
                      )}
                    >
                      <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/80 dark:bg-slate-800/50 hover:bg-sky-50/60 dark:hover:bg-slate-800 transition-colors">
                        <button
                          type="button"
                          onClick={() => toggleGroup(bucket.groupKey)}
                          className="flex-1 min-w-0 flex items-start sm:items-center gap-2.5 text-left cursor-pointer"
                        >
                          {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  'px-1.5 py-0.5 rounded font-mono text-[10px] font-bold',
                                  bucket.isOther
                                    ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                                    : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                )}
                              >
                                {bucket.groupKey}
                              </span>
                              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                                {bucket.title}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                                {bucket.questions.length} câu
                              </span>
                            </div>
                            {bucket.subtitle && bucket.subtitle !== bucket.groupKey && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {bucket.subtitle}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
                          <button
                            type="button"
                            disabled={exportingKey !== null}
                            onClick={() =>
                              handleExportWord(
                                [bucket],
                                bucket.title,
                                'omml',
                                `${bucket.groupKey}_omml`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer disabled:opacity-50"
                            title="Tải riêng nhóm này ra Word (OMML)"
                          >
                            {exportingKey === `${bucket.groupKey}_omml` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Download className="w-3 h-3" />
                            )}
                            Word OMML
                          </button>
                          <button
                            type="button"
                            disabled={exportingKey !== null}
                            onClick={() =>
                              handleExportWord(
                                [bucket],
                                bucket.title,
                                'mathtype',
                                `${bucket.groupKey}_mt`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer disabled:opacity-50"
                            title="Tải riêng nhóm này ra Word (MathType)"
                          >
                            {exportingKey === `${bucket.groupKey}_mt` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Download className="w-3 h-3" />
                            )}
                            MathType
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportLatex([bucket], bucket.title)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Tải riêng nhóm này ra LaTeX (.tex)"
                          >
                            <FileCode2 className="w-3 h-3" />
                            .tex
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="p-3.5 sm:p-4 space-y-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-950/40">
                          {visibleQuestions.map((q, idx) => (
                            <LazyQuestionCard
                              key={q.id}
                              q={q}
                              displayIndex={idx + 1}
                              imageStore={imageStore}
                              showAnswers={showAnswers}
                              showSolutions={showSolutions}
                              allTopicsForSelect={scopedTopicsForSelect}
                              onUpdateTag={handleUpdateQuestionTag}
                            />
                          ))}
                          {remainingCount > 0 && (
                            <div className="pt-1 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setGroupRenderLimits((prev) => ({
                                    ...prev,
                                    [bucket.groupKey]: renderLimit + PER_GROUP_RENDER_CHUNK,
                                  }))
                                }
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer shadow-2xs"
                              >
                                Xem thêm {Math.min(remainingCount, PER_GROUP_RENDER_CHUNK)} câu
                                (còn {remainingCount} câu ẩn để tiết kiệm RAM)
                              </button>
                            </div>
                          )}
                          {showAnswers &&
                            (() => {
                              const answered = bucket.questions
                                .map((q, idx) => ({
                                  num: idx + 1,
                                  ans: (q.correctAnswer || '').trim(),
                                }))
                                .filter((it) => Boolean(it.ans));
                              if (answered.length === 0) return null;
                              const isCompact = Math.max(...answered.map((a) => a.ans.length)) <= 8;
                              return (
                                <div className="mt-3 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 mb-2">
                                    Bảng đáp án ({answered.length} câu)
                                  </div>
                                  {isCompact ? (
                                    <div className="overflow-x-auto space-y-2">
                                      {Array.from(
                                        { length: Math.ceil(answered.length / 10) },
                                        (_, chunkIdx) => {
                                          const chunk = answered.slice(
                                            chunkIdx * 10,
                                            chunkIdx * 10 + 10
                                          );
                                          return (
                                            <table
                                              key={chunkIdx}
                                              className="w-full border-collapse text-xs"
                                            >
                                              <tbody>
                                                <tr>
                                                  <th className="border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 px-2 py-1 text-left font-bold w-16">
                                                    Câu
                                                  </th>
                                                  {chunk.map((it) => (
                                                    <th
                                                      key={it.num}
                                                      className="border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/70 px-2 py-1 text-center font-bold tabular-nums"
                                                    >
                                                      {it.num}
                                                    </th>
                                                  ))}
                                                </tr>
                                                <tr>
                                                  <th className="border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 text-left font-bold">
                                                    Đáp án
                                                  </th>
                                                  {chunk.map((it) => (
                                                    <td
                                                      key={it.num}
                                                      className="border border-slate-300 dark:border-slate-600 px-2 py-1 text-center font-bold text-blue-700 dark:text-blue-300"
                                                    >
                                                      {it.ans}
                                                    </td>
                                                  ))}
                                                </tr>
                                              </tbody>
                                            </table>
                                          );
                                        }
                                      )}
                                    </div>
                                  ) : (
                                    <div className="overflow-x-auto">
                                      <table className="w-full border-collapse text-xs">
                                        <thead>
                                          <tr className="bg-slate-100 dark:bg-slate-800">
                                            <th className="border border-slate-300 dark:border-slate-600 px-2 py-1 text-center w-16">
                                              Câu
                                            </th>
                                            <th className="border border-slate-300 dark:border-slate-600 px-2 py-1 text-left">
                                              Đáp án
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {answered.map((it) => (
                                            <tr key={it.num}>
                                              <td className="border border-slate-300 dark:border-slate-600 px-2 py-1 text-center font-bold tabular-nums">
                                                Câu {it.num}
                                              </td>
                                              <td className="border border-slate-300 dark:border-slate-600 px-2 py-1 font-medium text-slate-800 dark:text-slate-200">
                                                {it.ans}
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default TopicSplitterWorkspace;
