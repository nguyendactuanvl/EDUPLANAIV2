import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

const SHORT_WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const FULL_WEEKDAYS = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

const pad2 = (n: number) => String(n).padStart(2, '0');

export const LiveClockBadge: React.FC = () => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timerId: number | undefined;
    const scheduleNext = () => {
      const current = new Date();
      setNow(current);
      const msToNextSec = 1000 - current.getMilliseconds();
      timerId = window.setTimeout(scheduleNext, msToNextSec + 10);
    };
    scheduleNext();
    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  const hours = pad2(now.getHours());
  const minutes = pad2(now.getMinutes());
  const seconds = pad2(now.getSeconds());
  const day = pad2(now.getDate());
  const month = pad2(now.getMonth() + 1);
  const year = now.getFullYear();
  const shortDay = SHORT_WEEKDAYS[now.getDay()];
  const fullDay = FULL_WEEKDAYS[now.getDay()];
  const fullTooltip = `${fullDay}, ngày ${day} tháng ${month} năm ${year}`;

  return (
    <div
      title={fullTooltip}
      aria-label={`Đồng hồ thời gian thực ${hours}:${minutes}:${seconds}, ${fullTooltip}`}
      className="no-print print:hidden flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-br from-[#0f2244] via-[#132c56] to-[#0b1b38] dark:from-slate-800 dark:via-slate-800/95 dark:to-slate-900 border border-sky-400/25 dark:border-emerald-400/30 shadow-sm shadow-slate-900/20 ring-1 ring-white/10 shrink-0 select-none"
    >
      <div className="relative flex items-center justify-center shrink-0">
        <Clock className="h-3.5 w-3.5 text-emerald-400" />
        <span
          className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.9)]"
          aria-hidden="true"
        />
      </div>

      <div className="flex items-baseline gap-0.5 font-mono tabular-nums tracking-tight leading-none">
        <span className="text-[13px] sm:text-[14px] font-extrabold text-white">
          {hours}
        </span>
        <span className="text-[12px] font-bold text-emerald-400 -translate-y-[0.5px]">
          :
        </span>
        <span className="text-[13px] sm:text-[14px] font-extrabold text-white">
          {minutes}
        </span>
        <span className="text-[11px] font-bold text-sky-300/70 -translate-y-[0.5px]">
          :
        </span>
        <span className="text-[12px] font-bold text-emerald-300">
          {seconds}
        </span>
      </div>

      <span
        className="hidden lg:inline-block h-3.5 w-px bg-white/20"
        aria-hidden="true"
      />
      <span className="hidden lg:inline text-[11px] font-semibold text-sky-100/90 tabular-nums whitespace-nowrap">
        {shortDay}, {day}/{month}
      </span>
    </div>
  );
};
