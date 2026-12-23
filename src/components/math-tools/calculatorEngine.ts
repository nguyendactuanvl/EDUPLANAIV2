import {
  combinations,
  evaluate,
  permutations,
} from 'mathjs';

export interface CalcTextToken {
  kind: 'text';
  display: string;
  evalVal: string;
}

export interface CalcFractionToken {
  kind: 'fraction';
  id: string;
  whole?: CalcTextToken[];
  num: CalcTextToken[];
  den: CalcTextToken[];
}

export type CalcToken = CalcTextToken | CalcFractionToken;

export type CalcCursor =
  | { scope: 'root'; index: number }
  | { scope: 'fraction'; fracId: string; part: 'whole' | 'num' | 'den'; index: number };

export interface CalcEvalOutcome {
  ok: boolean;
  numericValue?: number;
  decimalStr: string;
  fractionStr: string | null;
  preferFraction: boolean;
  errorText?: string;
}

let fracIdCounter = 1;
function nextFracId(): string {
  fracIdCounter += 1;
  return `frac_${fracIdCounter}_${Date.now().toString(36)}`;
}

function isSimpleOperandChar(token: CalcToken): boolean {
  if (token.kind !== 'text') return false;
  return (
    /^[0-9.]$/.test(token.display) ||
    token.display === 'π' ||
    token.display === 'e' ||
    token.display === 'Ans' ||
    token.display === 'x' ||
    token.display === 'y'
  );
}

/**
 * Extracts trailing operand tokens right before `rootIndex` (e.g., `12`, `3.5`, `π`, `(2+3)`)
 * so typing `3` then pressing `a/b` immediately builds 3/□ with cursor in the denominator.
 */
function extractPrecedingOperand(
  tokens: CalcToken[],
  rootIndex: number
): { startIdx: number; extracted: CalcTextToken[] } | null {
  if (rootIndex <= 0) return null;
  const prev = tokens[rootIndex - 1];
  if (!prev || prev.kind !== 'text') return null;

  // Case 1: Preceded by a balanced (...) group (possibly preceded by function token like sqrt() or sin())
  if (prev.display === ')') {
    let depth = 0;
    let startIdx = -1;
    for (let i = rootIndex - 1; i >= 0; i--) {
      const t = tokens[i];
      if (t.kind !== 'text') return null;
      if (t.display === ')') depth++;
      else if (t.display.endsWith('(')) {
        depth--;
        if (depth === 0) {
          startIdx = i;
          break;
        }
      }
    }
    if (startIdx >= 0) {
      const slice = tokens.slice(startIdx, rootIndex);
      if (slice.every((t): t is CalcTextToken => t.kind === 'text')) {
        return { startIdx, extracted: slice };
      }
    }
    return null;
  }

  // Case 2: Preceded by digits / decimal / constant
  if (isSimpleOperandChar(prev)) {
    let startIdx = rootIndex - 1;
    while (startIdx > 0 && isSimpleOperandChar(tokens[startIdx - 1])) {
      startIdx--;
    }
    const slice = tokens.slice(startIdx, rootIndex);
    if (slice.every((t): t is CalcTextToken => t.kind === 'text')) {
      return { startIdx, extracted: slice };
    }
  }

  return null;
}

export function insertTextToken(
  tokens: CalcToken[],
  cursor: CalcCursor,
  display: string,
  evalVal: string
): { tokens: CalcToken[]; cursor: CalcCursor } {
  const newTok: CalcTextToken = { kind: 'text', display, evalVal };

  if (cursor.scope === 'root') {
    const idx = Math.max(0, Math.min(cursor.index, tokens.length));
    const nextTokens = [...tokens.slice(0, idx), newTok, ...tokens.slice(idx)];
    return { tokens: nextTokens, cursor: { scope: 'root', index: idx + 1 } };
  }

  const nextTokens = tokens.map((tok) => {
    if (tok.kind !== 'fraction' || tok.id !== cursor.fracId) return tok;
    const partArr =
      cursor.part === 'whole'
        ? tok.whole || []
        : cursor.part === 'num'
        ? tok.num
        : tok.den;
    const idx = Math.max(0, Math.min(cursor.index, partArr.length));
    const updatedPart = [...partArr.slice(0, idx), newTok, ...partArr.slice(idx)];
    if (cursor.part === 'whole') return { ...tok, whole: updatedPart };
    if (cursor.part === 'num') return { ...tok, num: updatedPart };
    return { ...tok, den: updatedPart };
  });

  return {
    tokens: nextTokens,
    cursor: { ...cursor, index: cursor.index + 1 },
  };
}

