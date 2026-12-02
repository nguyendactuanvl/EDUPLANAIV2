import { buildFunction } from 'nerdamer/core';
import { simplify } from 'nerdamer/algebra';
import { integrate, defint, diff } from 'nerdamer/calculus';
import { solve } from 'nerdamer/solve';
import { apiFetch } from '../../../lib/apiFetch';

// ============================================================================
// TYPES
// ============================================================================

export interface TrapWarning {
  id: string;
  title: string;
  detail: string;
  severity: 'amber' | 'rose' | 'indigo';
}

export interface TermBreakdown {
  originalTerm: string;
  originalLatex: string;
  primitiveLatex: string;
  ruleUsed: string;
}

export interface PrimitiveResult {
  ok: boolean;
  error?: string;
  normalizedExpr: string;
  inputLatex: string;
  primitiveExpr: string;
  primitiveLatex: string;
  terms: TermBreakdown[];
  traps: TrapWarning[];
  verifiedNumeric: boolean;
  sampleCheckPoint?: { x0: number; fx0: number; numDerivF: number };
}

export interface RiemannRect {
  xLeft: number;
  xRight: number;
  xSample: number;
  height: number;
}

export interface DefiniteIntegralResult {
  ok: boolean;
  error?: string;
  normalizedExpr: string;
  inputLatex: string;
  a: number;
  b: number;
  exactText: string;
  exactLatex: string;
  numericValue: number;
  riemannSum: number;
  riemannError: number;
  rectangles: RiemannRect[];
  samples: Array<{ x: number; y: number }>;
  primitiveLatex?: string;
}

export type CurveKind = 'y_of_x' | 'x_of_y' | 'x_const' | 'y_const';

export interface Curve2D {
  id: string;
  kind: CurveKind;
  expr: string; // For y_of_x: expression in x; x_of_y: expression in y; x_const: number string; y_const: number string
  color: string;
  visible: boolean;
  label?: string;
}

export interface IntersectionPoint {
  label: string;
  x: number;
  y: number;
  curveIds: [string, string];
}

export interface SubIntervalArea {
  from: number;
  to: number;
  upperExpr: string;
  lowerExpr: string;
  upperLatex: string;
  lowerLatex: string;
  areaExactLatex: string;
  areaNumeric: number;
}

export interface Region2DAnalysis {
  ok: boolean;
  error?: string;
  variable: 'x' | 'y';
  boundFrom: number;
  boundTo: number;
  intersections: IntersectionPoint[];
  subIntervals: SubIntervalArea[];
  formulaLatex: string;
  expandedFormulaLatex: string;
  totalAreaExactLatex: string;
  totalAreaNumeric: number;
}

export interface VolumeResult {
  ok: boolean;
  error?: string;
  axis: 'Ox' | 'Oy' | 'Sx';
  a: number;
  b: number;
  formulaLatex: string;
  exactLatex: string;
  numericValue: number;
  isHollow: boolean;
}

export type CrossSectionShape = 'custom' | 'square' | 'equilateral_triangle' | 'circle' | 'semicircle' | 'rectangle';

export interface SharedCalculusContext {
  sourceTab: 'primitive' | 'integral' | 'geometry';
  summaryTitle: string;
  expression: string;
  latexSummary: string;
  numericResult?: string;
}

// ============================================================================
// EXPRESSION NORMALIZATION & LATEX FORMATTING (CHUẨN SGK KNTT)
// ============================================================================

export function normalizeMathExpr(raw: string, mainVar: 'x' | 'y' | 't' = 'x'): string {
  if (!raw) return '';
  let s = raw
    .trim()
    .replace(/,/g, '.')
    .replace(/−|–|—/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/π/g, 'pi')
    .replace(/√\s*\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√\s*([a-zA-Z0-9]+)/g, 'sqrt($1)')
    .replace(/\bln\s*\(/gi, 'log(')
    .replace(/\be\^([a-zA-Z0-9])/g, 'exp($1)')
    .replace(/\be\^\(([^)]+)\)/g, 'exp($1)')
    .replace(/cos\^2\s*\(([^)]+)\)/gi, '(cos($1)^2)')
    .replace(/sin\^2\s*\(([^)]+)\)/gi, '(sin($1)^2)')
    .replace(/cos\^2\s*([a-zA-Z])/gi, '(cos($1)^2)')
    .replace(/sin\^2\s*([a-zA-Z])/gi, '(sin($1)^2)')
    .replace(/\b(sin|cos|tan|cot)\s+([a-zA-Z])\b/gi, '$1($2)')
    .replace(/\|([^|]+)\|/g, 'abs($1)');

  // Insert implicit multiplication: 2x -> 2*x, 3(x+1) -> 3*(x+1), x(x+1) -> x*(x+1), )( -> )*(
  s = s.replace(/(\d)\s*([a-zA-Z(])/g, '$1*$2');
  s = s.replace(/\)\s*\(/g, ')*(');
  s = s.replace(/\)\s*([a-zA-Z0-9])/g, ')*$1');
  // Avoid breaking function names like sin(, cos(, exp(, log(, sqrt(, abs(, tan(, cot(
  s = s.replace(new RegExp(`\\b(${mainVar})\\s*\\(`, 'g'), '$1*(');
  return s.replace(/\s+/g, '');
}

export function formatNumberVN(val: number, decimals = 4): string {
  if (!Number.isFinite(val)) return '—';
  const rounded = Math.round(val * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Math.abs(rounded) < 1e-10) return '0';
  return String(rounded);
}

/**
 * Convert clean math expression string into textbook-standard KNTT LaTeX.
 */
