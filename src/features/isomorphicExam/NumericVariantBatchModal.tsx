import React, { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import {
  X,
  CopyPlus,
  Sparkles,
  Play,
  Pause,
  Square,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  FileText,
  FileCheck,
  Download,
  FolderArchive,
  Copy,
  Printer,
  ArrowUpRight,
  Layers
} from "lucide-react";
import { MarkdownRenderer, typesetMathJax } from "../../components/MarkdownRenderer";
import { exportHtmlToWord } from "../../lib/exportUtils";
import { printElement } from "../../lib/print";
import {
  buildExamCodeSequence,
  generateSingleNumericVariant,
  runNumericVariantBatch,
  type NumericBatchProgress,
  type NumericExamVariant
} from "./numericVariantEngine";

interface NumericVariantBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  minCount?: number;
  baseExamCode: string;
  baseExamMarkdown: string;
  baseGradingMarkdown: string;
  subjectHint?: string;
  gradeHint?: string;
  cleanMarkdown?: (raw: string) => string;
  variants: NumericExamVariant[];
  onVariantsChange: React.Dispatch<React.SetStateAction<NumericExamVariant[]>>;
  onLoadVariantToMain?: (variant: NumericExamVariant) => void;
  onNotify: (msg: string) => void;
}

function suggestNextCode(baseCode: string): string {
  const cleaned = (baseCode || "1001").trim();
  const match = cleaned.match(/^(.*?)(\d+)$/);
  if (!match) return "1002";
  const prefix = match[1];
  const digits = match[2];
  const next = parseInt(digits, 10) + 1;
  return `${prefix}${String(next).padStart(digits.length, "0")}`;
}