/**
 * Handles the `a/b` (normal fraction) and `SHIFT + a/b` (mixed fraction a b/c) key accurately:
 * - Never emits `(`!
 * - In root: lifts preceding operand into numerator (or whole part if mixed) and jumps to next slot;
 *   if no preceding operand, inserts a visual fraction template and places cursor in numerator (or whole).
 * - Inside a fraction: advances whole -> num -> den -> exit to root after fraction.
 */
export function insertFractionAtCursor(
  tokens: CalcToken[],
  cursor: CalcCursor,
  isMixed = false
): { tokens: CalcToken[]; cursor: CalcCursor } {
  if (cursor.scope === 'fraction') {
    const fracIdx = tokens.findIndex(
      (t) => t.kind === 'fraction' && t.id === cursor.fracId
    );
    if (fracIdx === -1) {
      return { tokens, cursor: { scope: 'root', index: tokens.length } };
    }
    const frac = tokens[fracIdx] as CalcFractionToken;
    if (cursor.part === 'whole') {
      return {
        tokens,
        cursor: { scope: 'fraction', fracId: frac.id, part: 'num', index: frac.num.length },
      };
    }
    if (cursor.part === 'num') {
      return {
        tokens,
        cursor: { scope: 'fraction', fracId: frac.id, part: 'den', index: frac.den.length },
      };
    }
    // Already in denominator -> exit fraction to the right so user can continue expression
    return {
      tokens,
      cursor: { scope: 'root', index: fracIdx + 1 },
    };
  }

  const idx = Math.max(0, Math.min(cursor.index, tokens.length));
  const preceding = extractPrecedingOperand(tokens, idx);
  const id = nextFracId();

  if (isMixed) {
    if (preceding) {
      const frac: CalcFractionToken = {
        kind: 'fraction',
        id,
        whole: preceding.extracted,
        num: [],
        den: [],
      };
      const nextTokens = [
        ...tokens.slice(0, preceding.startIdx),
        frac,
        ...tokens.slice(idx),
      ];
      return {
        tokens: nextTokens,
        cursor: { scope: 'fraction', fracId: id, part: 'num', index: 0 },
      };
    }
    const frac: CalcFractionToken = {
      kind: 'fraction',
      id,
      whole: [],
      num: [],
      den: [],
    };
    const nextTokens = [...tokens.slice(0, idx), frac, ...tokens.slice(idx)];
    return {
      tokens: nextTokens,
      cursor: { scope: 'fraction', fracId: id, part: 'whole', index: 0 },
    };
  }

  // Standard fraction a/b
  if (preceding) {
    const frac: CalcFractionToken = {
      kind: 'fraction',
      id,
      num: preceding.extracted,
      den: [],
    };
    const nextTokens = [
      ...tokens.slice(0, preceding.startIdx),
      frac,
      ...tokens.slice(idx),
    ];
    return {
      tokens: nextTokens,
      cursor: { scope: 'fraction', fracId: id, part: 'den', index: 0 },
    };
  }

  const frac: CalcFractionToken = {
    kind: 'fraction',
    id,
    num: [],
    den: [],
  };
  const nextTokens = [...tokens.slice(0, idx), frac, ...tokens.slice(idx)];
  return {
    tokens: nextTokens,
    cursor: { scope: 'fraction', fracId: id, part: 'num', index: 0 },
  };
}

