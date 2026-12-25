import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  Columns2,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  GraduationCap,
  Layers,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  PROVINCIAL_EXAM_GROUPS_2026,
  PROVINCIAL_EXAM_TEMPLATES_2026,
  type ProvincialExamTemplate,
} from '../data/provincialExamTemplates2026';
import { SplitWordExportButton } from '../components/SplitWordExportButton';
import {
  STUDY_GUIDE_FORMATS,
  STUDY_GUIDE_LEVELS,
  analyzeMatrixToOutline,
  countQuestionsInMarkdown,
  extractOutlineFromProvincialTemplate,
  generateStudyGuideSection,
  prepareUploadedMatrixFile,
  type StudyGuideCognitiveLevel,
  type StudyGuideGeneratedSection,
  type StudyGuideOutlineItem,
  type StudyGuideOutlineMeta,
  type StudyGuideQuestionFormat,
  type StudyGuideSolutionMode,
} from '../services/studyGuideService';
import { getActiveApiKeyPool } from '../services/geminiService';
import { MarkdownRenderer, typesetMathJax } from '../components/MarkdownRenderer';
import { exportHtmlToWord, type WordExportLayoutOptions } from '../lib/exportUtils';
import { useMathTypeExport, type WordMathExportMode } from '../utils/mathTypeExport';

type InputSourceTab = 'builtin' | 'upload';
type ExportVersionMode = 'student' | 'teacher';
type ExportVariant = 'standard' | 'no-tables' | 'two-column';

const QUICK_QUESTION_COUNTS = [3, 5, 8, 10] as const;

