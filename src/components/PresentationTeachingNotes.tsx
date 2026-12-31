import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Columns2,
  Copy,
  Check,
  Download,
  Eraser,
  GripHorizontal,
  GripVertical,
  Highlighter,
  Maximize2,
  Minus,
  PenTool,
  Plus,
  Redo2,
  Rows2,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';

export type DottedPaperStyle = 'dotted' | 'lined' | 'grid';
export type NoteBoardSurface = 'dotted' | 'grid' | 'white' | 'chalk';
export type SplitOrientation = 'vertical' | 'horizontal';
type NoteCanvasTool = 'pen' | 'highlighter' | 'line' | 'eraser' | 'laser';

interface NoteStrokePoint {
  x: number;
  y: number;
  p?: number;
}

interface NoteStroke {
  id: string;
  tool: Exclude<NoteCanvasTool, 'eraser' | 'laser'>;
  color: string;
  size: number;
  points: NoteStrokePoint[];
}

interface NoteLayerHistory {
  strokes: NoteStroke[];
  undoStack: NoteStroke[][];
  redoStack: NoteStroke[][];
}

interface NoteLaserPoint {
  x: number;
  y: number;
  t: number;
}

const EMPTY_NOTE_HISTORY: NoteLayerHistory = {
  strokes: [],
  undoStack: [],
  redoStack: [],
};

const NOTE_LASER_TTL_MS = 650;
const NOTE_MAX_BITMAP_DIM = 4096;

const LIGHT_NOTE_COLORS = [
  { hex: '#1d4ed8', label: 'Xanh bút' },
  { hex: '#dc2626', label: 'Đỏ nổi bật' },
  { hex: '#15803d', label: 'Xanh lá' },
  { hex: '#0f172a', label: 'Đen mực' },
];

const DARK_NOTE_COLORS = [
  { hex: '#facc15', label: 'Vàng phấn' },
  { hex: '#ffffff', label: 'Trắng phấn' },
  { hex: '#38bdf8', label: 'Xanh lam' },
  { hex: '#f87171', label: 'Đỏ sáng' },
];

const NOTE_LINE_HEIGHTS = [
  { id: 'compact' as const, label: 'Gọn', px: 36 },
  { id: 'normal' as const, label: 'Vừa', px: 48 },
  { id: 'wide' as const, label: 'Rộng', px: 64 },
];

