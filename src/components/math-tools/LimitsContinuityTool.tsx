import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  Activity,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  Image as ImageIcon,
  FileCode2,
  Eye,
  EyeOff,
  Presentation,
  Sparkles,
  CheckCircle2,
  XCircle,
  Calculator,
  BookOpen,
  SlidersHorizontal,
  Magnet,
  AlertTriangle,
} from "lucide-react";
import { MarkdownRenderer } from "../MarkdownRenderer";
import { MathView } from "../MathView";
import {
  SEQUENCE_PRESETS,
  FUNC_LIMIT_PRESETS,
  CONTINUITY_PRESETS,
  compileMathExpression,
  estimateSequenceLimit,
  estimateOneSidedLimitsAtPoint,
  estimateLimitsAtInfinity,
  analyzeContinuityAtPoint,
  generateSeqSolutionMarkdown,
  generateFuncLimitSolutionMarkdown,
  generateContinuitySolutionMarkdown,
  formatVnNumber,
  formatLatexNumber,
  rawExprToLatex,
  FuncLimitMode,
} from "./limitsContinuityEngine";

type ToolTab = "sequence" | "function_limit" | "continuity";

interface ViewBoxBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

const SVG_W = 760;
const SVG_H = 440;
const PAD_L = 56;
const PAD_R = 24;
const PAD_T = 24;
const PAD_B = 42;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

function computeNiceStep(span: number, targetTicks = 7): number {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const raw = span / targetTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  if (norm < 1.5) return 1 * mag;
  if (norm < 3.5) return 2 * mag;
  if (norm < 7.5) return 5 * mag;
  return 10 * mag;
}

function generateTicks(min: number, max: number, targetTicks = 7): number[] {
  const step = computeNiceStep(max - min, targetTicks);
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    const clean = Math.abs(v) < step * 1e-6 ? 0 : Number(v.toPrecision(10));
    ticks.push(clean);
    if (ticks.length > 40) break;
  }
  return ticks;
}

function buildCurvePaths(
  evalFn: (x: number) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  toSvgX: (x: number) => number,
  toSvgY: (y: number) => number,
  samples = 560,
  skipPredicate?: (x: number) => boolean
): string[] {
  const paths: string[] = [];
  let current = "";
  let prevY: number | null = null;
  const ySpan = Math.max(1e-6, yMax - yMin);
  const yClipMin = yMin - ySpan * 2;
  const yClipMax = yMax + ySpan * 2;

  for (let i = 0; i <= samples; i++) {
    const x = xMin + (i / samples) * (xMax - xMin);
    if (skipPredicate && skipPredicate(x)) {
      if (current) {
        paths.push(current);
        current = "";
      }
      prevY = null;
      continue;
    }

    const y = evalFn(x);
    if (!Number.isFinite(y) || y < yClipMin || y > yClipMax) {
      if (current) {
        paths.push(current);
        current = "";
      }
      prevY = null;
      continue;
    }

    // Detect jump discontinuities / vertical asymptotes
    if (prevY !== null && Math.abs(y - prevY) > ySpan * 0.55) {
      if (current) {
        paths.push(current);
        current = "";
      }
    }

    const sx = toSvgX(x);
    const sy = toSvgY(y);
    if (!current) {
      current = `M ${sx.toFixed(2)} ${sy.toFixed(2)}`;
    } else {
      current += ` L ${sx.toFixed(2)} ${sy.toFixed(2)}`;
    }
    prevY = y;
  }

  if (current) paths.push(current);
  return paths;
}

const DELTA_PRESET_VALUES = [
  2.0, 1.5, 1.0, 0.7, 0.5, 0.35, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.001,
];