function slugifyFilenamePart(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

export function StudyGuideMatrixPage() {
  // === INPUT SOURCE STATE ===
  const [sourceTab, setSourceTab] = useState<InputSourceTab>('builtin');

  // Tab 1: Cascading Provincial Matrix selection (Tỉnh/TP -> Khối lớp -> Môn học -> Học kì)
  const initialTemplate = PROVINCIAL_EXAM_TEMPLATES_2026[0];
  const [selectedProvince, setSelectedProvince] = useState<string>(
    initialTemplate?.provinceShort || PROVINCIAL_EXAM_GROUPS_2026[0]?.provinceShort || ''
  );
  const [selectedGrade, setSelectedGrade] = useState<number>(initialTemplate?.grade || 12);
  const [selectedSubject, setSelectedSubject] = useState<string>(initialTemplate?.subject || 'Toán');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTemplate?.id || '');

  // Tab 2: Upload custom matrix file (Image / PDF / DOCX)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadSubjectHint, setUploadSubjectHint] = useState('Toán');
  const [uploadGradeHint, setUploadGradeHint] = useState('Lớp 12');
  const [uploadSemesterHint, setUploadSemesterHint] = useState('Cuối HK1');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // === STEP 1: ANALYSIS & EDITABLE OUTLINE STATE ===
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [outlineMeta, setOutlineMeta] = useState<StudyGuideOutlineMeta | null>(null);
  const [outlineItems, setOutlineItems] = useState<StudyGuideOutlineItem[]>([]);
  const [defaultQuestionCount, setDefaultQuestionCount] = useState<number>(3);
  const [includeTheorySummary, setIncludeTheorySummary] = useState<boolean>(false);
  const [includeSolutions, setIncludeSolutions] = useState<boolean>(false);
  const [solutionStyle, setSolutionStyle] = useState<'brief' | 'detailed'>('brief');
  const effectiveSolutionMode: StudyGuideSolutionMode = includeSolutions ? solutionStyle : 'none';

  // === STEP 2: PARALLEL CHUNKED GENERATION STATE ===
  const [sectionsById, setSectionsById] = useState<Record<string, StudyGuideGeneratedSection>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeGeneratingIndices, setActiveGeneratingIndices] = useState<number[]>([]);
  const [concurrency, setConcurrency] = useState<number>(() => (getActiveApiKeyPool().length >= 2 ? 3 : 2));
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [generationNotice, setGenerationNotice] = useState<string | null>(null);

  const activeControllersRef = useRef<Set<AbortController>>(new Set());
  const pauseRequestedRef = useRef<boolean>(false);
  const sectionsRef = useRef<Record<string, StudyGuideGeneratedSection>>({});
  sectionsRef.current = sectionsById;
  const sectionDomRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // === WORD EXPORT TOOLBAR STATE (Reuses existing exportHtmlToWord & useMathTypeExport) ===
  const [wordMathMode, setWordMathMode] = useState<WordMathExportMode>('omml');
  const [exportVersion, setExportVersion] = useState<ExportVersionMode>('student');
  const [activeExportVariant, setActiveExportVariant] = useState<ExportVariant | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const { isElectronMathTypeAvailable, isExportingMathType, runWithMathTypeState } = useMathTypeExport();
  const studyGuideExportRef = useRef<HTMLDivElement | null>(null);
  const outlineSectionRef = useRef<HTMLDivElement | null>(null);
  const previewSectionRef = useRef<HTMLDivElement | null>(null);

  // === CASCADING FILTERS FOR BUILT-IN PROVINCIAL MATRICES ===
  const templatesInProvince = useMemo(() => {
    return PROVINCIAL_EXAM_TEMPLATES_2026.filter((t) => t.provinceShort === selectedProvince);
  }, [selectedProvince]);

  const availableGrades = useMemo(() => {
    const grades = Array.from(new Set(templatesInProvince.map((t) => t.grade))).sort((a, b) => a - b);
    return grades;
  }, [templatesInProvince]);

  useEffect(() => {
    if (availableGrades.length > 0 && !availableGrades.includes(selectedGrade as ProvincialExamTemplate['grade'])) {
      setSelectedGrade(availableGrades[0]);
    }
  }, [availableGrades, selectedGrade]);

  const templatesInGrade = useMemo(() => {
    return templatesInProvince.filter((t) => t.grade === selectedGrade);
  }, [templatesInProvince, selectedGrade]);

  const availableSubjects = useMemo(() => {
    return Array.from(new Set(templatesInGrade.map((t) => t.subject)));
  }, [templatesInGrade]);

  useEffect(() => {
    if (availableSubjects.length > 0 && !availableSubjects.includes(selectedSubject as ProvincialExamTemplate['subject'])) {
      setSelectedSubject(availableSubjects[0]);
    }
  }, [availableSubjects, selectedSubject]);

  const matchingTemplates = useMemo(() => {
    return templatesInGrade.filter((t) => t.subject === selectedSubject);
  }, [templatesInGrade, selectedSubject]);

  useEffect(() => {
    if (matchingTemplates.length > 0 && !matchingTemplates.some((t) => t.id === selectedTemplateId)) {
      setSelectedTemplateId(matchingTemplates[0].id);
    }
  }, [matchingTemplates, selectedTemplateId]);

  const selectedTemplate = useMemo<ProvincialExamTemplate | undefined>(() => {
    return matchingTemplates.find((t) => t.id === selectedTemplateId) || matchingTemplates[0];
  }, [matchingTemplates, selectedTemplateId]);

  // === DERIVED METRICS ===
  const getSectionQuestionCount = (sec?: StudyGuideGeneratedSection): number => {
    if (!sec) return 0;
    if (typeof sec.generatedQuestionCount === 'number' && sec.generatedQuestionCount >= 0) {
      return sec.generatedQuestionCount;
    }
    return countQuestionsInMarkdown(sec.noi_dung_bai_tap || '');
  };

  const totalQuestions = useMemo(
    () => outlineItems.reduce((sum, item) => sum + (Number(item.so_cau) || 0), 0),
    [outlineItems]
  );

  const totalGeneratedQuestions = useMemo(
    () =>
      outlineItems.reduce((sum, item) => {
        const sec = sectionsById[item.id];
        if (!sec || sec.status === 'idle') return sum;
        return sum + Math.min(item.so_cau, getSectionQuestionCount(sec));
      }, 0),
    [outlineItems, sectionsById]
  );

  const completedCount = useMemo(
    () =>
      outlineItems.filter((item) => {
        const sec = sectionsById[item.id];
        return sec?.status === 'done' && getSectionQuestionCount(sec) >= item.so_cau;
      }).length,
    [outlineItems, sectionsById]
  );

  const shortSectionsCount = useMemo(
    () =>
      outlineItems.filter((item) => {
        const sec = sectionsById[item.id];
        return sec?.status === 'done' && getSectionQuestionCount(sec) < item.so_cau;
      }).length,
    [outlineItems, sectionsById]
  );

  const errorCount = useMemo(
    () => outlineItems.filter((item) => sectionsById[item.id]?.status === 'error').length,
    [outlineItems, sectionsById]
  );

  const hasAnyGeneratedSection = useMemo(
    () =>
      outlineItems.some((item) => {
        const sec = sectionsById[item.id];
        return Boolean(sec && (sec.status === 'done' || sec.noi_dung_bai_tap));
      }),
    [outlineItems, sectionsById]
  );

  const hasIncompleteSections = outlineItems.some((item) => {
    const sec = sectionsById[item.id];
    return !sec || sec.status !== 'done' || getSectionQuestionCount(sec) < item.so_cau;
  });

  const progressPercent =
    totalQuestions > 0
      ? Math.min(100, Math.round((totalGeneratedQuestions / totalQuestions) * 100))
      : outlineItems.length > 0
      ? Math.round((completedCount / outlineItems.length) * 100)
      : 0;

  // Keep exportVersion aligned if user disables solutions completely
  useEffect(() => {
    if (!includeSolutions && exportVersion === 'teacher') {
      setExportVersion('student');
    }
  }, [includeSolutions, exportVersion]);

  const abortAllActiveWorkers = () => {
    activeControllersRef.current.forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch {
        // ignore
      }
    });
    activeControllersRef.current.clear();
  };

  // Cleanup active requests on unmount
  useEffect(() => {
    return () => {
      abortAllActiveWorkers();
    };
  }, []);

  // Re-typeset MathJax only when user toggles preview visibility (Student/Teacher or Theory/Solutions)
  useEffect(() => {
    if (!hasAnyGeneratedSection || !studyGuideExportRef.current) return;
    const timer = window.setTimeout(() => {
      typesetMathJax(studyGuideExportRef.current);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [exportVersion, includeTheorySummary, includeSolutions, solutionStyle]);

  // === STEP 1 HANDLERS ===
  const handleSelectUploadedFile = (file: File | null) => {
    if (!file) {
      setUploadedFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    const valid =
      lower.endsWith('.docx') ||
      lower.endsWith('.pdf') ||
      lower.endsWith('.txt') ||
      /\.(png|jpe?g|webp|bmp)$/i.test(lower) ||
      file.type === 'application/pdf' ||
      file.type.startsWith('image/');
    if (!valid) {
      setAnalysisError('Định dạng file chưa hỗ trợ. Vui lòng chọn ảnh (PNG/JPG/WEBP), PDF hoặc Word (.docx).');
      return;
    }
    setAnalysisError(null);
    setUploadedFile(file);
  };

  const applyParsedOutline = (meta: StudyGuideOutlineMeta, items: StudyGuideOutlineItem[]) => {
    setOutlineMeta(meta);
    setOutlineItems(items);
    setSectionsById({});
    setIsPaused(false);
    setActiveGeneratingIndices([]);
    window.setTimeout(() => {
      outlineSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleAnalyzeMatrix = async (forceAiForBuiltin: boolean = false) => {
    if (isGenerating) {
      pauseRequestedRef.current = true;
      abortAllActiveWorkers();
      setIsGenerating(false);
    }

    setAnalysisError(null);
    setGenerationNotice(null);
    setExportError(null);

    if (sourceTab === 'builtin' && !forceAiForBuiltin) {
      if (!selectedTemplate) {
        setAnalysisError('Vui lòng chọn một mẫu ma trận Sở GD&ĐT trong danh sách.');
        return;
      }
      const instant = extractOutlineFromProvincialTemplate(selectedTemplate, defaultQuestionCount);
      if (instant.items.length > 0) {
        applyParsedOutline(instant.meta, instant.items);
        return;
      }
    }

    setIsAnalyzing(true);
    try {
      if (sourceTab === 'builtin') {
        if (!selectedTemplate) {
          throw new Error('Vui lòng chọn một mẫu ma trận Sở GD&ĐT trong danh sách.');
        }
        const result = await analyzeMatrixToOutline({
          sourceType: 'builtin',
          template: selectedTemplate,
          defaultQuestionCount,
        });
        applyParsedOutline(result.meta, result.items);
      } else {
        if (!uploadedFile) {
          throw new Error('Vui lòng tải lên file ma trận (Ảnh, PDF hoặc Word .docx) trước khi phân tích.');
        }
        const prepared = await prepareUploadedMatrixFile(uploadedFile);
        const result = await analyzeMatrixToOutline({
          sourceType: 'upload',
          uploaded: prepared,
          defaultQuestionCount,
          customMeta: {
            subject: uploadSubjectHint.trim() || undefined,
            grade: uploadGradeHint.trim() || undefined,
            semester: uploadSemesterHint.trim() || undefined,
          },
        });
        applyParsedOutline(result.meta, result.items);
      }
    } catch (err: any) {
      setAnalysisError(err?.message || 'Không thể phân tích ma trận. Vui lòng thử lại.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applyDefaultCountToAll = (nextCount: number) => {
    const safeCount = Math.max(1, Math.min(30, Math.floor(Number(nextCount) || 1)));
    setDefaultQuestionCount(safeCount);
    setOutlineItems((prev) => prev.map((item) => ({ ...item, so_cau: safeCount })));
  };

  const updateOutlineItem = <K extends keyof StudyGuideOutlineItem>(
    id: string,
    field: K,
    value: StudyGuideOutlineItem[K]
  ) => {
    setOutlineItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const adjustItemCount = (id: string, delta: number) => {
    setOutlineItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = Math.max(1, Math.min(30, (Number(item.so_cau) || 1) + delta));
        return { ...item, so_cau: next };
      })
    );
  };

  const deleteOutlineItem = (id: string) => {
    setOutlineItems((prev) => prev.filter((item) => item.id !== id));
    setSectionsById((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const addNewOutlineItem = () => {
    const nextIndex = outlineItems.length + 1;
    const lastChapter = outlineItems[outlineItems.length - 1]?.chu_de || 'Chủ đề bổ sung';
    const newItem: StudyGuideOutlineItem = {
      id: `dang_custom_${Date.now()}_${nextIndex}`,
      chu_de: lastChapter,
      ten_dang_bai: `Dạng bài bổ sung ${nextIndex}`,
      dang_thuc: 'TN nhiều lựa chọn',
      muc_do: 'Hiểu',
      so_cau: defaultQuestionCount,
      mo_ta_bo_sung: '',
    };
    setOutlineItems((prev) => [...prev, newItem]);
  };

  const typesetSingleSectionDom = (outlineId: string) => {
    window.setTimeout(() => {
      const node = sectionDomRefs.current[outlineId];
      if (node) {
        typesetMathJax(node);
      }
    }, 60);
  };

  // === STEP 2: PARALLEL CONCURRENT WORKER POOL WITH LIVE PROGRESS + AUTO RECOVERY ===
  const runChunkedGeneration = async (mode: 'start' | 'resume') => {
    if (!outlineMeta || outlineItems.length === 0) return;

    pauseRequestedRef.current = false;
    setIsPaused(false);
    setIsGenerating(true);
    setGenerationNotice(null);
    setExportError(null);

    const workingSnapshot: Record<string, StudyGuideGeneratedSection> =
      mode === 'start' ? {} : { ...sectionsRef.current };

    if (mode === 'start') {
      setSectionsById({});
    }

    const isItemDone = (item: StudyGuideOutlineItem, sec?: StudyGuideGeneratedSection) =>
      Boolean(sec && sec.status === 'done' && getSectionQuestionCount(sec) >= item.so_cau);

    const pendingIndices: number[] = [];
    for (let i = 0; i < outlineItems.length; i++) {
      const item = outlineItems[i];
      if (mode === 'resume' && isItemDone(item, workingSnapshot[item.id])) {
        continue;
      }
      pendingIndices.push(i);
    }

    if (pendingIndices.length === 0) {
      setIsGenerating(false);
      return;
    }

    window.setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    const executeSingleItem = async (idx: number, useExistingForTopUp: boolean) => {
      const item = outlineItems[idx];
      const existing = useExistingForTopUp ? workingSnapshot[item.id] : undefined;

      setActiveGeneratingIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx].sort((a, b) => a - b)));
      setSectionsById((prev) => ({
        ...prev,
        [item.id]: {
          outlineId: item.id,
          tom_tat_ly_thuyet: existing?.tom_tat_ly_thuyet || '',
          noi_dung_bai_tap: existing?.noi_dung_bai_tap || '',
          dap_an_va_loi_giai: existing?.dap_an_va_loi_giai || '',
          generatedQuestionCount: existing ? getSectionQuestionCount(existing) : 0,
          progressText: `Đang khởi tạo (${item.so_cau} câu — ${item.dang_thuc})...`,
          status: 'generating',
        },
      }));

      const controller = new AbortController();
      activeControllersRef.current.add(controller);

      try {
        const generated = await generateStudyGuideSection({
          item,
          sectionIndex: idx,
          totalSections: outlineItems.length,
          meta: outlineMeta,
          includeTheorySummary,
          includeSolutions,
          solutionMode: effectiveSolutionMode,
          existingSection: existing?.noi_dung_bai_tap
            ? {
                tom_tat_ly_thuyet: existing.tom_tat_ly_thuyet,
                noi_dung_bai_tap: existing.noi_dung_bai_tap,
                dap_an_va_loi_giai: existing.dap_an_va_loi_giai,
              }
            : undefined,
          onProgress: (prog) => {
            const partialSec: StudyGuideGeneratedSection = {
              outlineId: item.id,
              tom_tat_ly_thuyet: prog.tom_tat_ly_thuyet,
              noi_dung_bai_tap: prog.noi_dung_bai_tap,
              dap_an_va_loi_giai: prog.dap_an_va_loi_giai,
              generatedQuestionCount: prog.generatedQuestions,
              progressText: prog.stageText,
              solutionMode: effectiveSolutionMode,
              status: 'generating',
            };
            workingSnapshot[item.id] = partialSec;
            setSectionsById((prev) => ({ ...prev, [item.id]: partialSec }));
          },
          signal: controller.signal,
        });

        const doneSection: StudyGuideGeneratedSection = {
          outlineId: item.id,
          tom_tat_ly_thuyet: generated.tom_tat_ly_thuyet,
          noi_dung_bai_tap: generated.noi_dung_bai_tap,
          dap_an_va_loi_giai: generated.dap_an_va_loi_giai,
          generatedQuestionCount: generated.generatedQuestionCount,
          progressText: undefined,
          solutionMode: generated.solutionMode,
          status: 'done',
        };
        workingSnapshot[item.id] = doneSection;
        setSectionsById((prev) => ({ ...prev, [item.id]: doneSection }));
        typesetSingleSectionDom(item.id);
      } catch (err: any) {
        const isAborted = err?.name === 'AbortError' || pauseRequestedRef.current;
        if (isAborted) {
          const partial = workingSnapshot[item.id];
          const partialCount = getSectionQuestionCount(partial);
          setSectionsById((prev) => ({
            ...prev,
            [item.id]: {
              outlineId: item.id,
              tom_tat_ly_thuyet: partial?.tom_tat_ly_thuyet || prev[item.id]?.tom_tat_ly_thuyet || '',
              noi_dung_bai_tap: partial?.noi_dung_bai_tap || prev[item.id]?.noi_dung_bai_tap || '',
              dap_an_va_loi_giai: partial?.dap_an_va_loi_giai || prev[item.id]?.dap_an_va_loi_giai || '',
              generatedQuestionCount: partialCount,
              progressText: undefined,
              status: partialCount > 0 ? 'done' : 'idle',
            },
          }));
          setIsPaused(true);
          return 'aborted' as const;
        }

        const partial = workingSnapshot[item.id];
        const partialCount = getSectionQuestionCount(partial);
        const errSection: StudyGuideGeneratedSection = {
          outlineId: item.id,
          tom_tat_ly_thuyet: partial?.tom_tat_ly_thuyet || '',
          noi_dung_bai_tap: partial?.noi_dung_bai_tap || '',
          dap_an_va_loi_giai: partial?.dap_an_va_loi_giai || '',
          generatedQuestionCount: partialCount,
          progressText: undefined,
          status: 'error',
          error: err?.message || 'Lỗi khi sinh dạng bài này.',
        };
        workingSnapshot[item.id] = errSection;
        setSectionsById((prev) => ({ ...prev, [item.id]: errSection }));
      } finally {
        activeControllersRef.current.delete(controller);
        setActiveGeneratingIndices((prev) => prev.filter((x) => x !== idx));
      }
      return 'ok' as const;
    };

    const runPool = async (indices: number[], poolSize: number, useExistingForTopUp: boolean) => {
      let cursor = 0;
      const workerCount = Math.max(1, Math.min(poolSize, indices.length));
      const runWorker = async () => {
        while (!pauseRequestedRef.current) {
          const myPos = cursor++;
          if (myPos >= indices.length) break;
          const res = await executeSingleItem(indices[myPos], useExistingForTopUp);
          if (res === 'aborted') break;
        }
      };
      await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    };

    try {
      await runPool(pendingIndices, concurrency, mode === 'resume');

      // Automatic 1-pass sequential recovery for any sections that failed transiently or came up short
      if (!pauseRequestedRef.current) {
        const retryIndices = pendingIndices.filter((idx) => {
          const item = outlineItems[idx];
          return !isItemDone(item, workingSnapshot[item.id]);
        });

        if (retryIndices.length > 0) {
          setGenerationNotice(
            `Đang tự động bổ sung & thử lại tuần tự ${retryIndices.length} dạng bài chưa đủ số câu...`
          );
          await runPool(retryIndices, 1, true);
          if (!pauseRequestedRef.current) {
            const stillMissing = retryIndices.filter((idx) => {
              const item = outlineItems[idx];
              return !isItemDone(item, workingSnapshot[item.id]);
            });
            setGenerationNotice(
              stillMissing.length === 0
                ? null
                : `Còn ${stillMissing.length} dạng bài chưa đủ số câu (do giới hạn AI/mạng). Bạn có thể bấm "Tiếp tục" hoặc "Bổ sung" ở từng dạng.`
            );
          }
        }
      }

      if (pauseRequestedRef.current) {
        setGenerationNotice('Đã tạm dừng biên soạn. Bấm "Tiếp tục" để hoàn tất các câu/dạng còn lại.');
      }
    } finally {
      activeControllersRef.current.clear();
      setIsGenerating(false);
      setActiveGeneratingIndices([]);
    }
  };

  const handlePauseGeneration = () => {
    pauseRequestedRef.current = true;
    abortAllActiveWorkers();
  };

  const handleRegenerateSingleSection = async (
    item: StudyGuideOutlineItem,
    index: number,
    topUpOnly: boolean = false
  ) => {
    if (!outlineMeta || isGenerating || regeneratingId) return;

    const existing = topUpOnly ? sectionsRef.current[item.id] : undefined;
    setRegeneratingId(item.id);
    setGenerationNotice(null);
    setSectionsById((prev) => ({
      ...prev,
      [item.id]: {
        outlineId: item.id,
        tom_tat_ly_thuyet: existing?.tom_tat_ly_thuyet || '',
        noi_dung_bai_tap: existing?.noi_dung_bai_tap || '',
        dap_an_va_loi_giai: existing?.dap_an_va_loi_giai || '',
        generatedQuestionCount: existing ? getSectionQuestionCount(existing) : 0,
        progressText: topUpOnly
          ? `Đang bổ sung các câu còn thiếu đến đủ ${item.so_cau} câu...`
          : `Đang tạo lại đủ ${item.so_cau} câu (${item.dang_thuc})...`,
        status: 'generating',
      },
    }));

    try {
      const generated = await generateStudyGuideSection({
        item,
        sectionIndex: index,
        totalSections: outlineItems.length,
        meta: outlineMeta,
        includeTheorySummary,
        includeSolutions,
        solutionMode: effectiveSolutionMode,
        existingSection: existing?.noi_dung_bai_tap
          ? {
              tom_tat_ly_thuyet: existing.tom_tat_ly_thuyet,
              noi_dung_bai_tap: existing.noi_dung_bai_tap,
              dap_an_va_loi_giai: existing.dap_an_va_loi_giai,
            }
          : undefined,
        onProgress: (prog) => {
          setSectionsById((prev) => ({
            ...prev,
            [item.id]: {
              outlineId: item.id,
              tom_tat_ly_thuyet: prog.tom_tat_ly_thuyet,
              noi_dung_bai_tap: prog.noi_dung_bai_tap,
              dap_an_va_loi_giai: prog.dap_an_va_loi_giai,
              generatedQuestionCount: prog.generatedQuestions,
              progressText: prog.stageText,
              solutionMode: effectiveSolutionMode,
              status: 'generating',
            },
          }));
        },
      });

      setSectionsById((prev) => ({
        ...prev,
        [item.id]: {
          outlineId: item.id,
          tom_tat_ly_thuyet: generated.tom_tat_ly_thuyet,
          noi_dung_bai_tap: generated.noi_dung_bai_tap,
          dap_an_va_loi_giai: generated.dap_an_va_loi_giai,
          generatedQuestionCount: generated.generatedQuestionCount,
          progressText: undefined,
          solutionMode: generated.solutionMode,
          status: 'done',
        },
      }));
      typesetSingleSectionDom(item.id);
    } catch (err: any) {
      setSectionsById((prev) => ({
        ...prev,
        [item.id]: {
          outlineId: item.id,
          tom_tat_ly_thuyet: prev[item.id]?.tom_tat_ly_thuyet || '',
          noi_dung_bai_tap: prev[item.id]?.noi_dung_bai_tap || '',
          dap_an_va_loi_giai: prev[item.id]?.dap_an_va_loi_giai || '',
          generatedQuestionCount: prev[item.id]?.generatedQuestionCount || 0,
          progressText: undefined,
          status: 'error',
          error: err?.message || 'Không thể tạo lại dạng bài này.',
        },
      }));
    } finally {
      setRegeneratingId(null);
    }
  };

  // === WORD EXPORT HANDLER (DIRECTLY REUSES EXISTING exportHtmlToWord) ===
  const handleExportWord = async (variant: ExportVariant) => {
    const el = studyGuideExportRef.current;
    if (!el || !hasAnyGeneratedSection) return;

    setExportError(null);
    setActiveExportVariant(variant);

    const titleSlug = slugifyFilenamePart(
      outlineMeta?.title || `De_cuong_on_tap_${outlineMeta?.subject || 'Toan'}`
    );
    const versionSuffix = exportVersion === 'student' ? 'Ban_Hoc_Sinh' : 'Ban_Giao_Vien';
    const layoutSuffix =
      variant === 'no-tables'
        ? 'Khong_Bang'
        : variant === 'two-column'
        ? '2_Cot'
        : 'Chuan';
    const mathSuffix = wordMathMode === 'mathtype' ? 'MathType' : 'OMML';
    const filename = `${titleSlug}_${versionSuffix}_${layoutSuffix}_${mathSuffix}.docx`;

    const layoutOptions: WordExportLayoutOptions | undefined =
      variant === 'no-tables'
        ? { noTables: true }
        : variant === 'two-column'
        ? { layout: 'two-column', showPageNumbers: true }
        : undefined;

    try {
      await typesetMathJax(el);
      if (wordMathMode === 'mathtype') {
        await runWithMathTypeState(() => exportHtmlToWord(el, filename, 'mathtype', false, layoutOptions));
      } else {
        await exportHtmlToWord(el, filename, 'omml', false, layoutOptions);
      }
    } catch (err: any) {
      setExportError(err?.message || 'Có lỗi xảy ra khi xuất file Word. Vui lòng thử lại.');
    } finally {
      setActiveExportVariant(null);
    }
  };

  const activeGeneratingSummary = useMemo(() => {
    if (activeGeneratingIndices.length === 0) return '';
    if (activeGeneratingIndices.length === 1) {
      const idx = activeGeneratingIndices[0];
      const item = outlineItems[idx];
      return item ? `Dạng ${idx + 1}/${outlineItems.length}: ${item.ten_dang_bai}` : '';
    }
    const labels = activeGeneratingIndices.map((idx) => `Dạng ${idx + 1}`).join(', ');
    return `${activeGeneratingIndices.length} dạng song song (${labels} / ${outlineItems.length})`;
  }, [activeGeneratingIndices, outlineItems]);

  const isExportDisabled = !hasAnyGeneratedSection || activeExportVariant !== null || (wordMathMode === 'mathtype' && isExportingMathType);

  return (
    <div className="min-h-full bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* PAGE HEADER */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <BookOpenCheck className="w-4 h-4" />
              <span>Chuyên môn &amp; Soạn giảng</span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span>GDPT 2018</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Soạn Đề cương ôn tập theo Ma trận
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
              Phân tích ma trận Sở GD&amp;ĐT hoặc file ma trận riêng thành khung dạng bài tùy chỉnh, biên soạn cuốn chiếu từng dạng không cắt cụt và xuất Word chuẩn OMML / MathType.
            </p>
          </div>
          {outlineItems.length > 0 && (
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              <span>{outlineItems.length} dạng bài</span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span>{totalQuestions} câu hỏi</span>
              {hasAnyGeneratedSection && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    Đã xong {completedCount}/{outlineItems.length}
                  </span>
                </>
              )}
            </div>
          )}
        </header>

        {/* STEP 0: MATRIX INPUT SOURCE (2 TABS) */}
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-600 text-white text-xs font-bold tabular-nums">
                1
              </span>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Chọn nguồn Ma trận đầu vào
              </h2>
            </div>

            {/* 2 Source Tabs */}
            <div
              role="tablist"
              className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sourceTab === 'builtin'}
                onClick={() => {
                  setSourceTab('builtin');
                  setAnalysisError(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  sourceTab === 'builtin'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Dùng ma trận có sẵn trong app</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sourceTab === 'upload'}
                onClick={() => {
                  setSourceTab('upload');
                  setAnalysisError(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  sourceTab === 'upload'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Tải ma trận riêng</span>
              </button>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {sourceTab === 'builtin' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      Tỉnh / Thành phố
                    </label>
                    <select
                      value={selectedProvince}
                      onChange={(e) => setSelectedProvince(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {PROVINCIAL_EXAM_GROUPS_2026.map((group) => (
                        <option key={group.code} value={group.provinceShort}>
                          {group.provinceShort} ({group.templates.length} mẫu)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      Khối lớp
                    </label>
                    <select
                      value={selectedGrade}
                      onChange={(e) => setSelectedGrade(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {availableGrades.map((grade) => (
                        <option key={grade} value={grade}>
                          Lớp {grade}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      Môn học
                    </label>
                    <select
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {availableSubjects.map((subject) => (
                        <option key={subject} value={subject}>
                          {subject}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      Học kì / Mẫu ma trận
                    </label>
                    <select
                      value={selectedTemplate?.id || ''}
                      onChange={(e) => setSelectedTemplateId(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {matchingTemplates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.semesterLabel || 'Cuối HK1'} — {tpl.optionLabel.replace(/^[^—]+—\s*/, '')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedTemplate && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {selectedTemplate.departmentHeader}
                      </p>
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{selectedTemplate.subject} {selectedTemplate.grade}</span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span>{selectedTemplate.semesterLabel || 'Cuối HK1'}</span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span>{selectedTemplate.durationMinutes} phút</span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span>{selectedTemplate.totalQuestionsText}</span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span>{selectedTemplate.levelRatioText}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAnalyzeMatrix(false)}
                        disabled={isAnalyzing || !selectedTemplate}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Zap className="w-4 h-4" />
                        <span>Lập khung ngay</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAnalyzeMatrix(true)}
                        disabled={isAnalyzing || !selectedTemplate}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                        title="Dùng Gemini AI tách/gộp dạng bài chi tiết hơn"
                      >
                        {isAnalyzing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        <span>{isAnalyzing ? 'Đang phân tích...' : 'Phân tích bằng AI'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleSelectUploadedFile(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center gap-2.5 px-6 py-8 rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
                    isDraggingFile
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-slate-300 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 bg-slate-50/50 dark:bg-slate-950/40'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.pdf,.docx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      handleSelectUploadedFile(file);
                      e.target.value = '';
                    }}
                  />
                  <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  {uploadedFile ? (
                    <div className="text-center space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {uploadedFile.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {(uploadedFile.size / 1024).toFixed(1)} KB · Nhấn để đổi file khác
                      </p>
                    </div>
                  ) : (
                    <div className="text-center space-y-1">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        Kéo thả hoặc nhấn để chọn file Ma trận của trường / tổ chuyên môn
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Hỗ trợ Ảnh (PNG, JPG, WEBP), PDF và Word (.docx)
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Môn học (gợi ý)
                    </label>
                    <input
                      type="text"
                      value={uploadSubjectHint}
                      onChange={(e) => setUploadSubjectHint(e.target.value)}
                      placeholder="VD: Toán, Vật lý, Ngữ văn..."
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Khối lớp (gợi ý)
                    </label>
                    <input
                      type="text"
                      value={uploadGradeHint}
                      onChange={(e) => setUploadGradeHint(e.target.value)}
                      placeholder="VD: Lớp 12, Lớp 9..."
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Học kì (gợi ý)
                    </label>
                    <input
                      type="text"
                      value={uploadSemesterHint}
                      onChange={(e) => setUploadSemesterHint(e.target.value)}
                      placeholder="VD: Giữa HK1, Cuối HK1, Cuối HK2..."
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  {uploadedFile ? (
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Gỡ file đã chọn</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      AI sẽ tự nhận diện bảng ma trận từ ảnh chụp, PDF hoặc file Word.
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleAnalyzeMatrix(true)}
                    disabled={isAnalyzing || !uploadedFile}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang đọc &amp; phân tích ma trận...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Phân tích file ma trận &amp; Lập khung</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {analysisError && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
            )}
          </div>
        </section>

        {/* STEP 1: EDITABLE OUTLINE CONFIGURATION TABLE */}
        {outlineMeta && (
          <section
            ref={outlineSectionRef}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-600 text-white text-xs font-bold tabular-nums shrink-0">
                  2
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Khung Đề cương ôn tập (Chỉnh sửa trực tiếp)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Nguồn: {outlineMeta.sourceLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={addNewOutlineItem}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600" />
                <span>Thêm dạng bài</span>
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Editable Document Title & Meta */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-6">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Tiêu đề Đề cương
                  </label>
                  <input
                    type="text"
                    value={outlineMeta.title}
                    onChange={(e) => setOutlineMeta({ ...outlineMeta, title: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Môn học
                  </label>
                  <input
                    type="text"
                    value={outlineMeta.subject}
                    onChange={(e) => setOutlineMeta({ ...outlineMeta, subject: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Khối lớp
                  </label>
                  <input
                    type="text"
                    value={outlineMeta.grade}
                    onChange={(e) => setOutlineMeta({ ...outlineMeta, grade: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Học kì
                  </label>
                  <input
                    type="text"
                    value={outlineMeta.semester}
                    onChange={(e) => setOutlineMeta({ ...outlineMeta, semester: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Quick-set Question Count Bar, Inclusion Options & Speed Recommendations */}
              <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      Số câu mặc định mỗi dạng:
                    </span>
                    <div className="inline-flex items-center gap-1">
                      {QUICK_QUESTION_COUNTS.map((num) => (
                        <button
                          key={num}
                          type="button"
                          disabled={isGenerating}
                          onClick={() => applyDefaultCountToAll(num)}
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                            defaultQuestionCount === num
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-500'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        disabled={isGenerating}
                        value={defaultQuestionCount}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val) && val >= 1 && val <= 30) {
                            applyDefaultCountToAll(val);
                          }
                        }}
                        className="w-16 px-2 py-1 text-xs font-semibold text-center tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        aria-label="Tự nhập số câu mặc định"
                      />
                      <span className="text-xs text-slate-500 dark:text-slate-400">câu/dạng</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeTheorySummary}
                        onChange={(e) => setIncludeTheorySummary(e.target.checked)}
                        disabled={isGenerating}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                      />
                      <span>Kèm tóm tắt lý thuyết đầu mỗi dạng</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeSolutions}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setIncludeSolutions(checked);
                            if (checked) {
                              setExportVersion('teacher');
                            }
                          }}
                          disabled={isGenerating}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                        />
                        <span>Kèm đáp án</span>
                      </label>

                      {includeSolutions && (
                        <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700">
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => setSolutionStyle('brief')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                              solutionStyle === 'brief'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            Chỉ bảng đáp án (Vắn tắt)
                          </button>
                          <button
                            type="button"
                            disabled={isGenerating}
                            onClick={() => setSolutionStyle('detailed')}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                              solutionStyle === 'detailed'
                                ? 'bg-amber-600 text-white shadow-2xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            Đáp án &amp; lời giải chi tiết
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Speed Optimization Recommendation */}
                <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/70 text-[11.5px] leading-relaxed text-emerald-900 dark:text-emerald-200">
                  <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold">Khuyến nghị chạy nhanh nhất:</strong> Giữ mặc định{' '}
                    <strong>3 câu/dạng</strong>, <strong>không bật tóm tắt lý thuyết</strong> và{' '}
                    <strong>không kèm đáp án</strong> (hoặc chọn <strong>Chỉ bảng đáp án vắn tắt</strong>) giúp tốc độ biên soạn nhanh gấp 2–3 lần; bật{' '}
                    <strong>chạy song song 2–3 luồng</strong> (4 luồng nếu có nhiều API Key) và xóa bớt dạng bài không cần thiết trước khi tạo.
                  </span>
                </div>
              </div>

              {/* Interactive Configuration Table */}
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                      <th className="py-2.5 px-3 w-[22%]">Chương / Chủ đề</th>
                      <th className="py-2.5 px-3">Tên dạng bài / Đơn vị kiến thức</th>
                      <th className="py-2.5 px-3 w-44">Dạng thức</th>
                      <th className="py-2.5 px-3 w-32">Mức độ</th>
                      <th className="py-2.5 px-3 w-32 text-center">Số câu</th>
                      <th className="py-2.5 px-2 w-12 text-center">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {outlineItems.map((item, idx) => {
                      const secState = sectionsById[item.id]?.status;
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="py-2 px-3 text-center tabular-nums text-xs font-semibold text-slate-500">
                            <div className="flex flex-col items-center gap-0.5">
                              <span>{idx + 1}</span>
                              {secState === 'done' && (
                                <span title="Đã biên soạn">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                </span>
                              )}
                              {secState === 'generating' && (
                                <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                              )}
                              {secState === 'error' && (
                                <span title="Lỗi khi biên soạn">
                                  <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={item.chu_de}
                              disabled={isGenerating}
                              onChange={(e) => updateOutlineItem(item.id, 'chu_de', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs rounded-md border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-emerald-500 bg-transparent focus:bg-white dark:focus:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={item.ten_dang_bai}
                              disabled={isGenerating}
                              onChange={(e) => updateOutlineItem(item.id, 'ten_dang_bai', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs font-medium rounded-md border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-emerald-500 bg-transparent focus:bg-white dark:focus:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.dang_thuc}
                              disabled={isGenerating}
                              onChange={(e) =>
                                updateOutlineItem(item.id, 'dang_thuc', e.target.value as StudyGuideQuestionFormat)
                              }
                              className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                            >
                              {STUDY_GUIDE_FORMATS.map((fmt) => (
                                <option key={fmt} value={fmt}>
                                  {fmt}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.muc_do}
                              disabled={isGenerating}
                              onChange={(e) =>
                                updateOutlineItem(item.id, 'muc_do', e.target.value as StudyGuideCognitiveLevel)
                              }
                              className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                            >
                              {STUDY_GUIDE_LEVELS.map((lvl) => (
                                <option key={lvl} value={lvl}>
                                  {lvl}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <div className="inline-flex items-center justify-center gap-1 w-full">
                              <button
                                type="button"
                                disabled={isGenerating || item.so_cau <= 1}
                                onClick={() => adjustItemCount(item.id, -1)}
                                className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                                title="Giảm 1 câu"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={30}
                                disabled={isGenerating}
                                value={item.so_cau}
                                onChange={(e) => {
                                  const v = Math.max(1, Math.min(30, Number(e.target.value) || 1));
                                  updateOutlineItem(item.id, 'so_cau', v);
                                }}
                                className="w-11 py-1 text-center text-xs font-semibold tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-emerald-500"
                              />
                              <button
                                type="button"
                                disabled={isGenerating || item.so_cau >= 30}
                                onClick={() => adjustItemCount(item.id, 1)}
                                className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                                title="Tăng 1 câu"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() => deleteOutlineItem(item.id)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer transition-colors"
                              title="Xóa dạng bài này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {outlineItems.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                          Chưa có dạng bài nào. Hãy bấm &ldquo;Thêm dạng bài&rdquo; hoặc phân tích lại ma trận.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer Action Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  <span>
                    Tổng cấu hình: <strong className="text-slate-900 dark:text-slate-100">{outlineItems.length} dạng bài</strong> ·{' '}
                    <strong className="text-slate-900 dark:text-slate-100">{totalQuestions} câu hỏi</strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">·</span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <Zap className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Chạy song song:</span>
                    <select
                      value={concurrency}
                      disabled={isGenerating}
                      onChange={(e) => setConcurrency(Number(e.target.value))}
                      className="px-2 py-1 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                    >
                      <option value={1}>1 luồng (An toàn tối đa)</option>
                      <option value={2}>2 luồng (Ổn định — Khuyên dùng)</option>
                      <option value={3}>3 luồng (Nhanh)</option>
                      <option value={4}>4 luồng (Siêu tốc — nhiều API Key)</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {hasAnyGeneratedSection && hasIncompleteSections && !isGenerating && (
                    <button
                      type="button"
                      onClick={() => runChunkedGeneration('resume')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4" />
                      <span>Tiếp tục phần còn lại</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => runChunkedGeneration('start')}
                    disabled={isGenerating || outlineItems.length === 0}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang biên soạn...</span>
                      </>
                    ) : (
                      <>
                        <GraduationCap className="w-4 h-4" />
                        <span>{hasAnyGeneratedSection ? 'Tạo lại toàn bộ Đề cương' : 'Tạo Đề cương ôn tập'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: PROGRESS BAR + SYNCHRONIZED WORD EXPORT TOOLBAR + PREVIEW */}
        {(isGenerating || hasAnyGeneratedSection || isPaused || errorCount > 0) && outlineMeta && (
          <section ref={previewSectionRef} className="space-y-4">
            {/* Live Parallel Progress Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 text-emerald-600 animate-spin shrink-0" />
                  ) : hasIncompleteSections ? (
                    <Pause className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {isGenerating && activeGeneratingSummary
                        ? `Đang biên soạn ${activeGeneratingSummary} (${totalGeneratedQuestions}/${totalQuestions} câu)...`
                        : !hasIncompleteSections
                        ? `Hoàn thành đủ Đề cương (${totalGeneratedQuestions}/${totalQuestions} câu · ${completedCount}/${outlineItems.length} dạng bài)`
                        : isPaused
                        ? `Đang tạm dừng (${totalGeneratedQuestions}/${totalQuestions} câu · ${completedCount}/${outlineItems.length} dạng đủ câu)`
                        : `Đã biên soạn ${totalGeneratedQuestions}/${totalQuestions} câu (${completedCount}/${outlineItems.length} dạng đủ câu${shortSectionsCount > 0 ? `, ${shortSectionsCount} dạng còn thiếu câu` : ''}${errorCount > 0 ? `, ${errorCount} dạng lỗi` : ''})`}
                    </p>
                    {generationNotice && (
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">{generationNotice}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {progressPercent}%
                  </span>
                  {isGenerating ? (
                    <button
                      type="button"
                      onClick={handlePauseGeneration}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>Dừng</span>
                    </button>
                  ) : (
                    hasIncompleteSections && (
                      <button
                        type="button"
                        onClick={() => runChunkedGeneration('resume')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Tiếp tục</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* SYNCHRONIZED WORD EXPORT TOOLBAR (Reuses exportHtmlToWord directly) */}
            {hasAnyGeneratedSection && (
              <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 p-4 shadow-xs space-y-3.5">
                {/* Row 1: 2 Toggles (Formula Format & Export Version) */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  {/* Toggle 1: Word Formula Format */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold text-slate-300 whitespace-nowrap">
                      Định dạng công thức Word:
                    </span>
                    <div className="inline-flex p-0.5 rounded-lg bg-slate-800 border border-slate-700/80">
                      <button
                        type="button"
                        onClick={() => setWordMathMode('omml')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          wordMathMode === 'omml'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Equation (OMML)
                      </button>
                      <button
                        type="button"
                        onClick={() => setWordMathMode('mathtype')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          wordMathMode === 'mathtype'
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Xuất Word (MathType)
                      </button>
                    </div>
                    {wordMathMode === 'mathtype' && (
                      <span className="text-[11px] text-slate-400">
                        {isElectronMathTypeAvailable
                          ? 'Tự động chuyển sang MathType trên máy'
                          : 'Giữ LaTeX sạch ($...$) để Toggle TeX'}
                      </span>
                    )}
                  </div>

                  {/* Toggle 2: Student vs Teacher Version */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-semibold text-slate-300 whitespace-nowrap">
                      Phiên bản xuất:
                    </span>
                    <div className="inline-flex p-0.5 rounded-lg bg-slate-800 border border-slate-700/80">
                      <button
                        type="button"
                        onClick={() => setExportVersion('student')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          exportVersion === 'student'
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Bản Học sinh (Ẩn đáp án)</span>
                      </button>
                      <button
                        type="button"
                        disabled={!includeSolutions}
                        onClick={() => setExportVersion('teacher')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                          exportVersion === 'teacher'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-slate-300 hover:text-white'
                        }`}
                        title={!includeSolutions ? 'Tick chọn "Kèm đáp án" ở khung cấu hình để xuất bản có đáp án' : undefined}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>
                          {solutionStyle === 'brief'
                            ? 'Bản Giáo viên (Kèm bảng đáp án)'
                            : 'Bản Giáo viên (Kèm lời giải)'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Row 2: 3 Export Buttons (Automatically obey BOTH toggles above) */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isExportDisabled}
                    onClick={() => handleExportWord('standard')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {activeExportVariant === 'standard' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>Xuất Đề cương chuẩn (.docx)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExportDisabled}
                    onClick={() => handleExportWord('no-tables')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-slate-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {activeExportVariant === 'no-tables' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4 text-sky-400" />
                    )}
                    <span>Word (Không dạng bảng)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExportDisabled}
                    onClick={() => handleExportWord('two-column')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50 text-slate-100 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {activeExportVariant === 'two-column' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Columns2 className="w-4 h-4 text-amber-400" />
                    )}
                    <span>Word 2 cột (Tiết kiệm giấy)</span>
                  </button>

                  <SplitWordExportButton
                    targetRef={studyGuideExportRef}
                    documentTitle={`${outlineMeta.title || 'Đề cương ôn tập'}${outlineMeta.subject ? ` - ${outlineMeta.subject}` : ''}${outlineMeta.grade ? ` ${outlineMeta.grade}` : ''}`}
                    defaultMathMode={wordMathMode}
                    disabled={isExportDisabled}
                    label="Tải Word từng phần"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  />

                  <span className="ml-auto text-[11px] text-slate-400 hidden xl:inline">
                    Xuất theo đúng cấu hình: {wordMathMode === 'mathtype' ? 'MathType' : 'OMML'} ·{' '}
                    {exportVersion === 'student' ? 'Bản Học sinh' : 'Bản Giáo viên'}
                  </span>
                </div>

                {exportError && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-200 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{exportError}</span>
                  </div>
                )}
              </div>
            )}

            {/* DOCUMENT PREVIEW (A4 PAPER SURFACE — DIRECT EXPORT TARGET) */}
            <div className="bg-slate-100/70 dark:bg-slate-900/60 p-3 sm:p-6 rounded-xl border border-slate-200 dark:border-slate-800">
              <div
                ref={studyGuideExportRef}
                style={{
                  fontFamily: "'Times New Roman', 'Tinos', 'Liberation Serif', Georgia, serif",
                }}
                className="bg-white text-slate-900 max-w-[210mm] mx-auto p-6 sm:p-10 rounded-lg border border-slate-300 shadow-xs space-y-6 font-serif leading-relaxed text-[15px]"
              >
                {/* Standard A4 Vietnamese School Header (Recognized natively by exportHtmlToWord) */}
                <div
                  data-docx-worksheet-header="true"
                  data-department={outlineMeta.departmentHeader || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO'}
                  data-school="TRƯỜNG THPT: ................................................"
                  data-subject-group={`TỔ CHUYÊN MÔN: ${outlineMeta.subject.toUpperCase()}`}
                  data-teacher="Giáo viên: ................................................"
                  data-title={outlineMeta.title}
                  data-lesson={`${outlineMeta.subject} · ${outlineMeta.grade} · ${outlineMeta.semester}`}
                  data-meta={
                    exportVersion === 'student'
                      ? 'Phiên bản Học sinh (Tự luyện)'
                      : solutionStyle === 'brief'
                      ? 'Phiên bản Giáo viên (Kèm Bảng đáp án vắn tắt)'
                      : 'Phiên bản Giáo viên (Kèm Đáp án & Lời giải chi tiết)'
                  }
                  className="border-2 border-slate-800 p-4 bg-white text-xs sm:text-sm text-slate-800 leading-normal"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-slate-300">
                    <div className="text-center space-y-0.5">
                      <div className="uppercase text-[11px] sm:text-xs font-bold tracking-wide text-slate-700">
                        {outlineMeta.departmentHeader || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO'}
                      </div>
                      <div className="uppercase text-xs sm:text-sm font-extrabold text-slate-900">
                        TRƯỜNG THPT: ................................................
                      </div>
                      <div className="text-[11px] font-semibold uppercase text-slate-600">
                        TỔ CHUYÊN MÔN: {outlineMeta.subject}
                      </div>
                    </div>
                    <div className="text-center space-y-0.5">
                      <div className="uppercase text-sm sm:text-base font-extrabold text-slate-900">
                        {outlineMeta.title}
                      </div>
                      <div className="text-xs font-semibold text-slate-700">
                        Môn: {outlineMeta.subject} · {outlineMeta.grade} · {outlineMeta.semester}
                      </div>
                      <div className="text-[11px] italic text-slate-600">
                        {exportVersion === 'student'
                          ? 'Phiên bản Học sinh (Ẩn đáp án)'
                          : solutionStyle === 'brief'
                          ? 'Phiên bản Giáo viên (Kèm Bảng đáp án vắn tắt)'
                          : 'Phiên bản Giáo viên (Kèm Đáp án & Lời giải chi tiết)'}
                      </div>
                    </div>
                  </div>
                  <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs italic text-slate-700">
                    <span>Họ và tên học sinh: ...................................................................</span>
                    <span>Lớp: ....................</span>
                    <span>Ngày: ...../...../202...</span>
                  </div>
                </div>

                {/* Sections rendered progressively — strictly uses <div>, <h2>, <h3>, <p> so exportHtmlToWord parses every block cleanly */}
                <div className="space-y-8">
                  {outlineItems.map((item, idx) => {
                    const sec = sectionsById[item.id];
                    if (!sec || sec.status === 'idle') return null;

                    return (
                      <div
                        key={item.id}
                        ref={(el) => {
                          sectionDomRefs.current[item.id] = el;
                        }}
                        className="space-y-3.5 pb-6 border-b border-slate-200 last:border-b-0 last:pb-0"
                      >
                        {/* Section Heading Row */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-1">
                            <h2 className="text-base sm:text-lg font-bold text-slate-900 uppercase">
                              DẠNG {idx + 1}: {item.ten_dang_bai}
                            </h2>
                            <p className="text-xs italic text-slate-600">
                              <em>
                                ({item.chu_de} · {item.dang_thuc} · Mức độ: {item.muc_do} · {item.so_cau} câu)
                              </em>
                            </p>
                          </div>

                          {/* Small single-section action buttons (excluded from Word export via .no-print & data-no-export) */}
                          <div data-no-export="true" className="no-print font-sans flex items-center gap-1.5 shrink-0 self-start">
                            {sec.status === 'done' && getSectionQuestionCount(sec) < item.so_cau && (
                              <button
                                type="button"
                                onClick={() => handleRegenerateSingleSection(item, idx, true)}
                                disabled={isGenerating || regeneratingId !== null}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                                title={`Hiện có ${getSectionQuestionCount(sec)}/${item.so_cau} câu — bấm để soạn bổ sung các câu còn thiếu`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Bổ sung ({getSectionQuestionCount(sec)}/{item.so_cau} câu)</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRegenerateSingleSection(item, idx, false)}
                              disabled={isGenerating || regeneratingId !== null}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 text-slate-600 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                              title="Tạo lại riêng dạng bài này"
                            >
                              {regeneratingId === item.id || sec.status === 'generating' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                              ) : (
                                <RefreshCw className="w-3.5 h-3.5" />
                              )}
                              <span>Tạo lại dạng này</span>
                            </button>
                          </div>
                        </div>

                        {/* Section Body by Status */}
                        {sec.status === 'generating' && (
                          <div
                            data-no-export="true"
                            className="no-print font-sans flex items-center gap-2.5 py-4 px-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600"
                          >
                            <Loader2 className="w-4 h-4 text-emerald-600 animate-spin shrink-0" />
                            <span>
                              {sec.progressText || `Đang biên soạn ${item.so_cau} câu (${item.dang_thuc} — ${item.muc_do})...`}
                            </span>
                          </div>
                        )}

                        {sec.status === 'error' && (
                          <div
                            data-no-export="true"
                            className="no-print font-sans flex items-center justify-between gap-3 py-3.5 px-4 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
                          >
                            <div className="flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{sec.error || 'Không thể sinh dạng bài này.'}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRegenerateSingleSection(item, idx, getSectionQuestionCount(sec) > 0)}
                              disabled={isGenerating || regeneratingId !== null}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-rose-300 hover:bg-rose-100 font-semibold text-rose-700 cursor-pointer shrink-0"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{getSectionQuestionCount(sec) > 0 ? 'Bổ sung tiếp' : 'Thử lại'}</span>
                            </button>
                          </div>
                        )}

                        {(sec.status === 'done' || Boolean(sec.noi_dung_bai_tap) || Boolean(sec.tom_tat_ly_thuyet)) && (
                          <div className="space-y-4">
                            {includeTheorySummary && sec.tom_tat_ly_thuyet && (
                              <div className="space-y-1.5">
                                <h3 className="text-[15px] font-bold uppercase text-slate-900">
                                  I. Tóm tắt kiến thức &amp; Phương pháp giải
                                </h3>
                                <div>
                                  <MarkdownRenderer className="markdown-body" content={sec.tom_tat_ly_thuyet} />
                                </div>
                              </div>
                            )}

                            {sec.noi_dung_bai_tap && (
                              <div className="space-y-1.5">
                                <h3 className="text-[15px] font-bold uppercase text-slate-900">
                                  {includeTheorySummary && sec.tom_tat_ly_thuyet
                                    ? 'II. Bài tập rèn luyện'
                                    : 'I. Bài tập rèn luyện'}
                                </h3>
                                <div>
                                  <MarkdownRenderer className="markdown-body" content={sec.noi_dung_bai_tap} />
                                </div>
                              </div>
                            )}

                            {exportVersion === 'teacher' && includeSolutions && sec.dap_an_va_loi_giai && (
                              <div className="export-solution-block space-y-1.5 pt-3 border-t border-dashed border-slate-300">
                                <h3 className="text-[15px] font-bold uppercase text-emerald-900">
                                  {includeTheorySummary && sec.tom_tat_ly_thuyet ? 'III.' : 'II.'}{' '}
                                  {(sec.solutionMode || effectiveSolutionMode) === 'brief'
                                    ? 'Bảng đáp án vắn tắt'
                                    : 'Đáp án & Lời giải chi tiết'}
                                </h3>
                                <div>
                                  <MarkdownRenderer className="markdown-body" content={sec.dap_an_va_loi_giai} />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {hasAnyGeneratedSection && (
                  <p className="text-center font-bold pt-4 text-sm text-slate-800">
                    ----- HẾT -----
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* EMPTY STATE HELPER BEFORE FIRST ANALYSIS */}
        {!outlineMeta && !isAnalyzing && (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 p-8 text-center space-y-2">
            <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Chọn mẫu ma trận Sở GD&amp;ĐT hoặc tải file ma trận riêng để bắt đầu
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Sau khi phân tích, bạn có thể tinh chỉnh số câu cho từng dạng bài, biên soạn cuốn chiếu từng dạng và xuất Word bản Học sinh hoặc bản Giáo viên theo chuẩn OMML hoặc MathType.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default StudyGuideMatrixPage;
