// ============================================================================
// LIMITS & CONTINUITY MATH ENGINE (Toán 11 - GDPT 2018)
// Safe recursive-descent expression parser (no eval / new Function),
// SGK 11 presets, numerical limit estimators, Casio CALC tables,
// and strict LaTeX solution generators.
// ============================================================================

export type CompiledExpr = {
  ok: true;
  evalFn: (val: number, params?: Record<string, number>) => number;
};

export type CompileError = {
  ok: false;
  error: string;
};

export type CompileResult = CompiledExpr | CompileError;

type Token =
  | { type: "num"; value: number }
  | { type: "ident"; value: string }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "^" }
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "comma" };

/**
 * Convert |expr| absolute value bars into abs(expr).
 * Handles simple and nested bars cleanly.
 */
function preprocessAbsBars(input: string): string {
  let s = input;
  // Iteratively convert inner |...| pairs
  for (let pass = 0; pass < 8; pass++) {
    if (!s.includes("|")) break;
    let out = "";
    let open = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === "|") {
        // Decide whether this '|' opens abs( or closes )
        const prev = out.trimEnd().slice(-1);
        const isOpening =
          !open ||
          prev === "" ||
          prev === "(" ||
          prev === "+" ||
          prev === "-" ||
          prev === "*" ||
          prev === "/" ||
          prev === "^" ||
          prev === ",";
        if (isOpening) {
          out += "abs(";
          open = true;
        } else {
          out += ")";
          open = false;
        }
      } else {
        out += ch;
      }
    }
    if (out === s) break;
    s = out;
  }
  return s;
}

function normalizeMathInput(raw: string): string {
  let s = raw.trim();
  // Replace Vietnamese decimal comma inside numbers like 0,5 -> 0.5
  s = s.replace(/(\d),(\d)/g, "$1.$2");
  // Normalize unicode operators
  s = s
    .replace(/−|–|—/g, "-")
    .replace(/×|·/g, "*")
    .replace(/÷/g, "/")
    .replace(/π/g, "pi")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/√\s*\(/g, "sqrt(")
    .replace(/√\s*([a-zA-Z0-9.]+)/g, "sqrt($1)");
  s = preprocessAbsBars(s);
  return s;
}

const KNOWN_FUNCS = new Set([
  "sqrt",
  "abs",
  "sin",
  "cos",
  "tan",
  "cot",
  "ln",
  "log",
  "exp",
  "floor",
  "ceil",
  "sign",
  "cbrt",
]);

function tokenize(expr: string): Token[] {
  const rawTokens: Token[] = [];
  let i = 0;
  const len = expr.length;

  while (i < len) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < len && /[0-9.]/.test(expr[i])) {
        if (expr[i] === ".") dotCount++;
        numStr += expr[i++];
      }
      if (dotCount > 1 || numStr === ".") {
        throw new Error(`Số không hợp lệ: "${numStr}"`);
      }
      rawTokens.push({ type: "num", value: parseFloat(numStr) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = "";
      while (i < len && /[a-zA-Z0-9_]/.test(expr[i])) {
        id += expr[i++];
      }
      rawTokens.push({ type: "ident", value: id.toLowerCase() });
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
      rawTokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      rawTokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      rawTokens.push({ type: "rparen" });
      i++;
      continue;
    }
    if (ch === ",") {
      rawTokens.push({ type: "comma" });
      i++;
      continue;
    }
    throw new Error(`Ký tự không hợp lệ: "${ch}"`);
  }

  // Insert implicit multiplication tokens (e.g., 2x, 2(x+1), (x-1)(x+1), x sqrt(x))
  const tokens: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const cur = rawTokens[idx];
    if (tokens.length > 0) {
      const prev = tokens[tokens.length - 1];
      const prevIsVal =
        prev.type === "num" ||
        prev.type === "rparen" ||
        (prev.type === "ident" && !KNOWN_FUNCS.has(prev.value));
      const curStartsVal =
        cur.type === "num" || cur.type === "lparen" || cur.type === "ident";
      if (prevIsVal && curStartsVal) {
        tokens.push({ type: "op", value: "*" });
      }
    }
    tokens.push(cur);
  }
  return tokens;
}

type EvalNode = (v: number, params?: Record<string, number>) => number;

