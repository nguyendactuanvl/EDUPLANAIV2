import React, { useState, useRef, useMemo, useEffect, useCallback } from "react";
import {
  Sparkles,
  Upload,
  Camera,
  Copy,
  Check,
  RefreshCw,
  FileDown,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  X,
  Trash2,
  Plus,
  Layers,
  Repeat,
  TrendingUp,
  Globe,
  GitBranch,
  Lightbulb,
  BookOpenCheck,
  Printer,
  BookmarkPlus,
  Image as ImageIcon,
  Wand2,
  Crop,
  Clipboard,
  RotateCcw,
} from "lucide-react";
import { apiFetch } from "../lib/apiFetch";
import { exportHtmlToWord } from "../lib/exportUtils";
import { SplitWordExportButton } from "./SplitWordExportButton";
import { useMathTypeExport } from "../utils/mathTypeExport";
import { printElement } from "../lib/print";
import { saveToHistory } from "../lib/history";
import { MathView } from "./MathView";
import { typesetMathJax } from "./MarkdownRenderer";
import { ErrorBoundary } from "./ErrorBoundary";
import { ApiErrorBanner } from "./ApiErrorBanner";
import { ImageCropperModal } from "./ImageCropperModal";
import { cn } from "../lib/cn";
import {
  ExerciseDevMode,
  TargetFormat2018,
  CognitiveLevel,
  ExerciseAnalysis,
  DevelopedExerciseItem,
  MODE_LABELS,
  FORMAT_2018_LABELS,
  COGNITIVE_LEVEL_LABELS,
  buildExerciseCopyLatex,
  buildExportMarkdownFromDevelopedExercises,
} from "../lib/exerciseDeveloperPrompts";

const QUICK_INSTRUCTION_CHIPS = [
  { label: "+ Thêm tham số m", text: "Thêm tham số $m$ phù hợp với dạng toán" },
  { label: "+ Giải theo cách trắc nghiệm nhanh", text: "Lời giải trình bày theo hướng trắc nghiệm nhanh, có mẹo tính gọn" },
  { label: "+ Chỉ dùng kiến thức cơ bản", text: "Chỉ sử dụng kiến thức cơ bản trong sách giáo khoa, phù hợp học sinh trung bình" },
  { label: "+ Đổi số liệu chẵn, dễ tính nhẩm", text: "Đổi số liệu chẵn, nghiệm nguyên đẹp, dễ tính nhẩm" },
];

const SAMPLE_EXERCISES = [
  {
    label: "Toán 12 · Cực trị hàm bậc ba",
    content:
      "Tìm các điểm cực trị của hàm số $y = x^3 - 3x^2 - 9x + 5$ và tính giá trị cực đại, giá trị cực tiểu của hàm số đó.",
  },
  {
    label: "Toán 11 · Phương trình lượng giác",
    content:
      "Giải phương trình lượng giác $\\cos\\left(2x - \\frac{\\pi}{3}\\right) = \\frac{1}{2}$ trên đoạn $[0; 2\\pi]$.",
  },
  {
    label: "Toán 10 · Vectơ & Tọa độ Oxy",
    content:
      "Trong mặt phẳng tọa độ $Oxy$, cho tam giác $ABC$ có $A(1; 2)$, $B(4; -2)$, $C(-3; 5)$. Tìm tọa độ trọng tâm $G$ và tính góc $\\widehat{BAC}$.",
  },
];

const MODE_CARDS: {
  id: ExerciseDevMode;
  title: string;
  desc: string;
  icon: typeof Repeat;
}[] = [
  {
    id: "similar",
    title: "Tạo bài tương tự (Đẳng cấu)",
    desc: "Giữ nguyên dạng toán và độ khó, thay đổi số liệu hoặc hàm số.",
    icon: Repeat,
  },
  {
    id: "convert_format",
    title: "Chuyển đổi định dạng (GDPT 2018)",
    desc: "Chuyển sang Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý hoặc Trả lời ngắn.",
    icon: Layers,
  },
  {
    id: "cognitive_level",
    title: "Phát triển theo bậc nhận thức",
    desc: "Nâng hoặc hạ mức độ: Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao.",
    icon: TrendingUp,
  },
  {
    id: "real_world_stem",
    title: "Thực tế hóa (Bối cảnh STEM)",
    desc: "Lồng ghép bài toán vào tình huống thực tế kỹ thuật, kinh tế, đời sống.",
    icon: Globe,
  },
  {
    id: "scaffolding",
    title: "Phân rã dẫn dắt (Scaffolding)",
    desc: "Chia bài khó thành chuỗi 2–3 câu hỏi nhỏ dẫn dắt từ dễ đến khó.",
    icon: GitBranch,
  },
];

const QUANTITY_OPTIONS = [1, 3, 5, 10] as const;

type ExportScope = "worksheet_only" | "with_solutions";
type WordLayoutPreset = "standard" | "hide-borders" | "no-tables" | "two-column";

