import React from 'react';
import {
  ShieldCheck,
  Loader2,
  RotateCcw,
  RefreshCw,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { GeneratedExamAuditReport } from '../lib/examQualityAudit';
import { MathView } from './MathView';
import { ErrorBoundary } from './ErrorBoundary';

interface ExamQualityAuditPanelProps {
  isAuditing: boolean;
  progressText: string;
  progressPercent: number;
  error: string | null;
  report: GeneratedExamAuditReport | null;
  canUndo: boolean;
  onUndo: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}

export const ExamQualityAuditPanel: React.FC<ExamQualityAuditPanelProps> = ({
  isAuditing,
  progressText,
  progressPercent,
  error,
  report,
  canUndo,
  onUndo,
  onRetry,
  onDismiss,
}) => {
  if (!isAuditing && !error && !report) return null;

  const incorrectFindings = report ? report.findings.filter((f) => !f.isCorrect) : [];
  const allClean = Boolean(report && report.fixedCount === 0 && incorrectFindings.length === 0);

  return (
    <div className="space-y-2 no-print">
      {isAuditing && (
        <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 shadow-2xs space-y-2.5">
          <div className="flex items-center gap-3 text-sm text-purple-950">
            <Loader2 className="w-5 h-5 animate-spin text-purple-600 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-extrabold">
                {progressText || 'AI đang tự giải độc lập & thẩm định chất lượng Toán học từng câu...'}
              </p>
              <p className="text-xs text-purple-800 mt-0.5">
                Đang tự tính lại từng phép biến đổi, kiểm tra duy nhất 1 đáp án đúng (A/B/C/D), từng ý Đúng/Sai, đáp số Trả lời ngắn và tự động chỉnh sửa ngay nếu phát hiện sai sót.
              </p>
            </div>
            <span className="text-xs font-mono font-extrabold text-purple-700 bg-white px-2 py-1 rounded-md border border-purple-200 shrink-0">
              {Math.max(5, Math.min(99, progressPercent))}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-purple-200/80 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-600 to-indigo-600 transition-all duration-300"
              style={{ width: `${Math.max(8, Math.min(100, progressPercent))}%` }}
            />
          </div>
        </div>
      )}

      {error && !isAuditing && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Chưa hoàn tất kiểm tra chất lượng đề:</p>
              <p className="text-rose-800 mt-0.5">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRetry}
              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Thử kiểm tra lại
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="p-1.5 text-rose-500 hover:text-rose-800 hover:bg-rose-100 rounded-lg cursor-pointer"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {report && !isAuditing && (
        <div
          className={`rounded-xl border p-4 space-y-3 shadow-2xs ${
            allClean
              ? 'bg-emerald-50/85 border-emerald-300'
              : 'bg-amber-50/85 border-amber-300'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  allClean
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {allClean ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h5 className="text-sm font-extrabold text-slate-900">
                    {allClean
                      ? 'AI Thẩm định Toán học: Đề đạt chuẩn chính xác 100%'
                      : `AI Thẩm định Toán học: Đã phát hiện & tự động sửa ${report.fixedCount} câu`}
                  </h5>
                  <span className="px-2 py-0.5 rounded-md bg-white/90 border border-slate-200 text-[11px] font-bold text-slate-700">
                    Đã kiểm tra {report.totalChecked} câu • {report.auditedAt}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">{report.summary}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {canUndo && (
                <button
                  type="button"
                  onClick={onUndo}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Khôi phục bản đề trước khi AI tự động chỉnh sửa"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Hoàn tác
                </button>
              )}
              <button
                type="button"
                onClick={onRetry}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-purple-50 text-purple-800 border border-purple-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Kiểm tra lại
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-white rounded-lg cursor-pointer"
                title="Đóng báo cáo thẩm định"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {incorrectFindings.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-amber-200/80">
              <p className="text-xs font-bold text-amber-950">
                Chi tiết các câu đã được AI rà soát &amp; tự động chỉnh sửa chuẩn xác ({incorrectFindings.length}):
              </p>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {incorrectFindings.map((item, idx) => (
                  <div
                    key={`${item.index}-${idx}`}
                    className="p-3 rounded-lg bg-white border border-amber-200 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-rose-700">
                        {item.label || `Câu ${item.index + 1}`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.applied && (
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Đã tự động cập nhật vào đề &amp; đáp án
                          </span>
                        )}
                      </div>
                    </div>
                    {(item.originalAnswer || item.correctedAnswer) && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {item.originalAnswer && (
                          <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 line-through">
                            Đáp án cũ: {item.originalAnswer}
                          </span>
                        )}
                        {item.correctedAnswer && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-300 font-bold">
                            Đáp án chuẩn mới: {item.correctedAnswer}
                          </span>
                        )}
                      </div>
                    )}
                    {item.issueDescription && (
                      <div className="text-slate-700 leading-relaxed">
                        <ErrorBoundary>
                          <MathView content={item.issueDescription} preserveOriginalNumbering disableAutoBbtSvg />
                        </ErrorBoundary>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
