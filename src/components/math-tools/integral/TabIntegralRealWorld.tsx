import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Sparkles,
  Loader2,
  Database,
  RefreshCw,
  Gauge,
  TrendingUp,
  Droplets,
  SlidersHorizontal
} from 'lucide-react';
import { MathView } from '../../MathView';
import { CasioGuideBox } from './CasioGuideBox';
import {
  computeDefiniteIntegral,
  explainMathWithGemini,
  formatNumberVN,
  SharedCalculusContext
} from './mathEngine';

interface TabIntegralRealWorldProps {
  onContextChange?: (ctx: SharedCalculusContext) => void;
}

type SubMode = 'riemann' | 'motion' | 'economics' | 'growth';

const MOET_INTEGRAL_PRESETS = [
  {
    source: 'Đề TN 2026 · Lần 1',
    expr: '2.5*x + 5',
    a: '0',
    b: '4',
    latex: '$\\int_0^4 (2{,}5x + 5)\\,dx$'
  },
  {
    source: 'Đề TN 2026 · Lần 2',
    expr: '8*x - x^2',
    a: '0',
    b: '6',
    latex: '$\\int_0^6 (8x - x^2)\\,dx$'
  },
  {
    source: 'Đề MH 2025',
    expr: '3*x^2 + 2*x',
    a: '0',
    b: '2',
    latex: '$\\int_0^2 (3x^2 + 2x)\\,dx$'
  },
  {
    source: 'Đề TN 2025',
    expr: 'e^x + 2*x',
    a: '0',
    b: '1',
    latex: '$\\int_0^1 (e^x + 2x)\\,dx$'
  },
  {
    source: 'Đề TN 2024',
    expr: '4*x^3 - 2*x + 1',
    a: '1',
    b: '2',
    latex: '$\\int_1^2 (4x^3 - 2x + 1)\\,dx$'
  },
  {
    source: 'Đề TN 2023',
    expr: '2*sin(x) + cos(x)',
    a: '0',
    b: '1.5708',
    latex: '$\\int_0^{\\pi/2} (2\\sin x + \\cos x)\\,dx$'
  }
];