function buildCardQuestionMarkdown(item: DevelopedExerciseItem): string {
  const parts: string[] = [item.question];
  if (item.options && item.options.length > 0) {
    parts.push("");
    for (const opt of item.options) {
      parts.push(opt);
      parts.push("");
    }
  }
  return parts.join("\n").trim();
}

export function ExerciseDeveloper() {
  // Left Column: Source Input & OCR State
  const [sourceExercise, setSourceExercise] = useState<string>("");
  const [showSourcePreview, setShowSourcePreview] = useState<boolean>(false);
  const [originalImagePreview, setOriginalImagePreview] = useState<string | null>(null);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [isImageCropped, setIsImageCropped] = useState<boolean>(false);
  const [isCropperOpen, setIsCropperOpen] = useState<boolean>(false);
  const [isDragOverImage, setIsDragOverImage] = useState<boolean>(false);
  const [isOcrLoading, setIsOcrLoading] = useState<boolean>(false);
  const [ocrNotice, setOcrNotice] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const ocrRequestIdRef = useRef<number>(0);

  // Camera modal state
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Control Panel State
  const [mode, setMode] = useState<ExerciseDevMode>("similar");
  const [targetFormat, setTargetFormat] = useState<TargetFormat2018>("mc4");
  const [targetCognitiveLevel, setTargetCognitiveLevel] = useState<CognitiveLevel>("VD");
  const [quantity, setQuantity] = useState<number>(3);
  const [preferNiceNumbers, setPreferNiceNumbers] = useState<boolean>(true);
  const [includeSolution, setIncludeSolution] = useState<boolean>(true);
  const [includeTransformationNote, setIncludeTransformationNote] = useState<boolean>(true);

  // Expandable Custom Instruction State
  const [isCustomInstructionOpen, setIsCustomInstructionOpen] = useState<boolean>(false);
  const [customInstruction, setCustomInstruction] = useState<string>("");

  // Generation & Results State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null);
  const [error, setError] = useState<any>(null);
  const [analysis, setAnalysis] = useState<ExerciseAnalysis | null>(null);
  const [exercises, setExercises] = useState<DevelopedExerciseItem[]>([]);

  // Per-card visibility & copy feedback
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Export Bar State
  const [exportScope, setExportScope] = useState<ExportScope>("with_solutions");
  const [wordLayout, setWordLayout] = useState<WordLayoutPreset>("standard");
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);
  const exportContainerRef = useRef<HTMLDivElement | null>(null);
  const { isExportingMathType } = useMathTypeExport();

  // Clean up webcam stream on unmount or close
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Run OCR via Gemini Vision endpoint (with request-id guard against stale responses after cropping)
  const runImageOcr = useCallback(
    async (
      dataUrl: string,
      mimeType: string,
      options?: { isCroppedResult?: boolean; keepOriginal?: boolean }
    ) => {
      const reqId = ++ocrRequestIdRef.current;
      if (!options?.keepOriginal) {
        setOriginalImagePreview(dataUrl);
      }
      setUploadedImagePreview(dataUrl);
      setIsImageCropped(Boolean(options?.isCroppedResult));
      setIsOcrLoading(true);
      setOcrNotice(null);
      setPasteHint(null);
      setError(null);
      try {
        const response = await apiFetch("/api/exercise-developer/ocr", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType,
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (ocrRequestIdRef.current !== reqId) return;
        if (!response.ok) {
          throw new Error(data?.error || "Không thể trích xuất đề bài từ hình ảnh.");
        }
        if (data?.extractedText) {
          setSourceExercise(data.extractedText);
          setShowSourcePreview(true);
          setOcrNotice(
            options?.isCroppedResult
              ? "Đã trích xuất đề bài từ vùng ảnh vừa cắt. Giáo viên có thể kiểm tra và chỉnh sửa trước khi phát triển."
              : "Đã trích xuất công thức LaTeX từ ảnh. Bạn có thể bấm \"Cắt ảnh\" để khoanh đúng 1 câu nếu ảnh chụp nhiều bài."
          );
        }
      } catch (err: any) {
        if (ocrRequestIdRef.current !== reqId) return;
        setError(err?.message || "Lỗi nhận diện ảnh bài tập.");
      } finally {
        if (ocrRequestIdRef.current === reqId) {
          setIsOcrLoading(false);
        }
      }
    },
    []
  );

  const handleImageFileSelected = useCallback(
    (file: File | null) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setError("Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP).");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        if (result) {
          runImageOcr(result, file.type || "image/png");
        }
      };
      reader.readAsDataURL(file);
    },
    [runImageOcr]
  );

  // Global window paste listener (Ctrl+V / Cmd+V anywhere on the page, matching ExerciseSolver)
  useEffect(() => {
    const handleGlobalPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith("image/")) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            const file = new File([blob], `clipboard_${Date.now()}.png`, {
              type: blob.type || "image/png",
            });
            handleImageFileSelected(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", handleGlobalPaste);
    return () => window.removeEventListener("paste", handleGlobalPaste);
  }, [handleImageFileSelected]);

  const handlePasteClipboardButton = async () => {
    setPasteHint(null);
    setError(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        setPasteHint("Hãy nhấn phím tắt Ctrl + V (hoặc Cmd + V) ở bất kỳ đâu trên trang để dán ảnh trực tiếp.");
        return;
      }
      const clipItems = await navigator.clipboard.read();
      for (const item of clipItems) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File([blob], `clipboard_${Date.now()}.png`, { type: imageType });
          handleImageFileSelected(file);
          return;
        }
      }
      // Fallback: check plain text in clipboard if no image found
      if (typeof navigator.clipboard.readText === "function") {
        const clipText = (await navigator.clipboard.readText()).trim();
        if (clipText) {
          setSourceExercise(clipText);
          setShowSourcePreview(true);
          setPasteHint("Đã dán nội dung văn bản từ Clipboard vào ô bài tập gốc.");
          return;
        }
      }
      setPasteHint("Chưa thấy ảnh trong Clipboard. Chụp màn hình (Win+Shift+S) rồi nhấn Ctrl + V để dán trực tiếp.");
    } catch {
      setPasteHint("Trình duyệt chặn đọc Clipboard bằng nút bấm — hãy nhấn trực tiếp phím Ctrl + V (hoặc Cmd + V) trên trang này!");
    }
  };

  const handleCropComplete = (croppedDataUrl: string) => {
    setIsCropperOpen(false);
    if (!croppedDataUrl) return;
    runImageOcr(croppedDataUrl, "image/png", {
      isCroppedResult: true,
      keepOriginal: true,
    });
  };

  const handleRestoreOriginalImage = () => {
    if (!originalImagePreview) return;
    runImageOcr(originalImagePreview, "image/png", {
      isCroppedResult: false,
      keepOriginal: true,
    });
  };

  const handleDropImage = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOverImage(false);
    const file = e.dataTransfer?.files?.[0] || null;
    if (file && file.type.startsWith("image/")) {
      handleImageFileSelected(file);
    }
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Trình duyệt hiện tại không hỗ trợ camera trực tiếp. Vui lòng dùng nút Tải ảnh.");
      setIsCameraOpen(true);
      return;
    }
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError("Không thể truy cập camera. Hãy cấp quyền camera hoặc tải ảnh từ máy.");
    }
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setIsCameraOpen(false);
    setCameraError(null);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    handleCloseCamera();
    runImageOcr(dataUrl, "image/jpeg");
  };

  const handleAppendQuickChip = (chipText: string) => {
    setCustomInstruction((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chipText;
      if (trimmed.toLowerCase().includes(chipText.toLowerCase())) return prev;
      const separator = /[.;,]$/.test(trimmed) ? " " : "; ";
      return `${trimmed}${separator}${chipText}`;
    });
  };

  // Main Generate Handler
  const handleGenerate = async () => {
    if (!sourceExercise.trim()) {
      setError("Vui lòng nhập nội dung bài tập gốc hoặc tải ảnh đề bài trước khi phát triển.");
      return;
    }
    setIsGenerating(true);
    setError(null);

    try {
      const response = await apiFetch("/api/exercise-developer/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceExercise: sourceExercise.trim(),
          mode,
          targetFormat,
          targetCognitiveLevel,
          quantity,
          preferNiceNumbers,
          includeSolution,
          includeTransformationNote,
          customInstruction: customInstruction.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || "Không thể phát triển bài tập lúc này. Vui lòng thử lại.");
      }

      const nextExercises: DevelopedExerciseItem[] = Array.isArray(data?.exercises) ? data.exercises : [];
      setAnalysis(data?.analysis || null);
      setExercises(nextExercises);

      // Initialize per-card toggle state based on checkboxes
      const nextSol: Record<string, boolean> = {};
      const nextNote: Record<string, boolean> = {};
      nextExercises.forEach((ex) => {
        nextSol[ex.id] = includeSolution;
        nextNote[ex.id] = includeTransformationNote;
      });
      setOpenSolutions(nextSol);
      setOpenNotes(nextNote);
    } catch (err: any) {
      setError(err?.message || "Đã xảy ra lỗi khi phát triển bài tập.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Per-card Regenerate Handler (always passes customInstruction at highest priority!)
  const handleRegenerateSingle = async (idx: number) => {
    if (!sourceExercise.trim() || regeneratingIndex !== null || isGenerating) return;
    setRegeneratingIndex(idx);
    setError(null);

    try {
      const response = await apiFetch("/api/exercise-developer/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceExercise: sourceExercise.trim(),
          mode,
          targetFormat,
          targetCognitiveLevel,
          preferNiceNumbers,
          includeSolution,
          includeTransformationNote,
          customInstruction: customInstruction.trim(),
          exerciseIndex: idx,
          existingExercises: exercises,
          analysis,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || "Không thể tạo lại câu này. Vui lòng thử lại.");
      }
      if (data?.exercise) {
        const updatedItem: DevelopedExerciseItem = data.exercise;
        setExercises((prev) => prev.map((item, i) => (i === idx ? updatedItem : item)));
        setOpenSolutions((prev) => ({ ...prev, [updatedItem.id]: includeSolution }));
        setOpenNotes((prev) => ({ ...prev, [updatedItem.id]: includeTransformationNote }));
      }
    } catch (err: any) {
      setError(err?.message || "Lỗi khi tạo lại bài tập.");
    } finally {
      setRegeneratingIndex(null);
    }
  };

  const handleCopyLatex = async (item: DevelopedExerciseItem, idx: number) => {
    const latexText = buildExerciseCopyLatex(item, idx, Boolean(openSolutions[item.id] ?? true));
    try {
      await navigator.clipboard.writeText(latexText);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((curr) => (curr === item.id ? null : curr)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const modeSummaryLabel = useMemo(() => {
    if (mode === "convert_format") return `${MODE_LABELS[mode]} — ${FORMAT_2018_LABELS[targetFormat]}`;
    if (mode === "cognitive_level") return `${MODE_LABELS[mode]} — ${COGNITIVE_LEVEL_LABELS[targetCognitiveLevel]}`;
    return MODE_LABELS[mode];
  }, [mode, targetFormat, targetCognitiveLevel]);

  const exportMarkdown = useMemo(
    () =>
      buildExportMarkdownFromDevelopedExercises(analysis, exercises, {
        exportScope,
        includeTransformationNotes: false,
        modeLabel: modeSummaryLabel,
      }),
    [analysis, exercises, exportScope, modeSummaryLabel]
  );

  // Trigger MathJax typeset on the hidden export container whenever exportMarkdown changes
  useEffect(() => {
    if (!exportMarkdown || !exportContainerRef.current) return;
    const timer = window.setTimeout(() => {
      if (exportContainerRef.current) {
        typesetMathJax(exportContainerRef.current);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [exportMarkdown]);

  const handleExportWord = async (mathMode: "omml" | "mathtype") => {
    if (!exportContainerRef.current || exercises.length === 0) return;
    setIsExportingWord(true);
    try {
      await typesetMathJax(exportContainerRef.current);
      await new Promise((r) => setTimeout(r, 120));

      const rawTopic = (analysis?.topic || "Phat_trien_bai_tap")
        .replace(/[:\\/*?"<>|]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60);
      const scopeTag = exportScope === "worksheet_only" ? "Phieu_bai_tap" : "De_va_Loi_giai";
      const mathTag = mathMode === "mathtype" ? " (MathType)" : "";
      const layoutTag =
        wordLayout === "no-tables"
          ? " (Khong dang bang)"
          : wordLayout === "two-column"
          ? " (2 cot)"
          : wordLayout === "hide-borders"
          ? " (Khong ke bang)"
          : "";

      const layoutOpts =
        wordLayout === "no-tables"
          ? { noTables: true }
          : wordLayout === "two-column"
          ? { layout: "two-column" as const, showPageNumbers: true }
          : wordLayout === "hide-borders"
          ? { hideTableBorders: true }
          : undefined;

      await exportHtmlToWord(
        exportContainerRef.current,
        `${rawTopic} - ${scopeTag}${mathTag}${layoutTag}.docx`,
        mathMode,
        false,
        layoutOpts
      );
    } catch (err: any) {
      setError(err?.message || "Lỗi khi xuất file Word (.docx).");
    } finally {
      setIsExportingWord(false);
    }
  };

  const handlePrint = async () => {
    if (!exportContainerRef.current || exercises.length === 0) return;
    await typesetMathJax(exportContainerRef.current);
    printElement(exportContainerRef.current);
  };

  const handleSaveToHistory = () => {
    if (exercises.length === 0) return;
    const fullMd = buildExportMarkdownFromDevelopedExercises(analysis, exercises, {
      exportScope: "with_solutions",
      includeTransformationNotes: true,
      modeLabel: modeSummaryLabel,
    });
    const gradeNumMatch = (analysis?.grade || "").match(/\d+/);
    saveToHistory({
      type: "GBT",
      subject: analysis?.subject || "Toán học",
      grade: gradeNumMatch ? Number(gradeNumMatch[0]) : 12,
      lessonName: `[Phát triển bài tập] ${analysis?.topic || modeSummaryLabel}`,
      content: fullMd,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const allSolutionsVisible =
    exercises.length > 0 && exercises.every((ex) => Boolean(openSolutions[ex.id]));

  const toggleAllSolutions = () => {
    const target = !allSolutionsVisible;
    const next: Record<string, boolean> = {};
    exercises.forEach((ex) => {
      next[ex.id] = target;
    });
    setOpenSolutions(next);
  };

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-5">
        {/* Clean Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Wand2 className="h-4 w-4" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Phát triển bài tập
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Biến đổi một bài tập gốc thành hệ thống câu hỏi tương tự, chuẩn hóa định dạng GDPT 2018, phân hóa nhận thức, thực tế hóa STEM hoặc dẫn dắt từng bước.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4">
            <ApiErrorBanner error={error} onDismiss={() => setError(null)} onRetry={handleGenerate} />
          </div>
        )}

        {/* Main Responsive 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: Source Exercise Input & Configuration */}
          <div className="lg:col-span-5 space-y-4">
            {/* Section 1: Multi-modal Source Input (supports Paste Ctrl+V anywhere, Drag & Drop, Crop & OCR) */}
            <section
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOverImage(true);
              }}
              onDragLeave={() => setIsDragOverImage(false)}
              onDrop={handleDropImage}
              className={cn(
                "bg-white dark:bg-slate-900 border rounded-xl shadow-xs p-4 space-y-3 transition-colors",
                isDragOverImage
                  ? "border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/30 dark:bg-blue-950/20"
                  : "border-slate-200 dark:border-slate-800"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="source-exercise-input"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  1. Bài tập gốc (Văn bản / LaTeX / Ảnh)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSourcePreview((v) => !v)}
                    disabled={!sourceExercise.trim()}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {showSourcePreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {showSourcePreview ? "Ẩn xem trước" : "Xem công thức"}
                  </button>
                  {(sourceExercise.trim() || uploadedImagePreview) && (
                    <button
                      type="button"
                      onClick={() => {
                        ocrRequestIdRef.current++;
                        setIsOcrLoading(false);
                        setSourceExercise("");
                        setOriginalImagePreview(null);
                        setUploadedImagePreview(null);
                        setIsImageCropped(false);
                        setOcrNotice(null);
                        setPasteHint(null);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      title="Xóa bài tập gốc"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  )}
                </div>
              </div>

              <textarea
                id="source-exercise-input"
                rows={5}
                value={sourceExercise}
                onChange={(e) => setSourceExercise(e.target.value)}
                placeholder="Nhập hoặc dán đề bài từ Word/PDF (hỗ trợ LaTeX như $y = x^3 - 3x^2 + 2$), hoặc nhấn Ctrl+V / kéo thả ảnh chụp đề bài vào bất cứ đâu trên trang..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y"
              />

              {/* Image Upload, Clipboard Paste, Camera & Crop Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    handleImageFileSelected(file);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={isOcrLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isOcrLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" /> : <Upload className="h-3.5 w-3.5 text-blue-600" />}
                  Tải ảnh (OCR)
                </button>
                <button
                  type="button"
                  disabled={isOcrLoading}
                  onClick={handlePasteClipboardButton}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100/80 dark:hover:bg-blue-900/50 text-xs font-medium text-blue-700 dark:text-blue-300 transition-colors cursor-pointer disabled:opacity-50"
                  title="Dán trực tiếp ảnh từ Clipboard (hoặc nhấn Ctrl+V ở bất cứ đâu trên màn hình)"
                >
                  <Clipboard className="h-3.5 w-3.5" />
                  Dán ảnh (Ctrl+V)
                </button>
                <button
                  type="button"
                  disabled={isOcrLoading}
                  onClick={handleOpenCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  Chụp ảnh
                </button>
                {originalImagePreview && (
                  <button
                    type="button"
                    onClick={() => setIsCropperOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors cursor-pointer"
                    title="Khoanh vùng cắt chính xác bài tập cần phát triển rồi tự động OCR"
                  >
                    <Crop className="h-3.5 w-3.5" />
                    Cắt ảnh
                  </button>
                )}
              </div>

              {pasteHint && (
                <p className="text-xs text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 rounded-lg px-3 py-1.5">
                  {pasteHint}
                </p>
              )}

              {/* OCR Status & Image Preview with Crop / Restore / Re-OCR */}
              {(uploadedImagePreview || isOcrLoading) && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                      {isOcrLoading
                        ? "Đang trích xuất đề bài và công thức toán..."
                        : isImageCropped
                        ? "Ảnh bài tập đã cắt"
                        : "Ảnh bài tập gốc"}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {originalImagePreview && (
                        <button
                          type="button"
                          onClick={() => setIsCropperOpen(true)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[11px] font-semibold text-amber-800 dark:text-amber-300 cursor-pointer"
                        >
                          <Crop className="h-3 w-3" />
                          {isImageCropped ? "Cắt lại" : "Cắt vùng bài tập"}
                        </button>
                      )}
                      {isImageCropped && originalImagePreview && (
                        <button
                          type="button"
                          disabled={isOcrLoading}
                          onClick={handleRestoreOriginalImage}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50"
                          title="Khôi phục ảnh gốc chưa cắt"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Ảnh gốc
                        </button>
                      )}
                      {uploadedImagePreview && !isOcrLoading && (
                        <button
                          type="button"
                          onClick={() =>
                            runImageOcr(uploadedImagePreview, "image/png", {
                              isCroppedResult: isImageCropped,
                              keepOriginal: true,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-medium text-blue-700 dark:text-blue-300 cursor-pointer"
                          title="Nhận diện OCR lại ảnh này"
                        >
                          <RefreshCw className="h-3 w-3" />
                          OCR lại
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          ocrRequestIdRef.current++;
                          setIsOcrLoading(false);
                          setOriginalImagePreview(null);
                          setUploadedImagePreview(null);
                          setIsImageCropped(false);
                          setOcrNotice(null);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded cursor-pointer"
                        title="Xóa ảnh xem trước"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {uploadedImagePreview && (
                    <img
                      src={uploadedImagePreview}
                      alt="Ảnh bài tập gốc"
                      onClick={() => originalImagePreview && setIsCropperOpen(true)}
                      title="Nhấp vào ảnh để mở khung cắt ảnh"
                      className="max-h-48 w-auto rounded border border-slate-200 dark:border-slate-800 object-contain bg-white cursor-zoom-in"
                    />
                  )}
                  {ocrNotice && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">{ocrNotice}</p>
                  )}
                </div>
              )}

              {/* Live Rendered LaTeX Preview of Source Exercise */}
              {showSourcePreview && sourceExercise.trim() && (
                <div className="rounded-lg border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300 mb-1.5">
                    Bản xem trước bài gốc
                  </div>
                  <div className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                    <ErrorBoundary>
                      <MathView content={sourceExercise} preserveOriginalNumbering />
                    </ErrorBoundary>
                  </div>
                </div>
              )}
            </section>

            {/* Section 2: Control Panel (5 Modes + Quantity + Toggles) */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs p-4 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2.5">
                  2. Chế độ phát triển bài tập
                </h2>
                <div className="space-y-2">
                  {MODE_CARDS.map((card) => {
                    const Icon = card.icon;
                    const active = mode === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setMode(card.id)}
                        className={cn(
                          "w-full text-left rounded-lg border px-3 py-2.5 transition-all cursor-pointer flex items-start gap-3",
                          active
                            ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500 ring-1 ring-blue-600/20"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                        )}
                      >
                        <div
                          className={cn(
                            "h-7 w-7 rounded-md flex items-center justify-center shrink-0 mt-0.5",
                            active
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div
                            className={cn(
                              "text-sm font-semibold leading-snug",
                              active ? "text-blue-900 dark:text-blue-100" : "text-slate-800 dark:text-slate-100"
                            )}
                          >
                            {card.title}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                            {card.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Sub-selector for GDPT 2018 Format Conversion */}
                {mode === "convert_format" && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Chọn định dạng đích (Chuẩn GDPT 2018):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {(["mc4", "tf4", "sa"] as TargetFormat2018[]).map((fmt) => {
                        const isSelected = targetFormat === fmt;
                        const shortLabel =
                          fmt === "mc4"
                            ? "Trắc nghiệm 4 PA"
                            : fmt === "tf4"
                            ? "Đúng/Sai (4 ý a-d)"
                            : "Trả lời ngắn";
                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setTargetFormat(fmt)}
                            className={cn(
                              "px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer text-center",
                              isSelected
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                            )}
                          >
                            {shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sub-selector for Cognitive Level */}
                {mode === "cognitive_level" && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Chọn bậc nhận thức mục tiêu:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(["NB", "TH", "VD", "VDC"] as CognitiveLevel[]).map((lvl) => {
                        const isSelected = targetCognitiveLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setTargetCognitiveLevel(lvl)}
                            className={cn(
                              "px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer text-center",
                              isSelected
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                            )}
                          >
                            {COGNITIVE_LEVEL_LABELS[lvl]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Quantity Quick Buttons */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Số lượng bài muốn tạo
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                  {QUANTITY_OPTIONS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuantity(num)}
                      className={cn(
                        "px-3 py-1 rounded-md text-xs font-semibold tabular-nums transition-colors cursor-pointer",
                        quantity === num
                          ? "bg-blue-600 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Advanced Checkboxes */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tùy chọn nâng cao
                </div>
                <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={preferNiceNumbers}
                    onChange={(e) => setPreferNiceNumbers(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>
                    <span className="font-medium">Ưu tiên số liệu đẹp (Nice Numbers)</span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      AI tự giải nháp kiểm chứng nghiệm nguyên, phân số gọn trước khi xuất.
                    </span>
                  </span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeSolution}
                    onChange={(e) => setIncludeSolution(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="font-medium">Kèm lời giải chi tiết</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeTransformationNote}
                    onChange={(e) => setIncludeTransformationNote(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="font-medium">Kèm ghi chú hướng biến đổi</span>
                </label>
              </div>

              {/* Section 3: Expandable Custom Instruction from Teacher */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCustomInstructionOpen((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/50 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-xs font-semibold text-blue-700 dark:text-blue-300 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5" />
                    Thêm yêu cầu cụ thể cho AI (Tùy chọn)
                    {customInstruction.trim() && !isCustomInstructionOpen && (
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        · Đã nhập ghi chú
                      </span>
                    )}
                  </span>
                  {isCustomInstructionOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>

                {isCustomInstructionOpen && (
                  <div className="mt-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Được ưu tiên cao nhất khi tạo mới và khi nhấn &ldquo;Tạo lại câu này&rdquo;
                      </span>
                      {customInstruction.trim() && (
                        <button
                          type="button"
                          onClick={() => setCustomInstruction("")}
                          className="text-[11px] font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 cursor-pointer"
                        >
                          Xóa nhanh
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={customInstruction}
                      onChange={(e) => setCustomInstruction(e.target.value)}
                      placeholder="Ví dụ: Thêm tham số m để phương trình có 2 nghiệm phân biệt, chỉ dùng kiến thức HK1, lời giải trình bày ngắn gọn dễ hiểu cho học sinh trung bình..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y"
                    />
                    {/* 4 Quick Suggestion Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_INSTRUCTION_CHIPS.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => handleAppendQuickChip(chip.text)}
                          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Primary CTA Button */}
              <button
                type="button"
                disabled={isGenerating || isOcrLoading || !sourceExercise.trim()}
                onClick={handleGenerate}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white font-semibold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang phân tích &amp; phát triển {quantity} bài tập...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Phát triển bài tập ngay
                  </>
                )}
              </button>
            </section>
          </div>

          {/* RIGHT COLUMN: Results & Post-Processing */}
          <div className="lg:col-span-7 space-y-4">
            {/* Auto-Tagging Analysis Bar */}
            {analysis && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs px-4 py-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                  Phân tích bài gốc tự động
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                  <div className="pt-1 sm:pt-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Môn học</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {analysis.subject}
                    </div>
                  </div>
                  <div className="pt-1 sm:pt-0 sm:pl-3">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Khối lớp</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {analysis.grade}
                    </div>
                  </div>
                  <div className="pt-2 sm:pt-0 sm:pl-3">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Chủ đề / Dạng toán</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {analysis.topic}
                    </div>
                  </div>
                  <div className="pt-2 sm:pt-0 sm:pl-3">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Mức độ hiện tại</div>
                    <div className="text-sm font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                      {analysis.level}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Export & Post-Processing Action Bar */}
            {exercises.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Export Scope Quick Selector */}
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() => setExportScope("worksheet_only")}
                      className={cn(
                        "px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
                        exportScope === "worksheet_only"
                          ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      Chỉ xuất đề bài (Phiếu học tập)
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportScope("with_solutions")}
                      className={cn(
                        "px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer",
                        exportScope === "with_solutions"
                          ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      Xuất đề kèm đáp án &amp; lời giải
                    </button>
                  </div>

                  {/* Toggle All Solutions */}
                  <button
                    type="button"
                    onClick={toggleAllSolutions}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {allSolutionsVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {allSolutionsVisible ? "Ẩn tất cả lời giải" : "Hiện tất cả lời giải"}
                  </button>
                </div>

                {/* Word Export Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                  <select
                    aria-label="Bố cục file Word"
                    value={wordLayout}
                    onChange={(e) => setWordLayout(e.target.value as WordLayoutPreset)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="standard">Bố cục chuẩn (1 cột)</option>
                    <option value="hide-borders">Không kẻ bảng</option>
                    <option value="no-tables">Không dạng bảng</option>
                    <option value="two-column">2 cột tiết kiệm giấy</option>
                  </select>

                  <button
                    type="button"
                    disabled={isExportingWord || isExportingMathType}
                    onClick={() => handleExportWord("omml")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isExportingWord ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5" />
                    )}
                    Xuất Word (.docx · OMML)
                  </button>

                  <button
                    type="button"
                    disabled={isExportingWord || isExportingMathType}
                    onClick={() => handleExportWord("mathtype")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isExportingMathType ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5" />
                    )}
                    Xuất Word (MathType)
                  </button>

                  <SplitWordExportButton
                    targetRef={exportContainerRef}
                    documentTitle={analysis?.topic || "Phát triển bài tập"}
                    disabled={isExportingWord || isExportingMathType || exercises.length === 0}
                    label="Tải Word từng phần"
                    layoutOpts={
                      wordLayout === "no-tables"
                        ? { noTables: true }
                        : wordLayout === "two-column"
                        ? { layout: "two-column", showPageNumbers: true }
                        : wordLayout === "hide-borders"
                        ? { hideTableBorders: true }
                        : undefined
                    }
                    onBeforeScan={async () => {
                      if (exportContainerRef.current) {
                        await typesetMathJax(exportContainerRef.current);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                  />

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    In
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToHistory}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ml-auto"
                  >
                    {savedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Đã lưu
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        Lưu lịch sử
                      </>
                    )}
                  </button>
                </div>
              </section>
            )}

            {/* Loading State Skeleton */}
            {isGenerating && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
                <Loader2 className="h-7 w-7 animate-spin text-blue-600 mx-auto" />
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  AI đang phân tích dạng toán và tự giải kiểm chứng số liệu...
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Hệ thống đang áp dụng chế độ <strong>{modeSummaryLabel}</strong> và kiểm tra chéo đáp án cho {quantity} bài tập.
                </p>
              </div>
            )}

            {/* Empty State with Quick Try Samples */}
            {!isGenerating && exercises.length === 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Bắt đầu từ một bài tập gốc bất kỳ
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Dán đề bài hoặc chụp ảnh bài tập ở cột bên trái, chọn chế độ phát triển phù hợp và nhấn{" "}
                    <strong className="text-slate-800 dark:text-slate-200">Phát triển bài tập ngay</strong>. Kết quả hiển thị công thức toán chuẩn MathJax và xuất trực tiếp sang Word (.docx) dạng OMML hoặc MathType.
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Thử nhanh với bài tập mẫu
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {SAMPLE_EXERCISES.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => {
                          setSourceExercise(sample.content);
                          setShowSourcePreview(true);
                          setError(null);
                        }}
                        className="text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 bg-slate-50/70 dark:bg-slate-950/60 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                          {sample.label}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {sample.content}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Developed Exercise Cards List */}
            {!isGenerating && exercises.length > 0 && (
              <div className="space-y-3.5">
                {exercises.map((item, idx) => {
                  const isSolOpen = Boolean(openSolutions[item.id]);
                  const isNoteOpen = Boolean(openNotes[item.id]);
                  const isRegen = regeneratingIndex === idx;
                  const questionMd = buildCardQuestionMarkdown(item);

                  return (
                    <article
                      key={item.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden"
                    >
                      {/* Card Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.title || `Bài ${idx + 1}`}
                          </span>
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
                            {item.format}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isRegen || regeneratingIndex !== null || isGenerating}
                            onClick={() => handleRegenerateSingle(idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                            title="Tạo lại câu này (giữ nguyên yêu cầu cụ thể của giáo viên)"
                          >
                            <RefreshCw className={cn("h-3.5 w-3.5 text-blue-600", isRegen && "animate-spin")} />
                            {isRegen ? "Đang tạo lại..." : "Tạo lại câu này"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyLatex(item, idx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Đã chép
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 text-slate-500" />
                                Copy LaTeX
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Card Body: Problem Statement + Options */}
                      <div className={cn("p-4 space-y-3", isRegen && "opacity-50 pointer-events-none")}>
                        <div className="text-[14.5px] leading-relaxed text-slate-900 dark:text-slate-100">
                          <ErrorBoundary>
                            <MathView content={questionMd} preserveOriginalNumbering />
                          </ErrorBoundary>
                        </div>

                        {/* Quick Toggle Buttons for Solution & Transformation Note */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSolutions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                              isSolOpen
                                ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                            )}
                          >
                            <BookOpenCheck className="h-3.5 w-3.5" />
                            Lời giải chi tiết
                            {isSolOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>

                          {item.transformationNote && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenNotes((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                              }
                              className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                                isNoteOpen
                                  ? "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                              )}
                            >
                              <Lightbulb className="h-3.5 w-3.5" />
                              Hướng biến đổi
                              {isNoteOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>

                        {/* Transformation Note Panel */}
                        {isNoteOpen && item.transformationNote && (
                          <div className="rounded-lg border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                            <span className="font-semibold">Ghi chú hướng biến đổi: </span>
                            <ErrorBoundary>
                              <MathView content={item.transformationNote} inline />
                            </ErrorBoundary>
                          </div>
                        )}

                        {/* Detailed Solution Panel */}
                        {isSolOpen && (
                          <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 px-3.5 py-3 space-y-2">
                            {item.answer && (
                              <div className="text-sm font-semibold text-emerald-900 dark:text-emerald-200 pb-1.5 border-b border-emerald-200/70 dark:border-emerald-900/60">
                                <span>Đáp án: </span>
                                <ErrorBoundary>
                                  <MathView content={item.answer} inline />
                                </ErrorBoundary>
                              </div>
                            )}
                            {item.solution && (
                              <div className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                                <ErrorBoundary>
                                  <MathView content={item.solution} preserveOriginalNumbering />
                                </ErrorBoundary>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hidden Clean Document Host for Word (.docx) OMML & MathType Export */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-99999px",
          top: 0,
          width: "820px",
          opacity: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div ref={exportContainerRef} className="bg-white text-black p-6">
          {exportMarkdown && (
            <ErrorBoundary>
              <MathView content={exportMarkdown} preserveOriginalNumbering />
            </ErrorBoundary>
          )}
        </div>
      </div>

      {/* Image Cropper Modal (same interactive cropper as Giải bài tập) */}
      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={originalImagePreview || uploadedImagePreview || ""}
        title="Cắt vùng bài tập gốc để nhận diện OCR"
        onCrop={handleCropComplete}
        onClose={() => setIsCropperOpen(false)}
      />

      {/* Camera Capture Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Camera className="h-4 w-4 text-blue-600" />
                Chụp ảnh bài tập để nhận diện OCR
              </div>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              {cameraError ? (
                <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
                  {cameraError}
                </div>
              ) : (
                <div className="rounded-lg overflow-hidden bg-black aspect-video flex items-center justify-center">
                  <video ref={videoRef} playsInline muted className="w-full h-full object-contain" />
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseCamera}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Đóng
                </button>
                {!cameraError && (
                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Chụp &amp; nhận diện ngay
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ExerciseDeveloper;
