import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Circle,
  ClipboardPaste,
  Columns2,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileImage,
  FilePlus2,
  FileText,
  Hand,
  Highlighter,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  PenTool,
  Plus,
  Presentation,
  QrCode,
  Redo2,
  Rows2,
  Scissors,
  Sparkles,
  Square,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { consumePendingBoardCrops, type CroppedImagePayload } from '../../components/QuickImageCropModal';
import { TeacherLivePanel } from '../liveClassroom/TeacherLivePanel';
import {
  createBlankBoardPage,
  loadImageBlobAsBoardPage,
  loadPdfFileAsBoardPages,
} from './boardPdfLoader';
import {
  drawBoardStroke,
  drawBoardTextItem,
  drawPaperPattern,
  exportAllBoardPagesAsPdf,
  exportBoardPageAsPng,
  renderPageToFlattenedCanvas,
} from './boardExport';
import {
  BOARD_BG_PRESETS,
  DEFAULT_DARK_COLORS,
  DEFAULT_LIGHT_COLORS,
  PAPER_PATTERNS,
  STROKE_SIZES,
  createEmptyLayer,
  isDarkHexColor,
  type BoardLayerState,
  type BoardPage,
  type BoardPoint,
  type BoardStroke,
  type BoardTextItem,
  type BoardTool,
  type LaserSample,
  type PaperPattern,
  type SplitLayout,
} from './types';

const LASER_TTL_MS = 650;
const MAX_UNDO_STEPS = 45;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildToolCursor(tool: BoardTool, inkColor: string): string {
  if (tool === 'pan') return 'grab';
  if (tool === 'text') return 'text';

  const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(inkColor) ? inkColor : '#dc2626';

  if (tool === 'eraser') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path d="M7.5 21H19" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/><path d="M7.5 21H19" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/><path d="M4.2 15.8L13.6 6.4a2 2 0 0 1 2.8 0l3.2 3.2a2 2 0 0 1 0 2.8L11.5 20.5H7.2l-3-3a1.2 1.2 0 0 1 0-1.7z" fill="#f43f5e" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.2 9.8l5 5" stroke="#ffffff" stroke-width="1.5"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 4 18, auto`;
  }

  if (tool === 'laser') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 20 20"><circle cx="10" cy="10" r="6.5" fill="rgba(239,68,68,0.28)" stroke="#ef4444" stroke-width="1.4"/><circle cx="10" cy="10" r="3" fill="#ef4444" stroke="#ffffff" stroke-width="1"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 9 9, auto`;
  }

  if (tool === 'highlighter') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path d="M1.5 22.5l4.8-1.4L19.6 7.8a2 2 0 0 0 0-2.8l-1.6-1.6a2 2 0 0 0-2.8 0L1.9 16.7 1.5 22.5z" fill="#334155" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/><path d="M1.5 22.5l4.8-1.4-3.4-3.4-1.4 4.8z" fill="${safeColor}" stroke="#ffffff" stroke-width="0.9" stroke-linejoin="round"/><path d="M13 6.5l4.5 4.5" stroke="#ffffff" stroke-width="1.5"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 1 19, auto`;
  }

  // Small crisp pen cursor for pen and geometry drawing tools (nib tip at exact 1,19 hotspot)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path d="M1.2 22.8l4.5-1.3L19.8 7.4a2 2 0 0 0 0-2.8l-.4-.4a2 2 0 0 0-2.8 0L2.5 18.3l-1.3 4.5z" fill="#1e293b" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/><path d="M14.4 6.4l3.2 3.2" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/><path d="M1.2 22.8l4.5-1.3-3.2-3.2-1.3 4.5z" fill="${safeColor}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 1 19, auto`;
}

function useMeasuredBox() {
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [node, setNode] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!node) return;

    const update = () => {
      const w = Math.floor(node.clientWidth);
      const h = Math.floor(node.clientHeight);
      setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, size] as const;
}

