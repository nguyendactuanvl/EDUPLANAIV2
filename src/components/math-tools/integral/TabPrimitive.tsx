import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  BookOpen,
  RotateCcw,
  Loader2,
  Database
} from 'lucide-react';
import { MathView } from '../../MathView';
import { typesetMathJax } from '../../MarkdownRenderer';
import { CasioGuideBox } from './CasioGuideBox';
import {
  computePrimitive,
  explainMathWithGemini,
  formatNumberVN,
  SharedCalculusContext
} from './mathEngine';

interface TabPrimitiveProps {
  onContextChange?: (ctx: SharedCalculusContext) => void;
}

const KEYPAD_BUTTONS = [
  { label: '$x^n$', insert: 'x^3', title: 'Lũy thừa' },
  { label: '$\\frac{1}{x}$', insert: '1/x', title: 'Nghịch đảo x' },
  { label: '$\\sin x$', insert: 'sin(x)', title: 'Hàm sin' },
  { label: '$\\cos x$', insert: 'cos(x)', title: 'Hàm cos' },
  { label: '$\\frac{1}{\\cos^2 x}$', insert: '1/cos(x)^2', title: '1 trên cos bình' },
  { label: '$\\frac{1}{\\sin^2 x}$', insert: '1/sin(x)^2', title: '1 trên sin bình' },
  { label: '$e^x$', insert: 'e^x', title: 'Hàm mũ cơ số e' },
  { label: '$a^x$', insert: '2^x', title: 'Hàm mũ cơ số a' },
  { label: '$\\sqrt{x}$', insert: 'sqrt(x)', title: 'Căn bậc hai' }
];

const KNTT_EXAMPLES = [
  {
    name: 'Đa thức & phân thức cơ bản',
    expr: '3*x^2 - 4*x + 5 - 2/x',
    latex: '$3x^2 - 4x + 5 - \\frac{2}{x}$'
  },
  {
    name: 'Hàm lượng giác chuẩn KNTT',
    expr: '2*sin(x) - 3*cos(x) + 1/cos(x)^2',
    latex: '$2\\sin x - 3\\cos x + \\frac{1}{\\cos^2 x}$'
  },
  {
    name: 'Hàm mũ cơ số e và a',
    expr: '4*e^x + 3^x - 5/sin(x)^2',
    latex: '$4e^x + 3^x - \\frac{5}{\\sin^2 x}$'
  },
  {
    name: 'Hàm chứa căn thức',
    expr: '3*sqrt(x) + 2*x^3 - 1/x',
    latex: '$3\\sqrt{x} + 2x^3 - \\frac{1}{x}$'
  }
];

const MOET_PRIMITIVE_EXAMPLES = [
  {
    source: 'Đề TN 2026 (Lần 1)',
    expr: '3*x^2 + 2*x - 1',
    latex: '$3x^2 + 2x - 1$'
  },
  {
    source: 'Đề TN 2026 (Lần 2)',
    expr: '3^x - 1/sin(x)^2 + 2/x',
    latex: '$3^x - \\frac{1}{\\sin^2 x} + \\frac{2}{x}$'
  },
  {
    source: 'Đề MH 2025',
    expr: '3*x^2 + cos(x)',
    latex: '$3x^2 + \\cos x$'
  },
  {
    source: 'Đề TN 2025',
    expr: '4*x^3 - 3/x + 2*sin(x)',
    latex: '$4x^3 - \\frac{3}{x} + 2\\sin x$'
  },
  {
    source: 'Đề TN 2024',
    expr: '5^x + 4*x^3',
    latex: '$5^x + 4x^3$'
  },
  {
    source: 'Đề TN 2023',
    expr: '2*e^x - 1/sin(x)^2',
    latex: '$2e^x - \\frac{1}{\\sin^2 x}$'
  }
];

