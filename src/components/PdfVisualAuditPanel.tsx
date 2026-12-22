import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Scissors,
  Download,
  Loader2,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  FIGURE_TYPE_LABELS_VI,
  PdfOriginalFigureRecord,
  PdfVisualAuditItem,
} from '../lib/pdfVisualRedrawAudit';

interface EmbeddedImageRef {
  index: number;
  src: string;
  alt: string;
  page: number;
  figureId: string;
  isAiRedrawn: boolean;
}

interface PdfVisualAuditPanelProps {
  auditItems: PdfVisualAuditItem[];
  embeddedImages: EmbeddedImageRef[];
  originalRecords: Record<string, PdfOriginalFigureRecord>;
  isAuditing: boolean;
  isBatchRedrawing: boolean;
  busyFigureIndex: number | null;
  statusMessage: string;
  canRecrop: boolean;
  onRunAuditAll: () => void;
  onAutoRepairFailed: () => void;
  onRedrawSingle: (imageIndex: number, auditFeedback?: { issues: string[]; fixInstructions: string }) => void;
  onRestoreOriginal: (imageIndex: number) => void;
  onDownloadSvg: (figureId: string, label: string) => void;
  onRecropSingle: (page: number, imageIndex: number) => void;
  onClose: () => void;
}

export const PdfVisualAuditPanel: React.FC<PdfVisualAuditPanelProps> = ({
  auditItems,
  embeddedImages,
  originalRecords,
  isAuditing,
  isBatchRedrawing,
  busyFigureIndex,
  statusMessage,
  canRecrop,
  onRunAuditAll,
  onAutoRepairFailed,
  onRedrawSingle,
  onRestoreOriginal,
  onDownloadSvg,
  onRecropSingle,
  onClose,
}) => {
  const passedCount = auditItems.filter((it) => it.passed).length;
  const failedItems = auditItems.filter((it) => !it.passed);
  const avgScore =
    auditItems.length > 0
      ? Math.round(auditItems.reduce((sum, it) => sum + it.score, 0) / auditItems.length)
      : 0;

  return (
    <div className="mb-6 bg-slate-50/90 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 animate-in fade-in">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-slate-900 text-white shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900">
              AI Rà soát Hình vẽ, Đồ thị, Bảng biến thiên &amp; Độ chính xác Toán học
            </h4>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 mt-0.5 tabular-nums">
              {isAuditing || isBatchRedrawing ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{statusMessage || 'AI đang rà soát hình vẽ...'}</span>
                </span>
              ) : auditItems.length > 0 ? (
                <>
                  <span>
                    Tổng kiểm tra: <b className="text-slate-900">{auditItems.length} hình</b>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-700">
                    Đạt chuẩn 100%: {passedCount}/{auditItems.length}
                  </span>
                  {failedItems.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-amber-700">
                        Cần chỉnh sửa: {failedItems.length}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    Điểm chính xác TB: <b className="text-slate-900">{avgScore}/100</b>
                  </span>
                </>
              ) : (
                <span>Đối chiếu từng hình vẽ với ảnh gốc PDF và ngữ cảnh toán học của câu hỏi.</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {failedItems.length > 0 && (
            <button
              type="button"
              onClick={onAutoRepairFailed}
              disabled={isAuditing || isBatchRedrawing || busyFigureIndex !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Tự sửa {failedItems.length} hình chưa đạt</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRunAuditAll}
            disabled={isAuditing || isBatchRedrawing || busyFigureIndex !== null}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isAuditing ? 'animate-spin' : ''}`} />
            <span>Rà soát lại</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
            aria-label="Đóng bảng rà soát hình vẽ"
            title="Đóng bảng rà soát"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Audit Item List */}
      {auditItems.length === 0 && (isAuditing || isBatchRedrawing) ? (
        <div className="py-8 text-center text-xs text-slate-600 flex flex-col items-center gap-2">
          <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
          <p className="font-semibold text-slate-800">{statusMessage || 'Đang phân tích và đối chiếu từng hình vẽ...'}</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
          {auditItems.map((item) => {
            const currentImg = embeddedImages.find(
              (img) => (item.figureId && img.figureId === item.figureId) || img.index === item.imageIndex
            );
            const resolvedIndex = currentImg ? currentImg.index : item.imageIndex;
            const origRec = item.figureId ? originalRecords[item.figureId] : undefined;
            const isItemBusy = busyFigureIndex === resolvedIndex;
            const showSideBySide = Boolean(origRec?.originalSrc && currentImg?.isAiRedrawn);

            return (
              <div
                key={`${item.figureId}_${item.imageIndex}`}
                className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs min-w-0">
                    {item.passed ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Đạt chuẩn 100%</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Cần chỉnh sửa</span>
                      </span>
                    )}
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-bold text-slate-900">
                      Hình {resolvedIndex + 1}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-600">Trang {item.page}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-700 font-medium">
                      {FIGURE_TYPE_LABELS_VI[item.figureType] || 'Hình minh họa'}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      Điểm: {item.score}/100
                    </span>
                    {item.autoRepaired && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-blue-700 font-semibold">Đã AI tự sửa</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onRedrawSingle(
                          resolvedIndex,
                          item.issues.length > 0 || item.fixInstructions
                            ? { issues: item.issues, fixInstructions: item.fixInstructions }
                            : undefined
                        )
                      }
                      disabled={isAuditing || isBatchRedrawing || busyFigureIndex !== null}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] font-bold transition-colors cursor-pointer"
                      title={
                        currentImg?.isAiRedrawn
                          ? 'Vẽ lại và khắc phục mọi lỗi đã phát hiện cho hình này'
                          : 'Dùng AI vẽ mới 100% bằng đồ họa vector sắc nét chuẩn SGK'
                      }
                    >
                      {isItemBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      <span>
                        {isItemBusy
                          ? 'Đang vẽ...'
                          : currentImg?.isAiRedrawn
                            ? 'AI Vẽ sửa lại'
                            : 'AI Vẽ mới 100%'}
                      </span>
                    </button>

                    {origRec?.redrawnSvg && currentImg?.isAiRedrawn && (
                      <button
                        type="button"
                        onClick={() => onDownloadSvg(item.figureId, `Hinh_${resolvedIndex + 1}`)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-semibold transition-colors cursor-pointer"
                        title="Tải file vector SVG sắc nét vô hạn"
                      >
                        <Download className="w-3 h-3" />
                        <span>SVG</span>
                      </button>
                    )}

                    {origRec?.originalSrc && currentImg?.isAiRedrawn && (
                      <button
                        type="button"
                        onClick={() => onRestoreOriginal(resolvedIndex)}
                        disabled={isItemBusy}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        title="Khôi phục lại ảnh cắt gốc từ file PDF"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Về ảnh gốc</span>
                      </button>
                    )}

                    {canRecrop && (
                      <button
                        type="button"
                        onClick={() => onRecropSingle(item.page, resolvedIndex)}
                        disabled={isItemBusy}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-800 border border-amber-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        title={`Cắt lại Hình ${resolvedIndex + 1} từ Trang ${item.page}`}
                      >
                        <Scissors className="w-3 h-3" />
                        <span>Cắt lại</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                  {/* Visual Preview(s) */}
                  <div className="lg:col-span-5">
                    {showSideBySide ? (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="border border-slate-200 rounded-lg p-1.5 bg-slate-50 text-center">
                          <p className="text-[10px] font-semibold text-slate-500 mb-1">Ảnh gốc PDF</p>
                          <div className="h-28 flex items-center justify-center bg-white rounded overflow-hidden">
                            <img
                              src={origRec!.originalSrc}
                              alt={`Ảnh gốc Hình ${resolvedIndex + 1}`}
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                        </div>
                        <div className="border border-blue-200 rounded-lg p-1.5 bg-blue-50/40 text-center">
                          <p className="text-[10px] font-semibold text-blue-700 mb-1">AI Vẽ mới 100%</p>
                          <div className="h-28 flex items-center justify-center bg-white rounded overflow-hidden">
                            <img
                              src={currentImg?.src}
                              alt={`Hình vẽ mới ${resolvedIndex + 1}`}
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-lg p-2 bg-slate-50 text-center">
                        <p className="text-[10px] font-semibold text-slate-500 mb-1">
                          {currentImg?.isAiRedrawn ? 'Hình AI vẽ mới' : 'Ảnh cắt từ file gốc'}
                        </p>
                        <div className="h-28 flex items-center justify-center bg-white rounded overflow-hidden">
                          {currentImg?.src ? (
                            <img
                              src={currentImg.src}
                              alt={item.alt}
                              className="max-w-full max-h-full object-contain"
                            />
                          ) : (
                            <span className="text-[11px] text-slate-400">Không tìm thấy ảnh</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Audit Details */}
                  <div className="lg:col-span-7 text-xs space-y-1.5 text-slate-700">
                    <p>
                      <span className="font-semibold text-slate-900">Đối chiếu hình gốc: </span>
                      {item.visualMatchCheck}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">Chính xác Toán học: </span>
                      {item.mathAccuracyCheck}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-900">Thẩm mỹ &amp; Bố cục: </span>
                      {item.aestheticsCheck}
                    </p>

                    {item.issues.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-amber-200/80 space-y-1">
                        <p className="font-bold text-amber-800">Chi tiết cần khắc phục:</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-amber-900">
                          {item.issues.map((iss, idx) => (
                            <li key={idx}>{iss}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
