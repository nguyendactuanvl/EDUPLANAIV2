import React, { useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Scissors,
  Trash2,
  RotateCcw,
  ShieldCheck,
  Download,
  Plus,
  Loader2,
  X,
  CheckCircle2,
  AlertTriangle,
  ImagePlus,
  Wand2,
  SlidersHorizontal,
  Undo2,
  FileImage,
} from 'lucide-react';
import { apiFetch, API_KEY_STORAGE } from '../lib/apiFetch';
import { parseApiResponse } from '../lib/utils';
import { ImageCropperModal } from './ImageCropperModal';
import {
  FIGURE_TYPE_LABELS_VI,
  PdfRedrawApiResult,
  PdfVisualAuditItem,
  renderSvgStringToCrispPng,
} from '../lib/pdfVisualRedrawAudit';
import {
  ExerciseEmbeddedFigure,
  ExerciseFigureInsertTarget,
  buildExerciseFigureImgTag,
  deleteAllFiguresFromMarkdown,
  deleteFigureFromMarkdown,
  ensureRasterPngForAi,
  extractInsertableHeadings,
  insertFigureIntoMarkdown,
  replaceFigureInMarkdown,
  scanExerciseFigures,
} from '../lib/exerciseFigureManager';

export interface ExerciseSourcePageItem {
  pageNumber: number;
  label: string;
  dataUrl: string;
}

interface BackupFigureRecord {
  originalRaw: string;
  originalSrc: string;
  redrawnSvg?: string;
  mathCheckSummary?: string;
  figureType?: PdfRedrawApiResult['figureType'];
}

interface ExerciseFigureStudioPanelProps {
  markdown: string;
  onChangeMarkdown: (nextMarkdown: string) => void;
  /** Original uploaded PDF pages or image screenshots for flexible cropping */
  sourcePages: ExerciseSourcePageItem[];
  /** Mode hint: 'single' for single exercise, 'full_exam' for multi-question exam */
  mode?: 'single' | 'full_exam';
  /** Optional problem text fallback when no figures exist yet */
  problemTextFallback?: string;
  /** Optional close handler when displayed as a collapsible panel */
  onClose?: () => void;
}