export function exprToKnttLatex(raw: string, variable: string = 'x'): string {
  if (!raw || !raw.trim()) return '';
  let s = raw.trim();

  // Replace common nerdamer output artifacts with KNTT LaTeX
  s = s
    .replace(/\bexp\(([^()]+)\)/g, 'e^{$1}')
    .replace(/\blog\(([^()]+)\)/g, (_m, inner) => {
      const t = inner.trim();
      if (t === variable || t === 'x' || t === 'y' || t === 't') return `\\ln|${t}|`;
      if (/^\d+(\.\d+)?$/.test(t)) return `\\ln ${t}`;
      return `\\ln|${t}|`;
    })
    .replace(/\bsqrt\(([^()]+)\)/g, '\\sqrt{$1}')
    .replace(/\babs\(([^()]+)\)/g, '|$1|')
    .replace(/\bpi\b/g, '\\pi')
    .replace(/\bsin\(([^()]+)\)/g, (_m, a) => (a.length <= 2 ? `\\sin ${a}` : `\\sin(${a})`))
    .replace(/\bcos\(([^()]+)\)/g, (_m, a) => (a.length <= 2 ? `\\cos ${a}` : `\\cos(${a})`))
    .replace(/\btan\(([^()]+)\)/g, (_m, a) => (a.length <= 2 ? `\\tan ${a}` : `\\tan(${a})`))
    .replace(/\bcot\(([^()]+)\)/g, (_m, a) => (a.length <= 2 ? `\\cot ${a}` : `\\cot(${a})`));

  // Convert (1/cos^2(x)) patterns and fractions nicely
  s = s
    .replace(/1\/\(\\cos\s*([a-zA-Z])\)\^2/g, '\\frac{1}{\\cos^2 $1}')
    .replace(/1\/\\cos\s*([a-zA-Z])\^2/g, '\\frac{1}{\\cos^2 $1}')
    .replace(/1\/\(\\sin\s*([a-zA-Z])\)\^2/g, '\\frac{1}{\\sin^2 $1}')
    .replace(/1\/\\sin\s*([a-zA-Z])\^2/g, '\\frac{1}{\\sin^2 $1}')
    .replace(/([a-zA-Z0-9]+)\^(\([^()]+\))/g, (_m, base, exp) => `${base}^{${exp.slice(1, -1)}}`)
    .replace(/([a-zA-Z0-9]+)\^(-?\d+(?:\.\d+)?)/g, '$1^{$2}')
    .replace(/([a-zA-Z0-9]+)\^([a-zA-Z])/g, '$1^{$2}')
    .replace(/\((\d+)\/(\d+)\)\*([a-zA-Z](?:\^\{?[^+\-*\s]+\}?)?)/g, '\\frac{$1}{$2}$3')
    .replace(/(\d+)\/(\d+)\*([a-zA-Z](?:\^\{?[^+\-*\s]+\}?)?)/g, '\\frac{$1}{$2}$3')
    .replace(/\(([^()]+)\)\/\(([^()]+)\)/g, '\\frac{$1}{$2}')
    .replace(/\(([^()]+)\)\/(\d+(?:\.\d+)?|[a-zA-Z](?:\^\{[^}]+\})?)/g, '\\frac{$1}{$2}')
    .replace(/(\d+)\/([a-zA-Z](?:\^\{[^}]+\}|\^\d+)?)/g, '\\frac{$1}{$2}')
    .replace(/((?:\d+\*?)?[a-zA-Z](?:\^\{[^}]+\})?)\/(\d+(?:\.\d+)?)/g, '\\frac{$1}{$2}')
    .replace(/\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

/**
 * Compile expression safely to a fast native JS function f(v) -> number.
 */
export function compileNumericFn(exprStr: string, variable: string = 'x'): ((v: number) => number) | null {
  const norm = normalizeMathExpr(exprStr, variable as 'x' | 'y' | 't');
  if (!norm) return null;
  try {
    const fn = buildFunction(norm, [variable]);
    // Smoke test
    const testVal = fn(1.123);
    if (typeof testVal !== 'number') return null;
    return (v: number) => {
      try {
        const res = fn(v);
        return typeof res === 'number' && Number.isFinite(res) ? res : NaN;
      } catch {
        return NaN;
      }
    };
  } catch {
    // Fallback safe evaluator using Math.*
    try {
      const jsExpr = norm
        .replace(/\bpi\b/g, 'Math.PI')
        .replace(/\be\b/g, 'Math.E')
        .replace(/\b(sin|cos|tan|sqrt|abs|exp|log)\b/g, 'Math.$1')
        .replace(/\bcot\(([^)]+)\)/g, '(1/Math.tan($1))')
        .replace(/\^/g, '**');
      // Guard: allow only safe math characters
      if (/[^0-9a-zA-Z_+\-*/().,\s]/.test(jsExpr)) return null;
      const fn = new Function(variable, `return (${jsExpr});`) as (v: number) => number;
      return (v: number) => {
        try {
          const r = fn(v);
          return typeof r === 'number' && Number.isFinite(r) ? r : NaN;
        } catch {
          return NaN;
        }
      };
    } catch {
      return null;
    }
  }
}

export function evalNumericScalar(exprStr: string): number {
  const cleaned = normalizeMathExpr(exprStr, 'x');
  if (!cleaned) return NaN;
  const direct = Number(cleaned);
  if (Number.isFinite(direct)) return direct;
  const fn = compileNumericFn(cleaned, 'x');
  if (!fn) return NaN;
  return fn(0);
}

// ============================================================================
// HIGH-PRECISION NUMERICAL INTEGRATION (COMPOSITE SIMPSON)
// ============================================================================

export function numericalIntegrate(fn: (x: number) => number, a: number, b: number, steps = 400): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  if (Math.abs(b - a) < 1e-12) return 0;
  const sign = a <= b ? 1 : -1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (hi - lo) / n;

  // Avoid endpoint singularities (e.g. 1/sqrt(x) at 0) by nudging slightly if NaN/Inf
  const safeEval = (x: number): number => {
    const v = fn(x);
    if (Number.isFinite(v)) return v;
    const eps = Math.max(1e-7, h * 1e-3);
    const vRight = fn(Math.min(hi, x + eps));
    if (Number.isFinite(vRight)) return vRight;
    const vLeft = fn(Math.max(lo, x - eps));
    return Number.isFinite(vLeft) ? vLeft : 0;
  };

  let sum = safeEval(lo) + safeEval(hi);
  for (let i = 1; i < n; i++) {
    const x = lo + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * safeEval(x);
  }
  return sign * (h / 3) * sum;
}

// ============================================================================
// TAB 1: NGUYÊN HÀM CƠ BẢN (BÀI 11 - SGK KNTT)
// ============================================================================

