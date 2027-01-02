import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  X,
  Plus,
  GripHorizontal,
} from 'lucide-react';

interface PresetOption {
  label: string;
  seconds: number;
}

const PRESET_OPTIONS: PresetOption[] = [
  { label: '1p', seconds: 60 },
  { label: '3p', seconds: 180 },
  { label: '5p', seconds: 300 },
  { label: '10p', seconds: 600 },
  { label: '15p', seconds: 900 },
  { label: '30p', seconds: 1800 },
  { label: '45p', seconds: 2700 },
  { label: '90p', seconds: 5400 },
];

const STORAGE_KEY_DURATION = 'eduplan_countdown_last_duration';
const STORAGE_KEY_SOUND = 'eduplan_countdown_sound';
const STORAGE_KEY_LABEL = 'eduplan_countdown_label';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

function playGentleChime(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.16 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.8);
    });
  } catch (_) {}
}

export const CountdownTimerWidget: React.FC = () => {
  const [initialSeconds, setInitialSeconds] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem(STORAGE_KEY_DURATION) || '', 10);
      if (Number.isFinite(saved) && saved >= 5 && saved <= 18000) return saved;
    } catch (_) {}
    return 300;
  });
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const [isFloating, setIsFloating] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SOUND);
      return saved === null ? true : saved === 'true';
    } catch (_) {}
    return true;
  });
  const [timerLabel, setTimerLabel] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_LABEL) || '';
    } catch (_) {}
    return '';
  });

  const [customMin, setCustomMin] = useState<string>(() => String(Math.floor(initialSeconds / 60)));
  const [customSec, setCustomSec] = useState<string>(() => String(initialSeconds % 60));

  // Floating widget drag position (top-right default below header)
  const [floatPos, setFloatPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 260) : 900,
    y: 68,
  }));
  const dragStateRef = useRef<{ dragging: boolean; offsetX: number; offsetY: number }>({
    dragging: false,
    offsetX: 0,
    offsetY: 0,
  });

  const endTimeRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Sync preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SOUND, String(soundEnabled));
    } catch (_) {}
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LABEL, timerLabel);
    } catch (_) {}
  }, [timerLabel]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  // Keyboard shortcuts: Esc closes fullscreen or dropdown
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else if (isOpen) setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, isOpen]);

  // Keep floating widget within viewport on resize
  useEffect(() => {
    const handleResize = () => {
      setFloatPos((prev) => ({
        x: Math.min(Math.max(8, prev.x), Math.max(8, window.innerWidth - 236)),
        y: Math.min(Math.max(8, prev.y), Math.max(8, window.innerHeight - 120)),
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Drift-free countdown loop using endTimeRef
  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      return;
    }
    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + remainingSeconds * 1000;
    }
    const tick = () => {
      if (endTimeRef.current === null) return;
      const diffSec = (endTimeRef.current - Date.now()) / 1000;
      if (diffSec <= 0) {
        setRemainingSeconds(0);
        setIsRunning(false);
        setIsFinished(true);
        endTimeRef.current = null;
        if (soundEnabled) {
          playGentleChime(audioCtxRef);
        }
      } else {
        setRemainingSeconds(diffSec);
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, soundEnabled]);

  // Floating drag listeners
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragStateRef.current.dragging) return;
      const nextX = e.clientX - dragStateRef.current.offsetX;
      const nextY = e.clientY - dragStateRef.current.offsetY;
      setFloatPos({
        x: Math.min(Math.max(8, nextX), Math.max(8, window.innerWidth - 236)),
        y: Math.min(Math.max(8, nextY), Math.max(8, window.innerHeight - 120)),
      });
    };
    const onUp = () => {
      dragStateRef.current.dragging = false;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleStartDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStateRef.current = {
      dragging: true,
      offsetX: e.clientX - floatPos.x,
      offsetY: e.clientY - floatPos.y,
    };
  };

  const applyDuration = useCallback((totalSec: number, autoStart = false) => {
    const clamped = Math.max(5, Math.min(18000, Math.round(totalSec)));
    setInitialSeconds(clamped);
    setRemainingSeconds(clamped);
    setIsFinished(false);
    setCustomMin(String(Math.floor(clamped / 60)));
    setCustomSec(String(clamped % 60));
    try {
      localStorage.setItem(STORAGE_KEY_DURATION, String(clamped));
    } catch (_) {}
    if (autoStart) {
      endTimeRef.current = Date.now() + clamped * 1000;
      setIsRunning(true);
    } else {
      endTimeRef.current = null;
      setIsRunning(false);
    }
  }, []);

  const handleApplyCustom = (autoStart = false) => {
    const m = Math.max(0, Math.min(300, parseInt(customMin || '0', 10) || 0));
    const s = Math.max(0, Math.min(59, parseInt(customSec || '0', 10) || 0));
    const total = m * 60 + s;
    if (total <= 0) return;
    applyDuration(total, autoStart);
  };

  const handleToggleRun = () => {
    if (isRunning) {
      setIsRunning(false);
      endTimeRef.current = null;
      return;
    }
    if (remainingSeconds <= 0) {
      setRemainingSeconds(initialSeconds);
      setIsFinished(false);
      endTimeRef.current = Date.now() + initialSeconds * 1000;
    } else {
      endTimeRef.current = Date.now() + remainingSeconds * 1000;
    }
    setIsRunning(true);
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsFinished(false);
    endTimeRef.current = null;
    setRemainingSeconds(initialSeconds);
  };

  const handleAddMinute = () => {
    setIsFinished(false);
    if (isRunning && endTimeRef.current !== null) {
      endTimeRef.current += 60000;
    }
    setRemainingSeconds((prev) => prev + 60);
    setInitialSeconds((prev) => Math.max(prev, Math.ceil(remainingSeconds) + 60));
  };

  const progressRatio = initialSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / initialSeconds)) : 0;
  const isUrgent = !isFinished && remainingSeconds > 0 && remainingSeconds <= 60;
  const isActive = isRunning || isFinished || Math.ceil(remainingSeconds) < initialSeconds;

  const triggerToneClass = isFinished
    ? 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700 animate-pulse'
    : isRunning
    ? isUrgent
      ? 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600'
      : 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700'
    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 border-slate-300/90 dark:border-slate-700 hover:border-indigo-400 hover:text-indigo-700 dark:hover:border-indigo-400/70 dark:hover:text-indigo-300 hover:bg-indigo-50/70 dark:hover:bg-slate-700';

  const clockColorClass = isFinished
    ? 'text-rose-600 dark:text-rose-400'
    : isUrgent
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-slate-900 dark:text-white';

  const barColorClass = isFinished
    ? 'bg-rose-500'
    : isUrgent
    ? 'bg-amber-500'
    : 'bg-indigo-600';

  return (
    <>
      {/* Global Header Trigger & Popover */}
      <div className="relative no-print print:hidden shrink-0">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${triggerToneClass}`}
          title="Đồng hồ đếm ngược trên lớp (hoạt động trên mọi chức năng)"
        >
          <Timer className={`h-3.5 w-3.5 ${isRunning || isFinished ? '' : 'text-indigo-600 dark:text-indigo-400'}`} />
          <span className="tabular-nums">
            {isFinished
              ? 'Hết giờ!'
              : isActive
              ? formatClock(remainingSeconds)
              : 'Hẹn giờ'}
          </span>
        </button>

        {isOpen && (
          <div
            ref={popoverRef}
            className="absolute right-0 mt-2 w-[300px] sm:w-[320px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl z-[120] p-4 text-slate-800 dark:text-slate-100"
          >
            {/* Header row */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-sm font-bold">Đồng hồ đếm ngược</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title={soundEnabled ? 'Tắt chuông khi hết giờ' : 'Bật chuông khi hết giờ'}
                >
                  {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFloating((v) => !v);
                    setIsOpen(false);
                  }}
                  className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${
                    isFloating ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60' : 'text-slate-600 dark:text-slate-300'
                  }`}
                  title={isFloating ? 'Thu gọn đồng hồ nổi' : 'Ghim đồng hồ nổi kéo thả được trên màn hình'}
                >
                  <PictureInPicture2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(true);
                    setIsOpen(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Phóng to toàn màn hình để chiếu cho cả lớp"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                  title="Đóng bảng"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Optional activity label */}
            <input
              type="text"
              value={timerLabel}
              onChange={(e) => setTimerLabel(e.target.value)}
              placeholder="Ghi chú (vd: Thảo luận nhóm, Làm bài...)"
              className="w-full mb-3 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 focus:outline-none focus:border-indigo-500"
            />

            {/* Main clock readout */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3 py-3 text-center mb-3">
              <div className={`text-4xl font-extrabold tabular-nums tracking-tight leading-none ${clockColorClass}`}>
                {formatClock(remainingSeconds)}
              </div>
              {isFinished && (
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-1 animate-pulse">
                  Đã hết thời gian!
                </div>
              )}
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-3">
                <div
                  className={`h-full transition-all duration-200 ${barColorClass}`}
                  style={{ width: `${progressRatio * 100}%` }}
                />
              </div>
            </div>

            {/* Primary controls */}
            <div className="grid grid-cols-4 gap-1.5 mb-3">
              <button
                type="button"
                onClick={handleToggleRun}
                className={`col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  isRunning
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isRunning ? 'Tạm dừng' : isFinished ? 'Chạy lại' : 'Bắt đầu'}</span>
              </button>
              <button
                type="button"
                onClick={handleAddMinute}
                className="flex items-center justify-center gap-0.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Cộng thêm 1 phút"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>1p</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center justify-center py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Đặt lại ban đầu"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Presets */}
            <div className="mb-3">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Chọn nhanh
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PRESET_OPTIONS.map((opt) => {
                  const selected = initialSeconds === opt.seconds && !isRunning;
                  return (
                    <button
                      key={opt.seconds}
                      type="button"
                      onClick={() => applyDuration(opt.seconds, false)}
                      className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom duration input */}
            <div className="flex items-end gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="flex-1">
                <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Phút
                </label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplyCustom(false);
                  }}
                  className="w-full px-2 py-1.5 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex-1">
                <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Giây
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={customSec}
                  onChange={(e) => setCustomSec(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplyCustom(false);
                  }}
                  className="w-full px-2 py-1.5 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="button"
                onClick={() => handleApplyCustom(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 dark:hover:bg-slate-600 text-white cursor-pointer whitespace-nowrap"
              >
                Đặt
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Draggable Mini-Widget */}
      {isFloating && !isFullscreen && (
        <div
          style={{ left: `${floatPos.x}px`, top: `${floatPos.y}px` }}
          className="fixed z-[115] w-[224px] rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-2xl p-2.5 select-none no-print print:hidden"
        >
          <div
            onPointerDown={handleStartDrag}
            className="flex items-center justify-between cursor-grab active:cursor-grabbing touch-none mb-1.5 text-slate-500 dark:text-slate-400"
            title="Kéo để di chuyển"
          >
            <div className="flex items-center gap-1 min-w-0">
              <GripHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span className="text-[10px] font-bold uppercase tracking-wider truncate">
                {timerLabel || 'Đếm ngược'}
              </span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Phóng to toàn màn hình"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setIsFloating(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Đóng đồng hồ nổi"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <div className={`text-3xl font-extrabold tabular-nums leading-none ${clockColorClass}`}>
              {formatClock(remainingSeconds)}
            </div>
            <div className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden my-2">
              <div
                className={`h-full transition-all duration-200 ${barColorClass}`}
                style={{ width: `${progressRatio * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={handleToggleRun}
              className={`flex items-center justify-center py-1.5 rounded-lg text-white cursor-pointer ${
                isRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
              title={isRunning ? 'Tạm dừng' : 'Bắt đầu'}
            >
              {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleAddMinute}
              className="flex items-center justify-center py-1.5 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Thêm 1 phút"
            >
              +1p
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center justify-center py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Đặt lại"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Classroom Presentation Timer */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[200] bg-slate-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-white no-print print:hidden">
          <div className="absolute top-5 right-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
              title={soundEnabled ? 'Tắt chuông' : 'Bật chuông'}
            >
              {soundEnabled ? <Volume2 className="h-5 w-5 text-emerald-400" /> : <VolumeX className="h-5 w-5 text-slate-300" />}
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
              title="Thu nhỏ (Esc)"
            >
              <Minimize2 className="h-4 w-4" />
              <span>Thu nhỏ</span>
            </button>
          </div>

          {timerLabel && (
            <div className="text-xl sm:text-2xl font-semibold text-indigo-300 mb-4 text-center max-w-2xl">
              {timerLabel}
            </div>
          )}

          <div
            className={`text-7xl sm:text-9xl font-black tabular-nums tracking-tight leading-none select-none ${
              isFinished
                ? 'text-rose-400 animate-pulse'
                : isUrgent
                ? 'text-amber-400'
                : 'text-white'
            }`}
          >
            {formatClock(remainingSeconds)}
          </div>

          {isFinished && (
            <div className="mt-4 text-2xl sm:text-3xl font-bold text-rose-400 animate-pulse">
              HẾT GIỜ!
            </div>
          )}

          <div className="w-full max-w-xl h-3 bg-white/15 rounded-full overflow-hidden mt-8 mb-8">
            <div
              className={`h-full transition-all duration-200 ${barColorClass}`}
              style={{ width: `${progressRatio * 100}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleToggleRun}
              className={`flex items-center gap-2 px-7 py-3 rounded-xl text-base font-bold cursor-pointer ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              <span>{isRunning ? 'Tạm dừng' : isFinished ? 'Chạy lại' : 'Bắt đầu'}</span>
            </button>
            <button
              type="button"
              onClick={handleAddMinute}
              className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-base font-semibold cursor-pointer"
            >
              <Plus className="h-5 w-5" />
              <span>1 phút</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-base font-semibold cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Đặt lại</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.seconds}
                type="button"
                onClick={() => applyDuration(opt.seconds, false)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  initialSeconds === opt.seconds && !isRunning
                    ? 'bg-indigo-500 border-indigo-400 text-white'
                    : 'bg-white/5 border-white/15 hover:bg-white/15 text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
