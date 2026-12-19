import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Grid3X3,
  GripHorizontal,
  Highlighter,
  Minus,
  MousePointer2,
  PenTool,
  Presentation,
  Redo2,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

export type DrawingTool =
  | 'pointer'
  | 'pen'
  | 'highlighter'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'eraser'
  | 'laser';

export type ScratchpadMode = 'slide' | 'white' | 'grid' | 'dark';

export interface StrokePoint {
  x: number;
  y: number;
  p?: number;
}

export interface DrawStroke {
  id: string;
  tool: Exclude<DrawingTool, 'pointer' | 'eraser' | 'laser'>;
  color: string;
  size: number;
  dashed: boolean;
  points: StrokePoint[];
}

interface LaserPoint {
  x: number;
  y: number;
  t: number;
}

interface LayerHistory {
  strokes: DrawStroke[];
  undoStack: DrawStroke[][];
  redoStack: DrawStroke[][];
}

export interface PresentationDrawingOverlayProps {
  /** Current slide index (keeps independent ink per slide) */
  slideKey: number;
  /** Reset token when switching to a brand-new solution/exam */
  sessionKey: string;
  /** Whether the presentation slide background is dark */
  isDarkBg: boolean;
  /** Presentation background color (used when exporting PNG snapshot) */
  bgColor: string;
  /** Whether the drawing toolbar is open */
  isToolbarOpen: boolean;
  /** Callback to open/close toolbar from shortcuts or close button */
  onToggleToolbar: (open: boolean) => void;
  /** Whether the top/bottom presentation chrome is hidden */
  isChromeHidden: boolean;
  /** Ref to the scrollable slide stage container (`.pres-card`) */
  stageRef: React.RefObject<HTMLDivElement | null>;
  /** Optional callback to inform parent whether a drawing/scratchpad mode is active */
  onActiveStateChange?: (state: {
    hasActiveDrawingTool: boolean;
    isScratchpadActive: boolean;
    strokeCount: number;
  }) => void;
}

const MAX_BITMAP_DIM = 8192;
const LASER_TTL_MS = 650;

const LIGHT_BG_COLORS = [
  { hex: '#dc2626', label: 'Đỏ nổi bật' },
  { hex: '#2563eb', label: 'Xanh dương' },
  { hex: '#16a34a', label: 'Xanh lá' },
  { hex: '#d97706', label: 'Cam đậm' },
  { hex: '#9333ea', label: 'Tím' },
  { hex: '#0f172a', label: 'Đen mực' },
];

const DARK_BG_COLORS = [
  { hex: '#facc15', label: 'Vàng phấn' },
  { hex: '#f87171', label: 'Đỏ sáng' },
  { hex: '#38bdf8', label: 'Xanh lam sáng' },
  { hex: '#4ade80', label: 'Xanh lá sáng' },
  { hex: '#f472b6', label: 'Hồng phấn' },
  { hex: '#ffffff', label: 'Trắng phấn' },
];

const SIZE_PRESETS = [
  { value: 2.5, label: 'Mảnh' },
  { value: 4.5, label: 'Vừa' },
  { value: 8, label: 'Đậm' },
  { value: 13, label: 'Rất đậm' },
];

const BOARD_MODES: { id: ScratchpadMode; label: string; shortLabel: string }[] = [
  { id: 'slide', label: 'Viết trực tiếp lên bài chiếu', shortLabel: 'Trên bài' },
  { id: 'white', label: 'Bảng nháp trắng', shortLabel: 'Bảng trắng' },
  { id: 'grid', label: 'Bảng nháp ô ly Toán học', shortLabel: 'Bảng ô ly' },
  { id: 'dark', label: 'Bảng phấn xanh đậm', shortLabel: 'Bảng phấn' },
];

const EMPTY_HISTORY: LayerHistory = {
  strokes: [],
  undoStack: [],
  redoStack: [],
};

// --- Geometry & Hit-Testing Helpers ---