function splitTopLevelTerms(expr: string): Array<{ sign: 1 | -1; body: string }> {
  const terms: Array<{ sign: 1 | -1; body: string }> = [];
  let depth = 0;
  let current = '';
  let sign: 1 | -1 = 1;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;

    if (depth === 0 && (ch === '+' || ch === '-')) {
      const prev = i > 0 ? expr[i - 1] : '';
      const isUnaryAfterOp = prev === '^' || prev === '*' || prev === '/' || prev === '(';
      if (!isUnaryAfterOp) {
        if (current.trim()) {
          terms.push({ sign, body: current.trim() });
        }
        sign = ch === '-' ? -1 : 1;
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) {
    terms.push({ sign, body: current.trim() });
  }
  return terms;
}

function integrateKnttSingleTerm(
  rawTerm: string,
  sign: 1 | -1,
  variable: string = 'x'
): { primitiveExpr: string; primitiveLatex: string; ruleUsed: string } | null {
  // Extract leading constant multiplier if simple: k * rest
  let coeff = sign;
  let core = rawTerm.trim();

  const coeffMatch = core.match(/^(\d+(?:\.\d+)?)\*(.+)$/);
  if (coeffMatch) {
    coeff = sign * parseFloat(coeffMatch[1]);
    core = coeffMatch[2].trim();
  }

  const formatCoeff = (c: number, bodyLatex: string, isFirst = false): string => {
    const absC = Math.abs(c);
    const signStr = c < 0 ? '-' : isFirst ? '' : '+';
    if (Math.abs(absC - 1) < 1e-10) return `${signStr}${bodyLatex}`;
    return `${signStr}${formatNumberVN(absC, 4)}${bodyLatex}`;
  };

  // 1. k / cos^2(x) -> k * tan(x)
  const invCos2Match = core.match(/^(\d+(?:\.\d+)?)\/\(?cos\(x\)\^2\)?$/i);
  if (invCos2Match) {
    const cTotal = coeff * parseFloat(invCos2Match[1]);
    return {
      primitiveExpr: `${cTotal}*tan(${variable})`,
      primitiveLatex: formatCoeff(cTotal, `\\tan ${variable}`, true),
      ruleUsed: '$\\int \\frac{1}{\\cos^2 x}\\,dx = \\tan x + C$'
    };
  }

  // 2. k / sin^2(x) -> -k * cot(x)
  const invSin2Match = core.match(/^(\d+(?:\.\d+)?)\/\(?sin\(x\)\^2\)?$/i);
  if (invSin2Match) {
    const c2 = -coeff * parseFloat(invSin2Match[1]);
    return {
      primitiveExpr: `${c2}/tan(${variable})`,
      primitiveLatex: formatCoeff(c2, `\\cot ${variable}`, true),
      ruleUsed: '$\\int \\frac{1}{\\sin^2 x}\\,dx = -\\cot x + C$'
    };
  }

  // 3. k / x -> k ln|x|
  const invXMatch = core.match(/^(\d+(?:\.\d+)?)\/x$/);
  if (invXMatch) {
    const cTotal = coeff * parseFloat(invXMatch[1]);
    return {
      primitiveExpr: `${cTotal}*log(abs(${variable}))`,
      primitiveLatex: formatCoeff(cTotal, `\\ln|${variable}|`, true),
      ruleUsed: '$\\int \\frac{1}{x}\\,dx = \\ln|x| + C$'
    };
  }

  // 4. sin(x) -> -cos(x)
  if (/^sin\(x\)$/i.test(core)) {
    const c2 = -coeff;
    return {
      primitiveExpr: `${c2}*cos(${variable})`,
      primitiveLatex: formatCoeff(c2, `\\cos ${variable}`, true),
      ruleUsed: '$\\int \\sin x\\,dx = -\\cos x + C$'
    };
  }

  // 5. cos(x) -> sin(x)
  if (/^cos\(x\)$/i.test(core)) {
    return {
      primitiveExpr: `${coeff}*sin(${variable})`,
      primitiveLatex: formatCoeff(coeff, `\\sin ${variable}`, true),
      ruleUsed: '$\\int \\cos x\\,dx = \\sin x + C$'
    };
  }

  // 6. exp(x) -> e^x
  if (/^exp\(x\)$/i.test(core)) {
    return {
      primitiveExpr: `${coeff}*exp(${variable})`,
      primitiveLatex: formatCoeff(coeff, `e^{${variable}}`, true),
      ruleUsed: '$\\int e^x\\,dx = e^x + C$'
    };
  }

  // 7. a^x -> a^x / ln(a)
  const aPowX = core.match(/^(\d+(?:\.\d+)?)\^x$/i);
  if (aPowX) {
    const aVal = aPowX[1];
    const body = `\\frac{${aVal}^{${variable}}}{\\ln ${aVal}}`;
    return {
      primitiveExpr: `${coeff}*(${aVal}^${variable})/log(${aVal})`,
      primitiveLatex: formatCoeff(coeff, body, true),
      ruleUsed: '$\\int a^x\\,dx = \\frac{a^x}{\\ln a} + C$'
    };
  }

  // 8. sqrt(x) -> (2/3) x^(3/2)
  if (/^sqrt\(x\)$/i.test(core)) {
    const num = coeff * 2;
    const signStr = num < 0 ? '-' : '';
    const absNum = Math.abs(num);
    const frac = Number.isInteger(absNum) && absNum % 3 === 0
      ? `${absNum / 3}`
      : `\\frac{${formatNumberVN(absNum, 2)}}{3}`;
    return {
      primitiveExpr: `${coeff}*(2/3)*(${variable}^(3/2))`,
      primitiveLatex: `${signStr}${frac}${variable}\\sqrt{${variable}}`,
      ruleUsed: '$\\int \\sqrt{x}\\,dx = \\int x^{\\frac{1}{2}}\\,dx = \\frac{2}{3}x\\sqrt{x} + C$'
    };
  }

  // 9. General nerdamer symbolic integration for this term
  try {
    const signedInput = `${sign < 0 ? '-' : ''}(${rawTerm})`;
    const res = integrate(signedInput, variable);
    const resStr = res.toString();
    if (resStr.includes('integrate(')) return null;
    const simp = simplify(resStr).toString();
    return {
      primitiveExpr: simp,
      primitiveLatex: exprToKnttLatex(simp, variable),
      ruleUsed: 'Áp dụng bảng nguyên hàm cơ bản & tính chất tuyến tính'
    };
  } catch {
    return null;
  }
}

export function detectPrimitiveTraps(normalizedExpr: string): TrapWarning[] {
  const traps: TrapWarning[] = [
    {
      id: 'missing_c',
      title: 'Quên hằng số $+C$ khi viết họ nguyên hàm',
      detail: 'Mọi họ nguyên hàm của $f(x)$ trên khoảng $K$ đều có dạng $F(x) + C$ với $C \\in \\mathbb{R}$. Thiếu $+C$ sẽ bị mất điểm khi trình bày tự luận hoặc chọn nhầm đáp án trắc nghiệm.',
      severity: 'amber'
    }
  ];

  if (/\/x\b|x\^\(-1\)|x\^-1/.test(normalizedExpr)) {
    traps.push({
      id: 'ln_abs',
      title: 'Quên dấu giá trị tuyệt đối trong $\\ln|x|$',
      detail: 'Theo SGK Kết nối tri thức: $\\int \\frac{1}{x}\\,dx = \\ln|x| + C$ (với $x \\ne 0$). Nếu chỉ viết $\\ln x + C$ sẽ sai trên khoảng $(-\\infty; 0)$.',
      severity: 'rose'
    });
  }

  if (/\b(sin|cos)\(/.test(normalizedExpr)) {
    traps.push({
      id: 'trig_sign',
      title: 'Nhầm dấu giữa đạo hàm và nguyên hàm của $\\sin x, \\cos x$',
      detail: 'Ghi nhớ: $\\int \\sin x\\,dx = -\\cos x + C$ (có dấu trừ), còn $\\int \\cos x\\,dx = \\sin x + C$ (dấu cộng). Hãy đạo hàm ngược lại để kiểm tra!',
      severity: 'rose'
    });
  }

  if (/1\/\(?sin\(x\)\^2\)?/.test(normalizedExpr)) {
    traps.push({
      id: 'cot_sign',
      title: 'Nhầm dấu nguyên hàm $\\frac{1}{\\sin^2 x}$',
      detail: 'Vì $(\\cot x)\' = -\\frac{1}{\\sin^2 x}$ nên $\\int \\frac{1}{\\sin^2 x}\\,dx = -\\cot x + C$ (nhớ dấu âm!).',
      severity: 'amber'
    });
  }

  if (/\d+\^x/.test(normalizedExpr)) {
    traps.push({
      id: 'ax_lna',
      title: 'Nhân thay vì chia cho $\\ln a$ khi tính $\\int a^x\\,dx$',
      detail: 'Đạo hàm của $a^x$ là $a^x \\ln a$, nên nguyên hàm phải CHIA cho $\\ln a$: $\\int a^x\\,dx = \\frac{a^x}{\\ln a} + C$ ($a > 0, a \\ne 1$).',
      severity: 'indigo'
    });
  }

  return traps;
}

export function computePrimitive(rawExpr: string): PrimitiveResult {
  const norm = normalizeMathExpr(rawExpr, 'x');
  if (!norm) {
    return {
      ok: false,
      error: 'Vui lòng nhập biểu thức hàm số $f(x)$.',
      normalizedExpr: '',
      inputLatex: '',
      primitiveExpr: '',
      primitiveLatex: '',
      terms: [],
      traps: [],
      verifiedNumeric: false
    };
  }

  const inputLatex = exprToKnttLatex(norm, 'x');
  const rawTerms = splitTopLevelTerms(norm);
  const terms: TermBreakdown[] = [];
  const primExprParts: string[] = [];
  const primLatexParts: string[] = [];

  let termByTermOk = rawTerms.length > 0;

  for (let i = 0; i < rawTerms.length; i++) {
    const t = rawTerms[i];
    const integrated = integrateKnttSingleTerm(t.body, t.sign, 'x');
    if (!integrated) {
      termByTermOk = false;
      break;
    }
    const origSign = t.sign < 0 ? '-' : i === 0 ? '' : '+';
    terms.push({
      originalTerm: `${origSign}${t.body}`,
      originalLatex: `${origSign}${exprToKnttLatex(t.body, 'x')}`,
      primitiveLatex: integrated.primitiveLatex,
      ruleUsed: integrated.ruleUsed
    });
    primExprParts.push(`(${integrated.primitiveExpr})`);

    let pLatex = integrated.primitiveLatex.trim();
    if (i > 0 && !pLatex.startsWith('+') && !pLatex.startsWith('-')) {
      pLatex = `+ ${pLatex}`;
    } else if (i > 0 && pLatex.startsWith('-')) {
      pLatex = `- ${pLatex.slice(1).trim()}`;
    } else if (i > 0 && pLatex.startsWith('+')) {
      pLatex = `+ ${pLatex.slice(1).trim()}`;
    }
    primLatexParts.push(pLatex);
  }

  let finalPrimExpr = '';
  let finalPrimLatex = '';

  if (termByTermOk) {
    finalPrimExpr = primExprParts.join('+');
    finalPrimLatex = primLatexParts.join(' ').replace(/^\+\s*/, '').trim();
  } else {
    try {
      const simplified = simplify(norm).toString();
      const res = integrate(simplified, 'x');
      const resStr = res.toString();
      if (resStr.includes('integrate(')) {
        return {
          ok: false,
          error: 'Biểu thức này vượt quá bảng nguyên hàm cơ bản của SGK Toán 12 (KNTT) hoặc không có nguyên hàm sơ cấp.',
          normalizedExpr: norm,
          inputLatex,
          primitiveExpr: '',
          primitiveLatex: '',
          terms: [],
          traps: detectPrimitiveTraps(norm),
          verifiedNumeric: false
        };
      }
      finalPrimExpr = simplify(resStr).toString();
      finalPrimLatex = exprToKnttLatex(finalPrimExpr, 'x');
    } catch (e: any) {
      return {
        ok: false,
        error: `Không thể phân tích biểu thức "${rawExpr}". Hãy kiểm tra lại cú pháp (ví dụ: 3*x^2 - 2/x + sin(x)).`,
        normalizedExpr: norm,
        inputLatex,
        primitiveExpr: '',
        primitiveLatex: '',
        terms: [],
        traps: [],
        verifiedNumeric: false
      };
    }
  }

  // Numerical derivative verification F'(x0) ≈ f(x0)
  let verifiedNumeric = false;
  let sampleCheckPoint: { x0: number; fx0: number; numDerivF: number } | undefined;
  const fFn = compileNumericFn(norm, 'x');
  const FFn = compileNumericFn(finalPrimExpr, 'x');
  if (fFn && FFn) {
    const candidates = [1.35, 0.72, 2.15, 0.45];
    for (const x0 of candidates) {
      const h = 1e-5;
      const fx0 = fFn(x0);
      const dF = (FFn(x0 + h) - FFn(x0 - h)) / (2 * h);
      if (Number.isFinite(fx0) && Number.isFinite(dF)) {
        sampleCheckPoint = { x0, fx0, numDerivF: dF };
        if (Math.abs(fx0 - dF) < Math.max(1e-3, Math.abs(fx0) * 1e-3)) {
          verifiedNumeric = true;
          break;
        }
      }
    }
  }

  return {
    ok: true,
    normalizedExpr: norm,
    inputLatex,
    primitiveExpr: finalPrimExpr,
    primitiveLatex: `${finalPrimLatex} + C`,
    terms,
    traps: detectPrimitiveTraps(norm),
    verifiedNumeric,
    sampleCheckPoint
  };
}

// ============================================================================
// TAB 2: TÍCH PHÂN XÁC ĐỊNH & TỔNG RIEMANN (BÀI 12)
// ============================================================================

export function computeDefiniteIntegral(
  rawExpr: string,
  aVal: number,
  bVal: number,
  nRects: number = 12,
  riemannMode: 'left' | 'midpoint' | 'right' = 'midpoint',
  variable: 'x' | 't' = 'x'
): DefiniteIntegralResult {
  const norm = normalizeMathExpr(rawExpr, variable);
  const inputLatex = exprToKnttLatex(norm, variable);

  if (!norm || !Number.isFinite(aVal) || !Number.isFinite(bVal)) {
    return {
      ok: false,
      error: 'Biểu thức hoặc cận tích phân chưa hợp lệ.',
      normalizedExpr: norm,
      inputLatex,
      a: aVal,
      b: bVal,
      exactText: '',
      exactLatex: '',
      numericValue: NaN,
      riemannSum: NaN,
      riemannError: NaN,
      rectangles: [],
      samples: []
    };
  }

  const fn = compileNumericFn(norm, variable);
  if (!fn) {
    return {
      ok: false,
      error: `Không thể đọc hàm số "${rawExpr}".`,
      normalizedExpr: norm,
      inputLatex,
      a: aVal,
      b: bVal,
      exactText: '',
      exactLatex: '',
      numericValue: NaN,
      riemannSum: NaN,
      riemannError: NaN,
      rectangles: [],
      samples: []
    };
  }

  // Numerical exact value via high-precision composite Simpson
  const numericSimp = numericalIntegrate(fn, aVal, bVal, 400);

  // Symbolic value via nerdamer/calculus defint
  let exactText = formatNumberVN(numericSimp, 4);
  let exactLatex = exactText;
  let numericValue = numericSimp;
  let primitiveLatex: string | undefined;

  try {
    const symDef = defint(norm, variable, aVal, bVal);
    const symStr = symDef.toString();
    const dec = parseFloat(symDef.toDecimal());
    if (Number.isFinite(dec) && !symStr.includes('defint(') && !symStr.includes('integrate(')) {
      if (Math.abs(dec - numericSimp) < Math.max(1e-2, Math.abs(numericSimp) * 1e-2)) {
        exactText = symStr;
        exactLatex = exprToKnttLatex(symStr, variable);
        numericValue = dec;
      }
    }
  } catch {
    // Keep high-precision numeric value
  }

  try {
    const pRes = computePrimitive(variable === 't' ? norm.replace(/\bt\b/g, 'x') : norm);
    if (pRes.ok) {
      primitiveLatex = variable === 't'
        ? pRes.primitiveLatex.replace(/\+ C$/, '').replace(/\bx\b/g, 't').trim()
        : pRes.primitiveLatex.replace(/\+ C$/, '').trim();
    }
  } catch {
    // Optional
  }

  // Riemann rectangles
  const n = Math.max(4, Math.min(80, Math.round(nRects)));
  const lo = Math.min(aVal, bVal);
  const hi = Math.max(aVal, bVal);
  const dx = (hi - lo) / n;
  const rectangles: RiemannRect[] = [];
  let riemannSum = 0;
  const sign = aVal <= bVal ? 1 : -1;

  for (let i = 0; i < n; i++) {
    const xLeft = lo + i * dx;
    const xRight = xLeft + dx;
    const xSample =
      riemannMode === 'left' ? xLeft : riemannMode === 'right' ? xRight : (xLeft + xRight) / 2;
    const y = fn(xSample);
    const height = Number.isFinite(y) ? y : 0;
    rectangles.push({ xLeft, xRight, xSample, height });
    riemannSum += height * dx;
  }
  riemannSum *= sign;

  // Smooth curve samples (extend slightly beyond [lo, hi] for context)
  const span = Math.max(hi - lo, 2);
  const pad = span * 0.2;
  const sMin = lo - pad;
  const sMax = hi + pad;
  const samples: Array<{ x: number; y: number }> = [];
  const totalPts = 220;
  for (let i = 0; i <= totalPts; i++) {
    const x = sMin + (i / totalPts) * (sMax - sMin);
    const y = fn(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e5) {
      samples.push({ x, y });
    }
  }

  return {
    ok: true,
    normalizedExpr: norm,
    inputLatex,
    a: aVal,
    b: bVal,
    exactText,
    exactLatex,
    numericValue,
    riemannSum,
    riemannError: Math.abs(numericValue - riemannSum),
    rectangles,
    samples,
    primitiveLatex
  };
}

// ============================================================================
// TAB 3: PHÂN TÍCH MIỀN 2D (ĐA ĐƯỜNG), GIAO ĐIỂM & DIỆN TÍCH HÌNH PHẲNG
// ============================================================================

function findNumericRoots(
  diffFn: (v: number) => number,
  minV: number,
  maxV: number,
  steps = 400
): number[] {
  const roots: number[] = [];
  const h = (maxV - minV) / steps;
  let prevX = minV;
  let prevY = diffFn(prevX);

  const pushUnique = (r: number) => {
    const clean = Math.abs(r) < 1e-7 ? 0 : Math.round(r * 1e6) / 1e6;
    if (!roots.some(existing => Math.abs(existing - clean) < 1e-3)) {
      roots.push(clean);
    }
  };

  for (let i = 1; i <= steps; i++) {
    const curX = minV + i * h;
    const curY = diffFn(curX);
    if (Number.isFinite(curY) && Math.abs(curY) < 1e-6) {
      pushUnique(curX);
    } else if (Number.isFinite(prevY) && Number.isFinite(curY) && prevY * curY < 0) {
      // Bisection refinement
      let lo = prevX;
      let hi = curX;
      let fLo = prevY;
      for (let iter = 0; iter < 40; iter++) {
        const mid = (lo + hi) / 2;
        const fMid = diffFn(mid);
        if (!Number.isFinite(fMid)) break;
        if (Math.abs(fMid) < 1e-10) {
          lo = hi = mid;
          break;
        }
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      pushUnique((lo + hi) / 2);
    }
    prevX = curX;
    prevY = curY;
  }

  return roots.sort((a, b) => a - b);
}

function solvePairSymbolicAndNumeric(
  expr1: string,
  expr2: string,
  variable: 'x' | 'y',
  minV: number,
  maxV: number
): number[] {
  const found: number[] = [];
  const addUnique = (v: number) => {
    if (!Number.isFinite(v)) return;
    if (v < minV - 1e-4 || v > maxV + 1e-4) return;
    const clean = Math.abs(v) < 1e-7 ? 0 : Math.round(v * 1e6) / 1e6;
    if (!found.some(r => Math.abs(r - clean) < 1e-3)) {
      found.push(clean);
    }
  };

  const f1 = compileNumericFn(expr1, variable);
  const f2 = compileNumericFn(expr2, variable);

  // 1. Try nerdamer symbolic solver first, ALWAYS evaluating exact expressions (e.g. 2^(1/2)) numerically
  //    and verifying |f1(r) - f2(r)| < 1e-2 to prevent parseFloat truncation bugs.
  try {
    const sol = solve(`(${expr1})-(${expr2})`, variable);
    const arr = (sol as any).toArray ? (sol as any).toArray() : [];
    for (const item of arr) {
      const str = item.toString();
      if (str.includes('i')) continue; // Skip complex roots
      const evaluated = evalNumericScalar(str);
      if (Number.isFinite(evaluated)) {
        if (!f1 || !f2) {
          addUnique(evaluated);
        } else {
          const y1 = f1(evaluated);
          const y2 = f2(evaluated);
          if (Number.isFinite(y1) && Number.isFinite(y2) && Math.abs(y1 - y2) < 1e-2) {
            addUnique(evaluated);
          }
        }
      }
    }
  } catch {
    // Fallback to numeric search below
  }

  // 2. Always augment with numeric bisection for transcendental intersections
  if (f1 && f2) {
    const numRoots = findNumericRoots(v => f1(v) - f2(v), minV, maxV, 400);
    for (const r of numRoots) addUnique(r);
  }

  return found.sort((a, b) => a - b);
}

export function analyze2DRegion(
  curves: Curve2D[],
  domainMin = -10,
  domainMax = 10
): Region2DAnalysis {
  const active = curves.filter(c => c.visible && c.expr.trim());
  if (active.length < 2) {
    return {
      ok: false,
      error: 'Cần ít nhất 2 đường đang bật để tạo thành miền hình phẳng khép kín.',
      variable: 'x',
      boundFrom: 0,
      boundTo: 0,
      intersections: [],
      subIntervals: [],
      formulaLatex: '',
      expandedFormulaLatex: '',
      totalAreaExactLatex: '',
      totalAreaNumeric: 0
    };
  }

  // Decide integration variable: if curves include x_of_y (and no y_of_x), integrate along y!
  const xOfYCurves = active.filter(c => c.kind === 'x_of_y' || c.kind === 'x_const');
  const yOfXCurves = active.filter(c => c.kind === 'y_of_x' || c.kind === 'y_const');
  const hasExplicitXofY = active.some(c => c.kind === 'x_of_y');
  const hasExplicitYofX = active.some(c => c.kind === 'y_of_x');

  const variable: 'x' | 'y' = hasExplicitXofY && !hasExplicitYofX ? 'y' : 'x';

  const funcCurves =
    variable === 'x'
      ? active.filter(c => c.kind === 'y_of_x' || c.kind === 'y_const')
      : active.filter(c => c.kind === 'x_of_y' || c.kind === 'x_const');

  const boundLines =
    variable === 'x'
      ? active.filter(c => c.kind === 'x_const')
      : active.filter(c => c.kind === 'y_const');

  if (funcCurves.length === 0) {
    return {
      ok: false,
      error: 'Vui lòng nhập ít nhất 1 đường cong hàm số ($y = f(x)$ hoặc $x = g(y)$).',
      variable,
      boundFrom: 0,
      boundTo: 0,
      intersections: [],
      subIntervals: [],
      formulaLatex: '',
      expandedFormulaLatex: '',
      totalAreaExactLatex: '',
      totalAreaNumeric: 0
    };
  }

  // If only 1 function curve + 2 boundary lines, implicitly add axis (y=0 or x=0)
  const effectiveFuncs: Array<{ id: string; norm: string; latex: string; fn: (v: number) => number }> = [];
  for (const c of funcCurves) {
    const norm = normalizeMathExpr(c.expr, variable);
    const fn = compileNumericFn(norm, variable);
    if (fn) {
      effectiveFuncs.push({
        id: c.id,
        norm,
        latex: exprToKnttLatex(norm, variable),
        fn
      });
    }
  }
  if (effectiveFuncs.length === 1) {
    effectiveFuncs.push({
      id: '__axis__',
      norm: '0',
      latex: '0',
      fn: () => 0
    });
  }

  // Collect all pairwise intersections
  const rawIntersections: Array<{ x: number; y: number; curveIds: [string, string] }> = [];
  const criticalCoords: number[] = [];

  for (let i = 0; i < effectiveFuncs.length; i++) {
    for (let j = i + 1; j < effectiveFuncs.length; j++) {
      const a = effectiveFuncs[i];
      const b = effectiveFuncs[j];
      const roots = solvePairSymbolicAndNumeric(a.norm, b.norm, variable, domainMin, domainMax);
      for (const r of roots) {
        const val = a.fn(r);
        if (!Number.isFinite(val)) continue;
        const pt = variable === 'x' ? { x: r, y: val } : { x: val, y: r };
        if (!rawIntersections.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < 1e-2)) {
          rawIntersections.push({ ...pt, curveIds: [a.id, b.id] });
        }
        if (!criticalCoords.some(c => Math.abs(c - r) < 1e-3)) {
          criticalCoords.push(r);
        }
      }
    }
  }

  // Include explicit vertical/horizontal bound lines
  const explicitBounds: number[] = [];
  for (const bl of boundLines) {
    const v = evalNumericScalar(bl.expr);
    if (Number.isFinite(v)) {
      explicitBounds.push(v);
      if (!criticalCoords.some(c => Math.abs(c - v) < 1e-3)) {
        criticalCoords.push(v);
      }
      // Intersections of bound line with each func
      for (const f of effectiveFuncs) {
        const val = f.fn(v);
        if (Number.isFinite(val)) {
          const pt = variable === 'x' ? { x: v, y: val } : { x: val, y: v };
          if (!rawIntersections.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < 1e-2)) {
            rawIntersections.push({ ...pt, curveIds: [bl.id, f.id] });
          }
        }
      }
    }
  }

  // Sort intersections left-to-right and label A, B, C...
  rawIntersections.sort((p1, p2) => (variable === 'x' ? p1.x - p2.x : p1.y - p2.y));
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const intersections: IntersectionPoint[] = rawIntersections.slice(0, 12).map((p, idx) => ({
    label: letters[idx] || `P_${idx + 1}`,
    x: p.x,
    y: p.y,
    curveIds: p.curveIds
  }));

  // Determine overall integration bounds [boundFrom, boundTo]
  let boundFrom = 0;
  let boundTo = 0;

  if (explicitBounds.length >= 2) {
    explicitBounds.sort((u, v) => u - v);
    boundFrom = explicitBounds[0];
    boundTo = explicitBounds[explicitBounds.length - 1];
  } else if (explicitBounds.length === 1 && criticalCoords.length >= 2) {
    criticalCoords.sort((u, v) => u - v);
    boundFrom = criticalCoords[0];
    boundTo = criticalCoords[criticalCoords.length - 1];
  } else if (criticalCoords.length >= 2) {
    criticalCoords.sort((u, v) => u - v);
    boundFrom = criticalCoords[0];
    boundTo = criticalCoords[criticalCoords.length - 1];
  } else {
    return {
      ok: false,
      error: `Các đường chưa cắt nhau tại đủ 2 điểm trong khoảng $[${domainMin}; ${domainMax}]$. Hãy thêm đường giới hạn (${variable === 'x' ? '$x = a, x = b$' : '$y = c, y = d$'}) hoặc kiểm tra lại phương trình.`,
      variable,
      boundFrom: 0,
      boundTo: 0,
      intersections,
      subIntervals: [],
      formulaLatex: '',
      expandedFormulaLatex: '',
      totalAreaExactLatex: '',
      totalAreaNumeric: 0
    };
  }

  // Build ordered partition points inside [boundFrom, boundTo]
  const pts = criticalCoords
    .filter(c => c >= boundFrom - 1e-4 && c <= boundTo + 1e-4)
    .sort((u, v) => u - v);

  const subIntervals: SubIntervalArea[] = [];
  let totalArea = 0;
  let prevLowerId: string | null = null;
  let prevUpperId: string | null = null;

  const isExplicitBound = (coord: number) =>
    explicitBounds.some(b => Math.abs(b - coord) < 1e-3);

  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    if (p2 - p1 < 1e-4) continue;
    const mid = (p1 + p2) / 2;

    // Evaluate all function curves at midpoint to identify upper & lower boundaries of the enclosed pocket
    const evals = effectiveFuncs
      .map(f => ({ f, val: f.fn(mid) }))
      .filter(item => Number.isFinite(item.val))
      .sort((a, b) => a.val - b.val);

    if (evals.length < 2) continue;

    // For 2 curves: lower = evals[0], upper = evals[1].
    // For 3+ curves (e.g., y=sqrt(x), y=x-2, y=0): trace the closed bounded pocket
    let lower = evals[0].f;
    let upper = evals[evals.length - 1].f;

    if (evals.length >= 3) {
      const isFirst = i === 0;
      const isLast = i === pts.length - 2;
      let bestPair: [typeof lower, typeof upper] = [evals[0].f, evals[1].f];
      let bestScore = -1e9;

      for (let a = 0; a < evals.length - 1; a++) {
        const fa = evals[a].f;
        const fb = evals[a + 1].f;
        const gapLeft = Math.abs(fa.fn(p1) - fb.fn(p1));
        const gapRight = Math.abs(fa.fn(p2) - fb.fn(p2));
        const meetLeft = Number.isFinite(gapLeft) && gapLeft < 0.05;
        const meetRight = Number.isFinite(gapRight) && gapRight < 0.05;

        let sc = 0;
        // Leftmost endpoint without an explicit vertical/horizontal bound line MUST pinch closed!
        if (isFirst && !isExplicitBound(p1)) {
          sc += meetLeft ? 10 : -10;
        }
        // Rightmost endpoint without an explicit bound line MUST pinch closed!
        if (isLast && !isExplicitBound(p2)) {
          sc += meetRight ? 10 : -10;
        }
        // Continuity with previous sub-interval's upper or lower boundary
        if (prevLowerId && prevUpperId) {
          if (fa.id === prevLowerId || fb.id === prevUpperId) sc += 5;
          if (fa.id === prevUpperId || fb.id === prevLowerId) sc += 2;
        }
        if (meetLeft) sc += 2;
        if (meetRight) sc += 2;
        sc += 0.5 / (1 + Math.abs(evals[a + 1].val - evals[a].val));

        if (sc > bestScore) {
          bestScore = sc;
          bestPair = [fa, fb];
        }
      }
      lower = bestPair[0];
      upper = bestPair[1];
    }

    prevLowerId = lower.id;
    prevUpperId = upper.id;

    const diffExpr = `(${upper.norm})-(${lower.norm})`;
    const numArea = Math.abs(numericalIntegrate(v => upper.fn(v) - lower.fn(v), p1, p2, 300));
    const subRat = approximateRational(numArea, 100);
    let areaExactLatex = subRat || formatNumberVN(numArea, 4);

    if (!subRat) {
      try {
        const sym = defint(diffExpr, variable, p1, p2);
        const symStr = sym.toString();
        const dec = evalNumericScalar(symStr);
        if (
          Number.isFinite(dec) &&
          !symStr.includes('defint(') &&
          !symStr.includes('.') &&
          Math.abs(Math.abs(dec) - numArea) < 0.02
        ) {
          areaExactLatex = exprToKnttLatex(symStr.replace(/^-/, ''), variable);
        }
      } catch {
        // Keep clean numeric approximation
      }
    }

    subIntervals.push({
      from: p1,
      to: p2,
      upperExpr: upper.norm,
      lowerExpr: lower.norm,
      upperLatex: upper.latex,
      lowerLatex: lower.latex,
      areaExactLatex,
      areaNumeric: numArea
    });
    totalArea += numArea;
  }

  const dv = `d${variable}`;
  const mainPair = effectiveFuncs.length === 2
    ? `\\left|(${effectiveFuncs[0].latex}) - (${effectiveFuncs[1].latex})\\right|`
    : `\\left|f_{\\text{trên}}(${variable}) - f_{\\text{dưới}}(${variable})\\right|`;

  const formulaLatex = `S = \\int_{${formatNumberVN(boundFrom, 2)}}^{${formatNumberVN(boundTo, 2)}} ${mainPair}\\,${dv}`;
  const expandedFormulaLatex =
    subIntervals.length > 0
      ? `S = ` +
        subIntervals
          .map(
            sub =>
              `\\int_{${formatNumberVN(sub.from, 2)}}^{${formatNumberVN(sub.to, 2)}} \\left[(${sub.upperLatex}) - (${sub.lowerLatex})\\right]\\,${dv}`
          )
          .join(' + ')
      : formulaLatex;

  // Attempt clean exact total LaTeX if rational fraction or single symbolic sub-interval
  const totalRat = approximateRational(totalArea, 100);
  let totalAreaExactLatex = totalRat
    ? totalRat
    : subIntervals.length === 1
      ? subIntervals[0].areaExactLatex
      : formatNumberVN(totalArea, 4);

  return {
    ok: true,
    variable,
    boundFrom,
    boundTo,
    intersections,
    subIntervals,
    formulaLatex,
    expandedFormulaLatex,
    totalAreaExactLatex,
    totalAreaNumeric: totalArea
  };
}

