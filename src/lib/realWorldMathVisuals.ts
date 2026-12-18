/**
 * Deterministic Parametric Mathematical SVG Illustration Engine
 * Generates 100% mathematically accurate, textbook-grade vector diagrams
 * for real-world Applied (Vận dụng) and High-Applied (Vận dụng cao) math problems.
 */

export interface RealWorldFigureSpec {
  type:
    | 'function_plot'
    | 'triangle_survey'
    | 'geometry_2d'
    | 'solid_3d'
    | 'sequence_chart'
    | 'vector_physics'
    | 'statistics_chart'
    | 'probability_tree';
  title?: string;
  caption?: string;
  params?: Record<string, any>;
  // Allow flat fields as fallback if model places keys at top level
  [key: string]: any;
}

function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmtNum(n: number, maxDecimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Number(n.toFixed(maxDecimals));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Safe deterministic recursive-descent math expression evaluator for function_plot & TikZ curves.
 * Supports: + - * / ^ (with proper math precedence so -x^2 = -(x^2), NEVER JS SyntaxError!),
 * parentheses, |...|, x/t/\x variable, sin, cos, tan, cot, sqrt, cbrt, abs, ln, log, log2, log10, exp, pi, e, \frac, \sqrt.
 */
export function evaluateMathExpression(rawExpr: string, xVal: number): number {
  if (!rawExpr || typeof rawExpr !== 'string') return NaN;
  let expr = rawExpr
    .trim()
    .replace(/\$+/g, '')
    .replace(/^[a-zA-Z]\s*\(\s*[xt]\s*\)\s*=\s*/i, '')
    .replace(/^y\s*=\s*/i, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\cdot|\\times|×|·/g, '*')
    .replace(/\\div|÷/g, '/')
    .replace(/−|–|—/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/\\pi\b|π/g, 'pi')
    .replace(/\\x\b/g, 'x')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '(($1)/($2))')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '(($1)/($2))')
    .replace(/\\(?:d|t)?frac\s*([0-9a-zA-Z]+)\s*\{([^{}]+)\}/g, '(($1)/($2))')
    .replace(/\\sqrt\s*\[\s*3\s*\]\s*\{([^{}]+)\}/g, 'cbrt($1)')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, 'sqrt($1)')
    .replace(/\\log_\{?\s*([0-9.]+)\s*\}?\s*\(([^()]+)\)/g, '(ln($2)/ln($1))')
    .replace(/\\log_\{?\s*([0-9.]+)\s*\}?\s*([a-zA-Z0-9]+)/g, '(ln($2)/ln($1))')
    .replace(/\\(?:sin|cos|tan|cot|sqrt|cbrt|abs|ln|log|exp)\b/g, (m) => m.slice(1))
    .replace(/\|([^|]+)\|/g, 'abs($1)')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\bt\b/g, 'x')
    // TikZ degree-to-radian helpers like sin(\x r) or deg(\x)
    .replace(/\b(sin|cos|tan|cot)\s*\(([^()]*?)\s+r\s*\)/g, '$1($2)')
    .replace(/\s+/g, '');

  if (!expr) return NaN;

  // Tokenize into numbers, identifiers, operators, and parentheses
  type Tok = { kind: 'num' | 'id' | 'op' | 'lp' | 'rp' | 'comma'; val: string };
  const tokens: Tok[] = [];
  let idx = 0;
  while (idx < expr.length) {
    const ch = expr[idx];
    if (/[0-9.]/.test(ch)) {
      let end = idx + 1;
      while (end < expr.length && /[0-9.]/.test(expr[end])) end++;
      tokens.push({ kind: 'num', val: expr.slice(idx, end) });
      idx = end;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let end = idx + 1;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) end++;
      const word = expr.slice(idx, end).toLowerCase();
      // Split known function/constant prefixes if concatenated e.g. ex -> e * x, pix -> pi * x, xsin -> x * sin
      const KNOWN_TOKENS = ['log10', 'log2', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'cot', 'abs', 'exp', 'pow', 'deg', 'rad', 'log', 'ln', 'pi', 'x', 'e'];
      if (KNOWN_TOKENS.includes(word)) {
        tokens.push({ kind: 'id', val: word });
      } else {
        let rem = word;
        let matchedAll = true;
        const subTokens: string[] = [];
        while (rem.length > 0) {
          const hit = KNOWN_TOKENS.find((tk) => rem.startsWith(tk));
          if (!hit) {
            matchedAll = false;
            break;
          }
          subTokens.push(hit);
          rem = rem.slice(hit.length);
        }
        if (matchedAll && subTokens.length > 0) {
          for (const tk of subTokens) tokens.push({ kind: 'id', val: tk });
        } else {
          tokens.push({ kind: 'id', val: word });
        }
      }
      idx = end;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ kind: 'op', val: ch });
      idx++;
      continue;
    }
    if (ch === '(' || ch === '{' || ch === '[') {
      tokens.push({ kind: 'lp', val: '(' });
      idx++;
      continue;
    }
    if (ch === ')' || ch === '}' || ch === ']') {
      tokens.push({ kind: 'rp', val: ')' });
      idx++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ kind: 'comma', val: ',' });
      idx++;
      continue;
    }
    return NaN;
  }

  const FN_SET = new Set(['sin', 'cos', 'tan', 'cot', 'sqrt', 'cbrt', 'abs', 'ln', 'log', 'log2', 'log10', 'exp', 'pow', 'deg', 'rad']);
  // Expand implicit multiplication tokens (e.g. 2 x -> 2 * x, ) ( -> ) * (, x ( -> x * ()
  const expanded: Tok[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i];
    if (expanded.length > 0) {
      const prev = expanded[expanded.length - 1];
      const prevIsVal = prev.kind === 'num' || prev.kind === 'rp' || (prev.kind === 'id' && !FN_SET.has(prev.val));
      const curStartsVal = cur.kind === 'num' || cur.kind === 'lp' || cur.kind === 'id';
      if (prevIsVal && curStartsVal) {
        expanded.push({ kind: 'op', val: '*' });
      }
    }
    expanded.push(cur);
  }

  let pos = 0;
  const peek = () => expanded[pos];
  const consume = () => expanded[pos++];

  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek()?.kind === 'op' && (peek()!.val === '+' || peek()!.val === '-')) {
      const op = consume().val;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseUnary();
    while (peek()?.kind === 'op' && (peek()!.val === '*' || peek()!.val === '/')) {
      const op = consume().val;
      const right = parseUnary();
      if (op === '/') {
        if (Math.abs(right) < 1e-12) return NaN;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  };

  // Standard mathematical precedence: -x^2 === -(x^2), NOT (-x)^2!
  const parseUnary = (): number => {
    if (peek()?.kind === 'op' && (peek()!.val === '+' || peek()!.val === '-')) {
      const op = consume().val;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePower();
  };

  const parsePower = (): number => {
    const base = parsePrimary();
    if (peek()?.kind === 'op' && peek()!.val === '^') {
      consume();
      const exp = parseUnary(); // Right-associative and allows 2^-3
      if (base < 0 && !Number.isInteger(exp)) {
        // Handle odd rational roots like (-8)^(1/3) cleanly
        const inv = 1 / exp;
        if (Math.abs(inv - Math.round(inv)) < 1e-6 && Math.round(inv) % 2 !== 0) {
          return -Math.pow(-base, exp);
        }
        return NaN;
      }
      return Math.pow(base, exp);
    }
    return base;
  };

  const parsePrimary = (): number => {
    const tok = peek();
    if (!tok) return NaN;
    if (tok.kind === 'num') {
      consume();
      return parseFloat(tok.val);
    }
    if (tok.kind === 'lp') {
      consume();
      const val = parseExpr();
      if (peek()?.kind === 'rp') consume();
      return val;
    }
    if (tok.kind === 'id') {
      consume();
      const name = tok.val;
      if (name === 'x') return xVal;
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (FN_SET.has(name)) {
        let arg1: number;
        let arg2: number | undefined;
        if (peek()?.kind === 'lp') {
          consume();
          arg1 = parseExpr();
          if (peek()?.kind === 'comma') {
            consume();
            arg2 = parseExpr();
          }
          if (peek()?.kind === 'rp') consume();
        } else {
          arg1 = parseUnary();
        }
        switch (name) {
          case 'sin': return Math.sin(arg1);
          case 'cos': return Math.cos(arg1);
          case 'tan': return Math.abs(Math.cos(arg1)) < 1e-6 ? NaN : Math.tan(arg1);
          case 'cot': return Math.abs(Math.sin(arg1)) < 1e-6 ? NaN : Math.cos(arg1) / Math.sin(arg1);
          case 'sqrt': return arg1 < 0 ? NaN : Math.sqrt(arg1);
          case 'cbrt': return Math.cbrt(arg1);
          case 'abs': return Math.abs(arg1);
          case 'ln': return arg1 <= 0 ? NaN : Math.log(arg1);
          case 'log': return arg1 <= 0 ? NaN : Math.log10(arg1);
          case 'log2': return arg1 <= 0 ? NaN : Math.log2(arg1);
          case 'log10': return arg1 <= 0 ? NaN : Math.log10(arg1);
          case 'exp': return Math.exp(arg1);
          case 'deg': return (arg1 * Math.PI) / 180;
          case 'rad': return arg1;
          case 'pow': return arg2 !== undefined ? Math.pow(arg1, arg2) : NaN;
          default: return NaN;
        }
      }
      return NaN;
    }
    return NaN;
  };

  try {
    const val = parseExpr();
    if (pos !== expanded.length) return NaN;
    return typeof val === 'number' && Number.isFinite(val) ? val : NaN;
  } catch {
    return NaN;
  }
}

/**
 * Returns true if an SVG string appears to draw ONLY a coordinate plane (axes O, x, y)
 * with NO visible function curve, geometric figure, or data shape inside it.
 * Used across the entire app to guarantee ZERO empty coordinate axes ever reach the user.
 */
export function isEmptyCoordinateAxesSvg(svgCode: string): boolean {
  if (!svgCode || !/<svg\b/i.test(svgCode)) return false;
  const raw = String(svgCode);

  const textLabels: string[] = [];
  const textRe = /<text\b[^>]*>([\s\S]*?)<\/text>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = textRe.exec(raw)) !== null) {
    const cleaned = tm[1].replace(/<[^>]+>/g, '').trim();
    if (cleaned) textLabels.push(cleaned);
  }

  const hasAxisLabels =
    textLabels.some((t) => /^O$/i.test(t)) &&
    textLabels.some((t) => /^x(\b|\s*\()/i.test(t)) &&
    textLabels.some((t) => /^y(\b|\s*\()/i.test(t));

  // Count solid horizontal/vertical arrowed axis lines
  const axisLines = Array.from(raw.matchAll(/<line\b[^>]*marker-end[^>]*>/gi));
  const looksLikeAxes = hasAxisLabels || axisLines.length >= 2;
  if (!looksLikeAxes) return false;

  // 1. Check for any non-dashed <path> with meaningful 2D span (actual function curve or arc)
  const pathMatches = Array.from(raw.matchAll(/<path\b[^>]*\bd\s*=\s*["']([^"']+)["'][^>]*>/gi));
  for (const pm of pathMatches) {
    const tag = pm[0];
    if (/stroke-dasharray/i.test(tag)) continue;
    // Skip tiny arrowhead paths inside <defs><marker>
    const beforeTag = raw.slice(Math.max(0, (pm.index || 0) - 240), pm.index || 0);
    if (/<marker\b[^>]*>(?:(?!<\/marker>).)*$/is.test(beforeTag)) continue;
    if (/<pattern\b[^>]*>(?:(?!<\/pattern>).)*$/is.test(beforeTag)) continue;

    const coords = Array.from(pm[1].matchAll(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/g));
    if (coords.length >= 3) {
      const xs = coords.map((c) => Number(c[1])).filter(Number.isFinite);
      const ys = coords.map((c) => Number(c[2])).filter(Number.isFinite);
      if (xs.length >= 3 && ys.length >= 3) {
        const xSpan = Math.max(...xs) - Math.min(...xs);
        const ySpan = Math.max(...ys) - Math.min(...ys);
        if ((xSpan >= 14 && ySpan >= 6) || xSpan >= 45 || ySpan >= 45) {
          return false;
        }
      }
    }
  }

  // 2. Check for large circles/ellipses (radius >= 12) or polygons/polylines (excluding tiny arrow triangles)
  const hasLargeCircle = Array.from(raw.matchAll(/<(?:circle|ellipse)\b[^>]*>/gi)).some((m) => {
    const rM = m[0].match(/\brx?\s*=\s*["'](\d+(?:\.\d+)?)["']/i);
    return Boolean(rM && Number(rM[1]) >= 12);
  });
  if (hasLargeCircle) return false;

  const hasPolyShape = Array.from(raw.matchAll(/<(?:polygon|polyline)\b[^>]*points\s*=\s*["']([^"']+)["'][^>]*>/gi)).some((m) => {
    const coords = Array.from(m[1].matchAll(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/g));
    if (coords.length < 3) return false;
    const xs = coords.map((c) => Number(c[1])).filter(Number.isFinite);
    const ys = coords.map((c) => Number(c[2])).filter(Number.isFinite);
    return (Math.max(...xs) - Math.min(...xs)) >= 18 && (Math.max(...ys) - Math.min(...ys)) >= 18;
  });
  if (hasPolyShape) return false;

  // 3. Check for sloped non-dashed solid lines (linear function y = ax + b, vectors, triangles in Oxy)
  const hasSlopedLine = Array.from(raw.matchAll(/<line\b[^>]*>/gi)).some((m) => {
    if (/stroke-dasharray/i.test(m[0])) return false;
    const x1 = Number(m[0].match(/\bx1\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
    const y1 = Number(m[0].match(/\by1\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
    const x2 = Number(m[0].match(/\bx2\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
    const y2 = Number(m[0].match(/\by2\s*=\s*["'](-?\d+(?:\.\d+)?)["']/i)?.[1]);
    return (
      Number.isFinite(x1) &&
      Number.isFinite(y1) &&
      Number.isFinite(x2) &&
      Number.isFinite(y2) &&
      Math.abs(x2 - x1) >= 22 &&
      Math.abs(y2 - y1) >= 12
    );
  });
  if (hasSlopedLine) return false;

  return true;
}

function svgDefs(): string {
  return `<defs>
    <marker id="rw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#334155"/>
    </marker>
    <marker id="rw-arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#1d4ed8"/>
    </marker>
    <marker id="rw-arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#047857"/>
    </marker>
    <marker id="rw-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#dc2626"/>
    </marker>
    <marker id="rw-dim-start" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
      <path d="M 8.5 1.5 L 1.5 5 L 8.5 8.5 z" fill="#475569"/>
    </marker>
    <marker id="rw-dim-end" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
      <path d="M 1.5 1.5 L 8.5 5 L 1.5 8.5 z" fill="#475569"/>
    </marker>
    <pattern id="rw-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#94a3b8" stroke-width="1.2" opacity="0.55"/>
    </pattern>
    <linearGradient id="rw-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
    <linearGradient id="rw-fill-blue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.05"/>
    </linearGradient>
    <linearGradient id="rw-fill-emerald" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#10b981" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#10b981" stop-opacity="0.05"/>
    </linearGradient>
  </defs>`;
}

function wrapSvgContainer(
  width: number,
  height: number,
  body: string,
  title?: string,
  caption?: string
): string {
  const titleBlock = title
    ? `<text x="${width / 2}" y="22" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0f172a">${escapeXml(title)}</text>`
    : '';
  const captionBlock = caption
    ? `<text x="${width / 2}" y="${height - 10}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-style="italic" fill="#475569">${escapeXml(caption)}</text>`
    : '';

  return `<svg data-realworld-figure="true" class="realworld-math-figure max-w-full h-auto mx-auto my-3 bg-white rounded-lg" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${svgDefs()}
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="10" fill="url(#rw-sky)" stroke="#cbd5e1" stroke-width="1.2"/>
  ${titleBlock}
  ${body}
  ${captionBlock}
</svg>`;
}

/**
 * Draw an offset double-headed dimension arrow between two SVG points (x1,y1) and (x2,y2).
 */
function drawDimensionLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  offsetPx = 18,
  color = '#334155'
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return '';
  // Normal unit vector (pointing outward)
  const nx = (-dy / len) * offsetPx;
  const ny = (dx / len) * offsetPx;
  const ax = x1 + nx;
  const ay = y1 + ny;
  const bx = x2 + nx;
  const by = y2 + ny;
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const labelW = Math.max(26, label.length * 6.8 + 10);

  return `<g class="rw-dim">
    <line x1="${fmtNum(x1)}" y1="${fmtNum(y1)}" x2="${fmtNum(ax)}" y2="${fmtNum(ay)}" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3,2"/>
    <line x1="${fmtNum(x2)}" y1="${fmtNum(y2)}" x2="${fmtNum(bx)}" y2="${fmtNum(by)}" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3,2"/>
    <line x1="${fmtNum(ax)}" y1="${fmtNum(ay)}" x2="${fmtNum(bx)}" y2="${fmtNum(by)}" stroke="${color}" stroke-width="1.2" marker-start="url(#rw-dim-start)" marker-end="url(#rw-dim-end)"/>
    <rect x="${fmtNum(mx - labelW / 2)}" y="${fmtNum(my - 9)}" width="${fmtNum(labelW)}" height="18" rx="4" fill="#ffffff" fill-opacity="0.92" stroke="#e2e8f0" stroke-width="0.7"/>
    <text x="${fmtNum(mx)}" y="${fmtNum(my + 4)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="${color}">${escapeXml(label)}</text>
  </g>`;
}

/**
 * Draw right-angle square at vertex B for angle ABC (in SVG pixel coordinates).
 */
function drawRightAngleMark(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  size = 11
): string {
  const v1x = ax - bx;
  const v1y = ay - by;
  const v2x = cx - bx;
  const v2y = cy - by;
  const l1 = Math.hypot(v1x, v1y) || 1;
  const l2 = Math.hypot(v2x, v2y) || 1;
  const u1x = (v1x / l1) * size;
  const u1y = (v1y / l1) * size;
  const u2x = (v2x / l2) * size;
  const u2y = (v2y / l2) * size;

  const p1x = bx + u1x;
  const p1y = by + u1y;
  const p2x = bx + u1x + u2x;
  const p2y = by + u1y + u2y;
  const p3x = bx + u2x;
  const p3y = by + u2y;

  return `<path d="M ${fmtNum(p1x)} ${fmtNum(p1y)} L ${fmtNum(p2x)} ${fmtNum(p2y)} L ${fmtNum(p3x)} ${fmtNum(p3y)}" fill="none" stroke="#dc2626" stroke-width="1.4"/>`;
}

/**
 * Draw angle arc at vertex V between rays to P1 and P2, with clean label.
 */
function drawAngleArc(
  vx: number,
  vy: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  label: string,
  radius = 28,
  color = '#d97706'
): string {
  const a1 = Math.atan2(p1y - vy, p1x - vx);
  const a2 = Math.atan2(p2y - vy, p2x - vx);
  let diff = a2 - a1;
  while (diff <= -Math.PI) diff += 2 * Math.PI;
  while (diff > Math.PI) diff -= 2 * Math.PI;

  const sx = vx + radius * Math.cos(a1);
  const sy = vy + radius * Math.sin(a1);
  const ex = vx + radius * Math.cos(a1 + diff);
  const ey = vy + radius * Math.sin(a1 + diff);
  const sweepFlag = diff >= 0 ? 1 : 0;

  const midA = a1 + diff / 2;
  const lx = vx + (radius + 16) * Math.cos(midA);
  const ly = vy + (radius + 16) * Math.sin(midA);

  return `<g>
    <path d="M ${fmtNum(sx)} ${fmtNum(sy)} A ${radius} ${radius} 0 0 ${sweepFlag} ${fmtNum(ex)} ${fmtNum(ey)}" fill="none" stroke="${color}" stroke-width="1.7"/>
    <text x="${fmtNum(lx)}" y="${fmtNum(ly + 4)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="${color}">${escapeXml(label)}</text>
  </g>`;
}

// ============================================================================
// 1. FUNCTION PLOT (Parabola Bridge/Gate, Projectile, Sine Wave, Economics, Integrals)
// ============================================================================
function renderFunctionPlot(spec: RealWorldFigureSpec): string | null {
  const p = { ...spec, ...(spec.params || {}) };
  const width = 560;
  const height = 330;
  const padL = 56;
  const padR = 52;
  const padT = 44;
  const padB = 50;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const normalizeTitleFormula = (raw: string): string =>
    raw
      .trim()
      .replace(/[−–—]/g, '-')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/⁴/g, '^4')
      .replace(/\s+/g, ' ')
      .replace(/[.,;:]+$/, '')
      .trim();

  // Support single fn or array of functions/curves
  let fnExpr: string = String(p.fn || p.expression || '').trim();
  let fn2Expr: string = String(p.fn2 || p.fn_2 || p.secondFn || p.g || p.fnB || '').trim();
  let fnLabelText: string = p.fnLabel ? String(p.fnLabel).trim() : '';
  let fn2LabelText: string = p.fn2Label ? String(p.fn2Label).trim() : '';

  const listField = Array.isArray(p.functions) ? p.functions : Array.isArray(p.curves) ? p.curves : null;
  if (listField && listField.length > 0) {
    const firstItem = listField[0];
    if (!fnExpr) {
      fnExpr = typeof firstItem === 'string' ? firstItem.trim() : String(firstItem?.fn || firstItem?.expression || '').trim();
      if (!fnLabelText && typeof firstItem === 'object' && firstItem?.label) fnLabelText = String(firstItem.label).trim();
    }
    if (!fn2Expr && listField.length > 1) {
      const secondItem = listField[1];
      fn2Expr = typeof secondItem === 'string' ? secondItem.trim() : String(secondItem?.fn || secondItem?.expression || '').trim();
      if (!fn2LabelText && typeof secondItem === 'object' && secondItem?.label) fn2LabelText = String(secondItem.label).trim();
    }
  }

  if (!fnExpr) return null;

  // Auto-rescue missing 2nd curve if title/caption explicitly names TWO curves (e.g. "giới hạn bởi y = x² và y = 2x")
  if (!fn2Expr) {
    const metaText = `${spec.title || ''} ${spec.caption || ''}`;
    const eqMatches = Array.from(
      metaText.matchAll(/\by\s*=\s*([^,;.\n]+?)(?=\s+(?:và|với|trục|trên|đến|tại)(?:\s|[,;.\n]|$)|[,;.\n]|$)/gi)
    );
    if (eqMatches.length >= 2) {
      const testXs = [-2, -0.5, 0.5, 1.5, 2.5];
      const evalSig = (expr: string) => testXs.map((tx) => evaluateMathExpression(expr, tx));
      const sig1 = evalSig(fnExpr);
      for (const m of eqMatches) {
        const rawCandidate = (m[1] || '').trim();
        const candidate = normalizeTitleFormula(rawCandidate);
        if (!candidate || /^0$/.test(candidate) || !/[xX]/.test(candidate)) continue;
        const sigC = evalSig(candidate);
        const validCount = sigC.filter((v) => Number.isFinite(v)).length;
        if (validCount < 3) continue;
        const differs = sigC.some((v, idx) => Number.isFinite(v) && Number.isFinite(sig1[idx]) && Math.abs(v - sig1[idx]) > 1e-3);
        if (differs) {
          fn2Expr = candidate;
          if (!fn2LabelText) fn2LabelText = `y = ${rawCandidate}`;
          break;
        }
      }
    }
  }

  let xMin = Number(p.xMin ?? -6);
  let xMax = Number(p.xMax ?? 6);
  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMax <= xMin) {
    xMin = -6;
    xMax = 6;
  }

  const samples = 320;
  const pts1: Array<{ x: number; y: number }> = [];
  const pts2: Array<{ x: number; y: number }> = [];
  const finiteYs: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    const y1 = evaluateMathExpression(fnExpr, x);
    if (Number.isFinite(y1) && Math.abs(y1) < 1e5) {
      pts1.push({ x, y: y1 });
      finiteYs.push(y1);
    } else {
      pts1.push({ x, y: NaN });
    }
    if (fn2Expr) {
      const y2 = evaluateMathExpression(fn2Expr, x);
      if (Number.isFinite(y2) && Math.abs(y2) < 1e5) {
        pts2.push({ x, y: y2 });
        finiteYs.push(y2);
      } else {
        pts2.push({ x, y: NaN });
      }
    }
  }

  // NEVER draw an empty coordinate system when the expression cannot be evaluated!
  if (finiteYs.length < 3) {
    return null;
  }

  // Robust Y-range using sorted percentiles (so poles/vertical asymptotes never squash the curve)
  const sortedYs = [...finiteYs].sort((a, b) => a - b);
  const p05 = sortedYs[Math.floor(sortedYs.length * 0.05)];
  const p95 = sortedYs[Math.min(sortedYs.length - 1, Math.ceil(sortedYs.length * 0.95))];
  let autoYMin = Math.min(0, p05);
  let autoYMax = Math.max(0, p95);
  if (autoYMax - autoYMin < 1e-4) {
    autoYMin -= 2;
    autoYMax += 2;
  }

  const hasExplicitYMin = p.yMin !== undefined && p.yMin !== null && p.yMin !== '' && Number.isFinite(Number(p.yMin));
  const hasExplicitYMax = p.yMax !== undefined && p.yMax !== null && p.yMax !== '' && Number.isFinite(Number(p.yMax));
  let yMin = hasExplicitYMin ? Number(p.yMin) : autoYMin;
  let yMax = hasExplicitYMax ? Number(p.yMax) : autoYMax;
  if (!Number.isFinite(yMin) || !Number.isFinite(yMax) || yMax <= yMin) {
    yMin = autoYMin;
    yMax = autoYMax;
  }

  // Guard: if explicit yMin/yMax leaves < 3 visible curve points (e.g. model picked wrong Y bounds), auto-fit!
  const visibleCountCheck = pts1.filter((pt) => Number.isFinite(pt.y) && pt.y >= yMin && pt.y <= yMax).length;
  if (visibleCountCheck < 3) {
    yMin = Math.min(autoYMin, sortedYs[0]);
    yMax = Math.max(autoYMax, sortedYs[sortedYs.length - 1]);
    if (yMax - yMin > 120) {
      yMin = p05;
      yMax = p95;
    }
    if (yMax <= yMin) {
      yMin -= 3;
      yMax += 3;
    }
  }

  const yPad = (yMax - yMin) * 0.12;
  const yMinDraw = hasExplicitYMin && visibleCountCheck >= 3 ? yMin : yMin - (yMin < 0 ? yPad : yPad * 0.25);
  const yMaxDraw = hasExplicitYMax && visibleCountCheck >= 3 ? yMax : yMax + yPad;
  const ySpanDraw = Math.max(yMaxDraw - yMinDraw, 1e-3);

  const toX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const toY = (y: number) => padT + ((yMaxDraw - y) / ySpanDraw) * plotH;

  const parts: string[] = [];

  // Subtle grid
  const xTicks = 6;
  const yTicks = 5;
  for (let i = 0; i <= xTicks; i++) {
    const xv = xMin + ((xMax - xMin) * i) / xTicks;
    const px = toX(xv);
    parts.push(`<line x1="${fmtNum(px)}" y1="${padT}" x2="${fmtNum(px)}" y2="${padT + plotH}" stroke="#e2e8f0" stroke-width="0.9"/>`);
  }
  for (let i = 0; i <= yTicks; i++) {
    const yv = yMinDraw + (ySpanDraw * i) / yTicks;
    const py = toY(yv);
    parts.push(`<line x1="${padL}" y1="${fmtNum(py)}" x2="${padL + plotW}" y2="${fmtNum(py)}" stroke="#e2e8f0" stroke-width="0.9"/>`);
  }

  // Shaded area (under curve or between fn1 and fn2)
  let shadeFrom = Number(p.shadeFrom);
  let shadeTo = Number(p.shadeTo);
  // If 2 curves exist and explicit shade bounds were omitted, auto-detect intersection bounds!
  if (fn2Expr && (!Number.isFinite(shadeFrom) || !Number.isFinite(shadeTo) || shadeTo <= shadeFrom)) {
    const roots: number[] = [];
    for (let i = 1; i < pts1.length; i++) {
      const d0 = pts1[i - 1].y - pts2[i - 1].y;
      const d1 = pts1[i].y - pts2[i].y;
      if (!Number.isFinite(d0) || !Number.isFinite(d1)) continue;
      if (Math.abs(d0) < 1e-6) {
        roots.push(pts1[i - 1].x);
      } else if (d0 * d1 < 0) {
        const t = Math.abs(d0) / (Math.abs(d0) + Math.abs(d1));
        roots.push(pts1[i - 1].x + t * (pts1[i].x - pts1[i - 1].x));
      }
    }
    if (roots.length >= 2) {
      shadeFrom = roots[0];
      shadeTo = roots[roots.length - 1];
    }
  }

  if (Number.isFinite(shadeFrom) && Number.isFinite(shadeTo) && shadeTo > shadeFrom) {
    const shadeSteps = 120;
    const topPts: Array<{ x: number; y: number }> = [];
    const botPts: Array<{ x: number; y: number }> = [];
    const clampY = (y: number) => Math.max(yMinDraw, Math.min(yMaxDraw, y));
    for (let i = 0; i <= shadeSteps; i++) {
      const sx = shadeFrom + ((shadeTo - shadeFrom) * i) / shadeSteps;
      const sy1 = evaluateMathExpression(fnExpr, sx);
      if (!Number.isFinite(sy1)) continue;
      topPts.push({ x: sx, y: clampY(sy1) });
      if (fn2Expr) {
        const sy2 = evaluateMathExpression(fn2Expr, sx);
        if (Number.isFinite(sy2)) {
          botPts.push({ x: sx, y: clampY(sy2) });
        }
      }
    }
    if (topPts.length >= 2) {
      const topPath = topPts.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${fmtNum(toX(pt.x))} ${fmtNum(toY(pt.y))}`).join(' ');
      let bottomPath = '';
      if (fn2Expr && botPts.length >= 2) {
        bottomPath = botPts.reverse().map((pt) => `L ${fmtNum(toX(pt.x))} ${fmtNum(toY(pt.y))}`).join(' ');
      } else {
        const baseY = toY(clampY(0));
        bottomPath = `L ${fmtNum(toX(topPts[topPts.length - 1].x))} ${fmtNum(baseY)} L ${fmtNum(toX(topPts[0].x))} ${fmtNum(baseY)}`;
      }
      parts.push(`<path d="${topPath} ${bottomPath} Z" fill="url(#rw-fill-blue)" stroke="none"/>`);
    }
  }

  // Bridge / Arch vertical suspension cables accent if theme === 'bridge' or 'gate'
  const theme = String(p.theme || '').toLowerCase();
  if ((theme === 'bridge' || theme === 'gate') && pts1.length > 10) {
    const zeroY = toY(Math.max(yMinDraw, Math.min(yMaxDraw, 0)));
    const cableCount = 7;
    for (let i = 1; i < cableCount; i++) {
      const cx = xMin + ((xMax - xMin) * i) / cableCount;
      const cy = evaluateMathExpression(fnExpr, cx);
      if (Number.isFinite(cy) && cy > 0) {
        parts.push(`<line x1="${fmtNum(toX(cx))}" y1="${fmtNum(toY(cy))}" x2="${fmtNum(toX(cx))}" y2="${fmtNum(zeroY)}" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2" opacity="0.65"/>`);
      }
    }
    parts.push(`<rect x="${padL}" y="${fmtNum(zeroY)}" width="${plotW}" height="5" fill="#94a3b8" opacity="0.45"/>`);
  }

  // Optional dashed asymptotes (vertical / horizontal / slant)
  const vertAsyms: number[] = Array.isArray(p.asymptotes?.vertical)
    ? p.asymptotes.vertical.map(Number).filter(Number.isFinite)
    : Number.isFinite(Number(p.xAsymptote))
      ? [Number(p.xAsymptote)]
      : [];
  const horizAsyms: number[] = Array.isArray(p.asymptotes?.horizontal)
    ? p.asymptotes.horizontal.map(Number).filter(Number.isFinite)
    : Number.isFinite(Number(p.yAsymptote))
      ? [Number(p.yAsymptote)]
      : [];
  const slantAsyms: Array<{ m: number; n: number; label?: string }> = Array.isArray(p.asymptotes?.slant)
    ? p.asymptotes.slant.filter((s: any) => Number.isFinite(Number(s?.m)) && Number.isFinite(Number(s?.n)))
    : [];

  for (const vx of vertAsyms) {
    if (vx > xMin && vx < xMax) {
      const px = toX(vx);
      parts.push(`<line x1="${fmtNum(px)}" y1="${padT}" x2="${fmtNum(px)}" y2="${padT + plotH}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="6,4"/>`);
      parts.push(`<text x="${fmtNum(px + 5)}" y="${padT + 14}" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" font-style="italic" fill="#dc2626">x = ${fmtNum(vx, 2)}</text>`);
    }
  }
  for (const hy of horizAsyms) {
    if (hy > yMinDraw && hy < yMaxDraw) {
      const py = toY(hy);
      parts.push(`<line x1="${padL}" y1="${fmtNum(py)}" x2="${padL + plotW}" y2="${fmtNum(py)}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="6,4"/>`);
      parts.push(`<text x="${padL + plotW - 4}" y="${fmtNum(Math.max(padT + 14, py - 5))}" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" font-style="italic" fill="#dc2626">y = ${fmtNum(hy, 2)}</text>`);
    }
  }
  for (const sl of slantAsyms) {
    const m = Number(sl.m);
    const n = Number(sl.n);
    const x1 = xMin;
    const y1 = m * x1 + n;
    const x2 = xMax;
    const y2 = m * x2 + n;
    parts.push(`<line x1="${fmtNum(toX(x1))}" y1="${fmtNum(Math.max(padT - 8, Math.min(padT + plotH + 8, toY(y1))))}" x2="${fmtNum(toX(x2))}" y2="${fmtNum(Math.max(padT - 8, Math.min(padT + plotH + 8, toY(y2))))}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="6,4"/>`);
  }

  // Axes (X & Y)
  const axisX_y = yMinDraw <= 0 && yMaxDraw >= 0 ? toY(0) : padT + plotH;
  const axisY_x = xMin <= 0 && xMax >= 0 ? toX(0) : padL;

  parts.push(`<line x1="${padL - 6}" y1="${fmtNum(axisX_y)}" x2="${padL + plotW + 14}" y2="${fmtNum(axisX_y)}" stroke="#1e293b" stroke-width="1.6" marker-end="url(#rw-arrow)"/>`);
  parts.push(`<line x1="${fmtNum(axisY_x)}" y1="${padT + plotH + 6}" x2="${fmtNum(axisY_x)}" y2="${padT - 12}" stroke="#1e293b" stroke-width="1.6" marker-end="url(#rw-arrow)"/>`);

  // Axis labels (prevent clipping long labels like "x (m)" at the right edge)
  const xLabel = String(p.xLabel || 'x');
  const yLabel = String(p.yLabel || 'y');
  if (xLabel.length > 2) {
    parts.push(`<text x="${padL + plotW + 12}" y="${fmtNum(axisX_y - 8)}" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" font-style="italic" fill="#0f172a">${escapeXml(xLabel)}</text>`);
  } else {
    parts.push(`<text x="${padL + plotW + 18}" y="${fmtNum(axisX_y + 4)}" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" font-style="italic" fill="#0f172a">${escapeXml(xLabel)}</text>`);
  }
  parts.push(`<text x="${fmtNum(axisY_x + 8)}" y="${padT - 10}" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" font-style="italic" fill="#0f172a">${escapeXml(yLabel)}</text>`);
  if (xMin <= 0 && xMax >= 0 && yMinDraw <= 0 && yMaxDraw >= 0) {
    parts.push(`<text x="${fmtNum(axisY_x - 12)}" y="${fmtNum(axisX_y + 14)}" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="600" fill="#475569">O</text>`);
  }

  // Tick numbers
  for (let i = 0; i <= xTicks; i++) {
    const xv = xMin + ((xMax - xMin) * i) / xTicks;
    if (Math.abs(xv) < 1e-6 && xMin <= 0 && xMax >= 0) continue;
    const px = toX(xv);
    parts.push(`<line x1="${fmtNum(px)}" y1="${fmtNum(axisX_y - 3)}" x2="${fmtNum(px)}" y2="${fmtNum(axisX_y + 3)}" stroke="#334155" stroke-width="1.2"/>`);
    parts.push(`<text x="${fmtNum(px)}" y="${fmtNum(axisX_y + 16)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="10.5" fill="#475569">${fmtNum(xv, 1)}</text>`);
  }
  for (let i = 0; i <= yTicks; i++) {
    const yv = yMinDraw + (ySpanDraw * i) / yTicks;
    if (Math.abs(yv) < 1e-6 && yMinDraw <= 0 && yMaxDraw >= 0) continue;
    const py = toY(yv);
    parts.push(`<line x1="${fmtNum(axisY_x - 3)}" y1="${fmtNum(py)}" x2="${fmtNum(axisY_x + 3)}" y2="${fmtNum(py)}" stroke="#334155" stroke-width="1.2"/>`);
    parts.push(`<text x="${fmtNum(axisY_x - 8)}" y="${fmtNum(py + 3.5)}" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="10.5" fill="#475569">${fmtNum(yv, 1)}</text>`);
  }

  // Build curve path helper with EXACT [yMinDraw, yMaxDraw] boundary intersection clipping
  // (NEVER clamps out-of-range points to yMin/yMax, eliminating flat horizontal end-stubs completely!)
  let drawnCurvePoints = 0;
  const clipSegmentToYBounds = (
    p0: { x: number; y: number },
    p1: { x: number; y: number }
  ): [{ x: number; y: number }, { x: number; y: number }] | null => {
    let x0 = p0.x, y0 = p0.y, x1 = p1.x, y1 = p1.y;
    // Completely below or completely above frame -> skip entirely
    if ((y0 < yMinDraw && y1 < yMinDraw) || (y0 > yMaxDraw && y1 > yMaxDraw)) return null;
    const dy = y1 - y0;
    if (Math.abs(dy) < 1e-12) {
      if (y0 < yMinDraw || y0 > yMaxDraw) return null;
      return [{ x: x0, y: y0 }, { x: x1, y: y1 }];
    }
    if (y0 < yMinDraw) {
      const t = (yMinDraw - y0) / dy;
      x0 = x0 + t * (x1 - x0);
      y0 = yMinDraw;
    } else if (y0 > yMaxDraw) {
      const t = (yMaxDraw - y0) / dy;
      x0 = x0 + t * (x1 - x0);
      y0 = yMaxDraw;
    }
    const dy2 = y1 - y0;
    if (Math.abs(dy2) > 1e-12) {
      if (y1 < yMinDraw) {
        const t = (yMinDraw - y0) / dy2;
        x1 = x0 + t * (x1 - x0);
        y1 = yMinDraw;
      } else if (y1 > yMaxDraw) {
        const t = (yMaxDraw - y0) / dy2;
        x1 = x0 + t * (x1 - x0);
        y1 = yMaxDraw;
      }
    }
    return [{ x: x0, y: y0 }, { x: x1, y: y1 }];
  };

  const buildCurvePaths = (pts: Array<{ x: number; y: number }>, strokeColor: string, strokeWidth = 2.6, dashed = false) => {
    let d = '';
    let lastEnd: { x: number; y: number } | null = null;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      if (!Number.isFinite(p0.y) || !Number.isFinite(p1.y)) {
        lastEnd = null;
        continue;
      }
      const nearVertAsym = vertAsyms.some(
        (vx) => (p0.x <= vx && p1.x >= vx) || Math.abs(p1.x - vx) < (xMax - xMin) / (samples * 0.9)
      );
      const bigJump =
        Math.abs(p1.y - p0.y) > ySpanDraw * 0.85 &&
        ((p1.y > 0 && p0.y < 0) || (p1.y < 0 && p0.y > 0) || Math.abs(p1.y - p0.y) > ySpanDraw * 1.4);
      if (nearVertAsym || bigJump) {
        lastEnd = null;
        continue;
      }

      const clipped = clipSegmentToYBounds(p0, p1);
      if (!clipped) {
        lastEnd = null;
        continue;
      }
      const [c0, c1] = clipped;
      const sx0 = toX(c0.x);
      const sy0 = toY(c0.y);
      const sx1 = toX(c1.x);
      const sy1 = toY(c1.y);
      const contiguous =
        lastEnd !== null && Math.abs(lastEnd.x - sx0) < 0.8 && Math.abs(lastEnd.y - sy0) < 0.8;
      if (!contiguous) {
        d += `M ${fmtNum(sx0)} ${fmtNum(sy0)} L ${fmtNum(sx1)} ${fmtNum(sy1)} `;
        drawnCurvePoints += 2;
      } else {
        d += `L ${fmtNum(sx1)} ${fmtNum(sy1)} `;
        drawnCurvePoints += 1;
      }
      lastEnd = { x: sx1, y: sy1 };
    }
    if (d) {
      parts.push(`<path d="${d.trim()}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashed ? ' stroke-dasharray="6,4"' : ''}/>`);
    }
  };

  buildCurvePaths(pts1, '#1d4ed8', 2.7, false);
  if (fn2Expr) buildCurvePaths(pts2, '#059669', 2.4, false);

  // Absolute guarantee: NEVER output an empty coordinate system!
  if (drawnCurvePoints < 3) {
    return null;
  }

  // Curve equation badge(s)
  let badgeY = padT + 4;
  if (fnLabelText) {
    parts.push(`<rect x="${padL + 8}" y="${badgeY}" width="${Math.min(230, fnLabelText.length * 7 + 22)}" height="21" rx="5" fill="#eff6ff" stroke="#93c5fd" stroke-width="1"/>`);
    parts.push(`<line x1="${padL + 14}" y1="${badgeY + 10.5}" x2="${padL + 24}" y2="${badgeY + 10.5}" stroke="#1d4ed8" stroke-width="2.4"/>`);
    parts.push(`<text x="${padL + 28}" y="${badgeY + 14.5}" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="#1e40af">${escapeXml(fnLabelText)}</text>`);
    badgeY += 25;
  }
  if (fn2Expr && (fn2LabelText || fn2Expr)) {
    const label2 = fn2LabelText || `y = ${fn2Expr.replace(/\*/g, '')}`;
    parts.push(`<rect x="${padL + 8}" y="${badgeY}" width="${Math.min(230, label2.length * 7 + 22)}" height="21" rx="5" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="1"/>`);
    parts.push(`<line x1="${padL + 14}" y1="${badgeY + 10.5}" x2="${padL + 24}" y2="${badgeY + 10.5}" stroke="#059669" stroke-width="2.4"/>`);
    parts.push(`<text x="${padL + 28}" y="${badgeY + 14.5}" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="#047857">${escapeXml(label2)}</text>`);
  }

  // Highlighted key points with dashed projections (verified mathematically against fnExpr!)
  const keyPoints: Array<{ x: number | string; y?: number | string; label?: string; free?: boolean }> = Array.isArray(p.points) ? p.points : [];
  for (const kp of keyPoints) {
    const kx = Number(kp.x);
    if (!Number.isFinite(kx)) continue;
    const evalKy = evaluateMathExpression(fnExpr, kx);
    const rawKy = kp.y !== undefined && kp.y !== null && String(kp.y).trim() !== '' ? Number(kp.y) : NaN;
    // If point is meant to lie on the curve and raw y is missing or drifted due to rounding, snap to exact f(x)
    const ky =
      !kp.free && Number.isFinite(evalKy) && (!Number.isFinite(rawKy) || Math.abs(rawKy - evalKy) <= Math.max(0.35, ySpanDraw * 0.04))
        ? evalKy
        : Number.isFinite(rawKy)
          ? rawKy
          : evalKy;
    if (!Number.isFinite(ky)) continue;
    const px = toX(kx);
    const py = toY(ky);
    if (px < padL - 10 || px > padL + plotW + 10 || py < padT - 10 || py > padT + plotH + 10) continue;

    // Dashed drop lines to axes
    parts.push(`<line x1="${fmtNum(px)}" y1="${fmtNum(py)}" x2="${fmtNum(px)}" y2="${fmtNum(axisX_y)}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3,3"/>`);
    parts.push(`<line x1="${fmtNum(px)}" y1="${fmtNum(py)}" x2="${fmtNum(axisY_x)}" y2="${fmtNum(py)}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3,3"/>`);
    parts.push(`<circle cx="${fmtNum(px)}" cy="${fmtNum(py)}" r="4.2" fill="#dc2626" stroke="#ffffff" stroke-width="1.5"/>`);
    if (kp.label) {
      const labelY = py - 10 < padT + 12 ? py + 18 : py - 10;
      parts.push(`<text x="${fmtNum(px + 6)}" y="${fmtNum(labelY)}" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="#0f172a">${escapeXml(String(kp.label))}</text>`);
    }
  }

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 2. TRIANGLE SURVEY (Heights, Distances, Angles of Elevation/Depression, Law of Sines/Cosines)
// ============================================================================
function renderTriangleSurvey(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const mode = String(p.mode || 'right').toLowerCase();
  const width = 540;
  const height = 300;
  const parts: string[] = [];

  if (mode === 'two_stations') {
    const alphaDeg = Math.max(10, Math.min(72, Number(p.alphaDeg ?? 30)));
    const betaDeg = Math.max(alphaDeg + 6, Math.min(82, Number(p.betaDeg ?? 45)));
    const dVal = Number(p.distanceAB ?? p.d ?? 50);
    const alphaRad = (alphaDeg * Math.PI) / 180;
    const betaRad = (betaDeg * Math.PI) / 180;
    const xDist = (dVal * Math.tan(alphaRad)) / Math.max(0.05, Math.tan(betaRad) - Math.tan(alphaRad));
    const hVal = xDist * Math.tan(betaRad);
    const totalW = dVal + xDist;

    const padL = 55;
    const padR = 75;
    const padT = 52;
    const padB = 62;
    const availW = width - padL - padR;
    const availH = height - padT - padB;
    const scale = Math.min(availW / Math.max(totalW, 1), availH / Math.max(hVal, 1));

    const groundY = height - padB;
    const hx = padL + totalW * scale;
    const hy = groundY;
    const sx = hx;
    const sy = groundY - hVal * scale;
    const bx = hx - xDist * scale;
    const by = groundY;
    const ax = padL;
    const ay = groundY;

    // Ground line
    parts.push(`<line x1="${padL - 25}" y1="${groundY}" x2="${hx + 35}" y2="${groundY}" stroke="#64748b" stroke-width="2"/>`);
    // Object / tower silhouette on SH
    parts.push(`<rect x="${fmtNum(hx - 6)}" y="${fmtNum(sy)}" width="12" height="${fmtNum(hy - sy)}" fill="#e2e8f0" stroke="#475569" stroke-width="1.3"/>`);
    // Sightlines
    parts.push(`<polygon points="${fmtNum(ax)},${fmtNum(ay)} ${fmtNum(hx)},${fmtNum(hy)} ${fmtNum(sx)},${fmtNum(sy)}" fill="url(#rw-fill-blue)"/>`);
    parts.push(`<line x1="${fmtNum(ax)}" y1="${fmtNum(ay)}" x2="${fmtNum(sx)}" y2="${fmtNum(sy)}" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5,3"/>`);
    parts.push(`<line x1="${fmtNum(bx)}" y1="${fmtNum(by)}" x2="${fmtNum(sx)}" y2="${fmtNum(sy)}" stroke="#059669" stroke-width="2" stroke-dasharray="5,3"/>`);
    parts.push(`<line x1="${fmtNum(hx)}" y1="${fmtNum(hy)}" x2="${fmtNum(sx)}" y2="${fmtNum(sy)}" stroke="#0f172a" stroke-width="2.2"/>`);

    // Right angle & angle arcs
    parts.push(drawRightAngleMark(ax, ay, hx, hy, sx, sy, 11));
    parts.push(drawAngleArc(ax, ay, hx, hy, sx, sy, String(p.alphaLabel || `${alphaDeg}°`), 32, '#1d4ed8'));
    parts.push(drawAngleArc(bx, by, hx, hy, sx, sy, String(p.betaLabel || `${betaDeg}°`), 26, '#059669'));

    // Vertices
    const labels = [
      { x: ax, y: ay, name: String(p.labelA || 'A'), dx: -10, dy: 18 },
      { x: bx, y: by, name: String(p.labelB || 'B'), dx: 0, dy: 18 },
      { x: hx, y: hy, name: String(p.labelH || 'H'), dx: 12, dy: 18 },
      { x: sx, y: sy, name: String(p.labelS || 'S'), dx: 12, dy: -6 }
    ];
    for (const pt of labels) {
      parts.push(`<circle cx="${fmtNum(pt.x)}" cy="${fmtNum(pt.y)}" r="3.6" fill="#0f172a"/>`);
      parts.push(`<text x="${fmtNum(pt.x + pt.dx)}" y="${fmtNum(pt.y + pt.dy)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#0f172a">${escapeXml(pt.name)}</text>`);
    }

    // Dimensions
    const dLabel = String(p.dLabel || `${fmtNum(dVal)} ${p.unit || 'm'}`);
    const hLabel = String(p.hLabel || 'h = ?');
    parts.push(drawDimensionLine(ax, ay, bx, by, dLabel, 30, '#1e293b'));
    parts.push(drawDimensionLine(hx, hy, sx, sy, hLabel, 32, '#dc2626'));

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  if (mode === 'general') {
    const bLen = Math.max(1, Number(p.b ?? p.sideAC ?? 8));
    const cLen = Math.max(1, Number(p.c ?? p.sideAB ?? 10));
    let aLen = Number(p.a ?? p.sideBC);
    let angleADeg = Number(p.angleADeg ?? p.angleA);

    if (Number.isFinite(angleADeg) && angleADeg > 5 && angleADeg < 175) {
      const rad = (angleADeg * Math.PI) / 180;
      aLen = Math.sqrt(bLen * bLen + cLen * cLen - 2 * bLen * cLen * Math.cos(rad));
    } else if (Number.isFinite(aLen) && aLen > 0 && aLen < bLen + cLen && bLen < aLen + cLen && cLen < aLen + bLen) {
      const cosA = (bLen * bLen + cLen * cLen - aLen * aLen) / (2 * bLen * cLen);
      angleADeg = (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;
    } else {
      angleADeg = 60;
      const rad = Math.PI / 3;
      aLen = Math.sqrt(bLen * bLen + cLen * cLen - 2 * bLen * cLen * Math.cos(rad));
    }

    const radA = (angleADeg * Math.PI) / 180;
    const rawPts = [
      { x: 0, y: 0, name: String(p.labelA || 'A') },
      { x: cLen, y: 0, name: String(p.labelB || 'B') },
      { x: bLen * Math.cos(radA), y: bLen * Math.sin(radA), name: String(p.labelC || 'C') }
    ];

    const minX = Math.min(...rawPts.map((q) => q.x));
    const maxX = Math.max(...rawPts.map((q) => q.x));
    const minY = Math.min(...rawPts.map((q) => q.y));
    const maxY = Math.max(...rawPts.map((q) => q.y));

    const padL = 70;
    const padR = 70;
    const padT = 56;
    const padB = 60;
    const scale = Math.min(
      (width - padL - padR) / Math.max(maxX - minX, 0.1),
      (height - padT - padB) / Math.max(maxY - minY, 0.1)
    );
    const drawW = (maxX - minX) * scale;
    const offX = (width - drawW) / 2 - minX * scale;
    const offY = height - padB + minY * scale;

    const pts = rawPts.map((q) => ({
      name: q.name,
      sx: offX + q.x * scale,
      sy: offY - q.y * scale
    }));

    const [A, B, C] = pts;
    parts.push(`<polygon points="${fmtNum(A.sx)},${fmtNum(A.sy)} ${fmtNum(B.sx)},${fmtNum(B.sy)} ${fmtNum(C.sx)},${fmtNum(C.sy)}" fill="url(#rw-fill-emerald)" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/>`);

    // Angles
    if (p.angleALabel || p.angleADeg || p.angleA) {
      parts.push(drawAngleArc(A.sx, A.sy, B.sx, B.sy, C.sx, C.sy, String(p.angleALabel || `${fmtNum(angleADeg, 1)}°`), 28, '#d97706'));
    }
    if (p.angleBLabel) {
      parts.push(drawAngleArc(B.sx, B.sy, A.sx, A.sy, C.sx, C.sy, String(p.angleBLabel), 28, '#1d4ed8'));
    }
    if (p.angleCLabel) {
      parts.push(drawAngleArc(C.sx, C.sy, A.sx, A.sy, B.sx, B.sy, String(p.angleCLabel), 28, '#059669'));
    }

    // Side labels
    const unit = p.unit ? ` ${p.unit}` : '';
    const labAB = p.labelAB || `${fmtNum(cLen)}${unit}`;
    const labAC = p.labelAC || `${fmtNum(bLen)}${unit}`;
    const labBC = p.labelBC || (p.unknownSide === 'BC' ? '?' : `${fmtNum(aLen, 1)}${unit}`);

    parts.push(drawDimensionLine(A.sx, A.sy, B.sx, B.sy, String(labAB), 24, '#1e293b'));
    parts.push(drawDimensionLine(C.sx, C.sy, A.sx, A.sy, String(labAC), 22, '#1e293b'));
    parts.push(drawDimensionLine(B.sx, B.sy, C.sx, C.sy, String(labBC), 22, p.unknownSide === 'BC' ? '#dc2626' : '#1e293b'));

    // Vertices
    const cxMean = (A.sx + B.sx + C.sx) / 3;
    const cyMean = (A.sy + B.sy + C.sy) / 3;
    for (const v of pts) {
      const vx = v.sx - cxMean;
      const vy = v.sy - cyMean;
      const l = Math.hypot(vx, vy) || 1;
      parts.push(`<circle cx="${fmtNum(v.sx)}" cy="${fmtNum(v.sy)}" r="3.8" fill="#0f172a"/>`);
      parts.push(`<text x="${fmtNum(v.sx + (vx / l) * 16)}" y="${fmtNum(v.sy + (vy / l) * 16 + 4)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0f172a">${escapeXml(v.name)}</text>`);
    }

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  // Default: Right triangle (mode === 'right')
  let base = Number(p.base ?? p.adjacent ?? 40);
  let vertical = Number(p.height ?? p.opposite ?? 30);
  const angleDeg = Number(p.angleDeg ?? p.alphaDeg);
  if (Number.isFinite(angleDeg) && angleDeg > 5 && angleDeg < 85) {
    if (p.base !== undefined && p.height === undefined) {
      vertical = base * Math.tan((angleDeg * Math.PI) / 180);
    } else if (p.height !== undefined && p.base === undefined) {
      base = vertical / Math.tan((angleDeg * Math.PI) / 180);
    }
  }
  base = Math.max(1, base);
  vertical = Math.max(1, vertical);

  const padL = 75;
  const padR = 85;
  const padT = 50;
  const padB = 60;
  const scale = Math.min((width - padL - padR) / base, (height - padT - padB) / vertical);
  const wPx = base * scale;
  const hPx = vertical * scale;

  const ax = (width - wPx) / 2;
  const ay = height - padB;
  const bx = ax + wPx;
  const by = ay;
  const cx = bx;
  const cy = ay - hPx;

  // Ground line
  parts.push(`<line x1="${fmtNum(ax - 28)}" y1="${fmtNum(ay)}" x2="${fmtNum(bx + 36)}" y2="${fmtNum(by)}" stroke="#64748b" stroke-width="2"/>`);
  // Triangle fill & edges
  parts.push(`<polygon points="${fmtNum(ax)},${fmtNum(ay)} ${fmtNum(bx)},${fmtNum(by)} ${fmtNum(cx)},${fmtNum(cy)}" fill="url(#rw-fill-blue)" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/>`);
  // Right angle mark at B
  parts.push(drawRightAngleMark(ax, ay, bx, by, cx, cy, 12));

  // Angle arc at A
  const computedAngle = (Math.atan2(vertical, base) * 180) / Math.PI;
  const angleText = p.angleLabel || (Number.isFinite(angleDeg) ? `${angleDeg}°` : `${fmtNum(computedAngle, 1)}°`);
  parts.push(drawAngleArc(ax, ay, bx, by, cx, cy, String(angleText), 32, '#d97706'));

  const unit = p.unit ? ` ${p.unit}` : ' m';
  if (p.baseLabel !== '') {
    parts.push(drawDimensionLine(ax, ay, bx, by, String(p.baseLabel || `${fmtNum(base)}${unit}`), 24, '#1e293b'));
  }
  if (p.heightLabel !== '') {
    parts.push(drawDimensionLine(bx, by, cx, cy, String(p.heightLabel || `${fmtNum(vertical)}${unit}`), 28, '#dc2626'));
  }
  if (p.hypLabel) {
    parts.push(drawDimensionLine(cx, cy, ax, ay, String(p.hypLabel), 22, '#1d4ed8'));
  }

  // Vertex labels
  const vList = [
    { x: ax, y: ay, name: String(p.labelA || 'A'), dx: -14, dy: 16 },
    { x: bx, y: by, name: String(p.labelB || 'H'), dx: 14, dy: 16 },
    { x: cx, y: cy, name: String(p.labelC || 'S'), dx: 12, dy: -8 }
  ];
  for (const v of vList) {
    parts.push(`<circle cx="${fmtNum(v.x)}" cy="${fmtNum(v.y)}" r="3.8" fill="#0f172a"/>`);
    parts.push(`<text x="${fmtNum(v.x + v.dx)}" y="${fmtNum(v.y + v.dy)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="13.5" font-weight="700" fill="#0f172a">${escapeXml(v.name)}</text>`);
  }

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 3. GEOMETRY 2D (Uniform-scale exact polygons, circles, feasible regions, fencing)
// ============================================================================
function renderGeometry2D(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const width = 540;
  const height = 320;
  const padL = 62;
  const padR = 62;
  const padT = 48;
  const padB = 54;

  const rawPoints: Array<{ name: string; x: number; y: number }> = Array.isArray(p.points)
    ? p.points.filter((pt: any) => Number.isFinite(Number(pt?.x)) && Number.isFinite(Number(pt?.y)))
        .map((pt: any) => ({ name: String(pt.name || ''), x: Number(pt.x), y: Number(pt.y) }))
    : [];
  const rawCircles: Array<{ cx: number; cy: number; r: number; fill?: string; stroke?: string; dashed?: boolean; label?: string }> =
    Array.isArray(p.circles) ? p.circles : [];

  if (rawPoints.length === 0 && rawCircles.length === 0) {
    return renderTriangleSurvey(spec);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const pt of rawPoints) {
    minX = Math.min(minX, pt.x);
    maxX = Math.max(maxX, pt.x);
    minY = Math.min(minY, pt.y);
    maxY = Math.max(maxY, pt.y);
  }
  for (const c of rawCircles) {
    if (Number.isFinite(Number(c.cx)) && Number.isFinite(Number(c.cy)) && Number.isFinite(Number(c.r))) {
      minX = Math.min(minX, Number(c.cx) - Number(c.r));
      maxX = Math.max(maxX, Number(c.cx) + Number(c.r));
      minY = Math.min(minY, Number(c.cy) - Number(c.r));
      maxY = Math.max(maxY, Number(c.cy) + Number(c.r));
    }
  }

  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  // UNIFORM SCALE ensures circles remain true circles and 90° remains true 90°!
  const scale = Math.min((width - padL - padR) / spanX, (height - padT - padB) / spanY);
  const drawW = spanX * scale;
  const drawH = spanY * scale;
  const offX = (width - drawW) / 2 - minX * scale;
  const offY = padT + (height - padT - padB - drawH) / 2 + maxY * scale;

  const toX = (x: number) => offX + x * scale;
  const toY = (y: number) => offY - y * scale;

  const ptMap: Record<string, { x: number; y: number; sx: number; sy: number }> = {};
  for (const pt of rawPoints) {
    ptMap[pt.name] = { x: pt.x, y: pt.y, sx: toX(pt.x), sy: toY(pt.y) };
  }

  const parts: string[] = [];

  // Optional coordinate axes
  if (p.showAxes) {
    const ox = toX(0);
    const oy = toY(0);
    parts.push(`<line x1="${padL - 18}" y1="${fmtNum(oy)}" x2="${width - padR + 18}" y2="${fmtNum(oy)}" stroke="#94a3b8" stroke-width="1.3" marker-end="url(#rw-arrow)"/>`);
    parts.push(`<line x1="${fmtNum(ox)}" y1="${height - padB + 16}" x2="${fmtNum(ox)}" y2="${padT - 14}" stroke="#94a3b8" stroke-width="1.3" marker-end="url(#rw-arrow)"/>`);
    parts.push(`<text x="${width - padR + 22}" y="${fmtNum(oy + 4)}" font-size="11.5" font-style="italic" font-weight="700" fill="#475569">x</text>`);
    parts.push(`<text x="${fmtNum(ox + 7)}" y="${padT - 10}" font-size="11.5" font-style="italic" font-weight="700" fill="#475569">y</text>`);
  }

  // Shaded polygons
  const polygons: Array<{ vertices: string[]; fill?: string; stroke?: string }> = Array.isArray(p.polygons)
    ? p.polygons
    : rawPoints.length >= 3 && (!Array.isArray(p.segments) || p.segments.length === 0)
      ? [{ vertices: rawPoints.map((pt) => pt.name), fill: 'url(#rw-fill-blue)', stroke: '#0f172a' }]
      : [];

  for (const poly of polygons) {
    const coords = (poly.vertices || []).map((name) => ptMap[name]).filter(Boolean);
    if (coords.length >= 3) {
      const pStr = coords.map((c) => `${fmtNum(c.sx)},${fmtNum(c.sy)}`).join(' ');
      parts.push(`<polygon points="${pStr}" fill="${escapeXml(poly.fill || 'url(#rw-fill-blue)')}" stroke="${escapeXml(poly.stroke || '#0f172a')}" stroke-width="2" stroke-linejoin="round"/>`);
    }
  }

  // Circles / semicircles
  for (const c of rawCircles) {
    const cx = toX(Number(c.cx));
    const cy = toY(Number(c.cy));
    const r = Number(c.r) * scale;
    parts.push(`<circle cx="${fmtNum(cx)}" cy="${fmtNum(cy)}" r="${fmtNum(r)}" fill="${escapeXml(c.fill || 'none')}" stroke="${escapeXml(c.stroke || '#1d4ed8')}" stroke-width="2"${c.dashed ? ' stroke-dasharray="5,3"' : ''}/>`);
    if (c.label) {
      parts.push(`<text x="${fmtNum(cx + r * 0.55)}" y="${fmtNum(cy - r * 0.55)}" font-size="11.5" font-weight="700" fill="#1d4ed8">${escapeXml(String(c.label))}</text>`);
    }
  }

  // Segments
  const segments: Array<{ from: string; to: string; dashed?: boolean; color?: string; label?: string }> = Array.isArray(p.segments) ? p.segments : [];
  for (const seg of segments) {
    const a = ptMap[seg.from];
    const b = ptMap[seg.to];
    if (!a || !b) continue;
    parts.push(`<line x1="${fmtNum(a.sx)}" y1="${fmtNum(a.sy)}" x2="${fmtNum(b.sx)}" y2="${fmtNum(b.sy)}" stroke="${escapeXml(seg.color || '#0f172a')}" stroke-width="2"${seg.dashed ? ' stroke-dasharray="5,3"' : ''}/>`);
    if (seg.label) {
      const mx = (a.sx + b.sx) / 2;
      const my = (a.sy + b.sy) / 2;
      parts.push(`<text x="${fmtNum(mx)}" y="${fmtNum(my - 6)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e293b">${escapeXml(String(seg.label))}</text>`);
    }
  }

  // Right angle marks
  const rightAngles: Array<[string, string, string]> = Array.isArray(p.rightAngles) ? p.rightAngles : [];
  for (const tri of rightAngles) {
    if (!Array.isArray(tri) || tri.length < 3) continue;
    const A = ptMap[tri[0]];
    const B = ptMap[tri[1]];
    const C = ptMap[tri[2]];
    if (A && B && C) {
      parts.push(drawRightAngleMark(A.sx, A.sy, B.sx, B.sy, C.sx, C.sy, 10));
    }
  }

  // Dimensions
  const dims: Array<{ from: string; to: string; label: string; offset?: number }> = Array.isArray(p.dims) ? p.dims : [];
  for (const dim of dims) {
    const A = ptMap[dim.from];
    const B = ptMap[dim.to];
    if (A && B && dim.label) {
      parts.push(drawDimensionLine(A.sx, A.sy, B.sx, B.sy, String(dim.label), Number(dim.offset ?? 20)));
    }
  }

  // Points and smart outward labels
  const centerX = rawPoints.length > 0 ? rawPoints.reduce((s, q) => s + toX(q.x), 0) / rawPoints.length : width / 2;
  const centerY = rawPoints.length > 0 ? rawPoints.reduce((s, q) => s + toY(q.y), 0) / rawPoints.length : height / 2;
  for (const pt of rawPoints) {
    const sx = toX(pt.x);
    const sy = toY(pt.y);
    const vx = sx - centerX;
    const vy = sy - centerY;
    const l = Math.hypot(vx, vy) || 1;
    parts.push(`<circle cx="${fmtNum(sx)}" cy="${fmtNum(sy)}" r="3.5" fill="#0f172a"/>`);
    if (pt.name) {
      parts.push(`<text x="${fmtNum(sx + (vx / l) * 15)}" y="${fmtNum(sy + (vy / l) * 15 + 4)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#0f172a">${escapeXml(pt.name)}</text>`);
    }
  }

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 4. SOLID 3D (Cylinder, Cone, Frustum, Box, Open Box Cutout, Pyramid, Prism, Sphere)
// ============================================================================
function renderSolid3D(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const shape = String(p.shape || 'cylinder').toLowerCase();
  const width = 520;
  const height = 300;
  const parts: string[] = [];

  if (shape === 'open_box_cut') {
    // Classic optimization: cardboard sheet a x b with 4 corners x cut out
    const a = Math.max(1, Number(p.a ?? p.length ?? 30));
    const b = Math.max(1, Number(p.b ?? p.width ?? 20));
    const xCut = Math.max(Math.min(a, b) * 0.14, Math.min(Math.min(a, b) * 0.34, Number(p.x ?? Math.min(a, b) * 0.22)));
    const scale = Math.min(340 / a, 175 / b);
    const rw = a * scale;
    const rh = b * scale;
    const rx = xCut * scale;
    const x0 = (width - rw) / 2;
    const y0 = (height - rh) / 2 + 4;

    // Full sheet
    parts.push(`<rect x="${fmtNum(x0)}" y="${fmtNum(y0)}" width="${fmtNum(rw)}" height="${fmtNum(rh)}" fill="#eff6ff" stroke="#1e293b" stroke-width="2"/>`);
    // 4 cut corners hatched
    const corners = [
      [x0, y0],
      [x0 + rw - rx, y0],
      [x0, y0 + rh - rx],
      [x0 + rw - rx, y0 + rh - rx]
    ];
    for (const [cx, cy] of corners) {
      parts.push(`<rect x="${fmtNum(cx)}" y="${fmtNum(cy)}" width="${fmtNum(rx)}" height="${fmtNum(rx)}" fill="url(#rw-hatch)" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4,2"/>`);
    }
    // Inner fold rectangle
    parts.push(`<rect x="${fmtNum(x0 + rx)}" y="${fmtNum(y0 + rx)}" width="${fmtNum(rw - 2 * rx)}" height="${fmtNum(rh - 2 * rx)}" fill="#dbeafe" fill-opacity="0.45" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="5,3"/>`);

    // Corner x labels
    const xLabel = String(p.xLabel || 'x');
    parts.push(`<text x="${fmtNum(x0 + rx / 2)}" y="${fmtNum(y0 - 5)}" text-anchor="middle" font-size="12" font-weight="700" fill="#dc2626">${escapeXml(xLabel)}</text>`);
    parts.push(`<text x="${fmtNum(x0 - 10)}" y="${fmtNum(y0 + rx / 2 + 4)}" text-anchor="middle" font-size="12" font-weight="700" fill="#dc2626">${escapeXml(xLabel)}</text>`);

    const unit = p.unit ? ` ${p.unit}` : ' cm';
    parts.push(drawDimensionLine(x0, y0 + rh, x0 + rw, y0 + rh, String(p.aLabel || `${fmtNum(a)}${unit}`), 24, '#0f172a'));
    parts.push(drawDimensionLine(x0 + rw, y0, x0 + rw, y0 + rh, String(p.bLabel || `${fmtNum(b)}${unit}`), 28, '#0f172a'));

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  if (shape === 'cone') {
    const r = Math.max(1, Number(p.r ?? p.radius ?? 5));
    const h = Math.max(1, Number(p.h ?? p.height ?? 12));
    const scale = Math.min(130 / r, 165 / h);
    const rx = Math.max(48, Math.min(130, r * scale));
    const ry = rx * 0.28;
    const hPx = Math.max(90, Math.min(175, h * scale));
    const cx = width / 2 - 10;
    const cy = height - 62;
    const sy = cy - hPx;

    // Fill cone body
    parts.push(`<path d="M ${fmtNum(cx)} ${fmtNum(sy)} L ${fmtNum(cx - rx)} ${fmtNum(cy)} A ${fmtNum(rx)} ${fmtNum(ry)} 0 0 0 ${fmtNum(cx + rx)} ${fmtNum(cy)} Z" fill="url(#rw-fill-blue)" stroke="none"/>`);
    // Back half of base ellipse (dashed)
    parts.push(`<path d="M ${fmtNum(cx - rx)} ${fmtNum(cy)} A ${fmtNum(rx)} ${fmtNum(ry)} 0 0 1 ${fmtNum(cx + rx)} ${fmtNum(cy)}" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5,4"/>`);
    // Front half of base ellipse (solid)
    parts.push(`<path d="M ${fmtNum(cx - rx)} ${fmtNum(cy)} A ${fmtNum(rx)} ${fmtNum(ry)} 0 0 0 ${fmtNum(cx + rx)} ${fmtNum(cy)}" fill="none" stroke="#0f172a" stroke-width="2.1"/>`);
    // Slant edges
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(sy)}" x2="${fmtNum(cx - rx)}" y2="${fmtNum(cy)}" stroke="#0f172a" stroke-width="2.1"/>`);
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(sy)}" x2="${fmtNum(cx + rx)}" y2="${fmtNum(cy)}" stroke="#0f172a" stroke-width="2.1"/>`);
    // Axis SO & Radius OA
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(sy)}" x2="${fmtNum(cx)}" y2="${fmtNum(cy)}" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="5,3"/>`);
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(cy)}" x2="${fmtNum(cx + rx)}" y2="${fmtNum(cy)}" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="4,3"/>`);
    parts.push(drawRightAngleMark(cx, sy, cx, cy, cx + rx, cy, 10));

    // Points & labels
    parts.push(`<circle cx="${fmtNum(cx)}" cy="${fmtNum(sy)}" r="3.2" fill="#0f172a"/>`);
    parts.push(`<circle cx="${fmtNum(cx)}" cy="${fmtNum(cy)}" r="3" fill="#0f172a"/>`);
    parts.push(`<text x="${fmtNum(cx)}" y="${fmtNum(sy - 10)}" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">S</text>`);
    parts.push(`<text x="${fmtNum(cx - 12)}" y="${fmtNum(cy + 14)}" font-size="12.5" font-weight="700" fill="#0f172a">O</text>`);

    const unit = p.unit ? ` ${p.unit}` : '';
    const rLabel = String(p.rLabel || `r = ${fmtNum(r)}${unit}`);
    const hLabel = String(p.hLabel || `h = ${fmtNum(h)}${unit}`);
    parts.push(`<text x="${fmtNum(cx + rx / 2)}" y="${fmtNum(cy - 6)}" text-anchor="middle" font-size="12" font-weight="700" fill="#1d4ed8">${escapeXml(rLabel)}</text>`);
    parts.push(`<text x="${fmtNum(cx - 8)}" y="${fmtNum((sy + cy) / 2)}" text-anchor="end" font-size="12" font-weight="700" fill="#dc2626">${escapeXml(hLabel)}</text>`);
    if (p.lLabel) {
      parts.push(`<text x="${fmtNum(cx + rx / 2 + 18)}" y="${fmtNum((sy + cy) / 2 - 4)}" font-size="12" font-weight="700" fill="#059669">${escapeXml(String(p.lLabel))}</text>`);
    }

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  if (shape === 'frustum') {
    const R = Math.max(2, Number(p.R ?? p.rBottom ?? 8));
    const r = Math.max(1, Number(p.r ?? p.rTop ?? 5));
    const h = Math.max(1, Number(p.h ?? p.height ?? 10));
    const maxR = Math.max(R, r);
    const scale = Math.min(125 / maxR, 155 / h);
    const Rx = Math.max(45, R * scale);
    const rx = Math.max(30, r * scale);
    const Ry = Rx * 0.26;
    const ry = rx * 0.26;
    const hPx = Math.max(85, Math.min(165, h * scale));
    const cx = width / 2;
    const botY = height - 62;
    const topY = botY - hPx;

    parts.push(`<path d="M ${fmtNum(cx - rx)} ${fmtNum(topY)} L ${fmtNum(cx - Rx)} ${fmtNum(botY)} A ${fmtNum(Rx)} ${fmtNum(Ry)} 0 0 0 ${fmtNum(cx + Rx)} ${fmtNum(botY)} L ${fmtNum(cx + rx)} ${fmtNum(topY)} Z" fill="url(#rw-fill-blue)"/>`);
    parts.push(`<ellipse cx="${fmtNum(cx)}" cy="${fmtNum(topY)}" rx="${fmtNum(rx)}" ry="${fmtNum(ry)}" fill="#dbeafe" fill-opacity="0.6" stroke="#0f172a" stroke-width="2"/>`);
    parts.push(`<path d="M ${fmtNum(cx - Rx)} ${fmtNum(botY)} A ${fmtNum(Rx)} ${fmtNum(Ry)} 0 0 1 ${fmtNum(cx + Rx)} ${fmtNum(botY)}" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5,4"/>`);
    parts.push(`<path d="M ${fmtNum(cx - Rx)} ${fmtNum(botY)} A ${fmtNum(Rx)} ${fmtNum(Ry)} 0 0 0 ${fmtNum(cx + Rx)} ${fmtNum(botY)}" fill="none" stroke="#0f172a" stroke-width="2.1"/>`);
    parts.push(`<line x1="${fmtNum(cx - rx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx - Rx)}" y2="${fmtNum(botY)}" stroke="#0f172a" stroke-width="2.1"/>`);
    parts.push(`<line x1="${fmtNum(cx + rx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx + Rx)}" y2="${fmtNum(botY)}" stroke="#0f172a" stroke-width="2.1"/>`);
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx)}" y2="${fmtNum(botY)}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="5,3"/>`);
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx + rx)}" y2="${fmtNum(topY)}" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4,2"/>`);
    parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(botY)}" x2="${fmtNum(cx + Rx)}" y2="${fmtNum(botY)}" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4,2"/>`);

    const unit = p.unit ? ` ${p.unit}` : '';
    parts.push(`<text x="${fmtNum(cx + rx / 2)}" y="${fmtNum(topY - 7)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1d4ed8">${escapeXml(String(p.rLabel || `r = ${fmtNum(r)}${unit}`))}</text>`);
    parts.push(`<text x="${fmtNum(cx + Rx / 2)}" y="${fmtNum(botY - 6)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1d4ed8">${escapeXml(String(p.RLabel || `R = ${fmtNum(R)}${unit}`))}</text>`);
    parts.push(`<text x="${fmtNum(cx - 8)}" y="${fmtNum((topY + botY) / 2)}" text-anchor="end" font-size="12" font-weight="700" fill="#dc2626">${escapeXml(String(p.hLabel || `h = ${fmtNum(h)}${unit}`))}</text>`);

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  // =========================================================================
  // TRUE 3D OBLIQUE PROJECTION + MATHEMATICAL BACK-FACE VISIBILITY ENGINE
  // Guarantees 100% exact solid (visible) vs. dashed (hidden) edge rendering
  // for every convex 3D polyhedron (pyramids, tetrahedra, prisms, boxes, cubes, Oxyz),
  // plus mathematically exact derived points (midpoints, centroids, ratios, intersections)
  // and auto-visibility internal/surface segments.
  // =========================================================================
  type DerivedPointSpec = {
    name: string;
    kind: 'midpoint' | 'centroid' | 'lerp' | 'intersect' | 'coord';
    of?: string[];
    t?: number;
    line1?: [string, string];
    line2?: [string, string];
    pos?: [number, number, number];
    showMedian?: boolean;
    showTicks?: boolean;
    color?: string;
  };
  type AutoSegmentSpec = {
    from: string;
    to: string;
    style?: 'auto' | 'solid' | 'dashed';
    color?: string;
    label?: string;
    width?: number;
  };

  const renderConvexPolyhedron3D = (cfg: {
    vertices: Record<string, [number, number, number]>;
    faces: string[][];
    extraPoints?: DerivedPointSpec[];
    autoSegments?: AutoSegmentSpec[];
    extraDashed?: Array<{ from: string; to: string; color?: string; label?: string }>;
    extraSolid?: Array<{ from: string; to: string; color?: string; label?: string }>;
    rightAngles?: Array<[string, string, string]>;
    dims?: Array<{ from: string; to: string; label: string; offset?: number; color?: string }>;
    edgeLabels?: Array<{ from: string; to: string; label: string; color?: string }>;
    alpha?: number;
    beta?: number;
    showOxyz?: boolean;
    hiddenLabelOverrides?: Record<string, { dx: number; dy: number }>;
  }): string => {
    const alpha = cfg.alpha ?? 0.55;
    const beta = cfg.beta ?? 0.36;
    // Camera look vector pointing FROM object TOWARD viewer in (+x right, +y back-into-page, +z up)
    const camV: [number, number, number] = [alpha, -1, beta];

    // Clone vertices so we can resolve declarative extraPoints in order
    const allVertices: Record<string, [number, number, number]> = { ...cfg.vertices };
    const derivedPointNames = new Set<string>();
    const tickPairs: Array<[string, string, string]> = []; // [A, M, B] for midpoint ticks
    const medianHelpers: Array<{ from: string; to: [number, number, number]; facePts: [string, string, string] }> = [];

    const solveLineIntersect3D = (
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      p4: [number, number, number]
    ): [number, number, number] | null => {
      // Pick the 2D projection plane with largest determinant for numerical stability
      const pairs: Array<[number, number]> = [[0, 1], [0, 2], [1, 2]];
      let bestDet = 0;
      let bestPair: [number, number] = [0, 1];
      for (const [i, j] of pairs) {
        const dx1 = p2[i] - p1[i];
        const dy1 = p2[j] - p1[j];
        const dx2 = p4[i] - p3[i];
        const dy2 = p4[j] - p3[j];
        const det = Math.abs(dx1 * dy2 - dy1 * dx2);
        if (det > bestDet) {
          bestDet = det;
          bestPair = [i, j];
        }
      }
      if (bestDet < 1e-7) return null;
      const [i, j] = bestPair;
      const dx1 = p2[i] - p1[i];
      const dy1 = p2[j] - p1[j];
      const dx2 = p4[i] - p3[i];
      const dy2 = p4[j] - p3[j];
      const det = dx1 * dy2 - dy1 * dx2;
      const t = ((p3[i] - p1[i]) * dy2 - (p3[j] - p1[j]) * dx2) / det;
      return [
        p1[0] + t * (p2[0] - p1[0]),
        p1[1] + t * (p2[1] - p1[1]),
        p1[2] + t * (p2[2] - p1[2]),
      ];
    };

    for (const ep of cfg.extraPoints || []) {
      if (!ep || !ep.name) continue;
      const nm = String(ep.name).trim();
      if (!nm) continue;
      if (ep.kind === 'coord' && Array.isArray(ep.pos) && ep.pos.length >= 3) {
        allVertices[nm] = [Number(ep.pos[0]), Number(ep.pos[1]), Number(ep.pos[2])];
        derivedPointNames.add(nm);
      } else if (ep.kind === 'midpoint' && Array.isArray(ep.of) && ep.of.length >= 2) {
        const A = allVertices[ep.of[0]];
        const B = allVertices[ep.of[1]];
        if (A && B) {
          allVertices[nm] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
          derivedPointNames.add(nm);
          if (ep.showTicks !== false) tickPairs.push([ep.of[0], nm, ep.of[1]]);
        }
      } else if (ep.kind === 'lerp' && Array.isArray(ep.of) && ep.of.length >= 2) {
        const A = allVertices[ep.of[0]];
        const B = allVertices[ep.of[1]];
        const t = Number.isFinite(Number(ep.t)) ? Number(ep.t) : 0.5;
        if (A && B) {
          allVertices[nm] = [
            A[0] + t * (B[0] - A[0]),
            A[1] + t * (B[1] - A[1]),
            A[2] + t * (B[2] - A[2]),
          ];
          derivedPointNames.add(nm);
        }
      } else if (ep.kind === 'centroid' && Array.isArray(ep.of) && ep.of.length >= 3) {
        const A = allVertices[ep.of[0]];
        const B = allVertices[ep.of[1]];
        const C = allVertices[ep.of[2]];
        if (A && B && C) {
          allVertices[nm] = [
            (A[0] + B[0] + C[0]) / 3,
            (A[1] + B[1] + C[1]) / 3,
            (A[2] + B[2] + C[2]) / 3,
          ];
          derivedPointNames.add(nm);
          if (ep.showMedian !== false) {
            medianHelpers.push({
              from: ep.of[0],
              to: [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2, (B[2] + C[2]) / 2],
              facePts: [ep.of[0], ep.of[1], ep.of[2]],
            });
          }
        }
      } else if (ep.kind === 'intersect' && ep.line1 && ep.line2) {
        const p1 = allVertices[ep.line1[0]];
        const p2 = allVertices[ep.line1[1]];
        const p3 = allVertices[ep.line2[0]];
        const p4 = allVertices[ep.line2[1]];
        if (p1 && p2 && p3 && p4) {
          const inter = solveLineIntersect3D(p1, p2, p3, p4);
          if (inter) {
            allVertices[nm] = inter;
            derivedPointNames.add(nm);
          }
        }
      }
    }

    const vEntries = Object.entries(allVertices);
    // Compute 3D centroid of all face vertices so face normals are 100% guaranteed outward
    const faceVertexSet = new Set<string>();
    for (const f of cfg.faces) f.forEach((v) => faceVertexSet.add(v));
    const coreVerts = Array.from(faceVertexSet)
      .map((name) => allVertices[name])
      .filter(Boolean);
    const centroid: [number, number, number] = coreVerts.length > 0
      ? [
          coreVerts.reduce((s, v) => s + v[0], 0) / coreVerts.length,
          coreVerts.reduce((s, v) => s + v[1], 0) / coreVerts.length,
          coreVerts.reduce((s, v) => s + v[2], 0) / coreVerts.length,
        ]
      : [0, 0, 0];

    const projRaw = ([x, y, z]: [number, number, number]): [number, number] => [
      x + alpha * y,
      z + beta * y,
    ];

    const rawPts: Record<string, [number, number]> = {};
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const [name, p3] of vEntries) {
      const [u, v] = projRaw(p3);
      rawPts[name] = [u, v];
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }

    const padX = 76;
    const padTop = 50;
    const padBot = 56;
    const spanU = Math.max(maxU - minU, 1e-3);
    const spanV = Math.max(maxV - minV, 1e-3);
    const sc = Math.min((width - 2 * padX) / spanU, (height - padTop - padBot) / spanV);
    const drawW = spanU * sc;
    const drawH = spanV * sc;
    const offX = (width - drawW) / 2 - minU * sc;
    const offY = padTop + (height - padTop - padBot - drawH) / 2 + maxV * sc;

    const pt2D: Record<string, [number, number]> = {};
    for (const [name, [u, v]] of Object.entries(rawPts)) {
      pt2D[name] = [offX + u * sc, offY - v * sc];
    }
    const projectPoint3D = (p3: [number, number, number]): [number, number] => {
      const [u, v] = projRaw(p3);
      return [offX + u * sc, offY - v * sc];
    };

    // Determine exact front/back visibility of every face via outward normal dot camV
    const edgeVis = new Map<string, { u: string; v: string; visible: boolean }>();
    const visibleFaces: Array<{ face: string[]; depth: number }> = [];
    const faceInfos: Array<{
      face: string[];
      p0: [number, number, number];
      unitN: [number, number, number];
      isFront: boolean;
    }> = [];

    for (const face of cfg.faces) {
      if (face.length < 3) continue;
      const p0 = allVertices[face[0]];
      const p1 = allVertices[face[1]];
      const p2 = allVertices[face[2]];
      if (!p0 || !p1 || !p2) continue;

      const e1: [number, number, number] = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const e2: [number, number, number] = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1];
      let ny = e1[2] * e2[0] - e1[0] * e2[2];
      let nz = e1[0] * e2[1] - e1[1] * e2[0];

      // Ensure normal points strictly OUTWARD from solid centroid
      const outDot = nx * (p0[0] - centroid[0]) + ny * (p0[1] - centroid[1]) + nz * (p0[2] - centroid[2]);
      if (outDot < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }

      const nLen = Math.hypot(nx, ny, nz) || 1;
      const unitN: [number, number, number] = [nx / nLen, ny / nLen, nz / nLen];
      const isFront = nx * camV[0] + ny * camV[1] + nz * camV[2] > 1e-6;
      faceInfos.push({ face, p0, unitN, isFront });

      if (isFront) {
        const avgY = face.reduce((s, nm) => s + (allVertices[nm]?.[1] ?? 0), 0) / face.length;
        visibleFaces.push({ face, depth: avgY });
      }

      // An edge is VISIBLE if at least one adjacent face is front-facing; HIDDEN (dashed) iff BOTH adjacent faces are back-facing!
      for (let k = 0; k < face.length; k++) {
        const a = face[k];
        const b = face[(k + 1) % face.length];
        const key = a < b ? `${a}__${b}` : `${b}__${a}`;
        const prev = edgeVis.get(key);
        if (prev) {
          prev.visible = prev.visible || isFront;
        } else {
          edgeVis.set(key, { u: a, v: b, visible: isFront });
        }
      }
    }

    // Exact convex geometry visibility test: segment PQ is visible iff BOTH P and Q lie on a common front-facing face!
    const polyScale = Math.max(spanU, spanV, 1);
    const isPointOnFacePlane = (pt: [number, number, number], fi: { p0: [number, number, number]; unitN: [number, number, number] }): boolean => {
      const dist = Math.abs(
        (pt[0] - fi.p0[0]) * fi.unitN[0] +
        (pt[1] - fi.p0[1]) * fi.unitN[1] +
        (pt[2] - fi.p0[2]) * fi.unitN[2]
      );
      return dist <= 1e-3 * polyScale;
    };
    const isSegmentVisibleOnConvexSolid = (pA: [number, number, number], pB: [number, number, number]): boolean => {
      return faceInfos.some((fi) => fi.isFront && isPointOnFacePlane(pA, fi) && isPointOnFacePlane(pB, fi));
    };

    // Subtle shading on visible faces (painter's order: deepest first)
    visibleFaces.sort((a, b) => b.depth - a.depth);
    const faceFills = ['#eff6ff', '#dbeafe', '#bfdbfe'];
    visibleFaces.forEach((vf, idx) => {
      const polyPts = vf.face.map((nm) => pt2D[nm]).filter(Boolean).map(([x, y]) => `${fmtNum(x)},${fmtNum(y)}`).join(' ');
      if (polyPts) {
        parts.push(`<polygon points="${polyPts}" fill="${faceFills[idx % faceFills.length]}" fill-opacity="0.46" stroke="none"/>`);
      }
    });

    // Optional Oxyz axes if requested
    if (cfg.showOxyz && pt2D['O']) {
      const [ox, oy] = pt2D['O'];
      const axLen = Math.min(width, height) * 0.34;
      parts.push(`<line x1="${fmtNum(ox)}" y1="${fmtNum(oy)}" x2="${fmtNum(ox + axLen)}" y2="${fmtNum(oy)}" stroke="#475569" stroke-width="1.4" marker-end="url(#rw-arrow)"/>`);
      parts.push(`<line x1="${fmtNum(ox)}" y1="${fmtNum(oy)}" x2="${fmtNum(ox - axLen * 0.45)}" y2="${fmtNum(oy + axLen * 0.32)}" stroke="#475569" stroke-width="1.4" marker-end="url(#rw-arrow)"/>`);
      parts.push(`<line x1="${fmtNum(ox)}" y1="${fmtNum(oy)}" x2="${fmtNum(ox)}" y2="${fmtNum(oy - axLen)}" stroke="#475569" stroke-width="1.4" marker-end="url(#rw-arrow)"/>`);
      parts.push(`<text x="${fmtNum(ox + axLen + 10)}" y="${fmtNum(oy + 4)}" font-size="12" font-weight="700" font-style="italic" fill="#334155">y</text>`);
      parts.push(`<text x="${fmtNum(ox - axLen * 0.45 - 12)}" y="${fmtNum(oy + axLen * 0.32 + 10)}" font-size="12" font-weight="700" font-style="italic" fill="#334155">x</text>`);
      parts.push(`<text x="${fmtNum(ox + 8)}" y="${fmtNum(oy - axLen - 6)}" font-size="12" font-weight="700" font-style="italic" fill="#334155">z</text>`);
    }

    // 1) Draw HIDDEN polyhedron edges (100% dashed!)
    for (const e of edgeVis.values()) {
      if (e.visible) continue;
      const pA = pt2D[e.u];
      const pB = pt2D[e.v];
      if (!pA || !pB) continue;
      parts.push(`<line x1="${fmtNum(pA[0])}" y1="${fmtNum(pA[1])}" x2="${fmtNum(pB[0])}" y2="${fmtNum(pB[1])}" stroke="#475569" stroke-width="1.55" stroke-dasharray="6,4"/>`);
    }

    // 2) Draw subtle centroid medians so centroid G is unmistakably located on its triangle
    for (const mh of medianHelpers) {
      const pFrom3 = allVertices[mh.from];
      if (!pFrom3) continue;
      const pA2 = pt2D[mh.from];
      const pB2 = projectPoint3D(mh.to);
      if (!pA2) continue;
      const vis = isSegmentVisibleOnConvexSolid(pFrom3, mh.to);
      parts.push(`<line x1="${fmtNum(pA2[0])}" y1="${fmtNum(pA2[1])}" x2="${fmtNum(pB2[0])}" y2="${fmtNum(pB2[1])}" stroke="#94a3b8" stroke-width="1.25"${vis ? ' stroke-dasharray="4,3"' : ' stroke-dasharray="4,4"'}/>`);
      parts.push(`<circle cx="${fmtNum(pB2[0])}" cy="${fmtNum(pB2[1])}" r="2.1" fill="#64748b"/>`);
    }

    // 3) Draw extra internal dashed lines (altitudes, base diagonals, projections)
    for (const seg of cfg.extraDashed || []) {
      const pA = pt2D[seg.from];
      const pB = pt2D[seg.to];
      if (!pA || !pB) continue;
      const col = seg.color || '#64748b';
      parts.push(`<line x1="${fmtNum(pA[0])}" y1="${fmtNum(pA[1])}" x2="${fmtNum(pB[0])}" y2="${fmtNum(pB[1])}" stroke="${escapeXml(col)}" stroke-width="1.5" stroke-dasharray="5,3"/>`);
      if (seg.label) {
        const mx = (pA[0] + pB[0]) / 2 + 10;
        const my = (pA[1] + pB[1]) / 2;
        parts.push(`<text x="${fmtNum(mx)}" y="${fmtNum(my)}" font-size="12" font-weight="700" fill="${escapeXml(col)}">${escapeXml(seg.label)}</text>`);
      }
    }

    // 4) Draw right-angle marks in projected 2D oblique coordinates (parallelogram corner!)
    for (const [aName, bName, cName] of cfg.rightAngles || []) {
      const A = pt2D[aName];
      const B = pt2D[bName];
      const C = pt2D[cName];
      if (A && B && C) {
        parts.push(drawRightAngleMark(A[0], A[1], B[0], B[1], C[0], C[1], 10));
      }
    }

    // 5) Draw VISIBLE polyhedron edges (100% solid!)
    for (const e of edgeVis.values()) {
      if (!e.visible) continue;
      const pA = pt2D[e.u];
      const pB = pt2D[e.v];
      if (!pA || !pB) continue;
      parts.push(`<line x1="${fmtNum(pA[0])}" y1="${fmtNum(pA[1])}" x2="${fmtNum(pB[0])}" y2="${fmtNum(pB[1])}" stroke="#0f172a" stroke-width="2.1" stroke-linecap="round"/>`);
    }

    // 6) Draw auto-visibility segments (connecting derived points like MN, MG, MP...)
    for (const seg of cfg.autoSegments || []) {
      const pA3 = allVertices[seg.from];
      const pB3 = allVertices[seg.to];
      const pA = pt2D[seg.from];
      const pB = pt2D[seg.to];
      if (!pA3 || !pB3 || !pA || !pB) continue;
      const isSolid =
        seg.style === 'solid'
          ? true
          : seg.style === 'dashed'
            ? false
            : isSegmentVisibleOnConvexSolid(pA3, pB3);
      const col = seg.color || '#1d4ed8';
      const sw = seg.width ?? (isSolid ? 2.1 : 1.85);
      parts.push(
        `<line x1="${fmtNum(pA[0])}" y1="${fmtNum(pA[1])}" x2="${fmtNum(pB[0])}" y2="${fmtNum(pB[1])}" stroke="${escapeXml(col)}" stroke-width="${sw}"${isSolid ? ' stroke-linecap="round"' : ' stroke-dasharray="6,4"'}/>`
      );
      if (seg.label) {
        const mx = (pA[0] + pB[0]) / 2;
        const my = (pA[1] + pB[1]) / 2 - 7;
        parts.push(`<text x="${fmtNum(mx)}" y="${fmtNum(my)}" text-anchor="middle" font-size="12" font-weight="700" fill="${escapeXml(col)}">${escapeXml(seg.label)}</text>`);
      }
    }

    // 7) Draw extra solid lines (visible cross-sections, highlighted segments)
    for (const seg of cfg.extraSolid || []) {
      const pA = pt2D[seg.from];
      const pB = pt2D[seg.to];
      if (!pA || !pB) continue;
      const col = seg.color || '#1d4ed8';
      parts.push(`<line x1="${fmtNum(pA[0])}" y1="${fmtNum(pA[1])}" x2="${fmtNum(pB[0])}" y2="${fmtNum(pB[1])}" stroke="${escapeXml(col)}" stroke-width="2" stroke-linecap="round"/>`);
      if (seg.label) {
        const mx = (pA[0] + pB[0]) / 2;
        const my = (pA[1] + pB[1]) / 2 - 7;
        parts.push(`<text x="${fmtNum(mx)}" y="${fmtNum(my)}" text-anchor="middle" font-size="12" font-weight="700" fill="${escapeXml(col)}">${escapeXml(seg.label)}</text>`);
      }
    }

    // 8) Draw subtle equal-length tick marks for midpoint constructions
    for (const [aName, mName, bName] of tickPairs) {
      const pA = pt2D[aName];
      const pM = pt2D[mName];
      const pB = pt2D[bName];
      if (!pA || !pM || !pB) continue;
      const dx = pB[0] - pA[0];
      const dy = pB[1] - pA[1];
      const len = Math.hypot(dx, dy);
      if (len < 28) continue;
      const nx = (-dy / len) * 4.2;
      const ny = (dx / len) * 4.2;
      const m1x = (pA[0] + pM[0]) / 2;
      const m1y = (pA[1] + pM[1]) / 2;
      const m2x = (pM[0] + pB[0]) / 2;
      const m2y = (pM[1] + pB[1]) / 2;
      parts.push(`<line x1="${fmtNum(m1x - nx)}" y1="${fmtNum(m1y - ny)}" x2="${fmtNum(m1x + nx)}" y2="${fmtNum(m1y + ny)}" stroke="#475569" stroke-width="1.25"/>`);
      parts.push(`<line x1="${fmtNum(m2x - nx)}" y1="${fmtNum(m2y - ny)}" x2="${fmtNum(m2x + nx)}" y2="${fmtNum(m2y + ny)}" stroke="#475569" stroke-width="1.25"/>`);
    }

    // 9) Edge / dimension labels
    for (const dim of cfg.dims || []) {
      const A = pt2D[dim.from];
      const B = pt2D[dim.to];
      if (A && B && dim.label) {
        parts.push(drawDimensionLine(A[0], A[1], B[0], B[1], dim.label, dim.offset ?? 22, dim.color || '#0f172a'));
      }
    }
    for (const el of cfg.edgeLabels || []) {
      const A = pt2D[el.from];
      const B = pt2D[el.to];
      if (A && B && el.label) {
        const mx = (A[0] + B[0]) / 2;
        const my = (A[1] + B[1]) / 2 - 7;
        parts.push(`<text x="${fmtNum(mx)}" y="${fmtNum(my)}" text-anchor="middle" font-size="12" font-weight="700" fill="${escapeXml(el.color || '#1e293b')}">${escapeXml(el.label)}</text>`);
      }
    }

    // 10) Vertex dots & smart outward labels
    const c2d = Object.values(pt2D);
    const meanX = c2d.reduce((s, q) => s + q[0], 0) / Math.max(1, c2d.length);
    const meanY = c2d.reduce((s, q) => s + q[1], 0) / Math.max(1, c2d.length);
    const placedLabels: Array<[number, number]> = [];

    for (const [name, [sx, sy]] of Object.entries(pt2D)) {
      const isDerived = derivedPointNames.has(name);
      if (isDerived) {
        parts.push(`<circle cx="${fmtNum(sx)}" cy="${fmtNum(sy)}" r="3.4" fill="#1d4ed8" stroke="#ffffff" stroke-width="1.2"/>`);
      } else {
        parts.push(`<circle cx="${fmtNum(sx)}" cy="${fmtNum(sy)}" r="2.8" fill="#0f172a"/>`);
      }
      const ov = cfg.hiddenLabelOverrides?.[name];
      let dx: number;
      let dy: number;
      if (ov) {
        dx = ov.dx;
        dy = ov.dy;
      } else {
        const vx = sx - meanX;
        const vy = sy - meanY;
        const len = Math.hypot(vx, vy) || 1;
        dx = (vx / len) * (isDerived ? 16 : 15);
        dy = (vy / len) * (isDerived ? 16 : 15) + 4;
      }
      let lx = sx + dx;
      let ly = sy + dy;
      // Gentle collision nudge against already-placed labels
      for (const [px, py] of placedLabels) {
        if (Math.hypot(lx - px, ly - py) < 16) {
          ly += ly >= py ? 12 : -12;
          lx += lx >= px ? 8 : -8;
        }
      }
      placedLabels.push([lx, ly]);
      parts.push(
        `<text x="${fmtNum(lx)}" y="${fmtNum(ly)}" text-anchor="middle" font-family="'Times New Roman', serif" font-size="14" font-weight="700" font-style="italic" fill="${isDerived ? '#1d4ed8' : '#0f172a'}">${escapeXml(name)}</text>`
      );
    }

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  };

  const parsedExtraPoints: DerivedPointSpec[] = Array.isArray(p.extraPoints) ? p.extraPoints : [];
  const parsedAutoSegments: AutoSegmentSpec[] = Array.isArray(p.extraSegments)
    ? p.extraSegments
    : Array.isArray(p.autoSegments)
      ? p.autoSegments
      : [];
  const shouldShowDims = p.showDims !== false;

  // Custom general 3D polyhedron / Oxyz solid (AI specifies vertices & faces, engine computes 100% exact dashed hidden edges!)
  if (shape === 'custom_3d' && p.vertices && Array.isArray(p.faces) && p.faces.length >= 4) {
    const verts: Record<string, [number, number, number]> = {};
    if (Array.isArray(p.vertices)) {
      for (const v of p.vertices) {
        if (v?.name && Number.isFinite(Number(v.x)) && Number.isFinite(Number(v.y)) && Number.isFinite(Number(v.z))) {
          verts[String(v.name)] = [Number(v.x), Number(v.y), Number(v.z)];
        }
      }
    } else if (typeof p.vertices === 'object') {
      for (const [k, arr] of Object.entries(p.vertices as Record<string, any>)) {
        if (Array.isArray(arr) && arr.length >= 3 && arr.every((n) => Number.isFinite(Number(n)))) {
          verts[k] = [Number(arr[0]), Number(arr[1]), Number(arr[2])];
        }
      }
    }
    if (Object.keys(verts).length >= 4) {
      return renderConvexPolyhedron3D({
        vertices: verts,
        faces: p.faces,
        extraPoints: parsedExtraPoints,
        autoSegments: parsedAutoSegments,
        extraDashed: Array.isArray(p.extraDashed) ? p.extraDashed : [],
        extraSolid: Array.isArray(p.extraSolid) ? p.extraSolid : [],
        rightAngles: Array.isArray(p.rightAngles) ? p.rightAngles : [],
        dims: shouldShowDims && Array.isArray(p.dims) ? p.dims : [],
        edgeLabels: shouldShowDims && Array.isArray(p.edgeLabels) ? p.edgeLabels : [],
        showOxyz: Boolean(p.showOxyz),
      });
    }
  }

  // Rectangular Box / Cube / Rectangular Prism ABCD.A'B'C'D' (with exact 3 hidden dashed edges AD, CD, DD')
  if (shape === 'box' || shape === 'prism' || shape === 'cube') {
    const isCube = shape === 'cube';
    const a = Math.max(1, Number(p.a ?? p.length ?? (isCube ? 8 : 12)));
    const b = Math.max(1, Number(p.b ?? p.width ?? (isCube ? a : 8)));
    const h = Math.max(1, Number(p.h ?? p.height ?? (isCube ? a : 7)));
    const unit = p.unit ? ` ${p.unit}` : '';
    const vNames: string[] = Array.isArray(p.labels) && p.labels.length >= 8
      ? p.labels.map(String)
      : ['A', 'B', 'C', 'D', "A'", "B'", "C'", "D'"];
    const [nA, nB, nC, nD, nA1, nB1, nC1, nD1] = vNames;
    // Place A front-left, B front-right, C back-right, D back-left (so AD, CD, DD' are the 3 hidden dashed edges!)
    return renderConvexPolyhedron3D({
      vertices: {
        [nA]: [0, 0, 0],
        [nB]: [a, 0, 0],
        [nC]: [a, b, 0],
        [nD]: [0, b, 0],
        [nA1]: [0, 0, h],
        [nB1]: [a, 0, h],
        [nC1]: [a, b, h],
        [nD1]: [0, b, h],
      },
      faces: [
        [nA, nB, nC, nD],       // bottom (hidden)
        [nA1, nB1, nC1, nD1],   // top (visible)
        [nA, nB, nB1, nA1],     // front (visible)
        [nB, nC, nC1, nB1],     // right (visible)
        [nC, nD, nD1, nC1],     // back (hidden)
        [nD, nA, nA1, nD1],     // left (hidden)
      ],
      extraPoints: parsedExtraPoints,
      autoSegments: parsedAutoSegments,
      dims: shouldShowDims
        ? [
            ...(p.aLabel || p.a !== undefined || p.length !== undefined
              ? [{ from: nA, to: nB, label: String(p.aLabel || `${fmtNum(a)}${unit}`), offset: 22, color: '#0f172a' }]
              : []),
            ...(isCube
              ? []
              : [
                  ...(p.bLabel || p.b !== undefined || p.width !== undefined
                    ? [{ from: nB, to: nC, label: String(p.bLabel || `${fmtNum(b)}${unit}`), offset: 20, color: '#1d4ed8' }]
                    : []),
                  ...(p.hLabel || p.h !== undefined || p.height !== undefined
                    ? [{ from: nA1, to: nA, label: String(p.hLabel || `${fmtNum(h)}${unit}`), offset: 24, color: '#dc2626' }]
                    : []),
                ]),
          ]
        : [],
      hiddenLabelOverrides: {
        [nA]: { dx: -14, dy: 14 },
        [nB]: { dx: 12, dy: 15 },
        [nC]: { dx: 16, dy: 4 },
        [nD]: { dx: -14, dy: -4 },
        [nA1]: { dx: -15, dy: -4 },
        [nB1]: { dx: 14, dy: -4 },
        [nC1]: { dx: 15, dy: -8 },
        [nD1]: { dx: -10, dy: -12 },
      },
    });
  }

  // Triangular Prism ABC.A'B'C' (bottom back edge AC is 100% dashed!)
  if (shape === 'prism_tri' || shape === 'triangular_prism') {
    const a = Math.max(1, Number(p.a ?? p.baseSide ?? 8));
    const h = Math.max(1, Number(p.h ?? p.height ?? 10));
    const unit = p.unit ? ` ${p.unit}` : '';
    const vNames: string[] = Array.isArray(p.labels) && p.labels.length >= 6
      ? p.labels.map(String)
      : ['A', 'B', 'C', "A'", "B'", "C'"];
    const [nA, nB, nC, nA1, nB1, nC1] = vNames;
    return renderConvexPolyhedron3D({
      vertices: {
        [nA]: [0, a * 0.72, 0],
        [nB]: [a * 0.36, 0, 0],
        [nC]: [a, a * 0.72, 0],
        [nA1]: [0, a * 0.72, h],
        [nB1]: [a * 0.36, 0, h],
        [nC1]: [a, a * 0.72, h],
      },
      faces: [
        [nA, nB, nC],
        [nA1, nB1, nC1],
        [nA, nB, nB1, nA1],
        [nB, nC, nC1, nB1],
        [nC, nA, nA1, nC1],
      ],
      extraPoints: parsedExtraPoints,
      autoSegments: parsedAutoSegments,
      alpha: 0.42,
      beta: 0.34,
      dims: shouldShowDims
        ? [
            ...(p.aLabel || p.a !== undefined || p.baseSide !== undefined
              ? [{ from: nB, to: nC, label: String(p.aLabel || `${fmtNum(a)}${unit}`), offset: 22, color: '#0f172a' }]
              : []),
            ...(p.hLabel || p.h !== undefined || p.height !== undefined
              ? [{ from: nC1, to: nC, label: String(p.hLabel || `${fmtNum(h)}${unit}`), offset: -26, color: '#dc2626' }]
              : []),
          ]
        : [],
      hiddenLabelOverrides: {
        [nA]: { dx: -15, dy: 4 },
        [nB]: { dx: -4, dy: 18 },
        [nC]: { dx: 15, dy: 4 },
        [nA1]: { dx: -15, dy: -6 },
        [nB1]: { dx: -6, dy: -10 },
        [nC1]: { dx: 15, dy: -6 },
      },
    });
  }

  // General Quadrilateral Pyramid S.ABCD (Parallelogram / Trapezoid / Quad base, NO fake SO ⊥ (ABCD), NO fake dims!)
  if (shape === 'pyramid_general' || shape === 'pyramid_parallelogram' || shape === 'pyramid_trapezoid' || shape === 'pyramid_quad') {
    const a = Math.max(2, Number(p.a ?? p.baseSide ?? 8));
    const b = Math.max(2, Number(p.b ?? a * 0.72));
    const h = Math.max(3, Number(p.h ?? p.height ?? a * 1.18));
    const unit = p.unit ? ` ${p.unit}` : '';
    const vNames: string[] = Array.isArray(p.labels) && p.labels.length >= 5
      ? p.labels.map(String)
      : ['S', 'A', 'B', 'C', 'D'];
    const [nS, nA, nB, nC, nD] = vNames;
    const isTrapezoid = shape === 'pyramid_trapezoid' || String(p.baseType || '').toLowerCase() === 'trapezoid';
    const isGeneralQuad = shape === 'pyramid_quad' || String(p.baseType || '').toLowerCase() === 'quad';

    let verts: Record<string, [number, number, number]>;
    let alpha = 0.54;
    let beta = 0.35;
    let labelOverrides: Record<string, { dx: number; dy: number }>;

    if (isTrapezoid) {
      const ratio = Math.max(1.5, Math.min(2.6, Number(p.baseRatio ?? 2)));
      const shortLen = a;
      const longLen = shortLen * ratio;
      // Place the LONGER parallel base cleanly in the back (dashed) and SHORTER parallel base in front (solid)
      // P0 (back-left), P1 (front-left), P2 (front-right), P3 (back-right) in cyclic order!
      const P0: [number, number, number] = [0, b, 0];
      const P1: [number, number, number] = [shortLen * 0.32, 0, 0];
      const P2: [number, number, number] = [shortLen * 1.32, 0, 0];
      const P3: [number, number, number] = [longLen, b, 0];
      const pS: [number, number, number] = [longLen * 0.36, b * 0.58, h * 1.15];

      const longBase = String(
        Array.isArray(p.parallelBases) && p.parallelBases.length > 0 ? p.parallelBases[0] : `${nA}${nD}`
      ).toUpperCase().replace(/[^A-Z]/g, '');

      // Preserve cyclic vertex order A -> B -> C -> D while placing longBase on back edge P0-P3
      if (longBase === `${nA}${nB}` || longBase === `${nB}${nA}`) {
        verts = { [nS]: pS, [nA]: P0, [nB]: P3, [nC]: P2, [nD]: P1 };
        labelOverrides = {
          [nS]: { dx: 0, dy: -12 },
          [nA]: { dx: -15, dy: 2 },
          [nB]: { dx: 16, dy: 2 },
          [nC]: { dx: 12, dy: 16 },
          [nD]: { dx: -12, dy: 16 },
        };
      } else if (longBase === `${nB}${nC}` || longBase === `${nC}${nB}`) {
        verts = { [nS]: pS, [nB]: P0, [nC]: P3, [nD]: P2, [nA]: P1 };
        labelOverrides = {
          [nS]: { dx: 0, dy: -12 },
          [nB]: { dx: -15, dy: 2 },
          [nC]: { dx: 16, dy: 2 },
          [nD]: { dx: 12, dy: 16 },
          [nA]: { dx: -12, dy: 16 },
        };
      } else if (longBase === `${nC}${nD}` || longBase === `${nD}${nC}`) {
        verts = { [nS]: pS, [nD]: P0, [nC]: P3, [nB]: P2, [nA]: P1 };
        labelOverrides = {
          [nS]: { dx: 0, dy: -12 },
          [nD]: { dx: -15, dy: 2 },
          [nC]: { dx: 16, dy: 2 },
          [nB]: { dx: 12, dy: 16 },
          [nA]: { dx: -12, dy: 16 },
        };
      } else {
        // Default: AD || BC with AD = ratio * BC
        verts = { [nS]: pS, [nA]: P0, [nB]: P1, [nC]: P2, [nD]: P3 };
        labelOverrides = {
          [nS]: { dx: 0, dy: -12 },
          [nA]: { dx: -15, dy: 2 },
          [nB]: { dx: -12, dy: 16 },
          [nC]: { dx: 12, dy: 16 },
          [nD]: { dx: 16, dy: 2 },
        };
      }
      alpha = 0.34;
      beta = 0.32;
    } else {
      // Parallelogram / Rectangle / Square / Rhombus / General convex quad base
      // A front-left, B front-right, C back-right, D back-left; apex S naturally tilted (NOT above O!)
      verts = {
        [nA]: [0, 0, 0],
        [nB]: [a, 0, 0],
        [nC]: isGeneralQuad ? [a * 0.92, b * 0.86, 0] : [a, b, 0],
        [nD]: [0, b, 0],
        [nS]: [a * 0.36, b * 0.62, h],
      };
      labelOverrides = {
        [nS]: { dx: 0, dy: -12 },
        [nA]: { dx: -14, dy: 15 },
        [nB]: { dx: 12, dy: 16 },
        [nC]: { dx: 16, dy: 2 },
        [nD]: { dx: -14, dy: -4 },
      };
    }

    const extraDashed: Array<{ from: string; to: string; color?: string; label?: string }> = [];
    const extraPts: DerivedPointSpec[] = [];

    if (p.showDiagonals) {
      const centerLbl = String(p.centerLabel || 'O');
      extraPts.push({ name: centerLbl, kind: 'intersect', line1: [nA, nC], line2: [nB, nD] });
      extraDashed.push(
        { from: nA, to: nC, color: '#94a3b8' },
        { from: nB, to: nD, color: '#94a3b8' }
      );
      labelOverrides[centerLbl] = { dx: -2, dy: 16 };
    }
    extraPts.push(...parsedExtraPoints);

    const dims: Array<{ from: string; to: string; label: string; offset?: number; color?: string }> = [];
    if (shouldShowDims && p.aLabel) {
      dims.push({ from: nA, to: nB, label: String(p.aLabel), offset: 22, color: '#0f172a' });
    }
    if (shouldShowDims && p.bLabel) {
      dims.push({ from: nB, to: nC, label: String(p.bLabel), offset: 20, color: '#1d4ed8' });
    }

    return renderConvexPolyhedron3D({
      vertices: verts,
      faces: [
        [nA, nB, nC, nD],
        [nS, nA, nB],
        [nS, nB, nC],
        [nS, nC, nD],
        [nS, nD, nA],
      ],
      extraPoints: extraPts,
      autoSegments: parsedAutoSegments,
      extraDashed,
      dims,
      alpha,
      beta,
      hiddenLabelOverrides: labelOverrides,
    });
  }

  // Right Square/Rectangular Pyramid S.ABCD with SA perpendicular to base (ABCD)
  if (shape === 'pyramid_sa' || shape === 'right_pyramid_sa') {
    const a = Math.max(1, Number(p.a ?? p.baseSide ?? 8));
    const b = Math.max(1, Number(p.b ?? a));
    const h = Math.max(1, Number(p.h ?? p.height ?? 10));
    const unit = p.unit ? ` ${p.unit}` : '';
    const vNames: string[] = Array.isArray(p.labels) && p.labels.length >= 5
      ? p.labels.map(String)
      : ['S', 'A', 'B', 'C', 'D'];
    const [nS, nA, nB, nC, nD] = vNames;
    const extraDashed: Array<{ from: string; to: string; color?: string; label?: string }> = [];
    const extraPts: DerivedPointSpec[] = [];
    const labelOverrides: Record<string, { dx: number; dy: number }> = {
      [nS]: { dx: 0, dy: -12 },
      [nA]: { dx: -15, dy: -2 },
      [nB]: { dx: -14, dy: 14 },
      [nC]: { dx: 12, dy: 15 },
      [nD]: { dx: 16, dy: 2 },
    };
    if (p.showDiagonals) {
      const centerLbl = String(p.centerLabel || 'O');
      extraPts.push({ name: centerLbl, kind: 'intersect', line1: [nA, nC], line2: [nB, nD] });
      extraDashed.push(
        { from: nA, to: nC, color: '#94a3b8' },
        { from: nB, to: nD, color: '#94a3b8' }
      );
      labelOverrides[centerLbl] = { dx: -2, dy: 16 };
    }
    extraPts.push(...parsedExtraPoints);

    return renderConvexPolyhedron3D({
      vertices: {
        [nS]: [0, b, h],
        [nA]: [0, b, 0],
        [nB]: [0, 0, 0],
        [nC]: [a, 0, 0],
        [nD]: [a, b, 0],
      },
      faces: [
        [nA, nB, nC, nD],
        [nS, nA, nB],
        [nS, nB, nC],
        [nS, nC, nD],
        [nS, nD, nA],
      ],
      extraPoints: extraPts,
      autoSegments: parsedAutoSegments,
      extraDashed,
      alpha: 0.48,
      beta: 0.34,
      rightAngles: [
        [nS, nA, nD],
        [nS, nA, nB],
      ],
      edgeLabels: shouldShowDims && (p.hLabel || p.h !== undefined || p.height !== undefined)
        ? [{ from: nS, to: nA, label: String(p.hLabel || `h = ${fmtNum(h)}${unit}`), color: '#dc2626' }]
        : [],
      dims: shouldShowDims && (p.aLabel || p.a !== undefined || p.baseSide !== undefined)
        ? [{ from: nB, to: nC, label: String(p.aLabel || `${fmtNum(a)}${unit}`), offset: 22, color: '#0f172a' }]
        : [],
      hiddenLabelOverrides: labelOverrides,
    });
  }

  // Triangular Pyramid / Tetrahedron S.ABC (either regular SH ⊥ (ABC), SA ⊥ (ABC), or general tetrahedron)
  if (shape === 'tetrahedron' || shape === 'pyramid_tri' || shape === 'pyramid_tri_sa') {
    const a = Math.max(1, Number(p.a ?? p.baseSide ?? 8));
    const h = Math.max(1, Number(p.h ?? p.height ?? 10));
    const unit = p.unit ? ` ${p.unit}` : '';
    const isSaPerp = shape === 'pyramid_tri_sa' || Boolean(p.saPerp);
    const showAlt = !isSaPerp && p.showAltitude !== false && shape !== 'tetrahedron';
    const vNames: string[] = Array.isArray(p.labels) && p.labels.length >= 4
      ? p.labels.map(String)
      : ['S', 'A', 'B', 'C'];
    const [nS, nA, nB, nC] = vNames;

    const pA: [number, number, number] = [0, a * 0.7, 0];
    const pB: [number, number, number] = [a * 0.36, 0, 0];
    const pC: [number, number, number] = [a, a * 0.7, 0];
    const pG: [number, number, number] = [
      (pA[0] + pB[0] + pC[0]) / 3,
      (pA[1] + pB[1] + pC[1]) / 3,
      0,
    ];
    const pS: [number, number, number] = isSaPerp
      ? [pA[0], pA[1], h]
      : showAlt
        ? [pG[0], pG[1], h]
        : [pG[0] * 0.82, pG[1] * 1.15, h];

    const verts: Record<string, [number, number, number]> = {
      [nS]: pS,
      [nA]: pA,
      [nB]: pB,
      [nC]: pC,
    };
    const extraDashed: Array<{ from: string; to: string; color?: string; label?: string }> = [];
    const rightAngles: Array<[string, string, string]> = [];

    if (isSaPerp) {
      rightAngles.push([nS, nA, nC], [nS, nA, nB]);
    } else if (showAlt) {
      const footName = String(p.footLabel || 'H');
      verts[footName] = pG;
      extraDashed.push({
        from: nS,
        to: footName,
        color: '#dc2626',
        label: shouldShowDims && (p.hLabel || p.h !== undefined || p.height !== undefined)
          ? String(p.hLabel || `h = ${fmtNum(h)}${unit}`)
          : undefined,
      });
      rightAngles.push([nS, footName, nB]);
    }

    return renderConvexPolyhedron3D({
      vertices: verts,
      faces: [
        [nA, nB, nC],
        [nS, nA, nB],
        [nS, nB, nC],
        [nS, nC, nA],
      ],
      extraPoints: parsedExtraPoints,
      autoSegments: parsedAutoSegments,
      alpha: 0.42,
      beta: 0.34,
      extraDashed,
      rightAngles,
      dims: shouldShowDims && (p.aLabel || p.a !== undefined || p.baseSide !== undefined)
        ? [{ from: nB, to: nC, label: String(p.aLabel || `${fmtNum(a)}${unit}`), offset: 22, color: '#0f172a' }]
        : [],
      edgeLabels: isSaPerp && shouldShowDims && (p.hLabel || p.h !== undefined || p.height !== undefined)
        ? [{ from: nS, to: nA, label: String(p.hLabel || `h = ${fmtNum(h)}${unit}`), color: '#dc2626' }]
        : [],
      hiddenLabelOverrides: {
        [nS]: { dx: 0, dy: -12 },
        [nA]: { dx: -15, dy: 2 },
        [nB]: { dx: -4, dy: 18 },
        [nC]: { dx: 15, dy: 2 },
        [String(p.footLabel || 'H')]: { dx: -12, dy: 12 },
      },
    });
  }

  // Regular Square Pyramid S.ABCD with SO ⊥ (ABCD) (AD, CD, SD, AC, BD, SO are 100% dashed!)
  if (shape === 'pyramid') {
    const a = Math.max(1, Number(p.a ?? p.baseSide ?? 10));
    const h = Math.max(1, Number(p.h ?? p.height ?? 12));
    const unit = p.unit ? ` ${p.unit}` : '';
    const vNames: string[] = Array.isArray(p.labels) && p.labels.length >= 5
      ? p.labels.map(String)
      : ['S', 'A', 'B', 'C', 'D'];
    const [nS, nA, nB, nC, nD] = vNames;
    const nO = String(p.centerLabel || 'O');
    const showAlt = p.showAltitude !== false;

    const verts: Record<string, [number, number, number]> = {
      [nA]: [0, 0, 0],
      [nB]: [a, 0, 0],
      [nC]: [a, a, 0],
      [nD]: [0, a, 0],
      [nO]: [a / 2, a / 2, 0],
      [nS]: [a / 2, a / 2, h],
    };
    const extraDashed: Array<{ from: string; to: string; color?: string; label?: string }> = [
      { from: nA, to: nC, color: '#94a3b8' },
      { from: nB, to: nD, color: '#94a3b8' },
    ];
    const rightAngles: Array<[string, string, string]> = [];
    if (showAlt) {
      extraDashed.push({
        from: nS,
        to: nO,
        color: '#dc2626',
        label: shouldShowDims && (p.hLabel || p.h !== undefined || p.height !== undefined)
          ? String(p.hLabel || `h = ${fmtNum(h)}${unit}`)
          : undefined,
      });
      rightAngles.push([nS, nO, nB]);
    }

    return renderConvexPolyhedron3D({
      vertices: verts,
      faces: [
        [nA, nB, nC, nD],
        [nS, nA, nB],
        [nS, nB, nC],
        [nS, nC, nD],
        [nS, nD, nA],
      ],
      extraPoints: parsedExtraPoints,
      autoSegments: parsedAutoSegments,
      alpha: 0.52,
      beta: 0.34,
      extraDashed,
      rightAngles,
      dims: shouldShowDims && (p.aLabel || p.a !== undefined || p.baseSide !== undefined)
        ? [{ from: nA, to: nB, label: String(p.aLabel || `${fmtNum(a)}${unit}`), offset: 22, color: '#0f172a' }]
        : [],
      hiddenLabelOverrides: {
        [nS]: { dx: 0, dy: -12 },
        [nA]: { dx: -14, dy: 14 },
        [nB]: { dx: 12, dy: 16 },
        [nC]: { dx: 16, dy: 2 },
        [nD]: { dx: -14, dy: -4 },
        [nO]: { dx: -12, dy: 14 },
      },
    });
  }

  if (shape === 'sphere') {
    const r = Math.max(1, Number(p.r ?? p.radius ?? 6));
    const Rpx = 92;
    const cx = width / 2;
    const cy = height / 2 + 4;
    const ry = Rpx * 0.28;

    parts.push(`<circle cx="${cx}" cy="${cy}" r="${Rpx}" fill="url(#rw-fill-blue)" stroke="#0f172a" stroke-width="2.2"/>`);
    parts.push(`<path d="M ${cx - Rpx} ${cy} A ${Rpx} ${fmtNum(ry)} 0 0 1 ${cx + Rpx} ${cy}" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5,4"/>`);
    parts.push(`<path d="M ${cx - Rpx} ${cy} A ${Rpx} ${fmtNum(ry)} 0 0 0 ${cx + Rpx} ${cy}" fill="none" stroke="#1e293b" stroke-width="1.7"/>`);
    parts.push(`<line x1="${cx}" y1="${cy}" x2="${fmtNum(cx + Rpx * 0.78)}" y2="${fmtNum(cy - Rpx * 0.62)}" stroke="#dc2626" stroke-width="2" marker-end="url(#rw-arrow-red)"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="3.5" fill="#0f172a"/>`);
    parts.push(`<text x="${cx - 12}" y="${cy + 16}" font-size="13" font-weight="700" fill="#0f172a">O</text>`);
    const unit = p.unit ? ` ${p.unit}` : '';
    parts.push(`<text x="${fmtNum(cx + Rpx * 0.44)}" y="${fmtNum(cy - Rpx * 0.42)}" font-size="12.5" font-weight="700" fill="#dc2626">${escapeXml(String(p.rLabel || `R = ${fmtNum(r)}${unit}`))}</text>`);

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  // Default: Cylinder
  const r = Math.max(1, Number(p.r ?? p.radius ?? 5));
  const h = Math.max(1, Number(p.h ?? p.height ?? 12));
  const scale = Math.min(115 / r, 155 / h);
  const rx = Math.max(46, Math.min(115, r * scale));
  const ry = rx * 0.27;
  const hPx = Math.max(82, Math.min(160, h * scale));
  const cx = width / 2 - 12;
  const botY = height - 62;
  const topY = botY - hPx;

  parts.push(`<rect x="${fmtNum(cx - rx)}" y="${fmtNum(topY)}" width="${fmtNum(rx * 2)}" height="${fmtNum(hPx)}" fill="url(#rw-fill-blue)"/>`);
  parts.push(`<ellipse cx="${fmtNum(cx)}" cy="${fmtNum(topY)}" rx="${fmtNum(rx)}" ry="${fmtNum(ry)}" fill="#dbeafe" fill-opacity="0.6" stroke="#0f172a" stroke-width="2.1"/>`);
  parts.push(`<path d="M ${fmtNum(cx - rx)} ${fmtNum(botY)} A ${fmtNum(rx)} ${fmtNum(ry)} 0 0 1 ${fmtNum(cx + rx)} ${fmtNum(botY)}" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5,4"/>`);
  parts.push(`<path d="M ${fmtNum(cx - rx)} ${fmtNum(botY)} A ${fmtNum(rx)} ${fmtNum(ry)} 0 0 0 ${fmtNum(cx + rx)} ${fmtNum(botY)}" fill="none" stroke="#0f172a" stroke-width="2.1"/>`);
  parts.push(`<line x1="${fmtNum(cx - rx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx - rx)}" y2="${fmtNum(botY)}" stroke="#0f172a" stroke-width="2.1"/>`);
  parts.push(`<line x1="${fmtNum(cx + rx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx + rx)}" y2="${fmtNum(botY)}" stroke="#0f172a" stroke-width="2.1"/>`);
  parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(topY)}" x2="${fmtNum(cx)}" y2="${fmtNum(botY)}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="5,3"/>`);
  parts.push(`<line x1="${fmtNum(cx)}" y1="${fmtNum(botY)}" x2="${fmtNum(cx + rx)}" y2="${fmtNum(botY)}" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="4,3"/>`);
  parts.push(drawRightAngleMark(cx, topY, cx, botY, cx + rx, botY, 9));

  const unit = p.unit ? ` ${p.unit}` : '';
  parts.push(`<text x="${fmtNum(cx + rx / 2)}" y="${fmtNum(botY - 6)}" text-anchor="middle" font-size="12" font-weight="700" fill="#1d4ed8">${escapeXml(String(p.rLabel || `r = ${fmtNum(r)}${unit}`))}</text>`);
  parts.push(drawDimensionLine(cx + rx, topY, cx + rx, botY, String(p.hLabel || `h = ${fmtNum(h)}${unit}`), 30, '#dc2626'));

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 5. SEQUENCE CHART (Arithmetic/Geometric progressions, Stadium seats, Bouncing ball)
// ============================================================================
function renderSequenceChart(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const subtype = String(p.subtype || 'bars').toLowerCase();
  const width = 540;
  const height = 290;
  const parts: string[] = [];

  if (subtype === 'bouncing_ball') {
    const h0 = Math.max(1, Number(p.h0 ?? 10));
    const q = Math.max(0.25, Math.min(0.92, Number(p.q ?? 0.6)));
    const bounces = Math.max(3, Math.min(6, Number(p.bounces ?? 5)));
    const groundY = height - 56;
    const topY = 56;
    const availH = groundY - topY;
    const xStart = 66;
    const xEnd = width - 48;
    const spanW = xEnd - xStart;

    // Ground
    parts.push(`<line x1="42" y1="${groundY}" x2="${width - 36}" y2="${groundY}" stroke="#475569" stroke-width="2.2"/>`);

    // Initial drop from h0
    const firstDropW = spanW * 0.14;
    let curX = xStart;
    parts.push(`<circle cx="${fmtNum(curX)}" cy="${fmtNum(topY)}" r="7" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/>`);
    parts.push(`<path d="M ${fmtNum(curX)} ${fmtNum(topY)} Q ${fmtNum(curX + firstDropW * 0.45)} ${fmtNum(topY)} ${fmtNum(curX + firstDropW)} ${fmtNum(groundY)}" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="5,3"/>`);
    parts.push(drawDimensionLine(curX, groundY, curX, topY, String(p.h0Label || `h₀ = ${fmtNum(h0)}${p.unit ? ' ' + p.unit : ' m'}`), -24, '#dc2626'));
    curX += firstDropW;

    const remW = xEnd - curX;
    let totalWeight = 0;
    for (let k = 1; k <= bounces; k++) totalWeight += Math.pow(Math.sqrt(q), k - 1);

    let curH = h0;
    for (let k = 1; k <= bounces; k++) {
      curH *= q;
      const segW = (remW * Math.pow(Math.sqrt(q), k - 1)) / totalWeight;
      const peakY = groundY - (curH / h0) * availH;
      const midX = curX + segW / 2;
      const nextX = curX + segW;
      // True quadratic Bezier control point for exact parabola height: ctrlY = 2*peakY - groundY
      const ctrlY = 2 * peakY - groundY;
      parts.push(`<path d="M ${fmtNum(curX)} ${fmtNum(groundY)} Q ${fmtNum(midX)} ${fmtNum(ctrlY)} ${fmtNum(nextX)} ${fmtNum(groundY)}" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>`);
      parts.push(`<line x1="${fmtNum(midX)}" y1="${fmtNum(peakY)}" x2="${fmtNum(midX)}" y2="${fmtNum(groundY)}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3,3"/>`);
      parts.push(`<circle cx="${fmtNum(midX)}" cy="${fmtNum(peakY)}" r="4.5" fill="#f97316" stroke="#ffffff" stroke-width="1.2"/>`);
      if (k <= 3) {
        parts.push(`<text x="${fmtNum(midX)}" y="${fmtNum(peakY - 10)}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">h${k} = ${fmtNum(curH, 2)}</text>`);
      }
      curX = nextX;
    }

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  if (subtype === 'seats') {
    const u1 = Math.max(1, Number(p.u1 ?? 15));
    const d = Number(p.d ?? 3);
    const totalRows = Math.max(3, Number(p.n ?? 10));
    const showRows = Math.min(5, totalRows);
    const cx = width / 2;
    const stageY = height - 42;

    // Stage block
    parts.push(`<rect x="${cx - 70}" y="${stageY - 22}" width="140" height="24" rx="6" fill="#0f172a"/>`);
    parts.push(`<text x="${cx}" y="${stageY - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">SÂN KHẤU</text>`);

    for (let i = 0; i < showRows; i++) {
      const r = 68 + i * 32;
      const rowNum = i < showRows - 1 || totalRows <= 5 ? i + 1 : totalRows;
      const seatsCount = u1 + (rowNum - 1) * d;
      const startAngle = -Math.PI * 0.82;
      const endAngle = -Math.PI * 0.18;
      const sx = cx + r * Math.cos(startAngle);
      const sy = stageY + r * Math.sin(startAngle);
      const ex = cx + r * Math.cos(endAngle);
      const ey = stageY + r * Math.sin(endAngle);
      const isLast = i === showRows - 1 && totalRows > 5;

      parts.push(`<path d="M ${fmtNum(sx)} ${fmtNum(sy)} A ${r} ${r} 0 0 1 ${fmtNum(ex)} ${fmtNum(ey)}" fill="none" stroke="${isLast ? '#059669' : '#2563eb'}" stroke-width="5" stroke-linecap="round"${isLast ? ' stroke-dasharray="8,5"' : ''}/>`);
      parts.push(`<text x="${fmtNum(ex + 10)}" y="${fmtNum(ey + 4)}" font-size="11.5" font-weight="700" fill="#1e293b">Hàng ${rowNum}: ${fmtNum(seatsCount)} ghế</text>`);
    }

    return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
  }

  // Default: proportional bar/step chart for u_1, u_2, ..., u_k
  const values: number[] = Array.isArray(p.values) && p.values.length > 0
    ? p.values.map((v: any) => Number(v)).filter((v: number) => Number.isFinite(v))
    : [10, 14, 18, 22, 26];
  const labels: string[] = Array.isArray(p.labels) && p.labels.length === values.length
    ? p.labels.map(String)
    : values.map((_, idx) => `u${idx + 1}`);

  const padL = 56;
  const padR = 32;
  const padT = 48;
  const padB = 54;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(...values, 1) * 1.15;

  // Axes & grid
  for (let i = 0; i <= 4; i++) {
    const v = (maxVal * i) / 4;
    const py = padT + plotH - (v / maxVal) * plotH;
    parts.push(`<line x1="${padL}" y1="${fmtNum(py)}" x2="${padL + plotW}" y2="${fmtNum(py)}" stroke="#e2e8f0" stroke-width="1"/>`);
    parts.push(`<text x="${padL - 8}" y="${fmtNum(py + 4)}" text-anchor="end" font-size="10.5" fill="#475569">${fmtNum(v, 1)}</text>`);
  }
  parts.push(`<line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW + 8}" y2="${padT + plotH}" stroke="#1e293b" stroke-width="1.6"/>`);
  parts.push(`<line x1="${padL}" y1="${padT + plotH}" x2="${padL}" y2="${padT - 8}" stroke="#1e293b" stroke-width="1.6"/>`);

  const slotW = plotW / values.length;
  const barW = Math.min(46, slotW * 0.62);
  values.forEach((v, idx) => {
    const bh = Math.max(2, (Math.max(0, v) / maxVal) * plotH);
    const bx = padL + idx * slotW + (slotW - barW) / 2;
    const by = padT + plotH - bh;
    parts.push(`<rect x="${fmtNum(bx)}" y="${fmtNum(by)}" width="${fmtNum(barW)}" height="${fmtNum(bh)}" rx="4" fill="#3b82f6" fill-opacity="0.82" stroke="#1d4ed8" stroke-width="1.2"/>`);
    parts.push(`<text x="${fmtNum(bx + barW / 2)}" y="${fmtNum(by - 6)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e3a8a">${fmtNum(v, 1)}</text>`);
    parts.push(`<text x="${fmtNum(bx + barW / 2)}" y="${fmtNum(padT + plotH + 17)}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">${escapeXml(labels[idx] || '')}</text>`);
  });

  if (p.yLabel) {
    parts.push(`<text x="${padL + 6}" y="${padT - 12}" font-size="11" font-weight="700" fill="#475569">${escapeXml(String(p.yLabel))}</text>`);
  }

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 6. VECTOR PHYSICS (Force equilibrium, Boat/River, Airplane/Wind, Resultant)
// ============================================================================
function renderVectorPhysics(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const width = 520;
  const height = 300;
  const rawVecs: Array<{ label: string; magnitude: number; angleDeg: number; color?: string }> =
    Array.isArray(p.vectors) && p.vectors.length > 0
      ? p.vectors
      : [
          { label: 'F₁', magnitude: 40, angleDeg: 0, color: '#1d4ed8' },
          { label: 'F₂', magnitude: 30, angleDeg: 60, color: '#059669' }
        ];

  const vecs = rawVecs.map((v, i) => {
    const mag = Math.max(0.1, Number(v.magnitude ?? 10));
    const ang = Number(v.angleDeg ?? i * 60);
    const rad = (ang * Math.PI) / 180;
    return {
      label: String(v.label || `v${i + 1}`),
      mag,
      ang,
      dx: mag * Math.cos(rad),
      dy: mag * Math.sin(rad),
      color: v.color || (i === 0 ? '#1d4ed8' : i === 1 ? '#059669' : '#7c3aed')
    };
  });

  const showResultant = p.showResultant !== false && vecs.length >= 2;
  const sumDx = vecs.reduce((s, v) => s + v.dx, 0);
  const sumDy = vecs.reduce((s, v) => s + v.dy, 0);
  const sumMag = Math.hypot(sumDx, sumDy);

  const allX = [0, ...vecs.map((v) => v.dx), ...(showResultant ? [sumDx] : [])];
  const allY = [0, ...vecs.map((v) => v.dy), ...(showResultant ? [sumDy] : [])];
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);

  const padL = 70;
  const padR = 70;
  const padT = 50;
  const padB = 52;
  const scale = Math.min(
    (width - padL - padR) / Math.max(maxX - minX, 1),
    (height - padT - padB) / Math.max(maxY - minY, 1)
  );
  const drawW = (maxX - minX) * scale;
  const drawH = (maxY - minY) * scale;
  const ox = (width - drawW) / 2 - minX * scale;
  const oy = padT + (height - padT - padB - drawH) / 2 + maxY * scale;

  const parts: string[] = [];

  // Reference horizontal dashed axis through O
  parts.push(`<line x1="${fmtNum(ox - 24)}" y1="${fmtNum(oy)}" x2="${fmtNum(ox + drawW + 24)}" y2="${fmtNum(oy)}" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4,3"/>`);

  // Parallelogram dashed completion if 2 vectors + resultant
  if (showResultant && vecs.length === 2) {
    const x1 = ox + vecs[0].dx * scale;
    const y1 = oy - vecs[0].dy * scale;
    const x2 = ox + vecs[1].dx * scale;
    const y2 = oy - vecs[1].dy * scale;
    const rx = ox + sumDx * scale;
    const ry = oy - sumDy * scale;
    parts.push(`<line x1="${fmtNum(x1)}" y1="${fmtNum(y1)}" x2="${fmtNum(rx)}" y2="${fmtNum(ry)}" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5,3"/>`);
    parts.push(`<line x1="${fmtNum(x2)}" y1="${fmtNum(y2)}" x2="${fmtNum(rx)}" y2="${fmtNum(ry)}" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5,3"/>`);
    const angleBetween = Math.abs(vecs[1].ang - vecs[0].ang);
    if (angleBetween > 5 && angleBetween < 175) {
      parts.push(drawAngleArc(ox, oy, x1, y1, x2, y2, `${fmtNum(angleBetween, 1)}°`, 34, '#d97706'));
    }
  }

  // Draw vectors
  vecs.forEach((v, idx) => {
    const ex = ox + v.dx * scale;
    const ey = oy - v.dy * scale;
    const marker = idx === 0 ? 'url(#rw-arrow-blue)' : idx === 1 ? 'url(#rw-arrow-emerald)' : 'url(#rw-arrow)';
    parts.push(`<line x1="${fmtNum(ox)}" y1="${fmtNum(oy)}" x2="${fmtNum(ex)}" y2="${fmtNum(ey)}" stroke="${v.color}" stroke-width="2.6" marker-end="${marker}"/>`);
    const lx = ex + (v.dx >= 0 ? 12 : -12);
    const ly = ey + (v.dy >= 0 ? -8 : 16);
    parts.push(`<text x="${fmtNum(lx)}" y="${fmtNum(ly)}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${v.color}">${escapeXml(v.label)}</text>`);
  });

  // Resultant vector
  if (showResultant && sumMag > 1e-4) {
    const rx = ox + sumDx * scale;
    const ry = oy - sumDy * scale;
    parts.push(`<line x1="${fmtNum(ox)}" y1="${fmtNum(oy)}" x2="${fmtNum(rx)}" y2="${fmtNum(ry)}" stroke="#dc2626" stroke-width="2.8" marker-end="url(#rw-arrow-red)"/>`);
    parts.push(`<text x="${fmtNum(rx + 14)}" y="${fmtNum(ry - 6)}" font-size="12.5" font-weight="700" fill="#dc2626">${escapeXml(String(p.resultantLabel || 'F'))}</text>`);
  }

  parts.push(`<circle cx="${fmtNum(ox)}" cy="${fmtNum(oy)}" r="4" fill="#0f172a"/>`);
  parts.push(`<text x="${fmtNum(ox - 12)}" y="${fmtNum(oy + 16)}" font-size="12.5" font-weight="700" fill="#0f172a">O</text>`);

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 7. STATISTICS CHART (Histogram / Grouped Frequency Bar Chart)
// ============================================================================
function renderStatisticsChart(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const bins: Array<{ label: string; value: number }> = Array.isArray(p.bins) && p.bins.length > 0
    ? p.bins.map((b: any) => ({ label: String(b.label || ''), value: Number(b.value ?? b.freq ?? 0) }))
    : [
        { label: '[10; 20)', value: 5 },
        { label: '[20; 30)', value: 12 },
        { label: '[30; 40)', value: 18 },
        { label: '[40; 50)', value: 9 }
      ];

  const width = 540;
  const height = 290;
  const padL = 56;
  const padR = 32;
  const padT = 46;
  const padB = 56;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(...bins.map((b) => b.value), 1) * 1.18;

  const parts: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const v = (maxVal * i) / 4;
    const py = padT + plotH - (v / maxVal) * plotH;
    parts.push(`<line x1="${padL}" y1="${fmtNum(py)}" x2="${padL + plotW}" y2="${fmtNum(py)}" stroke="#e2e8f0" stroke-width="1"/>`);
    parts.push(`<text x="${padL - 8}" y="${fmtNum(py + 4)}" text-anchor="end" font-size="10.5" fill="#475569">${fmtNum(v, 1)}</text>`);
  }

  const barW = plotW / bins.length;
  bins.forEach((b, idx) => {
    const bh = Math.max(2, (Math.max(0, b.value) / maxVal) * plotH);
    const bx = padL + idx * barW + 2;
    const by = padT + plotH - bh;
    parts.push(`<rect x="${fmtNum(bx)}" y="${fmtNum(by)}" width="${fmtNum(Math.max(10, barW - 4))}" height="${fmtNum(bh)}" fill="#10b981" fill-opacity="0.78" stroke="#047857" stroke-width="1.3"/>`);
    parts.push(`<text x="${fmtNum(bx + (barW - 4) / 2)}" y="${fmtNum(by - 6)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#065f46">${fmtNum(b.value, 1)}</text>`);
    parts.push(`<text x="${fmtNum(bx + (barW - 4) / 2)}" y="${fmtNum(padT + plotH + 17)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">${escapeXml(b.label)}</text>`);
  });

  parts.push(`<line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW + 8}" y2="${padT + plotH}" stroke="#1e293b" stroke-width="1.6"/>`);
  parts.push(`<line x1="${padL}" y1="${padT + plotH}" x2="${padL}" y2="${padT - 8}" stroke="#1e293b" stroke-width="1.6"/>`);
  if (p.yLabel) parts.push(`<text x="${padL + 6}" y="${padT - 10}" font-size="11" font-weight="700" fill="#475569">${escapeXml(String(p.yLabel))}</text>`);
  if (p.xLabel) parts.push(`<text x="${padL + plotW / 2}" y="${height - 16}" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">${escapeXml(String(p.xLabel))}</text>`);

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// 8. PROBABILITY TREE (Conditional probability, Bayes, Real-world multi-stage events)
// ============================================================================
function renderProbabilityTree(spec: RealWorldFigureSpec): string {
  const p = { ...spec, ...(spec.params || {}) };
  const branches: Array<{
    label: string;
    prob: string;
    children?: Array<{ label: string; prob: string }>;
  }> = Array.isArray(p.branches) && p.branches.length > 0
    ? p.branches
    : [
        {
          label: 'A',
          prob: '0,6',
          children: [
            { label: 'B', prob: '0,8' },
            { label: 'B̄', prob: '0,2' }
          ]
        },
        {
          label: 'Ā',
          prob: '0,4',
          children: [
            { label: 'B', prob: '0,3' },
            { label: 'B̄', prob: '0,7' }
          ]
        }
      ];

  const width = 540;
  const totalLeaves = branches.reduce((s, b) => s + Math.max(1, (b.children || []).length), 0);
  const height = Math.max(250, 76 + totalLeaves * 46);
  const rootX = 56;
  const midX = 225;
  const leafX = 410;
  const padT = 50;
  const padB = 34;
  const usableH = height - padT - padB;

  const parts: string[] = [];
  const leafStep = usableH / Math.max(totalLeaves, 1);
  let leafIdx = 0;

  const rootY = padT + usableH / 2;

  for (const b of branches) {
    const kids = Array.isArray(b.children) && b.children.length > 0 ? b.children : [];
    const startIdx = leafIdx;
    const count = Math.max(1, kids.length);
    const midY = padT + (startIdx + (count - 1) / 2 + 0.5) * leafStep;

    // Root -> Level 1 branch
    parts.push(`<line x1="${rootX}" y1="${fmtNum(rootY)}" x2="${midX - 24}" y2="${fmtNum(midY)}" stroke="#1d4ed8" stroke-width="1.9"/>`);
    const p1x = (rootX + midX - 24) / 2;
    const p1y = (rootY + midY) / 2 - 7;
    parts.push(`<rect x="${fmtNum(p1x - 24)}" y="${fmtNum(p1y - 10)}" width="48" height="17" rx="4" fill="#eff6ff" stroke="#bfdbfe" stroke-width="0.8"/>`);
    parts.push(`<text x="${fmtNum(p1x)}" y="${fmtNum(p1y + 2)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e40af">${escapeXml(String(b.prob || ''))}</text>`);

    // Level 1 node
    parts.push(`<rect x="${midX - 24}" y="${fmtNum(midY - 14)}" width="62" height="28" rx="7" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.6"/>`);
    parts.push(`<text x="${midX + 7}" y="${fmtNum(midY + 4)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">${escapeXml(String(b.label || ''))}</text>`);

    if (kids.length === 0) {
      leafIdx += 1;
    } else {
      for (const kid of kids) {
        const ky = padT + (leafIdx + 0.5) * leafStep;
        parts.push(`<line x1="${midX + 38}" y1="${fmtNum(midY)}" x2="${leafX - 20}" y2="${fmtNum(ky)}" stroke="#059669" stroke-width="1.8"/>`);
        const p2x = (midX + 38 + leafX - 20) / 2;
        const p2y = (midY + ky) / 2 - 6;
        parts.push(`<rect x="${fmtNum(p2x - 24)}" y="${fmtNum(p2y - 10)}" width="48" height="17" rx="4" fill="#ecfdf5" stroke="#a7f3d0" stroke-width="0.8"/>`);
        parts.push(`<text x="${fmtNum(p2x)}" y="${fmtNum(p2y + 2)}" text-anchor="middle" font-size="11" font-weight="700" fill="#065f46">${escapeXml(String(kid.prob || ''))}</text>`);

        parts.push(`<rect x="${leafX - 20}" y="${fmtNum(ky - 13)}" width="98" height="26" rx="7" fill="#f8fafc" stroke="#059669" stroke-width="1.5"/>`);
        parts.push(`<text x="${leafX + 29}" y="${fmtNum(ky + 4)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0f172a">${escapeXml(String(kid.label || ''))}</text>`);
        leafIdx += 1;
      }
    }
  }

  // Root circle
  parts.push(`<circle cx="${rootX}" cy="${fmtNum(rootY)}" r="7" fill="#0f172a"/>`);

  return wrapSvgContainer(width, height, parts.join('\n'), spec.title, spec.caption);
}

// ============================================================================
// CONTEXT-AWARE 3D SPATIAL GEOMETRY RECONCILER & VALIDATOR
// Guarantees 100% mathematical fidelity between question text and 3D figure:
// - Rejects misplaced solid_3d tags on non-3D / abstract theory questions
// - Detects exact base shape (trapezoid AD||BC AD=2BC, parallelogram, SA⊥base, regular, tetrahedron, prism, box)
// - Extracts derived points (midpoints M,N; centroids G; ratio points K; center O) & target segments (MN, MG...)
// - Purges hallucinated/copy-pasted numeric dimensions (e.g. fake "6 cm", "h = 8 cm")
// ============================================================================
const SOLID_3D_CONTEXT_CUE_RE =
  /(?:hình\s*chóp|khối\s*chóp|tứ\s*diện|lăng\s*trụ|hình\s*hộp|lập\s*phương|hình\s*nón|khối\s*nón|nón\s*cụt|hình\s*trụ|khối\s*trụ|mặt\s*cầu|khối\s*cầu|hình\s*cầu|bát\s*diện|đa\s*diện|oxyz|[A-Z]\.[A-Z]{3,4}\b|[A-Z]{3,4}\.[A-Z]'[A-Z]'[A-Z]'|cắt\s*(?:bốn|4)\s*góc|hộp\s*không\s*nắp|thùng|bể\s*nước|bể\s*cá|mái\s*nhà|lều\s*trại|kim\s*tự\s*tháp|hình\s*khối)/i;

function normalizeMathTextFor3DParser(raw: string): string {
  return String(raw || '')
    .replace(/\[REALWORLD_FIG\s*:[\s\S]*?\]/gi, ' ')
    .replace(/<svg-wrapper[\s\S]*?<\/svg-wrapper>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, '√$1')
    .replace(/\\parallel|\/\/|\u2225/g, ' || ')
    .replace(/\\perp|\u22a5/g, ' ⊥ ')
    .replace(/\\triangle|\\Delta|\u25b3/g, ' tam giác ')
    .replace(/\\cap|\u2229/g, ' ∩ ')
    .replace(/\\text\s*\{([^{}]+)\}/g, ' $1 ')
    .replace(/\\mathrm\s*\{([^{}]+)\}/g, ' $1 ')
    .replace(/\\left|\\right|\\cdot|\\times/g, ' ')
    .replace(/\$+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractQuestionContextAroundIndex(fullText: string, markerIndex: number): string {
  // Find nearest preceding question start (Câu N / Bài N) and nearest following question start
  const headerRe = /(?:^|\n)\s*(?:#{1,3}\s*|\*{0,2})(?:Câu|Bài)\s*\d+[\s:.)]/gi;
  let start = 0;
  let end = fullText.length;
  let m: RegExpExecArray | null;
  while ((m = headerRe.exec(fullText)) !== null) {
    if (m.index <= markerIndex) {
      start = m.index;
    } else {
      end = m.index;
      break;
    }
  }
  return fullText.slice(start, end);
}

export function reconcileSolid3DSpecWithQuestionContext(
  spec: RealWorldFigureSpec,
  questionContext?: string
): RealWorldFigureSpec | null {
  if (!spec || typeof spec !== 'object') return null;
  const type = String(spec.type || '').toLowerCase().trim();
  const cleanQ = normalizeMathTextFor3DParser(questionContext || '');

  // Cross-type relevance guard for non-3D figure specs when question context is available
  if (type !== 'solid_3d' && type !== '3d' && type !== 'solid') {
    if (cleanQ.length >= 25) {
      const isPure3DPoly =
        /(?:hình\s*chóp|khối\s*chóp|tứ\s*diện|lăng\s*trụ|hình\s*hộp|lập\s*phương)\s+[A-Z]/i.test(cleanQ) &&
        !/(?:đồ\s*thị|parabol|hệ\s*trục\s*Oxy|tiệm\s*cận|hàm\s*số\s*y\s*=|diện\s*tích\s*hình\s*phẳng)/i.test(cleanQ);
      if ((type === 'function_plot' || type === 'parabola' || type === 'graph' || type === 'curve') && isPure3DPoly) {
        return null;
      }
      if (
        (type === 'triangle_survey' || type === 'triangle' || type === 'survey') &&
        !/(?:tam\s*giác|góc|chiều\s*cao|khoảng\s*cách|tháp|cột|tòa\s*nhà|ngọn\s*hải\s*đăng|giác\s*kế|đo\s*đạc|tàu|máy\s*bay|cầu|đỉnh|chân)/i.test(cleanQ)
      ) {
        return null;
      }
      if (
        (type === 'probability_tree' || type === 'probability' || type === 'tree') &&
        !/(?:xác\s*suất|biến\s*cố|rút|bốc|gieo|tung|ngẫu\s*nhiên|Bayes|P\()/i.test(cleanQ)
      ) {
        return null;
      }
      if (
        (type === 'statistics_chart' || type === 'statistics' || type === 'histogram') &&
        !/(?:biểu\s*đồ|tần\s*số|mẫu\s*số\s*liệu|thống\s*kê|trung\s*bình|trung\s*vị|tứ\s*phân\s*vị|phương\s*sai|doanh\s*thu|sản\s*lượng|ghép\s*nhóm)/i.test(cleanQ)
      ) {
        return null;
      }
      if (
        (type === 'vector_physics' || type === 'vector' || type === 'vectors') &&
        !/(?:vectơ|lực|vận\s*tốc|dòng\s*chảy|hợp\s*lực|kéo|tác\s*dụng|chuyển\s*động|tọa\s*độ)/i.test(cleanQ)
      ) {
        return null;
      }
    }
    return spec;
  }

  if (cleanQ.length < 20) {
    return spec;
  }

  // 1. Guard against misplaced 3D figures on unrelated or pure theory questions
  if (!SOLID_3D_CONTEXT_CUE_RE.test(cleanQ)) {
    return null;
  }

  const p: Record<string, any> = { ...(spec.params || {}) };
  // Merge any flat properties into p so we inspect one unified parameter object
  for (const [k, v] of Object.entries(spec)) {
    if (k !== 'type' && k !== 'title' && k !== 'caption' && k !== 'params' && p[k] === undefined) {
      p[k] = v;
    }
  }

  const rawShape = String(p.shape || p.solid || '').toLowerCase().trim();
  if (rawShape && !p.shape) p.shape = rawShape;
  if (p.r === undefined && p.radius !== undefined) p.r = p.radius;
  if (p.h === undefined && p.height !== undefined) p.h = p.height;

  // Keep explicit custom_3d intact unless totally contradicted
  if (rawShape === 'custom_3d' && p.vertices && Array.isArray(p.faces) && p.faces.length >= 4) {
    return spec;
  }

  const hasExactNumInQ = (val: any): boolean => {
    if (val === undefined || val === null || val === '') return false;
    const n = Number(val);
    if (!Number.isFinite(n)) return false;
    const s1 = String(n);
    const s2 = s1.replace('.', ',');
    const escaped = s1.replace('.', '[.,]');
    return new RegExp(`(?:^|[^0-9])${escaped}(?:$|[^0-9])`).test(cleanQ) || cleanQ.includes(s2);
  };

  if (
    rawShape === 'open_box_cut' ||
    (rawShape === 'cone' && /nón/i.test(cleanQ)) ||
    (rawShape === 'frustum' && /cụt|chậu|xô|ly|cốc|thùng/i.test(cleanQ)) ||
    (rawShape === 'cylinder' && /trụ|bể\s*tròn|lon|ống|thùng/i.test(cleanQ)) ||
    (rawShape === 'sphere' && /cầu|bóng/i.test(cleanQ))
  ) {
    // Reconcile curved-solid / open-box dimensions so hallucinated example numbers never appear on the diagram
    const unitRaw = cleanQ.match(/\d(?:[.,]\d+)?\s*(?:\\text\{\s*)?(cm|mm|dm|km|m)(?=\s*\}|\s|[^a-zA-ZÀ-ỹ]|$)/i)?.[1];
    const unitInQ = unitRaw ? unitRaw.toLowerCase() : undefined;
    if (p.unit && (!unitInQ || unitInQ !== String(p.unit).toLowerCase())) {
      p.unit = unitInQ || '';
    }
    if (rawShape === 'cone' || rawShape === 'cylinder' || rawShape === 'sphere') {
      const rMatch = cleanQ.match(/(?:bán\s*kính(?:\s*đáy)?\s*(?:bằng|=|là)?\s*(?:[rR]\s*=\s*)?|\b[rR]\s*=\s*)(\d+(?:[.,]\d+)?)/i);
      const hMatch = cleanQ.match(/(?:chiều\s*cao\s*(?:bằng|=|là)?\s*(?:h\s*=\s*)?|\bh\s*=\s*)(\d+(?:[.,]\d+)?)/i);
      if (rMatch) {
        const rv = parseFloat(rMatch[1].replace(',', '.'));
        if (Number.isFinite(rv) && rv > 0) {
          p.r = rv;
          p.rLabel = `r = ${rMatch[1]}${unitInQ ? ` ${unitInQ}` : ''}`;
        }
      } else if (p.r !== undefined && !hasExactNumInQ(p.r) && p.rLabel && /\d/.test(String(p.rLabel))) {
        p.rLabel = 'r';
      }
      if (hMatch && rawShape !== 'sphere') {
        const hv = parseFloat(hMatch[1].replace(',', '.'));
        if (Number.isFinite(hv) && hv > 0) {
          p.h = hv;
          p.hLabel = `h = ${hMatch[1]}${unitInQ ? ` ${unitInQ}` : ''}`;
        }
      } else if (p.h !== undefined && !hasExactNumInQ(p.h) && p.hLabel && /\d/.test(String(p.hLabel))) {
        p.hLabel = 'h';
      }
    }
    return { ...spec, params: p };
  }

  // 2. Detect EXACT polyhedron solid type & vertices from question text
  let detectedShape = rawShape;
  let labels: string[] = Array.isArray(p.labels) ? p.labels.map(String) : [];
  let polyEdges = new Set<string>();
  const addPolyEdge = (u: string, v: string) => {
    polyEdges.add(u < v ? `${u}__${v}` : `${v}__${u}`);
  };

  const quadPyrMatch = cleanQ.match(
    /(?:hình|khối)\s*chóp(?:\s+(?:tứ\s*giác(?:\s+đều)?|đều))?\s+([A-Z])\s*\.\s*([A-Z])\s*([A-Z])\s*([A-Z])\s*([A-Z])\b/
  );
  const triPyrMatch = !quadPyrMatch
    ? cleanQ.match(
        /(?:hình|khối)\s*chóp(?:\s+(?:tam\s*giác(?:\s+đều)?|đều))?\s+([A-Z])\s*\.\s*([A-Z])\s*([A-Z])\s*([A-Z])\b/
      )
    : null;
  const tetraMatch = !quadPyrMatch && !triPyrMatch
    ? cleanQ.match(/tứ\s*diện(?:\s+đều)?\s+([A-Z])\s*([A-Z])\s*([A-Z])\s*([A-Z])\b/)
    : null;
  const triPrismMatch = cleanQ.match(
    /lăng\s*trụ(?:\s+(?:đứng|đều|tam\s*giác(?:\s+(?:đứng|đều))?))?\s+([A-Z])([A-Z])([A-Z])\s*\.\s*([A-Z]'?)([A-Z]'?)([A-Z]'?)/
  );
  const boxMatch = cleanQ.match(
    /(?:hình\s*lập\s*phương|hình\s*hộp(?:\s*chữ\s*nhật)?)\s+([A-Z])([A-Z])([A-Z])([A-Z])\s*\.\s*([A-Z]'?)([A-Z]'?)([A-Z]'?)([A-Z]'?)/
  );

  let titleHint = spec.title || '';

  if (quadPyrMatch) {
    const [, vS, vA, vB, vC, vD] = quadPyrMatch;
    labels = [vS, vA, vB, vC, vD];
    [
      [vA, vB], [vB, vC], [vC, vD], [vD, vA],
      [vS, vA], [vS, vB], [vS, vC], [vS, vD],
    ].forEach(([u, v]) => addPolyEdge(u, v));

    const isTrapezoid = /hình\s*thang/i.test(cleanQ);
    const isRegularQuadPyr =
      /chóp\s*tứ\s*giác\s*đều/i.test(cleanQ) ||
      new RegExp(`\\b${vS}O\\s*(?:⊥|vuông\\s*góc\\s*với\\s*(?:mặt\\s*phẳng\\s*)?(?:đáy|\\(${vA}${vB}${vC}${vD}\\)))`, 'i').test(cleanQ);
    const isSaPerp = new RegExp(
      `\\b${vS}${vA}\\s*(?:⊥|vuông\\s*góc\\s*với\\s*(?:mặt\\s*phẳng\\s*)?(?:đáy|\\(${vA}${vB}${vC}${vD}\\)))`,
      'i'
    ).test(cleanQ);

    if (isTrapezoid) {
      detectedShape = 'pyramid_trapezoid';
      p.baseType = 'trapezoid';
      p.showAltitude = false;

      // Detect parallel bases & exact ratio (e.g. AD || BC, AD = 2BC, đáy lớn AD, AB = 2CD...)
      let longBase = `${vA}${vD}`;
      let shortBase = `${vB}${vC}`;
      let baseRatio = 2;

      const ratioRe = new RegExp(
        `\\b([${vA}${vB}${vC}${vD}]{2})\\s*=\\s*(\\d+(?:[.,]\\d+)?)\\s*([${vA}${vB}${vC}${vD}]{2})\\b`
      );
      const rm = cleanQ.match(ratioRe);
      if (rm) {
        const val = parseFloat(rm[2].replace(',', '.'));
        if (val > 1.05 && val <= 4) {
          longBase = rm[1];
          shortBase = rm[3];
          baseRatio = val;
        }
      } else {
        const bigBaseMatch = cleanQ.match(new RegExp(`đáy\\s*lớn\\s*([${vA}${vB}${vC}${vD}]{2})\\b`, 'i'));
        if (bigBaseMatch) {
          longBase = bigBaseMatch[1];
        } else {
          const parMatch = cleanQ.match(
            new RegExp(`\\b([${vA}${vB}${vC}${vD}]{2})\\s*(?:\\|\\||song\\s*song\\s*với)\\s*([${vA}${vB}${vC}${vD}]{2})\\b`, 'i')
          );
          if (parMatch) {
            longBase = parMatch[1];
            shortBase = parMatch[2];
          }
        }
      }
      p.parallelBases = [longBase, shortBase];
      p.baseRatio = baseRatio;
      titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD} (đáy hình thang)`;
    } else if (isSaPerp) {
      detectedShape = 'pyramid_sa';
      titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD} (${vS}${vA} ⊥ (${vA}${vB}${vC}${vD}))`;
    } else if (isRegularQuadPyr) {
      detectedShape = 'pyramid';
      p.showAltitude = true;
      p.showDiagonals = true;
      titleHint = `Hình chóp tứ giác đều ${vS}.${vA}${vB}${vC}${vD}`;
    } else {
      detectedShape = 'pyramid_general';
      p.showAltitude = false;
      if (/hình\s*bình\s*hành/i.test(cleanQ)) {
        p.baseType = 'parallelogram';
        titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD} (đáy hình bình hành)`;
      } else if (/hình\s*chữ\s*nhật/i.test(cleanQ)) {
        p.baseType = 'rectangle';
        titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD} (đáy hình chữ nhật)`;
      } else if (/hình\s*vuông/i.test(cleanQ)) {
        p.baseType = 'square';
        titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD} (đáy hình vuông)`;
      } else if (/hình\s*thoi/i.test(cleanQ)) {
        p.baseType = 'rhombus';
        titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD} (đáy hình thoi)`;
      } else {
        p.baseType = 'quad';
        titleHint = `Hình chóp ${vS}.${vA}${vB}${vC}${vD}`;
      }
    }

    // Detect center O / diagonal intersection if mentioned in question
    const centerMatch =
      cleanQ.match(/tâm\s+([A-Z])\b/i) ||
      cleanQ.match(/giao\s*điểm\s+([A-Z])\s+của\s+(?:hai\s+đường\s+chéo|[A-Z]{2}\s+và\s+[A-Z]{2})/i) ||
      cleanQ.match(/\b([A-Z])\s*=\s*[A-Z]{2}\s*∩\s*[A-Z]{2}/);
    if (centerMatch) {
      p.showDiagonals = true;
      p.centerLabel = centerMatch[1].toUpperCase();
    } else if (!isRegularQuadPyr) {
      p.showDiagonals = Boolean(p.showDiagonals && /đường\s*chéo|tâm/i.test(cleanQ));
    }
  } else if (triPyrMatch || tetraMatch) {
    const m = triPyrMatch || tetraMatch!;
    const [, vS, vA, vB, vC] = m;
    labels = [vS, vA, vB, vC];
    [[vA, vB], [vB, vC], [vC, vA], [vS, vA], [vS, vB], [vS, vC]].forEach(([u, v]) => addPolyEdge(u, v));

    const isSaPerp = new RegExp(
      `\\b${vS}${vA}\\s*(?:⊥|vuông\\s*góc\\s*với\\s*(?:mặt\\s*phẳng\\s*)?(?:đáy|\\(${vA}${vB}${vC}\\)))`,
      'i'
    ).test(cleanQ);
    const isRegularTri =
      /(?:chóp\s*tam\s*giác\s*đều|tứ\s*diện\s*đều)/i.test(cleanQ) ||
      new RegExp(`\\b${vS}[HG]\\s*(?:⊥|vuông\\s*góc)`, 'i').test(cleanQ);

    if (isSaPerp) {
      detectedShape = 'pyramid_tri_sa';
      titleHint = `Hình chóp ${vS}.${vA}${vB}${vC} (${vS}${vA} ⊥ (${vA}${vB}${vC}))`;
    } else if (isRegularTri) {
      detectedShape = 'pyramid_tri';
      p.showAltitude = true;
      titleHint = tetraMatch ? `Tứ diện đều ${vS}${vA}${vB}${vC}` : `Hình chóp tam giác đều ${vS}.${vA}${vB}${vC}`;
    } else {
      detectedShape = 'tetrahedron';
      p.showAltitude = false;
      titleHint = tetraMatch ? `Tứ diện ${vS}${vA}${vB}${vC}` : `Hình chóp ${vS}.${vA}${vB}${vC}`;
    }
  } else if (triPrismMatch) {
    const [, a1, b1, c1, a2, b2, c2] = triPrismMatch;
    detectedShape = 'prism_tri';
    labels = [a1, b1, c1, a2, b2, c2];
    [
      [a1, b1], [b1, c1], [c1, a1],
      [a2, b2], [b2, c2], [c2, a2],
      [a1, a2], [b1, b2], [c1, c2],
    ].forEach(([u, v]) => addPolyEdge(u, v));
    titleHint = `Lăng trụ ${a1}${b1}${c1}.${a2}${b2}${c2}`;
  } else if (boxMatch) {
    const [, a1, b1, c1, d1, a2, b2, c2, d2] = boxMatch;
    detectedShape = /lập\s*phương/i.test(cleanQ) ? 'cube' : 'box';
    labels = [a1, b1, c1, d1, a2, b2, c2, d2];
    [
      [a1, b1], [b1, c1], [c1, d1], [d1, a1],
      [a2, b2], [b2, c2], [c2, d2], [d2, a2],
      [a1, a2], [b1, b2], [c1, c2], [d1, d2],
    ].forEach(([u, v]) => addPolyEdge(u, v));
    titleHint = /lập\s*phương/i.test(cleanQ)
      ? `Hình lập phương ${a1}${b1}${c1}${d1}.${a2}${b2}${c2}${d2}`
      : `Hình hộp ${a1}${b1}${c1}${d1}.${a2}${b2}${c2}${d2}`;
  }

  p.shape = detectedShape || rawShape;
  if (labels.length > 0) {
    p.labels = labels;
  }

  // 3. Extract derived geometric points (midpoints, centroids, ratio points) from question text
  const knownPoints = new Set<string>(labels);
  if (p.showDiagonals && p.centerLabel) knownPoints.add(String(p.centerLabel));

  const existingExtraPts: any[] = Array.isArray(p.extraPoints) ? [...p.extraPoints] : [];
  const addedNames = new Set<string>(existingExtraPts.map((ep) => String(ep?.name || '')));
  const derivedNames: string[] = existingExtraPts.map((ep) => String(ep?.name || '')).filter(Boolean);

  const registerDerivedPoint = (pt: any) => {
    if (!pt?.name || addedNames.has(pt.name) || knownPoints.has(pt.name)) return;
    existingExtraPts.push(pt);
    addedNames.add(pt.name);
    knownPoints.add(pt.name);
    derivedNames.push(pt.name);
  };

  // Helper to split a 2-vertex edge token like "SA" or "AA'" into [v1, v2]
  const splitEdgeToken = (tok: string): [string, string] | null => {
    const verts = Array.from(knownPoints).sort((x, y) => y.length - x.length);
    for (const v1 of verts) {
      if (tok.startsWith(v1)) {
        const rest = tok.slice(v1.length);
        if (knownPoints.has(rest) && rest !== v1) return [v1, rest];
      }
    }
    return null;
  };
  const splitTriToken = (tok: string): [string, string, string] | null => {
    const verts = Array.from(knownPoints).sort((x, y) => y.length - x.length);
    for (const v1 of verts) {
      if (!tok.startsWith(v1)) continue;
      const r1 = tok.slice(v1.length);
      for (const v2 of verts) {
        if (v2 === v1 || !r1.startsWith(v2)) continue;
        const r2 = r1.slice(v2.length);
        if (knownPoints.has(r2) && r2 !== v1 && r2 !== v2) return [v1, v2, r2];
      }
    }
    return null;
  };

  // 3a) Paired / triple midpoints: "M, N lần lượt là trung điểm của SA và SD"
  const multiMidRe =
    /\b([A-Z][0-9']?)\s*,\s*([A-Z][0-9']?)(?:\s*,\s*([A-Z][0-9']?))?\s+(?:lần\s*lượt\s+)?là\s+(?:các\s+)?trung\s*điểm\s+(?:của\s+)?(?:các\s+cạnh\s+|cạnh\s+|các\s+đoạn\s+thẳng\s+|đoạn\s+thẳng\s+)?([A-Z][A-Z']{1,3})\s*(?:,|và)\s*([A-Z][A-Z']{1,3})(?:\s*(?:,|và)\s*([A-Z][A-Z']{1,3}))?\b/gi;
  for (const mm of cleanQ.matchAll(multiMidRe)) {
    const pNames = [mm[1], mm[2], mm[3]].filter(Boolean);
    const eTokens = [mm[4], mm[5], mm[6]].filter(Boolean);
    const count = Math.min(pNames.length, eTokens.length);
    for (let i = 0; i < count; i++) {
      const pair = splitEdgeToken(eTokens[i]);
      if (pair) {
        registerDerivedPoint({ name: pNames[i], kind: 'midpoint', of: pair, showTicks: true });
      }
    }
  }

  // 3b) Single midpoint: "M là trung điểm của SA" / "M là trung điểm cạnh CD"
  const singleMidRe =
    /\b([A-Z][0-9']?)\s+là\s+trung\s*điểm\s+(?:của\s+)?(?:cạnh\s+|đoạn\s+thẳng\s+|đường\s+chéo\s+)?([A-Z][A-Z']{1,3})\b/gi;
  for (const sm of cleanQ.matchAll(singleMidRe)) {
    const pair = splitEdgeToken(sm[2]);
    if (pair) {
      registerDerivedPoint({ name: sm[1], kind: 'midpoint', of: pair, showTicks: true });
    }
  }

  // 3c) Paired centroids: "G1, G2 lần lượt là trọng tâm (các)? tam giác SAB và SCD"
  const multiCentroidRe =
    /\b([A-Z][0-9']?)\s*,\s*([A-Z][0-9']?)\s+(?:lần\s*lượt\s+)?là\s+trọng\s*tâm\s+(?:của\s+)?(?:các\s+)?(?:tam\s*giác\s+)?([A-Z]{3})\s*(?:,|và)\s*(?:tam\s*giác\s+)?([A-Z]{3})\b/gi;
  for (const mc of cleanQ.matchAll(multiCentroidRe)) {
    const tri1 = splitTriToken(mc[3]);
    const tri2 = splitTriToken(mc[4]);
    if (tri1) registerDerivedPoint({ name: mc[1], kind: 'centroid', of: tri1, showMedian: true });
    if (tri2) registerDerivedPoint({ name: mc[2], kind: 'centroid', of: tri2, showMedian: true });
  }

  // 3d) Single centroid: "G là trọng tâm tam giác SCD"
  const singleCentroidRe =
    /\b([A-Z][0-9']?)\s+là\s+trọng\s*tâm\s+(?:của\s+)?(?:tam\s*giác\s+)?([A-Z]{3})\b/gi;
  for (const sc of cleanQ.matchAll(singleCentroidRe)) {
    const tri = splitTriToken(sc[2]);
    if (tri) {
      registerDerivedPoint({ name: sc[1], kind: 'centroid', of: tri, showMedian: true });
    }
  }

  // 3e) Ratio point on an edge: "SM = 2/3 SA" or "SA = 3SM"
  const ratioFracRe = /\b([A-Z])([A-Z])\s*=\s*(\d+)\s*\/\s*(\d+)\s*([A-Z])([A-Z])\b/g;
  for (const rf of cleanQ.matchAll(ratioFracRe)) {
    const [, a1, b1, numS, denS, a2, b2] = rf;
    const t = Number(numS) / Number(denS);
    if (t > 0.05 && t < 0.95 && a1 === a2 && knownPoints.has(a2) && knownPoints.has(b2) && !knownPoints.has(b1)) {
      registerDerivedPoint({ name: b1, kind: 'lerp', of: [a2, b2], t });
    }
  }
  const ratioIntRe = /\b([A-Z])([A-Z])\s*=\s*(\d+)\s*([A-Z])([A-Z])\b/g;
  for (const ri of cleanQ.matchAll(ratioIntRe)) {
    const [, a1, b1, multS, a2, b2] = ri;
    const k = Number(multS);
    if (k >= 2 && k <= 6 && a1 === a2 && knownPoints.has(a1) && knownPoints.has(b1) && !knownPoints.has(b2)) {
      registerDerivedPoint({ name: b2, kind: 'lerp', of: [a1, b1], t: 1 / k });
    }
  }

  if (existingExtraPts.length > 0) {
    p.extraPoints = existingExtraPts;
  }

  // 4. Extract target segments involving derived points (MN, MG, (MNP)...)
  const existingSegs: any[] = Array.isArray(p.extraSegments) ? [...p.extraSegments] : [];
  const segKeys = new Set<string>(
    existingSegs.map((s) => {
      const a = String(s?.from || '');
      const b = String(s?.to || '');
      return a < b ? `${a}__${b}` : `${b}__${a}`;
    })
  );
  const addAutoSeg = (u: string, v: string, color = '#1d4ed8') => {
    if (!u || !v || u === v || !knownPoints.has(u) || !knownPoints.has(v)) return;
    const key = u < v ? `${u}__${v}` : `${v}__${u}`;
    if (polyEdges.has(key) || segKeys.has(key)) return;
    segKeys.add(key);
    existingSegs.push({ from: u, to: v, style: 'auto', color });
  };

  if (derivedNames.length > 0) {
    const derivedSet = new Set(derivedNames);
    // Match explicit line/segment references: "đường thẳng MN", "đoạn thẳng MG", "MG || (ABCD)", "MN song song"
    const segMentionRe =
      /(?:đường\s*thẳng|đoạn\s*thẳng|độ\s*dài|khoảng\s*cách[^.;]*?)\s+([A-Z][0-9']?)([A-Z][0-9']?)\b|\b([A-Z][0-9']?)([A-Z][0-9']?)\s*(?:\|\||song\s*song|⊥|vuông\s*góc)/gi;
    for (const sm of cleanQ.matchAll(segMentionRe)) {
      const u = sm[1] || sm[3];
      const v = sm[2] || sm[4];
      if (u && v && (derivedSet.has(u) || derivedSet.has(v)) && knownPoints.has(u) && knownPoints.has(v)) {
        addAutoSeg(u, v, '#1d4ed8');
      }
    }
    // Match 3-point planes containing derived points, e.g. "(MNP)" or "(MNG)"
    const planeRe = /\(([A-Z][0-9']?)([A-Z][0-9']?)([A-Z][0-9']?)\)/g;
    for (const pm of cleanQ.matchAll(planeRe)) {
      const [, u, v, w] = pm;
      if (
        (derivedSet.has(u) || derivedSet.has(v) || derivedSet.has(w)) &&
        knownPoints.has(u) && knownPoints.has(v) && knownPoints.has(w)
      ) {
        addAutoSeg(u, v, '#1d4ed8');
        addAutoSeg(v, w, '#1d4ed8');
        addAutoSeg(w, u, '#1d4ed8');
      }
    }
    // Fallback: if exactly 2 derived points exist and no segment was drawn yet, connect them!
    if (existingSegs.length === 0 && derivedNames.length === 2) {
      addAutoSeg(derivedNames[0], derivedNames[1], '#1d4ed8');
    }
  }

  if (existingSegs.length > 0) {
    p.extraSegments = existingSegs;
  }

  // 5. Purge hallucinated / copy-pasted dimensions (e.g. fake "a":6, "h":8, "unit":"cm")
  // Keep numeric dimensions ONLY if the numbers actually appear in the question text!
  const hasNumInQuestion = (val: any): boolean => {
    if (val === undefined || val === null || val === '') return false;
    const n = Number(val);
    if (!Number.isFinite(n)) return false;
    const s1 = String(n);
    const s2 = s1.replace('.', ',');
    const escaped = s1.replace('.', '[.,]');
    return new RegExp(`(?:^|[^0-9])${escaped}(?:$|[^0-9])`).test(cleanQ) || cleanQ.includes(s2);
  };

  const aExistsInQ = hasNumInQuestion(p.a ?? p.baseSide);
  const bExistsInQ = hasNumInQuestion(p.b ?? p.width);
  const hExistsInQ = hasNumInQuestion(p.h ?? p.height);
  const unitExistsInQ = p.unit ? new RegExp(`\\b${String(p.unit).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(cleanQ) : false;

  const isQualitativeQuestion =
    !aExistsInQ && !bExistsInQ && !hExistsInQ &&
    !/\b\d+\s*(?:cm|mm|dm|m|km)\b/i.test(cleanQ);

  if (isQualitativeQuestion) {
    // Check if symbolic lengths (e.g. AB = 2a, SA = a√2) are explicitly stated
    const symBaseMatch = cleanQ.match(/(?:cạnh\s*đáy\s*(?:bằng|=)\s*|AB\s*=\s*|BC\s*=\s*)(\d*a(?:√\d+|\/\d+)?)\b/);
    const symHeightMatch = cleanQ.match(/(?:SA\s*=\s*|SO\s*=\s*|SH\s*=\s*|chiều\s*cao\s*(?:bằng|=)\s*)(\d*a(?:√\d+|\/\d+)?)\b/);

    delete p.aLabel;
    delete p.bLabel;
    delete p.hLabel;
    delete p.unit;

    if (symBaseMatch || symHeightMatch) {
      p.showDims = true;
      if (symBaseMatch) p.aLabel = symBaseMatch[1];
      if (symHeightMatch) p.hLabel = symHeightMatch[1];
    } else {
      p.showDims = false;
    }
  } else {
    if (!unitExistsInQ) {
      delete p.unit;
    }
    if (!aExistsInQ && p.aLabel && /\d/.test(String(p.aLabel))) {
      delete p.aLabel;
    }
    if (!hExistsInQ && p.hLabel && /\d/.test(String(p.hLabel))) {
      delete p.hLabel;
    }
    if (!aExistsInQ && !hExistsInQ && !bExistsInQ) {
      p.showDims = false;
    }
  }

  return {
    ...spec,
    title: titleHint || spec.title,
    params: p,
  };
}

// ============================================================================
// MAIN DISPATCHER + RESILIENT TAG PARSER
// ============================================================================
export function renderRealWorldMathFigureSvg(
  spec: RealWorldFigureSpec,
  questionContext?: string
): string | null {
  if (!spec || typeof spec !== 'object') return null;
  const reconciled = questionContext
    ? reconcileSolid3DSpecWithQuestionContext(spec, questionContext)
    : spec;
  if (!reconciled) return null;

  const type = String(reconciled.type || '').toLowerCase().trim();
  const tagFigureType = (svg: string | null, canonicalType: string): string | null => {
    if (!svg) return null;
    if (/data-figure-type\s*=/i.test(svg)) return svg;
    return svg.replace(/^<svg\b/i, `<svg data-figure-type="${canonicalType}"`);
  };
  try {
    switch (type) {
      case 'function_plot':
      case 'parabola':
      case 'graph':
      case 'curve':
        return tagFigureType(renderFunctionPlot(reconciled), 'function_plot');
      case 'triangle_survey':
      case 'triangle':
      case 'survey':
        return tagFigureType(renderTriangleSurvey(reconciled), 'triangle_survey');
      case 'geometry_2d':
      case 'polygon':
      case 'circle':
      case 'plane':
        return tagFigureType(renderGeometry2D(reconciled), 'geometry_2d');
      case 'solid_3d':
      case '3d':
      case 'solid':
        return tagFigureType(renderSolid3D(reconciled), 'solid_3d');
      case 'sequence_chart':
      case 'sequence':
      case 'progression':
        return tagFigureType(renderSequenceChart(reconciled), 'sequence_chart');
      case 'vector_physics':
      case 'vector':
      case 'vectors':
        return tagFigureType(renderVectorPhysics(reconciled), 'vector_physics');
      case 'statistics_chart':
      case 'statistics':
      case 'histogram':
        return tagFigureType(renderStatisticsChart(reconciled), 'statistics_chart');
      case 'probability_tree':
      case 'probability':
      case 'tree':
        return tagFigureType(renderProbabilityTree(reconciled), 'probability_tree');
      default:
        return null;
    }
  } catch (err) {
    console.warn('Error rendering real-world math figure:', err);
    return null;
  }
}

function encodeSvgToWrapper(svg: string): string {
  const b64 =
    typeof btoa !== 'undefined'
      ? btoa(encodeURIComponent(svg))
      : Buffer.from(encodeURIComponent(svg)).toString('base64');
  return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
}

function tryParseSpecJson(rawJson: string): RealWorldFigureSpec | null {
  const cleaned = rawJson
    .trim()
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
  try {
    return JSON.parse(cleaned);
  } catch {
    // Retry escaping stray single backslashes inside string values
    try {
      const fixedBackslash = cleaned.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
      return JSON.parse(fixedBackslash);
    } catch {
      return null;
    }
  }
}

/**
 * Finds balanced `[REALWORLD_FIG:{...}]` markers (even with nested arrays/objects)
 * and replaces them with crisp, mathematically exact `<svg-wrapper data-svg="..."></svg-wrapper>` blocks.
 * Reconciles every `solid_3d` tag against its surrounding question text so each question gets
 * a 100% mathematically accurate, distinct figure (and misplaced figures are cleanly dropped).
 */
export function resolveRealWorldFiguresInText(input: string, isStreaming = false): string {
  if (!input) return input;
  let text = input;

  // 1. Unwrap fenced ```svg ... ``` or ```xml ... ``` containing <svg>...</svg> (rejecting empty coordinate axes!)
  text = text.replace(/```(?:svg|xml|html)?\s*(<svg[\s\S]*?<\/svg>)\s*```/gi, (_m, svgBody) => {
    if (isEmptyCoordinateAxesSvg(svgBody)) {
      return '';
    }
    const tagged = /data-realworld-figure/i.test(svgBody)
      ? svgBody
      : svgBody.replace(/<svg\b/i, '<svg data-realworld-figure="true"');
    return encodeSvgToWrapper(tagged);
  });

  // 2. Parse balanced [REALWORLD_FIG:{...}] markers (optionally wrapped in backticks)
  const markerRegex = /`?\[REALWORLD_FIG\s*:\s*/gi;
  let out = '';
  let cursor = 0;

  while (cursor < text.length) {
    markerRegex.lastIndex = cursor;
    const match = markerRegex.exec(text);
    if (!match) {
      out += text.slice(cursor);
      break;
    }

    const startIdx = match.index;
    out += text.slice(cursor, startIdx);

    let jsonStart = match.index + match[0].length;
    // Recover already-saved figures whose JSON was accidentally wrapped in $...$ or $$...$$
    while (jsonStart < text.length && (text[jsonStart] === '$' || /\s/.test(text[jsonStart]))) {
      jsonStart++;
    }
    if (text[jsonStart] !== '{') {
      out += text.slice(startIdx, match.index + match[0].length);
      cursor = match.index + match[0].length;
      continue;
    }

    // Walk forward tracking brace depth & string literals
    let depth = 0;
    let inStr = false;
    let escapeNext = false;
    let jsonEnd = -1;

    for (let i = jsonStart; i < text.length; i++) {
      const ch = text[i];
      if (escapeNext) {
        escapeNext = false;
        continue;
      }
      if (ch === '\\' && inStr) {
        escapeNext = true;
        continue;
      }
      if (ch === '"') {
        inStr = !inStr;
        continue;
      }
      if (!inStr) {
        if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            jsonEnd = i;
            break;
          }
        }
      }
    }

    if (jsonEnd === -1) {
      // Incomplete tag while streaming — show clean subtle status instead of raw JSON
      if (isStreaming) {
        out += '\n\n*(🎨 Đang dựng hình minh họa toán học chuẩn xác...)*\n\n';
        cursor = text.length;
        break;
      }
      // If finished streaming and truncated, drop cleanly
      cursor = text.length;
      break;
    }

    let rawJson = text.slice(jsonStart, jsonEnd + 1);
    // Clean any stray math $ delimiters that leaked inside saved JSON payloads
    if (rawJson.includes('$')) {
      rawJson = rawJson.replace(/(?<!\\)\$/g, '');
    }
    let afterEnd = jsonEnd + 1;
    // Consume optional stray closing $, whitespace, closing `]` and optional trailing backtick
    while (afterEnd < text.length && (text[afterEnd] === '$' || /\s/.test(text[afterEnd]))) afterEnd++;
    if (text[afterEnd] === ']') afterEnd++;
    if (text[afterEnd] === '`') afterEnd++;

    const spec = tryParseSpecJson(rawJson);
    const questionContext = extractQuestionContextAroundIndex(text, startIdx);
    const svg = spec ? renderRealWorldMathFigureSvg(spec, questionContext) : null;
    if (svg && !isEmptyCoordinateAxesSvg(svg)) {
      out += encodeSvgToWrapper(svg);
    }
    cursor = afterEnd;
  }

  return out;
}

/**
 * Shared non-negotiable prompt contract for 100% mathematically & real-world accurate figures,
 * 100% exact 3D hidden dashed lines, strict per-question placement, and ZERO empty coordinate axes.
 * Imported by both server (/api/index.ts) and client AI engine (/src/services/clientAiEngine.ts).
 */
export const EXACT_MATH_VISUAL_DIRECTIVE = `=== QUY CHUẨN VẼ HÌNH, ĐỒ THỊ & HÌNH KHÔNG GIAN CHÍNH XÁC TUYỆT ĐỐI 100% (BẮT BUỘC) ===
Mọi câu hỏi, bài tập, ví dụ hoặc hoạt động dạy học có liên quan đến đồ thị hàm số, hình học phẳng, hình học không gian 3D, bài toán thực tế, xác suất hoặc thống kê PHẢI tuân thủ 5 nguyên tắc tuyệt đối sau:

1. **ƯU TIÊN SỐ 1 — DÙNG THẺ THAM SỐ \`[REALWORLD_FIG:{...}]\`** (Hệ thống tự dựng SVG vector chính xác 100% theo công thức toán học và phép chiếu 3D chuẩn nét đứt — KHÔNG BAO GIỜ lệch tọa độ, KHÔNG BAO GIỜ mất đường cong hay sai nét khuất):
   - **Đồ thị hàm số (bậc 2, bậc 3, bậc 4, phân thức, mũ/logarit, lượng giác, thực tế cổng parabol/cầu vòm, tích phân diện tích)**:
     \`[REALWORLD_FIG:{"type":"function_plot","title":"Đồ thị hàm số","fn":"-x^3 + 3*x","xMin":-3,"xMax":3,"yMin":-4,"yMax":4,"points":[{"x":-1,"y":-2,"label":"(-1;-2)"},{"x":1,"y":2,"label":"(1;2)"}]}]\`
     + Hàm phân thức BẮT BUỘC khai báo thêm \`"asymptotes":{"x":[1],"y":[2]}\` (hoặc \`"slant":{"m":1,"n":1}\` cho tiệm cận xiên).
     + Bài toán diện tích hình phẳng/tích phân khai báo thêm \`"shadeFrom":0,"shadeTo":2\`; nếu hình phẳng giới hạn bởi **HAI ĐƯỜNG** $y = f(x)$ và $y = g(x)$ (ví dụ $y = x^2$ và $y = 2x$) thì BẮT BUỘC khai báo đầy đủ CẢ HAI đường \`"fn":"x^2","fnLabel":"y = x²","fn2":"2*x","fn2Label":"y = 2x","shadeFrom":0,"shadeTo":2\` để hệ thống vẽ cả 2 đường và tô đậm đúng phần giao nhau!
     + Bài toán thực tế (cổng chào parabol, cầu vòm, quỹ đạo bóng) khai báo \`"theme":"gate"\` hoặc \`"theme":"bridge"\`, \`"xLabel":"x (m)"\`, \`"yLabel":"h (m)"\`.
     + BẮT BUỘC: Biểu thức \`"fn"\` phải là công thức tường minh hợp lệ (dùng \`*\`, \`^\`, \`/\`, \`sin(x)\`, \`cos(x)\`, \`ln(x)\`, \`exp(x)\`, \`sqrt(x)\`), KHÔNG dùng chữ tham số chưa gán giá trị (như \`m\`, \`a\`), mọi điểm trong \`"points"\` PHẢI thỏa đúng $y = f(x)$ của đúng câu hỏi đó!
   - **Hình học không gian 3D (MỖI CÂU PHẢI CÓ HÌNH RIÊNG KHỚP 100% GIẢ THIẾT — CẤM COPY MỘT MẪU CHÓP ĐỀU CHO MỌI CÂU, CẤM BỊA SỐ ĐO \`6 cm\` / \`h = 8 cm\` KHI ĐỀ KHÔNG CHO SỐ)**:
     + Chóp $S.ABCD$ đáy hình bình hành/chữ nhật/tứ giác tổng quát (KHÔNG có $SO \\perp$ đáy): dùng \`"shape":"pyramid_general","baseType":"parallelogram","showDiagonals":true,"showDims":false,"labels":["S","A","B","C","D"],"extraPoints":[{"name":"M","kind":"midpoint","of":["S","A"]},{"name":"N","kind":"midpoint","of":["S","D"]}],"extraSegments":[{"from":"M","to":"N","style":"auto"}]\`
     + Chóp $S.ABCD$ đáy **hình thang** ($AD \\parallel BC, AD = 2BC$): dùng \`"shape":"pyramid_trapezoid","parallelBases":["AD","BC"],"baseRatio":2,"showDims":false,"labels":["S","A","B","C","D"],"extraPoints":[{"name":"M","kind":"midpoint","of":["S","A"]},{"name":"G","kind":"centroid","of":["S","C","D"]}],"extraSegments":[{"from":"M","to":"G","style":"auto"}]\`
     + Chóp tứ giác đều $S.ABCD$ (CHỈ dùng khi đề nói rõ *chóp tứ giác đều* hoặc $SO \\perp (ABCD)$): \`"shape":"pyramid","showDims":false,"labels":["S","A","B","C","D"]\` (chỉ thêm \`"aLabel"\`, \`"hLabel"\`, \`"showDims":true\` khi đề bài CÓ cho số đo cụ thể!)
     + Chóp $S.ABCD$ có $SA \\perp (ABCD)$: \`"shape":"pyramid_sa","showDims":false,"labels":["S","A","B","C","D"]\`
     + Chóp tam giác / Tứ diện $S.ABC$ (hoặc $ABCD$): dùng \`"shape":"tetrahedron","showDims":false\` (tứ diện tổng quát), \`"shape":"pyramid_tri"\` (chóp tam giác đều $SH \\perp (ABC)$), hoặc \`"shape":"pyramid_tri_sa"\` (khi $SA \\perp (ABC)$).
     + Lăng trụ tam giác $ABC.A'B'C'$ / Hình hộp / Lập phương: dùng \`"shape":"prism_tri"\`, \`"shape":"box"\`, \`"shape":"cube"\` kèm \`"showDims":false\` nếu bài không cho kích thước số; hỗ trợ đầy đủ \`"extraPoints"\` (\`midpoint\`, \`centroid\`, \`lerp\`, \`intersect\`) và \`"extraSegments"\` (\`"style":"auto"\`).
     + Hình nón / Hình trụ / Hình nón cụt / Mặt cầu / Hộp cắt 4 góc: dùng \`"shape":"cone"\`, \`"cylinder"\`, \`"frustum"\`, \`"sphere"\`, \`"open_box_cut"\` kèm đúng số đo $r, R, h, a, b, x$ của bài toán.
     + Hình 3D / Oxyz tùy biến: dùng \`"shape":"custom_3d"\` kèm \`"vertices":{"O":[0,0,0],...}\`, \`"faces":[...]\`, \`"showOxyz":true\`.
   - **Hình học phẳng / Đo đạc thực tế / Vật lý vectơ / Thống kê / Dãy số / Cây xác suất**:
     + Dùng \`"type":"triangle_survey"\`, \`"geometry_2d"\`, \`"vector_physics"\`, \`"statistics_chart"\`, \`"sequence_chart"\`, \`"probability_tree"\` với ĐÚNG 100% số đo, góc, nhãn đỉnh và bối cảnh thực tế của câu hỏi.

2. **KHỚP 100% NỘI DUNG & ĐÁP ÁN CỦA ĐÚNG CÂU HỎI ĐÓ (KHÔNG DÙNG CHUNG 1 HÌNH CHO 2 CÂU KHÁC NHAU)**:
   - Mọi số đo, tên đỉnh ($S, A, B, C, D, M, N, G, O...$), hình dạng đáy (hình bình hành khác hình thang $AD = 2BC$), đường cao (chỉ vẽ $SO \\perp$ khi đề cho $SO \\perp$ đáy), tọa độ cực trị, phương trình tiệm cận, góc và bối cảnh thực tế trên hình PHẢI khớp tuyệt đối 100% với đề bài của CHÍNH câu đó.
   - TUYỆT ĐỐI KHÔNG lặp lại cùng 1 mẫu hình mặc định cho 2 câu hình học không gian khác nhau trong cùng 1 đề!
   - Với câu trắc nghiệm *"Đồ thị hình bên là của hàm số nào?"*: hình vẽ PHẢI vẽ ĐÚNG hàm số của **đáp án đúng** (KHÔNG vẽ nhầm sang đáp án nhiễu).

3. **ĐẶT ĐÚNG VỊ TRÍ CÂU HỎI — KHÔNG THẢ VÀO CÂU KHÔNG PHÙ HỢP**:
   - CHỈ chèn hình cho câu hỏi THỰC SỰ cần hình minh họa khớp nội dung; TUYỆT ĐỐI KHÔNG chèn hình không gian vào câu lý thuyết thuần túy (ví dụ hỏi số vị trí tương đối, tiên đề) hoặc câu thuộc chủ đề khác.
   - Đặt thẻ \`[REALWORLD_FIG:{...}]\` trên một dòng riêng NGAY BÊN TRONG thân của ĐÚNG câu hỏi đó, phía dưới câu dẫn đề và phía trên các phương án \`A./B./C./D.\` hoặc \`a)/b)/c)/d)\`.

4. **HÌNH KHÔNG GIAN 3D — 100% NÉT ĐỨT CHO CẠNH KHUẤT**:
   - MỌI cạnh ở mặt sau bị che khuất, đường chéo đáy khuất, đoạn thẳng đi xuyên bên trong khối (như $MG$, $SO$), nửa sau đáy tròn hình nón/trụ/cầu BẮT BUỘC dùng nét đứt; MỌI cạnh/đoạn nằm trên mặt thấy dùng nét liền. Ưu tiên dùng \`[REALWORLD_FIG:{"type":"solid_3d",...}]\` để hệ thống tự tính nét đứt chính xác 100%.

5. **TUYỆT ĐỐI CẤM HỆ TRỤC TỌA ĐỘ TRỐNG**:
   - KHÔNG BAO GIỜ xuất hệ trục $Oxy$ / $Oxyz$ chỉ có 2 trục $Ox, Oy$ trống trơn mà không có đường cong đồ thị hoặc hình vẽ thực tế đi kèm! Nếu không vẽ được đường cong đúng công thức thì KHÔNG vẽ hệ trục trống.`;