export function LimitsContinuityTool() {
  const [activeTab, setActiveTab] = useState<ToolTab>("sequence");

  // Teaching Mode & Export Settings
  const [teachingMode, setTeachingMode] = useState(false);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [transparentExport, setTransparentExport] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // =========================================================================
  // TAB 1 STATE: GIỚI HẠN DÃY SỐ (lim u_n)
  // =========================================================================
  const [seqPresetId, setSeqPresetId] = useState<string>(SEQUENCE_PRESETS[1].id);
  const [seqExpr, setSeqExpr] = useState<string>(SEQUENCE_PRESETS[1].expr);
  const [seqNMax, setSeqNMax] = useState<number>(SEQUENCE_PRESETS[1].defaultNMax);
  const [seqVisibleCount, setSeqVisibleCount] = useState<number>(
    SEQUENCE_PRESETS[1].defaultNMax
  );
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqShowLimitLine, setSeqShowLimitLine] = useState(true);
  const [seqShowEpsilonBand, setSeqShowEpsilonBand] = useState(true);
  const [seqEpsilon, setSeqEpsilon] = useState<number>(0.2);
  const [seqQ, setSeqQ] = useState<number>(0.75);
  const [seqView, setSeqView] = useState<ViewBoxBounds>({
    xMin: 0,
    xMax: 52,
    yMin: SEQUENCE_PRESETS[1].yRange[0],
    yMax: SEQUENCE_PRESETS[1].yRange[1],
  });

  // =========================================================================
  // TAB 2 STATE: GIỚI HẠN HÀM SỐ (lim f(x))
  // =========================================================================
  const [funcPresetId, setFuncPresetId] = useState<string>(FUNC_LIMIT_PRESETS[0].id);
  const [funcExpr, setFuncExpr] = useState<string>(FUNC_LIMIT_PRESETS[0].expr);
  const [funcMode, setFuncMode] = useState<FuncLimitMode>(FUNC_LIMIT_PRESETS[0].mode);
  const [funcX0, setFuncX0] = useState<number>(FUNC_LIMIT_PRESETS[0].x0);
  const [funcDeltaIdx, setFuncDeltaIdx] = useState<number>(2); // delta = 1.0
  const [funcPlaying, setFuncPlaying] = useState(false);
  const [funcView, setFuncView] = useState<ViewBoxBounds>({
    xMin: FUNC_LIMIT_PRESETS[0].xRange[0],
    xMax: FUNC_LIMIT_PRESETS[0].xRange[1],
    yMin: FUNC_LIMIT_PRESETS[0].yRange[0],
    yMax: FUNC_LIMIT_PRESETS[0].yRange[1],
  });

  // =========================================================================
  // TAB 3 STATE: HÀM SỐ LIÊN TỤC TẠI x_0 (THAM SỐ m)
  // =========================================================================
  const [contPresetId, setContPresetId] = useState<string>(CONTINUITY_PRESETS[0].id);
  const [contM, setContM] = useState<number>(CONTINUITY_PRESETS[0].defaultM);
  const [contView, setContView] = useState<ViewBoxBounds>({
    xMin: CONTINUITY_PRESETS[0].xRange[0],
    xMax: CONTINUITY_PRESETS[0].xRange[1],
    yMin: CONTINUITY_PRESETS[0].yRange[0],
    yMax: CONTINUITY_PRESETS[0].yRange[1],
  });

  // SVG Ref & Pan Interaction
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startBounds: ViewBoxBounds;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    startBounds: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
  });

  const showToast = (msg: string) => {
    setExportToast(msg);
    setTimeout(() => setExportToast(null), 2600);
  };

  // =========================================================================
  // PRESET SELECTORS
  // =========================================================================
  const currentSeqPreset = useMemo(
    () => SEQUENCE_PRESETS.find((p) => p.id === seqPresetId) || null,
    [seqPresetId]
  );

  const selectSeqPreset = (id: string) => {
    const preset = SEQUENCE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setSeqPresetId(preset.id);
    setSeqExpr(preset.expr);
    setSeqNMax(preset.defaultNMax);
    setSeqVisibleCount(preset.defaultNMax);
    setSeqPlaying(false);
    if (typeof preset.defaultQ === "number") setSeqQ(preset.defaultQ);
    setSeqView({
      xMin: 0,
      xMax: preset.defaultNMax + 2,
      yMin: preset.yRange[0],
      yMax: preset.yRange[1],
    });
    setRevealAnswer(false);
  };

  const currentFuncPreset = useMemo(
    () => FUNC_LIMIT_PRESETS.find((p) => p.id === funcPresetId) || null,
    [funcPresetId]
  );

  const selectFuncPreset = (id: string) => {
    const preset = FUNC_LIMIT_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setFuncPresetId(preset.id);
    setFuncExpr(preset.expr);
    setFuncMode(preset.mode);
    setFuncX0(preset.x0);
    setFuncDeltaIdx(2);
    setFuncPlaying(false);
    setFuncView({
      xMin: preset.xRange[0],
      xMax: preset.xRange[1],
      yMin: preset.yRange[0],
      yMax: preset.yRange[1],
    });
    setRevealAnswer(false);
  };

  const currentContPreset = useMemo(
    () =>
      CONTINUITY_PRESETS.find((p) => p.id === contPresetId) ||
      CONTINUITY_PRESETS[0],
    [contPresetId]
  );

  const selectContPreset = (id: string) => {
    const preset = CONTINUITY_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setContPresetId(preset.id);
    setContM(preset.defaultM);
    setContView({
      xMin: preset.xRange[0],
      xMax: preset.xRange[1],
      yMin: preset.yRange[0],
      yMax: preset.yRange[1],
    });
    setRevealAnswer(false);
  };

  // =========================================================================
  // ANIMATIONS (Tab 1 & Tab 2)
  // =========================================================================
  useEffect(() => {
    if (!seqPlaying) return;
    const timer = window.setInterval(() => {
      setSeqVisibleCount((prev) => {
        if (prev >= seqNMax) {
          setSeqPlaying(false);
          return seqNMax;
        }
        return prev + Math.max(1, Math.round(seqNMax / 40));
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [seqPlaying, seqNMax]);

  useEffect(() => {
    if (!funcPlaying) return;
    const timer = window.setInterval(() => {
      setFuncDeltaIdx((prev) => {
        if (prev >= DELTA_PRESET_VALUES.length - 1) {
          setFuncPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 520);
    return () => window.clearInterval(timer);
  }, [funcPlaying]);

  // =========================================================================
  // COMPILED EXPRESSIONS & NUMERICAL ANALYSIS
  // =========================================================================
  const compiledSeq = useMemo(() => compileMathExpression(seqExpr, "n"), [seqExpr]);
  const seqParams = useMemo(() => ({ q: seqQ }), [seqQ]);

  const seqEstimate = useMemo(() => {
    if (!compiledSeq.ok) return null;
    const matchedPreset =
      currentSeqPreset && currentSeqPreset.expr === seqExpr
        ? currentSeqPreset.id
        : undefined;
    return estimateSequenceLimit(compiledSeq.evalFn, seqParams, matchedPreset);
  }, [compiledSeq, seqParams, currentSeqPreset, seqExpr]);

  const seqPoints = useMemo(() => {
    if (!compiledSeq.ok) return [];
    const pts: Array<{ n: number; y: number }> = [];
    const count = Math.min(seqVisibleCount, seqNMax);
    for (let n = 1; n <= count; n++) {
      const y = compiledSeq.evalFn(n, seqParams);
      if (Number.isFinite(y)) pts.push({ n, y });
    }
    return pts;
  }, [compiledSeq, seqVisibleCount, seqNMax, seqParams]);

  const seqTableRows = useMemo(() => {
    const ns = [10, 50, 100, 1000, 10000];
    if (!compiledSeq.ok) return ns.map((n) => ({ n, val: NaN }));
    return ns.map((n) => ({ n, val: compiledSeq.evalFn(n, seqParams) }));
  }, [compiledSeq, seqParams]);

  const compiledFunc = useMemo(() => compileMathExpression(funcExpr, "x"), [funcExpr]);
  const currentDelta = DELTA_PRESET_VALUES[funcDeltaIdx] ?? 0.5;

  const funcPointAnalysis = useMemo(() => {
    if (!compiledFunc.ok) return null;
    return estimateOneSidedLimitsAtPoint(compiledFunc.evalFn, funcX0);
  }, [compiledFunc, funcX0]);

  const funcInfAnalysis = useMemo(() => {
    if (!compiledFunc.ok) return null;
    return estimateLimitsAtInfinity(compiledFunc.evalFn);
  }, [compiledFunc]);

  const casioPointRows = useMemo(() => {
    const steps = [0.1, 0.01, 0.001, 0.0001];
    if (!compiledFunc.ok) return [];
    return steps.map((d) => {
      const xLeft = funcX0 - d;
      const xRight = funcX0 + d;
      return {
        d,
        xLeft,
        yLeft: compiledFunc.evalFn(xLeft),
        xRight,
        yRight: compiledFunc.evalFn(xRight),
      };
    });
  }, [compiledFunc, funcX0]);

  const casioInfRows = useMemo(() => {
    const steps = [10, 100, 1000, 10000];
    if (!compiledFunc.ok) return [];
    return steps.map((s) => ({
      s,
      xNeg: -s,
      yNeg: compiledFunc.evalFn(-s),
      xPos: s,
      yPos: compiledFunc.evalFn(s),
    }));
  }, [compiledFunc]);

  const compiledContMain = useMemo(
    () => compileMathExpression(currentContPreset.exprMain, "x"),
    [currentContPreset]
  );
  const compiledContAlt = useMemo(
    () => compileMathExpression(currentContPreset.exprAlt, "x"),
    [currentContPreset]
  );

  const continuityAnalysis = useMemo(() => {
    if (!compiledContMain.ok || !compiledContAlt.ok) return null;
    return analyzeContinuityAtPoint(
      currentContPreset,
      compiledContMain.evalFn,
      compiledContAlt.evalFn,
      contM
    );
  }, [currentContPreset, compiledContMain, compiledContAlt, contM]);

  // =========================================================================
  // ACTIVE VIEWBOUNDS + ZOOM / PAN / RESET
  // =========================================================================
  const activeBounds: ViewBoxBounds =
    activeTab === "sequence"
      ? seqView
      : activeTab === "function_limit"
      ? funcView
      : contView;

  const setActiveBounds = useCallback(
    (updater: (prev: ViewBoxBounds) => ViewBoxBounds) => {
      if (activeTab === "sequence") setSeqView(updater);
      else if (activeTab === "function_limit") setFuncView(updater);
      else setContView(updater);
    },
    [activeTab]
  );

  const handleZoom = (factor: number) => {
    setActiveBounds((b) => {
      const cx = (b.xMin + b.xMax) / 2;
      const cy = (b.yMin + b.yMax) / 2;
      const hx = ((b.xMax - b.xMin) / 2) * factor;
      const hy = ((b.yMax - b.yMin) / 2) * factor;
      if (hx < 0.05 || hx > 5000 || hy < 0.05 || hy > 5000) return b;
      return {
        xMin: activeTab === "sequence" ? Math.max(0, cx - hx) : cx - hx,
        xMax: cx + hx,
        yMin: cy - hy,
        yMax: cy + hy,
      };
    });
  };

  const handleResetView = () => {
    if (activeTab === "sequence") {
      const p = currentSeqPreset;
      setSeqView({
        xMin: 0,
        xMax: seqNMax + 2,
        yMin: p ? p.yRange[0] : -2,
        yMax: p ? p.yRange[1] : 3,
      });
    } else if (activeTab === "function_limit") {
      const p = currentFuncPreset;
      setFuncView({
        xMin: p ? p.xRange[0] : funcX0 - 4,
        xMax: p ? p.xRange[1] : funcX0 + 4,
        yMin: p ? p.yRange[0] : -5,
        yMax: p ? p.yRange[1] : 5,
      });
    } else {
      setContView({
        xMin: currentContPreset.xRange[0],
        xMax: currentContPreset.xRange[1],
        yMin: currentContPreset.yRange[0],
        yMax: currentContPreset.yRange[1],
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startBounds: activeBounds,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = SVG_W / Math.max(1, rect.width);
    const scaleY = SVG_H / Math.max(1, rect.height);
    const dxSvg = (e.clientX - dragRef.current.startClientX) * scaleX;
    const dySvg = (e.clientY - dragRef.current.startClientY) * scaleY;

    const sb = dragRef.current.startBounds;
    const dxMath = -(dxSvg / PLOT_W) * (sb.xMax - sb.xMin);
    const dyMath = (dySvg / PLOT_H) * (sb.yMax - sb.yMin);

    setActiveBounds(() => {
      let nextXMin = sb.xMin + dxMath;
      let nextXMax = sb.xMax + dxMath;
      if (activeTab === "sequence" && nextXMin < 0) {
        const span = nextXMax - nextXMin;
        nextXMin = 0;
        nextXMax = span;
      }
      return {
        xMin: nextXMin,
        xMax: nextXMax,
        yMin: sb.yMin + dyMath,
        yMax: sb.yMax + dyMath,
      };
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    handleZoom(e.deltaY > 0 ? 1.15 : 0.87);
  };

  // Coordinate mapping helpers
  const toSvgX = (x: number) =>
    PAD_L +
    ((x - activeBounds.xMin) / Math.max(1e-9, activeBounds.xMax - activeBounds.xMin)) *
      PLOT_W;
  const toSvgY = (y: number) =>
    PAD_T +
    ((activeBounds.yMax - y) / Math.max(1e-9, activeBounds.yMax - activeBounds.yMin)) *
      PLOT_H;

  const xTicks = useMemo(
    () => generateTicks(activeBounds.xMin, activeBounds.xMax, 8),
    [activeBounds.xMin, activeBounds.xMax]
  );
  const yTicks = useMemo(
    () => generateTicks(activeBounds.yMin, activeBounds.yMax, 6),
    [activeBounds.yMin, activeBounds.yMax]
  );

  // =========================================================================
  // SVG & PNG (2x) EXPORT
  // =========================================================================
  const serializeSvg = (includeBg: boolean): string | null => {
    if (!svgRef.current) return null;
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(SVG_W));
    clone.setAttribute("height", String(SVG_H));
    if (!includeBg) {
      const bgRect = clone.querySelector("[data-svg-bg='true']");
      if (bgRect) bgRect.setAttribute("fill", "none");
    }
    return new XMLSerializer().serializeToString(clone);
  };

  const handleExportSvg = () => {
    const svgStr = serializeSvg(!transparentExport);
    if (!svgStr) return;
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gioi-han-lien-tuc-${activeTab}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã tải đồ thị vector SVG sắc nét!");
  };

  const handleExportPng = () => {
    const svgStr = serializeSvg(!transparentExport);
    if (!svgStr) return;
    const img = new Image();
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const scale = 2; // 2x Retina crisp PNG
      const canvas = document.createElement("canvas");
      canvas.width = SVG_W * scale;
      canvas.height = SVG_H * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (!transparentExport) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, SVG_W, SVG_H);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `gioi-han-lien-tuc-${activeTab}-2x.png`;
        a.click();
        URL.revokeObjectURL(pngUrl);
        showToast("Đã xuất ảnh PNG chất lượng cao (2×)!");
      }, "image/png");
    };
    img.src = url;
  };

  // =========================================================================
  // CURVE PATHS (Tab 2 & Tab 3)
  // =========================================================================
  const funcCurvePaths = useMemo(() => {
    if (activeTab !== "function_limit" || !compiledFunc.ok) return [];
    return buildCurvePaths(
      (x) => compiledFunc.evalFn(x),
      activeBounds.xMin,
      activeBounds.xMax,
      activeBounds.yMin,
      activeBounds.yMax,
      toSvgX,
      toSvgY,
      580
    );
  }, [activeTab, compiledFunc, activeBounds]);

  const contLeftPaths = useMemo(() => {
    if (activeTab !== "continuity" || !compiledContMain.ok || !compiledContAlt.ok)
      return [];
    const x0 = currentContPreset.x0;
    const fn =
      currentContPreset.kind === "hole_fill"
        ? (x: number) => compiledContMain.evalFn(x, { m: contM })
        : (x: number) => compiledContAlt.evalFn(x, { m: contM });
    const rightBound = Math.min(activeBounds.xMax, x0 - 1e-4);
    if (rightBound <= activeBounds.xMin) return [];
    return buildCurvePaths(
      fn,
      activeBounds.xMin,
      rightBound,
      activeBounds.yMin,
      activeBounds.yMax,
      toSvgX,
      toSvgY,
      300
    );
  }, [activeTab, currentContPreset, compiledContMain, compiledContAlt, contM, activeBounds]);

  const contRightPaths = useMemo(() => {
    if (activeTab !== "continuity" || !compiledContMain.ok) return [];
    const x0 = currentContPreset.x0;
    const fn = (x: number) => compiledContMain.evalFn(x, { m: contM });
    const leftBound = Math.max(activeBounds.xMin, x0 + 1e-4);
    if (leftBound >= activeBounds.xMax) return [];
    return buildCurvePaths(
      fn,
      leftBound,
      activeBounds.xMax,
      activeBounds.yMin,
      activeBounds.yMax,
      toSvgX,
      toSvgY,
      300
    );
  }, [activeTab, currentContPreset, compiledContMain, contM, activeBounds]);

  // =========================================================================
  // SOLUTION MARKDOWN
  // =========================================================================
  const solutionMarkdown = useMemo(() => {
    if (activeTab === "sequence") {
      if (!seqEstimate) return "";
      const isPresetMatch = currentSeqPreset && currentSeqPreset.expr === seqExpr;
      const exprLatex = isPresetMatch
        ? currentSeqPreset.latexExpr
        : `u_n = ${rawExprToLatex(seqExpr)}`;
      return generateSeqSolutionMarkdown(
        exprLatex,
        seqEstimate,
        isPresetMatch ? currentSeqPreset.hintMarkdown : undefined,
        isPresetMatch && currentSeqPreset.hasParamQ ? seqQ : undefined
      );
    }
    if (activeTab === "function_limit") {
      if (!funcPointAnalysis || !funcInfAnalysis) return "";
      const isPresetMatch = currentFuncPreset && currentFuncPreset.expr === funcExpr;
      const exprLatex = isPresetMatch
        ? currentFuncPreset.latexExpr
        : `f(x) = ${rawExprToLatex(funcExpr)}`;
      return generateFuncLimitSolutionMarkdown(
        exprLatex,
        funcMode,
        funcX0,
        funcPointAnalysis,
        funcInfAnalysis,
        isPresetMatch ? currentFuncPreset.hintMarkdown : undefined
      );
    }
    if (!continuityAnalysis) return "";
    return generateContinuitySolutionMarkdown(currentContPreset, continuityAnalysis);
  }, [
    activeTab,
    seqEstimate,
    currentSeqPreset,
    seqExpr,
    seqQ,
    funcPointAnalysis,
    funcInfAnalysis,
    currentFuncPreset,
    funcExpr,
    funcMode,
    funcX0,
    continuityAnalysis,
    currentContPreset,
  ]);

  const hideResults = teachingMode && !revealAnswer;

  // Axis screen positions
  const axisXScreenY = Math.min(
    SVG_H - PAD_B,
    Math.max(PAD_T, toSvgY(0))
  );
  const axisYScreenX = Math.min(
    SVG_W - PAD_R,
    Math.max(PAD_L, toSvgX(0))
  );

  // Moving points for Tab 2
  const mMinus = useMemo(() => {
    if (activeTab !== "function_limit" || funcMode !== "point" || !compiledFunc.ok)
      return null;
    const x = funcX0 - currentDelta;
    const y = compiledFunc.evalFn(x);
    return Number.isFinite(y) ? { x, y } : null;
  }, [activeTab, funcMode, compiledFunc, funcX0, currentDelta]);

  const mPlus = useMemo(() => {
    if (activeTab !== "function_limit" || funcMode !== "point" || !compiledFunc.ok)
      return null;
    const x = funcX0 + currentDelta;
    const y = compiledFunc.evalFn(x);
    return Number.isFinite(y) ? { x, y } : null;
  }, [activeTab, funcMode, compiledFunc, funcX0, currentDelta]);

  const handleAutoSnapM = () => {
    if (currentContPreset.targetM !== null) {
      setContM(currentContPreset.targetM);
      showToast(
        `Đã tự động khớp tham số m = ${formatVnNumber(currentContPreset.targetM, 2)}!`
      );
    } else {
      showToast("Hàm này gián đoạn không khử được — không tồn tại m để liên tục!");
    }
  };

  const handleMSliderChange = (val: number) => {
    // Gentle magnetic snap when very close to exact targetM
    if (
      currentContPreset.targetM !== null &&
      Math.abs(val - currentContPreset.targetM) <= 0.08
    ) {
      setContM(currentContPreset.targetM);
    } else {
      setContM(Number(val.toFixed(2)));
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Toast Notification */}
      {exportToast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{exportToast}</span>
        </div>
      )}

      {/* Header & Top Mode Tabs */}
      <div className="bg-gradient-to-r from-teal-700 via-cyan-700 to-slate-800 text-white px-4 sm:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-cyan-200" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2 flex-wrap">
                <span>Giới hạn &amp; Hàm số liên tục (Toán 11)</span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-white/15 text-cyan-100 rounded-md border border-white/20">
                  GDPT 2018 • SVG Tương tác
                </span>
              </h2>
              <p className="text-xs text-cyan-100/90 mt-0.5">
                <MathView
                  inline
                  className="inline text-cyan-100/90"
                  content="Trực quan hóa dải hội tụ $\varepsilon$, điểm tiến gần $M^-/M^+$ kèm bảng Casio CALC và khớp tham số $m$ liên tục"
                />
              </p>
            </div>
          </div>

          {/* Teaching Mode Toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setTeachingMode((prev) => !prev);
                setRevealAnswer(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                teachingMode
                  ? "bg-amber-400 text-slate-950 border-amber-300 shadow-xs"
                  : "bg-white/10 text-white border-white/20 hover:bg-white/20"
              }`}
              title="Chế độ Giảng dạy: Ẩn kết luận giới hạn và lời giải 3 bước để học sinh tự dự đoán từ đồ thị"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>{teachingMode ? "Chế độ Giảng dạy: BẬT" : "Chế độ Giảng dạy"}</span>
            </button>
            {teachingMode && (
              <button
                onClick={() => setRevealAnswer((v) => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all cursor-pointer shadow-xs"
              >
                {revealAnswer ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" /> Ẩn đáp án
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Hiện đáp án
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 3 Internal Sub-Tabs */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            onClick={() => {
              setActiveTab("sequence");
              setRevealAnswer(false);
            }}
            className={`px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer border flex items-center justify-between gap-2 ${
              activeTab === "sequence"
                ? "bg-white text-teal-800 border-white shadow-sm"
                : "bg-white/10 text-white border-white/15 hover:bg-white/20"
            }`}
          >
            <div>
              <div className="text-xs font-black">1. Giới hạn dãy số</div>
              <div
                className={`text-[11px] mt-0.5 ${
                  activeTab === "sequence" ? "text-slate-500" : "text-cyan-100/80"
                }`}
              >
                <MathView
                  inline
                  className="inline"
                  content="Đồ thị điểm $(n;\, u_n)$ &amp; dải $\varepsilon$"
                />
              </div>
            </div>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                activeTab === "sequence"
                  ? "bg-teal-50 text-teal-700"
                  : "bg-white/15 text-white"
              }`}
            >
              <MathView inline className="inline" content="$\lim u_n$" />
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("function_limit");
              setRevealAnswer(false);
            }}
            className={`px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer border flex items-center justify-between gap-2 ${
              activeTab === "function_limit"
                ? "bg-white text-cyan-800 border-white shadow-sm"
                : "bg-white/10 text-white border-white/15 hover:bg-white/20"
            }`}
          >
            <div>
              <div className="text-xs font-black">2. Giới hạn hàm số</div>
              <div
                className={`text-[11px] mt-0.5 ${
                  activeTab === "function_limit" ? "text-slate-500" : "text-cyan-100/80"
                }`}
              >
                <MathView
                  inline
                  className="inline"
                  content="$M^-,\, M^+$ &amp; Bảng Casio CALC"
                />
              </div>
            </div>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                activeTab === "function_limit"
                  ? "bg-cyan-50 text-cyan-700"
                  : "bg-white/15 text-white"
              }`}
            >
              <MathView inline className="inline" content="$\lim f(x)$" />
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("continuity");
              setRevealAnswer(false);
            }}
            className={`px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer border flex items-center justify-between gap-2 ${
              activeTab === "continuity"
                ? "bg-white text-emerald-800 border-white shadow-sm"
                : "bg-white/10 text-white border-white/15 hover:bg-white/20"
            }`}
          >
            <div>
              <div className="text-xs font-black">
                3. Hàm số liên tục tại{" "}
                <MathView inline className="inline" content="$x_0$" />
              </div>
              <div
                className={`text-[11px] mt-0.5 ${
                  activeTab === "continuity" ? "text-slate-500" : "text-cyan-100/80"
                }`}
              >
                <MathView
                  inline
                  className="inline"
                  content="Kéo thanh trượt $m$ nối liền đồ thị"
                />
              </div>
            </div>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                activeTab === "continuity"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-white/15 text-white"
              }`}
            >
              <MathView inline className="inline" content="Tham số $m$" />
            </span>
          </button>
        </div>
      </div>

      {/* Main Responsive Workspace: 30% Controls Left / 70% Interactive Graph & Tables Right */}
      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 bg-slate-50/70">
        {/* ================= LEFT PANEL (~30% = 4 cols) ================= */}
        <div className="lg:col-span-4 space-y-4">
          {/* ---------- TAB 1 CONTROLS ---------- */}
          {activeTab === "sequence" && (
            <>
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                    Ví dụ chuẩn SGK Toán 11
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">5 mẫu</span>
                </div>
                <div className="space-y-1.5">
                  {SEQUENCE_PRESETS.map((p) => {
                    const isSelected = seqPresetId === p.id && seqExpr === p.expr;
                    return (
                      <button
                        key={p.id}
                        onClick={() => selectSeqPreset(p.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all cursor-pointer space-y-1 ${
                          isSelected
                            ? "bg-teal-50 border-teal-400 text-teal-900 shadow-2xs"
                            : "bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={isSelected ? "font-extrabold text-teal-900" : "font-semibold text-slate-700"}>
                            {p.titleText}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                            <MathView inline className="inline" content={p.badgeLatex} />
                          </span>
                        </div>
                        <div className="text-[13px] text-slate-900 pl-0.5 overflow-x-auto leading-snug">
                          <MathView inline className="inline" content={`$${p.latexExpr}$`} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
                  Tùy chỉnh dãy số &amp; Dải hội tụ
                </h3>

                {/* Custom Expression */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Nhập công thức tổng quát{" "}
                    <MathView inline className="inline" content="$u_n$" /> (theo biến{" "}
                    <MathView inline className="inline" content="$n$" />):
                  </label>
                  <input
                    type="text"
                    value={seqExpr}
                    onChange={(e) => setSeqExpr(e.target.value)}
                    placeholder="VD: (3n-1)/(n+2), sqrt(n^2+n)-n"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  {compiledSeq.ok && seqExpr.trim() && (
                    <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-teal-50/70 border border-teal-200/80 flex items-center justify-between gap-2 text-teal-950 overflow-x-auto">
                      <span className="text-[11px] font-semibold text-teal-700 shrink-0">
                        Đang vẽ:
                      </span>
                      <MathView
                        inline
                        className="inline text-sm"
                        content={`$${
                          currentSeqPreset && currentSeqPreset.expr === seqExpr
                            ? currentSeqPreset.latexExpr
                            : `u_n = ${rawExprToLatex(seqExpr)}`
                        }$`}
                      />
                    </div>
                  )}
                  {!compiledSeq.ok && "error" in compiledSeq && (
                    <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      {compiledSeq.error}
                    </p>
                  )}
                </div>

                {/* Parameter q slider for q^n */}
                {(seqExpr.includes("q") || currentSeqPreset?.hasParamQ) && (
                  <div className="p-3 rounded-lg bg-cyan-50/70 border border-cyan-200 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-cyan-900">
                      <span>
                        Tham số công bội <MathView inline className="inline" content="$q$" />
                      </span>
                      <span className="bg-white px-2 py-0.5 rounded border border-cyan-200 inline-flex items-center gap-1">
                        <MathView inline className="inline" content="$q =$" />
                        <span className="font-mono">{formatVnNumber(seqQ, 2)}</span>
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1.5}
                      max={1.5}
                      step={0.05}
                      value={seqQ}
                      onChange={(e) => setSeqQ(parseFloat(e.target.value))}
                      className="w-full accent-cyan-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-cyan-800/80">
                      <span>-1,5 (Dao động)</span>
                      <MathView inline className="inline" content="$|q| < 1$ (Về $0$)" />
                      <MathView inline className="inline" content="$+1{,}5$ ($+\infty$)" />
                    </div>
                  </div>
                )}

                {/* n_max Slider + Play/Pause */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>
                      Số hạng hiển thị (<MathView inline className="inline" content="$n_{\max}$" />)
                    </span>
                    <span className="font-mono text-teal-700">
                      {seqVisibleCount} / {seqNMax}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={200}
                    step={5}
                    value={seqNMax}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setSeqNMax(val);
                      setSeqVisibleCount(val);
                      setSeqView((prev) => ({ ...prev, xMin: 0, xMax: val + 2 }));
                    }}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        if (!seqPlaying && seqVisibleCount >= seqNMax) {
                          setSeqVisibleCount(1);
                        }
                        setSeqPlaying((p) => !p);
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {seqPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Tạm dừng
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Chạy hoạt ảnh điểm
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setSeqPlaying(false);
                        setSeqVisibleCount(seqNMax);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      title="Hiện toàn bộ điểm"
                    >
                      Đủ
                    </button>
                  </div>
                </div>

                {/* Limit line & Epsilon band */}
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer">
                    <span>
                      Hiện đường giới hạn{" "}
                      <MathView inline className="inline" content="$y = L$" />
                    </span>
                    <input
                      type="checkbox"
                      checked={seqShowLimitLine}
                      onChange={(e) => setSeqShowLimitLine(e.target.checked)}
                      className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer">
                    <span>
                      Hiện dải hội tụ{" "}
                      <MathView inline className="inline" content="$(L - \varepsilon;\; L + \varepsilon)$" />
                    </span>
                    <input
                      type="checkbox"
                      checked={seqShowEpsilonBand}
                      onChange={(e) => setSeqShowEpsilonBand(e.target.checked)}
                      className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                    />
                  </label>

                  {seqShowEpsilonBand && (
                    <div className="pl-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800">
                        <span>
                          Bán kính <MathView inline className="inline" content="$\varepsilon$" />
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MathView inline className="inline" content="$\varepsilon =$" />
                          <span className="font-mono">{formatVnNumber(seqEpsilon, 2)}</span>
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={seqEpsilon}
                        onChange={(e) => setSeqEpsilon(parseFloat(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ---------- TAB 2 CONTROLS ---------- */}
          {activeTab === "function_limit" && (
            <>
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-600" />
                    Ví dụ chuẩn SGK Toán 11
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">4 mẫu</span>
                </div>
                <div className="space-y-1.5">
                  {FUNC_LIMIT_PRESETS.map((p, idx) => {
                    const isSelected = funcPresetId === p.id && funcExpr === p.expr;
                    return (
                      <button
                        key={p.id}
                        onClick={() => selectFuncPreset(p.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all cursor-pointer space-y-1 ${
                          isSelected
                            ? "bg-cyan-50 border-cyan-400 text-cyan-900 shadow-2xs"
                            : "bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={isSelected ? "font-extrabold text-cyan-900" : "font-semibold text-slate-700"}>
                            {idx + 1}.{" "}
                            <MathView inline className="inline" content={p.titleLatex} />
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                            <MathView inline className="inline" content={p.badgeLatex} />
                          </span>
                        </div>
                        <div className="text-[13px] text-slate-900 pl-0.5 overflow-x-auto leading-snug">
                          <MathView inline className="inline" content={`$${p.latexExpr}$`} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-600" />
                  <span>
                    Cấu hình hàm số{" "}
                    <MathView inline className="inline normal-case" content="$f(x)$" /> &amp; điểm tiến tới
                  </span>
                </h3>

                {/* Mode switcher */}
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-lg">
                  <button
                    onClick={() => setFuncMode("point")}
                    className={`py-1.5 rounded-md text-xs font-bold cursor-pointer transition-all ${
                      funcMode === "point"
                        ? "bg-white text-cyan-800 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tại điểm <MathView inline className="inline" content="$x \to x_0$" />
                  </button>
                  <button
                    onClick={() => setFuncMode("infinity")}
                    className={`py-1.5 rounded-md text-xs font-bold cursor-pointer transition-all ${
                      funcMode === "infinity"
                        ? "bg-white text-cyan-800 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tại vô cực <MathView inline className="inline" content="$x \to \pm\infty$" />
                  </button>
                </div>

                {/* Custom f(x) */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Nhập hàm số <MathView inline className="inline" content="$f(x)$" /> (hỗ trợ{" "}
                    <code className="font-mono text-[10px]">x^2, sqrt(x), |x-1|, sin(x)</code>):
                  </label>
                  <input
                    type="text"
                    value={funcExpr}
                    onChange={(e) => setFuncExpr(e.target.value)}
                    placeholder="VD: (x^2-4)/(x-2), sin(x)/x"
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  {compiledFunc.ok && funcExpr.trim() && (
                    <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-cyan-50/70 border border-cyan-200/80 flex items-center justify-between gap-2 text-cyan-950 overflow-x-auto">
                      <span className="text-[11px] font-semibold text-cyan-700 shrink-0">
                        Đang vẽ:
                      </span>
                      <MathView
                        inline
                        className="inline text-sm"
                        content={`$${
                          currentFuncPreset && currentFuncPreset.expr === funcExpr
                            ? currentFuncPreset.latexExpr
                            : `f(x) = ${rawExprToLatex(funcExpr)}`
                        }$`}
                      />
                    </div>
                  )}
                  {!compiledFunc.ok && "error" in compiledFunc && (
                    <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      {compiledFunc.error}
                    </p>
                  )}
                </div>

                {funcMode === "point" && (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-bold text-slate-700 shrink-0">
                        Điểm xét <MathView inline className="inline" content="$x_0 =$" />
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        value={funcX0}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (Number.isFinite(v)) setFuncX0(v);
                        }}
                        className="w-28 px-2.5 py-1.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg text-right focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>

                    {/* Delta Slider + Animation */}
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span>
                          Độ lệch tiến gần <MathView inline className="inline" content="$\delta$" />
                        </span>
                        <span className="text-cyan-700 bg-white px-2 py-0.5 rounded border border-cyan-200 inline-flex items-center gap-1">
                          <MathView inline className="inline" content="$\delta =$" />
                          <span className="font-mono">{formatVnNumber(currentDelta, 4)}</span>
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={DELTA_PRESET_VALUES.length - 1}
                        step={1}
                        value={funcDeltaIdx}
                        onChange={(e) => setFuncDeltaIdx(parseInt(e.target.value, 10))}
                        className="w-full accent-cyan-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>
                          Xa (<MathView inline className="inline" content="$\delta = 2$" />)
                        </span>
                        <span>
                          Rất gần (<MathView inline className="inline" content="$\delta = 0{,}001$" />)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => {
                            if (!funcPlaying && funcDeltaIdx >= DELTA_PRESET_VALUES.length - 1) {
                              setFuncDeltaIdx(0);
                            }
                            setFuncPlaying((p) => !p);
                          }}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          {funcPlaying ? (
                            <>
                              <Pause className="w-3.5 h-3.5" /> Dừng tiến gần
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" />
                              <span>
                                Cho <MathView inline className="inline" content="$M^-,\, M^+$" /> tiến về{" "}
                                <MathView inline className="inline" content="$x_0$" />
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                      {/* Live Coordinates */}
                      <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                        <div className="p-2 rounded bg-blue-50 border border-blue-200 text-blue-900">
                          <div className="font-extrabold">
                            <MathView inline className="inline" content="$M^-$" /> (Bên trái)
                          </div>
                          <div className="text-[10px] mt-0.5 flex items-center gap-1">
                            <MathView inline className="inline" content="$x =$" />
                            <span className="font-mono">{formatVnNumber(funcX0 - currentDelta, 4)}</span>
                          </div>
                          <div className="text-[10px] font-bold flex items-center gap-1">
                            <MathView inline className="inline" content="$y =$" />
                            <span className="font-mono">{mMinus ? formatVnNumber(mMinus.y, 4) : "KXĐ"}</span>
                          </div>
                        </div>
                        <div className="p-2 rounded bg-orange-50 border border-orange-200 text-orange-900">
                          <div className="font-extrabold">
                            <MathView inline className="inline" content="$M^+$" /> (Bên phải)
                          </div>
                          <div className="text-[10px] mt-0.5 flex items-center gap-1">
                            <MathView inline className="inline" content="$x =$" />
                            <span className="font-mono">{formatVnNumber(funcX0 + currentDelta, 4)}</span>
                          </div>
                          <div className="text-[10px] font-bold flex items-center gap-1">
                            <MathView inline className="inline" content="$y =$" />
                            <span className="font-mono">{mPlus ? formatVnNumber(mPlus.y, 4) : "KXĐ"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {/* ---------- TAB 3 CONTROLS ---------- */}
          {activeTab === "continuity" && (
            <>
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                    Hàm cho bởi nhiều công thức (SGK 11)
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">3 mẫu</span>
                </div>
                <div className="space-y-1.5">
                  {CONTINUITY_PRESETS.map((p, idx) => (
                    <button
                      key={p.id}
                      onClick={() => selectContPreset(p.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        contPresetId === p.id
                          ? "bg-emerald-50 border-emerald-400 text-emerald-900 font-bold shadow-2xs"
                          : "bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span>
                        {idx + 1}.{" "}
                        <MathView inline className="inline" content={p.titleLatex} />
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                        <MathView inline className="inline" content={p.badgeLatex} />
                      </span>
                    </button>
                  ))}
                </div>

                {/* Display piecewise formula nicely */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs overflow-x-auto">
                  <MarkdownRenderer content={`$$${currentContPreset.latexPiecewise}$$`} />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      Điều chỉnh tham số{" "}
                      <MathView inline className="inline normal-case" content="$m$" />
                    </span>
                  </h3>
                  <span className="text-sm font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200 inline-flex items-center gap-1">
                    <MathView inline className="inline" content="$m =$" />
                    <span className="font-mono">{formatVnNumber(contM, 2)}</span>
                  </span>
                </div>

                <input
                  type="range"
                  min={currentContPreset.mRange[0]}
                  max={currentContPreset.mRange[1]}
                  step={currentContPreset.mStep}
                  value={contM}
                  onChange={(e) => handleMSliderChange(parseFloat(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>{formatVnNumber(currentContPreset.mRange[0], 1)}</span>
                  <span>Bước {formatVnNumber(currentContPreset.mStep, 1)}</span>
                  <span>{formatVnNumber(currentContPreset.mRange[1], 1)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAutoSnapM}
                    className="flex-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    <Magnet className="w-3.5 h-3.5" />
                    <span>
                      Tự động khớp <MathView inline className="inline" content="$m$" />
                    </span>
                  </button>
                  <button
                    onClick={() => setContM(currentContPreset.defaultM)}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    title="Đưa m về giá trị ban đầu"
                  >
                    Đặt lại
                  </button>
                </div>

                {/* Live Continuity Status Banner */}
                {continuityAnalysis && !hideResults && (
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all ${
                      continuityAnalysis.isContinuous
                        ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                        : "bg-rose-50 border-rose-300 text-rose-900"
                    }`}
                  >
                    {continuityAnalysis.isContinuous ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <div className="text-xs">
                      <div className="font-black">
                        {continuityAnalysis.isContinuous ? "Liên tục tại " : "Gián đoạn tại "}
                        <MathView
                          inline
                          className="inline"
                          content={`$x_0 = ${formatLatexNumber(continuityAnalysis.x0, 2)}$`}
                        />
                      </div>
                      <div className="text-[11px] opacity-85 mt-0.5">
                        {continuityAnalysis.isContinuous ? (
                          "Hai nhánh / điểm đặc đã khớp hoàn toàn không còn khoảng hở!"
                        ) : continuityAnalysis.gapDistance !== null ? (
                          <span>
                            Khoảng hở hiện tại:{" "}
                            <MathView inline className="inline" content="$\Delta y =$" />{" "}
                            <span className="font-mono font-bold">
                              {formatVnNumber(continuityAnalysis.gapDistance, 2)}
                            </span>
                          </span>
                        ) : (
                          <span>
                            Giới hạn một phía tiến ra vô cực — không thể nối liền bằng{" "}
                            <MathView inline className="inline" content="$m$" />.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* ================= RIGHT PANEL (~70% = 8 cols) ================= */}
        <div className="lg:col-span-8 space-y-4">
          {/* Interactive SVG Coordinate Card */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            {/* Canvas Toolbar */}
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-slate-800">
                  {activeTab === "sequence" ? (
                    <>
                      Đồ thị rời rạc trên hệ trục{" "}
                      <MathView inline className="inline" content="$Ony$" />
                    </>
                  ) : activeTab === "function_limit" ? (
                    <>
                      Đồ thị hàm số{" "}
                      <MathView inline className="inline" content="$y = f(x)$" /> trên hệ trục{" "}
                      <MathView inline className="inline" content="$Oxy$" />
                    </>
                  ) : (
                    <>
                      Đồ thị kiểm tra tính liên tục tại{" "}
                      <MathView inline className="inline" content="$x_0$" />
                    </>
                  )}
                </span>
                <span className="hidden sm:inline text-[11px] text-slate-400">
                  • Kéo chuột để di chuyển, cuộn để zoom
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => handleZoom(0.78)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Phóng to"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleZoom(1.28)}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleResetView}
                  className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  title="Đặt lại góc nhìn chuẩn"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
                <div className="h-4 w-px bg-slate-200 mx-0.5" />
                <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer select-none px-1">
                  <input
                    type="checkbox"
                    checked={transparentExport}
                    onChange={(e) => setTransparentExport(e.target.checked)}
                    className="w-3.5 h-3.5 accent-teal-600 cursor-pointer"
                  />
                  <span>Nền trong</span>
                </label>
                <button
                  onClick={handleExportPng}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title="Tải ảnh PNG độ phân giải 2× để chèn vào Word/PowerPoint"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> PNG (2×)
                </button>
                <button
                  onClick={handleExportSvg}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  title="Tải đồ thị vector SVG"
                >
                  <FileCode2 className="w-3.5 h-3.5" /> SVG
                </button>
              </div>
            </div>

            {/* Interactive SVG Plot */}
            <div className="relative select-none bg-white">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-auto block cursor-grab active:cursor-grabbing touch-none"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
              >
                <defs>
                  <clipPath id="limits-plot-clip">
                    <rect x={PAD_L} y={PAD_T} width={PLOT_W} height={PLOT_H} />
                  </clipPath>
                  <marker
                    id="axis-arrow"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#334155" />
                  </marker>
                </defs>

                {/* White Background */}
                <rect
                  data-svg-bg="true"
                  x={0}
                  y={0}
                  width={SVG_W}
                  height={SVG_H}
                  fill="#ffffff"
                />

                {/* Grid Lines */}
                <g stroke="#e2e8f0" strokeWidth={1}>
                  {xTicks.map((tx) => {
                    const sx = toSvgX(tx);
                    if (sx < PAD_L - 1 || sx > SVG_W - PAD_R + 1) return null;
                    return (
                      <line
                        key={`gx-${tx}`}
                        x1={sx}
                        y1={PAD_T}
                        x2={sx}
                        y2={SVG_H - PAD_B}
                      />
                    );
                  })}
                  {yTicks.map((ty) => {
                    const sy = toSvgY(ty);
                    if (sy < PAD_T - 1 || sy > SVG_H - PAD_B + 1) return null;
                    return (
                      <line
                        key={`gy-${ty}`}
                        x1={PAD_L}
                        y1={sy}
                        x2={SVG_W - PAD_R}
                        y2={sy}
                      />
                    );
                  })}
                </g>

                {/* Plot border */}
                <rect
                  x={PAD_L}
                  y={PAD_T}
                  width={PLOT_W}
                  height={PLOT_H}
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth={1}
                />

                {/* Coordinate Axes */}
                <g stroke="#334155" strokeWidth={1.6}>
                  <line
                    x1={PAD_L}
                    y1={axisXScreenY}
                    x2={SVG_W - PAD_R + 8}
                    y2={axisXScreenY}
                    markerEnd="url(#axis-arrow)"
                  />
                  <line
                    x1={axisYScreenX}
                    y1={SVG_H - PAD_B}
                    x2={axisYScreenX}
                    y2={PAD_T - 8}
                    markerEnd="url(#axis-arrow)"
                  />
                </g>

                {/* Axis Labels */}
                <text
                  x={SVG_W - PAD_R + 10}
                  y={axisXScreenY + 4}
                  fontSize={15}
                  fontWeight={700}
                  fontStyle="italic"
                  fontFamily="'Times New Roman', Georgia, serif"
                  fill="#0f172a"
                >
                  {activeTab === "sequence" ? "n" : "x"}
                </text>
                <text
                  x={axisYScreenX + 8}
                  y={PAD_T - 5}
                  fontSize={15}
                  fontWeight={700}
                  fontStyle="italic"
                  fontFamily="'Times New Roman', Georgia, serif"
                  fill="#0f172a"
                >
                  {activeTab === "sequence" ? (
                    <>
                      u
                      <tspan dy="3" fontSize={10.5} fontStyle="italic">
                        n
                      </tspan>
                    </>
                  ) : (
                    "y"
                  )}
                </text>

                {/* Tick Labels */}
                <g fontSize={10.5} fill="#475569" fontFamily="ui-monospace, monospace">
                  {xTicks.map((tx) => {
                    const sx = toSvgX(tx);
                    if (sx < PAD_L + 4 || sx > SVG_W - PAD_R - 4) return null;
                    return (
                      <text
                        key={`lx-${tx}`}
                        x={sx}
                        y={SVG_H - PAD_B + 16}
                        textAnchor="middle"
                      >
                        {formatVnNumber(tx, 2)}
                      </text>
                    );
                  })}
                  {yTicks.map((ty) => {
                    const sy = toSvgY(ty);
                    if (sy < PAD_T + 6 || sy > SVG_H - PAD_B - 4) return null;
                    return (
                      <text
                        key={`ly-${ty}`}
                        x={PAD_L - 8}
                        y={sy + 3.5}
                        textAnchor="end"
                      >
                        {formatVnNumber(ty, 2)}
                      </text>
                    );
                  })}
                </g>

                {/* ================= CLIPPED PLOT CONTENT ================= */}
                <g clipPath="url(#limits-plot-clip)">
                  {/* ----- TAB 1 PLOT: SEQUENCE POINTS + EPSILON BAND ----- */}
                  {activeTab === "sequence" && (
                    <>
                      {/* Epsilon Band */}
                      {!hideResults &&
                        seqShowEpsilonBand &&
                        seqEstimate?.kind === "finite" &&
                        seqEstimate.limitValue !== null && (
                          <>
                            <rect
                              x={PAD_L}
                              y={toSvgY(seqEstimate.limitValue + seqEpsilon)}
                              width={PLOT_W}
                              height={Math.max(
                                1,
                                toSvgY(seqEstimate.limitValue - seqEpsilon) -
                                  toSvgY(seqEstimate.limitValue + seqEpsilon)
                              )}
                              fill="#10b981"
                              fillOpacity={0.14}
                            />
                            <line
                              x1={PAD_L}
                              y1={toSvgY(seqEstimate.limitValue + seqEpsilon)}
                              x2={SVG_W - PAD_R}
                              y2={toSvgY(seqEstimate.limitValue + seqEpsilon)}
                              stroke="#10b981"
                              strokeWidth={1.1}
                              strokeDasharray="4 4"
                            />
                            <line
                              x1={PAD_L}
                              y1={toSvgY(seqEstimate.limitValue - seqEpsilon)}
                              x2={SVG_W - PAD_R}
                              y2={toSvgY(seqEstimate.limitValue - seqEpsilon)}
                              stroke="#10b981"
                              strokeWidth={1.1}
                              strokeDasharray="4 4"
                            />
                          </>
                        )}

                      {/* Limit Line y = L */}
                      {!hideResults &&
                        seqShowLimitLine &&
                        seqEstimate?.kind === "finite" &&
                        seqEstimate.limitValue !== null && (
                          <g>
                            <line
                              x1={PAD_L}
                              y1={toSvgY(seqEstimate.limitValue)}
                              x2={SVG_W - PAD_R}
                              y2={toSvgY(seqEstimate.limitValue)}
                              stroke="#dc2626"
                              strokeWidth={2}
                              strokeDasharray="7 4"
                            />
                            <rect
                              x={SVG_W - PAD_R - 92}
                              y={toSvgY(seqEstimate.limitValue) - 23}
                              width={88}
                              height={19}
                              rx={4}
                              fill="#fef2f2"
                              stroke="#fca5a5"
                            />
                            <text
                              x={SVG_W - PAD_R - 48}
                              y={toSvgY(seqEstimate.limitValue) - 9}
                              textAnchor="middle"
                              fontSize={12.5}
                              fontWeight={700}
                              fontFamily="'Times New Roman', Georgia, serif"
                              fill="#b91c1c"
                            >
                              <tspan fontStyle="italic">y</tspan> ={" "}
                              <tspan fontStyle="italic">L</tspan> ={" "}
                              {formatVnNumber(seqEstimate.limitValue, 2)}
                            </text>
                          </g>
                        )}

                      {/* Discrete Sequence Points (n, u_n) */}
                      {seqPoints.map((pt) => {
                        const sx = toSvgX(pt.n);
                        const sy = toSvgY(pt.y);
                        const insideBand =
                          !hideResults &&
                          seqShowEpsilonBand &&
                          seqEstimate?.kind === "finite" &&
                          seqEstimate.limitValue !== null &&
                          Math.abs(pt.y - seqEstimate.limitValue) <= seqEpsilon;
                        return (
                          <circle
                            key={pt.n}
                            cx={sx}
                            cy={sy}
                            r={seqNMax > 90 ? 2.6 : 3.8}
                            fill={insideBand ? "#059669" : "#0284c7"}
                            stroke="#ffffff"
                            strokeWidth={0.9}
                          />
                        );
                      })}
                    </>
                  )}

                  {/* ----- TAB 2 PLOT: FUNCTION LIMIT + M-, M+ ----- */}
                  {activeTab === "function_limit" && (
                    <>
                      {/* Vertical & Horizontal Asymptotes */}
                      {currentFuncPreset &&
                        currentFuncPreset.expr === funcExpr &&
                        currentFuncPreset.asymptoteX?.map((ax) => (
                          <g key={`vax-${ax}`}>
                            <line
                              x1={toSvgX(ax)}
                              y1={PAD_T}
                              x2={toSvgX(ax)}
                              y2={SVG_H - PAD_B}
                              stroke="#dc2626"
                              strokeWidth={1.6}
                              strokeDasharray="6 4"
                            />
                            <text
                              x={toSvgX(ax) + 6}
                              y={PAD_T + 16}
                              fontSize={12}
                              fontWeight={700}
                              fontFamily="'Times New Roman', Georgia, serif"
                              fill="#dc2626"
                            >
                              TCĐ: <tspan fontStyle="italic">x</tspan> = {formatVnNumber(ax, 2)}
                            </text>
                          </g>
                        ))}
                      {currentFuncPreset &&
                        currentFuncPreset.expr === funcExpr &&
                        currentFuncPreset.asymptoteY?.map((ay) => (
                          <g key={`hay-${ay}`}>
                            <line
                              x1={PAD_L}
                              y1={toSvgY(ay)}
                              x2={SVG_W - PAD_R}
                              y2={toSvgY(ay)}
                              stroke="#059669"
                              strokeWidth={1.6}
                              strokeDasharray="6 4"
                            />
                            <text
                              x={SVG_W - PAD_R - 96}
                              y={toSvgY(ay) - 7}
                              fontSize={12}
                              fontWeight={700}
                              fontFamily="'Times New Roman', Georgia, serif"
                              fill="#047857"
                            >
                              TCN: <tspan fontStyle="italic">y</tspan> = {formatVnNumber(ay, 2)}
                            </text>
                          </g>
                        ))}

                      {/* Vertical reference line at x0 in point mode */}
                      {funcMode === "point" && (
                        <line
                          x1={toSvgX(funcX0)}
                          y1={PAD_T}
                          x2={toSvgX(funcX0)}
                          y2={SVG_H - PAD_B}
                          stroke="#94a3b8"
                          strokeWidth={1.2}
                          strokeDasharray="4 4"
                        />
                      )}

                      {/* Function Curves */}
                      {funcCurvePaths.map((d, idx) => (
                        <path
                          key={idx}
                          d={d}
                          fill="none"
                          stroke="#0f766e"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ))}

                      {/* Hollow Hole Circle when undefined at x0 */}
                      {funcMode === "point" &&
                        funcPointAnalysis &&
                        !funcPointAnalysis.isDefinedAtX0 &&
                        funcPointAnalysis.left.kind === "finite" &&
                        funcPointAnalysis.left.value !== null && (
                          <circle
                            cx={toSvgX(funcX0)}
                            cy={toSvgY(funcPointAnalysis.left.value)}
                            r={5.5}
                            fill="#ffffff"
                            stroke="#dc2626"
                            strokeWidth={2.3}
                          />
                        )}
                      {funcMode === "point" &&
                        funcPointAnalysis &&
                        !funcPointAnalysis.isDefinedAtX0 &&
                        funcPointAnalysis.right.kind === "finite" &&
                        funcPointAnalysis.right.value !== null &&
                        (funcPointAnalysis.left.value === null ||
                          Math.abs(
                            funcPointAnalysis.right.value - funcPointAnalysis.left.value
                          ) > 1e-2) && (
                          <circle
                            cx={toSvgX(funcX0)}
                            cy={toSvgY(funcPointAnalysis.right.value)}
                            r={5.5}
                            fill="#ffffff"
                            stroke="#dc2626"
                            strokeWidth={2.3}
                          />
                        )}

                      {/* Moving M- (Blue) with dashed projections */}
                      {funcMode === "point" && mMinus && (
                        <g>
                          <line
                            x1={toSvgX(mMinus.x)}
                            y1={toSvgY(mMinus.y)}
                            x2={toSvgX(mMinus.x)}
                            y2={axisXScreenY}
                            stroke="#2563eb"
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                          />
                          <line
                            x1={toSvgX(mMinus.x)}
                            y1={toSvgY(mMinus.y)}
                            x2={axisYScreenX}
                            y2={toSvgY(mMinus.y)}
                            stroke="#2563eb"
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                          />
                          <circle
                            cx={toSvgX(mMinus.x)}
                            cy={toSvgY(mMinus.y)}
                            r={6}
                            fill="#2563eb"
                            stroke="#ffffff"
                            strokeWidth={2}
                          />
                          <text
                            x={toSvgX(mMinus.x) - 10}
                            y={toSvgY(mMinus.y) - 10}
                            textAnchor="end"
                            fontSize={14}
                            fontWeight={700}
                            fontFamily="'Times New Roman', Georgia, serif"
                            fill="#1d4ed8"
                          >
                            <tspan fontStyle="italic">M</tspan>
                            <tspan dy="-5" fontSize={10.5}>
                              −
                            </tspan>
                          </text>
                        </g>
                      )}

                      {/* Moving M+ (Orange) with dashed projections */}
                      {funcMode === "point" && mPlus && (
                        <g>
                          <line
                            x1={toSvgX(mPlus.x)}
                            y1={toSvgY(mPlus.y)}
                            x2={toSvgX(mPlus.x)}
                            y2={axisXScreenY}
                            stroke="#ea580c"
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                          />
                          <line
                            x1={toSvgX(mPlus.x)}
                            y1={toSvgY(mPlus.y)}
                            x2={axisYScreenX}
                            y2={toSvgY(mPlus.y)}
                            stroke="#ea580c"
                            strokeWidth={1.2}
                            strokeDasharray="3 3"
                          />
                          <circle
                            cx={toSvgX(mPlus.x)}
                            cy={toSvgY(mPlus.y)}
                            r={6}
                            fill="#ea580c"
                            stroke="#ffffff"
                            strokeWidth={2}
                          />
                          <text
                            x={toSvgX(mPlus.x) + 10}
                            y={toSvgY(mPlus.y) - 10}
                            textAnchor="start"
                            fontSize={14}
                            fontWeight={700}
                            fontFamily="'Times New Roman', Georgia, serif"
                            fill="#c2410c"
                          >
                            <tspan fontStyle="italic">M</tspan>
                            <tspan dy="-5" fontSize={10.5}>
                              +
                            </tspan>
                          </text>
                        </g>
                      )}
                    </>
                  )}

                  {/* ----- TAB 3 PLOT: CONTINUITY WITH PARAMETER m ----- */}
                  {activeTab === "continuity" && continuityAnalysis && (
                    <>
                      {/* Vertical line x = x0 */}
                      <line
                        x1={toSvgX(currentContPreset.x0)}
                        y1={PAD_T}
                        x2={toSvgX(currentContPreset.x0)}
                        y2={SVG_H - PAD_B}
                        stroke={
                          currentContPreset.asymptoteX?.includes(currentContPreset.x0)
                            ? "#dc2626"
                            : "#94a3b8"
                        }
                        strokeWidth={1.4}
                        strokeDasharray="5 4"
                      />

                      {/* Left Branch */}
                      {contLeftPaths.map((d, idx) => (
                        <path
                          key={`cl-${idx}`}
                          d={d}
                          fill="none"
                          stroke={
                            currentContPreset.kind === "two_branch_ge_lt"
                              ? "#2563eb"
                              : "#0f766e"
                          }
                          strokeWidth={2.7}
                          strokeLinecap="round"
                        />
                      ))}

                      {/* Right Branch */}
                      {contRightPaths.map((d, idx) => (
                        <path
                          key={`cr-${idx}`}
                          d={d}
                          fill="none"
                          stroke="#0f766e"
                          strokeWidth={2.7}
                          strokeLinecap="round"
                        />
                      ))}

                      {/* Hollow endpoint(s) */}
                      {currentContPreset.kind === "hole_fill" &&
                        continuityAnalysis.limitValue !== null && (
                          <circle
                            cx={toSvgX(currentContPreset.x0)}
                            cy={toSvgY(continuityAnalysis.limitValue)}
                            r={6.5}
                            fill="#ffffff"
                            stroke={
                              continuityAnalysis.isContinuous ? "#059669" : "#dc2626"
                            }
                            strokeWidth={2.5}
                          />
                        )}

                      {currentContPreset.kind === "two_branch_ge_lt" &&
                        continuityAnalysis.leftLimit.value !== null && (
                          <circle
                            cx={toSvgX(currentContPreset.x0)}
                            cy={toSvgY(continuityAnalysis.leftLimit.value)}
                            r={6}
                            fill="#ffffff"
                            stroke="#2563eb"
                            strokeWidth={2.5}
                          />
                        )}

                      {/* Filled Point (x0, f(x0)) with glow when connected */}
                      {Number.isFinite(continuityAnalysis.fAtX0) && (
                        <g>
                          {continuityAnalysis.isContinuous && (
                            <circle
                              cx={toSvgX(currentContPreset.x0)}
                              cy={toSvgY(continuityAnalysis.fAtX0)}
                              r={13}
                              fill="#10b981"
                              fillOpacity={0.25}
                            />
                          )}
                          <circle
                            cx={toSvgX(currentContPreset.x0)}
                            cy={toSvgY(continuityAnalysis.fAtX0)}
                            r={6.5}
                            fill={
                              continuityAnalysis.isContinuous ? "#059669" : "#e11d48"
                            }
                            stroke="#ffffff"
                            strokeWidth={2}
                          />
                          <text
                            x={toSvgX(currentContPreset.x0) + 12}
                            y={toSvgY(continuityAnalysis.fAtX0) - 8}
                            fontSize={11.5}
                            fontWeight={800}
                            fill={
                              continuityAnalysis.isContinuous ? "#047857" : "#be123c"
                            }
                          >
                            ({formatVnNumber(currentContPreset.x0, 1)};{" "}
                            {formatVnNumber(continuityAnalysis.fAtX0, 2)})
                          </text>
                        </g>
                      )}
                    </>
                  )}
                </g>
              </svg>
            </div>
          </div>

          {/* ================= VALUE TABLE (Tab 1 & Tab 2) ================= */}
          {activeTab === "sequence" && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-teal-600" />
                  <span>
                    Bảng giá trị số{" "}
                    <MathView inline className="inline normal-case" content="$u_n$" /> khi{" "}
                    <MathView inline className="inline normal-case" content="$n \to +\infty$" />
                  </span>
                </h3>
                {!hideResults && seqEstimate && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                    <MathView inline className="inline" content={seqEstimate.statusLabel} />
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-200 px-3 py-1.5 text-left font-bold">
                        <MathView inline className="inline" content="$n$" />
                      </th>
                      {seqTableRows.map((r) => (
                        <th
                          key={r.n}
                          className="border border-slate-200 px-3 py-1.5 text-center font-mono font-bold"
                        >
                          {r.n.toLocaleString("vi-VN")}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-200 px-3 py-2 font-bold text-teal-800 bg-teal-50/40">
                        <MathView inline className="inline" content="$u_n$" />
                      </td>
                      {seqTableRows.map((r) => (
                        <td
                          key={r.n}
                          className="border border-slate-200 px-3 py-2 text-center font-mono text-slate-800"
                        >
                          {formatVnNumber(r.val, 6)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "function_limit" && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-cyan-600" />
                  {funcMode === "point" ? (
                    <span>
                      Bảng giá trị Casio CALC khi{" "}
                      <MathView
                        inline
                        className="inline normal-case"
                        content={`$x \\to ${formatLatexNumber(funcX0, 2)}^-$`}
                      />{" "}
                      và{" "}
                      <MathView
                        inline
                        className="inline normal-case"
                        content={`$x \\to ${formatLatexNumber(funcX0, 2)}^+$`}
                      />
                    </span>
                  ) : (
                    <span>
                      Bảng giá trị Casio CALC khi{" "}
                      <MathView inline className="inline normal-case" content="$x \to -\infty$" />{" "}
                      và{" "}
                      <MathView inline className="inline normal-case" content="$x \to +\infty$" />
                    </span>
                  )}
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  Bấm CALC trên Casio fx-580VN X / 880BTG
                </span>
              </div>

              {funcMode === "point" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Left Table */}
                  <div className="overflow-x-auto rounded-lg border border-blue-200">
                    <div className="bg-blue-50 px-3 py-1.5 text-[11px] font-extrabold text-blue-800 border-b border-blue-200">
                      Tiến từ bên trái (
                      <MathView
                        inline
                        className="inline"
                        content={`$x \\to ${formatLatexNumber(funcX0, 2)}^-$`}
                      />
                      )
                    </div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600">
                          <th className="px-2.5 py-1 text-left border-b border-slate-200">
                            <MathView inline className="inline" content="$x$" />
                          </th>
                          <th className="px-2.5 py-1 text-right border-b border-slate-200">
                            <MathView inline className="inline" content="$f(x)$" />
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {casioPointRows.map((r) => (
                          <tr key={`l-${r.d}`} className="border-b last:border-b-0 border-slate-100">
                            <td className="px-2.5 py-1.5 text-slate-700">
                              {formatVnNumber(r.xLeft, 4)}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-blue-800">
                              {formatVnNumber(r.yLeft, 5)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Right Table */}
                  <div className="overflow-x-auto rounded-lg border border-orange-200">
                    <div className="bg-orange-50 px-3 py-1.5 text-[11px] font-extrabold text-orange-800 border-b border-orange-200">
                      Tiến từ bên phải (
                      <MathView
                        inline
                        className="inline"
                        content={`$x \\to ${formatLatexNumber(funcX0, 2)}^+$`}
                      />
                      )
                    </div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600">
                          <th className="px-2.5 py-1 text-left border-b border-slate-200">
                            <MathView inline className="inline" content="$x$" />
                          </th>
                          <th className="px-2.5 py-1 text-right border-b border-slate-200">
                            <MathView inline className="inline" content="$f(x)$" />
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {casioPointRows.map((r) => (
                          <tr key={`r-${r.d}`} className="border-b last:border-b-0 border-slate-100">
                            <td className="px-2.5 py-1.5 text-slate-700">
                              {formatVnNumber(r.xRight, 4)}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-orange-800">
                              {formatVnNumber(r.yRight, 5)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="overflow-x-auto rounded-lg border border-blue-200">
                    <div className="bg-blue-50 px-3 py-1.5 text-[11px] font-extrabold text-blue-800 border-b border-blue-200">
                      Khi <MathView inline className="inline" content="$x \to -\infty$" />
                    </div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600">
                          <th className="px-2.5 py-1 text-left border-b border-slate-200">
                            <MathView inline className="inline" content="$x$" />
                          </th>
                          <th className="px-2.5 py-1 text-right border-b border-slate-200">
                            <MathView inline className="inline" content="$f(x)$" />
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {casioInfRows.map((r) => (
                          <tr key={`n-${r.s}`} className="border-b last:border-b-0 border-slate-100">
                            <td className="px-2.5 py-1.5 text-slate-700">
                              {r.xNeg.toLocaleString("vi-VN")}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-blue-800">
                              {formatVnNumber(r.yNeg, 5)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-emerald-200">
                    <div className="bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 border-b border-emerald-200">
                      Khi <MathView inline className="inline" content="$x \to +\infty$" />
                    </div>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600">
                          <th className="px-2.5 py-1 text-left border-b border-slate-200">
                            <MathView inline className="inline" content="$x$" />
                          </th>
                          <th className="px-2.5 py-1 text-right border-b border-slate-200">
                            <MathView inline className="inline" content="$f(x)$" />
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {casioInfRows.map((r) => (
                          <tr key={`p-${r.s}`} className="border-b last:border-b-0 border-slate-100">
                            <td className="px-2.5 py-1.5 text-slate-700">
                              +{r.xPos.toLocaleString("vi-VN")}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-bold text-emerald-800">
                              {formatVnNumber(r.yPos, 5)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= SOLUTION & VERIFICATION PANEL ================= */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                {activeTab === "continuity"
                  ? "Kiểm tra tính liên tục 3 bước (Chuẩn SGK 11)"
                  : "Phân tích & Kết luận Giới hạn"}
              </h3>
              {hideResults && (
                <button
                  onClick={() => setRevealAnswer(true)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Hiện đáp án giảng dạy
                </button>
              )}
            </div>

            {hideResults ? (
              <div className="p-6 rounded-xl bg-amber-50/70 border border-dashed border-amber-300 text-center space-y-1.5">
                <Presentation className="w-6 h-6 text-amber-600 mx-auto" />
                <div className="text-xs font-extrabold text-amber-900">
                  Đang bật Chế độ Giảng dạy — Kết luận đã được ẩn
                </div>
                <p className="text-[11px] text-amber-800/80">
                  Hãy yêu cầu học sinh quan sát đồ thị và bảng số liệu ở trên để dự đoán kết quả trước khi bấm &ldquo;Hiện đáp án&rdquo;.
                </p>
              </div>
            ) : (
              <div className="prose prose-sm max-w-none text-slate-800 text-xs sm:text-sm leading-relaxed">
                <MarkdownRenderer content={solutionMarkdown} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default LimitsContinuityTool;
