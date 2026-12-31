import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  Upload,
  FileText,
  FileDown,
  Printer,
  Copy,
  Check,
  Trash2,
  Sparkles,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  Columns2,
  FileCode2,
  LayoutTemplate,
  BookOpen,
  Eye,
  Wand2,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { MarkdownRenderer, typesetMathJax } from "../../components/MarkdownRenderer";
import { SplitWordExportButton } from "../../components/SplitWordExportButton";
import {
  AI_DOC_TEMPLATES,
  createDefaultMetadata,
  DEFAULT_BEAUTIFY_OPTIONS,
  getTemplateById,
  SAMPLE_MESSY_AI_DOCUMENT,
  type AiBeautifyOptions,
  type AiDocMetadata,
  type AiDocTemplateConfig,
  type AiDocTemplateId,
  type SolutionDisplayMode,
} from "./aiDocTemplates";
import {
  beautifyAiContent,
  extractUploadedAiDocument,
  type ExtractedDocumentInfo,
} from "./aiDocNormalizer";

const TemplateDocumentHeader: React.FC<{
  template: AiDocTemplateConfig;
  meta: AiDocMetadata;
}> = ({ template, meta }) => {
  const safeSubject = meta.subject.trim() || "TOÁN";
  const safeGrade = meta.grade.trim();
  const subjectLine = safeGrade ? `MÔN: ${safeSubject} ${safeGrade}` : `MÔN: ${safeSubject}`;

  if (template.headerStyle === "admin_two_col" || template.headerStyle === "bw_classic") {
    const isBw = template.headerStyle === "bw_classic";
    const accent = isBw ? "#111827" : template.accentHex;
    return (
      <div className="mb-5">
        <table
          className="w-full border-collapse mb-3"
          style={{ width: "100%", borderCollapse: "collapse", border: "none" }}
        >
          <tbody>
            <tr>
              <td
                className="align-top text-center pr-3"
                style={{ width: "44%", border: "none", padding: "2px 8px 2px 0", textAlign: "center", verticalAlign: "top" }}
              >
                <div className="text-[13px] font-semibold uppercase tracking-wide text-slate-800">
                  {meta.department || "SỞ GIÁO DỤC VÀ ĐÀO TẠO"}
                </div>
                <div
                  className="text-[13px] font-bold uppercase mt-0.5"
                  style={{ color: accent }}
                >
                  {meta.schoolName || "TRƯỜNG THPT EDUPLAN AI"}
                </div>
                <div
                  className="mx-auto mt-1.5"
                  style={{ width: "92px", borderBottom: `1px solid ${accent}` }}
                />
                {meta.teacherName.trim() && (
                  <div className="text-[12px] italic text-slate-600 mt-1">
                    GV: {meta.teacherName.trim()}
                  </div>
                )}
              </td>
              <td
                className="align-top text-center pl-3"
                style={{ width: "56%", border: "none", padding: "2px 0 2px 8px", textAlign: "center", verticalAlign: "top" }}
              >
                <div
                  className="text-[14px] font-bold uppercase tracking-wide"
                  style={{ color: accent }}
                >
                  {meta.examTitle || "ĐỀ KIỂM TRA ĐỊNH KÌ"}
                </div>
                <div className="text-[13px] font-bold uppercase text-slate-900 mt-0.5">
                  NĂM HỌC {meta.schoolYear || "2026 - 2027"}
                </div>
                <div className="text-[13px] font-bold uppercase text-slate-900 mt-0.5">
                  {subjectLine}
                </div>
                <div className="text-[12px] italic text-slate-700 mt-0.5">
                  Thời gian làm bài: {meta.duration || "90 phút"} (không kể thời gian phát đề)
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {meta.examCode.trim() && (
          <div className="flex justify-end mb-2.5">
            <div
              className="inline-block px-3 py-1 text-[12px] font-bold uppercase tracking-wide"
              style={{
                border: `1.5px solid ${accent}`,
                color: accent,
              }}
            >
              Mã đề: {meta.examCode.trim()}
            </div>
          </div>
        )}

        {meta.showStudentInfoBox && (
          <div
            className="text-[13px] text-slate-800 py-2 px-3 mb-3"
            style={{
              borderTop: `1px solid ${accent}`,
              borderBottom: `1px solid ${accent}`,
            }}
          >
            <div className="flex flex-wrap justify-between gap-y-1.5">
              <span>
                <strong>Họ và tên thí sinh:</strong> .................................................................
              </span>
              <span>
                <strong>Số báo danh:</strong> ............................
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (template.headerStyle === "worksheet_band") {
    return (
      <div className="mb-5">
        <div
          className="px-4 py-3 mb-3"
          style={{
            border: `1.5px solid ${template.borderColorHex}`,
            backgroundColor: "#ECFDF5",
          }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[12px] font-semibold uppercase text-emerald-900">
            <span>{meta.schoolName || "TRƯỜNG THPT EDUPLAN AI"}</span>
            <span>Năm học {meta.schoolYear || "2026 - 2027"}</span>
          </div>
          <h1
            className="text-center text-[17px] font-bold uppercase mt-1.5 tracking-wide"
            style={{ color: template.headingAccentColor }}
          >
            {meta.examTitle || "PHIẾU HỌC TẬP"}
          </h1>
          <div className="text-center text-[13px] text-emerald-900 mt-0.5">
            {subjectLine}
            {meta.duration ? ` · Thời lượng: ${meta.duration}` : ""}
            {meta.teacherName.trim() ? ` · GV: ${meta.teacherName.trim()}` : ""}
          </div>
        </div>

        {meta.showStudentInfoBox && (
          <table
            className="w-full border-collapse text-[13px] text-slate-800 mb-3"
            style={{ width: "100%", borderCollapse: "collapse" }}
          >
            <tbody>
              <tr>
                <td style={{ border: "1px solid #94A3B8", padding: "6px 10px", width: "52%" }}>
                  <strong>Họ và tên:</strong> ....................................................
                </td>
                <td style={{ border: "1px solid #94A3B8", padding: "6px 10px", width: "24%" }}>
                  <strong>Lớp:</strong> .................
                </td>
                <td style={{ border: "1px solid #94A3B8", padding: "6px 10px", width: "24%" }}>
                  <strong>Điểm:</strong> ...............
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    );
  }

  if (template.headerStyle === "outline_banner") {
    return (
      <div className="mb-5 pb-3" style={{ borderBottom: `2px solid ${template.borderColorHex}` }}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] uppercase font-semibold text-indigo-900">
          <span>{meta.schoolName || "TRƯỜNG THPT EDUPLAN AI"}</span>
          <span>Năm học {meta.schoolYear || "2026 - 2027"}</span>
        </div>
        <h1
          className="text-center text-[18px] font-bold uppercase mt-2 tracking-wide"
          style={{ color: template.headingAccentColor }}
        >
          {meta.examTitle || "ĐỀ CƯƠNG ÔN TẬP CHUYÊN ĐỀ"}
        </h1>
        <div className="text-center text-[13px] font-medium text-slate-700 mt-1">
          {subjectLine}
          {meta.teacherName.trim() ? ` · Biên soạn: ${meta.teacherName.trim()}` : ""}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-5 pb-3" style={{ borderBottom: `2px solid ${template.borderColorHex}` }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold uppercase text-amber-900">
        <span>{meta.schoolName || "TRƯỜNG THPT EDUPLAN AI"}</span>
        <span>{meta.examCode.trim() ? `Mã đề: ${meta.examCode.trim()}` : `Năm học ${meta.schoolYear}`}</span>
      </div>
      <h1
        className="text-center text-[17px] font-bold uppercase mt-1.5 tracking-wide"
        style={{ color: template.headingAccentColor }}
      >
        {meta.examTitle || "ĐÁP ÁN & HƯỚNG DẪN CHẤM CHI TIẾT"}
      </h1>
      <div className="text-center text-[13px] text-slate-700 mt-0.5">
        {subjectLine}
        {meta.duration ? ` · Thời gian: ${meta.duration}` : ""}
        {meta.teacherName.trim() ? ` · GV: ${meta.teacherName.trim()}` : ""}
      </div>
    </div>
  );
};

export function AiDocBeautifierWorkspace() {
  const [rawInput, setRawInput] = useState<string>("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<AiDocTemplateId>("exam_gdpt_2018");
  const [metadata, setMetadata] = useState<AiDocMetadata>(() => createDefaultMetadata());
  const [options, setOptions] = useState<AiBeautifyOptions>({ ...DEFAULT_BEAUTIFY_OPTIONS });
  const [leftSubTab, setLeftSubTab] = useState<"input" | "template" | "header">("input");

  const [uploadedInfo, setUploadedInfo] = useState<ExtractedDocumentInfo | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parseProgress, setParseProgress] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isExportingWord, setIsExportingWord] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewExportRef = useRef<HTMLDivElement | null>(null);

  const activeTemplate = useMemo(() => getTemplateById(selectedTemplateId), [selectedTemplateId]);

  const beautified = useMemo(
    () => beautifyAiContent(rawInput, options),
    [rawInput, options]
  );

  useEffect(() => {
    if (!previewExportRef.current || !beautified.fullMarkdown) return;
    const timer = window.setTimeout(() => {
      if (previewExportRef.current) {
        typesetMathJax(previewExportRef.current);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [beautified.fullMarkdown, selectedTemplateId, metadata.examTitle]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4200);
  };

  const applyInferredMetadata = (inferred: Partial<AiDocMetadata>) => {
    if (!inferred || Object.keys(inferred).length === 0) return;
    setMetadata((prev) => ({
      ...prev,
      examTitle: inferred.examTitle || prev.examTitle,
      subject: inferred.subject || prev.subject,
      grade: inferred.grade || prev.grade,
      duration: inferred.duration || prev.duration,
      examCode: inferred.examCode || prev.examCode,
    }));
  };

  const handleSelectTemplate = (tplId: AiDocTemplateId) => {
    const tpl = getTemplateById(tplId);
    setSelectedTemplateId(tplId);
    setMetadata((prev) => ({
      ...prev,
      showStudentInfoBox: tpl.showStudentBoxDefault,
      showEndMarker: tpl.showEndMarkerDefault,
    }));
    if (tplId === "solution_key_academic" && options.solutionMode === "hide") {
      setOptions((prev) => ({ ...prev, solutionMode: "inline" }));
    }
  };

  const handleFileProcess = async (file: File) => {
    setErrorMessage(null);
    setIsParsingFile(true);
    setParseProgress("Đang đọc tài liệu...");
    try {
      const info = await extractUploadedAiDocument(file, (msg) => setParseProgress(msg));
      if (!info.rawText.trim()) {
        setErrorMessage(
          "Không đọc được nội dung văn bản từ file này. Thầy/cô vui lòng kiểm tra lại file hoặc dán nội dung trực tiếp."
        );
        return;
      }
      setUploadedInfo(info);
      setRawInput(info.rawText);

      const tempRes = beautifyAiContent(info.rawText, options);
      applyInferredMetadata(tempRes.inferredMetadata);

      showToast(`Đã nạp xong "${info.fileName}" và tự động chuẩn hóa công thức.`);
    } catch (err: any) {
      setErrorMessage(err?.message || "Không thể đọc file đã chọn. Vui lòng thử lại.");
    } finally {
      setIsParsingFile(false);
      setParseProgress("");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await handleFileProcess(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await handleFileProcess(file);
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setUploadedInfo(null);
    setRawInput(SAMPLE_MESSY_AI_DOCUMENT);
    const tempRes = beautifyAiContent(SAMPLE_MESSY_AI_DOCUMENT, options);
    applyInferredMetadata(tempRes.inferredMetadata);
    showToast("Đã nạp đề mẫu thô từ ChatGPT/Gemini và tự động làm đẹp công thức.");
  };

  const handleClearAll = () => {
    setRawInput("");
    setUploadedInfo(null);
    setErrorMessage(null);
    showToast("Đã xóa trắng nội dung để sẵn sàng nhập file mới.");
  };

  const buildSafeExportBasename = () => {
    const raw = (metadata.examTitle || uploadedInfo?.fileName || "Tai_lieu_lam_dep")
      .replace(/\.(docx|pdf|md|txt|html)$/i, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 64);
    return raw || "Tai_lieu_lam_dep";
  };

  const handleExportWord = async (mode: "omml" | "mathtype", forceTwoCol?: boolean) => {
    if (!previewExportRef.current || !beautified.fullMarkdown) return;
    setIsExportingWord(true);
    setErrorMessage(null);
    try {
      await typesetMathJax(previewExportRef.current);
      await new Promise((r) => setTimeout(r, 150));

      const { exportHtmlToWord } = await import("../../lib/exportUtils");
      const useTwoCol = forceTwoCol ?? activeTemplate.defaultColumns === 2;
      const baseName = buildSafeExportBasename();
      const suffix = `${mode === "mathtype" ? "_MathType" : "_OMML"}${useTwoCol ? "_2Cot" : ""}.docx`;

      await exportHtmlToWord(
        previewExportRef.current,
        `${baseName}${suffix}`,
        mode,
        false,
        useTwoCol
          ? { layout: "two-column", showPageNumbers: true }
          : { layout: "standard", showPageNumbers: true }
      );
      showToast(
        mode === "mathtype"
          ? `Đã xuất file Word MathType (${baseName}${suffix}).`
          : useTwoCol
          ? `Đã xuất file Word 2 cột chuẩn OMML (${baseName}${suffix}).`
          : `Đã xuất file Word công thức chuẩn OMML (${baseName}${suffix}).`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || "Lỗi khi xuất file Word. Vui lòng thử lại.");
    } finally {
      setIsExportingWord(false);
    }
  };

  const handleExportPdf = async () => {
    if (!previewExportRef.current || !beautified.fullMarkdown) return;
    setIsExportingPdf(true);
    setErrorMessage(null);
    try {
      const { printElement } = await import("../../lib/print");
      const baseName = buildSafeExportBasename();
      await printElement(previewExportRef.current, baseName);
      showToast(`Đang tải file PDF (${baseName}.pdf).`);
    } catch (err: any) {
      setErrorMessage(err?.message || "Không thể xuất file PDF.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportLatex = async () => {
    if (!beautified.fullMarkdown) return;
    const { exportToLatexTexFile } = await import("../../lib/exportUtils");
    const baseName = buildSafeExportBasename();
    exportToLatexTexFile(beautified.fullMarkdown, `${baseName}.tex`);
    showToast(`Đã tải mã nguồn LaTeX (${baseName}.tex).`);
  };

  const handleCopyCleanMarkdown = async () => {
    if (!beautified.fullMarkdown) return;
    try {
      await navigator.clipboard.writeText(beautified.fullMarkdown);
      setCopiedMarkdown(true);
      showToast("Đã sao chép nội dung Markdown + LaTeX chuẩn hóa.");
      setTimeout(() => setCopiedMarkdown(false), 2200);
    } catch {
      setErrorMessage("Trình duyệt chưa cấp quyền sao chép tự động.");
    }
  };

  const hasContent = beautified.fullMarkdown.trim().length > 0;
  const isTwoColPreview = activeTemplate.defaultColumns === 2;

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 shadow-lg"
        >
          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
              Làm đẹp file tải từ Gemini, ChatGPT, Claude...
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Dán nội dung hoặc tải file Word (.docx), PDF (.pdf) từ các công cụ AI để chuẩn hóa công thức Toán, dàn trang theo mẫu đề đẹp và tải về sử dụng ngay.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Nạp đề mẫu AI thử nghiệm
            </button>
            {rawInput.trim().length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa trắng
              </button>
            )}
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-medium text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT ZONE */}
          <div className="xl:col-span-5 space-y-4">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLeftSubTab("input")}
                className={cn(
                  "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  leftSubTab === "input"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                <Upload className="h-3.5 w-3.5" />
                1. Nhập / Tải file
              </button>
              <button
                type="button"
                onClick={() => setLeftSubTab("template")}
                className={cn(
                  "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  leftSubTab === "template"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                2. Mẫu trình bày
              </button>
              <button
                type="button"
                onClick={() => setLeftSubTab("header")}
                className={cn(
                  "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  leftSubTab === "header"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                3. Tiêu đề & Xử lý
              </button>
            </div>

            {leftSubTab === "input" && (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => !isParsingFile && fileInputRef.current?.click()}
                  className={cn(
                    "rounded-lg border border-dashed p-4 text-center transition-colors cursor-pointer",
                    isDragOver
                      ? "border-blue-500 bg-blue-50/70 dark:bg-blue-950/30"
                      : "border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".docx,.pdf,.md,.txt,.html,.htm"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {isParsingFile ? (
                    <div className="py-2 flex flex-col items-center gap-2 text-blue-700 dark:text-blue-300">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <p className="text-xs font-semibold">{parseProgress || "Đang xử lý file..."}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <Upload className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Tải lên file Word (.docx), PDF (.pdf) hoặc Markdown (.md)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Hỗ trợ đọc công thức OMML, MathType, LaTeX từ Gemini, ChatGPT, Claude và tự cắt hình vẽ từ PDF.
                      </p>
                    </div>
                  )}
                </div>

                {uploadedInfo && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="font-semibold truncate">{uploadedInfo.fileName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 tabular-nums">
                      {uploadedInfo.pageCount ? <span>{uploadedInfo.pageCount} trang</span> : null}
                      {uploadedInfo.ommlCount > 0 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{uploadedInfo.ommlCount} OMML</span>
                        </>
                      ) : null}
                      {uploadedInfo.mathTypeCount > 0 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{uploadedInfo.mathTypeCount} MathType</span>
                        </>
                      ) : null}
                      {uploadedInfo.imageCount > 0 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{uploadedInfo.imageCount} hình</span>
                        </>
                      ) : null}
                    </div>
                    {uploadedInfo.notice && (
                      <p className="w-full text-[11px] text-amber-700 dark:text-amber-300 pt-1">
                        {uploadedInfo.notice}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ai-doc-raw-textarea"
                      className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Hoặc dán trực tiếp nội dung từ Gemini, ChatGPT, Claude...
                    </label>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {rawInput.length.toLocaleString("vi-VN")} ký tự
                    </span>
                  </div>
                  <textarea
                    id="ai-doc-raw-textarea"
                    value={rawInput}
                    onChange={(e) => setRawInput(e.target.value)}
                    rows={14}
                    placeholder="Nhấn Ctrl + V để dán đề thi, phiếu học tập, đề cương hoặc lời giải vừa sao chép từ Gemini, ChatGPT, Claude..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-3 text-xs leading-relaxed font-mono text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-y"
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Xử lý phần Lời giải / Đáp án
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {beautified.stats.solutionCount > 0
                        ? `Phát hiện ${beautified.stats.solutionCount} mục lời giải`
                        : "Chưa thấy mục lời giải"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                    {(
                      [
                        { id: "inline", label: "Giữ nguyên vị trí" },
                        { id: "move_end", label: "Gom xuống cuối" },
                        { id: "hide", label: "Ẩn (Bản HS)" },
                      ] as Array<{ id: SolutionDisplayMode; label: string }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setOptions((prev) => ({ ...prev, solutionMode: item.id }))}
                        className={cn(
                          "px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                          options.solutionMode === item.id
                            ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 font-semibold shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {leftSubTab === "template" && (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Chọn mẫu trình bày chuẩn (6 mẫu)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Chọn kiểu trình bày phù hợp; bản xem trước A4 và file Word/PDF xuất ra sẽ tự động áp dụng ngay.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {AI_DOC_TEMPLATES.map((tpl) => {
                    const isSelected = tpl.id === selectedTemplateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className={cn(
                          "text-left rounded-lg border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                          isSelected
                            ? "border-blue-600 dark:border-blue-400 bg-blue-50/60 dark:bg-blue-950/30 shadow-xs"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className="h-2.5 w-8 rounded-xs shrink-0"
                            style={{ backgroundColor: tpl.accentHex }}
                          />
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {tpl.shortTag}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          {tpl.name}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          {tpl.description}
                        </p>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                          {tpl.idealFor}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {leftSubTab === "header" && (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Thông tin Tiêu đề & Quốc hiệu
                  </h2>
                  {hasContent && (
                    <button
                      type="button"
                      onClick={() => {
                        applyInferredMetadata(beautified.inferredMetadata);
                        showToast("Đã tự động điền thông tin nhận diện từ nội dung đề.");
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Nhận diện từ đề
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Sở / Phòng GD&ĐT
                    </label>
                    <input
                      type="text"
                      value={metadata.department}
                      onChange={(e) => setMetadata((p) => ({ ...p, department: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Tên trường
                    </label>
                    <input
                      type="text"
                      value={metadata.schoolName}
                      onChange={(e) => setMetadata((p) => ({ ...p, schoolName: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Tiêu đề kỳ thi / tài liệu
                    </label>
                    <input
                      type="text"
                      value={metadata.examTitle}
                      onChange={(e) => setMetadata((p) => ({ ...p, examTitle: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Môn học
                    </label>
                    <input
                      type="text"
                      value={metadata.subject}
                      onChange={(e) => setMetadata((p) => ({ ...p, subject: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Khối / Lớp
                    </label>
                    <input
                      type="text"
                      value={metadata.grade}
                      onChange={(e) => setMetadata((p) => ({ ...p, grade: e.target.value }))}
                      placeholder="VD: 12"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Thời gian làm bài
                    </label>
                    <input
                      type="text"
                      value={metadata.duration}
                      onChange={(e) => setMetadata((p) => ({ ...p, duration: e.target.value }))}
                      placeholder="VD: 90 phút"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Mã đề (để trống nếu không dùng)
                    </label>
                    <input
                      type="text"
                      value={metadata.examCode}
                      onChange={(e) => setMetadata((p) => ({ ...p, examCode: e.target.value }))}
                      placeholder="VD: 101"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Năm học
                    </label>
                    <input
                      type="text"
                      value={metadata.schoolYear}
                      onChange={(e) => setMetadata((p) => ({ ...p, schoolYear: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Giáo viên biên soạn
                    </label>
                    <input
                      type="text"
                      value={metadata.teacherName}
                      onChange={(e) => setMetadata((p) => ({ ...p, teacherName: e.target.value }))}
                      placeholder="VD: Thầy Nguyễn Đắc Tuấn"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Quy tắc làm sạch & định dạng tự động
                  </h3>
                  <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.stripAiChatter}
                        onChange={(e) => setOptions((p) => ({ ...p, stripAiChatter: e.target.checked }))}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Tự động cắt bỏ lời chào mở đầu & lời kết giao tiếp của AI (ChatGPT, Gemini, Claude)</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.normalizeMathDelimiters}
                        onChange={(e) =>
                          setOptions((p) => ({ ...p, normalizeMathDelimiters: e.target.checked }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Chuẩn hóa công thức toán (`\( ... \)`, `\[ ... \]`, `\dfrac`, dấu vectơ dài, lỗi thừa khoảng trắng)</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.normalizeStructure}
                        onChange={(e) =>
                          setOptions((p) => ({ ...p, normalizeStructure: e.target.checked }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Định dạng chuẩn nhãn Phần I–IV, Câu 1., Bài 1., A. B. C. D. và mệnh đề a) b) c) d)</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={metadata.showStudentInfoBox}
                        onChange={(e) =>
                          setMetadata((p) => ({ ...p, showStudentInfoBox: e.target.checked }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Hiển thị khung Họ và tên / Số báo danh ở đầu trang</span>
                    </label>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={metadata.showEndMarker}
                        onChange={(e) =>
                          setMetadata((p) => ({ ...p, showEndMarker: e.target.checked }))
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Chèn dòng kết thúc chuẩn "--- HẾT ---" cuối đề</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {leftSubTab === "input" && (
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Mẫu đề đang chọn: {activeTemplate.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLeftSubTab("template")}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Xem mô tả 6 mẫu
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AI_DOC_TEMPLATES.map((tpl) => {
                    const active = tpl.id === selectedTemplateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap",
                          active
                            ? "border-blue-600 dark:border-blue-400 bg-blue-600 text-white"
                            : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                        )}
                      >
                        {tpl.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT ZONE */}
          <div className="xl:col-span-7 space-y-3">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!hasContent || isExportingWord}
                  onClick={() => handleExportWord("omml")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  {isExportingWord ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileDown className="h-3.5 w-3.5" />
                  )}
                  Tải Word chuẩn (OMML)
                </button>

                <button
                  type="button"
                  disabled={!hasContent || isExportingWord}
                  onClick={() => handleExportWord("mathtype")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Word MathType
                </button>

                <button
                  type="button"
                  disabled={!hasContent || isExportingWord}
                  onClick={() => handleExportWord("omml", true)}
                  title="Xuất Word bố cục 2 cột tiết kiệm giấy có đánh số trang"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <Columns2 className="h-3.5 w-3.5" />
                  Word 2 cột
                </button>

                <button
                  type="button"
                  disabled={!hasContent || isExportingPdf}
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  {isExportingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Printer className="h-3.5 w-3.5" />
                  )}
                  Xuất PDF (A4)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SplitWordExportButton
                  targetRef={previewExportRef}
                  documentTitle={metadata.examTitle || "Tai_lieu_lam_dep"}
                  disabled={!hasContent || isExportingWord}
                  label="Tải từng phần"
                  className="py-2"
                />
                <button
                  type="button"
                  disabled={!hasContent}
                  onClick={handleExportLatex}
                  title="Tải file mã nguồn LaTeX (.tex) chuẩn tiếng Việt"
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  .tex
                </button>
                <button
                  type="button"
                  disabled={!hasContent}
                  onClick={handleCopyCleanMarkdown}
                  title="Sao chép văn bản Markdown + LaTeX đã chuẩn hóa"
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  {copiedMarkdown ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedMarkdown ? "Đã chép" : "Sao chép"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                  <Eye className="h-3.5 w-3.5" />
                  Xem trước trang A4
                </span>
                <span aria-hidden="true">·</span>
                <span>{beautified.stats.questionCount} câu/bài</span>
                <span aria-hidden="true">·</span>
                <span>{beautified.stats.formulaCount} công thức toán</span>
                {beautified.stats.fixedAiDelimiterCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      Đã chuẩn hóa {beautified.stats.fixedAiDelimiterCount} biểu thức AI
                    </span>
                  </>
                )}
                {beautified.stats.imageCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{beautified.stats.imageCount} hình ảnh</span>
                  </>
                )}
              </div>
              <span className="text-[11px]">{beautified.stats.detectedSourceHint}</span>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-200/60 dark:bg-slate-900/70 p-3 sm:p-5 overflow-x-auto">
              {!hasContent ? (
                <div className="mx-auto max-w-[794px] min-h-[540px] rounded-lg bg-white text-slate-800 border border-slate-200 shadow-xs flex flex-col items-center justify-center p-10 text-center">
                  <BookOpen className="h-10 w-10 text-slate-300 mb-3" />
                  <h3 className="text-base font-bold text-slate-800">
                    Chưa có nội dung để dàn trang
                  </h3>
                  <p className="text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
                    Thầy/cô hãy tải lên file Word (.docx), PDF (.pdf) hoặc dán trực tiếp nội dung từ Gemini, ChatGPT, Claude vào khung bên trái. Hệ thống sẽ tự động chuẩn hóa công thức và dựng trang A4 ngay lập tức.
                  </p>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Xem thử với đề mẫu từ ChatGPT / Gemini
                  </button>
                </div>
              ) : (
                <div
                  ref={previewExportRef}
                  className={cn(
                    "mx-auto max-w-[794px] min-h-[960px] bg-white text-slate-950 shadow-sm border border-slate-200 px-8 sm:px-12 py-9 sm:py-11 leading-[1.65] text-[15px]",
                    activeTemplate.paperFontClass
                  )}
                  style={{
                    color: "#0F172A",
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <TemplateDocumentHeader template={activeTemplate} meta={metadata} />

                  <div
                    className={cn(
                      "ai-beautifier-body",
                      isTwoColPreview && "md:columns-2 md:gap-8 [column-rule:1px_solid_#CBD5E1]"
                    )}
                  >
                    <MarkdownRenderer
                      content={beautified.bodyMarkdown}
                      className="markdown-body prose prose-slate max-w-none prose-p:my-2 prose-headings:font-bold prose-h3:text-[15px] prose-h3:uppercase prose-h3:mt-5 prose-h3:mb-2 prose-h3:text-slate-900 prose-table:border-collapse prose-th:border prose-th:border-slate-400 prose-th:bg-slate-100 prose-th:px-2.5 prose-th:py-1.5 prose-td:border prose-td:border-slate-300 prose-td:px-2.5 prose-td:py-1.5 prose-img:mx-auto prose-img:max-h-[320px] text-slate-950"
                      preserveOriginalNumbering
                    />
                  </div>

                  {metadata.showEndMarker && (
                    <div className="mt-7 pt-3 text-center">
                      <div className="text-[13px] font-bold tracking-widest uppercase text-slate-900">
                        --------------- HẾT ---------------
                      </div>
                      {metadata.showPageNote &&
                        (activeTemplate.id === "exam_gdpt_2018" ||
                          activeTemplate.id === "exam_classic_bw" ||
                          activeTemplate.id === "compact_two_col") && (
                          <div className="text-[12px] italic text-slate-600 mt-1">
                            (Thí sinh không được sử dụng tài liệu. Giám thị không giải thích gì thêm.)
                          </div>
                        )}
                    </div>
                  )}

                  {beautified.solutionsMarkdown && (
                    <div className="mt-8 pt-6 border-t-2 border-dashed border-slate-300">
                      <h2
                        className="text-center text-[15px] font-bold uppercase tracking-wide mb-4"
                        style={{ color: activeTemplate.headingAccentColor }}
                      >
                        ĐÁP ÁN VÀ HƯỚNG DẪN GIẢI CHI TIẾT
                      </h2>
                      <MarkdownRenderer
                        content={beautified.solutionsMarkdown}
                        className="markdown-body prose prose-slate max-w-none prose-p:my-2 prose-headings:font-bold prose-h3:text-[14px] prose-table:border-collapse prose-th:border prose-th:border-slate-400 prose-th:bg-slate-100 prose-th:px-2.5 prose-th:py-1 prose-td:border prose-td:border-slate-300 prose-td:px-2.5 prose-td:py-1 text-slate-900"
                        preserveOriginalNumbering
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AiDocBeautifierWorkspace;