export function compileMathExpression(
  raw: string,
  varName: "x" | "n" = "x"
): CompileResult {
  if (!raw || !raw.trim()) {
    return { ok: false, error: "Vui lòng nhập biểu thức toán học." };
  }

  try {
    const normalized = normalizeMathInput(raw);
    const tokens = tokenize(normalized);
    if (tokens.length === 0) {
      return { ok: false, error: "Biểu thức trống." };
    }

    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const parseExpr = (): EvalNode => {
      let left = parseTerm();
      while (peek()?.type === "op" && (peek() as any).value in { "+": 1, "-": 1 }) {
        const op = (consume() as { type: "op"; value: "+" | "-" }).value;
        const right = parseTerm();
        const prevLeft = left;
        left =
          op === "+"
            ? (v, p) => prevLeft(v, p) + right(v, p)
            : (v, p) => prevLeft(v, p) - right(v, p);
      }
      return left;
    };

    const parseTerm = (): EvalNode => {
      let left = parseUnary();
      while (peek()?.type === "op" && (peek() as any).value in { "*": 1, "/": 1 }) {
        const op = (consume() as { type: "op"; value: "*" | "/" }).value;
        const right = parseUnary();
        const prevLeft = left;
        left =
          op === "*"
            ? (v, p) => prevLeft(v, p) * right(v, p)
            : (v, p) => {
                const denom = right(v, p);
                if (denom === 0) return NaN;
                return prevLeft(v, p) / denom;
              };
      }
      return left;
    };

    const parseUnary = (): EvalNode => {
      if (peek()?.type === "op" && ((peek() as any).value === "+" || (peek() as any).value === "-")) {
        const op = (consume() as { type: "op"; value: "+" | "-" }).value;
        const operand = parseUnary();
        return op === "-" ? (v, p) => -operand(v, p) : operand;
      }
      return parsePower();
    };

    const parsePower = (): EvalNode => {
      const base = parsePrimary();
      if (peek()?.type === "op" && (peek() as any).value === "^") {
        consume();
        const exp = parseUnary(); // right-associative, supports 2^-3 and -x^2 = -(x^2)
        return (v, p) => {
          const b = base(v, p);
          const e = exp(v, p);
          if (!Number.isFinite(b) || !Number.isFinite(e)) return NaN;
          if (b < 0 && !Number.isInteger(e)) return NaN;
          return Math.pow(b, e);
        };
      }
      return base;
    };

    const parsePrimary = (): EvalNode => {
      const tok = peek();
      if (!tok) {
        throw new Error("Thiếu toán hạng trong biểu thức.");
      }

      if (tok.type === "num") {
        consume();
        const val = tok.value;
        return () => val;
      }

      if (tok.type === "lparen") {
        consume();
        const inner = parseExpr();
        if (peek()?.type !== "rparen") {
          throw new Error("Thiếu dấu ngoặc đóng ')'.");
        }
        consume();
        return inner;
      }

      if (tok.type === "ident") {
        consume();
        const name = tok.value;

        if (KNOWN_FUNCS.has(name)) {
          if (peek()?.type !== "lparen") {
            throw new Error(`Hàm "${name}" cần dấu ngoặc đơn, ví dụ ${name}(${varName}).`);
          }
          consume();
          const arg = parseExpr();
          if (peek()?.type !== "rparen") {
            throw new Error(`Thiếu dấu ngoặc đóng cho hàm "${name}(...)".`);
          }
          consume();
          return (v, p) => {
            const a = arg(v, p);
            if (!Number.isFinite(a)) return NaN;
            switch (name) {
              case "sqrt":
                return a < 0 ? NaN : Math.sqrt(a);
              case "cbrt":
                return Math.cbrt(a);
              case "abs":
                return Math.abs(a);
              case "sin":
                return Math.sin(a);
              case "cos":
                return Math.cos(a);
              case "tan": {
                const c = Math.cos(a);
                if (Math.abs(c) < 1e-12) return NaN;
                return Math.sin(a) / c;
              }
              case "cot": {
                const s = Math.sin(a);
                if (Math.abs(s) < 1e-12) return NaN;
                return Math.cos(a) / s;
              }
              case "ln":
                return a <= 0 ? NaN : Math.log(a);
              case "log":
                return a <= 0 ? NaN : Math.log10(a);
              case "exp":
                return Math.exp(a);
              case "floor":
                return Math.floor(a);
              case "ceil":
                return Math.ceil(a);
              case "sign":
                return Math.sign(a);
              default:
                return NaN;
            }
          };
        }

        if (name === "pi") return () => Math.PI;
        if (name === "e") return () => Math.E;
        if (name === varName || name === "x" || name === "n") {
          return (v) => v;
        }
        if (name === "m" || name === "q" || name === "a" || name === "k") {
          return (_v, p) => (p && typeof p[name] === "number" ? p[name] : 0);
        }

        throw new Error(`Biến hoặc hàm không nhận diện được: "${name}"`);
      }

      throw new Error("Cú pháp biểu thức không hợp lệ.");
    };

    const ast = parseExpr();
    if (pos < tokens.length) {
      throw new Error("Còn dư ký tự ở cuối biểu thức.");
    }

    return { ok: true, evalFn: ast };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Lỗi cú pháp biểu thức." };
  }
}

// ============================================================================
// FORMATTING HELPERS (Vietnamese decimal comma, clean LaTeX)
// ============================================================================

export function formatVnNumber(num: number, maxDecimals = 4): string {
  if (!Number.isFinite(num)) {
    if (num === Infinity) return "+∞";
    if (num === -Infinity) return "-∞";
    return "Không XĐ";
  }
  if (Math.abs(num) < 1e-12) return "0";
  if (Math.abs(num) >= 1e7) {
    return num.toExponential(2).replace(".", ",");
  }
  const rounded = Number(num.toFixed(maxDecimals));
  return String(rounded).replace(".", ",");
}

export function formatLatexNumber(num: number, maxDecimals = 4): string {
  if (!Number.isFinite(num)) {
    if (num === Infinity) return "+\\infty";
    if (num === -Infinity) return "-\\infty";
    return "\\text{KXĐ}";
  }
  if (Math.abs(num) < 1e-10) return "0";
  const rounded = Number(num.toFixed(maxDecimals));
  if (Number.isInteger(rounded)) return String(rounded);
  return String(rounded).replace(".", "{,}");
}

function findTopLevelSlash(s: string): number {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "/" && depth === 0) return i;
  }
  return -1;
}

function stripOuterParens(s: string): string {
  let t = s.trim();
  while (t.startsWith("(") && t.endsWith(")")) {
    let depth = 0;
    let wrapsAll = true;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === "(") depth++;
      else if (t[i] === ")") depth--;
      if (depth === 0 && i < t.length - 1) {
        wrapsAll = false;
        break;
      }
    }
    if (!wrapsAll) break;
    t = t.slice(1, -1).trim();
  }
  return t;
}