export function deleteAtCursor(
  tokens: CalcToken[],
  cursor: CalcCursor
): { tokens: CalcToken[]; cursor: CalcCursor } {
  if (cursor.scope === 'root') {
    if (cursor.index <= 0 || tokens.length === 0) {
      return { tokens, cursor: { scope: 'root', index: 0 } };
    }
    const targetIdx = Math.min(cursor.index, tokens.length) - 1;
    const nextTokens = [...tokens.slice(0, targetIdx), ...tokens.slice(targetIdx + 1)];
    return { tokens: nextTokens, cursor: { scope: 'root', index: targetIdx } };
  }

  const fracIdx = tokens.findIndex(
    (t) => t.kind === 'fraction' && t.id === cursor.fracId
  );
  if (fracIdx === -1) {
    return { tokens, cursor: { scope: 'root', index: tokens.length } };
  }
  const frac = tokens[fracIdx] as CalcFractionToken;
  const partArr =
    cursor.part === 'whole'
      ? frac.whole || []
      : cursor.part === 'num'
      ? frac.num
      : frac.den;

  if (cursor.index > 0 && partArr.length > 0) {
    const delIdx = Math.min(cursor.index, partArr.length) - 1;
    const updatedPart = [...partArr.slice(0, delIdx), ...partArr.slice(delIdx + 1)];
    const updatedFrac: CalcFractionToken =
      cursor.part === 'whole'
        ? { ...frac, whole: updatedPart }
        : cursor.part === 'num'
        ? { ...frac, num: updatedPart }
        : { ...frac, den: updatedPart };
    const nextTokens = [...tokens.slice(0, fracIdx), updatedFrac, ...tokens.slice(fracIdx + 1)];
    return {
      tokens: nextTokens,
      cursor: { ...cursor, index: delIdx },
    };
  }

  // Cursor is at index 0 of a fraction slot
  const isAllEmpty =
    (!frac.whole || frac.whole.length === 0) &&
    frac.num.length === 0 &&
    frac.den.length === 0;

  if (isAllEmpty) {
    const nextTokens = [...tokens.slice(0, fracIdx), ...tokens.slice(fracIdx + 1)];
    return { tokens: nextTokens, cursor: { scope: 'root', index: fracIdx } };
  }

  if (cursor.part === 'den') {
    if (frac.den.length === 0 && !frac.whole) {
      // Unwrap numerator back into root tokens cleanly (just like Casio DEL on fraction bar)
      const nextTokens = [...tokens.slice(0, fracIdx), ...frac.num, ...tokens.slice(fracIdx + 1)];
      return {
        tokens: nextTokens,
        cursor: { scope: 'root', index: fracIdx + frac.num.length },
      };
    }
    return {
      tokens,
      cursor: { scope: 'fraction', fracId: frac.id, part: 'num', index: frac.num.length },
    };
  }

  if (cursor.part === 'num' && frac.whole) {
    return {
      tokens,
      cursor: { scope: 'fraction', fracId: frac.id, part: 'whole', index: frac.whole.length },
    };
  }

  // At start of numerator (no whole) or whole -> remove fraction if empty or step out before it
  return {
    tokens,
    cursor: { scope: 'root', index: fracIdx },
  };
}

export function moveCursor(
  tokens: CalcToken[],
  cursor: CalcCursor,
  direction: 'left' | 'right' | 'up' | 'down'
): CalcCursor {
  if (cursor.scope === 'root') {
    const idx = Math.max(0, Math.min(cursor.index, tokens.length));
    if (direction === 'left') {
      if (idx === 0) return cursor;
      const prev = tokens[idx - 1];
      if (prev.kind === 'fraction') {
        return { scope: 'fraction', fracId: prev.id, part: 'den', index: prev.den.length };
      }
      return { scope: 'root', index: idx - 1 };
    }
    if (direction === 'right') {
      if (idx >= tokens.length) return cursor;
      const next = tokens[idx];
      if (next.kind === 'fraction') {
        return {
          scope: 'fraction',
          fracId: next.id,
          part: next.whole ? 'whole' : 'num',
          index: 0,
        };
      }
      return { scope: 'root', index: idx + 1 };
    }
    if (direction === 'up' || direction === 'down') {
      // If adjacent to a fraction, jump right into its numerator (up) or denominator (down)
      const candidate =
        (idx > 0 && tokens[idx - 1].kind === 'fraction' ? tokens[idx - 1] : null) ||
        (idx < tokens.length && tokens[idx].kind === 'fraction' ? tokens[idx] : null);
      if (candidate && candidate.kind === 'fraction') {
        const targetPart = direction === 'up' ? 'num' : 'den';
        return {
          scope: 'fraction',
          fracId: candidate.id,
          part: targetPart,
          index: candidate[targetPart].length,
        };
      }
    }
    return cursor;
  }

  // Cursor is inside a fraction
  const fracIdx = tokens.findIndex(
    (t) => t.kind === 'fraction' && t.id === cursor.fracId
  );
  if (fracIdx === -1) return { scope: 'root', index: tokens.length };
  const frac = tokens[fracIdx] as CalcFractionToken;
  const partArr =
    cursor.part === 'whole'
      ? frac.whole || []
      : cursor.part === 'num'
      ? frac.num
      : frac.den;

  if (direction === 'up') {
    if (cursor.part === 'den') {
      return { scope: 'fraction', fracId: frac.id, part: 'num', index: frac.num.length };
    }
    if (cursor.part === 'num' && frac.whole) {
      return { scope: 'fraction', fracId: frac.id, part: 'whole', index: frac.whole.length };
    }
    return cursor;
  }

  if (direction === 'down') {
    if (cursor.part === 'whole') {
      return { scope: 'fraction', fracId: frac.id, part: 'num', index: frac.num.length };
    }
    if (cursor.part === 'num') {
      return { scope: 'fraction', fracId: frac.id, part: 'den', index: frac.den.length };
    }
    return cursor;
  }

  if (direction === 'left') {
    if (cursor.index > 0) {
      return { ...cursor, index: cursor.index - 1 };
    }
    if (cursor.part === 'den') {
      return { scope: 'fraction', fracId: frac.id, part: 'num', index: frac.num.length };
    }
    if (cursor.part === 'num' && frac.whole) {
      return { scope: 'fraction', fracId: frac.id, part: 'whole', index: frac.whole.length };
    }
    return { scope: 'root', index: fracIdx };
  }

  // direction === 'right'
  if (cursor.index < partArr.length) {
    return { ...cursor, index: cursor.index + 1 };
  }
  if (cursor.part === 'whole') {
    return { scope: 'fraction', fracId: frac.id, part: 'num', index: 0 };
  }
  if (cursor.part === 'num') {
    return { scope: 'fraction', fracId: frac.id, part: 'den', index: 0 };
  }
  return { scope: 'root', index: fracIdx + 1 };
}

