import React, { useState, useMemo } from "react";
import {
  FileStack,
  FileDown,
  X,
  Check,
  Loader2,
  AlertCircle,
  CheckSquare,
  Square,
} from "lucide-react";
import {
  detectWordExportParts,
  buildPartWordFilename,
  exportSplitPartsToWord,
  DetectedWordPart,
} from "../lib/splitWordExport";
import { cn } from "../lib/cn";

export interface SplitWordExportButtonProps {
  targetRef?: React.RefObject<HTMLElement | null>;
  getTargetElement?: () => HTMLElement | null;
  documentTitle: string;
  defaultMathMode?: "omml" | "mathtype";
  layoutOpts?: {
    hideTableBorders?: boolean;
    noTables?: boolean;
    layout?: "standard" | "two-column";
    showPageNumbers?: boolean;
  };
  label?: string;
  className?: string;
  disabled?: boolean;
  onBeforeScan?: () => Promise<void> | void;
}

export const SplitWordExportButton: React.FC<SplitWordExportButtonProps> = ({
  targetRef,
  getTargetElement,
  documentTitle,
  defaultMathMode = "omml",
  layoutOpts,
  label = "Tải Word từng phần",
  className,
  disabled = false,
  onBeforeScan,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [parts, setParts] = useState<DetectedWordPart[]>([]);
  const [preambleHtml, setPreambleHtml] = useState<string>("");
  const [strategy, setStrategy] = useState<"phan" | "roman" | "topic" | "fallback">("phan");
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [editableTitle, setEditableTitle] = useState<string>(documentTitle || "Tài liệu EduPlan AI");
  const [mathMode, setMathMode] = useState<"omml" | "mathtype">(defaultMathMode);
  const [includePreamble, setIncludePreamble] = useState<boolean>(true);

  const [isExporting, setIsExporting] = useState(false);
  const [exportingPartId, setExportingPartId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number; filename: string } | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpen = async () => {
    if (disabled || isScanning) return;
    setIsScanning(true);
    setErrorMessage(null);
    setDoneMessage(null);
    setProgress(null);

    try {
      if (onBeforeScan) {
        await onBeforeScan();
      }
      const el = getTargetElement ? getTargetElement() : targetRef?.current || null;
      const detected = detectWordExportParts(el);
      setParts(detected.parts);
      setPreambleHtml(detected.preambleHtml);
      setStrategy(detected.strategy);

      const initialSel: Record<string, boolean> = {};
      detected.parts.forEach((p) => {
        initialSel[p.id] = true;
      });
      setSelectedIds(initialSel);
      setEditableTitle(
        (documentTitle || "")
          .replace(/\.docx?$/i, "")
          .replace(/\s+/g, " ")
          .trim() || "Tài liệu EduPlan AI"
      );
      setMathMode(defaultMathMode);
      setIsOpen(true);
    } catch (err: any) {
      setErrorMessage(err?.message || "Không thể phân tích các phần của tài liệu.");
      setIsOpen(true);
    } finally {
      setIsScanning(false);
    }
  };

  const selectedParts = useMemo(
    () => parts.filter((p) => Boolean(selectedIds[p.id])),
    [parts, selectedIds]
  );

  const allSelected = parts.length > 0 && selectedParts.length === parts.length;

  const toggleAll = () => {
    const nextVal = !allSelected;
    const next: Record<string, boolean> = {};
    parts.forEach((p) => {
      next[p.id] = nextVal;
    });
    setSelectedIds(next);
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportAllSelected = async () => {
    if (selectedParts.length === 0 || isExporting) return;
    setIsExporting(true);
    setErrorMessage(null);
    setDoneMessage(null);
    try {
      const count = await exportSplitPartsToWord({
        parts: selectedParts,
        preambleHtml,
        includePreamble,
        documentTitle: editableTitle.trim() || "Tài liệu EduPlan AI",
        mathMode,
        layoutOpts,
        onProgress: (current, total, filename) => {
          setProgress({ current, total, filename });
        },
      });
      setDoneMessage(`Đã tải xong ${count} file Word (.docx) riêng biệt theo từng phần.`);
    } catch (err: any) {
      setErrorMessage(err?.message || "Có lỗi khi xuất file Word theo từng phần.");
    } finally {
      setIsExporting(false);
      setProgress(null);
    }
  };

  const handleExportSinglePart = async (part: DetectedWordPart) => {
    if (isExporting || exportingPartId) return;
    setExportingPartId(part.id);
    setErrorMessage(null);
    setDoneMessage(null);
    try {
      await exportSplitPartsToWord({
        parts: [part],
        preambleHtml,
        includePreamble,
        documentTitle: editableTitle.trim() || "Tài liệu EduPlan AI",
        mathMode,
        layoutOpts,
      });
      const fn = buildPartWordFilename(part.partLabel, editableTitle.trim() || "Tài liệu EduPlan AI", mathMode);
      setDoneMessage(`Đã tải file: ${fn}`);
    } catch (err: any) {
      setErrorMessage(err?.message || `Không thể tải ${part.partLabel}.`);
    } finally {
      setExportingPartId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled || isScanning}
        onClick={handleOpen}
        title="Tách tài liệu thành từng file Word riêng theo Phần I, Phần II, Phần III, Phần IV..."
        className={cn(
          "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
          className
        )}
      >
        {isScanning ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <FileStack className="h-3.5 w-3.5" />
        )}
        <span>{label}</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isExporting && setIsOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <FileStack className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                    Tải file Word (.docx) theo từng phần
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tự động tách Phần I, Phần II, Phần III, Phần IV... thành từng file riêng biệt.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Editable Document Title / Topic */}
              <div className="space-y-1.5">
                <label
                  htmlFor="split-word-doc-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Tên hoặc chủ đề tài liệu (dùng đặt tên tự động cho từng file)
                </label>
                <input
                  id="split-word-doc-title"
                  type="text"
                  value={editableTitle}
                  onChange={(e) => setEditableTitle(e.target.value)}
                  disabled={isExporting}
                  placeholder="Ví dụ: Đề kiểm tra Cuối HK1 Toán 12..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </div>

              {/* Options Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Định dạng toán:
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => setMathMode("omml")}
                      className={cn(
                        "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                        mathMode === "omml"
                          ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                          : "text-slate-600 dark:text-slate-300"
                      )}
                    >
                      Word Equation (OMML)
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => setMathMode("mathtype")}
                      className={cn(
                        "px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer",
                        mathMode === "mathtype"
                          ? "bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs"
                          : "text-slate-600 dark:text-slate-300"
                      )}
                    >
                      Word MathType
                    </button>
                  </div>
                </div>

                {preambleHtml.trim().length > 0 && (
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includePreamble}
                      onChange={(e) => setIncludePreamble(e.target.checked)}
                      disabled={isExporting}
                      className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                    />
                    <span>Kèm tiêu đề chung ở đầu mỗi file phần</span>
                  </label>
                )}
              </div>

              {/* Fallback Warning if Only 1 Part Detected */}
              {strategy === "fallback" && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    Tài liệu hiện tại chưa có nhiều tiêu đề tách biệt dạng <strong>Phần I, Phần II, Phần III, Phần IV</strong> (hoặc mục La Mã <strong>I., II., III., IV.</strong>). Bạn vẫn có thể tải toàn bộ thành 1 file bên dưới.
                  </span>
                </div>
              )}

              {/* Parts Checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Danh sách các phần phát hiện ({parts.length} phần)
                  </span>
                  {parts.length > 1 && (
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={toggleAll}
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
                    >
                      {allSelected ? (
                        <>
                          <CheckSquare className="h-3.5 w-3.5" />
                          Bỏ chọn tất cả
                        </>
                      ) : (
                        <>
                          <Square className="h-3.5 w-3.5" />
                          Chọn tất cả
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  {parts.map((part) => {
                    const checked = Boolean(selectedIds[part.id]);
                    const previewFilename = buildPartWordFilename(
                      part.partLabel,
                      editableTitle.trim() || "Tài liệu EduPlan AI",
                      mathMode
                    );
                    const isThisLoading = exportingPartId === part.id;

                    return (
                      <div
                        key={part.id}
                        className={cn(
                          "flex items-start justify-between gap-3 px-3.5 py-2.5 transition-colors",
                          checked
                            ? "bg-white dark:bg-slate-900"
                            : "bg-slate-50/70 dark:bg-slate-950/40 opacity-65"
                        )}
                      >
                        <label className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={isExporting}
                            onChange={() => toggleOne(part.id)}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-teal-700 dark:text-teal-300">
                                {part.partLabel}
                              </span>
                              <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[360px]">
                                {part.headingText}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono truncate">
                              {previewFilename}
                            </div>
                          </div>
                        </label>

                        <button
                          type="button"
                          disabled={isExporting || Boolean(exportingPartId)}
                          onClick={() => handleExportSinglePart(part)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:border-teal-300 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                          title={`Tải riêng file ${previewFilename}`}
                        >
                          {isThisLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin text-teal-600" />
                          ) : (
                            <FileDown className="h-3 w-3 text-teal-600" />
                          )}
                          Tải riêng
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Progress / Feedback */}
              {progress && (
                <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-blue-800 dark:text-blue-200">
                    <span className="flex items-center gap-1.5 truncate">
                      <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                      Đang xuất file {progress.current}/{progress.total}: {progress.filename}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-blue-200/70 dark:bg-blue-900 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              {doneMessage && (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{doneMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 px-3.5 py-2 text-xs font-medium text-rose-800 dark:text-rose-200 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Đã chọn <strong className="text-slate-800 dark:text-slate-200">{selectedParts.length}</strong> / {parts.length} phần
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={isExporting || selectedParts.length === 0}
                  onClick={handleExportAllSelected}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang tách &amp; tải...
                    </>
                  ) : (
                    <>
                      <FileDown className="h-3.5 w-3.5" />
                      Tải về {selectedParts.length} file Word (.docx)
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SplitWordExportButton;