function getPaperBackgroundCss(
  style: DottedPaperStyle | NoteBoardSurface,
  isDarkBg: boolean,
  lineHeightPx: number
): React.CSSProperties {
  if (style === 'chalk') {
    return {
      backgroundColor: '#0f2e24',
      backgroundImage:
        'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.045), rgba(0,0,0,0.2))',
    };
  }
  if (style === 'white') {
    return {
      backgroundColor: isDarkBg ? '#0f172a' : '#ffffff',
    };
  }
  if (style === 'grid') {
    const step = 28;
    const major = step * 5;
    const minorColor = isDarkBg ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.34)';
    const majorColor = isDarkBg ? 'rgba(148,163,184,0.38)' : 'rgba(100,116,139,0.45)';
    return {
      backgroundImage: `linear-gradient(to right, ${minorColor} 1px, transparent 1px), linear-gradient(to bottom, ${minorColor} 1px, transparent 1px), linear-gradient(to right, ${majorColor} 1px, transparent 1px), linear-gradient(to bottom, ${majorColor} 1px, transparent 1px)`,
      backgroundSize: `${step}px ${step}px, ${step}px ${step}px, ${major}px ${major}px, ${major}px ${major}px`,
    };
  }
  if (style === 'lined') {
    const lineColor = isDarkBg ? 'rgba(226,232,240,0.28)' : 'rgba(100,116,139,0.42)';
    return {
      backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent ${lineHeightPx - 1}px, ${lineColor} ${lineHeightPx - 1}px, ${lineColor} ${lineHeightPx}px)`,
      backgroundPosition: '0 0',
    };
  }
  // dotted (default — clean horizontal dot-lines ready for writing)
  const dotColor = isDarkBg ? 'rgba(226,232,240,0.48)' : 'rgba(71,85,105,0.58)';
  return {
    backgroundImage: `radial-gradient(circle, ${dotColor} 1.35px, transparent 1.55px)`,
    backgroundSize: `11px ${lineHeightPx}px`,
    backgroundPosition: `4px ${Math.max(4, lineHeightPx - 8)}px`,
  };
}

// --- Inline Dotted Lines Block appended directly inside the slide stage ---

export interface SlideDottedLinesSectionProps {
  rowCount: number;
  paperStyle: DottedPaperStyle;
  spacingId: 'compact' | 'normal' | 'wide';
  isDarkBg: boolean;
  onChangeRowCount: (nextCount: number) => void;
  onChangePaperStyle: (next: DottedPaperStyle) => void;
  onChangeSpacingId: (next: 'compact' | 'normal' | 'wide') => void;
  onActivatePen: () => void;
  onClose: () => void;
}

export const SlideDottedLinesSection: React.FC<SlideDottedLinesSectionProps> = ({
  rowCount,
  paperStyle,
  spacingId,
  isDarkBg,
  onChangeRowCount,
  onChangePaperStyle,
  onChangeSpacingId,
  onActivatePen,
  onClose,
}) => {
  if (rowCount <= 0) return null;

  const spacingMeta = NOTE_LINE_HEIGHTS.find((s) => s.id === spacingId) || NOTE_LINE_HEIGHTS[1];
  const linePx = spacingMeta.px;
  const totalHeightPx = rowCount * linePx + 12;

  const bgCss = getPaperBackgroundCss(paperStyle, isDarkBg, linePx);

  const borderCls = isDarkBg
    ? 'border-slate-600/70 bg-slate-900/35'
    : 'border-slate-300/90 bg-white/60';
  const headerTextCls = isDarkBg ? 'text-slate-200' : 'text-slate-700';
  const chipBaseCls = isDarkBg
    ? 'border-slate-600 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100';
  const chipActiveCls = isDarkBg
    ? 'border-sky-400 bg-sky-500 text-slate-950'
    : 'border-indigo-600 bg-indigo-600 text-white';

  return (
    <div
      className={`mt-8 rounded-2xl border-2 border-dashed overflow-hidden transition-all ${borderCls}`}
      data-dotted-lines-section="true"
    >
      {/* Compact control bar (above writing area, higher z-index so buttons remain clickable when pen is active) */}
      <div
        className={`relative z-40 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b text-xs ${
          isDarkBg
            ? 'bg-slate-900/85 border-slate-700/80'
            : 'bg-slate-50/95 border-slate-200/90'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={`font-bold flex items-center gap-1.5 ${headerTextCls}`}>
            <span
              className={`w-2 h-2 rounded-full ${
                isDarkBg ? 'bg-sky-400' : 'bg-indigo-600'
              }`}
            />
            Không gian ghi chú ({rowCount} dòng)
          </span>

          <div className="inline-flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => onChangeRowCount(Math.max(0, rowCount - 3))}
              className={`px-1.5 py-0.5 rounded-md border font-bold text-[11px] flex items-center gap-0.5 cursor-pointer transition-colors ${chipBaseCls}`}
              title="Bớt 3 dòng chấm"
            >
              <Minus className="w-3 h-3" /> 3
            </button>
            <button
              type="button"
              onClick={() => onChangeRowCount(Math.min(40, rowCount + 3))}
              className={`px-1.5 py-0.5 rounded-md border font-bold text-[11px] flex items-center gap-0.5 cursor-pointer transition-colors ${chipBaseCls}`}
              title="Thêm 3 dòng chấm"
            >
              <Plus className="w-3 h-3" /> 3 dòng
            </button>
            <button
              type="button"
              onClick={() => onChangeRowCount(Math.min(40, rowCount + 5))}
              className={`px-1.5 py-0.5 rounded-md border font-bold text-[11px] flex items-center gap-0.5 cursor-pointer transition-colors ${chipBaseCls}`}
              title="Thêm 5 dòng chấm"
            >
              <Plus className="w-3 h-3" /> 5 dòng
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Style switcher */}
          <div className="inline-flex items-center rounded-lg overflow-hidden border border-slate-300/70 dark:border-slate-600">
            {(
              [
                { id: 'dotted', label: 'Chấm' },
                { id: 'lined', label: 'Kẻ ngang' },
                { id: 'grid', label: 'Ô ly' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePaperStyle(opt.id)}
                className={`px-2 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                  paperStyle === opt.id ? chipActiveCls : isDarkBg ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Spacing switcher (for dotted / lined) */}
          {paperStyle !== 'grid' && (
            <div className="hidden sm:inline-flex items-center rounded-lg overflow-hidden border border-slate-300/70">
              {NOTE_LINE_HEIGHTS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => onChangeSpacingId(sp.id)}
                  className={`px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    spacingId === sp.id
                      ? isDarkBg
                        ? 'bg-emerald-500 text-slate-950 font-bold'
                        : 'bg-emerald-600 text-white font-bold'
                      : isDarkBg
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                  title={`Giãn dòng: ${sp.label}`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          )}

          {/* Quick Write button */}
          <button
            type="button"
            onClick={onActivatePen}
            className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              isDarkBg
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/35'
                : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
            }`}
            title="Bật bút viết trực tiếp lên các dòng chấm này (phím W)"
          >
            <PenTool className="w-3 h-3" />
            <span>Viết</span>
          </button>

          {/* Hide / Clear dotted lines */}
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-lg border cursor-pointer transition-colors ${
              isDarkBg
                ? 'border-slate-600 text-slate-300 hover:bg-red-900/60 hover:text-red-200'
                : 'border-slate-300 text-slate-500 hover:bg-red-50 hover:text-red-700'
            }`}
            title="Thu gọn / Xóa vùng dòng chấm trên trang này"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* The actual spacious dotted/lined/grid canvas surface (written on by PresentationDrawingOverlay above it) */}
      <div
        className="w-full relative select-none"
        style={{
          height: `${totalHeightPx}px`,
          ...bgCss,
        }}
      >
        {rowCount >= 1 && (
          <div
            className={`pointer-events-none absolute top-2 right-3 text-[10px] font-semibold tracking-wide uppercase ${
              isDarkBg ? 'text-slate-400/60' : 'text-slate-400/80'
            }`}
          >
            Ghi chú giảng giải
          </div>
        )}
      </div>
    </div>
  );
};