function distToSegmentSq(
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
  if (lenSq === 0) {
    const ex = px - x1;
    const ey = py - y1;
    return ex * ex + ey * ey;
  }
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

export function hitTestStroke(
  stroke: DrawStroke,
  px: number,
  py: number,
  eraserRadius: number
): boolean {
  const pts = stroke.points;
  if (!pts.length) return false;
  const effectiveWidth = stroke.tool === 'highlighter' ? stroke.size * 3.6 : stroke.size;
  const threshold = Math.max(eraserRadius, effectiveWidth / 2 + 6);
  const thresholdSq = threshold * threshold;

  if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
    if (pts.length === 1) {
      const dx = px - pts[0].x;
      const dy = py - pts[0].y;
      return dx * dx + dy * dy <= thresholdSq;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      if (distToSegmentSq(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) <= thresholdSq) {
        return true;
      }
    }
    return false;
  }

  const start = pts[0];
  const end = pts[pts.length - 1];

  if (stroke.tool === 'line' || stroke.tool === 'arrow') {
    return distToSegmentSq(px, py, start.x, start.y, end.x, end.y) <= thresholdSq;
  }

  if (stroke.tool === 'rect') {
    const minX = Math.min(start.x, end.x);
    const maxX = Math.max(start.x, end.x);
    const minY = Math.min(start.y, end.y);
    const maxY = Math.max(start.y, end.y);
    if (
      px < minX - threshold ||
      px > maxX + threshold ||
      py < minY - threshold ||
      py > maxY + threshold
    ) {
      return false;
    }
    return (
      distToSegmentSq(px, py, minX, minY, maxX, minY) <= thresholdSq ||
      distToSegmentSq(px, py, maxX, minY, maxX, maxY) <= thresholdSq ||
      distToSegmentSq(px, py, maxX, maxY, minX, maxY) <= thresholdSq ||
      distToSegmentSq(px, py, minX, maxY, minX, minY) <= thresholdSq
    );
  }

  if (stroke.tool === 'ellipse') {
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    const rx = Math.max(Math.abs(end.x - start.x) / 2, 1);
    const ry = Math.max(Math.abs(end.y - start.y) / 2, 1);
    const dx = px - cx;
    const dy = py - cy;
    const norm = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
    if (norm === 0) return Math.min(rx, ry) <= threshold;
    // Distance from point along ray to ellipse boundary
    const boundaryX = cx + dx / norm;
    const boundaryY = cy + dy / norm;
    const ex = px - boundaryX;
    const ey = py - boundaryY;
    return ex * ex + ey * ey <= thresholdSq;
  }

  return false;
}

function snapShapeEndPoint(
  tool: DrawStroke['tool'],
  start: StrokePoint,
  rawEnd: StrokePoint,
  shiftKey: boolean
): StrokePoint {
  if (!shiftKey) return rawEnd;
  const dx = rawEnd.x - start.x;
  const dy = rawEnd.y - start.y;

  if (tool === 'line' || tool === 'arrow') {
    const len = Math.hypot(dx, dy);
    if (len < 1) return rawEnd;
    const angle = Math.atan2(dy, dx);
    const snappedAngle = Math.round(angle / (Math.PI / 12)) * (Math.PI / 12); // 15 deg increments
    return {
      x: start.x + Math.cos(snappedAngle) * len,
      y: start.y + Math.sin(snappedAngle) * len,
    };
  }

  if (tool === 'rect' || tool === 'ellipse') {
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    return {
      x: start.x + (dx >= 0 ? side : -side),
      y: start.y + (dy >= 0 ? side : -side),
    };
  }

  return rawEnd;
}