const REFERENCE_TABLE: Array<{ f: string; F: string; note: string }> = [
  { f: '$\\int k\\,dx$', F: '$kx + C$', note: '$k$ là hằng số' },
  { f: '$\\int x^\\alpha\\,dx$', F: '$\\frac{x^{\\alpha+1}}{\\alpha+1} + C$', note: '$\\alpha \\ne -1$' },
  { f: '$\\int \\frac{1}{x}\\,dx$', F: '$\\ln|x| + C$', note: '$x \\ne 0$' },
  { f: '$\\int \\sin x\\,dx$', F: '$-\\cos x + C$', note: 'Chú ý dấu âm' },
  { f: '$\\int \\cos x\\,dx$', F: '$\\sin x + C$', note: 'Dấu dương' },
  { f: '$\\int \\frac{1}{\\cos^2 x}\\,dx$', F: '$\\tan x + C$', note: '$x \\ne \\frac{\\pi}{2} + k\\pi$' },
  { f: '$\\int \\frac{1}{\\sin^2 x}\\,dx$', F: '$-\\cot x + C$', note: '$x \\ne k\\pi$' },
  { f: '$\\int e^x\\,dx$', F: '$e^x + C$', note: 'Bất biến đạo hàm' },
  { f: '$\\int a^x\\,dx$', F: '$\\frac{a^x}{\\ln a} + C$', note: '$a > 0, a \\ne 1$' }
];