function balanceParentheses(expr: string): string {
  let open = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === '(') open++;
    else if (expr[i] === ')') open = Math.max(0, open - 1);
  }
  return open > 0 ? expr + ')'.repeat(open) : expr;
}

function normalizeEvalFragment(raw: string): string {
  let s = raw.trim();
  // Convert legacy JS power ** to mathjs ^
  s = s.replace(/\*\*/g, '^');
  // Convert nPr / nCr notation like 5P2 or 5C2
  s = s.replace(/(\d+)\s*P\s*(\d+)/g, 'permutations($1,$2)');
  s = s.replace(/(\d+)\s*C\s*(\d+)/g, 'combinations($1,$2)');
  // Convert percentage suffix like 50% -> (50/100)
  s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  // Implicit multiplication: 2pi -> 2*pi, 2(3) -> 2*(3), )( -> )*(, 2sqrt( -> 2*sqrt(
  s = s.replace(/(\d|\))(?=(?:pi|e\b|sqrt|cbrt|sin|cos|tan|asin|acos|atan|log10|log|\())/g, '$1*');
  s = s.replace(/\bpi(?=\d|\()/g, 'pi*');
  return balanceParentheses(s);
}

function tokensToEvalSegment(list: CalcTextToken[]): string {
  return list.map((t) => t.evalVal).join('');
}

export function serializeTokensToEval(tokens: CalcToken[]): {
  expr: string;
  hasFraction: boolean;
  error?: string;
} {
  let hasFraction = false;
  const parts: string[] = [];

  for (const tok of tokens) {
    if (tok.kind === 'text') {
      parts.push(tok.evalVal);
    } else {
      hasFraction = true;
      const numRaw = tokensToEvalSegment(tok.num).trim();
      const denRaw = tokensToEvalSegment(tok.den).trim();
      if (!numRaw || !denRaw) {
        return { expr: '', hasFraction: true, error: 'Syntax ERROR' };
      }
      const numEval = normalizeEvalFragment(numRaw);
      const denEval = normalizeEvalFragment(denRaw);

      if (tok.whole !== undefined) {
        const wholeRaw = tokensToEvalSegment(tok.whole).trim();
        if (!wholeRaw) {
          return { expr: '', hasFraction: true, error: 'Syntax ERROR' };
        }
        const wholeEval = normalizeEvalFragment(wholeRaw);
        const isNegWhole = wholeRaw.startsWith('-');
        if (isNegWhole) {
          const absWhole = normalizeEvalFragment(wholeRaw.slice(1));
          parts.push(`(-((${absWhole})+((${numEval})/(${denEval}))))`);
        } else {
          parts.push(`((${wholeEval})+((${numEval})/(${denEval})))`);
        }
      } else {
        parts.push(`((${numEval})/(${denEval}))`);
      }
    }
  }

  return {
    expr: normalizeEvalFragment(parts.join('')),
    hasFraction,
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Converts a finite real number into an exact reduced fraction string `p/q`
 * using continued fractions when within `1e-10` tolerance (max denominator 10,000).
 * Returns null if the number is already an integer or irrational/too large denominator.
 */
export function decimalToExactFraction(value: number, maxDen = 10000): string | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value - Math.round(value)) < 1e-10) return null;

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);

  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = x;

  for (let i = 0; i < 24; i++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    if (Math.abs(x - h1 / k1) < 1e-10) {
      if (k1 === 1) return null;
      const d = gcd(h1, k1);
      return `${sign < 0 ? '-' : ''}${h1 / d}/${k1 / d}`;
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }

  if (k1 > 1 && k1 <= maxDen && Math.abs(x - h1 / k1) < 1e-10) {
    const d = gcd(h1, k1);
    return `${sign < 0 ? '-' : ''}${h1 / d}/${k1 / d}`;
  }
  return null;
}