function renderStroke(ctx: CanvasRenderingContext2D, stroke: DrawStroke) {
  const pts = stroke.points;
  if (!pts.length) return;

  ctx.save();
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = stroke.size * 3.8;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.globalAlpha = 1;
  ctx.lineWidth = stroke.size;
  if (stroke.dashed) {
    ctx.setLineDash([Math.max(8, stroke.size * 2.8), Math.max(6, stroke.size * 2)]);
  }

  if (stroke.tool === 'pen') {
    // Check if stroke carries real stylus pressure variation
    const hasPressure = pts.some(pt => typeof pt.p === 'number' && pt.p > 0 && Math.abs(pt.p - 0.5) > 0.06);

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, Math.max(1.2, stroke.size / 2), 0, Math.PI * 2);
      ctx.fill();
    } else if (hasPressure && !stroke.dashed) {
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const p = typeof curr.p === 'number' && curr.p > 0 ? curr.p : 0.5;
        const factor = 0.45 + Math.min(1, p) * 0.95;
        ctx.lineWidth = Math.max(1, stroke.size * factor);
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
    return;
  }

  const start = pts[0];
  const end = pts[pts.length - 1];

  if (stroke.tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else if (stroke.tool === 'arrow') {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(14, stroke.size * 3.6);
    const headAngle = Math.PI / 6.5;

    // Main shaft
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    // Solid arrowhead (not dashed)
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - headAngle),
      end.y - headLen * Math.sin(angle - headAngle)
    );
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + headAngle),
      end.y - headLen * Math.sin(angle + headAngle)
    );
    ctx.stroke();
  } else if (stroke.tool === 'rect') {
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    const w = Math.abs(end.x - start.x);
    const h = Math.abs(end.y - start.y);
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.stroke();
  } else if (stroke.tool === 'ellipse') {
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    const rx = Math.abs(end.x - start.x) / 2;
    const ry = Math.abs(end.y - start.y) / 2;
    if (rx > 0.5 || ry > 0.5) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export const PresentationDrawingOverlay: React.FC<PresentationDrawingOverlayProps> = ({
  slideKey,
  sessionKey,
  isDarkBg,
  bgColor,
  isToolbarOpen,
  onToggleToolbar,
  isChromeHidden,
  stageRef,
  onActiveStateChange,
}) => {
  const [activeTool, setActiveTool] = useState<DrawingTool>('pointer');
  const [boardMode, setBoardMode] = useState<ScratchpadMode>('slide');
  const [inkColor, setInkColor] = useState<string>(() => (isDarkBg ? '#facc15' : '#dc2626'));
  const [userPickedColor, setUserPickedColor] = useState<boolean>(false);
  const [strokeSize, setStrokeSize] = useState<number>(4.5);
  const [isDashed, setIsDashed] = useState<boolean>(false);
  const [isInkVisible, setIsInkVisible] = useState<boolean>(true);
  const [isToolbarMinimized, setIsToolbarMinimized] = useState<boolean>(false);
  const [showBoardMenu, setShowBoardMenu] = useState<boolean>(false);
  const [showShapeMenu, setShowShapeMenu] = useState<boolean>(false);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 1, height: 1 });

  // Draggable floating toolbar offset (px relative to default bottom-center)
  const [dockOffset, setDockOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    pointerId: number;
  } | null>(null);

  // Per-slide & per-layer stroke history
  const [historyByLayer, setHistoryByLayer] = useState<Record<string, LayerHistory>>({});

  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const draftStrokeRef = useRef<DrawStroke | null>(null);
  const eraseSnapshotTakenRef = useRef<boolean>(false);
  const eraserPosRef = useRef<{ x: number; y: number } | null>(null);
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const effectiveDarkSurface = useMemo(() => {
    if (boardMode === 'dark') return true;
    if (boardMode === 'white' || boardMode === 'grid') return false;
    return isDarkBg;
  }, [boardMode, isDarkBg]);

  const palette = effectiveDarkSurface ? DARK_BG_COLORS : LIGHT_BG_COLORS;

  // Keep ink high-contrast automatically if user switches dark/light surface and hasn't manually locked a color (or if color matches surface)
  useEffect(() => {
    if (!userPickedColor) {
      setInkColor(effectiveDarkSurface ? '#facc15' : '#dc2626');
    } else if (effectiveDarkSurface && inkColor.toLowerCase() === '#0f172a') {
      setInkColor('#ffffff');
    } else if (!effectiveDarkSurface && inkColor.toLowerCase() === '#ffffff') {
      setInkColor('#0f172a');
    }
  }, [effectiveDarkSurface, userPickedColor, inkColor]);

  // Reset all drawings when a completely new presentation session opens
  useEffect(() => {
    setHistoryByLayer({});
    setBoardMode('slide');
    draftStrokeRef.current = null;
    laserTrailRef.current = [];
  }, [sessionKey]);

  // Automatically activate pen when toolbar opens; revert to pointer when toolbar closes
  const prevToolbarOpenRef = useRef<boolean>(isToolbarOpen);
  useEffect(() => {
    if (isToolbarOpen && !prevToolbarOpenRef.current) {
      setActiveTool(prev => (prev === 'pointer' ? 'pen' : prev));
      setIsToolbarMinimized(false);
    } else if (!isToolbarOpen && prevToolbarOpenRef.current) {
      setActiveTool('pointer');
      setBoardMode('slide');
      setShowBoardMenu(false);
      setShowShapeMenu(false);
    }
    prevToolbarOpenRef.current = isToolbarOpen;
  }, [isToolbarOpen]);

  const layerKey = `${slideKey}:${boardMode === 'slide' ? 'slide' : 'board'}`;
  const currentHistory = historyByLayer[layerKey] || EMPTY_HISTORY;
  const currentStrokes = currentHistory.strokes;

  // Notify parent of drawing state if requested
  useEffect(() => {
    onActiveStateChange?.({
      hasActiveDrawingTool: isToolbarOpen && activeTool !== 'pointer',
      isScratchpadActive: boardMode !== 'slide',
      strokeCount: currentStrokes.length,
    });
  }, [isToolbarOpen, activeTool, boardMode, currentStrokes.length, onActiveStateChange]);

  // Observe slide stage dimensions so canvas always aligns 1:1 with scrollable content
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const nextW = Math.max(Math.round(el.clientWidth), 1);
      const nextH = Math.max(Math.round(Math.max(el.scrollHeight, el.clientHeight)), 1);
      setStageSize(prev => (prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }));
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);

    // Also re-measure shortly after slide/MathJax layout settles
    const t1 = window.setTimeout(updateSize, 120);
    const t2 = window.setTimeout(updateSize, 450);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [stageRef, slideKey, boardMode, isChromeHidden]);

  const getDpr = useCallback((w: number, h: number) => {
    const rawDpr = window.devicePixelRatio || 1;
    const maxAllowed = MAX_BITMAP_DIM / Math.max(w, h, 1);
    return Math.max(0.5, Math.min(rawDpr, 2, maxAllowed));
  }, []);

  // Re-render static committed strokes canvas whenever strokes/size/visibility change
  useEffect(() => {
    const canvas = staticCanvasRef.current;
    if (!canvas) return;
    const { width, height } = stageSize;
    const dpr = getDpr(width, height);
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!isInkVisible) return;
    for (const stroke of currentStrokes) {
      renderStroke(ctx, stroke);
    }
  }, [currentStrokes, stageSize, isInkVisible, getDpr]);

  // Keep live canvas sized cleanly
  useEffect(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const { width, height } = stageSize;
    const dpr = getDpr(width, height);
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }, [stageSize, getDpr]);

  const drawLiveLayer = useCallback(() => {
    const canvas = liveCanvasRef.current;
    if (!canvas) return;
    const { width, height } = stageSize;
    const dpr = getDpr(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // 1. Draft stroke preview
    if (draftStrokeRef.current) {
      renderStroke(ctx, draftStrokeRef.current);
    }

    // 2. Eraser indicator ring
    if (eraserPosRef.current && activeTool === 'eraser') {
      const { x, y } = eraserPosRef.current;
      const r = Math.max(14, strokeSize * 2.4);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = effectiveDarkSurface ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)';
      ctx.fill();
      ctx.strokeStyle = effectiveDarkSurface ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Laser pointer glowing dot + fading trail
    const now = performance.now();
    const trail = laserTrailRef.current.filter(pt => now - pt.t <= LASER_TTL_MS);
    laserTrailRef.current = trail;
    if (trail.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < trail.length; i++) {
        const p0 = trail[i - 1];
        const p1 = trail[i];
        const age = (now - p1.t) / LASER_TTL_MS;
        const alpha = Math.max(0, 1 - age);
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.72})`;
        ctx.lineWidth = Math.max(2, 9 * alpha);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      const head = trail[trail.length - 1];
      const headAge = (now - head.t) / LASER_TTL_MS;
      const headAlpha = Math.max(0, 1 - headAge);
      if (headAlpha > 0.05) {
        const glow = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 20);
        glow.addColorStop(0, `rgba(255, 255, 255, ${headAlpha})`);
        glow.addColorStop(0.28, `rgba(239, 68, 68, ${headAlpha * 0.95})`);
        glow.addColorStop(0.65, `rgba(239, 68, 68, ${headAlpha * 0.35})`);
        glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }, [stageSize, getDpr, activeTool, strokeSize, effectiveDarkSurface]);

  const startLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) return;
    const tick = () => {
      drawLiveLayer();
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = window.requestAnimationFrame(tick);
      } else {
        laserRafRef.current = null;
      }
    };
    laserRafRef.current = window.requestAnimationFrame(tick);
  }, [drawLiveLayer]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null) {
        window.cancelAnimationFrame(laserRafRef.current);
      }
    };
  }, []);

  // --- History Mutations ---
  const commitStroke = useCallback(
    (stroke: DrawStroke) => {
      setHistoryByLayer(prev => {
        const layer = prev[layerKey] || EMPTY_HISTORY;
        return {
          ...prev,
          [layerKey]: {
            strokes: [...layer.strokes, stroke],
            undoStack: [...layer.undoStack.slice(-49), layer.strokes],
            redoStack: [],
          },
        };
      });
    },
    [layerKey]
  );

  const eraseAtPoint = useCallback(
    (x: number, y: number) => {
      const eraserRadius = Math.max(14, strokeSize * 2.4);
      setHistoryByLayer(prev => {
        const layer = prev[layerKey] || EMPTY_HISTORY;
        if (layer.strokes.length === 0) return prev;
        let hitAny = false;
        const remaining = layer.strokes.filter(s => {
          const hit = hitTestStroke(s, x, y, eraserRadius);
          if (hit) hitAny = true;
          return !hit;
        });
        if (!hitAny) return prev;
        const nextUndo = eraseSnapshotTakenRef.current
          ? layer.undoStack
          : [...layer.undoStack.slice(-49), layer.strokes];
        eraseSnapshotTakenRef.current = true;
        return {
          ...prev,
          [layerKey]: {
            strokes: remaining,
            undoStack: nextUndo,
            redoStack: [],
          },
        };
      });
    },
    [layerKey, strokeSize]
  );

  const handleUndo = useCallback(() => {
    setHistoryByLayer(prev => {
      const layer = prev[layerKey] || EMPTY_HISTORY;
      if (layer.undoStack.length === 0) return prev;
      const previousStrokes = layer.undoStack[layer.undoStack.length - 1];
      return {
        ...prev,
        [layerKey]: {
          strokes: previousStrokes,
          undoStack: layer.undoStack.slice(0, -1),
          redoStack: [...layer.redoStack.slice(-49), layer.strokes],
        },
      };
    });
  }, [layerKey]);

  const handleRedo = useCallback(() => {
    setHistoryByLayer(prev => {
      const layer = prev[layerKey] || EMPTY_HISTORY;
      if (layer.redoStack.length === 0) return prev;
      const nextStrokes = layer.redoStack[layer.redoStack.length - 1];
      return {
        ...prev,
        [layerKey]: {
          strokes: nextStrokes,
          undoStack: [...layer.undoStack.slice(-49), layer.strokes],
          redoStack: layer.redoStack.slice(0, -1),
        },
      };
    });
  }, [layerKey]);

  const handleClearLayer = useCallback(() => {
    setHistoryByLayer(prev => {
      const layer = prev[layerKey] || EMPTY_HISTORY;
      if (layer.strokes.length === 0) return prev;
      return {
        ...prev,
        [layerKey]: {
          strokes: [],
          undoStack: [...layer.undoStack.slice(-49), layer.strokes],
          redoStack: [],
        },
      };
    });
  }, [layerKey]);

  // Export teacher's board/ink as PNG image
  const handleExportInkPng = useCallback(() => {
    const { width, height } = stageSize;
    const exportCanvas = document.createElement('canvas');
    const exportDpr = Math.min(window.devicePixelRatio || 1, 2, MAX_BITMAP_DIM / Math.max(width, height, 1));
    exportCanvas.width = Math.max(1, Math.round(width * exportDpr));
    exportCanvas.height = Math.max(1, Math.round(height * exportDpr));
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(exportDpr, 0, 0, exportDpr, 0, 0);

    // Fill appropriate board background
    if (boardMode === 'white' || boardMode === 'grid') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      if (boardMode === 'grid') {
        const step = 28;
        for (let x = 0; x <= width; x += step) {
          const major = x % (step * 5) === 0;
          ctx.strokeStyle = major ? 'rgba(148, 163, 184, 0.55)' : 'rgba(203, 213, 225, 0.5)';
          ctx.lineWidth = major ? 1 : 0.75;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = 0; y <= height; y += step) {
          const major = y % (step * 5) === 0;
          ctx.strokeStyle = major ? 'rgba(148, 163, 184, 0.55)' : 'rgba(203, 213, 225, 0.5)';
          ctx.lineWidth = major ? 1 : 0.75;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
      }
    } else if (boardMode === 'dark') {
      ctx.fillStyle = '#0f2e24';
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = bgColor || '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }

    for (const stroke of currentStrokes) {
      renderStroke(ctx, stroke);
    }

    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `bang-trinh-chieu-trang-${slideKey + 1}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [stageSize, boardMode, bgColor, currentStrokes, slideKey]);

  // Keyboard shortcuts for fast classroom control (non-conflicting with ExerciseSolver)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === 'z' || e.key === 'Z')) {
        if (currentHistory.undoStack.length > 0 || isToolbarOpen) {
          e.preventDefault();
          if (e.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
        }
        return;
      }
      if (mod && (e.key === 'y' || e.key === 'Y')) {
        if (currentHistory.redoStack.length > 0 || isToolbarOpen) {
          e.preventDefault();
          handleRedo();
        }
        return;
      }

      if (mod || e.altKey) return;

      if (e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (!isToolbarOpen) {
          onToggleToolbar(true);
          setActiveTool('pen');
        } else if (activeTool === 'pointer') {
          setActiveTool('pen');
        } else {
          setActiveTool('pointer');
        }
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        if (!isToolbarOpen) onToggleToolbar(true);
        setActiveTool('laser');
      } else if (e.key === 'e' || e.key === 'E') {
        if (isToolbarOpen) {
          e.preventDefault();
          setActiveTool('eraser');
        }
      } else if (e.key === 'v' || e.key === 'V') {
        if (isToolbarOpen) {
          e.preventDefault();
          setActiveTool('pointer');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isToolbarOpen,
    activeTool,
    currentHistory.undoStack.length,
    currentHistory.redoStack.length,
    handleUndo,
    handleRedo,
    onToggleToolbar,
  ]);

  // --- Pointer Events on Live Canvas ---
  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      p: e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isToolbarOpen || activeTool === 'pointer') return;
    if (e.button !== 0 && e.button !== 5) return; // Primary button or stylus eraser end
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;

    e.preventDefault();
    e.stopPropagation();
    setShowBoardMenu(false);
    setShowShapeMenu(false);

    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events
    }

    const pt = getLocalPoint(e);
    const isStylusEraser = e.pointerType === 'pen' && (e.button === 5 || e.buttons === 32);
    const toolInUse: DrawingTool = isStylusEraser ? 'eraser' : activeTool;

    if (toolInUse === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      startLaserLoop();
      return;
    }

    if (toolInUse === 'eraser') {
      eraseSnapshotTakenRef.current = false;
      eraserPosRef.current = { x: pt.x, y: pt.y };
      eraseAtPoint(pt.x, pt.y);
      drawLiveLayer();
      return;
    }

    // Ensure ink is visible when teacher starts writing
    if (!isInkVisible) setIsInkVisible(true);

    draftStrokeRef.current = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tool: toolInUse,
      color: inkColor,
      size: strokeSize,
      dashed: isDashed && toolInUse !== 'highlighter',
      points: [pt],
    };
    drawLiveLayer();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isToolbarOpen || activeTool === 'pointer') return;

    const pt = getLocalPoint(e);

    // Track hover eraser ring even before pressing down
    if (activeTool === 'eraser' && activePointerIdRef.current === null) {
      eraserPosRef.current = { x: pt.x, y: pt.y };
      drawLiveLayer();
      return;
    }

    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();

    const isStylusEraser = e.pointerType === 'pen' && (e.button === 5 || e.buttons === 32);
    const toolInUse: DrawingTool = isStylusEraser ? 'eraser' : activeTool;

    if (toolInUse === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      startLaserLoop();
      return;
    }

    if (toolInUse === 'eraser') {
      eraserPosRef.current = { x: pt.x, y: pt.y };
      eraseAtPoint(pt.x, pt.y);
      drawLiveLayer();
      return;
    }

    const draft = draftStrokeRef.current;
    if (!draft) return;

    if (draft.tool === 'pen' || draft.tool === 'highlighter') {
      const last = draft.points[draft.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        draft.points.push(pt);
        drawLiveLayer();
      }
    } else {
      const snapped = snapShapeEndPoint(draft.tool, draft.points[0], pt, e.shiftKey);
      draft.points = [draft.points[0], snapped];
      drawLiveLayer();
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
      const isShape =
        draft.tool === 'line' ||
        draft.tool === 'arrow' ||
        draft.tool === 'rect' ||
        draft.tool === 'ellipse';
      const hasMeaningfulShape =
        !isShape ||
        (draft.points.length >= 2 &&
          Math.hypot(
            draft.points[1].x - draft.points[0].x,
            draft.points[1].y - draft.points[0].y
          ) >= 3);

      if (hasMeaningfulShape) {
        commitStroke(draft);
      }
    }

    drawLiveLayer();
  };

  const handlePointerLeave = () => {
    if (activeTool === 'eraser' && activePointerIdRef.current === null) {
      eraserPosRef.current = null;
      drawLiveLayer();
    }
  };

  // --- Draggable Toolbar Handlers ---
  const handleDockDragStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: dockOffset.x,
      origY: dockOffset.y,
      pointerId: e.pointerId,
    };
  };

  const handleDockDragMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const maxDx = Math.max(120, window.innerWidth / 2 - 80);
    const maxUp = Math.max(200, window.innerHeight - 130);
    const nextX = Math.max(-maxDx, Math.min(maxDx, drag.origX + (e.clientX - drag.startX)));
    const nextY = Math.max(-maxUp, Math.min(60, drag.origY + (e.clientY - drag.startY)));
    setDockOffset({ x: nextX, y: nextY });
  };

  const handleDockDragEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      dragStateRef.current = null;
    }
  };

  const isCanvasInteractive = isToolbarOpen && activeTool !== 'pointer';
  const isShapeToolActive =
    activeTool === 'line' ||
    activeTool === 'arrow' ||
    activeTool === 'rect' ||
    activeTool === 'ellipse';

  const canvasCursorClass = !isCanvasInteractive
    ? 'pointer-events-none'
    : activeTool === 'eraser'
      ? 'pointer-events-auto cursor-none'
      : activeTool === 'laser'
        ? 'pointer-events-auto cursor-crosshair'
        : 'pointer-events-auto cursor-crosshair';

  const activeBoardMeta = BOARD_MODES.find(b => b.id === boardMode) || BOARD_MODES[0];

  return (
    <>
      {/* Optional Scratchpad Backdrop Layer (covers current slide when teacher toggles Bảng nháp) */}
      {boardMode !== 'slide' && (
        <div
          aria-label="Bảng nháp trình chiếu"
          className="absolute inset-0 z-10 pointer-events-none"
          style={
            boardMode === 'white'
              ? { backgroundColor: '#ffffff' }
              : boardMode === 'dark'
                ? {
                    backgroundColor: '#0f2e24',
                    backgroundImage:
                      'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.04), rgba(0,0,0,0.22))',
                  }
                : {
                    backgroundColor: '#ffffff',
                    backgroundImage:
                      'linear-gradient(to right, rgba(148,163,184,0.34) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.34) 1px, transparent 1px), linear-gradient(to right, rgba(100,116,139,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.45) 1px, transparent 1px)',
                    backgroundSize: '28px 28px, 28px 28px, 140px 140px, 140px 140px',
                  }
          }
        >
          <div
            className={`sticky top-3 left-4 inline-flex items-center gap-1.5 ml-4 mt-3 px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-xs ${
              boardMode === 'dark'
                ? 'bg-emerald-950/80 text-emerald-200 border-emerald-700/60'
                : 'bg-slate-100/90 text-slate-600 border-slate-300'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            {activeBoardMeta.label} • Trang {slideKey + 1}
          </div>
        </div>
      )}

      {/* Committed Strokes Canvas (scrolls in lockstep with the slide content) */}
      <canvas
        ref={staticCanvasRef}
        className="absolute inset-0 w-full h-full z-20 pointer-events-none"
        style={{ width: `${stageSize.width}px`, height: `${stageSize.height}px` }}
      />

      {/* Active Drawing / Preview / Laser Canvas */}
      <canvas
        ref={liveCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onPointerLeave={handlePointerLeave}
        className={`absolute inset-0 w-full h-full z-30 select-none ${canvasCursorClass}`}
        style={{
          width: `${stageSize.width}px`,
          height: `${stageSize.height}px`,
          touchAction: isCanvasInteractive ? 'none' : 'auto',
        }}
      />

      {/* Floating Classroom Annotation Toolbar */}
      {isToolbarOpen && (
        <div
          className="fixed left-1/2 z-[65] select-none"
          style={{
            bottom: isChromeHidden ? '64px' : '76px',
            transform: `translate(calc(-50% + ${dockOffset.x}px), ${dockOffset.y}px)`,
            maxWidth: 'calc(100vw - 16px)',
          }}
        >
          {isToolbarMinimized ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/95 text-white border border-slate-700 shadow-2xl backdrop-blur-md">
              <button
                type="button"
                onPointerDown={handleDockDragStart}
                onPointerMove={handleDockDragMove}
                onPointerUp={handleDockDragEnd}
                className="p-1 text-slate-400 hover:text-white cursor-grab active:cursor-grabbing touch-none"
                title="Kéo để di chuyển thanh bút"
              >
                <GripHorizontal className="w-4 h-4" />
              </button>
              <span
                className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                style={{ backgroundColor: activeTool === 'laser' ? '#ef4444' : inkColor }}
              />
              <button
                type="button"
                onClick={() => setIsToolbarMinimized(false)}
                className="px-2 py-1 rounded-full bg-indigo-600 hover:bg-indigo-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Mở rộng thanh công cụ viết/vẽ"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Mở thanh bút</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleToolbar(false)}
                className="p-1 rounded-full hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                title="Tắt chế độ viết/vẽ"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="bg-slate-900/95 text-white border border-slate-700/90 rounded-2xl shadow-2xl backdrop-blur-md px-2.5 py-2 flex flex-wrap items-center justify-center gap-1.5">
              {/* Drag Handle */}
              <button
                type="button"
                onPointerDown={handleDockDragStart}
                onPointerMove={handleDockDragMove}
                onPointerUp={handleDockDragEnd}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-grab active:cursor-grabbing touch-none"
                title="Kéo thả để di chuyển thanh công cụ vẽ"
              >
                <GripHorizontal className="w-4 h-4" />
              </button>

              {/* Primary Tools: Pointer, Pen, Highlighter, Shapes, Laser, Eraser */}
              <div className="flex items-center gap-1 bg-slate-800/90 p-1 rounded-xl border border-slate-700/80">
                <button
                  type="button"
                  onClick={() => setActiveTool('pointer')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    activeTool === 'pointer'
                      ? 'bg-sky-500 text-slate-950 shadow-xs'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Con trỏ / Cuộn trang bài giải (Phím V)"
                >
                  <MousePointer2 className="w-4 h-4" />
                  <span className="hidden lg:inline">Cuộn</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTool('pen')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    activeTool === 'pen'
                      ? 'bg-indigo-500 text-white shadow-xs'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Bút viết bảng (hỗ trợ chuột, cảm ứng & bút stylus - Phím W)"
                >
                  <PenTool className="w-4 h-4" />
                  <span className="hidden lg:inline">Bút</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTool('highlighter')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    activeTool === 'highlighter'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Bút dạ quang tô sáng công thức, ý chính"
                >
                  <Highlighter className="w-4 h-4" />
                  <span className="hidden xl:inline">Dạ quang</span>
                </button>

                {/* Shapes Popover Trigger */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBoardMenu(false);
                      setShowShapeMenu(prev => !prev);
                    }}
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                      isShapeToolActive
                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                        : 'text-slate-200 hover:bg-slate-700'
                    }`}
                    title="Vẽ hình nhanh (Đường thẳng, Mũi tên, Khung, Khoanh tròn — giữ Shift để vẽ thẳng/vuông/tròn đều)"
                  >
                    {activeTool === 'arrow' ? (
                      <ArrowUpRight className="w-4 h-4" />
                    ) : activeTool === 'rect' ? (
                      <Square className="w-4 h-4" />
                    ) : activeTool === 'ellipse' ? (
                      <Circle className="w-4 h-4" />
                    ) : (
                      <Minus className="w-4 h-4 -rotate-45" />
                    )}
                    <span className="hidden lg:inline">Hình</span>
                    <ChevronUp className="w-3 h-3 opacity-80" />
                  </button>

                  {showShapeMenu && (
                    <div className="absolute bottom-full left-0 mb-2 w-48 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 space-y-1 z-50">
                      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Hình học nhanh (giữ Shift để căn đều)
                      </p>
                      {(
                        [
                          { id: 'line', label: 'Đường thẳng', icon: <Minus className="w-4 h-4 -rotate-45" /> },
                          { id: 'arrow', label: 'Mũi tên chỉ dẫn', icon: <ArrowUpRight className="w-4 h-4" /> },
                          { id: 'rect', label: 'Khung chữ nhật', icon: <Square className="w-4 h-4" /> },
                          { id: 'ellipse', label: 'Khoanh tròn / Elip', icon: <Circle className="w-4 h-4" /> },
                        ] as const
                      ).map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTool(item.id);
                            setShowShapeMenu(false);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                            activeTool === item.id
                              ? 'bg-emerald-500 text-slate-950'
                              : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Dashed Toggle */}
                <button
                  type="button"
                  onClick={() => setIsDashed(prev => !prev)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    isDashed
                      ? 'bg-violet-500 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-700'
                  }`}
                  title={isDashed ? 'Đang bật nét đứt (dùng vẽ đường phụ/tiệm cận/nét khuất)' : 'Chuyển sang nét đứt'}
                >
                  <span className="font-mono tracking-widest text-[11px]">- -</span>
                </button>

                {/* Laser Pointer */}
                <button
                  type="button"
                  onClick={() => setActiveTool('laser')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    activeTool === 'laser'
                      ? 'bg-red-500 text-white shadow-xs'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Con trỏ Laser PowerPoint (tự tan sau 1 giây - Phím L)"
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden xl:inline">Laser</span>
                </button>

                {/* Stroke Eraser */}
                <button
                  type="button"
                  onClick={() => setActiveTool('eraser')}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                    activeTool === 'eraser'
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Tẩy nét (chạm hoặc quét qua nét cần xóa - Phím E)"
                >
                  <Eraser className="w-4 h-4" />
                  <span className="hidden lg:inline">Tẩy</span>
                </button>
              </div>

              {/* Color Swatches + Custom Color Picker */}
              <div className="flex items-center gap-1 px-1.5 py-1 rounded-xl bg-slate-800/80 border border-slate-700/70">
                {palette.map(swatch => {
                  const selected = inkColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => {
                        setInkColor(swatch.hex);
                        setUserPickedColor(true);
                        if (activeTool === 'pointer' || activeTool === 'eraser' || activeTool === 'laser') {
                          setActiveTool('pen');
                        }
                      }}
                      className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'scale-115 border-white ring-2 ring-indigo-400'
                          : 'border-slate-500 hover:scale-110'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                      title={`Màu mực: ${swatch.label}`}
                    />
                  );
                })}
                <label
                  className="w-6 h-6 rounded-full border-2 border-dashed border-slate-400 hover:border-white flex items-center justify-center overflow-hidden cursor-pointer relative ml-0.5"
                  title="Chọn màu bút tùy chỉnh"
                >
                  <input
                    type="color"
                    value={inkColor}
                    onChange={e => {
                      setInkColor(e.target.value);
                      setUserPickedColor(true);
                      if (activeTool === 'pointer' || activeTool === 'eraser' || activeTool === 'laser') {
                        setActiveTool('pen');
                      }
                    }}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  />
                  <span
                    className="w-4 h-4 rounded-full"
                    style={{
                      background:
                        'conic-gradient(#ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7, #ef4444)',
                    }}
                  />
                </label>
              </div>

              {/* Thickness Presets */}
              <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-xl bg-slate-800/80 border border-slate-700/70">
                {SIZE_PRESETS.map(preset => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setStrokeSize(preset.value)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      strokeSize === preset.value
                        ? 'bg-indigo-500 text-white'
                        : 'text-slate-300 hover:bg-slate-700'
                    }`}
                    title={`Độ dày nét: ${preset.label}`}
                  >
                    <span
                      className="rounded-full bg-current block"
                      style={{
                        width: `${Math.min(14, Math.max(4, preset.value + 1.5))}px`,
                        height: `${Math.min(14, Math.max(4, preset.value + 1.5))}px`,
                      }}
                    />
                  </button>
                ))}
              </div>

              {/* Scratchpad / Blank Board Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowShapeMenu(false);
                    setShowBoardMenu(prev => !prev);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                    boardMode !== 'slide'
                      ? 'bg-emerald-600 text-white border-emerald-400'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}
                  title="Chuyển nhanh sang Bảng nháp trắng / Bảng ô ly / Bảng phấn để giảng thêm"
                >
                  {boardMode === 'slide' ? (
                    <Presentation className="w-3.5 h-3.5" />
                  ) : (
                    <Grid3X3 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{activeBoardMeta.shortLabel}</span>
                  <ChevronUp className="w-3 h-3 opacity-80" />
                </button>

                {showBoardMenu && (
                  <div className="absolute bottom-full right-0 mb-2 w-56 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 space-y-1 z-50">
                    <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                      Chế độ bề mặt viết
                    </p>
                    {BOARD_MODES.map(mode => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setBoardMode(mode.id);
                          setShowBoardMenu(false);
                          if (activeTool === 'pointer') setActiveTool('pen');
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                          boardMode === mode.id
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <span>{mode.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions: Undo, Redo, Hide/Show Ink, Export PNG, Clear, Minimize, Close */}
              <div className="flex items-center gap-0.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/70">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={currentHistory.undoStack.length === 0}
                  className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Hoàn tác nét vừa vẽ (Ctrl+Z)"
                >
                  <Undo2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={currentHistory.redoStack.length === 0}
                  className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Làm lại nét vừa hoàn tác (Ctrl+Y)"
                >
                  <Redo2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsInkVisible(prev => !prev)}
                  className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                    !isInkVisible
                      ? 'bg-amber-500/25 text-amber-300'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                  title={isInkVisible ? 'Ẩn tạm nét vẽ trên màn chiếu' : 'Hiện lại nét vẽ đã viết'}
                >
                  {isInkVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleExportInkPng}
                  disabled={currentStrokes.length === 0}
                  className="p-1.5 rounded-lg text-slate-200 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Lưu ảnh nét viết bảng trang này (PNG)"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleClearLayer}
                  disabled={currentStrokes.length === 0}
                  className="p-1.5 rounded-lg text-rose-300 hover:bg-rose-500/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                  title="Xóa toàn bộ nét viết trên trang này (có thể Ctrl+Z để khôi phục)"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <span className="w-px h-4 bg-slate-700 mx-0.5" />

                <button
                  type="button"
                  onClick={() => setIsToolbarMinimized(true)}
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
                  title="Thu gọn thanh công cụ vẽ (vẫn giữ bút đang chọn)"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleToolbar(false)}
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-red-500/80 hover:text-white cursor-pointer"
                  title="Đóng thanh vẽ và quay lại chế độ cuộn bài"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default PresentationDrawingOverlay;