export const TabPrimitive: React.FC<TabPrimitiveProps> = ({ onContextChange }) => {
  const [exprInput, setExprInput] = useState<string>('3*x^2 - 2/x + 4*sin(x) + 2^x');
  const [aiSolution, setAiSolution] = useState<string>('');
  const [aiFromCache, setAiFromCache] = useState<boolean>(false);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showRefTable, setShowRefTable] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => computePrimitive(exprInput), [exprInput]);

  useEffect(() => {
    if (result.ok && onContextChange) {
      onContextChange({
        sourceTab: 'primitive',
        summaryTitle: 'Tìm họ nguyên hàm cơ bản (Bài 11)',
        expression: exprInput,
        latexSummary: `$\\int \\left(${result.inputLatex}\\right)\\,dx = ${result.primitiveLatex}$`
      });
    }
  }, [result.ok, result.inputLatex, result.primitiveLatex, exprInput, onContextChange]);

  useEffect(() => {
    if (containerRef.current) {
      typesetMathJax(containerRef.current);
    }
  }, [result.primitiveLatex, showRefTable]);

  const insertToken = (token: string) => {
    const el = inputRef.current;
    if (!el) {
      setExprInput(prev => (prev.trim() ? `${prev.trim()} + ${token}` : token));
      return;
    }
    const start = el.selectionStart ?? exprInput.length;
    const end = el.selectionEnd ?? exprInput.length;
    const before = exprInput.slice(0, start);
    const after = exprInput.slice(end);
    const needsPlus = before.trim().length > 0 && !/[+\-*(/]$/.test(before.trim());
    const inserted = needsPlus ? ` + ${token}` : token;
    const next = `${before}${inserted}${after}`;
    setExprInput(next);
    setAiSolution('');
    setAiError(null);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + inserted.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleAskAi = async (forceRefresh = false) => {
    if (!result.ok) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const payload = {
        inputExpression: result.normalizedExpr,
        inputLatex: result.inputLatex,
        verifiedPrimitiveExpr: result.primitiveExpr,
        verifiedPrimitiveLatex: result.primitiveLatex,
        termsBreakdown: result.terms.map(t => ({
          term: t.originalLatex,
          primitive: t.primitiveLatex,
          rule: t.ruleUsed
        })),
        numericVerificationPassed: result.verifiedNumeric
      };
      const cacheKey = `primitive::${result.normalizedExpr}`;
      const res = await explainMathWithGemini(cacheKey, payload, 'primitive', forceRefresh);
      setAiSolution(res.text);
      setAiFromCache(res.fromCache);
    } catch (err: any) {
      setAiError(err?.message || 'Không thể tải lời giải sư phạm từ AI.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Input + Keypad Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Bài 11. Nguyên hàm cơ bản &amp; Tính chất tuyến tính
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              <MathView
                inline
                className="inline"
                content="Nhập hàm số $f(x)$ để hệ thống tính họ nguyên hàm $F(x) + C$ trực tiếp trên trình duyệt và kiểm chứng bằng đạo hàm."
              />
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRefTable(v => !v)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
            <span>{showRefTable ? 'Ẩn bảng nguyên hàm KNTT' : 'Bảng nguyên hàm SGK KNTT'}</span>
          </button>
        </div>

        {showRefTable && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-1.5 px-2 font-semibold">Nguyên hàm cần tìm</th>
                  <th className="py-1.5 px-2 font-semibold">Họ nguyên hàm chuẩn KNTT</th>
                  <th className="py-1.5 px-2 font-semibold">Điều kiện / Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {REFERENCE_TABLE.map((row, idx) => (
                  <tr key={idx} className="bg-white/60">
                    <td className="py-1.5 px-2"><MathView inline content={row.f} /></td>
                    <td className="py-1.5 px-2 font-semibold text-emerald-900"><MathView inline content={row.F} /></td>
                    <td className="py-1.5 px-2 text-slate-600"><MathView inline content={row.note} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Expression Input */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="block text-xs font-semibold text-slate-700">
              <MathView inline className="inline" content="Biểu thức hàm số $f(x)$" />
            </label>
            {result.ok && result.inputLatex && (
              <span className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-0.5">
                <MathView inline className="inline" content={`$f(x) = ${result.inputLatex}$`} />
              </span>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-serif italic text-slate-500 select-none">
                f(x) =
              </span>
              <input
                ref={inputRef}
                type="text"
                value={exprInput}
                onChange={e => {
                  setExprInput(e.target.value);
                  setAiSolution('');
                  setAiError(null);
                }}
                placeholder="Ví dụ: 3*x^2 - 2/x + 4*sin(x) + 2^x"
                className="w-full pl-16 pr-10 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
              {exprInput && (
                <button
                  type="button"
                  onClick={() => {
                    setExprInput('');
                    setAiSolution('');
                    inputRef.current?.focus();
                  }}
                  title="Xóa biểu thức"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleAskAi(false)}
              disabled={!result.ok || aiLoading}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap shadow-xs"
            >
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Giải thích từng bước (AI)</span>
            </button>
          </div>

          {/* Quick Math Keypad */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-slate-500">Bàn phím toán học nhanh:</div>
            <div className="flex flex-wrap gap-1.5">
              {KEYPAD_BUTTONS.map(btn => (
                <button
                  key={btn.insert}
                  type="button"
                  onClick={() => insertToken(btn.insert)}
                  title={btn.title}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-slate-800 text-xs font-medium transition-colors cursor-pointer min-h-[34px]"
                >
                  <MathView inline content={btn.label} />
                </button>
              ))}
            </div>
          </div>

          {/* SGK KNTT Presets */}
          <div className="pt-1 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-slate-500">Ví dụ chuẩn SGK KNTT:</span>
            {KNTT_EXAMPLES.map(ex => (
              <button
                key={ex.expr}
                type="button"
                onClick={() => {
                  setExprInput(ex.expr);
                  setAiSolution('');
                  setAiError(null);
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                  exprInput === ex.expr
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MathView inline content={ex.latex} />
              </button>
            ))}
          </div>

          {/* MOET Recent Exam Presets (GDPT 2018) */}
          <div className="pt-1 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-indigo-700">Mẫu Đề Bộ GD&amp;ĐT (2023–2026):</span>
            {MOET_PRIMITIVE_EXAMPLES.map(ex => (
              <button
                key={ex.source}
                type="button"
                onClick={() => {
                  setExprInput(ex.expr);
                  setAiSolution('');
                  setAiError(null);
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  exprInput === ex.expr
                    ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                    : 'bg-indigo-50/40 border-indigo-200/80 text-slate-700 hover:bg-indigo-50'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700">{ex.source}:</span>
                <MathView inline content={ex.latex} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Computed CAS Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {result.ok ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Kết quả họ nguyên hàm (Tính chính xác bằng CAS)
                </h3>
                {result.verifiedNumeric && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <MathView inline className="inline" content="Đã kiểm chứng $F'(x) = f(x)$" />
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-4 overflow-x-auto">
                <MathView
                  content={`$$\\int \\left(${result.inputLatex}\\right)\\,dx = ${result.primitiveLatex}$$`}
                  className="text-slate-900 text-base sm:text-lg"
                />
              </div>

              {result.sampleCheckPoint && (
                <div className="text-xs text-slate-600 tabular-nums">
                  <MathView
                    inline
                    content={`Kiểm tra đạo hàm số tại $x_0 = ${result.sampleCheckPoint.x0}$: $f(x_0) \\approx ${formatNumberVN(result.sampleCheckPoint.fx0, 4)}$ và $F'(x_0) \\approx ${formatNumberVN(result.sampleCheckPoint.numDerivF, 4)}$.`}
                  />
                </div>
              )}

              {/* Term-by-term decomposition */}
              {result.terms.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-semibold text-slate-700">
                    Phân tách từng số hạng theo tính chất tuyến tính:
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {result.terms.map((t, idx) => (
                      <div
                        key={idx}
                        className="px-3.5 py-2.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="font-medium text-slate-900">
                          <MathView inline content={`$\\int (${t.originalLatex})\\,dx = ${t.primitiveLatex}$`} />
                        </div>
                        <div className="text-slate-500 text-[11px]">
                          <MathView inline content={t.ruleUsed} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <MathView content={result.error || 'Biểu thức chưa hợp lệ.'} />
            </div>
          )}

          {/* AI Pedagogical Explanation */}
          {(aiLoading || aiSolution || aiError) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold text-slate-900">Lời giải sư phạm chuẩn SGK KNTT</h3>
                </div>
                <div className="flex items-center gap-2">
                  {aiFromCache && !aiLoading && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <Database className="w-3 h-3" />
                      <span>Đọc từ bộ nhớ đệm</span>
                    </span>
                  )}
                  {aiSolution && !aiLoading && (
                    <button
                      type="button"
                      onClick={() => handleAskAi(true)}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Viết lại</span>
                    </button>
                  )}
                </div>
              </div>

              {aiLoading && (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Đang biên soạn lời giải từng bước từ kết quả đã kiểm chứng...</span>
                </div>
              )}

              {aiError && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {aiError}
                </div>
              )}

              {aiSolution && !aiLoading && (
                <div className="text-sm text-slate-800">
                  <MathView content={aiSolution} />
                </div>
              )}
            </div>
          )}

          {/* Collapsible Casio Guide */}
          <CasioGuideBox mode="primitive" expression={result.normalizedExpr} />
        </div>

        {/* Right Column: Common Pitfalls Warning Box */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-amber-50/60 rounded-2xl border border-amber-200 p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm font-bold text-amber-950">
                Cảnh báo bẫy thường gặp (Bài 11)
              </h3>
            </div>
            <div className="space-y-3">
              {(result.traps.length > 0 ? result.traps : [
                {
                  id: 'default_c',
                  title: 'Thiếu hằng số $+C$',
                  detail: 'Luôn cộng thêm hằng số $C \\in \\mathbb{R}$ vào cuối họ nguyên hàm.',
                  severity: 'amber' as const
                },
                {
                  id: 'default_ln',
                  title: 'Quên trị tuyệt đối trong $\\ln|x|$',
                  detail: 'Nguyên hàm của $\\frac{1}{x}$ là $\\ln|x| + C$, không phải $\\ln x + C$.',
                  severity: 'rose' as const
                },
                {
                  id: 'default_trig',
                  title: 'Nhầm dấu $\\sin x$ và $\\cos x$',
                  detail: '$\\int \\sin x\\,dx = -\\cos x + C$ còn $\\int \\cos x\\,dx = \\sin x + C$.',
                  severity: 'rose' as const
                }
              ]).map(trap => (
                <div
                  key={trap.id}
                  className="rounded-xl bg-white border border-amber-200/80 p-3.5 space-y-1"
                >
                  <div className="text-xs font-bold text-slate-900">
                    <MathView inline content={trap.title} />
                  </div>
                  <div className="text-xs text-slate-600 leading-relaxed">
                    <MathView content={trap.detail} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TabPrimitive;