function approximateRational(val: number, maxDen = 24): string | null {
  if (!Number.isFinite(val)) return null;
  if (Math.abs(val - Math.round(val)) < 1e-6) return String(Math.round(val));
  for (let q = 2; q <= maxDen; q++) {
    const p = Math.round(val * q);
    if (Math.abs(val - p / q) < 1e-6) {
      return `\\frac{${p}}{${q}}`;
    }
  }
  return null;
}

// ============================================================================
// TAB 3: THỂ TÍCH KHỐI TRÒN XOAY (Ox / Oy) & MẶT CẮT S(x)
// ============================================================================

export function computeRevolutionVolume(
  axis: 'Ox' | 'Oy',
  outerExprRaw: string,
  innerExprRaw: string,
  aVal: number,
  bVal: number
): VolumeResult {
  const variable = axis === 'Ox' ? 'x' : 'y';
  const outerNorm = normalizeMathExpr(outerExprRaw, variable);
  const innerNorm = normalizeMathExpr(innerExprRaw || '0', variable);
  const lo = Math.min(aVal, bVal);
  const hi = Math.max(aVal, bVal);

  const fOuter = compileNumericFn(outerNorm, variable);
  const fInner = compileNumericFn(innerNorm || '0', variable);

  if (!fOuter || !fInner || !Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 1e-6) {
    return {
      ok: false,
      error: 'Hàm biên hoặc cận tích phân chưa hợp lệ.',
      axis,
      a: lo,
      b: hi,
      formulaLatex: '',
      exactLatex: '',
      numericValue: 0,
      isHollow: false
    };
  }

  const isHollow = innerNorm !== '' && innerNorm !== '0';
  const integrand = (v: number) => {
    const r1 = fOuter(v);
    const r2 = fInner(v);
    if (!Number.isFinite(r1) || !Number.isFinite(r2)) return 0;
    return Math.abs(r1 * r1 - r2 * r2);
  };

  const intWithoutPi = numericalIntegrate(integrand, lo, hi, 400);
  const numericValue = Math.PI * intWithoutPi;

  const outerLatex = exprToKnttLatex(outerNorm, variable);
  const innerLatex = exprToKnttLatex(innerNorm, variable);
  const formulaLatex = isHollow
    ? `V = \\pi \\int_{${formatNumberVN(lo, 2)}}^{${formatNumberVN(hi, 2)}} \\left|(${outerLatex})^2 - (${innerLatex})^2\\right|\\,d${variable}`
    : `V = \\pi \\int_{${formatNumberVN(lo, 2)}}^{${formatNumberVN(hi, 2)}} (${outerLatex})^2\\,d${variable}`;

  let exactLatex = `${formatNumberVN(intWithoutPi, 4)}\\pi \\approx ${formatNumberVN(numericValue, 4)}`;
  const rat = approximateRational(intWithoutPi, 60);
  if (rat) {
    exactLatex = rat === '1'
      ? `\\pi \\approx ${formatNumberVN(numericValue, 4)}`
      : `${rat}\\pi \\approx ${formatNumberVN(numericValue, 4)}`;
  } else {
    try {
      const exprSq = isHollow ? `abs((${outerNorm})^2 - (${innerNorm})^2)` : `(${outerNorm})^2`;
      const sym = defint(exprSq, variable, lo, hi);
      const dec = parseFloat(sym.toDecimal());
      if (Number.isFinite(dec) && !sym.toString().includes('defint(') && Math.abs(dec - intWithoutPi) < 0.02) {
        exactLatex = `\\left(${exprToKnttLatex(sym.toString(), variable)}\\right)\\pi \\approx ${formatNumberVN(numericValue, 4)}`;
      }
    } catch {
      // Keep clean approximation
    }
  }

  return {
    ok: true,
    axis,
    a: lo,
    b: hi,
    formulaLatex,
    exactLatex,
    numericValue,
    isHollow
  };
}