// --- Geometry helper for embedded note canvas ---

function noteDistToSegmentSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const ex = px - (x1 + t * dx);
  const ey = py - (y1 + t * dy);
  return ex * ex + ey * ey;
}

function hitTestNoteStroke(stroke: NoteStroke, px: number, py: number, radius: number): boolean {
  const pts = stroke.points;
  if (pts.length === 0) return false;
  const effW = stroke.tool === 'highlighter' ? stroke.size * 3.5 : stroke.size;
  const thr = Math.max(radius, effW / 2 + 6);
  const thrSq = thr * thr;
  if (stroke.tool === 'line') {
    return noteDistToSegmentSq(px, py, pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y) <= thrSq;
  }
  if (pts.length === 1) {
    const dx = px - pts[0].x;
    const dy = py - pts[0].y;
    return dx * dx + dy * dy <= thrSq;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    if (noteDistToSegmentSq(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= thrSq) {
      return true;
    }
  }
  return false;
}

function renderNoteStroke(ctx: CanvasRenderingContext2D, stroke: NoteStroke) {
  const pts = stroke.points;
  if (pts.length === 0) return;
  ctx.save();
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = stroke.size * 3.6;
  } else {
    ctx.globalAlpha = 1;
    ctx.lineWidth = stroke.size;
  }

  if (stroke.tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(1.2, stroke.size / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const hasPressure =
    stroke.tool === 'pen' &&
    pts.some((pt) => typeof pt.p === 'number' && pt.p > 0 && Math.abs(pt.p - 0.5) > 0.06);

  if (hasPressure) {
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const p = typeof curr.p === 'number' && curr.p > 0 ? curr.p : 0.5;
      ctx.lineWidth = Math.max(1, stroke.size * (0.45 + Math.min(1, p) * 0.95));
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
  ctx.restore();
}

// --- Split-Screen Teaching Notes Panel (Right 1/2 Pane) ---

export interface SplitNotesPanelProps {
  slideKey: number;
  sessionKey: string;
  isDarkSlideBg: boolean;
  orientation: SplitOrientation;
  onChangeOrientation: (next: SplitOrientation) => void;
  onExitSplit: () => void;
}

export const SplitNotesPanel: React.FC<SplitNotesPanelProps> = ({
  slideKey,
  sessionKey,
  isDarkSlideBg,
  orientation,
  onChangeOrientation,
  onExitSplit,
}) => {
  const [inputMode, setInputMode] = useState<'draw' | 'type'>('draw');
  const [surface, setSurface] = useState<NoteBoardSurface>('dotted');
  const [tool, setTool] = useState<NoteCanvasTool>('pen');
  const [strokeSize, setStrokeSize] = useState<number>(3.8);
  const [inkColor, setInkColor] = useState<string>('#1d4ed8');
  const [userPickedColor, setUserPickedColor] = useState<boolean>(false);
  const [noteFontSize, setNoteFontSize] = useState<number>(22);
  const [copied, setCopied] = useState<boolean>(false);

  // Per-slide independent drawings & typed text notes
  const [historyBySlide, setHistoryBySlide] = useState<Record<number, NoteLayerHistory>>({});
  const [textBySlide, setTextBySlide] = useState<Record<number, string>>({});

  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 1,
    height: 1,
  });

  const activePointerIdRef = useRef<number | null>(null);
  const draftStrokeRef = useRef<NoteStroke | null>(null);
  const eraseSnapshotTakenRef = useRef<boolean>(false);
  const eraserPosRef = useRef<{ x: number; y: number } | null>(null);
  const laserTrailRef = useRef<NoteLaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const isBoardDark = surface === 'chalk' || (surface !== 'grid' && surface !== 'dotted' && isDarkSlideBg);
  const palette = isBoardDark ? DARK_NOTE_COLORS : LIGHT_NOTE_COLORS;

  // Reset drawings & typed notes on a brand new presentation session
  useEffect(() => {
    setHistoryBySlide({});
    setTextBySlide({});
    draftStrokeRef.current = null;
    laserTrailRef.current = [];
  }, [sessionKey]);

  // Keep ink high-contrast automatically when switching chalkboard <-> light surfaces
  useEffect(() => {
    if (!userPickedColor) {
      setInkColor(isBoardDark ? '#facc15' : '#1d4ed8');
    } else if (isBoardDark && inkColor.toLowerCase() === '#0f172a') {
      setInkColor('#ffffff');
    } else if (!isBoardDark && inkColor.toLowerCase() === '#ffffff') {
      setInkColor('#0f172a');
    }
  }, [isBoardDark, userPickedColor, inkColor]);

  const currentHistory = historyBySlide[slideKey] || EMPTY_NOTE_HISTORY;
  const currentStrokes = currentHistory.strokes;
  const currentText = textBySlide[slideKey] || '';

  const getDpr = useCallback((w: number, h: number) => {
    const raw = window.devicePixelRatio || 1;
    return Math.max(0.5, Math.min(raw, 2, NOTE_MAX_BITMAP_DIM / Math.max(w, h, 1)));
  }, []);

  // Track board container dimensions accurately (including split-divider drag)
  useEffect(() => {
    const el = boardContainerRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.max(1, Math.round(el.clientWidth));
      const h = Math.max(1, Math.round(el.clientHeight));
      setCanvasSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [inputMode, surface]);

  // Re-render committed strokes
  useEffect(() => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return;
    const { width, height } = canvasSize;
    const dpr = getDpr(width, height);
    const tw = Math.max(1, Math.round(width * dpr));
    const th = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const s of currentStrokes) {
      renderNoteStroke(ctx, s);
    }
  }, [currentStrokes, canvasSize, getDpr]);

  // Keep live canvas sized
  useEffect(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const { width, height } = canvasSize;
    const dpr = getDpr(width, height);
    const tw = Math.max(1, Math.round(width * dpr));
    const th = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
  }, [canvasSize, getDpr]);

  const drawLive = useCallback(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const { width, height } = canvasSize;
    const dpr = getDpr(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (draftStrokeRef.current) {
      renderNoteStroke(ctx, draftStrokeRef.current);
    }

    if (eraserPosRef.current && tool === 'eraser') {
      const { x, y } = eraserPosRef.current;
      const r = Math.max(14, strokeSize * 2.5);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = isBoardDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)';
      ctx.fill();
      ctx.strokeStyle = isBoardDark ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }

    const now = performance.now();
    const trail = laserTrailRef.current.filter((pt) => now - pt.t <= NOTE_LASER_TTL_MS);
    laserTrailRef.current = trail;
    if (trail.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const age = (now - trail[i].t) / NOTE_LASER_TTL_MS;
        const alpha = Math.max(0, 1 - age);
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.72})`;
        ctx.lineWidth = Math.max(2, 8 * alpha);
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
      const head = trail[trail.length - 1];
      const ha = Math.max(0, 1 - (now - head.t) / NOTE_LASER_TTL_MS);
      if (ha > 0.05) {
        const g = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 18);
        g.addColorStop(0, `rgba(255,255,255,${ha})`);
        g.addColorStop(0.35, `rgba(239,68,68,${ha * 0.9})`);
        g.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }, [canvasSize, getDpr, tool, strokeSize, isBoardDark]);

  const startLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) return;
    const tick = () => {
      drawLive();
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = window.requestAnimationFrame(tick);
      } else {
        laserRafRef.current = null;
      }
    };
    laserRafRef.current = window.requestAnimationFrame(tick);
  }, [drawLive]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null) window.cancelAnimationFrame(laserRafRef.current);
    };
  }, []);

  const commitStroke = useCallback(
    (stroke: NoteStroke) => {
      setHistoryBySlide((prev) => {
        const layer = prev[slideKey] || EMPTY_NOTE_HISTORY;
        return {
          ...prev,
          [slideKey]: {
            strokes: [...layer.strokes, stroke],
            undoStack: [...layer.undoStack.slice(-49), layer.strokes],
            redoStack: [],
          },
        };
      });
    },
    [slideKey]
  );

  const eraseAt = useCallback(
    (x: number, y: number) => {
      const r = Math.max(14, strokeSize * 2.5);
      setHistoryBySlide((prev) => {
        const layer = prev[slideKey] || EMPTY_NOTE_HISTORY;
        if (layer.strokes.length === 0) return prev;
        let hit = false;
        const remaining = layer.strokes.filter((s) => {
          const isHit = hitTestNoteStroke(s, x, y, r);
          if (isHit) hit = true;
          return !isHit;
        });
        if (!hit) return prev;
        const nextUndo = eraseSnapshotTakenRef.current
          ? layer.undoStack
          : [...layer.undoStack.slice(-49), layer.strokes];
        eraseSnapshotTakenRef.current = true;
        return {
          ...prev,
          [slideKey]: {
            strokes: remaining,
            undoStack: nextUndo,
            redoStack: [],
          },
        };
      });
    },
    [slideKey, strokeSize]
  );

  const handleUndo = () => {
    setHistoryBySlide((prev) => {
      const layer = prev[slideKey] || EMPTY_NOTE_HISTORY;
      if (layer.undoStack.length === 0) return prev;
      return {
        ...prev,
        [slideKey]: {
          strokes: layer.undoStack[layer.undoStack.length - 1],
          undoStack: layer.undoStack.slice(0, -1),
          redoStack: [...layer.redoStack.slice(-49), layer.strokes],
        },
      };
    });
  };

  const handleRedo = () => {
    setHistoryBySlide((prev) => {
      const layer = prev[slideKey] || EMPTY_NOTE_HISTORY;
      if (layer.redoStack.length === 0) return prev;
      return {
        ...prev,
        [slideKey]: {
          strokes: layer.redoStack[layer.redoStack.length - 1],
          undoStack: [...layer.undoStack.slice(-49), layer.strokes],
          redoStack: layer.redoStack.slice(0, -1),
        },
      };
    });
  };

  const handleClearDraw = () => {
    setHistoryBySlide((prev) => {
      const layer = prev[slideKey] || EMPTY_NOTE_HISTORY;
      if (layer.strokes.length === 0) return prev;
      return {
        ...prev,
        [slideKey]: {
          strokes: [],
          undoStack: [...layer.undoStack.slice(-49), layer.strokes],
          redoStack: [],
        },
      };
    });
  };

  const handleExportNotesPng = () => {
    const { width, height } = canvasSize;
    const out = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    out.width = Math.max(1, Math.round(width * dpr));
    out.height = Math.max(1, Math.round(height * dpr));
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (surface === 'chalk') {
      ctx.fillStyle = '#0f2e24';
      ctx.fillRect(0, 0, width, height);
    } else if (surface === 'white' && isDarkSlideBg) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    if (surface === 'dotted') {
      ctx.fillStyle = 'rgba(71,85,105,0.52)';
      for (let y = 38; y < height; y += 44) {
        for (let x = 10; x < width; x += 11) {
          ctx.beginPath();
          ctx.arc(x, y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (surface === 'grid') {
      const step = 28;
      for (let x = 0; x <= width; x += step) {
        ctx.strokeStyle = x % (step * 5) === 0 ? 'rgba(100,116,139,0.45)' : 'rgba(148,163,184,0.34)';
        ctx.lineWidth = x % (step * 5) === 0 ? 1 : 0.75;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += step) {
        ctx.strokeStyle = y % (step * 5) === 0 ? 'rgba(100,116,139,0.45)' : 'rgba(148,163,184,0.34)';
        ctx.lineWidth = y % (step * 5) === 0 ? 1 : 0.75;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    for (const s of currentStrokes) {
      renderNoteStroke(ctx, s);
    }

    if (currentText.trim()) {
      ctx.fillStyle = isBoardDark ? '#f8fafc' : '#0f172a';
      ctx.font = `500 ${noteFontSize}px system-ui, -apple-system, sans-serif`;
      const lines = currentText.split('\n');
      lines.forEach((line, idx) => {
        ctx.fillText(line, 24, 42 + idx * (noteFontSize * 1.65));
      });
    }

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghi-chu-giang-bai-trang-${slideKey + 1}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyText = async () => {
    if (!currentText.trim()) return;
    try {
      await navigator.clipboard.writeText(currentText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const getLocalPt = (e: React.PointerEvent<HTMLCanvasElement>): NoteStrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      p: e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (inputMode !== 'draw') return;
    if (e.button !== 0 && e.button !== 5) return;
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const pt = getLocalPt(e);
    const active: NoteCanvasTool =
      e.pointerType === 'pen' && (e.button === 5 || e.buttons === 32) ? 'eraser' : tool;

    if (active === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      startLaserLoop();
      return;
    }
    if (active === 'eraser') {
      eraseSnapshotTakenRef.current = false;
      eraserPosRef.current = { x: pt.x, y: pt.y };
      eraseAt(pt.x, pt.y);
      drawLive();
      return;
    }
    draftStrokeRef.current = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool: active,
      color: inkColor,
      size: strokeSize,
      points: [pt],
    };
    drawLive();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (inputMode !== 'draw') return;
    const pt = getLocalPt(e);
    if (tool === 'eraser' && activePointerIdRef.current === null) {
      eraserPosRef.current = { x: pt.x, y: pt.y };
      drawLive();
      return;
    }
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const active: NoteCanvasTool =
      e.pointerType === 'pen' && (e.button === 5 || e.buttons === 32) ? 'eraser' : tool;
    if (active === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      startLaserLoop();
      return;
    }
    if (active === 'eraser') {
      eraserPosRef.current = { x: pt.x, y: pt.y };
      eraseAt(pt.x, pt.y);
      drawLive();
      return;
    }
    const draft = draftStrokeRef.current;
    if (!draft) return;
    if (draft.tool === 'line') {
      let end = pt;
      if (e.shiftKey) {
        const dx = pt.x - draft.points[0].x;
        const dy = pt.y - draft.points[0].y;
        const len = Math.hypot(dx, dy);
        const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
        end = { x: draft.points[0].x + Math.cos(angle) * len, y: draft.points[0].y + Math.sin(angle) * len };
      }
      draft.points = [draft.points[0], end];
      drawLive();
    } else {
      const last = draft.points[draft.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        draft.points.push(pt);
        drawLive();
      }
    }
  };

  const finishPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    eraseSnapshotTakenRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    const draft = draftStrokeRef.current;
    draftStrokeRef.current = null;
    if (draft) {
      const valid =
        draft.tool !== 'line' ||
        (draft.points.length >= 2 &&
          Math.hypot(draft.points[1].x - draft.points[0].x, draft.points[1].y - draft.points[0].y) >= 3);
      if (valid) commitStroke(draft);
    }
    drawLive();
  };

  const surfaceBgStyle = useMemo(
    () => getPaperBackgroundCss(surface, surface === 'chalk' ? true : isDarkSlideBg && surface === 'white', 44),
    [surface, isDarkSlideBg]
  );

  const panelBorderCls = isDarkSlideBg ? 'border-slate-700' : 'border-slate-300';
  const toolbarBgCls = isDarkSlideBg
    ? 'bg-slate-900/95 border-slate-700 text-slate-100'
    : 'bg-slate-50/95 border-slate-200 text-slate-800';
  const subtleBtnCls = isDarkSlideBg
    ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
    : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700';

  return (
    <div
      className={`flex flex-col h-full w-full min-h-0 ${
        orientation === 'horizontal' ? 'border-t' : 'border-t lg:border-t-0 lg:border-l'
      } ${panelBorderCls}`}
    >
      {/* Header Row: Title + Orientation Switch + Mode Switch (Viết tay / Gõ ghi chú) + Close */}
      <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b shrink-0 ${toolbarBgCls}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-extrabold tracking-tight truncate flex items-center gap-1.5">
            <PenTool className={`w-3.5 h-3.5 ${isDarkSlideBg ? 'text-sky-400' : 'text-indigo-600'}`} />
            Ghi chú giảng bài • Trang {slideKey + 1}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Vertical / Horizontal Split Orientation Toggle */}
          <div
            className={`inline-flex rounded-lg p-0.5 border ${
              isDarkSlideBg ? 'bg-slate-800 border-slate-700' : 'bg-slate-200/70 border-slate-300'
            }`}
            title="Chọn kiểu chia 1/2 màn hình: Dọc (Trái / Phải) hoặc Ngang (Trên / Dưới)"
          >
            <button
              type="button"
              onClick={() => onChangeOrientation('vertical')}
              className={`px-1.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                orientation === 'vertical'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : isDarkSlideBg
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Chia dọc: Bài chiếu bên trái • Ghi chú bên phải"
            >
              <Columns2 className="w-3 h-3" />
              <span className="hidden sm:inline">Dọc</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeOrientation('horizontal')}
              className={`px-1.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                orientation === 'horizontal'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : isDarkSlideBg
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Chia ngang: Bài chiếu phía trên • Ghi chú phía dưới"
            >
              <Rows2 className="w-3 h-3" />
              <span className="hidden sm:inline">Ngang</span>
            </button>
          </div>

          {/* Primary Input Mode Switcher */}
          <div
            className={`inline-flex rounded-lg p-0.5 border ${
              isDarkSlideBg ? 'bg-slate-800 border-slate-700' : 'bg-slate-200/70 border-slate-300'
            }`}
          >
            <button
              type="button"
              onClick={() => setInputMode('draw')}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                inputMode === 'draw'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDarkSlideBg
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Viết tay / vẽ bằng chuột, cảm ứng hoặc bút stylus"
            >
              <PenTool className="w-3 h-3" /> Viết tay
            </button>
            <button
              type="button"
              onClick={() => setInputMode('type')}
              className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                inputMode === 'type'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : isDarkSlideBg
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Gõ ghi chú bằng bàn phím"
            >
              <Type className="w-3 h-3" /> Gõ chữ
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportNotesPng}
            disabled={currentStrokes.length === 0 && !currentText.trim()}
            className={`p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors ${subtleBtnCls}`}
            title="Lưu ảnh bảng ghi chú trang này (PNG)"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onExitSplit}
            className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              isDarkSlideBg
                ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
            }`}
            title="Trở về chế độ chiếu toàn màn hình"
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden sm:inline">1 màn</span>
          </button>
        </div>
      </div>

      {/* Compact Tool Strip */}
      <div className={`flex flex-wrap items-center justify-between gap-1.5 px-3 py-1.5 border-b shrink-0 ${toolbarBgCls}`}>
        {inputMode === 'draw' ? (
          <>
            {/* Drawing Tools */}
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'pen', label: 'Bút', icon: <PenTool className="w-3.5 h-3.5" /> },
                  { id: 'highlighter', label: 'Dạ quang', icon: <Highlighter className="w-3.5 h-3.5" /> },
                  { id: 'line', label: 'Đường', icon: <Minus className="w-3.5 h-3.5 -rotate-45" /> },
                  { id: 'laser', label: 'Laser', icon: <Sparkles className="w-3.5 h-3.5" /> },
                  { id: 'eraser', label: 'Tẩy', icon: <Eraser className="w-3.5 h-3.5" /> },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                    tool === item.id
                      ? item.id === 'eraser'
                        ? 'bg-rose-500 text-white border-rose-500'
                        : item.id === 'laser'
                          ? 'bg-red-500 text-white border-red-500'
                          : item.id === 'highlighter'
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-indigo-600 text-white border-indigo-600'
                      : subtleBtnCls
                  }`}
                  title={item.label}
                >
                  {item.icon}
                  <span className="hidden xl:inline">{item.label}</span>
                </button>
              ))}
            </div>

            {/* Colors & Thickness */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                {palette.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => {
                      setInkColor(sw.hex);
                      setUserPickedColor(true);
                      if (tool === 'eraser' || tool === 'laser') setTool('pen');
                    }}
                    className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                      inkColor.toLowerCase() === sw.hex.toLowerCase()
                        ? 'scale-115 border-indigo-500 ring-1 ring-indigo-300'
                        : 'border-slate-400/70 hover:scale-110'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                    title={sw.label}
                  />
                ))}
              </div>
              <span className="w-px h-4 bg-slate-300/60" />
              <div className="flex items-center gap-0.5">
                {[2.2, 3.8, 7].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setStrokeSize(sz)}
                    className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer border transition-colors ${
                      strokeSize === sz
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : subtleBtnCls
                    }`}
                    title={`Cỡ nét ${sz}`}
                  >
                    <span
                      className="rounded-full bg-current block"
                      style={{ width: `${sz + 3}px`, height: `${sz + 3}px` }}
                    />
                  </button>
                ))}
              </div>
              <span className="w-px h-4 bg-slate-300/60" />
              <button
                type="button"
                onClick={handleUndo}
                disabled={currentHistory.undoStack.length === 0}
                className={`p-1 rounded-md border cursor-pointer disabled:opacity-30 ${subtleBtnCls}`}
                title="Hoàn tác nét viết"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={currentHistory.redoStack.length === 0}
                className={`p-1 rounded-md border cursor-pointer disabled:opacity-30 ${subtleBtnCls}`}
                title="Làm lại"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClearDraw}
                disabled={currentStrokes.length === 0}
                className={`p-1 rounded-md border cursor-pointer disabled:opacity-30 ${
                  isDarkSlideBg
                    ? 'border-slate-700 bg-slate-800 text-rose-300 hover:bg-rose-950/60'
                    : 'border-slate-200 bg-white text-rose-600 hover:bg-rose-50'
                }`}
                title="Xóa nét viết trên bảng ghi chú trang này"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setNoteFontSize((s) => Math.max(14, s - 2))}
                className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${subtleBtnCls}`}
                title="Giảm cỡ chữ ghi chú"
              >
                A-
              </button>
              <span className="text-[11px] font-bold min-w-[34px] text-center">{noteFontSize}px</span>
              <button
                type="button"
                onClick={() => setNoteFontSize((s) => Math.min(48, s + 2))}
                className={`px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${subtleBtnCls}`}
                title="Tăng cỡ chữ ghi chú"
              >
                A+
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopyText}
                disabled={!currentText.trim()}
                className={`px-2 py-1 rounded-md border text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 ${subtleBtnCls}`}
                title="Sao chép ghi chú trang này"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Đã chép' : 'Chép'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTextBySlide((prev) => ({ ...prev, [slideKey]: '' }))}
                disabled={!currentText.trim()}
                className={`px-2 py-1 rounded-md border text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 ${
                  isDarkSlideBg
                    ? 'border-slate-700 bg-slate-800 text-rose-300 hover:bg-rose-950/60'
                    : 'border-slate-200 bg-white text-rose-600 hover:bg-rose-50'
                }`}
                title="Xóa ghi chú gõ chữ trang này"
              >
                <Trash2 className="w-3 h-3" /> Xóa
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Surface Selector Row */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-1 border-b text-[11px] shrink-0 ${
          isDarkSlideBg
            ? 'bg-slate-900/70 border-slate-700/70 text-slate-300'
            : 'bg-white border-slate-200/80 text-slate-600'
        }`}
      >
        <span className="font-semibold">Nền bảng:</span>
        <div className="inline-flex items-center gap-1">
          {(
            [
              { id: 'dotted', label: 'Dòng chấm' },
              { id: 'grid', label: 'Ô ly' },
              { id: 'white', label: 'Trắng' },
              { id: 'chalk', label: 'Bảng phấn' },
            ] as const
          ).map((sf) => (
            <button
              key={sf.id}
              type="button"
              onClick={() => setSurface(sf.id)}
              className={`px-2 py-0.5 rounded-md font-bold cursor-pointer border transition-colors ${
                surface === sf.id
                  ? sf.id === 'chalk'
                    ? 'bg-emerald-800 text-amber-200 border-emerald-700'
                    : 'bg-indigo-600 text-white border-indigo-600'
                  : isDarkSlideBg
                    ? 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {sf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Writing / Typing Board Area */}
      <div
        ref={boardContainerRef}
        className="relative flex-1 w-full min-h-[240px] overflow-hidden"
        style={{
          backgroundColor: surface === 'chalk' ? '#0f2e24' : surface === 'white' && isDarkSlideBg ? '#0f172a' : '#ffffff',
          ...surfaceBgStyle,
        }}
      >
        {/* Subtle typed note overlay when in draw mode so teacher can combine typed text + handwritten ink! */}
        {inputMode === 'draw' && currentText.trim().length > 0 && (
          <div
            className="pointer-events-none absolute inset-0 p-5 overflow-hidden whitespace-pre-wrap break-words font-medium"
            style={{
              fontSize: `${noteFontSize}px`,
              lineHeight: '44px',
              color: isBoardDark ? 'rgba(248,250,252,0.88)' : 'rgba(15,23,42,0.88)',
            }}
          >
            {currentText}
          </div>
        )}

        {/* Static committed strokes canvas */}
        <canvas
          ref={staticCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          style={{ width: `${canvasSize.width}px`, height: `${canvasSize.height}px` }}
        />

        {/* Active drawing / laser / eraser canvas */}
        {inputMode === 'draw' && (
          <canvas
            ref={liveCanvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={finishPointer}
            onPointerCancel={finishPointer}
            onPointerLeave={() => {
              if (tool === 'eraser' && activePointerIdRef.current === null) {
                eraserPosRef.current = null;
                drawLive();
              }
            }}
            className={`absolute inset-0 w-full h-full z-20 select-none ${
              tool === 'eraser' ? 'cursor-none' : 'cursor-crosshair'
            }`}
            style={{
              width: `${canvasSize.width}px`,
              height: `${canvasSize.height}px`,
              touchAction: 'none',
            }}
          />
        )}

        {/* Subtle empty state hint on drawing board */}
        {inputMode === 'draw' && currentStrokes.length === 0 && !currentText.trim() && (
          <div
            className={`pointer-events-none absolute inset-x-0 top-4 flex justify-center z-0 ${
              isBoardDark ? 'text-emerald-200/45' : 'text-slate-400/75'
            }`}
          >
            <span className="text-xs font-semibold px-3 py-1 rounded-full">
              Viết / vẽ ghi chú giảng giải trực tiếp tại đây (giữ Shift để kẻ đường thẳng)
            </span>
          </div>
        )}

        {/* Keyboard Typing Area */}
        {inputMode === 'type' && (
          <textarea
            value={currentText}
            onChange={(e) => setTextBySlide((prev) => ({ ...prev, [slideKey]: e.target.value }))}
            placeholder="Nhập ghi chú, công thức nhanh, nhắc nhở cho học sinh trên trang này... (chuyển sang 'Viết tay' để chú thích bút lên trên)"
            autoFocus
            className={`absolute inset-0 w-full h-full resize-none bg-transparent p-5 focus:outline-none z-20 font-medium ${
              isBoardDark
                ? 'text-slate-50 placeholder:text-slate-300/45'
                : 'text-slate-900 placeholder:text-slate-400'
            }`}
            style={{
              fontSize: `${noteFontSize}px`,
              lineHeight: '44px',
            }}
          />
        )}
      </div>
    </div>
  );
};

// --- Draggable Split Handle (Vertical Left/Right or Horizontal Top/Bottom) ---

export interface SplitDividerHandleProps {
  splitPercent: number;
  orientation: SplitOrientation;
  isDarkBg: boolean;
  onChangeSplitPercent: (next: number) => void;
}

export const SplitDividerHandle: React.FC<SplitDividerHandleProps> = ({
  splitPercent,
  orientation,
  isDarkBg,
  onChangeSplitPercent,
}) => {
  const draggingRef = useRef<{ startPos: number; startPct: number; parentSize: number } | null>(null);
  const isHorizontal = orientation === 'horizontal';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const parent = e.currentTarget.parentElement;
    if (!parent) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = parent.getBoundingClientRect();
    draggingRef.current = {
      startPos: isHorizontal ? e.clientY : e.clientX,
      startPct: splitPercent,
      parentSize: Math.max(280, isHorizontal ? rect.height : rect.width),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag) return;
    const curPos = isHorizontal ? e.clientY : e.clientX;
    const deltaPct = ((curPos - drag.startPos) / drag.parentSize) * 100;
    const next = Math.max(25, Math.min(75, Math.round(drag.startPct + deltaPct)));
    onChangeSplitPercent(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }
  };

  if (isHorizontal) {
    return (
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChangeSplitPercent(50)}
        title="Kéo lên/xuống để chỉnh tỉ lệ chia ngang • Nháy đúp để về 50/50"
        className={`flex items-center justify-center h-2.5 w-full shrink-0 cursor-row-resize select-none touch-none transition-colors group ${
          isDarkBg
            ? 'bg-slate-800 hover:bg-sky-500/40 border-y border-slate-700'
            : 'bg-slate-100 hover:bg-indigo-100 border-y border-slate-200'
        }`}
      >
        <GripHorizontal
          className={`w-4 h-4 ${
            isDarkBg
              ? 'text-slate-400 group-hover:text-sky-200'
              : 'text-slate-400 group-hover:text-indigo-600'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => onChangeSplitPercent(50)}
      title="Kéo trái/phải để chỉnh tỉ lệ chia dọc • Nháy đúp để về 50/50"
      className={`hidden lg:flex items-center justify-center w-2.5 shrink-0 cursor-col-resize select-none touch-none transition-colors group ${
        isDarkBg
          ? 'bg-slate-800 hover:bg-sky-500/40 border-x border-slate-700'
          : 'bg-slate-100 hover:bg-indigo-100 border-x border-slate-200'
      }`}
    >
      <GripVertical
        className={`w-3.5 h-3.5 ${
          isDarkBg
            ? 'text-slate-400 group-hover:text-sky-200'
            : 'text-slate-400 group-hover:text-indigo-600'
        }`}
      />
    </div>
  );
};