export function evaluateCalcTokens(
  tokens: CalcToken[],
  angleMode: 'DEG' | 'RAD',
  ansValue: string
): CalcEvalOutcome {
  if (tokens.length === 0) {
    return {
      ok: true,
      numericValue: 0,
      decimalStr: '0',
      fractionStr: null,
      preferFraction: false,
    };
  }

  const serialized = serializeTokensToEval(tokens);
  if (serialized.error || !serialized.expr) {
    return {
      ok: false,
      decimalStr: serialized.error || 'Syntax ERROR',
      fractionStr: null,
      preferFraction: false,
      errorText: serialized.error || 'Syntax ERROR',
    };
  }

  try {
    const scope: Record<string, any> = {
      permutations,
      combinations,
    };

    // Parse Ans cleanly (supports fraction results like "3/4" too)
    if (ansValue && ansValue !== 'Syntax ERROR' && ansValue !== 'Math ERROR' && ansValue !== 'Error') {
      try {
        scope.Ans = evaluate(ansValue);
      } catch {
        scope.Ans = 0;
      }
    } else {
      scope.Ans = 0;
    }

    if (angleMode === 'DEG') {
      const DEG2RAD = Math.PI / 180;
      const RAD2DEG = 180 / Math.PI;
      scope.sin = (v: number) => Math.sin(v * DEG2RAD);
      scope.cos = (v: number) => Math.cos(v * DEG2RAD);
      scope.tan = (v: number) => {
        const mod = ((v % 180) + 180) % 180;
        if (Math.abs(mod - 90) < 1e-9) throw new Error('Math ERROR');
        return Math.tan(v * DEG2RAD);
      };
      scope.asin = (v: number) => Math.asin(v) * RAD2DEG;
      scope.acos = (v: number) => Math.acos(v) * RAD2DEG;
      scope.atan = (v: number) => Math.atan(v) * RAD2DEG;
    }

    const rawRes = evaluate(serialized.expr, scope);

    if (typeof rawRes === 'number') {
      if (!Number.isFinite(rawRes) || Number.isNaN(rawRes)) {
        return {
          ok: false,
          decimalStr: 'Math ERROR',
          fractionStr: null,
          preferFraction: false,
          errorText: 'Math ERROR',
        };
      }
      const cleanedNum = Math.abs(rawRes) < 1e-12 ? 0 : rawRes;
      const decimalStr = parseFloat(cleanedNum.toFixed(10)).toString();
      const fractionStr = decimalToExactFraction(cleanedNum);
      return {
        ok: true,
        numericValue: cleanedNum,
        decimalStr,
        fractionStr,
        preferFraction: Boolean(serialized.hasFraction && fractionStr),
      };
    }

    if (rawRes && typeof rawRes === 'object' && (rawRes as any).isComplex) {
      const re = parseFloat(Number((rawRes as any).re).toFixed(8));
      const im = parseFloat(Number((rawRes as any).im).toFixed(8));
      const sign = im >= 0 ? '+' : '-';
      const str = im === 0 ? `${re}` : `${re} ${sign} ${Math.abs(im)}i`;
      return {
        ok: true,
        decimalStr: str,
        fractionStr: null,
        preferFraction: false,
      };
    }

    return {
      ok: true,
      decimalStr: String(rawRes),
      fractionStr: null,
      preferFraction: false,
    };
  } catch (err: any) {
    const isMathErr = err?.message === 'Math ERROR';
    return {
      ok: false,
      decimalStr: isMathErr ? 'Math ERROR' : 'Syntax ERROR',
      fractionStr: null,
      preferFraction: false,
      errorText: isMathErr ? 'Math ERROR' : 'Syntax ERROR',
    };
  }
}