export function rawExprToLatex(raw: string): string {
  const s = raw.trim();
  if (!s) return "";

  const formatAtom = (part: string): string => {
    let out = stripOuterParens(part);
    // Clean implicit multiplication like 2*n -> 2n, 2*x -> 2x
    out = out.replace(/(\d)\s*\*\s*([a-zA-Z(])/g, "$1$2");
    out = out.replace(/\*/g, " \\cdot ");
    // Convert sqrt(...) recursively
    out = out.replace(/sqrt\(([^()]+)\)/g, "\\sqrt{$1}");
    out = out.replace(/abs\(([^()]+)\)/g, "|$1|");
    out = out.replace(/\^([a-zA-Z0-9]+)/g, "^{$1}");
    out = out.replace(/\^\(([^()]+)\)/g, "^{$1}");
    out = out.replace(/sin\(/g, "\\sin(");
    out = out.replace(/cos\(/g, "\\cos(");
    out = out.replace(/tan\(/g, "\\tan(");
    out = out.replace(/cot\(/g, "\\cot(");
    out = out.replace(/ln\(/g, "\\ln(");
    out = out.replace(/log\(/g, "\\log(");
    out = out.replace(/\bpi\b/g, "\\pi");
    return out;
  };

  const slashIdx = findTopLevelSlash(s);
  if (slashIdx > 0 && slashIdx < s.length - 1) {
    const left = s.slice(0, slashIdx).trim();
    const right = s.slice(slashIdx + 1).trim();
    // Only convert to top-level fraction if there's no top-level + or - outside parens
    const hasTopLevelAddSub = (str: string) => {
      let d = 0;
      let inAbs = false;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === "(") d++;
        else if (str[i] === ")") d--;
        else if (str[i] === "|") inAbs = !inAbs;
        else if (i > 0 && d === 0 && !inAbs && (str[i] === "+" || str[i] === "-")) return true;
      }
      return false;
    };
    if (!hasTopLevelAddSub(left) && !hasTopLevelAddSub(right)) {
      return `\\frac{${formatAtom(left)}}{${formatAtom(right)}}`;
    }
  }

  return formatAtom(s);
}

// ============================================================================
// TAB 1: GIỚI HẠN DÃY SỐ (lim u_n)
// ============================================================================

export interface SequencePreset {
  id: string;
  label: string;
  titleText: string;
  badge: string;
  badgeLatex: string;
  expr: string;
  latexExpr: string;
  hasParamQ?: boolean;
  defaultQ?: number;
  yRange: [number, number];
  defaultNMax: number;
  knownLimitDesc: string;
  hintMarkdown: string;
}

export const SEQUENCE_PRESETS: SequencePreset[] = [
  {
    id: "seq_1_over_n",
    label: "1. Dãy cơ bản 1/n",
    titleText: "1. Dãy cơ bản",
    badge: "Giới hạn 0",
    badgeLatex: "Giới hạn $0$",
    expr: "1/n",
    latexExpr: "u_n = \\frac{1}{n}",
    yRange: [-0.4, 1.3],
    defaultNMax: 40,
    knownLimitDesc: "Giới hạn bằng $0$",
    hintMarkdown:
      "Vì $|u_n - 0| = \\frac{1}{n}$ có thể nhỏ hơn bất kì số dương $\\varepsilon > 0$ nào khi $n > \\frac{1}{\\varepsilon}$, nên $\\lim \\frac{1}{n} = 0$.",
  },
  {
    id: "seq_2n_plus_1",
    label: "2. Phân thức (2n+1)/(n+1)",
    titleText: "2. Phân thức",
    badge: "Giới hạn hữu hạn L = 2",
    badgeLatex: "Hữu hạn $L = 2$",
    expr: "(2*n+1)/(n+1)",
    latexExpr: "u_n = \\frac{2n+1}{n+1}",
    yRange: [0.5, 2.6],
    defaultNMax: 50,
    knownLimitDesc: "Giới hạn hữu hạn $L = 2$",
    hintMarkdown:
      "Chia cả tử và mẫu cho $n$: $u_n = \\frac{2 + \\frac{1}{n}}{1 + \\frac{1}{n}} \\to \\frac{2 + 0}{1 + 0} = 2$.",
  },
  {
    id: "seq_q_pow_n",
    label: "3. Cấp số nhân q^n",
    titleText: "3. Cấp số nhân",
    badge: "Tham số q",
    badgeLatex: "Tham số $q$",
    expr: "q^n",
    latexExpr: "u_n = q^n",
    hasParamQ: true,
    defaultQ: 0.75,
    yRange: [-2.2, 2.5],
    defaultNMax: 30,
    knownLimitDesc: "Phụ thuộc $|q|$",
    hintMarkdown:
      "Nếu $|q| < 1$ thì $\\lim q^n = 0$; nếu $q = 1$ thì $\\lim q^n = 1$; nếu $q > 1$ thì $\\lim q^n = +\\infty$; nếu $q \\le -1$ thì dãy không có giới hạn.",
  },
  {
    id: "seq_alt_n",
    label: "4. Dao động tắt dần (-1)^n / n",
    titleText: "4. Dao động tắt dần",
    badge: "Đan dấu về 0",
    badgeLatex: "Đan dấu về $0$",
    expr: "((-1)^n)/n",
    latexExpr: "u_n = \\frac{(-1)^n}{n}",
    yRange: [-1.2, 1.2],
    defaultNMax: 45,
    knownLimitDesc: "Dao động tắt dần về $0$",
    hintMarkdown:
      "Các điểm $(n, u_n)$ nhảy xen kẽ trên và dưới trục $On$, đồng thời $|u_n| = \\frac{1}{n} \\to 0$ nên $\\lim u_n = 0$.",
  },
  {
    id: "seq_radical",
    label: "5. Nhân liên hợp √(n²+2n) - n",
    titleText: "5. Nhân liên hợp",
    badge: "Dạng ∞ - ∞",
    badgeLatex: "Dạng $\\infty - \\infty$",
    expr: "sqrt(n^2+2*n)-n",
    latexExpr: "u_n = \\sqrt{n^2+2n} - n",
    yRange: [0, 1.5],
    defaultNMax: 50,
    knownLimitDesc: "Giới hạn $L = 1$",
    hintMarkdown:
      "Nhân chia với biểu thức liên hợp: $u_n = \\frac{2n}{\\sqrt{n^2+2n} + n} = \\frac{2}{\\sqrt{1+\\frac{2}{n}}+1} \\to \\frac{2}{1+1} = 1$.",
  },
];

export interface SequenceLimitEstimate {
  kind: "finite" | "pos_inf" | "neg_inf" | "oscillating" | "undefined";
  limitValue: number | null;
  latexResult: string;
  statusLabel: string;
}

export function estimateSequenceLimit(
  evalFn: (n: number, params?: Record<string, number>) => number,
  params?: Record<string, number>,
  presetId?: string
): SequenceLimitEstimate {
  // Exact symbolic handling for q^n so boundary cases q = 1, q = -1, |q| > 1 are crystal clear
  if (presetId === "seq_q_pow_n") {
    const q = params?.q ?? 0.75;
    if (Math.abs(q) < 1 - 1e-9) {
      return {
        kind: "finite",
        limitValue: 0,
        latexResult: "0",
        statusLabel: "Hội tụ về $L = 0$ (vì $|q| < 1$)",
      };
    }
    if (Math.abs(q - 1) < 1e-9) {
      return {
        kind: "finite",
        limitValue: 1,
        latexResult: "1",
        statusLabel: "Dãy hằng hội tụ về $L = 1$ (vì $q = 1$)",
      };
    }
    if (q > 1) {
      return {
        kind: "pos_inf",
        limitValue: null,
        latexResult: "+\\infty",
        statusLabel: "Phân kì ra $+\\infty$ (vì $q > 1$)",
      };
    }
    return {
      kind: "oscillating",
      limitValue: null,
      latexResult: "\\text{Không tồn tại}",
      statusLabel: "Dao động, không có giới hạn (vì $q \\le -1$)",
    };
  }

  const samples = [500, 1000, 2000, 5000, 10000, 10001];
  const vals = samples.map((n) => evalFn(n, params));
  const finiteVals = vals.filter((v) => Number.isFinite(v));

  if (finiteVals.length === 0) {
    // Check smaller n to detect fast blow-up (like 1.5^n)
    const small = [10, 20, 30, 40].map((n) => evalFn(n, params));
    const validSmall = small.filter((v) => Number.isFinite(v));
    if (validSmall.length >= 2) {
      const last = validSmall[validSmall.length - 1];
      const prev = validSmall[validSmall.length - 2];
      if (last > 100 && last > prev * 1.5) {
        return {
          kind: "pos_inf",
          limitValue: null,
          latexResult: "+\\infty",
          statusLabel: "Tiến ra $+\\infty$",
        };
      }
      if (last < -100 && last < prev * 1.5) {
        return {
          kind: "neg_inf",
          limitValue: null,
          latexResult: "-\\infty",
          statusLabel: "Tiến ra $-\\infty$",
        };
      }
    }
    return {
      kind: "undefined",
      limitValue: null,
      latexResult: "\\text{Không xác định}",
      statusLabel: "Không xác định với $n$ lớn",
    };
  }

  const v1 = vals[vals.length - 2]; // n = 10000
  const v2 = vals[vals.length - 1]; // n = 10001
  const vMid = vals[1]; // n = 1000

  if (Number.isFinite(v1) && Number.isFinite(v2)) {
    // Check divergence to +-infinity
    if (Math.abs(v1) > 1e5 && Math.sign(v1) === Math.sign(v2) && Math.abs(v1) > Math.abs(vMid) * 2) {
      return v1 > 0
        ? {
            kind: "pos_inf",
            limitValue: null,
            latexResult: "+\\infty",
            statusLabel: "Dãy tiến ra $+\\infty$",
          }
        : {
            kind: "neg_inf",
            limitValue: null,
            latexResult: "-\\infty",
            statusLabel: "Dãy tiến ra $-\\infty$",
          };
    }

    // Check oscillation between even and odd n
    if (Math.abs(v1 - v2) > 0.02) {
      return {
        kind: "oscillating",
        limitValue: null,
        latexResult: "\\text{Không tồn tại}",
        statusLabel: "Dãy dao động, không có giới hạn",
      };
    }

    // Check convergence
    const avg = (v1 + v2) / 2;
    if (Math.abs(avg - vMid) < 0.05 || Math.abs(avg - vals[3]) < 0.005) {
      // Snap clean integers / half-integers
      const nearInt = Math.round(avg * 1000) / 1000;
      const clean = Math.abs(nearInt - Math.round(nearInt)) < 2e-3 ? Math.round(nearInt) : nearInt;
      return {
        kind: "finite",
        limitValue: clean,
        latexResult: formatLatexNumber(clean, 4),
        statusLabel: `Hội tụ về $L = ${formatLatexNumber(clean, 4)}$`,
      };
    }

    if (v1 > vMid + 5 && v1 > 0) {
      return {
        kind: "pos_inf",
        limitValue: null,
        latexResult: "+\\infty",
        statusLabel: "Dãy tiến ra $+\\infty$",
      };
    }
    if (v1 < vMid - 5 && v1 < 0) {
      return {
        kind: "neg_inf",
        limitValue: null,
        latexResult: "-\\infty",
        statusLabel: "Dãy tiến ra $-\\infty$",
      };
    }
  }

  return {
    kind: "oscillating",
    limitValue: null,
    latexResult: "\\text{Không tồn tại}",
    statusLabel: "Dao động / Chưa hội tụ",
  };
}

export function generateSeqSolutionMarkdown(
  exprLatex: string,
  estimate: SequenceLimitEstimate,
  presetHint?: string,
  qVal?: number
): string {
  const qNote =
    typeof qVal === "number"
      ? `\n- Giá trị tham số hiện tại: $q = ${formatLatexNumber(qVal, 2)}$.`
      : "";
  const hintLine = presetHint ? `\n- **Phân tích đại số:** ${presetHint}` : "";

  return `**Kết luận giới hạn dãy số:**
$$\\lim_{n \\to +\\infty} u_n = ${estimate.latexResult}$$
- Biểu thức tổng quát: $${exprLatex}$.${qNote}${hintLine}
- Khi $n$ tăng rất lớn ($n \\to +\\infty$), các điểm $(n; u_n)$ trên đồ thị ${
    estimate.kind === "finite"
      ? `tiến sát về đường thẳng nằm ngang $y = ${estimate.latexResult}$ và nằm gọn trong dải hội tụ $(L - \\varepsilon; L + \\varepsilon)$.`
      : estimate.kind === "pos_inf"
      ? "tăng vượt mọi ngưỡng hữu hạn (tiến ra $+\\infty$)."
      : estimate.kind === "neg_inf"
      ? "giảm vượt mọi ngưỡng hữu hạn (tiến ra $-\\infty$)."
      : "không hội tụ về một giá trị hữu hạn duy nhất."
  }`;
}

// ============================================================================
// TAB 2: GIỚI HẠN HÀM SỐ (lim_{x -> x0} f(x) & lim_{x -> +-inf} f(x))
// ============================================================================

export type FuncLimitMode = "point" | "infinity";

export interface FuncLimitPreset {
  id: string;
  label: string;
  titleLatex: string;
  badge: string;
  badgeLatex: string;
  expr: string;
  latexExpr: string;
  mode: FuncLimitMode;
  x0: number;
  xRange: [number, number];
  yRange: [number, number];
  asymptoteX?: number[];
  asymptoteY?: number[];
  holePoint?: { x: number; y: number };
  hintMarkdown: string;
}

export const FUNC_LIMIT_PRESETS: FuncLimitPreset[] = [
  {
    id: "func_0_over_0",
    label: "1. Dạng 0/0: (x²-1)/(x-1)",
    titleLatex: "Dạng $\\frac{0}{0}$",
    badge: "x → 1 (Lỗ hổng)",
    badgeLatex: "$x \\to 1$ (Lỗ hổng)",
    expr: "(x^2-1)/(x-1)",
    latexExpr: "f(x) = \\frac{x^2 - 1}{x - 1}",
    mode: "point",
    x0: 1,
    xRange: [-3, 5],
    yRange: [-2, 6],
    holePoint: { x: 1, y: 2 },
    hintMarkdown:
      "Hàm số không xác định tại $x_0 = 1$ (có lỗ hổng tại $(1; 2)$), nhưng với $x \\neq 1$ ta rút gọn $f(x) = \\frac{(x-1)(x+1)}{x-1} = x + 1$, suy ra $\\lim_{x \\to 1} f(x) = 2$.",
  },
  {
    id: "func_one_sided",
    label: "2. Hai phía khác nhau: |x-1|/(x-1)",
    titleLatex: "Hai phía khác nhau",
    badge: "x → 1 (Bước nhảy)",
    badgeLatex: "$x \\to 1$ (Bước nhảy)",
    expr: "|x-1|/(x-1)",
    latexExpr: "f(x) = \\frac{|x - 1|}{x - 1}",
    mode: "point",
    x0: 1,
    xRange: [-3, 5],
    yRange: [-2.5, 2.5],
    hintMarkdown:
      "Khi $x < 1$ thì $f(x) = -1 \\Rightarrow \\lim_{x \\to 1^-} f(x) = -1$; khi $x > 1$ thì $f(x) = 1 \\Rightarrow \\lim_{x \\to 1^+} f(x) = 1$. Vì $-1 \\neq 1$ nên không tồn tại $\\lim_{x \\to 1} f(x)$.",
  },
  {
    id: "func_inf_limit",
    label: "3. Giới hạn vô cực: 1/(x-1)",
    titleLatex: "Giới hạn vô cực",
    badge: "Tiệm cận đứng x = 1",
    badgeLatex: "TCĐ $x = 1$",
    expr: "1/(x-1)",
    latexExpr: "f(x) = \\frac{1}{x - 1}",
    mode: "point",
    x0: 1,
    xRange: [-4, 6],
    yRange: [-6, 6],
    asymptoteX: [1],
    asymptoteY: [0],
    hintMarkdown:
      "Khi $x \\to 1^-$ thì $x - 1 < 0$ và tiến về $0$, nên $\\lim_{x \\to 1^-} \\frac{1}{x-1} = -\\infty$. Khi $x \\to 1^+$ thì $x - 1 > 0$, nên $\\lim_{x \\to 1^+} \\frac{1}{x-1} = +\\infty$. Đường thẳng $x = 1$ là tiệm cận đứng.",
  },
  {
    id: "func_at_infinity",
    label: "4. Tại vô cực: (2x-1)/(x+1)",
    titleLatex: "Tại vô cực",
    badge: "Tiệm cận ngang y = 2",
    badgeLatex: "TCN $y = 2$",
    expr: "(2*x-1)/(x+1)",
    latexExpr: "f(x) = \\frac{2x - 1}{x + 1}",
    mode: "infinity",
    x0: -1,
    xRange: [-12, 12],
    yRange: [-6, 8],
    asymptoteX: [-1],
    asymptoteY: [2],
    hintMarkdown:
      "Chia cả tử và mẫu cho $x$: $f(x) = \\frac{2 - \\frac{1}{x}}{1 + \\frac{1}{x}}$. Khi $x \\to \\pm\\infty$ ta có $\\lim_{x \\to -\\infty} f(x) = \\lim_{x \\to +\\infty} f(x) = 2$, suy ra $y = 2$ là tiệm cận ngang.",
  },
];

export interface OneSidedLimitResult {
  kind: "finite" | "pos_inf" | "neg_inf" | "undefined";
  value: number | null;
  latex: string;
  text: string;
}

function classifyApproach(vals: number[]): OneSidedLimitResult {
  const valid = vals.filter((v) => Number.isFinite(v));
  if (valid.length < 2) {
    return { kind: "undefined", value: null, latex: "\\text{KXĐ}", text: "Không xác định" };
  }
  const vPrev = valid[valid.length - 2];
  const vLast = valid[valid.length - 1];
  const vFirst = valid[0];

  if (Math.abs(vLast) > 200 && Math.abs(vLast) > Math.abs(vPrev) * 3 && Math.sign(vLast) === Math.sign(vPrev)) {
    return vLast > 0
      ? { kind: "pos_inf", value: null, latex: "+\\infty", text: "+∞" }
      : { kind: "neg_inf", value: null, latex: "-\\infty", text: "-∞" };
  }

  if (Math.abs(vLast - vPrev) < 1e-2 && Math.abs(vLast) < 1e5) {
    const rounded = Math.round(vLast * 1000) / 1000;
    const clean = Math.abs(rounded - Math.round(rounded)) < 2e-3 ? Math.round(rounded) : rounded;
    return {
      kind: "finite",
      value: clean,
      latex: formatLatexNumber(clean, 3),
      text: formatVnNumber(clean, 3),
    };
  }

  if (Math.abs(vLast) > 500 && Math.abs(vLast) > Math.abs(vFirst) * 10) {
    return vLast > 0
      ? { kind: "pos_inf", value: null, latex: "+\\infty", text: "+∞" }
      : { kind: "neg_inf", value: null, latex: "-\\infty", text: "-∞" };
  }

  return { kind: "undefined", value: null, latex: "\\text{Không tồn tại}", text: "Không tồn tại" };
}

export interface PointLimitsAnalysis {
  left: OneSidedLimitResult;
  right: OneSidedLimitResult;
  twoSidedExists: boolean;
  twoSidedLatex: string;
  fAtX0: number;
  isDefinedAtX0: boolean;
}

export function estimateOneSidedLimitsAtPoint(
  evalFn: (x: number, params?: Record<string, number>) => number,
  x0: number,
  params?: Record<string, number>
): PointLimitsAnalysis {
  const deltas = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5];
  const leftVals = deltas.map((d) => evalFn(x0 - d, params));
  const rightVals = deltas.map((d) => evalFn(x0 + d, params));

  const left = classifyApproach(leftVals);
  const right = classifyApproach(rightVals);
  const fAtX0 = evalFn(x0, params);
  const isDefinedAtX0 = Number.isFinite(fAtX0);

  let twoSidedExists = false;
  let twoSidedLatex = "\\text{Không tồn tại}";

  if (left.kind === "finite" && right.kind === "finite" && left.value !== null && right.value !== null) {
    if (Math.abs(left.value - right.value) < 1e-2) {
      twoSidedExists = true;
      twoSidedLatex = left.latex;
    }
  } else if (left.kind === "pos_inf" && right.kind === "pos_inf") {
    twoSidedExists = true;
    twoSidedLatex = "+\\infty";
  } else if (left.kind === "neg_inf" && right.kind === "neg_inf") {
    twoSidedExists = true;
    twoSidedLatex = "-\\infty";
  }

  return { left, right, twoSidedExists, twoSidedLatex, fAtX0, isDefinedAtX0 };
}

export interface InfinityLimitsAnalysis {
  negInf: OneSidedLimitResult;
  posInf: OneSidedLimitResult;
}

export function estimateLimitsAtInfinity(
  evalFn: (x: number, params?: Record<string, number>) => number,
  params?: Record<string, number>
): InfinityLimitsAnalysis {
  const steps = [10, 100, 1000, 10000, 100000];
  const negVals = steps.map((s) => evalFn(-s, params));
  const posVals = steps.map((s) => evalFn(s, params));
  return {
    negInf: classifyApproach(negVals),
    posInf: classifyApproach(posVals),
  };
}

export function generateFuncLimitSolutionMarkdown(
  exprLatex: string,
  mode: FuncLimitMode,
  x0: number,
  pointAnalysis: PointLimitsAnalysis,
  infAnalysis: InfinityLimitsAnalysis,
  presetHint?: string
): string {
  const hintLine = presetHint ? `\n- **Giải thích:** ${presetHint}` : "";
  if (mode === "point") {
    const x0Str = formatLatexNumber(x0, 3);
    const conclusion = pointAnalysis.twoSidedExists
      ? `Vì $\\lim_{x \\to ${x0Str}^-} f(x) = \\lim_{x \\to ${x0Str}^+} f(x) = ${pointAnalysis.twoSidedLatex}$ nên tồn tại giới hạn: $$\\lim_{x \\to ${x0Str}} f(x) = ${pointAnalysis.twoSidedLatex}$$`
      : `Vì $\\lim_{x \\to ${x0Str}^-} f(x) = ${pointAnalysis.left.latex} \\neq ${pointAnalysis.right.latex} = \\lim_{x \\to ${x0Str}^+} f(x)$ nên **không tồn tại** $\\lim_{x \\to ${x0Str}} f(x)$.`;

    return `**Phân tích giới hạn hàm số $${exprLatex}$ tại $x_0 = ${x0Str}$:**
- Giới hạn bên trái: $\\lim_{x \\to ${x0Str}^-} f(x) = ${pointAnalysis.left.latex}$.
- Giới hạn bên phải: $\\lim_{x \\to ${x0Str}^+} f(x) = ${pointAnalysis.right.latex}$.
- ${conclusion}${hintLine}`;
  }

  return `**Phân tích giới hạn hàm số $${exprLatex}$ tại vô cực:**
- Khi $x \\to -\\infty$: $\\lim_{x \\to -\\infty} f(x) = ${infAnalysis.negInf.latex}$.
- Khi $x \\to +\\infty$: $\\lim_{x \\to +\\infty} f(x) = ${infAnalysis.posInf.latex}$.${hintLine}`;
}

// ============================================================================
// TAB 3: HÀM SỐ LIÊN TỤC TẠI x0 (TƯƠNG TÁC THAM SỐ m)
// ============================================================================

export type PiecewiseKind = "hole_fill" | "two_branch_ge_lt";

export interface ContinuityPreset {
  id: string;
  label: string;
  titleLatex: string;
  badge: string;
  badgeLatex: string;
  kind: PiecewiseKind;
  x0: number;
  // For "hole_fill": branch1 is x != x0, pointExpr is x = x0 (e.g., "m")
  // For "two_branch_ge_lt": branchRight is x >= x0, branchLeft is x < x0
  exprMain: string; // x != x0 (hole_fill) OR x >= x0 (two_branch_ge_lt)
  exprAlt: string; // x = x0 (hole_fill) OR x < x0 (two_branch_ge_lt)
  latexPiecewise: string;
  mRange: [number, number];
  mStep: number;
  defaultM: number;
  targetM: number | null; // null if non-removable discontinuity
  xRange: [number, number];
  yRange: [number, number];
  asymptoteX?: number[];
  hintMarkdown: string;
}

export const CONTINUITY_PRESETS: ContinuityPreset[] = [
  {
    id: "cont_hole_x2",
    label: "1. Khử lỗ hổng tại x₀ = 2",
    titleLatex: "Khử lỗ hổng tại $x_0 = 2$",
    badge: "Liên tục khi m = 4",
    badgeLatex: "Khớp $m = 4$",
    kind: "hole_fill",
    x0: 2,
    exprMain: "(x^2-4)/(x-2)",
    exprAlt: "m",
    latexPiecewise:
      "f(x) = \\begin{cases} \\frac{x^2 - 4}{x - 2} & \\text{khi } x \\neq 2 \\\\ m & \\text{khi } x = 2 \\end{cases}",
    mRange: [-1, 8],
    mStep: 0.1,
    defaultM: 1.5,
    targetM: 4,
    xRange: [-2, 6],
    yRange: [-1, 8],
    hintMarkdown:
      "Với $x \\neq 2$, ta có $f(x) = \\frac{(x-2)(x+2)}{x-2} = x + 2 \\Rightarrow \\lim_{x \\to 2} f(x) = 4$. Để hàm số liên tục tại $x_0 = 2$ thì $f(2) = \\lim_{x \\to 2} f(x) \\Leftrightarrow m = 4$.",
  },
  {
    id: "cont_two_branch",
    label: "2. Hàm hai nhánh tại x₀ = 1",
    titleLatex: "Hàm hai nhánh tại $x_0 = 1$",
    badge: "Liên tục khi m = 0",
    badgeLatex: "Khớp $m = 0$",
    kind: "two_branch_ge_lt",
    x0: 1,
    exprMain: "x^2+1", // x >= 1
    exprAlt: "2*x+m", // x < 1
    latexPiecewise:
      "f(x) = \\begin{cases} x^2 + 1 & \\text{khi } x \\ge 1 \\\\ 2x + m & \\text{khi } x < 1 \\end{cases}",
    mRange: [-4, 4],
    mStep: 0.1,
    defaultM: -1.5,
    targetM: 0,
    xRange: [-3, 4],
    yRange: [-4, 8],
    hintMarkdown:
      "Ta có $f(1) = 1^2 + 1 = 2$, $\\lim_{x \\to 1^+} f(x) = 2$ và $\\lim_{x \\to 1^-} f(x) = 2 \\cdot 1 + m = 2 + m$. Để hàm số liên tục tại $x_0 = 1$ thì $2 + m = 2 \\Leftrightarrow m = 0$.",
  },
  {
    id: "cont_non_removable",
    label: "3. Gián đoạn không khử được (1/x)",
    titleLatex: "Gián đoạn không khử được ($\\frac{1}{x}$)",
    badge: "Không có m thỏa mãn",
    badgeLatex: "Không có $m$",
    kind: "hole_fill",
    x0: 0,
    exprMain: "1/x",
    exprAlt: "m",
    latexPiecewise:
      "f(x) = \\begin{cases} \\frac{1}{x} & \\text{khi } x \\neq 0 \\\\ m & \\text{khi } x = 0 \\end{cases}",
    mRange: [-5, 5],
    mStep: 0.5,
    defaultM: 1,
    targetM: null,
    xRange: [-5, 5],
    yRange: [-6, 6],
    asymptoteX: [0],
    hintMarkdown:
      "Vì $\\lim_{x \\to 0^-} \\frac{1}{x} = -\\infty$ và $\\lim_{x \\to 0^+} \\frac{1}{x} = +\\infty$ nên không tồn tại giới hạn hữu hạn $\\lim_{x \\to 0} f(x)$. Do đó **không tồn tại** giá trị $m$ nào để hàm số liên tục tại $x_0 = 0$.",
  },
];

export interface ContinuityAnalysis {
  x0: number;
  m: number;
  fAtX0: number;
  leftLimit: OneSidedLimitResult;
  rightLimit: OneSidedLimitResult;
  limitExistsFinite: boolean;
  limitValue: number | null;
  isContinuous: boolean;
  gapDistance: number | null;
}

export function evaluatePiecewise(
  preset: ContinuityPreset,
  mainFn: (x: number, p?: Record<string, number>) => number,
  altFn: (x: number, p?: Record<string, number>) => number,
  x: number,
  m: number
): number {
  const params = { m };
  if (preset.kind === "hole_fill") {
    if (Math.abs(x - preset.x0) < 1e-11) {
      return altFn(x, params);
    }
    return mainFn(x, params);
  }
  // two_branch_ge_lt: main is x >= x0, alt is x < x0
  if (x >= preset.x0 - 1e-11) {
    return mainFn(x, params);
  }
  return altFn(x, params);
}

export function analyzeContinuityAtPoint(
  preset: ContinuityPreset,
  mainFn: (x: number, p?: Record<string, number>) => number,
  altFn: (x: number, p?: Record<string, number>) => number,
  m: number
): ContinuityAnalysis {
  const x0 = preset.x0;
  const params = { m };
  const fAtX0 =
    preset.kind === "hole_fill" ? altFn(x0, params) : mainFn(x0, params);

  const deltas = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5];
  const leftVals = deltas.map((d) =>
    preset.kind === "hole_fill"
      ? mainFn(x0 - d, params)
      : altFn(x0 - d, params)
  );
  const rightVals = deltas.map((d) => mainFn(x0 + d, params));

  const leftLimit = classifyApproach(leftVals);
  const rightLimit = classifyApproach(rightVals);

  const limitExistsFinite =
    leftLimit.kind === "finite" &&
    rightLimit.kind === "finite" &&
    leftLimit.value !== null &&
    rightLimit.value !== null &&
    Math.abs(leftLimit.value - rightLimit.value) < 0.04;

  const limitValue = limitExistsFinite ? rightLimit.value : null;

  let gapDistance: number | null = null;
  if (preset.kind === "hole_fill" && limitValue !== null && Number.isFinite(fAtX0)) {
    gapDistance = Math.abs(fAtX0 - limitValue);
  } else if (
    preset.kind === "two_branch_ge_lt" &&
    leftLimit.value !== null &&
    rightLimit.value !== null
  ) {
    gapDistance = Math.abs(leftLimit.value - rightLimit.value);
  }

  const isContinuous =
    limitExistsFinite &&
    limitValue !== null &&
    Number.isFinite(fAtX0) &&
    Math.abs(fAtX0 - limitValue) < 0.04;

  return {
    x0,
    m,
    fAtX0,
    leftLimit,
    rightLimit,
    limitExistsFinite,
    limitValue,
    isContinuous,
    gapDistance,
  };
}

export function generateContinuitySolutionMarkdown(
  preset: ContinuityPreset,
  analysis: ContinuityAnalysis
): string {
  const x0Str = formatLatexNumber(analysis.x0, 2);
  const mStr = formatLatexNumber(analysis.m, 2);
  const fx0Str = formatLatexNumber(analysis.fAtX0, 2);

  const step2 =
    analysis.leftLimit.kind === "finite" &&
    analysis.rightLimit.kind === "finite" &&
    analysis.limitExistsFinite &&
    analysis.limitValue !== null
      ? `Ta có $\\lim_{x \\to ${x0Str}^-} f(x) = ${analysis.leftLimit.latex}$ và $\\lim_{x \\to ${x0Str}^+} f(x) = ${analysis.rightLimit.latex}$, suy ra $\\lim_{x \\to ${x0Str}} f(x) = ${formatLatexNumber(analysis.limitValue, 2)}$.`
      : `Ta có $\\lim_{x \\to ${x0Str}^-} f(x) = ${analysis.leftLimit.latex}$ và $\\lim_{x \\to ${x0Str}^+} f(x) = ${analysis.rightLimit.latex}$ (không bằng nhau hoặc tiến ra vô cực) $\\Rightarrow$ không tồn tại giới hạn hữu hạn $\\lim_{x \\to ${x0Str}} f(x)$.`;

  const step3 = analysis.isContinuous
    ? `Vì $\\lim_{x \\to ${x0Str}} f(x) = f(${x0Str}) = ${fx0Str}$ nên hàm số **liên tục tại $x_0 = ${x0Str}$** với $m = ${mStr}$.`
    : analysis.limitExistsFinite && analysis.limitValue !== null
    ? `Vì $\\lim_{x \\to ${x0Str}} f(x) = ${formatLatexNumber(analysis.limitValue, 2)} \\neq ${fx0Str} = f(${x0Str})$ nên hàm số **gián đoạn tại $x_0 = ${x0Str}$** với $m = ${mStr}$.`
    : `Vì không tồn tại giới hạn hữu hạn $\\lim_{x \\to ${x0Str}} f(x)$ nên hàm số **gián đoạn tại $x_0 = ${x0Str}$** với $m = ${mStr}$.`;

  return `**Kiểm tra tính liên tục tại $x_0 = ${x0Str}$ (đang chọn $m = ${mStr}$):**
1. **Bước 1 — Giá trị hàm số tại $x_0$:** $f(${x0Str}) = ${fx0Str}$.
2. **Bước 2 — Giới hạn tại $x_0$:** ${step2}
3. **Bước 3 — So sánh & Kết luận:** ${step3}

- **Gợi ý SGK 11:** ${preset.hintMarkdown}`;
}