export function buildCrossSectionAreaExpr(
  shape: CrossSectionShape,
  inputExprRaw: string,
  rectRatio = 0.6
): { sExpr: string; sLatex: string } {
  const norm = normalizeMathExpr(inputExprRaw, 'x');
  const aLatex = exprToKnttLatex(norm, 'x');
  switch (shape) {
    case 'custom':
      return { sExpr: norm, sLatex: aLatex };
    case 'square':
      return { sExpr: `(${norm})^2`, sLatex: `(${aLatex})^2` };
    case 'equilateral_triangle':
      return { sExpr: `(sqrt(3)/4)*(${norm})^2`, sLatex: `\\frac{\\sqrt{3}}{4}(${aLatex})^2` };
    case 'circle':
      return { sExpr: `(pi/4)*(${norm})^2`, sLatex: `\\frac{\\pi}{4}(${aLatex})^2` };
    case 'semicircle':
      return { sExpr: `(pi/8)*(${norm})^2`, sLatex: `\\frac{\\pi}{8}(${aLatex})^2` };
    case 'rectangle':
      return { sExpr: `(${rectRatio})*(${norm})^2`, sLatex: `${rectRatio}(${aLatex})^2` };
  }
}

export function computeCrossSectionVolume(
  shape: CrossSectionShape,
  inputExprRaw: string,
  aVal: number,
  bVal: number,
  rectRatio = 0.6
): VolumeResult {
  const lo = Math.min(aVal, bVal);
  const hi = Math.max(aVal, bVal);
  const { sExpr, sLatex } = buildCrossSectionAreaExpr(shape, inputExprRaw, rectRatio);
  const sFn = compileNumericFn(sExpr, 'x');

  if (!sFn || !Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 1e-6) {
    return {
      ok: false,
      error: 'Biểu thức diện tích mặt cắt $S(x)$ hoặc cận $[a; b]$ chưa hợp lệ.',
      axis: 'Sx',
      a: lo,
      b: hi,
      formulaLatex: '',
      exactLatex: '',
      numericValue: 0,
      isHollow: false
    };
  }

  const numericValue = numericalIntegrate(x => Math.max(0, sFn(x)), lo, hi, 400);
  const formulaLatex = `V = \\int_{${formatNumberVN(lo, 2)}}^{${formatNumberVN(hi, 2)}} S(x)\\,dx = \\int_{${formatNumberVN(lo, 2)}}^{${formatNumberVN(hi, 2)}} ${sLatex}\\,dx`;

  const rat = approximateRational(numericValue, 60);
  let exactLatex = rat
    ? `${rat} \\approx ${formatNumberVN(numericValue, 4)}`
    : formatNumberVN(numericValue, 4);

  if (!rat) {
    try {
      const sym = defint(sExpr, 'x', lo, hi);
      const symStr = sym.toString();
      const dec = evalNumericScalar(symStr);
      if (
        Number.isFinite(dec) &&
        !symStr.includes('defint(') &&
        !symStr.includes('.') &&
        Math.abs(dec - numericValue) < 0.02
      ) {
        exactLatex = `${exprToKnttLatex(symStr, 'x')} \\approx ${formatNumberVN(numericValue, 4)}`;
      }
    } catch {
      // Keep clean numeric approximation
    }
  }

  return {
    ok: true,
    axis: 'Sx',
    a: lo,
    b: hi,
    formulaLatex,
    exactLatex,
    numericValue,
    isHollow: false
  };
}