export const ExerciseFigureStudioPanel: React.FC<ExerciseFigureStudioPanelProps> = ({
  markdown,
  onChangeMarkdown,
  sourcePages,
  mode = 'single',
  problemTextFallback = '',
  onClose,
}) => {
  const figures = useMemo(() => scanExerciseFigures(markdown), [markdown]);
  const insertableHeadings = useMemo(() => extractInsertableHeadings(markdown), [markdown]);

  // Undo history stack (up to 10 figure operations)
  const [undoStack, setUndoStack] = useState<string[]>([]);
  // Per-figure backup of original raw tag + SVG for restore & SVG download
  const [figureBackups, setFigureBackups] = useState<Record<string, BackupFigureRecord>>({});
  // Per-figure AI audit results
  const [auditByFigId, setAuditByFigId] = useState<Record<string, PdfVisualAuditItem>>({});
  // Per-figure custom instruction text for AI redraw tweaks
  const [customNoteByFigId, setCustomNoteByFigId] = useState<Record<string, string>>({});
  const [expandedNoteFigId, setExpandedNoteFigId] = useState<string | null>(null);

  // Busy states
  const [busyFigId, setBusyFigId] = useState<string | null>(null);
  const [isDrawingNew, setIsDrawingNew] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // "AI Vẽ hình mới từ đề bài" composer panel
  const [showNewDrawComposer, setShowNewDrawComposer] = useState(false);
  const [newDrawInstruction, setNewDrawInstruction] = useState('');
  const [newDrawTarget, setNewDrawTarget] = useState<string>(mode === 'single' ? 'question' : 'heading:0');

  // Flexible Cropper Workflow (supports multi-page selector + replace OR insert new)
  const [cropWorkflow, setCropWorkflow] = useState<{
    action: 'replace' | 'insert';
    targetFigureIndex?: number;
    targetFigureId?: string;
    pageIdx: number;
    insertTarget: string;
    customSourceUrl?: string;
    isOpen: boolean;
  }>({
    action: 'insert',
    pageIdx: 0,
    insertTarget: mode === 'single' ? 'question' : 'heading:0',
    isOpen: false,
  });

  // Extra ad-hoc uploaded source pages (if teacher wants to crop from another screenshot/file)
  const [extraSourcePages, setExtraSourcePages] = useState<ExerciseSourcePageItem[]>([]);
  const uploadSourceInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadActionRef = useRef<{ action: 'replace' | 'insert'; targetFigureIndex?: number; targetFigureId?: string } | null>(null);

  const allSourcePages = useMemo(
    () => [...sourcePages, ...extraSourcePages],
    [sourcePages, extraSourcePages]
  );

  const commitMarkdownChange = (nextMd: string) => {
    if (nextMd === markdown) return;
    setUndoStack((prev) => [markdown, ...prev].slice(0, 10));
    onChangeMarkdown(nextMd);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [prevMd, ...rest] = undoStack;
    setUndoStack(rest);
    onChangeMarkdown(prevMd);
    setStatusMessage('Đã hoàn tác thao tác hình vẽ trước đó.');
    setErrorBanner(null);
  };

  const resolveInsertTarget = (rawKey: string): ExerciseFigureInsertTarget => {
    if (rawKey === 'question' || rawKey === 'both' || rawKey === 'solution') return rawKey;
    if (rawKey.startsWith('heading:')) {
      const idx = parseInt(rawKey.slice('heading:'.length), 10);
      if (!Number.isNaN(idx) && insertableHeadings[idx]) {
        return {
          type: 'heading',
          headingText: insertableHeadings[idx].label,
          headingIndex: idx,
        };
      }
    }
    return 'question';
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleExtraSourceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const nextNum = allSourcePages.length + 1;
      const newPage: ExerciseSourcePageItem = {
        pageNumber: nextNum,
        label: file.name.length > 24 ? `${file.name.slice(0, 22)}...` : file.name,
        dataUrl,
      };
      const newPageIdx = allSourcePages.length;
      setExtraSourcePages((prev) => [...prev, newPage]);

      const pending = pendingUploadActionRef.current;
      pendingUploadActionRef.current = null;
      setCropWorkflow((prev) => ({
        ...prev,
        action: pending?.action || 'insert',
        targetFigureIndex: pending?.targetFigureIndex,
        targetFigureId: pending?.targetFigureId,
        pageIdx: newPageIdx,
        customSourceUrl: dataUrl,
        isOpen: true,
      }));
    } catch {
      setErrorBanner('Không thể đọc ảnh nguồn đã chọn. Thầy/cô vui lòng thử ảnh PNG/JPG khác.');
    }
  };

  // Open flexible crop workflow for replacing an existing figure OR inserting a new figure
  const openCropWorkflow = (
    action: 'replace' | 'insert',
    fig?: ExerciseEmbeddedFigure
  ) => {
    setErrorBanner(null);
    if (allSourcePages.length === 0) {
      pendingUploadActionRef.current = {
        action,
        targetFigureIndex: fig?.index,
        targetFigureId: fig?.figureId,
      };
      uploadSourceInputRef.current?.click();
      return;
    }

    let preferredIdx = 0;
    if (fig?.page && fig.page >= 1) {
      const found = allSourcePages.findIndex((p) => p.pageNumber === fig.page);
      if (found >= 0) preferredIdx = found;
    }

    setCropWorkflow({
      action,
      targetFigureIndex: fig?.index,
      targetFigureId: fig?.figureId,
      pageIdx: preferredIdx,
      insertTarget:
        mode === 'full_exam' && insertableHeadings.length > 0
          ? 'heading:0'
          : 'question',
      customSourceUrl: undefined,
      isOpen: true,
    });
  };

  const handleCropConfirmed = (croppedDataUrl: string) => {
    const activePage = allSourcePages[cropWorkflow.pageIdx];
    const pageNum = activePage?.pageNumber || 1;
    const newFigId = `exfig_crop_${Date.now()}`;
    const newImgHtml = buildExerciseFigureImgTag({
      src: croppedDataUrl,
      alt: `Hình cắt từ đề gốc (Trang ${pageNum})`,
      page: pageNum,
      isAiRedrawn: false,
      figureId: newFigId,
    });

    if (cropWorkflow.action === 'replace' && typeof cropWorkflow.targetFigureIndex === 'number') {
      const targetFig = figures[cropWorkflow.targetFigureIndex];
      if (targetFig) {
        setFigureBackups((prev) => ({
          ...prev,
          [newFigId]: prev[targetFig.figureId] || {
            originalRaw: targetFig.rawMatch,
            originalSrc: targetFig.previewSrc,
          },
        }));
      }
      const nextMd = replaceFigureInMarkdown(markdown, cropWorkflow.targetFigureIndex, newImgHtml);
      commitMarkdownChange(nextMd);
      setStatusMessage(`Đã thay thế Hình #${cropWorkflow.targetFigureIndex + 1} bằng vùng cắt mới từ Trang ${pageNum}.`);
    } else {
      const nextMd = insertFigureIntoMarkdown(
        markdown,
        newImgHtml,
        resolveInsertTarget(cropWorkflow.insertTarget)
      );
      commitMarkdownChange(nextMd);
      setStatusMessage(`Đã cắt hình từ Trang ${pageNum} và chèn vào bài giải.`);
    }

    setCropWorkflow((prev) => ({ ...prev, isOpen: false, customSourceUrl: undefined }));
  };

  // AI Redraw an existing figure (crisp 100% vector SGK redraw -> 3x Retina PNG)
  const handleAiRedrawFigure = async (
    fig: ExerciseEmbeddedFigure,
    auditFeedback?: { issues: string[]; fixInstructions: string }
  ) => {
    setErrorBanner(null);
    setBusyFigId(fig.figureId);
    setStatusMessage(
      auditFeedback
        ? `AI đang tự động vẽ sửa Hình #${fig.index + 1} theo kết quả rà soát...`
        : `AI đang phân tích và vẽ lại sắc nét Hình #${fig.index + 1}...`
    );

    try {
      const backup = figureBackups[fig.figureId];
      // Always prefer the untouched original crop as visual reference if available
      const rawRefSrc = backup?.originalSrc || (fig.hasVisualSource ? fig.previewSrc : '');
      const rasterRef = rawRefSrc ? await ensureRasterPngForAi(rawRefSrc) : '';
      const customNote = (customNoteByFigId[fig.figureId] || '').trim();

      const resp = await apiFetch('/api/pdf-redraw-figure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalImage: rasterRef || undefined,
          previousRenderedImage: auditFeedback && fig.hasVisualSource ? await ensureRasterPngForAi(fig.previewSrc) : undefined,
          questionContext: fig.surroundingContext || problemTextFallback || markdown.slice(0, 2400),
          figureHint: fig.alt,
          customInstruction: customNote,
          auditFeedback: auditFeedback
            ? {
                issues: auditFeedback.issues,
                fixInstructions: auditFeedback.fixInstructions,
                previousSvg: backup?.redrawnSvg,
              }
            : null,
        }),
      });

      const rawText = await resp.text();
      const data = parseApiResponse<any>(rawText);
      if (data?.customKeyFailed) localStorage.removeItem(API_KEY_STORAGE);
      if (!resp.ok || !data?.result?.svgCode) {
        throw new Error(data?.error || 'AI chưa vẽ lại được hình này. Thầy/cô vui lòng thử lại.');
      }

      const redrawn: PdfRedrawApiResult = data.result;
      const { pngDataUrl, displayW, displayH } = await renderSvgStringToCrispPng(redrawn.svgCode, 480, 3);
      const newFigId = fig.figureId;

      setFigureBackups((prev) => ({
        ...prev,
        [newFigId]: {
          originalRaw: prev[newFigId]?.originalRaw || fig.rawMatch,
          originalSrc: prev[newFigId]?.originalSrc || fig.previewSrc,
          redrawnSvg: redrawn.svgCode,
          mathCheckSummary: redrawn.mathCheckSummary,
          figureType: redrawn.figureType,
        },
      }));

      const newImgHtml = buildExerciseFigureImgTag({
        src: pngDataUrl,
        alt: redrawn.title || fig.alt || 'Hình vẽ AI minh họa',
        width: displayW,
        height: displayH,
        page: fig.page,
        isAiRedrawn: true,
        figureId: newFigId,
      });

      const nextMd = replaceFigureInMarkdown(markdown, fig.index, newImgHtml);
      commitMarkdownChange(nextMd);
      setStatusMessage(
        `Đã AI vẽ lại sắc nét Hình #${fig.index + 1} (${FIGURE_TYPE_LABELS_VI[redrawn.figureType] || 'Vector SGK'}).`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Lỗi khi AI vẽ lại hình. Vui lòng thử lại.');
    } finally {
      setBusyFigId(null);
    }
  };

  // AI Audit a figure (compare redrawn vs original crop OR audit crop quality)
  const handleAiAuditFigure = async (fig: ExerciseEmbeddedFigure) => {
    if (!fig.hasVisualSource) {
      setErrorBanner('Hình dạng mã văn bản này nên bấm "AI Vẽ lại sắc nét" trước khi rà soát ảnh.');
      return;
    }
    setErrorBanner(null);
    setBusyFigId(fig.figureId);
    setStatusMessage(`AI đang rà soát độ chính xác toán học & thẩm mỹ cho Hình #${fig.index + 1}...`);

    try {
      const backup = figureBackups[fig.figureId];
      const currentPng = await ensureRasterPngForAi(fig.previewSrc);
      const origPng = backup?.originalSrc ? await ensureRasterPngForAi(backup.originalSrc) : '';
      const auditMode: 'compare_redrawn' | 'audit_crop' =
        fig.isAiRedrawn && origPng ? 'compare_redrawn' : 'audit_crop';

      const resp = await apiFetch('/api/pdf-audit-figure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: auditMode,
          originalImage: auditMode === 'compare_redrawn' ? origPng : currentPng,
          redrawnImage: auditMode === 'compare_redrawn' ? currentPng : undefined,
          questionContext: fig.surroundingContext || problemTextFallback || markdown.slice(0, 2200),
          figureHint: fig.alt,
          imageIndex: fig.index,
          figureId: fig.figureId,
          page: fig.page,
        }),
      });

      const rawText = await resp.text();
      const data = parseApiResponse<any>(rawText);
      if (data?.customKeyFailed) localStorage.removeItem(API_KEY_STORAGE);
      if (!resp.ok || !data?.result) {
        throw new Error(data?.error || 'AI không thể rà soát hình này lúc này.');
      }

      const auditItem: PdfVisualAuditItem = data.result;
      setAuditByFigId((prev) => ({ ...prev, [fig.figureId]: auditItem }));
      setStatusMessage(
        auditItem.passed
          ? `Hình #${fig.index + 1} đạt chuẩn ${auditItem.score}/100 điểm!`
          : `Hình #${fig.index + 1} đạt ${auditItem.score}/100 điểm — phát hiện ${auditItem.issues.length} điểm cần cải thiện.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Lỗi khi AI rà soát hình vẽ.');
    } finally {
      setBusyFigId(null);
    }
  };

  // AI Draw a BRAND-NEW figure directly from the exercise text (+ optional teacher instruction)
  const handleAiDrawNewFigure = async () => {
    setErrorBanner(null);
    setIsDrawingNew(true);
    setStatusMessage('AI đang thiết kế & vẽ mới hình minh họa chuẩn SGK từ nội dung đề bài...');

    try {
      // Narrow question context when user targets a specific heading in Full Exam mode
      let contextText = problemTextFallback || markdown.slice(0, 2800);
      if (newDrawTarget.startsWith('heading:')) {
        const hIdx = parseInt(newDrawTarget.slice('heading:'.length), 10);
        const heading = insertableHeadings[hIdx];
        if (heading) {
          const nextHeading = insertableHeadings[hIdx + 1];
          contextText = markdown
            .slice(Math.max(0, heading.offset - 80), nextHeading ? nextHeading.offset - 80 : heading.offset + 2200)
            .replace(/<img\b[^>]*>/gi, '[Hình]')
            .slice(0, 2800);
        }
      }

      const resp = await apiFetch('/api/pdf-redraw-figure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionContext: contextText,
          customInstruction: newDrawInstruction.trim(),
          figureHint: 'Vẽ hình minh họa đề bài toán học chuẩn SGK GDPT 2018',
        }),
      });

      const rawText = await resp.text();
      const data = parseApiResponse<any>(rawText);
      if (data?.customKeyFailed) localStorage.removeItem(API_KEY_STORAGE);
      if (!resp.ok || !data?.result?.svgCode) {
        throw new Error(data?.error || 'AI chưa tạo được hình minh họa. Vui lòng mô tả cụ thể hơn và thử lại.');
      }

      const redrawn: PdfRedrawApiResult = data.result;
      const { pngDataUrl, displayW, displayH } = await renderSvgStringToCrispPng(redrawn.svgCode, 480, 3);
      const newFigId = `exfig_ai_${Date.now()}`;

      setFigureBackups((prev) => ({
        ...prev,
        [newFigId]: {
          originalRaw: '',
          originalSrc: '',
          redrawnSvg: redrawn.svgCode,
          mathCheckSummary: redrawn.mathCheckSummary,
          figureType: redrawn.figureType,
        },
      }));

      const newImgHtml = buildExerciseFigureImgTag({
        src: pngDataUrl,
        alt: redrawn.title || 'Hình minh họa AI vẽ mới',
        width: displayW,
        height: displayH,
        isAiRedrawn: true,
        figureId: newFigId,
      });

      const nextMd = insertFigureIntoMarkdown(
        markdown,
        newImgHtml,
        resolveInsertTarget(newDrawTarget)
      );
      commitMarkdownChange(nextMd);
      setNewDrawInstruction('');
      setShowNewDrawComposer(false);
      setStatusMessage(
        `AI đã vẽ mới và chèn hình "${redrawn.title || 'Hình minh họa'}" vào bài giải.`
      );
    } catch (err: any) {
      setErrorBanner(err?.message || 'Lỗi khi AI vẽ hình mới từ đề bài.');
    } finally {
      setIsDrawingNew(false);
    }
  };

  // Delete a single figure
  const handleDeleteFigure = (fig: ExerciseEmbeddedFigure) => {
    setErrorBanner(null);
    const nextMd = deleteFigureFromMarkdown(markdown, fig.index);
    commitMarkdownChange(nextMd);
    setStatusMessage(`Đã xóa Hình #${fig.index + 1}. Thầy/cô có thể bấm "Hoàn tác" nếu muốn khôi phục.`);
  };

  // Restore original figure (before AI redraw or re-crop)
  const handleRestoreOriginal = (fig: ExerciseEmbeddedFigure) => {
    const backup = figureBackups[fig.figureId];
    if (!backup?.originalRaw) return;
    const nextMd = replaceFigureInMarkdown(markdown, fig.index, backup.originalRaw);
    commitMarkdownChange(nextMd);
    setStatusMessage(`Đã khôi phục hình gốc ban đầu cho Hình #${fig.index + 1}.`);
  };

  // Download crisp SVG file
  const handleDownloadSvg = (fig: ExerciseEmbeddedFigure) => {
    const svgCode =
      figureBackups[fig.figureId]?.redrawnSvg ||
      (fig.kind === 'svg' ? fig.rawMatch.match(/<svg\b[\s\S]*?<\/svg>/i)?.[0] : '');
    if (!svgCode) return;
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hinh-minh-hoa-${fig.index + 1}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const activeCropImageSrc =
    cropWorkflow.customSourceUrl ||
    allSourcePages[cropWorkflow.pageIdx]?.dataUrl ||
    '';

  return (
    <div className="bg-white border border-indigo-200/90 rounded-2xl shadow-sm overflow-hidden animate-in fade-in">
      {/* Hidden source image uploader for cropping from any external screenshot/file */}
      <input
        ref={uploadSourceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleExtraSourceFileSelected}
      />

      {/* Studio Header */}
      <div className="px-4 py-3.5 bg-gradient-to-r from-indigo-50 via-blue-50/80 to-emerald-50/70 border-b border-indigo-200/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
              <span>Xưởng Hình vẽ Minh họa — AI Vẽ lại • Cắt đề gốc • Xóa hình</span>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-md bg-white border border-indigo-200 text-indigo-700 tabular-nums">
                {figures.length} hình trong bài
              </span>
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Vẽ lại 100% vector sắc nét bằng AI, cắt lại linh hoạt từ bất kỳ trang nào của đề gốc, hoặc xóa bớt hình thừa để bài giải &amp; file Word đạt chất lượng tốt nhất.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {undoStack.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              title="Hoàn tác thao tác hình vẽ gần nhất"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Hoàn tác ({undoStack.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewDrawComposer((v) => !v)}
            disabled={isDrawingNew}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            {isDrawingNew ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            <span>AI Vẽ hình mới</span>
          </button>
          <button
            type="button"
            onClick={() => openCropWorkflow('insert')}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Cắt thêm hình từ đề gốc</span>
          </button>
          <button
            type="button"
            onClick={() => {
              pendingUploadActionRef.current = { action: 'insert' };
              uploadSourceInputRef.current?.click();
            }}
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            title="Tải thêm một ảnh chụp đề bài/hình vẽ từ máy để cắt chèn vào"
          >
            <ImagePlus className="w-3.5 h-3.5 text-indigo-600" />
            <span>Nạp ảnh cắt</span>
          </button>
          {figures.length > 0 && !confirmClearAll && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              title="Xóa toàn bộ hình ảnh hiện có trong bài giải"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa hết hình</span>
            </button>
          )}
          {confirmClearAll && (
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 border border-rose-300">
              <span className="text-[11px] font-bold text-rose-800">Xóa cả {figures.length} hình?</span>
              <button
                type="button"
                onClick={() => {
                  commitMarkdownChange(deleteAllFiguresFromMarkdown(markdown));
                  setConfirmClearAll(false);
                  setStatusMessage('Đã xóa toàn bộ hình trong bài giải (có thể bấm Hoàn tác để khôi phục).');
                }}
                className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-300 text-[11px] font-semibold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/80 cursor-pointer"
              title="Thu gọn Xưởng Hình vẽ"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Status & Error Notices */}
      {statusMessage && (
        <div className="px-4 py-2 bg-blue-50/70 border-b border-blue-100 flex items-center justify-between gap-2 text-xs text-blue-900">
          <span className="flex items-center gap-2 font-medium">
            {busyFigId || isDrawingNew ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
            <span>{statusMessage}</span>
          </span>
          {!busyFigId && !isDrawingNew && (
            <button
              type="button"
              onClick={() => setStatusMessage('')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {errorBanner && (
        <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-800">
          <span className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-rose-500 hover:text-rose-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* AI Draw Brand-New Figure Composer */}
      {showNewDrawComposer && (
        <div className="p-4 bg-indigo-50/60 border-b border-indigo-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Wand2 className="w-4 h-4 text-indigo-600" />
              <span>AI Vẽ mới 100% hình minh họa chuẩn SGK từ đề bài</span>
            </span>
            <button
              type="button"
              onClick={() => setShowNewDrawComposer(false)}
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Mô tả thêm cho AI (tùy chọn — bỏ trống để AI tự đọc đề bài &amp; vẽ):
              </label>
              <input
                type="text"
                value={newDrawInstruction}
                onChange={(e) => setNewDrawInstruction(e.target.value)}
                placeholder="VD: Vẽ hình chóp S.ABCD đáy vuông, SA vuông góc đáy, nét đứt cạnh khuất, thêm góc vuông tại A..."
                className="w-full px-3 py-2 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Vị trí chèn hình vào bài:
              </label>
              <select
                value={newDrawTarget}
                onChange={(e) => setNewDrawTarget(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {mode === 'single' ? (
                  <>
                    <option value="question">Chèn vào Đề bài</option>
                    <option value="both">Chèn vào cả Đề bài &amp; Lời giải</option>
                    <option value="solution">Chèn vào đầu Lời giải chi tiết</option>
                  </>
                ) : (
                  <>
                    {insertableHeadings.map((h) => (
                      <option key={h.index} value={`heading:${h.index}`}>
                        Sau mục: {h.label}
                      </option>
                    ))}
                    <option value="question">Đầu bài giải</option>
                  </>
                )}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewDrawComposer(false)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 text-xs font-semibold cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleAiDrawNewFigure}
              disabled={isDrawingNew}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              {isDrawingNew ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{isDrawingNew ? 'AI đang vẽ hình...' : 'Bắt đầu vẽ & chèn hình'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Figures List Grid */}
      <div className="p-4">
        {figures.length === 0 ? (
          <div className="py-6 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-2.5">
            <FileImage className="w-8 h-8 text-slate-400 mx-auto" />
            <div>
              <p className="text-xs font-bold text-slate-800">
                Hiện chưa có hình vẽ nào trong bài giải này
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Thầy/cô có thể dùng <b>AI Vẽ hình mới</b> trực tiếp từ đề bài hoặc bấm <b>Cắt thêm hình từ đề gốc</b> để minh họa trực quan.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNewDrawComposer(true)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>AI Vẽ hình minh họa mới</span>
              </button>
              <button
                type="button"
                onClick={() => openCropWorkflow('insert')}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Cắt hình từ đề gốc</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {figures.map((fig) => {
              const isBusy = busyFigId === fig.figureId;
              const backup = figureBackups[fig.figureId];
              const audit = auditByFigId[fig.figureId];
              const isNoteOpen = expandedNoteFigId === fig.figureId;

              return (
                <div
                  key={`${fig.figureId}_${fig.index}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 flex flex-col gap-2.5 shadow-2xs"
                >
                  {/* Card Top Meta */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-slate-900">
                          Hình #{fig.index + 1}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            fig.isAiRedrawn
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : fig.kind === 'img'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {fig.isAiRedrawn
                            ? 'AI Vector sắc nét'
                            : fig.kind === 'img'
                            ? `Cắt đề gốc (Tr.${fig.page})`
                            : 'Khối đồ họa AI'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5" title={fig.sectionLabel}>
                        Vị trí: <b>{fig.sectionLabel}</b>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteFigure(fig)}
                      disabled={isBusy}
                      className="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                      title="Xóa hình này khỏi bài giải"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa hình</span>
                    </button>
                  </div>

                  {/* Preview Canvas */}
                  <div className="relative bg-white rounded-lg border border-slate-200 p-2 min-h-[120px] max-h-[210px] flex items-center justify-center overflow-hidden">
                    {fig.hasVisualSource && fig.previewSrc ? (
                      <img
                        src={fig.previewSrc}
                        alt={fig.alt}
                        className="max-h-[190px] max-w-full object-contain rounded"
                      />
                    ) : (
                      <div className="text-center px-3 py-4 text-xs text-slate-500">
                        <p className="font-bold text-slate-700">{fig.alt}</p>
                        <p className="text-[11px] mt-1">
                          Bấm <b>AI Vẽ lại sắc nét</b> để chuyển sang hình vector PNG chuẩn in Word hoặc <b>Cắt lại từ đề gốc</b>.
                        </p>
                      </div>
                    )}
                    {isBusy && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1.5 text-xs font-bold text-indigo-700">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>AI đang xử lý hình #{fig.index + 1}...</span>
                      </div>
                    )}
                  </div>

                  {/* Math Check Summary (when redrawn) */}
                  {backup?.mathCheckSummary && (
                    <p className="text-[11px] text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                      <b className="text-indigo-700">Kiểm chứng AI:</b> {backup.mathCheckSummary}
                    </p>
                  )}

                  {/* Audit Result Box */}
                  {audit && (
                    <div
                      className={`p-2.5 rounded-lg border text-[11px] space-y-1 ${
                        audit.passed
                          ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                          : 'bg-amber-50/90 border-amber-300 text-amber-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span>
                          {audit.passed ? 'Đạt chuẩn toán học & thẩm mỹ' : 'Phát hiện điểm cần chỉnh sửa'}
                        </span>
                        <span className="tabular-nums">{audit.score}/100</span>
                      </div>
                      <p>{audit.mathAccuracyCheck}</p>
                      {audit.issues.length > 0 && (
                        <ul className="list-disc pl-4 space-y-0.5 text-rose-800">
                          {audit.issues.map((iss, i) => (
                            <li key={i}>{iss}</li>
                          ))}
                        </ul>
                      )}
                      {!audit.passed && (
                        <div className="pt-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAiRedrawFigure(fig, {
                                issues: audit.issues,
                                fixInstructions: audit.fixInstructions,
                              })
                            }
                            className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Wand2 className="w-3 h-3" />
                            <span>Tự vẽ sửa lại ngay</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Optional Custom Tweak Instruction Input */}
                  {isNoteOpen && (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={customNoteByFigId[fig.figureId] || ''}
                        onChange={(e) =>
                          setCustomNoteByFigId((prev) => ({
                            ...prev,
                            [fig.figureId]: e.target.value,
                          }))
                        }
                        placeholder="Ghi chú sửa hình (VD: đổi nét đứt cạnh SA, tăng cỡ chữ nhãn, thêm góc vuông...)"
                        className="flex-1 px-2.5 py-1.5 text-[11px] bg-white border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAiRedrawFigure(fig)}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        Vẽ lại
                      </button>
                    </div>
                  )}

                  {/* Action Buttons Row */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/80">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAiRedrawFigure(fig)}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      title="AI vẽ mới 100% hình này bằng vector sắc nét chuẩn SGK"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>AI Vẽ lại</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setExpandedNoteFigId(isNoteOpen ? null : fig.figureId)}
                      className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                        isNoteOpen
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                      title="Nhập yêu cầu chỉnh sửa chi tiết trước khi AI vẽ lại"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Ghi chú vẽ</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openCropWorkflow('replace', fig)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      title="Cắt lại vùng hình từ đề gốc để thay thế hình này"
                    >
                      <Scissors className="w-3 h-3" />
                      <span>Cắt lại đề gốc</span>
                    </button>

                    {fig.hasVisualSource && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleAiAuditFigure(fig)}
                        className="px-2 py-1.5 rounded-lg bg-white hover:bg-purple-50 border border-purple-200 text-purple-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        title="Dùng AI rà soát đối chiếu độ chính xác toán học của hình"
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>Rà soát</span>
                      </button>
                    )}

                    {backup?.originalRaw && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRestoreOriginal(fig)}
                        className="px-2 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        title="Khôi phục lại hình gốc ban đầu"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Gốc</span>
                      </button>
                    )}

                    {(backup?.redrawnSvg || fig.kind === 'svg') && (
                      <button
                        type="button"
                        onClick={() => handleDownloadSvg(fig)}
                        className="px-2 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        title="Tải file vector SVG sắc nét vô hạn"
                      >
                        <Download className="w-3 h-3" />
                        <span>SVG</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Multi-page Source Picker + Insertion Target Floating Control Bar above Cropper */}
      {cropWorkflow.isOpen && (
        <>
          <div className="fixed top-0 left-0 right-0 z-[120] bg-slate-900/95 backdrop-blur-sm border-b border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-white shadow-lg">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <Scissors className="w-4 h-4" />
                {cropWorkflow.action === 'replace' && typeof cropWorkflow.targetFigureIndex === 'number'
                  ? `Cắt từ đề gốc để thay thế Hình #${cropWorkflow.targetFigureIndex + 1}`
                  : 'Cắt hình từ đề gốc để chèn vào bài giải'}
              </span>

              {/* Multi-page switcher */}
              {allSourcePages.length > 1 && (
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg border border-slate-700 max-w-[460px] overflow-x-auto">
                  {allSourcePages.map((pg, idx) => (
                    <button
                      key={`${pg.pageNumber}_${idx}`}
                      type="button"
                      onClick={() =>
                        setCropWorkflow((prev) => ({
                          ...prev,
                          pageIdx: idx,
                          customSourceUrl: undefined,
                        }))
                      }
                      className={`px-2 py-1 rounded text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                        cropWorkflow.pageIdx === idx
                          ? 'bg-emerald-500 text-white'
                          : 'text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {pg.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  pendingUploadActionRef.current = {
                    action: cropWorkflow.action,
                    targetFigureIndex: cropWorkflow.targetFigureIndex,
                    targetFigureId: cropWorkflow.targetFigureId,
                  };
                  uploadSourceInputRef.current?.click();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Chọn ảnh gốc khác</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {cropWorkflow.action === 'insert' && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-300 font-semibold">Vị trí chèn:</span>
                  <select
                    value={cropWorkflow.insertTarget}
                    onChange={(e) =>
                      setCropWorkflow((prev) => ({ ...prev, insertTarget: e.target.value }))
                    }
                    className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-600 text-xs text-white focus:outline-none"
                  >
                    {mode === 'single' ? (
                      <>
                        <option value="question">Đề bài</option>
                        <option value="both">Cả Đề bài &amp; Lời giải</option>
                        <option value="solution">Đầu Lời giải</option>
                      </>
                    ) : (
                      <>
                        {insertableHeadings.map((h) => (
                          <option key={h.index} value={`heading:${h.index}`}>
                            Sau: {h.label}
                          </option>
                        ))}
                        <option value="question">Đầu bài giải</option>
                      </>
                    )}
                  </select>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  setCropWorkflow((prev) => ({ ...prev, isOpen: false, customSourceUrl: undefined }))
                }
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Đóng</span>
              </button>
            </div>
          </div>

          <ImageCropperModal
            isOpen={cropWorkflow.isOpen && Boolean(activeCropImageSrc)}
            imageSrc={activeCropImageSrc}
            title={
              cropWorkflow.action === 'replace' && typeof cropWorkflow.targetFigureIndex === 'number'
                ? `Kéo chọn vùng hình thay thế Hình #${cropWorkflow.targetFigureIndex + 1} (${allSourcePages[cropWorkflow.pageIdx]?.label || 'Đề gốc'})`
                : `Kéo chọn vùng hình minh họa từ ${allSourcePages[cropWorkflow.pageIdx]?.label || 'Đề gốc'}`
            }
            onCrop={handleCropConfirmed}
            onClose={() =>
              setCropWorkflow((prev) => ({ ...prev, isOpen: false, customSourceUrl: undefined }))
            }
          />
        </>
      )}
    </div>
  );
};