function pointToSegmentDistance(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hitTestStroke(stroke: BoardStroke, nx: number, ny: number, threshold: number): boolean {
  const pts = stroke.points;
  if (!pts.length) return false;
  if (pts.length === 1) {
    return Math.hypot(nx - pts[0].x, ny - pts[0].y) <= threshold * 1.4;
  }
  if (stroke.tool === 'line' || stroke.tool === 'arrow') {
    return (
      pointToSegmentDistance(nx, ny, pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y) <=
      threshold
    );
  }
  if (stroke.tool === 'rect') {
    const a = pts[0];
    const b = pts[pts.length - 1];
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);
    return (
      pointToSegmentDistance(nx, ny, minX, minY, maxX, minY) <= threshold ||
      pointToSegmentDistance(nx, ny, maxX, minY, maxX, maxY) <= threshold ||
      pointToSegmentDistance(nx, ny, maxX, maxY, minX, maxY) <= threshold ||
      pointToSegmentDistance(nx, ny, minX, maxY, minX, minY) <= threshold
    );
  }
  if (stroke.tool === 'ellipse') {
    const a = pts[0];
    const b = pts[pts.length - 1];
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    const rx = Math.max(0.005, Math.abs(b.x - a.x) / 2);
    const ry = Math.max(0.005, Math.abs(b.y - a.y) / 2);
    const normDist = Math.hypot((nx - cx) / rx, (ny - cy) / ry);
    return Math.abs(normDist - 1) <= Math.max(0.14, threshold / Math.min(rx, ry));
  }
  for (let i = 0; i < pts.length - 1; i++) {
    if (pointToSegmentDistance(nx, ny, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= threshold) {
      return true;
    }
  }
  return false;
}

interface InteractiveBoardSurfaceProps {
  page: BoardPage;
  layer: BoardLayerState;
  tool: BoardTool;
  color: string;
  strokeSize: number;
  dashed: boolean;
  zoom: number;
  onCommitStroke: (layerKey: string, stroke: BoardStroke) => void;
  onEraseStroke: (layerKey: string, strokeId: string) => void;
  onAddText: (layerKey: string, item: BoardTextItem) => void;
  onDeleteText: (layerKey: string, textId: string) => void;
  layerKey: string;
  badgeLabel?: string;
  isNoteSurface?: boolean;
  fitWidth?: number;
  fillSize?: { width: number; height: number };
  fullBleed?: boolean;
}

const InteractiveBoardSurface: React.FC<InteractiveBoardSurfaceProps> = ({
  page,
  layer,
  tool,
  color,
  strokeSize,
  dashed,
  zoom,
  onCommitStroke,
  onEraseStroke,
  onAddText,
  onDeleteText,
  layerKey,
  badgeLabel,
  isNoteSurface = false,
  fitWidth,
  fillSize,
  fullBleed = false,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeStrokeRef = useRef<BoardStroke | null>(null);
  const isDrawingRef = useRef(false);
  const erasedInDragRef = useRef<Set<string>>(new Set());
  const laserTrailRef = useRef<LaserSample[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const [pendingText, setPendingText] = useState<{ x: number; y: number; value: string } | null>(
    null
  );
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);

  const hasFillSize = Boolean(fillSize && fillSize.width > 80 && fillSize.height > 80);

  // Logical rendered pixel size inside scroll container
  const baseWidth = useMemo(() => {
    if (hasFillSize && fillSize) {
      return Math.max(320, Math.round(fillSize.width * Math.max(1, zoom)));
    }
    if (fitWidth && fitWidth > 160) {
      return Math.max(320, Math.round(fitWidth * zoom));
    }
    if (isNoteSurface) return Math.round(920 * zoom);
    return Math.round(Math.min(1180, Math.max(680, page.width * 0.72)) * zoom);
  }, [hasFillSize, fillSize, fitWidth, isNoteSurface, page.width, zoom]);

  const aspectRatio = page.width > 0 && page.height > 0 ? page.height / page.width : 0.72;
  const displayHeight = useMemo(() => {
    if (hasFillSize && fillSize) {
      return Math.max(240, Math.round(fillSize.height * Math.max(1, zoom)));
    }
    return Math.round(baseWidth * aspectRatio);
  }, [hasFillSize, fillSize, zoom, baseWidth, aspectRatio]);

  // Backing canvas resolution (capped for crispness + RAM safety)
  const canvasPixelWidth = useMemo(() => {
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    return Math.min(2600, Math.max(720, Math.round(baseWidth * dpr)));
  }, [baseWidth]);
  const canvasPixelHeight = useMemo(() => {
    const ratio = baseWidth > 0 ? displayHeight / baseWidth : aspectRatio;
    return Math.max(320, Math.round(canvasPixelWidth * ratio));
  }, [canvasPixelWidth, baseWidth, displayHeight, aspectRatio]);

  // Draw background (PDF/image or paper pattern)
  useEffect(() => {
    const cvs = bgCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    if (page.imageUrl) {
      let cancelled = false;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        ctx.clearRect(0, 0, cvs.width, cvs.height);
        ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
      };
      img.src = page.imageUrl;
      return () => {
        cancelled = true;
      };
    } else {
      drawPaperPattern(ctx, cvs.width, cvs.height, page.pattern, page.bgColor);
    }
  }, [page.imageUrl, page.pattern, page.bgColor, canvasPixelWidth, canvasPixelHeight]);

  // Redraw committed strokes & texts
  useEffect(() => {
    const cvs = inkCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    for (const s of layer.strokes) {
      drawBoardStroke(ctx, s, cvs.width, cvs.height);
    }
    for (const t of layer.texts) {
      drawBoardTextItem(ctx, t, cvs.width, cvs.height);
    }
  }, [layer.strokes, layer.texts, canvasPixelWidth, canvasPixelHeight]);

  // Focus text input automatically
  useEffect(() => {
    if (pendingText && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [pendingText]);

  // Laser animation loop (auto-stops when trail expires)
  const renderLaserFrame = useCallback(() => {
    const cvs = liveCanvasRef.current;
    if (!cvs) {
      laserRafRef.current = null;
      return;
    }
    const ctx = cvs.getContext('2d');
    if (!ctx) {
      laserRafRef.current = null;
      return;
    }

    const now = performance.now();
    const trail = laserTrailRef.current.filter((pt) => now - pt.t < LASER_TTL_MS);
    laserTrailRef.current = trail;

    ctx.clearRect(0, 0, cvs.width, cvs.height);
    if (activeStrokeRef.current) {
      drawBoardStroke(ctx, activeStrokeRef.current, cvs.width, cvs.height);
    }

    if (trail.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1];
        const curr = trail[i];
        const life = Math.max(0, 1 - (now - curr.t) / LASER_TTL_MS);
        ctx.strokeStyle = `rgba(239, 68, 68, ${life * 0.9})`;
        ctx.lineWidth = Math.max(2, (cvs.width / 1200) * (4 + life * 7));
        ctx.beginPath();
        ctx.moveTo(prev.x * cvs.width, prev.y * cvs.height);
        ctx.lineTo(curr.x * cvs.width, curr.y * cvs.height);
        ctx.stroke();
      }
      const head = trail[trail.length - 1];
      const headLife = Math.max(0, 1 - (now - head.t) / LASER_TTL_MS);
      const r = Math.max(5, (cvs.width / 1200) * 10 * headLife);
      ctx.fillStyle = `rgba(239, 68, 68, ${headLife})`;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(head.x * cvs.width, head.y * cvs.height, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${headLife})`;
      ctx.beginPath();
      ctx.arc(head.x * cvs.width, head.y * cvs.height, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (trail.length > 0) {
      laserRafRef.current = window.requestAnimationFrame(renderLaserFrame);
    } else {
      laserRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null) {
        window.cancelAnimationFrame(laserRafRef.current);
      }
    };
  }, []);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): BoardPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const p = e.pointerType === 'pen' && e.pressure > 0 ? Math.min(1, Math.max(0.2, e.pressure)) : 0.6;
    return { x, y, p };
  };

  const commitPendingText = () => {
    if (!pendingText) return;
    const trimmed = pendingText.value.trim();
    if (trimmed) {
      onAddText(layerKey, {
        id: makeId('txt'),
        x: pendingText.x,
        y: pendingText.y,
        text: trimmed,
        color,
        fontSize: Math.max(18, Math.round(strokeSize * 5.2)),
      });
    }
    setPendingText(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'pan') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const pt = getNormalizedPoint(e);

    if (tool === 'text') {
      e.preventDefault();
      if (pendingText) {
        commitPendingText();
        return;
      }
      setPendingText({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      if (laserRafRef.current === null) {
        laserRafRef.current = window.requestAnimationFrame(renderLaserFrame);
      }
      return;
    }

    if (tool === 'eraser') {
      erasedInDragRef.current.clear();
      const hit = [...layer.strokes]
        .reverse()
        .find((s) => hitTestStroke(s, pt.x, pt.y, 0.018));
      if (hit) {
        erasedInDragRef.current.add(hit.id);
        onEraseStroke(layerKey, hit.id);
      }
      return;
    }

    activeStrokeRef.current = {
      id: makeId('str'),
      tool,
      color,
      size: strokeSize,
      dashed,
      points: [pt],
    };

    const cvs = liveCanvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (cvs && ctx) {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      drawBoardStroke(ctx, activeStrokeRef.current, cvs.width, cvs.height);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);

    if (tool === 'laser' && (isDrawingRef.current || e.buttons === 1)) {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      if (laserRafRef.current === null) {
        laserRafRef.current = window.requestAnimationFrame(renderLaserFrame);
      }
      return;
    }

    if (!isDrawingRef.current) return;
    e.preventDefault();

    if (tool === 'eraser') {
      const hit = [...layer.strokes]
        .reverse()
        .find((s) => !erasedInDragRef.current.has(s.id) && hitTestStroke(s, pt.x, pt.y, 0.02));
      if (hit) {
        erasedInDragRef.current.add(hit.id);
        onEraseStroke(layerKey, hit.id);
      }
      return;
    }

    const active = activeStrokeRef.current;
    if (!active) return;

    if (active.tool === 'pen' || active.tool === 'highlighter') {
      const last = active.points[active.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 0.002) {
        active.points.push(pt);
      }
    } else {
      active.points = [active.points[0], pt];
    }

    const cvs = liveCanvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (cvs && ctx) {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      drawBoardStroke(ctx, active, cvs.width, cvs.height);
    }
  };

  const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    isDrawingRef.current = false;
    erasedInDragRef.current.clear();

    const active = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (active) {
      onCommitStroke(layerKey, active);
    }

    const cvs = liveCanvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (cvs && ctx && laserTrailRef.current.length === 0) {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
    }
  };

  const customCursor = useMemo(() => buildToolCursor(tool, color), [tool, color]);

  return (
    <div
      ref={wrapperRef}
      className={cn(
        'relative overflow-hidden select-none shrink-0',
        hasFillSize
          ? 'w-full h-full'
          : fullBleed
            ? 'mx-auto my-auto'
            : 'mx-auto rounded-xl shadow-lg border border-slate-300/80 dark:border-slate-700'
      )}
      style={{
        width: `${baseWidth}px`,
        height: `${displayHeight}px`,
        backgroundColor: !page.imageUrl
          ? page.bgColor || (page.pattern === 'darkboard' ? '#153129' : '#ffffff')
          : '#ffffff',
      }}
    >
      {badgeLabel && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded bg-slate-900/70 text-white text-[11px] font-semibold backdrop-blur-xs">
          {badgeLabel}
        </div>
      )}

      <canvas
        ref={bgCanvasRef}
        width={canvasPixelWidth}
        height={canvasPixelHeight}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <canvas
        ref={inkCanvasRef}
        width={canvasPixelWidth}
        height={canvasPixelHeight}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <canvas
        ref={liveCanvasRef}
        width={canvasPixelWidth}
        height={canvasPixelHeight}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onPointerLeave={() => {
          if (isDrawingRef.current && tool !== 'laser') finishStroke();
        }}
        className={cn(
          'absolute inset-0 w-full h-full z-10',
          tool === 'pan'
            ? 'pointer-events-none cursor-grab active:cursor-grabbing'
            : 'pointer-events-auto touch-none'
        )}
        style={tool === 'pan' ? undefined : { cursor: customCursor }}
      />

      {/* Quick delete handles for existing text notes when using Pan or Eraser */}
      {(tool === 'pan' || tool === 'eraser') &&
        layer.texts.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              onDeleteText(layerKey, item.id);
            }}
            title="Xóa ghi chú chữ này"
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-md hover:bg-rose-700 cursor-pointer"
            style={{
              left: `${Math.min(97, Math.max(3, item.x * 100))}%`,
              top: `${Math.min(96, Math.max(3, item.y * 100))}%`,
            }}
          >
            <X className="w-3 h-3" />
          </button>
        ))}

      {/* Inline floating text input for Text tool */}
      {pendingText && (
        <div
          className="absolute z-30 bg-white/95 dark:bg-slate-900/95 border-2 border-blue-500 rounded-lg shadow-xl p-1.5 min-w-[200px]"
          style={{
            left: `${Math.min(72, Math.max(2, pendingText.x * 100))}%`,
            top: `${Math.min(82, Math.max(2, pendingText.y * 100))}%`,
          }}
        >
          <textarea
            ref={textInputRef}
            rows={2}
            value={pendingText.value}
            onChange={(e) => setPendingText({ ...pendingText, value: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setPendingText(null);
              } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
                e.preventDefault();
                commitPendingText();
              }
            }}
            placeholder="Nhập ghi chú giảng bài… (Enter để lưu)"
            className="w-full resize bg-transparent text-sm font-semibold focus:outline-none min-w-[190px]"
            style={{ color: color === '#ffffff' ? '#0f172a' : color }}
          />
          <div className="flex items-center justify-end gap-1.5 mt-1">
            <button
              type="button"
              onClick={() => setPendingText(null)}
              className="px-2 py-0.5 rounded text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={commitPendingText}
              className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            >
              Đặt chữ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export function TeachingBoardWorkspace() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const [singlePaneRef, singlePaneSize] = useMeasuredBox();
  const [primaryPaneRef, primaryPaneSize] = useMeasuredBox();
  const [notePaneRef, notePaneSize] = useMeasuredBox();

  const [pages, setPages] = useState<BoardPage[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [layersMap, setLayersMap] = useState<Record<string, BoardLayerState>>({});
  const [lastEditedLayerKey, setLastEditedLayerKey] = useState<string | null>(null);

  const [tool, setTool] = useState<BoardTool>('pen');
  const [color, setColor] = useState<string>('#dc2626');
  const [strokeSize, setStrokeSize] = useState<number>(4.5);
  const [dashed, setDashed] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [splitLayout, setSplitLayout] = useState<SplitLayout>('single');
  const [verticalSplitPct, setVerticalSplitPct] = useState<number>(50);
  const [horizontalSplitPct, setHorizontalSplitPct] = useState<number>(50);
  const [isResizingSplit, setIsResizingSplit] = useState<boolean>(false);
  const [notePattern, setNotePattern] = useState<PaperPattern>('dotted');
  const [boardBgColor, setBoardBgColor] = useState<string>('#ffffff');
  const [showThumbnails, setShowThumbnails] = useState<boolean>(false);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState<boolean>(false);
  const [isLivePanelOpen, setIsLivePanelOpen] = useState<boolean>(() => {
    try {
      return Boolean(sessionStorage.getItem('eduplan_pending_live_qr_title_v1'));
    } catch {
      return false;
    }
  });
  const [liveStatus, setLiveStatus] = useState<{
    active: boolean;
    code?: string;
    participantCount: number;
    submissionCount: number;
  }>({ active: false, participantCount: 0, submissionCount: 0 });
  const [isToolbarHidden, setIsToolbarHidden] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isViewportFullscreen, setIsViewportFullscreen] = useState<boolean>(false);
  const isFullScreenActive = isFullscreen || isViewportFullscreen;
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  const showToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4200);
  }, []);

  const currentPage = pages[activeIndex] || null;
  const activeLayerKey = currentPage?.id || '__empty__';
  const noteLayerKey = currentPage ? `${currentPage.id}__note` : '__empty_note__';
  const currentLayer = layersMap[activeLayerKey] || createEmptyLayer();
  const noteLayer = layersMap[noteLayerKey] || createEmptyLayer();

  // Keep Undo/Redo synchronized with whichever board (PDF or scratchpad) was edited most recently
  const targetHistoryKey =
    splitLayout !== 'single' && lastEditedLayerKey === noteLayerKey
      ? noteLayerKey
      : activeLayerKey;
  const targetHistoryLayer = layersMap[targetHistoryKey] || createEmptyLayer();

  useEffect(() => {
    setLastEditedLayerKey(activeLayerKey);
  }, [activeLayerKey]);

  const effectiveBoardBg =
    currentPage?.kind === 'blank' && currentPage.bgColor ? currentPage.bgColor : boardBgColor;

  const notePage: BoardPage = useMemo(
    () => ({
      id: noteLayerKey,
      title: 'Bảng nháp ghi chú giảng bài',
      kind: 'blank',
      width: Math.max(800, notePaneSize.width || 1200),
      height: Math.max(500, notePaneSize.height || (splitLayout === 'horizontal' ? 600 : 900)),
      pattern: notePattern,
      bgColor: boardBgColor,
    }),
    [noteLayerKey, notePattern, boardBgColor, splitLayout, notePaneSize.width, notePaneSize.height]
  );

  const isBoardDark =
    (currentPage?.kind === 'blank' &&
      (isDarkHexColor(currentPage.bgColor) ||
        (!currentPage.bgColor && currentPage.pattern === 'darkboard'))) ||
    (splitLayout !== 'single' && isDarkHexColor(boardBgColor));

  const palette = isBoardDark ? DEFAULT_DARK_COLORS : DEFAULT_LIGHT_COLORS;

  const activeSplitPct = splitLayout === 'vertical' ? verticalSplitPct : horizontalSplitPct;

  const updateSplitFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (splitLayout === 'vertical') {
        if (rect.width <= 0) return;
        const pct = ((clientX - rect.left) / rect.width) * 100;
        setVerticalSplitPct(Math.max(20, Math.min(80, Math.round(pct * 10) / 10)));
      } else if (splitLayout === 'horizontal') {
        if (rect.height <= 0) return;
        const pct = ((clientY - rect.top) / rect.height) * 100;
        setHorizontalSplitPct(Math.max(20, Math.min(80, Math.round(pct * 10) / 10)));
      }
    },
    [splitLayout]
  );

  const handleSplitPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsResizingSplit(true);
      updateSplitFromPointer(e.clientX, e.clientY);
    },
    [updateSplitFromPointer]
  );

  const handleSplitPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isResizingSplit) return;
      e.preventDefault();
      updateSplitFromPointer(e.clientX, e.clientY);
    },
    [isResizingSplit, updateSplitFromPointer]
  );

  const handleSplitPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsResizingSplit(false);
  }, []);

  const handleResetSplitRatio = useCallback(() => {
    if (splitLayout === 'vertical') setVerticalSplitPct(50);
    else if (splitLayout === 'horizontal') setHorizontalSplitPct(50);
  }, [splitLayout]);

  const pushSnapshot = useCallback(
    (
      prevLayer: BoardLayerState,
      nextStrokes: BoardStroke[],
      nextTexts: BoardTextItem[]
    ): BoardLayerState => ({
      strokes: nextStrokes,
      texts: nextTexts,
      undoStack: [
        ...prevLayer.undoStack.slice(-(MAX_UNDO_STEPS - 1)),
        { strokes: prevLayer.strokes, texts: prevLayer.texts },
      ],
      redoStack: [],
    }),
    []
  );

  const handleCommitStroke = useCallback(
    (key: string, stroke: BoardStroke) => {
      setLastEditedLayerKey(key);
      setLayersMap((prev) => {
        const existing = prev[key] || createEmptyLayer();
        return {
          ...prev,
          [key]: pushSnapshot(existing, [...existing.strokes, stroke], existing.texts),
        };
      });
    },
    [pushSnapshot]
  );

  const handleEraseStroke = useCallback(
    (key: string, strokeId: string) => {
      setLastEditedLayerKey(key);
      setLayersMap((prev) => {
        const existing = prev[key];
        if (!existing) return prev;
        const filtered = existing.strokes.filter((s) => s.id !== strokeId);
        if (filtered.length === existing.strokes.length) return prev;
        return {
          ...prev,
          [key]: pushSnapshot(existing, filtered, existing.texts),
        };
      });
    },
    [pushSnapshot]
  );

  const handleAddText = useCallback(
    (key: string, item: BoardTextItem) => {
      setLastEditedLayerKey(key);
      setLayersMap((prev) => {
        const existing = prev[key] || createEmptyLayer();
        return {
          ...prev,
          [key]: pushSnapshot(existing, existing.strokes, [...existing.texts, item]),
        };
      });
    },
    [pushSnapshot]
  );

  const handleDeleteText = useCallback(
    (key: string, textId: string) => {
      setLastEditedLayerKey(key);
      setLayersMap((prev) => {
        const existing = prev[key];
        if (!existing) return prev;
        const filtered = existing.texts.filter((t) => t.id !== textId);
        if (filtered.length === existing.texts.length) return prev;
        return {
          ...prev,
          [key]: pushSnapshot(existing, existing.strokes, filtered),
        };
      });
    },
    [pushSnapshot]
  );

  const handleUndo = useCallback(() => {
    setLayersMap((prev) => {
      const existing = prev[targetHistoryKey];
      if (!existing || existing.undoStack.length === 0) return prev;
      const last = existing.undoStack[existing.undoStack.length - 1];
      return {
        ...prev,
        [targetHistoryKey]: {
          strokes: last.strokes,
          texts: last.texts,
          undoStack: existing.undoStack.slice(0, -1),
          redoStack: [...existing.redoStack, { strokes: existing.strokes, texts: existing.texts }],
        },
      };
    });
  }, [targetHistoryKey]);

  const handleRedo = useCallback(() => {
    setLayersMap((prev) => {
      const existing = prev[targetHistoryKey];
      if (!existing || existing.redoStack.length === 0) return prev;
      const next = existing.redoStack[existing.redoStack.length - 1];
      return {
        ...prev,
        [targetHistoryKey]: {
          strokes: next.strokes,
          texts: next.texts,
          undoStack: [...existing.undoStack, { strokes: existing.strokes, texts: existing.texts }],
          redoStack: existing.redoStack.slice(0, -1),
        },
      };
    });
  }, [targetHistoryKey]);

  const handleClearCurrentPage = useCallback(() => {
    if (!currentPage) return;
    setLayersMap((prev) => {
      const existing = prev[activeLayerKey];
      if (!existing || (existing.strokes.length === 0 && existing.texts.length === 0)) return prev;
      return {
        ...prev,
        [activeLayerKey]: pushSnapshot(existing, [], []),
      };
    });
    showToast('info', 'Đã xóa toàn bộ nét viết trên trang hiện tại (có thể Hoàn tác Ctrl+Z).');
  }, [currentPage, activeLayerKey, pushSnapshot, showToast]);

  const handleClearNoteBoard = useCallback(() => {
    setLayersMap((prev) => {
      const existing = prev[noteLayerKey];
      if (!existing || (existing.strokes.length === 0 && existing.texts.length === 0)) return prev;
      return {
        ...prev,
        [noteLayerKey]: pushSnapshot(existing, [], []),
      };
    });
  }, [noteLayerKey, pushSnapshot]);

  const appendPages = useCallback((newPages: BoardPage[]) => {
    if (newPages.length === 0) return;
    setPages((prev) => {
      const next = [...prev, ...newPages];
      setActiveIndex(prev.length);
      return next;
    });
  }, []);

  const handleInsertStudentPhoto = useCallback(
    async (dataUrl: string, studentName: string, caption?: string) => {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const title = caption
          ? `Bài của ${studentName} — ${caption}`
          : `Bài làm của ${studentName}`;
        const page = await loadImageBlobAsBoardPage(blob, title);
        appendPages([page]);
        showToast('success', `Đã chèn ảnh bài làm của ${studentName} vào bảng viết để chấm!`);
      } catch (err: any) {
        showToast('error', err?.message || 'Không chèn được ảnh bài làm vào bảng.');
      }
    },
    [appendPages, showToast]
  );

  const handleInsertCroppedItem = useCallback(
    async (item: CroppedImagePayload) => {
      try {
        const res = await fetch(item.dataUrl);
        const blob = await res.blob();
        const page = await loadImageBlobAsBoardPage(blob, item.title || 'Ảnh cắt nhanh');
        appendPages([page]);
        showToast('success', 'Đã dán ảnh cắt vào bảng viết — sẵn sàng viết/chữa bài!');
      } catch (err: any) {
        showToast('error', err?.message || 'Không chèn được ảnh cắt vào bảng.');
      }
    },
    [appendPages, showToast]
  );

  // Drain any cropped images queued from another tab or sent live via global crop modal
  useEffect(() => {
    const queued = consumePendingBoardCrops();
    if (queued.length > 0) {
      void (async () => {
        for (const item of queued) {
          await handleInsertCroppedItem(item);
        }
      })();
    }

    const onInsertCrop = () => {
      const pending = consumePendingBoardCrops();
      if (pending.length > 0) {
        void (async () => {
          for (const item of pending) {
            await handleInsertCroppedItem(item);
          }
        })();
      }
    };
    window.addEventListener('teaching-board-insert-crop', onInsertCrop);
    return () => window.removeEventListener('teaching-board-insert-crop', onInsertCrop);
  }, [handleInsertCroppedItem]);

  const handleCropCurrentPage = useCallback(async () => {
    if (!currentPage) {
      window.dispatchEvent(new CustomEvent('open-quick-crop', { detail: { imageUrl: null } }));
      return;
    }
    try {
      const cvs = await renderPageToFlattenedCanvas(currentPage, layersMap[currentPage.id]);
      const dataUrl = cvs.toDataURL('image/png');
      cvs.width = 0;
      cvs.height = 0;
      window.dispatchEvent(
        new CustomEvent('open-quick-crop', {
          detail: { imageUrl: dataUrl, title: currentPage.title || `Trang ${activeIndex + 1}` },
        })
      );
    } catch {
      window.dispatchEvent(new CustomEvent('open-quick-crop', { detail: { imageUrl: null } }));
    }
  }, [currentPage, layersMap, activeIndex]);

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList || []);
      if (files.length === 0) return;

      setIsLoadingFiles(true);
      const added: BoardPage[] = [];
      let failed = 0;

      try {
        for (const f of files) {
          const lower = (f.name || '').toLowerCase();
          const mime = (f.type || '').toLowerCase();
          try {
            if (lower.endsWith('.pdf') || mime === 'application/pdf') {
              setLoadingText(`Đang đọc file PDF: ${f.name}…`);
              const pdfPages = await loadPdfFileAsBoardPages(f, (curr, total) => {
                setLoadingText(`Đang chuyển trang PDF (${curr}/${total}): ${f.name}…`);
              });
              added.push(...pdfPages);
            } else if (
              lower.endsWith('.pptx') ||
              lower.endsWith('.ppt') ||
              mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
              mime === 'application/vnd.ms-powerpoint'
            ) {
              setLoadingText(`Đang chuẩn bị trình chiếu PowerPoint: ${f.name}…`);
              const { loadPptxFileAsBoardPages } = await import('./boardPptLoader');
              const pptPages = await loadPptxFileAsBoardPages(f, (curr, total) => {
                setLoadingText(`Đang dựng slide PowerPoint (${curr}/${total}): ${f.name}…`);
              });
              added.push(...pptPages);
            } else if (
              mime.startsWith('image/') ||
              /\.(png|jpe?g|webp|bmp|gif)$/i.test(lower)
            ) {
              setLoadingText(`Đang tải ảnh: ${f.name}…`);
              const imgPage = await loadImageBlobAsBoardPage(f);
              added.push(imgPage);
            } else {
              failed++;
            }
          } catch (err: any) {
            failed++;
            showToast('error', `Không đọc được "${f.name}": ${err?.message || 'Lỗi file.'}`);
          }
        }

        if (added.length > 0) {
          appendPages(added);
          const hasPpt = added.some((p) => p.kind === 'ppt');
          showToast(
            'success',
            hasPpt
              ? `Đã tải ${added.length} trang trình chiếu — dùng mũi tên Trái/Phải hoặc Space để chuyển slide mượt mà!`
              : `Đã thêm ${added.length} trang sẵn sàng viết giảng bài!`
          );
        } else if (failed > 0) {
          showToast('error', 'Vui lòng chọn file PDF, PowerPoint (.pptx) hoặc ảnh (.png, .jpg, .webp).');
        }
      } finally {
        setIsLoadingFiles(false);
        setLoadingText('');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [appendPages, showToast]
  );

  // Explicit "Dán ảnh" button via Clipboard API with friendly fallback
  const handleClipboardButton = useCallback(async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
        showToast('info', 'Hãy nhấn tổ hợp phím Ctrl + V (hoặc Cmd + V) để dán ảnh trực tiếp.');
        return;
      }
      const items = await navigator.clipboard.read();
      const added: BoardPage[] = [];
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          added.push(await loadImageBlobAsBoardPage(blob));
        }
      }
      if (added.length > 0) {
        appendPages(added);
        showToast('success', `Đã dán ${added.length} ảnh lên bảng giảng bài!`);
      } else {
        showToast('info', 'Chưa có ảnh trong bộ nhớ tạm. Hãy copy/chụp ảnh trước rồi nhấn Ctrl + V.');
      }
    } catch {
      showToast('info', 'Trình duyệt chặn đọc nhanh bộ nhớ tạm — thầy/cô hãy nhấn Ctrl + V trực tiếp nhé!');
    }
  }, [appendPages, showToast]);

  // Global Ctrl+V paste handler for images
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const items = Array.from(e.clipboardData?.items || []);
      const imageItems = items.filter((item) => item.type.startsWith('image/'));
      if (imageItems.length === 0) return;

      e.preventDefault();
      setIsLoadingFiles(true);
      setLoadingText('Đang dán ảnh vào bảng giảng bài…');
      try {
        const added: BoardPage[] = [];
        for (const item of imageItems) {
          const blob = item.getAsFile();
          if (blob) {
            added.push(await loadImageBlobAsBoardPage(blob));
          }
        }
        if (added.length > 0) {
          appendPages(added);
          showToast('success', `Đã dán ${added.length} ảnh — sẵn sàng viết giảng bài!`);
        }
      } catch (err: any) {
        showToast('error', err?.message || 'Không thể dán ảnh này.');
      } finally {
        setIsLoadingFiles(false);
        setLoadingText('');
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [appendPages, showToast]);

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isViewportFullscreen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsViewportFullscreen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isViewportFullscreen]);

  const toggleFullscreen = async () => {
    if (isViewportFullscreen) {
      setIsViewportFullscreen(false);
      return;
    }
    try {
      if (!document.fullscreenElement && rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else {
        setIsViewportFullscreen(true);
      }
    } catch {
      // Fallback to full-viewport overlay inside iframe environments
      setIsViewportFullscreen(true);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'v':
          setTool('pan');
          break;
        case 'p':
          setTool('pen');
          break;
        case 'h':
          setTool('highlighter');
          break;
        case 'l':
          setTool('line');
          break;
        case 'a':
          setTool('arrow');
          break;
        case 'r':
          setTool('rect');
          break;
        case 'o':
          setTool('ellipse');
          break;
        case 't':
          setTool('text');
          break;
        case 'e':
          setTool('eraser');
          break;
        case 'k':
          setTool('laser');
          break;
        case 'd':
          setDashed((prev) => !prev);
          break;
        case 'arrowleft':
        case 'pageup':
          if (pages.length > 1) {
            e.preventDefault();
            setActiveIndex((i) => Math.max(0, i - 1));
          }
          break;
        case 'arrowright':
        case 'pagedown':
          if (pages.length > 1) {
            e.preventDefault();
            setActiveIndex((i) => Math.min(pages.length - 1, i + 1));
          }
          break;
        case ' ':
          if (tool === 'pan' && pages.length > 1) {
            e.preventDefault();
            setActiveIndex((i) =>
              e.shiftKey ? Math.max(0, i - 1) : Math.min(pages.length - 1, i + 1)
            );
          }
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, pages.length, tool]);

  const handleAddBlankPage = (pattern: PaperPattern = notePattern) => {
    const pageBg = pattern === 'darkboard' && !isDarkHexColor(boardBgColor) ? '#153129' : boardBgColor;
    const page = createBlankBoardPage(
      pattern,
      `Trang bảng viết #${pages.filter((p) => p.kind === 'blank').length + 1}`,
      pageBg
    );
    appendPages([page]);
    if (isDarkHexColor(pageBg) && isDarkHexColor(color)) {
      setColor('#facc15');
    }
  };

  const handleChangeBoardBgColor = (nextHex: string) => {
    setBoardBgColor(nextHex);
    if (currentPage && currentPage.kind === 'blank') {
      setPages((prev) =>
        prev.map((p, idx) => (idx === activeIndex ? { ...p, bgColor: nextHex } : p))
      );
    }
    const dark = isDarkHexColor(nextHex);
    if (dark && isDarkHexColor(color)) {
      setColor('#facc15');
    } else if (!dark && color === '#ffffff') {
      setColor('#0f172a');
    }
  };

  const handleChangeBlankPattern = (nextPattern: PaperPattern) => {
    setNotePattern(nextPattern);
    const shouldSwitchToDarkBg = nextPattern === 'darkboard' && !isDarkHexColor(boardBgColor);
    const nextBg = shouldSwitchToDarkBg ? '#153129' : boardBgColor;
    if (shouldSwitchToDarkBg) {
      setBoardBgColor(nextBg);
    }
    if (currentPage && currentPage.kind === 'blank') {
      setPages((prev) =>
        prev.map((p, idx) =>
          idx === activeIndex
            ? { ...p, pattern: nextPattern, bgColor: shouldSwitchToDarkBg ? nextBg : p.bgColor }
            : p
        )
      );
    }
    if (shouldSwitchToDarkBg && isDarkHexColor(color)) {
      setColor('#facc15');
    }
  };

  const handleRemoveCurrentPage = () => {
    if (!currentPage) return;
    const removedId = currentPage.id;
    setPages((prev) => prev.filter((_, i) => i !== activeIndex));
    setLayersMap((prev) => {
      const next = { ...prev };
      delete next[removedId];
      delete next[`${removedId}__note`];
      return next;
    });
    setActiveIndex((prev) => Math.max(0, Math.min(prev, pages.length - 2)));
  };

  const handleExportPng = async () => {
    if (!currentPage) return;
    setIsExporting(true);
    try {
      await exportBoardPageAsPng(currentPage, layersMap[currentPage.id], activeIndex + 1);
      showToast('success', `Đã tải ảnh PNG trang ${activeIndex + 1} (kèm nét giảng bài)!`);
    } catch (err: any) {
      showToast('error', err?.message || 'Lỗi xuất ảnh PNG.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    if (pages.length === 0) return;
    setIsExporting(true);
    try {
      await exportAllBoardPagesAsPdf(
        pages,
        layersMap,
        'BaiGiang_DaGhiChu.pdf',
        (curr, total) => setLoadingText(`Đang xuất PDF (${curr}/${total})…`)
      );
      showToast('success', `Đã tải file PDF gồm ${pages.length} trang kèm nét giảng bài!`);
    } catch (err: any) {
      showToast('error', err?.message || 'Lỗi xuất file PDF.');
    } finally {
      setIsExporting(false);
      setLoadingText('');
    }
  };

  const toolButtons: Array<{
    id: BoardTool;
    label: string;
    shortcut: string;
    icon: typeof PenTool;
  }> = [
    { id: 'pan', label: 'Chọn / Cuộn', shortcut: 'V', icon: Hand },
    { id: 'pen', label: 'Bút viết', shortcut: 'P', icon: PenTool },
    { id: 'highlighter', label: 'Dạ quang', shortcut: 'H', icon: Highlighter },
    { id: 'line', label: 'Đường thẳng', shortcut: 'L', icon: Minus },
    { id: 'arrow', label: 'Mũi tên', shortcut: 'A', icon: ArrowUpRight },
    { id: 'rect', label: 'Chữ nhật', shortcut: 'R', icon: Square },
    { id: 'ellipse', label: 'Hình elip', shortcut: 'O', icon: Circle },
    { id: 'text', label: 'Gõ chữ', shortcut: 'T', icon: Type },
    { id: 'eraser', label: 'Tẩy nét', shortcut: 'E', icon: Eraser },
    { id: 'laser', label: 'Bút Laser', shortcut: 'K', icon: Sparkles },
  ];

  return (
    <div
      ref={rootRef}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          handleFilesSelected(e.dataTransfer.files);
        }
      }}
      className={cn(
        'flex flex-col bg-slate-100 dark:bg-slate-950 overflow-hidden',
        isViewportFullscreen
          ? 'fixed inset-0 z-[80] w-screen h-screen'
          : 'h-full w-full relative'
      )}
    >
      {/* Hidden native file input */}
      <input
        id="teaching-board-file-input"
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.ppt,.pptx,image/*,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint"
        className="sr-only"
        onChange={(e) => e.target.files && handleFilesSelected(e.target.files)}
      />

      {/* Toast */}
      {toast && (
        <div
          className={cn(
            'fixed bottom-5 right-5 z-50 max-w-md px-4 py-2.5 rounded-xl shadow-xl border flex items-center gap-2 text-xs sm:text-sm font-semibold',
            toast.type === 'success' && 'bg-emerald-600 text-white border-emerald-500',
            toast.type === 'error' && 'bg-rose-600 text-white border-rose-500',
            toast.type === 'info' && 'bg-slate-900 text-white border-slate-700'
          )}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-40 bg-blue-600/20 backdrop-blur-xs border-4 border-dashed border-blue-500 flex items-center justify-center pointer-events-none">
          <div className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 shadow-xl text-blue-700 dark:text-sky-300 font-bold text-base flex items-center gap-3">
            <Upload className="w-6 h-6" />
            Thả file PDF, PowerPoint (.pptx) hoặc ảnh vào đây để giảng bài
          </div>
        </div>
      )}

      {/* Top Studio Control Bar */}
      {!isToolbarHidden ? (
        <div className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xs z-20">
          {/* Left: File actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <label
              htmlFor="teaching-board-file-input"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer whitespace-nowrap"
              title="Tải lên file PDF, PowerPoint (.pptx) hoặc ảnh bài tập"
            >
              <Upload className="w-3.5 h-3.5" />
              Mở PDF / PPT / Ảnh
            </label>

            <button
              type="button"
              onClick={handleClipboardButton}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              title="Dán ảnh trực tiếp từ bộ nhớ tạm (hoặc nhấn Ctrl + V)"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Dán ảnh (Ctrl+V)
            </button>

            <button
              type="button"
              onClick={handleCropCurrentPage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              title={
                currentPage
                  ? 'Cắt nhanh một vùng từ slide / trang PDF hiện tại để dán ngay (Alt + C)'
                  : 'Mở công cụ cắt ảnh từ màn hình, clipboard hoặc file máy tính (Alt + C)'
              }
            >
              <Scissors className="w-3.5 h-3.5" />
              {currentPage ? 'Cắt trang này' : 'Cắt ảnh'}
            </button>

            <button
              type="button"
              onClick={() => handleAddBlankPage(notePattern)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
              title="Thêm 1 trang giấy trắng / dòng chấm để giảng bài"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              Trang trắng
            </button>
          </div>

          {/* Center: Page nav & split mode */}
          {pages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                <button
                  type="button"
                  disabled={activeIndex <= 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="p-1 rounded-md text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                  title="Trang trước (Mũi tên trái)"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100">
                  {activeIndex + 1} / {pages.length}
                </span>
                <button
                  type="button"
                  disabled={activeIndex >= pages.length - 1}
                  onClick={() => setActiveIndex((i) => Math.min(pages.length - 1, i + 1))}
                  className="p-1 rounded-md text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                  title="Trang sau (Mũi tên phải)"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowThumbnails((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap',
                  showThumbnails
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 text-blue-700 dark:text-sky-300'
                    : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                )}
                title="Hiện/Ẩn danh sách trang"
              >
                <Layers className="w-3.5 h-3.5" />
                Trang
              </button>

              {currentPage?.speakerNotes && (
                <button
                  type="button"
                  onClick={() => setShowSpeakerNotes((v) => !v)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap',
                    showSpeakerNotes
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 text-amber-700 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  )}
                  title="Hiện/Ẩn ghi chú thuyết trình của slide PowerPoint"
                >
                  <StickyNote className="w-3.5 h-3.5" />
                  Ghi chú
                </button>
              )}

              {/* Split mode switcher */}
              <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => setSplitLayout('single')}
                  className={cn(
                    'px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer',
                    splitLayout === 'single'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  )}
                  title="Chỉ hiển thị bài gốc"
                >
                  Toàn màn
                </button>
                <button
                  type="button"
                  onClick={() => setSplitLayout('vertical')}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer',
                    splitLayout === 'vertical'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  )}
                  title="Chia đôi dọc: Trái bài gốc — Phải bảng nháp"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  Dọc
                </button>
                <button
                  type="button"
                  onClick={() => setSplitLayout('horizontal')}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer',
                    splitLayout === 'horizontal'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  )}
                  title="Chia đôi ngang: Trên bài gốc — Dưới bảng nháp"
                >
                  <Rows2 className="w-3.5 h-3.5" />
                  Ngang
                </button>
              </div>
            </div>
          )}

          {/* Right: Zoom, Export, Fullscreen */}
          <div className="flex flex-wrap items-center gap-1.5">
            {pages.length > 0 && (
              <>
                <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-0.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                    className="p-1 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="px-2 text-[11px] font-bold tabular-nums text-slate-800 dark:text-slate-100 cursor-pointer"
                    title="Đặt lại 100%"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                    className="p-1 rounded text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                    title="Phóng to"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportPng}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-sky-300 hover:bg-blue-50 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  title="Tải ảnh PNG trang hiện tại kèm nét viết"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  PNG
                </button>
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  title="Xuất toàn bộ các trang ra file PDF kèm nét giảng bài"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Xuất PDF
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsLivePanelOpen((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap transition',
                liveStatus.active
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-500 text-white shadow-sm'
                  : 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-sky-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
              )}
              title="Mở mã QR & mã lớp học tương tác trực tiếp (Đám mây từ, Trắc nghiệm, Đúng/Sai, TLN, Chụp ảnh vở)"
            >
              <QrCode className="w-3.5 h-3.5" />
              {liveStatus.active ? (
                <span>
                  Lớp {liveStatus.code} ({liveStatus.participantCount})
                </span>
              ) : (
                <span>Tương tác QR</span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              title={isFullScreenActive ? 'Thoát toàn màn hình' : 'Chiếu toàn màn hình'}
            >
              {isFullScreenActive ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsToolbarHidden(true)}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Ẩn thanh công cụ để trình chiếu thoáng hơn"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsToolbarHidden(false)}
          className="fixed top-3 right-3 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/90 text-white text-xs font-bold shadow-lg cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          Hiện công cụ
        </button>
      )}

      {/* Secondary Drawing Tool Ribbon */}
      {pages.length > 0 && !isToolbarHidden && (
        <div className="shrink-0 bg-slate-50/95 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 z-20">
          {/* Tools */}
          <div className="flex flex-wrap items-center gap-1">
            {toolButtons.map((btn) => {
              const Icon = btn.icon;
              const active = tool === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setTool(btn.id)}
                  title={`${btn.label} (${btn.shortcut})`}
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border whitespace-nowrap',
                    active
                      ? btn.id === 'laser'
                        ? 'bg-rose-600 text-white border-rose-700'
                        : 'bg-blue-600 text-white border-blue-700'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">{btn.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setDashed((v) => !v)}
              title="Nét đứt hình học (D)"
              className={cn(
                'px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap',
                dashed
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-sky-500 dark:border-sky-400'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              )}
            >
              - - Nét đứt
            </button>
          </div>

          {/* Colors + Sizes + Pattern + History */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Colors */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
              {palette.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setColor(c.hex);
                    if (tool === 'pan' || tool === 'eraser') setTool('pen');
                  }}
                  title={c.label}
                  className={cn(
                    'w-5 h-5 rounded-full cursor-pointer border transition-transform',
                    color === c.hex
                      ? 'scale-115 ring-2 ring-blue-500 ring-offset-1 border-white'
                      : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                  )}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            {/* Sizes */}
            <div className="inline-flex items-center gap-0.5 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              {STROKE_SIZES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setStrokeSize(s.value)}
                  title={`Cỡ nét: ${s.label}`}
                  className={cn(
                    'px-2 py-1 rounded text-[11px] font-semibold cursor-pointer',
                    strokeSize === s.value
                      ? 'bg-slate-900 text-white dark:bg-sky-500'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Background pattern + customizable board color when on blank page or split screen */}
            {(currentPage?.kind === 'blank' || splitLayout !== 'single') && (
              <div className="inline-flex items-center gap-1.5 flex-wrap">
                <select
                  value={currentPage?.kind === 'blank' ? currentPage.pattern : notePattern}
                  onChange={(e) => handleChangeBlankPattern(e.target.value as PaperPattern)}
                  className="text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-2 py-1.5 cursor-pointer"
                  title="Chọn kiểu dòng kẻ nền bảng"
                >
                  {PAPER_PATTERNS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>

                <div
                  className="inline-flex items-center gap-1 bg-white dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700"
                  title="Chọn màu nền bảng viết"
                >
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-0.5 whitespace-nowrap">
                    Màu bảng
                  </span>
                  {BOARD_BG_PRESETS.map((bg) => {
                    const activeBg = effectiveBoardBg.toLowerCase() === bg.hex.toLowerCase();
                    return (
                      <button
                        key={bg.hex}
                        type="button"
                        onClick={() => handleChangeBoardBgColor(bg.hex)}
                        title={bg.label}
                        className={cn(
                          'w-4 h-4 rounded-sm cursor-pointer border transition-transform',
                          activeBg
                            ? 'scale-115 ring-2 ring-blue-500 ring-offset-1 border-blue-600'
                            : 'border-slate-300 dark:border-slate-600 hover:scale-110'
                        )}
                        style={{ backgroundColor: bg.hex }}
                      />
                    );
                  })}
                  <label
                    className="relative w-5 h-4 rounded-sm border border-slate-300 dark:border-slate-600 overflow-hidden cursor-pointer flex items-center justify-center bg-gradient-to-tr from-rose-400 via-amber-300 to-sky-400"
                    title="Tùy chọn màu bảng bất kỳ"
                  >
                    <input
                      type="color"
                      value={effectiveBoardBg}
                      onChange={(e) => handleChangeBoardBgColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      aria-label="Chọn màu bảng tùy chỉnh"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Undo / Redo / Clear */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={targetHistoryLayer.undoStack.length === 0}
                onClick={handleUndo}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                title="Hoàn tác (Ctrl + Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={targetHistoryLayer.redoStack.length === 0}
                onClick={handleRedo}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                title="Làm lại (Ctrl + Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={currentLayer.strokes.length === 0 && currentLayer.texts.length === 0}
                onClick={handleClearCurrentPage}
                className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 disabled:opacity-35 cursor-pointer"
                title="Xóa toàn bộ nét viết trên trang đang chọn"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Canvas Stage */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Loading overlay */}
        {(isLoadingFiles || (isExporting && loadingText)) && (
          <div className="absolute inset-0 z-30 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center">
            <div className="px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl flex items-center gap-3 text-slate-800 dark:text-slate-100 text-sm font-semibold">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>{loadingText || 'Đang xử lý…'}</span>
            </div>
          </div>
        )}

        {/* Collapsible Page Thumbnail Sidebar */}
        {showThumbnails && pages.length > 0 && (
          <aside className="w-44 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-2.5 space-y-2">
            <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Danh sách ({pages.length})
              </span>
              {pages.length > 0 && (
                <button
                  type="button"
                  onClick={handleRemoveCurrentPage}
                  className="text-[11px] text-rose-600 hover:underline font-medium cursor-pointer"
                  title="Xóa trang đang chọn"
                >
                  Xóa trang
                </button>
              )}
            </div>
            {pages.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  'w-full rounded-lg border overflow-hidden text-left transition-all cursor-pointer p-1',
                  idx === activeIndex
                    ? 'border-blue-600 ring-2 ring-blue-400/50 bg-blue-50/70 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-700 hover:border-blue-300 bg-slate-50 dark:bg-slate-800'
                )}
              >
                <div className="aspect-[4/3] w-full rounded bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-100 dark:border-slate-700">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.title}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <FileText
                      className={cn(
                        'w-6 h-6',
                        p.pattern === 'darkboard' ? 'text-emerald-700' : 'text-slate-400'
                      )}
                    />
                  )}
                </div>
                <div className="mt-1 px-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {idx + 1}. {p.title}
                </div>
              </button>
            ))}
          </aside>
        )}

        {/* Workspace Content */}
        {!currentPage ? (
          <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
            <div className="max-w-2xl w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-10 text-center space-y-6">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25 flex items-center justify-center">
                <PenTool className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  Bảng viết giảng bài trực tiếp trên PDF, PowerPoint &amp; Ảnh
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
                  Tải lên file <strong className="text-slate-900 dark:text-white">PowerPoint (.pptx)</strong>, PDF đề thi, hoặc dán ảnh bài tập bằng{' '}
                  <strong className="text-slate-900 dark:text-white">Ctrl + V</strong> để trình chiếu mượt mà, viết
                  chữ tay, tô dạ quang, chiếu Laser, chia đôi bảng nháp và xuất PDF kèm
                  nét giảng bài.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <label
                  htmlFor="teaching-board-file-input"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-4px_rgba(37,99,235,0.45)] cursor-pointer transition-all hover:-translate-y-0.5"
                >
                  <Upload className="w-4 h-4" />
                  Tải PDF / PowerPoint / Ảnh
                </label>

                <button
                  type="button"
                  onClick={handleClipboardButton}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  Dán ảnh trực tiếp (Ctrl+V)
                </button>

                <button
                  type="button"
                  onClick={() => handleAddBlankPage('dotted')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  Mở bảng trắng ngay
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Presentation className="w-3.5 h-3.5 text-orange-500" />
                  Trình chiếu slide .pptx mượt mà
                </span>
                <span aria-hidden="true">·</span>
                <span>Phím tắt: ←/→/PageUp/PageDown chuyển slide, P Bút, K Laser</span>
                <span aria-hidden="true">·</span>
                <span>Xuất PNG / PDF giữ nguyên nét vẽ</span>
              </div>
            </div>
          </div>
        ) : splitLayout === 'single' ? (
          <div
            ref={singlePaneRef}
            className="flex-1 min-h-0 overflow-auto p-0 bg-slate-200/70 dark:bg-slate-950 flex flex-col"
          >
            <InteractiveBoardSurface
              page={currentPage}
              layer={currentLayer}
              layerKey={activeLayerKey}
              tool={tool}
              color={color}
              strokeSize={strokeSize}
              dashed={dashed}
              zoom={zoom}
              fullBleed
              fitWidth={singlePaneSize.width > 160 ? singlePaneSize.width : undefined}
              fillSize={
                currentPage.kind === 'blank' &&
                singlePaneSize.width > 80 &&
                singlePaneSize.height > 80
                  ? singlePaneSize
                  : undefined
              }
              onCommitStroke={handleCommitStroke}
              onEraseStroke={handleEraseStroke}
              onAddText={handleAddText}
              onDeleteText={handleDeleteText}
            />
          </div>
        ) : (
          <div
            ref={splitContainerRef}
            className={cn(
              'flex-1 min-h-0 flex w-full h-full overflow-hidden relative',
              splitLayout === 'vertical' ? 'flex-row' : 'flex-col',
              isResizingSplit && 'select-none'
            )}
          >
            {/* Primary Document Pane — full-bleed resizable ratio (50% default) */}
            <div
              ref={primaryPaneRef}
              className="shrink-0 min-h-0 min-w-0 overflow-auto p-0 bg-slate-200/70 dark:bg-slate-950 flex flex-col"
              style={
                splitLayout === 'vertical'
                  ? { width: `${activeSplitPct}%`, height: '100%' }
                  : { height: `${activeSplitPct}%`, width: '100%' }
              }
            >
              <InteractiveBoardSurface
                page={currentPage}
                layer={currentLayer}
                layerKey={activeLayerKey}
                tool={tool}
                color={color}
                strokeSize={strokeSize}
                dashed={dashed}
                zoom={zoom}
                fullBleed
                fitWidth={primaryPaneSize.width > 160 ? primaryPaneSize.width : undefined}
                fillSize={
                  currentPage.kind === 'blank' &&
                  primaryPaneSize.width > 80 &&
                  primaryPaneSize.height > 80
                    ? primaryPaneSize
                    : undefined
                }
                onCommitStroke={handleCommitStroke}
                onEraseStroke={handleEraseStroke}
                onAddText={handleAddText}
                onDeleteText={handleDeleteText}
                badgeLabel={currentPage.kind === 'ppt' ? 'Slide PowerPoint' : 'Đề / Ảnh gốc'}
              />
            </div>

            {/* Draggable Split Divider Handle (double-click to reset 50/50) */}
            <div
              role="separator"
              aria-orientation={splitLayout === 'vertical' ? 'vertical' : 'horizontal'}
              aria-valuenow={Math.round(activeSplitPct)}
              aria-valuemin={20}
              aria-valuemax={80}
              onPointerDown={handleSplitPointerDown}
              onPointerMove={handleSplitPointerMove}
              onPointerUp={handleSplitPointerUp}
              onPointerCancel={handleSplitPointerUp}
              onDoubleClick={handleResetSplitRatio}
              title="Kéo để thay đổi tỉ lệ khung — Nháy đúp để đặt lại 50/50"
              className={cn(
                'relative shrink-0 z-20 flex items-center justify-center transition-colors touch-none select-none group',
                splitLayout === 'vertical'
                  ? 'w-2.5 cursor-col-resize bg-slate-200/90 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-950/70 border-x border-slate-300/90 dark:border-slate-700'
                  : 'h-2.5 cursor-row-resize bg-slate-200/90 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-950/70 border-y border-slate-300/90 dark:border-slate-700',
                isResizingSplit && 'bg-blue-200 dark:bg-blue-900/70'
              )}
            >
              <div
                className={cn(
                  'rounded-full bg-slate-400 group-hover:bg-blue-600 dark:bg-slate-500 dark:group-hover:bg-sky-400 transition-colors',
                  splitLayout === 'vertical' ? 'w-1 h-10' : 'h-1 w-10',
                  isResizingSplit && 'bg-blue-600 dark:bg-sky-400'
                )}
              />
              {isResizingSplit && (
                <div className="pointer-events-none absolute z-30 px-2 py-0.5 rounded-md bg-slate-900/90 text-white text-[11px] font-bold tabular-nums shadow-lg whitespace-nowrap">
                  {Math.round(activeSplitPct)}% / {Math.round(100 - activeSplitPct)}%
                </div>
              )}
            </div>

            {/* Companion Scratchpad Note Pane — full width & full height edge-to-edge */}
            <div
              ref={notePaneRef}
              className="flex-1 basis-0 min-h-0 min-w-0 overflow-auto p-0 relative"
              style={{ backgroundColor: boardBgColor }}
            >
              <button
                type="button"
                onClick={handleClearNoteBoard}
                className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-slate-800/95 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold shadow-sm backdrop-blur-xs cursor-pointer"
                title="Xóa nét trên bảng nháp ghi chú"
              >
                <Trash2 className="w-3 h-3 text-rose-500" />
                Xóa nháp trang này
              </button>
              <InteractiveBoardSurface
                page={notePage}
                layer={noteLayer}
                layerKey={noteLayerKey}
                tool={tool}
                color={color}
                strokeSize={strokeSize}
                dashed={dashed}
                zoom={zoom}
                fillSize={
                  notePaneSize.width > 80 && notePaneSize.height > 80 ? notePaneSize : undefined
                }
                onCommitStroke={handleCommitStroke}
                onEraseStroke={handleEraseStroke}
                onAddText={handleAddText}
                onDeleteText={handleDeleteText}
                badgeLabel="Bảng nháp giảng bài"
                isNoteSurface
              />
            </div>
          </div>
        )}

        {/* Optional PowerPoint Speaker Notes Drawer */}
        {showSpeakerNotes && currentPage?.speakerNotes && (
          <div className="fixed bottom-4 left-4 z-30 max-w-md w-[calc(100vw-2rem)] sm:w-96 rounded-xl bg-amber-50/95 dark:bg-slate-900/95 border border-amber-300 dark:border-amber-700/70 shadow-2xl p-3.5 backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <StickyNote className="w-3.5 h-3.5" />
                Ghi chú thuyết trình (Slide {activeIndex + 1})
              </div>
              <button
                type="button"
                onClick={() => setShowSpeakerNotes(false)}
                className="p-0.5 rounded hover:bg-amber-200/60 dark:hover:bg-slate-800 text-amber-700 dark:text-slate-400 cursor-pointer"
                title="Đóng ghi chú"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap max-h-40 overflow-y-auto">
              {currentPage.speakerNotes}
            </p>
          </div>
        )}
      </div>

      {/* Live Classroom QR Interaction Overlay */}
      <TeacherLivePanel
        isOpen={isLivePanelOpen}
        onClosePanel={() => setIsLivePanelOpen(false)}
        currentSlideLabel={
          pages.length > 0 ? `Slide ${activeIndex + 1} / ${pages.length}` : undefined
        }
        onInsertStudentPhoto={handleInsertStudentPhoto}
        onRoomStatusChange={setLiveStatus}
      />
    </div>
  );
}

export default TeachingBoardWorkspace;