// ============================================================================
// GEMINI AI PEDAGOGICAL LAYER + LOCALSTORAGE CACHE (ANTI-HALLUCINATION)
// ============================================================================

const AI_CACHE_STORAGE_KEY = 'eduplan_integral_ai_cache_v1';
const MAX_CACHE_ENTRIES = 60;

function readAiCache(): Record<string, { text: string; createdAt: number }> {
  try {
    const raw = localStorage.getItem(AI_CACHE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeAiCache(key: string, text: string) {
  try {
    const cache = readAiCache();
    cache[key] = { text, createdAt: Date.now() };
    const entries = Object.entries(cache).sort((a, b) => b[1].createdAt - a[1].createdAt);
    const trimmed = Object.fromEntries(entries.slice(0, MAX_CACHE_ENTRIES));
    localStorage.setItem(AI_CACHE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export async function explainMathWithGemini(
  cacheKey: string,
  verifiedJsonPayload: Record<string, any>,
  taskType: 'primitive' | 'definite' | 'real_world' | 'area_2d' | 'volume_3d',
  forceRefresh = false
): Promise<{ text: string; fromCache: boolean }> {
  if (!forceRefresh) {
    const cache = readAiCache();
    if (cache[cacheKey]?.text) {
      return { text: cache[cacheKey].text, fromCache: true };
    }
  }

  const taskInstructionMap: Record<typeof taskType, string> = {
    primitive:
      'Hãy trình bày lời giải sư phạm từng bước tìm họ nguyên hàm $F(x) + C$ dựa CHÍNH XÁC trên dữ liệu JSON đã tính sẵn bên dưới: tách tổng/hiệu, đưa hằng số ra ngoài dấu nguyên hàm, áp dụng trực tiếp bảng nguyên hàm cơ bản SGK Toán 12 KNTT và kiểm tra lại bằng đạo hàm.',
    definite:
      'Hãy trình bày lời giải sư phạm từng bước tính tích phân xác định dựa CHÍNH XÁC trên JSON đã tính sẵn: tìm một nguyên hàm $F(x)$, áp dụng công thức Newton - Leibniz $F(b) - F(a)$ và giải thích ý nghĩa hình học của hình thang cong.',
    real_world:
      'Hãy giải chi tiết bài toán thực tiễn Chương IV Toán 12 (KNTT) dựa CHÍNH XÁC trên JSON đã tính sẵn, diễn giải ý nghĩa vật lí/kinh tế/thực tiễn của kết quả tích phân và đơn vị đo.',
    area_2d:
      'Hãy trình bày lời giải chi tiết bài toán tính diện tích hình phẳng dựa CHÍNH XÁC trên tọa độ giao điểm và các khoảng đã tách sẵn trong JSON. Giải thích rõ lý do tách khoảng để bỏ dấu trị tuyệt đối.',
    volume_3d:
      'Hãy trình bày lời giải chi tiết bài toán tính thể tích vật thể/khối tròn xoay dựa CHÍNH XÁC trên công thức và kết quả đã tính sẵn trong JSON.'
  };

  const prompt = `Bạn là giáo viên Toán THPT giàu kinh nghiệm giảng dạy chương trình GDPT 2018 (SGK Toán 12 - Kết nối tri thức với cuộc sống).

NHIỆM VỤ: ${taskInstructionMap[taskType]}

QUY TẮC BẮT BUỘC:
1. Bám sát 100% chương trình GDPT 2018 (SGK Kết nối tri thức). TUYỆT ĐỐI KHÔNG dùng tích phân từng phần hay đổi biến số phức tạp (đặt ẩn phụ lượng giác, căn thức phức tạp).
2. TUYỆT ĐỐI tôn trọng kết quả số học và biểu thức đã được kiểm chứng bởi hệ thống CAS trong JSON bên dưới — không tự ý thay đổi đáp số.
3. Mọi công thức, biến số, số đo toán học BẮT BUỘC đặt trong $...$ (nội dòng) hoặc $$...$$ (khối riêng). Dùng \\frac thay vì \\dfrac.
4. Trình bày ngắn gọn, rõ ràng theo từng bước đánh số (**Bước 1**, **Bước 2**, **Kết luận**) để giáo viên chiếu lên bảng hoặc học sinh tự học.

DỮ LIỆU CAS ĐÃ KIỂM CHỨNG (JSON):
${JSON.stringify(verifiedJsonPayload, null, 2)}`;

  const resp = await apiFetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt })
  });

  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData?.error || `Lỗi kết nối AI (HTTP ${resp.status})`);
  }

  const data = await resp.json();
  const text = String(data?.text || '').trim();
  if (!text) throw new Error('AI không trả về nội dung lời giải.');

  writeAiCache(cacheKey, text);
  return { text, fromCache: false };
}

