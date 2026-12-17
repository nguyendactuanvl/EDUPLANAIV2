import React from "react";
import { Scale } from "lucide-react";
import {
  INTEGRITY_HCM_MODES,
  IntegrityHoChiMinhMode,
} from "../lib/integrityHoChiMinhIntegration";

interface IntegrityHoChiMinhOptionProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  mode: IntegrityHoChiMinhMode;
  onModeChange: (mode: IntegrityHoChiMinhMode) => void;
  compact?: boolean;
  idPrefix?: string;
}

export const IntegrityHoChiMinhOption: React.FC<IntegrityHoChiMinhOptionProps> = ({
  enabled,
  onEnabledChange,
  mode,
  onModeChange,
  compact = false,
  idPrefix = "integrity-hcm",
}) => {
  const selectId = `${idPrefix}-mode-select`;

  if (compact) {
    return (
      <div
        className={`mt-3 p-2.5 rounded-lg border transition-all ${
          enabled
            ? "bg-amber-50/90 border-amber-400 shadow-2xs"
            : "bg-slate-50 border-slate-200 hover:border-amber-300"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => onEnabledChange(e.target.checked)}
              className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
            />
            <Scale className="w-4 h-4 text-amber-700 shrink-0" />
            <span className="text-xs font-bold text-slate-900">
              Tích hợp GD Liêm chính (2907) &amp; Học tập theo Bác (2995)
            </span>
          </label>

          {enabled && (
            <div className="flex items-center gap-2">
              <label
                htmlFor={selectId}
                className="text-[11px] font-semibold text-amber-950 whitespace-nowrap"
              >
                Chế độ:
              </label>
              <select
                id={selectId}
                value={mode}
                onChange={(e) => onModeChange(e.target.value as IntegrityHoChiMinhMode)}
                className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 focus:outline-none"
              >
                {INTEGRITY_HCM_MODES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-3 rounded-xl border transition-all ${
        enabled
          ? "bg-amber-50/90 border-amber-400 shadow-2xs"
          : "bg-slate-50 border-slate-200 hover:border-amber-300"
      }`}
    >
      <label className="flex items-start justify-between gap-3 cursor-pointer">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
              enabled
                ? "bg-amber-600 text-white"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            <Scale className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-bold text-slate-900 leading-snug">
              Tích hợp GD Liêm chính (2907) &amp; Học tập theo Bác (2995)
            </span>
            <span className="block text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Chuẩn QĐ 2907/QĐ-BGDĐT &amp; QĐ 2995/QĐ-BGDĐT. Khai thác tự nhiên các giá trị giao thoa (cần, kiệm, liêm, chính; trung thực, công bằng, trách nhiệm...) vào Mục tiêu &amp; Tiến trình.
            </span>
          </div>
        </div>
        <div className="relative inline-flex items-center shrink-0 mt-0.5">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onEnabledChange(e.target.checked)}
            className="sr-only peer"
            aria-label="Tích hợp GD Liêm chính (2907) & Học tập theo Bác (2995)"
          />
          <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-amber-500 rounded-full peer peer-checked:bg-amber-600 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]" />
        </div>
      </label>

      {enabled && (
        <div className="mt-2.5 pt-2.5 border-t border-amber-200/80 space-y-1.5">
          <label
            htmlFor={selectId}
            className="block text-[11px] font-semibold text-amber-950"
          >
            Chế độ tích hợp Khung 2907 &amp; 2995
          </label>
          <select
            id={selectId}
            value={mode}
            onChange={(e) => onModeChange(e.target.value as IntegrityHoChiMinhMode)}
            className="w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 focus:outline-none"
          >
            {INTEGRITY_HCM_MODES.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};