export const TabIntegralRealWorld: React.FC<TabIntegralRealWorldProps> = ({ onContextChange }) => {
  const [subMode, setSubMode] = useState<SubMode>('riemann');

  // Mode 1: General Riemann & Curved Trapezoid
  const [expr, setExpr] = useState<string>('x^2 + 1');
  const [aStr, setAStr] = useState<string>('0');
  const [bStr, setBStr] = useState<string>('3');
  const [nRects, setNRects] = useState<number>(12);
  const [riemannMethod, setRiemannMethod] = useState<'left' | 'midpoint' | 'right'>('midpoint');

  // Preset 1: Braking motion v(t) = v0 - a*t
  const [v0, setV0] = useState<number>(20);
  const [decel, setDecel] = useState<number>(5);
  const [t1, setT1] = useState<number>(0);
  const [t2, setT2] = useState<number>(4);

  // Preset 2: Marginal cost C'(x) = c2*x^2 + c1*x + c0
  const [c2, setC2] = useState<number>(0.03);
  const [c1, setC1] = useState<number>(0.4);
  const [c0, setC0] = useState<number>(15);
  const [x1, setX1] = useState<number>(10);
  const [x2, setX2] = useState<number>(30);

  // Preset 3: Water flow / Growth Q(t) = r0 * e^(k*t)
  const [r0, setR0] = useState<number>(12);
  const [growthRate, setGrowthRate] = useState<number>(0.15);
  const [g1, setG1] = useState<number>(0);
  const [g2, setG2] = useState<number>(5);

  const [aiSolution, setAiSolution] = useState<string>('');
  const [aiFromCache, setAiFromCache] = useState<boolean>(false);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Resolve active expression, bounds, variable, labels
  const activeProblem = useMemo(() => {
    if (subMode === 'motion') {
      const stopTime = decel > 0 ? v0 / decel : t2;
      const effectiveT2 = Math.min(t2, stopTime > t1 ? stopTime : t2);
      const exprT = `${v0} - ${decel}*t`;
      return {
        variable: 't' as const,
        expr: exprT,
        a: t1,
        b: effectiveT2,
        xLabel: 't (s)',
        yLabel: 'v(t) (m/s)',
        quantitySymbol: 's',
        unit: 'm',
        title: 'Chuyển động thẳng biến đổi đều / Đạp phanh',
        desc: `Ô tô đang chạy với vận tốc $v_0 = ${v0}\\text{ m/s}$ thì đạp phanh, chuyển động chậm dần đều với $v(t) = ${v0} - ${decel}t$ ($\\text{m/s}$). Tính quãng đường $s$ đi được từ $t_1 = ${t1}\\text{ s}$ đến $t_2 = ${formatNumberVN(effectiveT2, 2)}\\text{ s}$ (xe dừng hẳn tại $t = ${formatNumberVN(stopTime, 2)}\\text{ s}$).`
      };
    }
    if (subMode === 'economics') {
      const exprX = `${c2}*x^2 + ${c1}*x + ${c0}`;
      return {
        variable: 'x' as const,
        expr: exprX,
        a: x1,
        b: x2,
        xLabel: 'x (sản phẩm)',
        yLabel: "C'(x) (nghìn đồng)",
        quantitySymbol: '\\Delta C',
        unit: 'nghìn đồng',
        title: 'Chi phí cận biên / Doanh thu',
        desc: `Hàm chi phí cận biên của một xưởng sản xuất là $C'(x) = ${c2}x^2 + ${c1}x + ${c0}$ (nghìn đồng/sản phẩm). Tính tổng chi phí tăng thêm khi tăng sản lượng từ $x_1 = ${x1}$ lên $x_2 = ${x2}$ sản phẩm.`
      };
    }
    if (subMode === 'growth') {
      const exprT = `${r0}*exp(${growthRate}*t)`;
      return {
        variable: 't' as const,
        expr: exprT,
        a: g1,
        b: g2,
        xLabel: 't (giờ)',
        yLabel: 'Q(t) (m³/giờ)',
        quantitySymbol: 'L',
        unit: 'm³',
        title: 'Tốc độ tăng trưởng / Lưu lượng nước',
        desc: `Lưu lượng nước chảy vào bể (hoặc tốc độ tăng trưởng quần thể) tại thời điểm $t$ là $Q(t) = ${r0}e^{${growthRate}t}$ ($\\text{m}^3/\\text{giờ}$). Tính tổng lượng tích lũy từ $t_1 = ${g1}$ giờ đến $t_2 = ${g2}$ giờ.`
      };
    }
    const aNum = parseFloat(aStr.replace(',', '.'));
    const bNum = parseFloat(bStr.replace(',', '.'));
    return {
      variable: 'x' as const,
      expr,
      a: Number.isFinite(aNum) ? aNum : 0,
      b: Number.isFinite(bNum) ? bNum : 3,
      xLabel: 'x',
      yLabel: 'y = f(x)',
      quantitySymbol: 'I',
      unit: '',
      title: 'Tích phân xác định & Tổng Riemann (Hình thang cong)',
      desc: ''
    };
  }, [subMode, expr, aStr, bStr, v0, decel, t1, t2, c2, c1, c0, x1, x2, r0, growthRate, g1, g2]);

  const result = useMemo(
    () =>
      computeDefiniteIntegral(
        activeProblem.expr,
        activeProblem.a,
        activeProblem.b,
        nRects,
        riemannMethod,
        activeProblem.variable
      ),
    [activeProblem, nRects, riemannMethod]
  );

  useEffect(() => {
    if (result.ok && onContextChange) {
      onContextChange({
        sourceTab: 'integral',
        summaryTitle: activeProblem.title,
        expression: activeProblem.expr,
        latexSummary: `$${activeProblem.quantitySymbol} = \\int_{${formatNumberVN(result.a, 2)}}^{${formatNumberVN(result.b, 2)}} (${result.inputLatex})\\,d${activeProblem.variable} \\approx ${formatNumberVN(result.numericValue, 4)}$`,
        numericResult: formatNumberVN(result.numericValue, 4)
      });
    }
  }, [result.ok, result.a, result.b, result.inputLatex, result.numericValue, activeProblem, onContextChange]);

  // Draw crisp 2D Canvas curved trapezoid + Riemann rectangles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !result.ok) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 640;
    const cssH = canvas.clientHeight || 360;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear white stage
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { left: 52, right: 24, top: 24, bottom: 40 };
    const plotW = cssW - pad.left - pad.right;
    const plotH = cssH - pad.top - pad.bottom;

    const xs = result.samples.map(p => p.x);
    const ys = result.samples.map(p => p.y);
    const xMin = Math.min(...xs, result.a, result.b, 0);
    const xMax = Math.max(...xs, result.a, result.b);
    const rawYMin = Math.min(...ys, 0);
    const rawYMax = Math.max(...ys, 0);
    const ySpan = Math.max(rawYMax - rawYMin, 1);
    const yMin = rawYMin - ySpan * 0.12;
    const yMax = rawYMax + ySpan * 0.15;
    const xSpan = Math.max(xMax - xMin, 1);

    const toPxX = (x: number) => pad.left + ((x - xMin) / xSpan) * plotW;
    const toPxY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

    // Subtle coordinate grid
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    const xSteps = 6;
    const ySteps = 5;
    for (let i = 0; i <= xSteps; i++) {
      const gx = xMin + (i / xSteps) * xSpan;
      const px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, cssH - pad.bottom);
      ctx.stroke();
    }
    for (let j = 0; j <= ySteps; j++) {
      const gy = yMin + (j / ySteps) * (yMax - yMin);
      const py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(cssW - pad.right, py);
      ctx.stroke();
    }

    // Shaded exact curved trapezoid area
    const lo = Math.min(result.a, result.b);
    const hi = Math.max(result.a, result.b);
    const insidePts = result.samples.filter(p => p.x >= lo && p.x <= hi);
    if (insidePts.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(toPxX(insidePts[0].x), toPxY(0));
      for (const pt of insidePts) {
        ctx.lineTo(toPxX(pt.x), toPxY(pt.y));
      }
      ctx.lineTo(toPxX(insidePts[insidePts.length - 1].x), toPxY(0));
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fill();
      ctx.restore();
    }

    // Riemann rectangles (drawn clearly over exact fill when in Riemann mode or always lightly)
    if (subMode === 'riemann') {
      for (const rect of result.rectangles) {
        const pxL = toPxX(rect.xLeft);
        const pxR = toPxX(rect.xRight);
        const py0 = toPxY(0);
        const pyH = toPxY(rect.height);
        const top = Math.min(py0, pyH);
        const h = Math.abs(pyH - py0);
        ctx.fillStyle = rect.height >= 0 ? 'rgba(14, 165, 233, 0.25)' : 'rgba(244, 63, 94, 0.24)';
        ctx.strokeStyle = rect.height >= 0 ? '#0284c7' : '#e11d48';
        ctx.lineWidth = 1;
        ctx.fillRect(pxL, top, Math.max(1, pxR - pxL), h);
        ctx.strokeRect(pxL, top, Math.max(1, pxR - pxL), h);
      }
    }

    // Coordinate Axes
    const axisY0 = toPxY(0);
    const axisX0 = toPxX(0);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    if (axisY0 >= pad.top && axisY0 <= cssH - pad.bottom) {
      ctx.beginPath();
      ctx.moveTo(pad.left, axisY0);
      ctx.lineTo(cssW - pad.right, axisY0);
      ctx.stroke();
    }
    if (axisX0 >= pad.left && axisX0 <= cssW - pad.right) {
      ctx.beginPath();
      ctx.moveTo(axisX0, pad.top);
      ctx.lineTo(axisX0, cssH - pad.bottom);
      ctx.stroke();
    }

    // Vertical boundary lines x = a, x = b
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 1.5;
    [lo, hi].forEach(bound => {
      const bx = toPxX(bound);
      ctx.beginPath();
      ctx.moveTo(bx, pad.top);
      ctx.lineTo(bx, cssH - pad.bottom);
      ctx.stroke();
    });
    ctx.restore();

    // Main Function Curve
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    result.samples.forEach((pt, idx) => {
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Tick Labels
    ctx.fillStyle = '#475569';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= xSteps; i++) {
      const gx = xMin + (i / xSteps) * xSpan;
      ctx.fillText(formatNumberVN(gx, 1), toPxX(gx), cssH - pad.bottom + 16);
    }
    ctx.textAlign = 'right';
    for (let j = 0; j <= ySteps; j++) {
      const gy = yMin + (j / ySteps) * (yMax - yMin);
      ctx.fillText(formatNumberVN(gy, 1), pad.left - 8, toPxY(gy) + 4);
    }

    // Axis titles
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(activeProblem.xLabel, cssW - pad.right, cssH - 8);
    ctx.textAlign = 'left';
    ctx.fillText(activeProblem.yLabel, pad.left + 6, pad.top - 8);
  }, [result, subMode, activeProblem.xLabel, activeProblem.yLabel]);

  const handleAskAi = async (forceRefresh = false) => {
    if (!result.ok) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const payload = {
        mode: subMode,
        title: activeProblem.title,
        problemStatement: activeProblem.desc || `Tính tích phân xác định của ${activeProblem.expr} trên [${result.a}; ${result.b}]`,
        variable: activeProblem.variable,
        expression: result.normalizedExpr,
        lowerBound: result.a,
        upperBound: result.b,
        primitiveLatex: result.primitiveLatex || '',
        exactLatex: result.exactLatex,
        numericValue: Number(formatNumberVN(result.numericValue, 5)),
        unit: activeProblem.unit
      };
      const cacheKey = `definite::${subMode}::${result.normalizedExpr}::${result.a}::${result.b}`;
      const res = await explainMathWithGemini(
        cacheKey,
        payload,
        subMode === 'riemann' ? 'definite' : 'real_world',
        forceRefresh
      );
      setAiSolution(res.text);
      setAiFromCache(res.fromCache);
    } catch (err: any) {
      setAiError(err?.message || 'Không thể tải lời giải từ AI.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-mode selector */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
        {[
          { id: 'riemann', label: 'Hình thang cong & Tổng Riemann', icon: SlidersHorizontal },
          { id: 'motion', label: '1. Chuyển động & Đạp phanh $v(t)$', icon: Gauge },
          { id: 'economics', label: "2. Chi phí cận biên $C'(x)$", icon: TrendingUp },
          { id: 'growth', label: '3. Tăng trưởng / Lưu lượng $Q(t)$', icon: Droplets }
        ].map(tab => {
          const Icon = tab.icon;
          const active = subMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubMode(tab.id as SubMode);
                setAiSolution('');
                setAiError(null);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-emerald-700 shadow-2xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <MathView inline className="inline" content={tab.label} />
            </button>
          );
        })}
      </div>

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900">{activeProblem.title}</h3>

          {subMode === 'riemann' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    <MathView inline className="inline" content="Hàm số $f(x)$" />
                  </label>
                  {result.ok && result.inputLatex && (
                    <span className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-0.5">
                      <MathView inline className="inline" content={`$f(x) = ${result.inputLatex}$`} />
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={expr}
                  onChange={e => {
                    setExpr(e.target.value);
                    setAiSolution('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  placeholder="Ví dụ: x^2 + 1"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[
                    { label: '$x^2 + 1$', e: 'x^2 + 1', a: '0', b: '3' },
                    { label: '$\\sin x$', e: 'sin(x)', a: '0', b: '3.14159' },
                    { label: '$e^x$', e: 'e^x', a: '0', b: '2' },
                    { label: '$\\frac{1}{x}$', e: '1/x', a: '1', b: '4' }
                  ].map(p => (
                    <button
                      key={p.e}
                      type="button"
                      onClick={() => {
                        setExpr(p.e);
                        setAStr(p.a);
                        setBStr(p.b);
                        setAiSolution('');
                      }}
                      className="px-2 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer"
                    >
                      <MathView inline content={p.label} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    <MathView inline content="Cận dưới $a$" />
                  </label>
                  <input
                    type="text"
                    value={aStr}
                    onChange={e => {
                      setAStr(e.target.value);
                      setAiSolution('');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    <MathView inline content="Cận trên $b$" />
                  </label>
                  <input
                    type="text"
                    value={bStr}
                    onChange={e => {
                      setBStr(e.target.value);
                      setAiSolution('');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              {/* MOET Recent Exam Definite Integral Presets */}
              <div className="space-y-1.5 pt-1 border-t border-slate-100">
                <div className="text-[11px] font-semibold text-indigo-700">
                  Mẫu Đề Bộ GD&amp;ĐT (2023–2026 · Chuẩn 2018):
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {MOET_INTEGRAL_PRESETS.map(p => (
                    <button
                      key={p.source}
                      type="button"
                      onClick={() => {
                        setExpr(p.expr);
                        setAStr(p.a);
                        setBStr(p.b);
                        setAiSolution('');
                      }}
                      className={`text-left px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        expr === p.expr && aStr === p.a && bStr === p.b
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50'
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 shrink-0">
                        {p.source}
                      </span>
                      <MathView inline content={p.latex} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    <MathView inline content="Số hình chữ nhật chia nhỏ $n$:" />
                  </span>
                  <span className="font-mono font-bold text-sky-700 tabular-nums">{nRects} hình</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={50}
                  step={1}
                  value={nRects}
                  onChange={e => setNRects(Number(e.target.value))}
                  className="w-full accent-sky-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>n = 4</span>
                  <span>n = 25</span>
                  <span>n = 50</span>
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {[
                    { id: 'left', label: 'Trái (Left)' },
                    { id: 'midpoint', label: 'Trung điểm' },
                    { id: 'right', label: 'Phải (Right)' }
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setRiemannMethod(m.id as any)}
                      className={`flex-1 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                        riemannMethod === m.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {subMode === 'motion' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700">
                <MathView content={activeProblem.desc} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content={"Vận tốc ban đầu $v_0$ ($\\text{m/s}$)"} />
                  </span>
                  <input type="number" value={v0} onChange={e => setV0(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content={"Gia tốc hãm $a$ ($\\text{m/s}^2$)"} />
                  </span>
                  <input type="number" step="0.5" min="0.5" value={decel} onChange={e => setDecel(Math.max(0.1, Number(e.target.value)))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content={"Thời điểm $t_1$ ($\\text{s}$)"} />
                  </span>
                  <input type="number" min="0" value={t1} onChange={e => setT1(Math.max(0, Number(e.target.value)))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content={"Thời điểm $t_2$ ($\\text{s}$)"} />
                  </span>
                  <input type="number" min="0.5" value={t2} onChange={e => setT2(Math.max(0.1, Number(e.target.value)))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
              </div>
            </div>
          )}

          {subMode === 'economics' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700">
                <MathView content={activeProblem.desc} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Hệ số $x^2$" />
                  </span>
                  <input type="number" step="0.01" value={c2} onChange={e => setC2(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Hệ số $x$" />
                  </span>
                  <input type="number" step="0.1" value={c1} onChange={e => setC1(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">Hằng số</span>
                  <input type="number" value={c0} onChange={e => setC0(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Sản lượng đầu $x_1$" />
                  </span>
                  <input type="number" value={x1} onChange={e => setX1(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Sản lượng sau $x_2$" />
                  </span>
                  <input type="number" value={x2} onChange={e => setX2(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
              </div>
            </div>
          )}

          {subMode === 'growth' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700">
                <MathView content={activeProblem.desc} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Lưu lượng đầu $r_0$" />
                  </span>
                  <input type="number" value={r0} onChange={e => setR0(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Hệ số tăng $k$" />
                  </span>
                  <input type="number" step="0.05" value={growthRate} onChange={e => setGrowthRate(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Từ giờ $t_1$" />
                  </span>
                  <input type="number" value={g1} onChange={e => setG1(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 block">
                    <MathView inline content="Đến giờ $t_2$" />
                  </span>
                  <input type="number" value={g2} onChange={e => setG2(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-mono tabular-nums" />
                </label>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => handleAskAi(false)}
            disabled={!result.ok || aiLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Giải thích sư phạm bằng AI</span>
          </button>

          <CasioGuideBox
            mode="definite"
            expression={result.normalizedExpr}
            a={activeProblem.a}
            b={activeProblem.b}
          />
        </div>

        {/* Right Interactive Canvas + Formula Result */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
            {result.ok ? (
              <>
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 overflow-x-auto">
                  <MathView
                    content={`$$${activeProblem.quantitySymbol} = \\int_{${formatNumberVN(result.a, 2)}}^{${formatNumberVN(result.b, 2)}} \\left(${result.inputLatex}\\right)\\,d${activeProblem.variable} = ${result.exactLatex} \\approx ${formatNumberVN(result.numericValue, 4)}${activeProblem.unit ? `\\text{ (${activeProblem.unit})}` : ''}$$`}
                    className="text-slate-900"
                  />
                </div>

                {/* Live Riemann vs Exact KPI Strip */}
                {subMode === 'riemann' && (
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                      <div className="text-[11px] text-slate-500">
                        <MathView inline className="inline" content={`Tổng Riemann $S_{${nRects}}$`} />
                      </div>
                      <div className="text-sm font-mono font-bold text-sky-700 tabular-nums mt-0.5">
                        {formatNumberVN(result.riemannSum, 4)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                      <div className="text-[11px] text-slate-500">
                        <MathView inline className="inline" content="Tích phân đúng $I$" />
                      </div>
                      <div className="text-sm font-mono font-bold text-emerald-700 tabular-nums mt-0.5">
                        {formatNumberVN(result.numericValue, 4)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                      <div className="text-[11px] text-slate-500">
                        <MathView inline className="inline" content="Sai số $|I - S_n|$" />
                      </div>
                      <div className="text-sm font-mono font-bold text-amber-700 tabular-nums mt-0.5">
                        {formatNumberVN(result.riemannError, 5)}
                      </div>
                    </div>
                  </div>
                )}

                <div className="w-full rounded-xl border border-slate-200 overflow-hidden bg-white">
                  <canvas
                    ref={canvasRef}
                    className="w-full h-[320px] sm:h-[360px] block"
                  />
                </div>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {result.error}
              </div>
            )}
          </div>

          {/* AI Pedagogical Box */}
          {(aiLoading || aiSolution || aiError) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>Lời giải chi tiết chuẩn SGK KNTT</span>
                </span>
                <div className="flex items-center gap-2">
                  {aiFromCache && !aiLoading && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Database className="w-3 h-3" />
                      <span>Bộ nhớ đệm</span>
                    </span>
                  )}
                  {aiSolution && !aiLoading && (
                    <button
                      type="button"
                      onClick={() => handleAskAi(true)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Tạo lại</span>
                    </button>
                  )}
                </div>
              </div>
              {aiLoading && (
                <div className="py-5 flex items-center justify-center gap-2 text-xs text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Đang diễn giải công thức Newton - Leibniz...</span>
                </div>
              )}
              {aiError && <div className="text-xs text-rose-700">{aiError}</div>}
              {aiSolution && !aiLoading && <MathView content={aiSolution} className="text-sm text-slate-800" />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TabIntegralRealWorld;