export interface PracticeQuestionMC {
  id: string;
  level: 'Nhận biết' | 'Thông hiểu' | 'Vận dụng';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface PracticeQuestionTF {
  id: string;
  level: 'Nhận biết' | 'Thông hiểu' | 'Vận dụng';
  stem: string;
  hasDerivativeGraph?: boolean;
  statements: Array<{
    label: 'a' | 'b' | 'c' | 'd';
    text: string;
    isTrue: boolean;
    explanation: string;
  }>;
}

export interface PracticeQuestionShort {
  id: string;
  level: 'Nhận biết' | 'Thông hiểu' | 'Vận dụng';
  prompt: string;
  diagramType?: 'tn2026_0101' | 'tn2026_0110';
  numericAnswer: number;
  roundingHint: string;
  tolerance: number;
  explanation: string;
}

export interface PracticeQuiz2018 {
  title: string;
  part1: PracticeQuestionMC[];
  part2: PracticeQuestionTF[];
  part3: PracticeQuestionShort[];
}

export async function generatePracticeQuiz2018(
  level: 'Tất cả' | 'Nhận biết' | 'Thông hiểu' | 'Vận dụng',
  context?: SharedCalculusContext | null
): Promise<PracticeQuiz2018> {
  const ctxBlock = context
    ? `Hãy thiết kế câu hỏi xoay quanh bài toán người dùng vừa thực hành:\n- Chủ đề: ${context.summaryTitle}\n- Biểu thức: ${context.expression}\n- Công thức/Kết quả CAS: ${context.latexSummary}`
    : 'Hãy thiết kế đề luyện tập tổng hợp Chương IV: Nguyên hàm - Tích phân và Ứng dụng hình học (Toán 12 - SGK Kết nối tri thức).';

  const prompt = `Bạn là chuyên gia ra đề thi Tốt nghiệp THPT môn Toán theo cấu trúc GDPT 2018 (SGK Kết nối tri thức với cuộc sống).
${ctxBlock}
Mức độ ưu tiên: ${level}.

RÀNG BUỘC NGHIÊM NGẶT:
- TUYỆT ĐỐI KHÔNG dùng tích phân từng phần hay đổi biến số phức tạp. Chỉ dùng bảng nguyên hàm cơ bản, tính chất tuyến tính, định nghĩa tích phân, ứng dụng diện tích/thể tích và bài toán thực tiễn chuẩn KNTT.
- Mọi công thức, biến số đặt trong $...$ (dùng \\\\frac thay vì \\\\dfrac trong chuỗi JSON — nhớ escape dấu gạch chéo ngược thành \\\\).
- Trả về DUY NHẤT một khối JSON hợp lệ (không thêm chữ ngoài JSON) theo cấu trúc sau:
{
  "title": "Tên ngắn gọn của bộ câu hỏi",
  "part1": [
    {
      "id": "mc1",
      "level": "Nhận biết",
      "prompt": "Đề bài câu trắc nghiệm...",
      "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      "correctIndex": 0,
      "explanation": "Lời giải ngắn gọn chuẩn KNTT"
    }
  ],
  "part2": [
    {
      "id": "tf1",
      "level": "Thông hiểu",
      "stem": "Câu dẫn (cho hàm số $f(x)$ hoặc đồ thị $f'(x)$)...",
      "statements": [
        { "label": "a", "text": "Mệnh đề a...", "isTrue": true, "explanation": "Giải thích..." },
        { "label": "b", "text": "Mệnh đề b...", "isTrue": false, "explanation": "Giải thích..." },
        { "label": "c", "text": "Mệnh đề c...", "isTrue": true, "explanation": "Giải thích..." },
        { "label": "d", "text": "Mệnh đề d...", "isTrue": false, "explanation": "Giải thích..." }
      ]
    }
  ],
  "part3": [
    {
      "id": "sa1",
      "level": "Vận dụng",
      "prompt": "Bài toán thực tiễn hoặc tính diện tích/thể tích yêu cầu làm tròn đến hàng phần trăm...",
      "numericAnswer": 12.5,
      "roundingHint": "Làm tròn đến hàng phần chục",
      "tolerance": 0.05,
      "explanation": "Lời giải chi tiết..."
    }
  ]
}
Hãy tạo đúng: 3 câu part1, 1 câu part2 (đủ 4 ý a,b,c,d), và 2 câu part3.`;

  const resp = await apiFetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt })
  });

  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData?.error || `Lỗi sinh câu hỏi AI (HTTP ${resp.status})`);
  }

  const data = await resp.json();
  const rawText = String(data?.text || '').trim();
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('AI trả về định dạng không phải JSON hợp lệ.');

  const parsed = JSON.parse(jsonMatch[0]) as PracticeQuiz2018;
  if (!Array.isArray(parsed.part1) || !Array.isArray(parsed.part2) || !Array.isArray(parsed.part3)) {
    throw new Error('Cấu trúc bộ câu hỏi trả về không đầy đủ.');
  }
  return parsed;
}