export const NumericVariantBatchModal: React.FC<NumericVariantBatchModalProps> = ({
  isOpen,
  onClose,
  minCount = 2,
  baseExamCode,
  baseExamMarkdown,
  baseGradingMarkdown,
  subjectHint,
  gradeHint,
  cleanMarkdown,
  variants,
  onVariantsChange,
  onLoadVariantToMain,
  onNotify
}) => {
  const safeMinCount = Math.max(1, Math.min(24, Math.floor(minCount)));
  const presetCounts = useMemo(
    () => (safeMinCount === 1 ? [1, 2, 4, 6, 8, 12, 16, 24] : [2, 4, 6, 8, 12, 16, 24]),
    [safeMinCount]
  );

  const [variantCount, setVariantCount] = useState<number>(4);
  const [startCode, setStartCode] = useState<string>(() => suggestNextCode(baseExamCode));
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
  const [includeBaseInZip, setIncludeBaseInZip] = useState<boolean>(false);

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<"exam" | "grading">("exam");

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [regeneratingCode, setRegeneratingCode] = useState<string | null>(null);
  const [progress, setProgress] = useState<NumericBatchProgress | null>(null);

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<string>("");

  const pausedRef = useRef<boolean>(false);
  const cancelledRef = useRef<boolean>(false);
  const previewRef = useRef<HTMLDivElement | null>(null);

  // Off-screen staging DOM for reliable Word .docx Blob conversion during ZIP / combined export
  const stagingRef = useRef<HTMLDivElement | null>(null);
  const [stagingContent, setStagingContent] = useState<{ key: number; markdown: string } | null>(
    null
  );
  const stagingResolveRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (stagingContent && stagingResolveRef.current) {
      const resolve = stagingResolveRef.current;
      stagingResolveRef.current = null;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    }
  }, [stagingContent]);

  // Keep default startCode synced when modal opens with a fresh baseExamCode (only if no variants yet)
  useEffect(() => {
    if (isOpen && variants.length === 0) {
      setStartCode(suggestNextCode(baseExamCode));
    }
  }, [isOpen, baseExamCode, variants.length]);

  // Automatically select first completed variant if nothing selected yet
  useEffect(() => {
    if (!isOpen) return;
    if (selectedCode && variants.some((v) => v.code === selectedCode)) return;
    const firstDone = variants.find((v) => v.status === "done");
    if (firstDone) {
      setSelectedCode(firstDone.code);
    } else if (variants.length > 0) {
      setSelectedCode(variants[0].code);
    }
  }, [isOpen, variants, selectedCode]);

  const previewCodes = useMemo(
    () => buildExamCodeSequence(startCode, variantCount, safeMinCount),
    [startCode, variantCount, safeMinCount]
  );

  const doneVariants = useMemo(
    () => variants.filter((v) => v.status === "done" && v.examMarkdown.trim().length > 0),
    [variants]
  );

  const activeVariant = useMemo(
    () => variants.find((v) => v.code === selectedCode) || doneVariants[0] || variants[0] || null,
    [variants, selectedCode, doneVariants]
  );

  if (!isOpen) return null;

  const hasBaseExam = Boolean(baseExamMarkdown && baseExamMarkdown.trim().length >= 80);

  const renderMarkdownToDocxBlob = async (
    markdown: string,
    filename: string,
    mode: "omml" | "mathtype"
  ): Promise<Blob> => {
    await new Promise<void>((resolve) => {
      stagingResolveRef.current = resolve;
      setStagingContent({ key: Date.now() + Math.random(), markdown });
    });

    if (!stagingRef.current) {
      throw new Error("Không khởi tạo được vùng đệm xuất Word.");
    }

    await typesetMathJax(stagingRef.current);
    await new Promise((r) => setTimeout(r, 140));

    const blob = await exportHtmlToWord(stagingRef.current, filename, mode, true);
    if (!blob || !(blob instanceof Blob) || blob.size === 0) {
      throw new Error(`Không tạo được file ${filename}.`);
    }
    return blob;
  };

  const handleStartBatch = async () => {
    if (!hasBaseExam) {
      onNotify("Chưa có đề gốc bước trước để đổi số. Vui lòng sinh đề ở Bước 2 trước!");
      return;
    }

    const safeCount = Math.max(safeMinCount, Math.min(24, Math.floor(variantCount || safeMinCount)));
    setVariantCount(safeCount);
    const codes = buildExamCodeSequence(startCode, safeCount, safeMinCount);

    const initialList: NumericExamVariant[] = codes.map((code, idx) => ({
      code,
      index: idx + 1,
      status: "pending",
      examMarkdown: "",
      gradingMarkdown: "",
      changeSummary: ""
    }));

    onVariantsChange(initialList);
    setSelectedCode(codes[0]);
    setPreviewTab("exam");
    pausedRef.current = false;
    cancelledRef.current = false;
    setIsPaused(false);
    setIsRunning(true);
    setProgress({
      currentIndex: 0,
      total: codes.length,
      currentCode: codes[0],
      completed: 0,
      failed: 0,
      statusText: `Bắt đầu sinh ${codes.length} mã đề đổi số từ Mã gốc ${baseExamCode}…`,
      isPaused: false
    });

    try {
      const result = await runNumericVariantBatch({
        baseExamMarkdown,
        baseGradingMarkdown,
        baseExamCode,
        codes,
        shuffleOptions,
        subjectHint,
        gradeHint,
        cleanMarkdown,
        controller: {
          isPaused: () => pausedRef.current,
          isCancelled: () => cancelledRef.current
        },
        onProgress: (p) => setProgress(p),
        onVariantUpdate: (updated) => {
          onVariantsChange((prev) =>
            prev.map((item) => (item.code === updated.code ? updated : item))
          );
          if (updated.status === "done") {
            setSelectedCode((curr) => curr || updated.code);
          }
        }
      });

      if (result.cancelled) {
        onNotify(`Đã dừng sinh mã đề. Hiện có ${result.completed}/${codes.length} mã đề hoàn tất.`);
      } else if (result.failed > 0) {
        onNotify(
          `Hoàn tất ${result.completed}/${codes.length} mã đề (${result.failed} mã gặp lỗi — có thể bấm Sinh lại từng mã).`
        );
      } else {
        onNotify(`Đã sinh thành công trọn bộ ${result.completed} mã đề chỉ đổi số từ đề gốc!`);
      }
    } catch (err: any) {
      onNotify(err?.message || "Đã xảy ra lỗi trong quá trình sinh loạt mã đề.");
    } finally {
      setIsRunning(false);
      setIsPaused(false);
      pausedRef.current = false;
    }
  };

  const handleTogglePause = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setIsPaused(next);
  };

  const handleCancelBatch = () => {
    cancelledRef.current = true;
    pausedRef.current = false;
    setIsPaused(false);
  };

  const handleRegenerateSingle = async (target: NumericExamVariant) => {
    if (isRunning || regeneratingCode) return;
    setRegeneratingCode(target.code);
    onVariantsChange((prev) =>
      prev.map((v) =>
        v.code === target.code ? { ...v, status: "generating", error: undefined } : v
      )
    );

    const otherSummaries = variants
      .filter((v) => v.code !== target.code && v.status === "done" && v.changeSummary)
      .map((v) => `Mã ${v.code}: ${v.changeSummary}`);

    try {
      const regenerated = await generateSingleNumericVariant({
        baseExamMarkdown,
        baseGradingMarkdown,
        baseExamCode,
        targetCode: target.code,
        variantIndex: target.index,
        totalVariants: Math.max(variants.length, 2),
        previousChangeSummaries: otherSummaries,
        shuffleOptions,
        subjectHint,
        gradeHint,
        cleanMarkdown,
        controller: {
          isPaused: () => false,
          isCancelled: () => false
        }
      });

      onVariantsChange((prev) =>
        prev.map((v) => (v.code === target.code ? regenerated : v))
      );
      setSelectedCode(target.code);
      onNotify(`Đã sinh lại thành công Mã đề ${target.code} với bộ số mới!`);
    } catch (err: any) {
      onVariantsChange((prev) =>
        prev.map((v) =>
          v.code === target.code
            ? { ...v, status: "error", error: err?.message || "Lỗi sinh lại mã đề." }
            : v
        )
      );
      onNotify(`Không sinh lại được Mã đề ${target.code}: ${err?.message || "Vui lòng thử lại."}`);
    } finally {
      setRegeneratingCode(null);
    }
  };

  const handleExportSingleWord = async (mode: "omml" | "mathtype") => {
    if (!activeVariant || activeVariant.status !== "done" || !previewRef.current) return;
    setIsExporting(true);
    setExportStatus(`Đang xuất Word Mã đề ${activeVariant.code}…`);
    try {
      await typesetMathJax(previewRef.current);
      await new Promise((r) => setTimeout(r, 120));
      const prefix = previewTab === "exam" ? "DeDoiSo" : "DapAn_HDC";
      const suffix = mode === "mathtype" ? "_MathType" : "";
      await exportHtmlToWord(
        previewRef.current,
        `${prefix}_Ma${activeVariant.code}${suffix}.docx`,
        mode,
        false
      );
      onNotify(`Đã tải file Word (${prefix}_Ma${activeVariant.code}${suffix}.docx)!`);
    } catch (err: any) {
      onNotify(`Lỗi xuất Word: ${err?.message || "Vui lòng thử lại."}`);
    } finally {
      setIsExporting(false);
      setExportStatus("");
    }
  };

  const handleExportAllZip = async (mode: "omml" | "mathtype") => {
    if (doneVariants.length === 0) return;
    setIsExporting(true);
    try {
      const zip = new JSZip();
      const suffix = mode === "mathtype" ? "_MathType" : "";

      const listToPack: Array<{ code: string; examMarkdown: string; gradingMarkdown: string }> = [
        ...(includeBaseInZip
          ? [
              {
                code: `${baseExamCode}_Goc`,
                examMarkdown: baseExamMarkdown,
                gradingMarkdown: baseGradingMarkdown
              }
            ]
          : []),
        ...doneVariants
      ];

      for (let i = 0; i < listToPack.length; i++) {
        const item = listToPack[i];
        setExportStatus(
          `Đang đóng gói Word (${i + 1}/${listToPack.length}): Mã đề ${item.code}…`
        );

        const examBlob = await renderMarkdownToDocxBlob(
          item.examMarkdown,
          `DeThi_Ma${item.code}${suffix}.docx`,
          mode
        );
        zip.file(`DeThi_Ma${item.code}${suffix}.docx`, examBlob);

        if (item.gradingMarkdown && item.gradingMarkdown.trim()) {
          const gradeBlob = await renderMarkdownToDocxBlob(
            item.gradingMarkdown,
            `DapAn_HDC_Ma${item.code}${suffix}.docx`,
            mode
          );
          zip.file(`DapAn_HDC_Ma${item.code}${suffix}.docx`, gradeBlob);
        }
      }

      // Master combined Answer Key Word file for all packed codes
      setExportStatus("Đang tạo file Word Tổng hợp Đáp án tất cả mã đề…");
      const combinedGradingMd = listToPack
        .map(
          (item, idx) =>
            `${idx > 0 ? '\n\n<div style="page-break-before: always;"></div>\n\n' : ""}## ĐÁP ÁN & HƯỚNG DẪN CHẤM — MÃ ĐỀ ${item.code}\n\n${item.gradingMarkdown}`
        )
        .join("\n\n");
      const masterBlob = await renderMarkdownToDocxBlob(
        combinedGradingMd,
        `TongHop_DapAn_${listToPack.length}MaDe${suffix}.docx`,
        mode
      );
      zip.file(`TongHop_DapAn_${listToPack.length}MaDe${suffix}.docx`, masterBlob);

      setExportStatus("Đang nén file ZIP…");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      saveAs(zipBlob, `Bo_${listToPack.length}_MaDe_DoiSo${suffix}.zip`);
      onNotify(
        `Đã tải trọn bộ ZIP gồm ${listToPack.length} mã đề + file Tổng hợp Đáp án (.docx)!`
      );
    } catch (err: any) {
      onNotify(`Lỗi xuất trọn bộ ZIP: ${err?.message || "Vui lòng thử lại."}`);
    } finally {
      setIsExporting(false);
      setExportStatus("");
      setStagingContent(null);
    }
  };

  const handleExportCombinedSingleWord = async () => {
    if (doneVariants.length === 0) return;
    setIsExporting(true);
    setExportStatus(`Đang gộp ${doneVariants.length} mã đề vào 1 file Word…`);
    try {
      const combinedMd = [
        ...doneVariants.map(
          (v, idx) =>
            `${idx > 0 ? '\n\n<div style="page-break-before: always;"></div>\n\n' : ""}${v.examMarkdown}`
        ),
        '\n\n<div style="page-break-before: always;"></div>\n\n# PHẦN ĐÁP ÁN & HƯỚNG DẪN CHẤM TỔNG HỢP',
        ...doneVariants.map(
          (v, idx) =>
            `${idx > 0 ? '\n\n<div style="page-break-before: always;"></div>\n\n' : ""}## MÃ ĐỀ ${v.code}\n\n${v.gradingMarkdown}`
        )
      ].join("\n\n");

      const blob = await renderMarkdownToDocxBlob(
        combinedMd,
        `Gop_${doneVariants.length}_MaDe_DoiSo.docx`,
        "omml"
      );
      saveAs(blob, `Gop_${doneVariants.length}_MaDe_DoiSo.docx`);
      onNotify(`Đã tải 1 file Word gộp đủ ${doneVariants.length} mã đề & đáp án!`);
    } catch (err: any) {
      onNotify(`Lỗi xuất file Word gộp: ${err?.message || "Vui lòng thử lại."}`);
    } finally {
      setIsExporting(false);
      setExportStatus("");
      setStagingContent(null);
    }
  };

  const progressPct =
    progress && progress.total > 0
      ? Math.round(((progress.completed + progress.failed) / progress.total) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-[1380px] h-[93vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* HEADER */}
        <div className="shrink-0 px-5 py-3.5 bg-gradient-to-r from-slate-900 via-indigo-950/80 to-slate-900 border-b border-slate-700/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-md shrink-0">
              <CopyPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                Sinh {safeMinCount}–24 Mã Đề Tương Tự Chỉ Đổi Số (Từ Đề Gốc Mã {baseExamCode})
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                Giữ nguyên 100% cấu trúc, thứ tự câu, lời văn &amp; độ khó của đề gốc — chỉ đổi bộ
                số liệu và tự động tính lại toàn bộ đáp án, lời giải chuẩn xác.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isRunning) {
                cancelledRef.current = true;
              }
              onClose();
            }}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer shrink-0"
            title="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* CONFIGURATION & GENERATION CONTROLS BAR */}
        <div className="shrink-0 px-5 py-3 bg-slate-800/80 border-b border-slate-700/80 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Count selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-200 whitespace-nowrap">
                Số mã đề ({safeMinCount}–24):
              </span>
              <div className="inline-flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-700">
                {presetCounts.map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setVariantCount(n)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-all disabled:opacity-50 ${
                      variantCount === n
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={safeMinCount}
                max={24}
                disabled={isRunning}
                value={variantCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    setVariantCount(Math.max(safeMinCount, Math.min(24, val)));
                  }
                }}
                className="w-16 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-600 text-xs font-bold text-center text-white tabular-nums focus:outline-none focus:border-indigo-400"
                title={`Nhập số lượng mã đề bất kỳ từ ${safeMinCount} đến 24`}
              />
            </div>

            {/* Start Code + Options */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-300 whitespace-nowrap">
                  Mã bắt đầu:
                </span>
                <input
                  type="text"
                  disabled={isRunning}
                  value={startCode}
                  onChange={(e) => setStartCode(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-600 text-xs font-bold text-cyan-300 text-center tabular-nums focus:outline-none focus:border-cyan-400"
                  placeholder="1002"
                />
                <span className="text-[11px] text-slate-400 font-mono hidden xl:inline">
                  ({previewCodes[0]} → {previewCodes[previewCodes.length - 1]})
                </span>
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  disabled={isRunning}
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="rounded border-slate-600 accent-indigo-500 cursor-pointer"
                />
                <span>Đảo thêm A/B/C/D</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeBaseInZip}
                  onChange={(e) => setIncludeBaseInZip(e.target.checked)}
                  className="rounded border-slate-600 accent-emerald-500 cursor-pointer"
                />
                <span>Kèm đề gốc ({baseExamCode}) vào ZIP</span>
              </label>
            </div>

            {/* Primary Start / Pause / Stop CTA */}
            <div className="flex items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  disabled={!hasBaseExam || isExporting || Boolean(regeneratingCode)}
                  onClick={handleStartBatch}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 disabled:opacity-45 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Sinh {variantCount} mã đề đổi số</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{isPaused ? "Tiếp tục" : "Tạm dừng"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelBatch}
                    className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Dừng</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Live Batch Progress Bar */}
          {(isRunning || progress) && (
            <div className="bg-slate-900/90 border border-slate-700 rounded-xl px-3.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-cyan-300 flex items-center gap-2 truncate">
                  {isRunning && !isPaused && <RotateCw className="w-3.5 h-3.5 animate-spin shrink-0" />}
                  <span>{progress?.statusText}</span>
                </span>
                <span className="font-mono font-bold text-slate-200 shrink-0 tabular-nums">
                  {progress?.completed || 0}/{progress?.total || variantCount} mã ({progressPct}%)
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${Math.max(isRunning ? 4 : 0, progressPct)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* MAIN 2-COLUMN STUDIO BODY */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* LEFT RAIL: LIST OF GENERATED CODES */}
          <aside className="w-full md:w-72 shrink-0 bg-slate-950/70 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col max-h-48 md:max-h-none">
            <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                Danh sách mã đề ({doneVariants.length}/{variants.length || variantCount})
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {variants.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400 space-y-2">
                  <p className="font-semibold text-slate-300">
                    Sẵn sàng sinh {variantCount} mã đề:
                  </p>
                  <div className="flex flex-wrap justify-center gap-1">
                    {previewCodes.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] font-mono text-cyan-300"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Bấm <strong>Sinh {variantCount} mã đề đổi số</strong> ở phía trên để hệ thống
                    tự động tạo từng mã đề chỉ đổi số liệu và tính lại đáp án chính xác.
                  </p>
                </div>
              ) : (
                variants.map((item) => {
                  const isSelected = activeVariant?.code === item.code;
                  const isItemBusy =
                    item.status === "generating" || regeneratingCode === item.code;
                  return (
                    <div
                      key={item.code}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedCode(item.code)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedCode(item.code);
                        }
                      }}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-indigo-950/70 border-indigo-500 shadow-sm"
                          : "bg-slate-900/80 border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {item.status === "done" ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : isItemBusy ? (
                            <RotateCw className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                          ) : item.status === "error" ? (
                            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          )}
                          <span className="text-xs font-extrabold text-white truncate">
                            Mã đề {item.code}
                          </span>
                        </div>

                        {(item.status === "done" || item.status === "error") && !isRunning && (
                          <button
                            type="button"
                            disabled={Boolean(regeneratingCode)}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRegenerateSingle(item);
                            }}
                            title="Sinh lại mã đề này với bộ số khác"
                            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
                          >
                            <RotateCw className="w-2.5 h-2.5" />
                            <span>Sinh lại</span>
                          </button>
                        )}
                      </div>

                      {item.status === "done" && item.changeSummary && (
                        <p className="mt-1 text-[10px] text-slate-400 line-clamp-2 leading-snug">
                          {item.changeSummary}
                        </p>
                      )}
                      {item.status === "error" && item.error && (
                        <p className="mt-1 text-[10px] text-rose-300 line-clamp-2 leading-snug">
                          {item.error}
                        </p>
                      )}
                      {isItemBusy && (
                        <p className="mt-1 text-[10px] text-cyan-300">
                          Đang đổi số &amp; tính lại đáp án…
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT PANE: PREVIEW + SINGLE & BATCH WORD/ZIP EXPORT */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-slate-900">
            {/* Batch Export Bar (visible once >= 1 variant is ready) */}
            {doneVariants.length > 0 && (
              <div className="shrink-0 px-4 py-2.5 bg-emerald-950/35 border-b border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-emerald-200 flex items-center gap-2">
                  <FolderArchive className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    {exportStatus ||
                      `Đã sẵn sàng ${doneVariants.length} mã đề đổi số — xuất trọn bộ Word / ZIP:`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isExporting || isRunning}
                    onClick={() => handleExportAllZip("omml")}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Tải file ZIP gồm từng file Word Đề thi, Đáp án riêng và 1 file Tổng hợp Đáp án (Equation OMML)"
                  >
                    <FolderArchive className="w-3.5 h-3.5" />
                    <span>Tải trọn bộ ZIP (Equation)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting || isRunning}
                    onClick={() => handleExportAllZip("mathtype")}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Tải file ZIP tất cả mã đề chuẩn MathType"
                  >
                    <FolderArchive className="w-3.5 h-3.5" />
                    <span>Tải trọn bộ ZIP (MathType)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting || isRunning}
                    onClick={handleExportCombinedSingleWord}
                    className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Gộp toàn bộ các mã đề và đáp án vào duy nhất 1 file Word có ngắt trang"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>1 file Word gộp tất cả</span>
                  </button>
                </div>
              </div>
            )}

            {/* Selected Variant Sub-Toolbar */}
            {activeVariant && activeVariant.status === "done" && (
              <div className="shrink-0 px-4 py-2 bg-slate-800/70 border-b border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("exam")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      previewTab === "exam"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-900 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Đề thi (Mã {activeVariant.code})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("grading")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      previewTab === "grading"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-900 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Đáp án &amp; HDC (Mã {activeVariant.code})</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {onLoadVariantToMain && (
                    <button
                      type="button"
                      onClick={() => {
                        onLoadVariantToMain(activeVariant);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Đưa mã đề này ra Tab chính (để AI rà soát 100% hoặc xuất Word 2 cột)"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Nạp vào Tab chính</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExportSingleWord("omml")}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (Equation)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => handleExportSingleWord("mathtype")}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (MathType)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const md =
                        previewTab === "exam"
                          ? activeVariant.examMarkdown
                          : activeVariant.gradingMarkdown;
                      navigator.clipboard.writeText(md);
                      onNotify(`Đã sao chép nội dung Mã đề ${activeVariant.code}!`);
                    }}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                    title="Sao chép nội dung"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (previewRef.current) {
                        printElement(previewRef.current, `DeDoiSo_Ma${activeVariant.code}`);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                    title="In / Xuất PDF"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* A4 WHITE PAPER PREVIEW */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-slate-950/60">
              {!activeVariant ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-3 text-slate-300">
                  <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700">
                    <CopyPlus className="w-10 h-10 text-cyan-400" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Sinh hàng loạt {safeMinCount}–24 mã đề tương tự chỉ đổi số
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Hệ thống lấy trực tiếp đề thi đang có ở bước trước (Mã{" "}
                    <strong className="text-cyan-300">{baseExamCode}</strong>), giữ nguyên 100% khung
                    đề, số câu, lời văn và độ khó — chỉ thay bộ số liệu khác nhau cho từng mã đề và
                    tính lại toàn bộ đáp án A/B/C/D, Đúng/Sai, Trả lời ngắn và Tự luận.
                  </p>
                </div>
              ) : activeVariant.status === "generating" ? (
                <div className="h-full flex flex-col items-center justify-center gap-3 text-cyan-300">
                  <RotateCw className="w-8 h-8 animate-spin" />
                  <p className="text-sm font-bold">
                    Đang sinh Mã đề {activeVariant.code} (chỉ đổi số &amp; tính lại đáp án)…
                  </p>
                </div>
              ) : activeVariant.status === "error" ? (
                <div className="h-full flex flex-col items-center justify-center gap-3 text-center max-w-md mx-auto">
                  <AlertCircle className="w-9 h-9 text-rose-400" />
                  <p className="text-sm font-bold text-rose-200">
                    Mã đề {activeVariant.code} chưa sinh thành công
                  </p>
                  <p className="text-xs text-slate-400">{activeVariant.error}</p>
                  <button
                    type="button"
                    disabled={isRunning || Boolean(regeneratingCode)}
                    onClick={() => handleRegenerateSingle(activeVariant)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Sinh lại Mã đề {activeVariant.code}</span>
                  </button>
                </div>
              ) : activeVariant.status === "pending" ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
                  <Clock className="w-7 h-7" />
                  <p className="text-xs font-semibold">
                    Mã đề {activeVariant.code} đang chờ đến lượt…
                  </p>
                </div>
              ) : (
                <div
                  ref={previewRef}
                  className="bg-white text-slate-900 p-6 md:p-8 rounded-xl shadow-lg border border-slate-200 max-w-4xl mx-auto tex2jax_process"
                  style={{ fontFamily: "'Times New Roman', serif", lineHeight: 1.65 }}
                >
                  <MarkdownRenderer
                    key={`nv_${activeVariant.code}_${previewTab}_${activeVariant.examMarkdown.length}`}
                    content={
                      previewTab === "exam"
                        ? activeVariant.examMarkdown
                        : activeVariant.gradingMarkdown
                    }
                    skipWorksheetFormatting
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Off-screen staging renderer for high-fidelity Word .docx Blob export */}
        <div
          aria-hidden="true"
          className="fixed -left-[99999px] top-0 w-[900px] bg-white text-slate-900 p-6 pointer-events-none opacity-0 tex2jax_process"
          style={{ fontFamily: "'Times New Roman', serif", lineHeight: 1.65 }}
        >
          <div ref={stagingRef}>
            {stagingContent && (
              <MarkdownRenderer
                key={stagingContent.key}
                content={stagingContent.markdown}
                skipWorksheetFormatting
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NumericVariantBatchModal;
