/**
 * Deterministic Exact Geometry Diagram Engine (`[GEOM_FIG:{...}]`)
 * Produces publication-grade, mathematically exact SVG vector illustrations
 * for Vietnamese textbook & Olympiad plane (2D / Oxy) and solid (3D / Oxyz) geometry.
 *
 * Output is encoded as `<svg-wrapper data-svg="...">` so it renders seamlessly in:
 *   - MathView & MarkdownRenderer (live ExerciseSolver & Classroom Presentation Mode)
 *   - Word (.docx) Equation (OMML) & MathType export (auto-rasterized to crisp PNG)
 *   - PDF export
 */

export type GeomLineStyle = 'solid' | 'dashed' | 'aux' | 'highlight' | 'auto';
export type GeomSegKind = 'segment' | 'line' | 'ray' | 'vector';

export interface GeomPointInput {
  id?: string;
  name?: string;
  // Direct numeric coordinates
  x?: number;
  y?: number;
  z?: number;
  // Optional exact symbolic constructions (engine computes coords accurately!)
  kind?:
    | 'midpoint'
    | 'ratio'
    | 'lerp'
    | 'centroid'
    | 'foot'
    | 'projection'
    | 'intersect'
    | 'circumcenter'
    | 'incenter'
    | 'orthocenter'
    | 'reflect'
    | 'parallelogram'
    | 'rotate'
    | 'extend'
    | 'translate';
  of?: string[];
  t?: number;
  point?: string;
  line?: [string, string];
  line1?: [string, string];
  line2?: [string, string];
  plane?: [string, string, string];
  over?: string;
  center?: string;
  from?: string;
  through?: string;
  factor?: number;
  angleDeg?: number;
  dx?: number;
  dy?: number;
  dz?: number;
  // Visual metadata
  label?: string;
  labelPos?: 'auto' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
  color?: string;
  showDot?: boolean;
  hideLabel?: boolean;
  dropToPlane?: boolean; // 3D Oxyz: dashed drop line to (Oxy)
  dropToAxes?: boolean; // 3D Oxyz: dashed projection lines to Ox, Oy, Oz
}

export interface GeomSegmentInput {
  from: string;
  to: string;
  style?: GeomLineStyle;
  dashed?: boolean;
  kind?: GeomSegKind;
  color?: string;
  width?: number;
  label?: string;
  labelSide?: 'auto' | 'left' | 'right';
  ticks?: number;
}

export interface GeomPolygonInput {
  points?: string[];
  vertices?: string[];
  fill?: string;
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  label?: string;
  showEdges?: boolean;
}

export interface GeomCircleInput {
  center?: string;
  cx?: number;
  cy?: number;
  r?: number;
  radius?: number;
  through?: string;
  circumcircleOf?: [string, string, string];
  incircleOf?: [string, string, string];
  style?: GeomLineStyle;
  dashed?: boolean;
  color?: string;
  fill?: string;
  opacity?: number;
  label?: string;
  // Optional 3D plane normal for circles in 3D space
  normal?: [number, number, number];
}

export interface GeomArcInput {
  center: string;
  radius?: number;
  through?: string;
  startDeg: number;
  endDeg: number;
  color?: string;
  dashed?: boolean;
  width?: number;
}

export interface GeomRightAngleInput {
  vertex?: string;
  p1?: string;
  p2?: string;
  size?: number;
  color?: string;
}

export interface GeomAngleInput {
  vertex: string;
  p1: string;
  p2: string;
  label?: string;
  color?: string;
  radius?: number;
  arcs?: 1 | 2;
  fill?: string;
}

export interface GeomAxes2D {
  show?: boolean;
  grid?: boolean;
  ticks?: boolean;
  xLabel?: string;
  yLabel?: string;
  originLabel?: string;
  xRange?: [number, number];
  yRange?: [number, number];
}

export interface GeomAxes3D {
  show?: boolean;
  xLabel?: string;
  yLabel?: string;
  zLabel?: string;
  originLabel?: string;
  dropLines?: boolean;
  length?: number;
}

export interface GeomSolidPreset {
  kind:
    | 'cone'
    | 'cylinder'
    | 'sphere'
    | 'pyramid_sa'
    | 'pyramid_regular'
    | 'pyramid_parallelogram'
    | 'pyramid_trapezoid'
    | 'tetrahedron'
    | 'pyramid_tri_regular'
    | 'pyramid_tri_sa'
    | 'prism_tri'
    | 'box'
    | 'cube';
  a?: number;
  b?: number;
  c?: number;
  h?: number;
  r?: number;
  apex?: string;
  center?: string;
  topCenter?: string;
  basePoint?: string;
  labels?: string[];
  showHeight?: boolean;
  showRadius?: boolean;
  showSlant?: boolean;
  showDiagonals?: boolean;
  showEquator?: boolean;
  showMeridian?: boolean;
  sectionRatio?: number; // For sphere cutting plane (0..0.9)
  sectionLabel?: string;
  rLabel?: string;
  hLabel?: string;
  lLabel?: string;
}

export interface GeometryDiagramSpec {
  mode?: '2d' | '3d';
  title?: string;
  caption?: string;
  width?: number;
  height?: number;
  showLegend?: boolean;
  points?: GeomPointInput[] | Record<string, [number, number] | [number, number, number]>;
  faces?: string[][];
  segments?: GeomSegmentInput[];
  polygons?: GeomPolygonInput[];
  circles?: GeomCircleInput[];
  arcs?: GeomArcInput[];
  rightAngles?: Array<GeomRightAngleInput | [string, string, string]>;
  angles?: GeomAngleInput[];
  axes?: GeomAxes2D | boolean;
  axes3d?: GeomAxes3D | boolean;
  solid?: GeomSolidPreset;
  projection?: {
    type?: 'cavalier' | 'isometric' | 'orbit';
    azimuthDeg?: number;
    elevationDeg?: number;
    foreshorten?: number;
    depthAngleDeg?: number;
  };
  [key: string]: any;
}

// ============================================================================
// INTERNAL VECTOR MATH HELPERS
// ============================================================================

interface Vec2 { x: number; y: number }
interface Vec3 { x: number; y: number; z: number }

const EPS = 1e-9;

function escXml(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmt(n: number, dec = 2): string {
  if (!Number.isFinite(n)) return '0';
  const r = Number(n.toFixed(dec));
  return Object.is(r, -0) ? '0' : String(r);
}

function cleanLabelText(raw: string): string {
  return String(raw ?? '')
    .replace(/\$+/g, '')
    .replace(/\\perp/g, '⊥')
    .replace(/\\parallel/g, '∥')
    .replace(/\\angle/g, '∠')
    .replace(/\\triangle/g, '△')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\varphi|\\phi/g, 'φ')
    .replace(/\\pi/g, 'π')
    .replace(/\\circ|\^\s*\\circ|\^\s*o\b/g, '°')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√$1')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\vec\{([^{}]+)\}/g, '$1⃗')
    .replace(/\\overline\{([^{}]+)\}/g, '$1̄')
    .replace(/\\cdot|\\times/g, '·')
    .replace(/\\le\b/g, '≤')
    .replace(/\\ge\b/g, '≥')
    .replace(/\\neq\b/g, '≠')
    .replace(/\s+/g, ' ')
    .trim();
}

const sub3 = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add3 = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale3 = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const dot3 = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross3 = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const len3 = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);
const norm3 = (a: Vec3): Vec3 => {
  const l = len3(a);
  return l > EPS ? scale3(a, 1 / l) : { x: 0, y: 0, z: 0 };
};

function isValidVec3(v: Vec3 | undefined | null): v is Vec3 {
  return !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

// ============================================================================
// SAFE NUMERIC PARSING (handles simple expressions like sqrt(3), pi/2, 3/2)
// ============================================================================
function parseNumericValue(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  if (typeof v !== 'string') return NaN;
  const s = v.trim().replace(/,/g, '.').replace(/\$/g, '');
  if (!s) return NaN;
  const direct = Number(s);
  if (Number.isFinite(direct)) return direct;

  // Safe expression handling for common math constants
  const normalized = s
    .replace(/\\pi\b|π/g, `(${Math.PI})`)
    .replace(/\bpi\b/gi, `(${Math.PI})`)
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, 'Math.sqrt($1)')
    .replace(/sqrt\s*\(([^()]+)\)/gi, 'Math.sqrt($1)')
    .replace(/√(\d+(?:\.\d+)?)/g, 'Math.sqrt($1)')
    .replace(/(\d)(Math\.sqrt)/g, '$1*$2')
    .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '(($1)/($2))');

  if (/^[\d\s+\-*/().Mathsqrt]+$/.test(normalized)) {
    try {
      const fn = new Function(`return (${normalized});`);
      const out = Number(fn());
      return Number.isFinite(out) ? out : NaN;
    } catch {
      return NaN;
    }
  }
  return NaN;
}

// ============================================================================
// NORMALIZE & SOLVE DERIVED POINT CONSTRUCTIONS (2D & 3D)
// ============================================================================
interface ResolvedPoint {
  id: string;
  p: Vec3;
  label: string;
  labelPos: GeomPointInput['labelPos'];
  color?: string;
  showDot: boolean;
  hideLabel: boolean;
  dropToPlane?: boolean;
  dropToAxes?: boolean;
}

function normalizePointList(raw: GeometryDiagramSpec['points']): GeomPointInput[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((item) => item && typeof item === 'object');
  }
  if (typeof raw === 'object') {
    const out: GeomPointInput[] = [];
    for (const [key, val] of Object.entries(raw)) {
      if (Array.isArray(val) && val.length >= 2) {
        out.push({
          id: key,
          x: parseNumericValue(val[0]),
          y: parseNumericValue(val[1]),
          z: val.length >= 3 ? parseNumericValue(val[2]) : undefined,
        });
      }
    }
    return out;
  }
  return [];
}

function computeDerivedPoint(def: GeomPointInput, map: Map<string, ResolvedPoint>, is3D: boolean): Vec3 | null {
  const get = (id?: string): Vec3 | null => {
    if (!id) return null;
    const found = map.get(String(id));
    return found ? found.p : null;
  };
  const kind = String(def.kind || '').toLowerCase();
  if (!kind) return null;

  if (kind === 'midpoint' && Array.isArray(def.of) && def.of.length >= 2) {
    const a = get(def.of[0]);
    const b = get(def.of[1]);
    if (!a || !b) return null;
    return scale3(add3(a, b), 0.5);
  }

  if ((kind === 'ratio' || kind === 'lerp') && Array.isArray(def.of) && def.of.length >= 2) {
    const a = get(def.of[0]);
    const b = get(def.of[1]);
    const t = parseNumericValue(def.t ?? 0.5);
    if (!a || !b || !Number.isFinite(t)) return null;
    return add3(a, scale3(sub3(b, a), t));
  }

  if (kind === 'centroid' && Array.isArray(def.of) && def.of.length >= 2) {
    const pts = def.of.map(get).filter(Boolean) as Vec3[];
    if (pts.length !== def.of.length) return null;
    const sum = pts.reduce((acc, q) => add3(acc, q), { x: 0, y: 0, z: 0 });
    return scale3(sum, 1 / pts.length);
  }

  if (kind === 'parallelogram' && Array.isArray(def.of) && def.of.length >= 3) {
    const a = get(def.of[0]);
    const b = get(def.of[1]);
    const c = get(def.of[2]);
    if (!a || !b || !c) return null;
    return add3(a, sub3(c, b));
  }

  if (kind === 'foot' || kind === 'projection') {
    const p = get(def.point);
    if (!p) return null;
    if (Array.isArray(def.plane) && def.plane.length >= 3) {
      const a = get(def.plane[0]);
      const b = get(def.plane[1]);
      const c = get(def.plane[2]);
      if (!a || !b || !c) return null;
      const n = cross3(sub3(b, a), sub3(c, a));
      const nn = dot3(n, n);
      if (nn < EPS) return null;
      const d = dot3(sub3(p, a), n) / nn;
      return sub3(p, scale3(n, d));
    }
    if (Array.isArray(def.line) && def.line.length >= 2) {
      const a = get(def.line[0]);
      const b = get(def.line[1]);
      if (!a || !b) return null;
      const ab = sub3(b, a);
      const ab2 = dot3(ab, ab);
      if (ab2 < EPS) return null;
      const t = dot3(sub3(p, a), ab) / ab2;
      return add3(a, scale3(ab, t));
    }
    return null;
  }

  if (kind === 'intersect' && Array.isArray(def.line1) && Array.isArray(def.line2)) {
    const a = get(def.line1[0]);
    const b = get(def.line1[1]);
    const c = get(def.line2[0]);
    const d = get(def.line2[1]);
    if (!a || !b || !c || !d) return null;
    if (!is3D) {
      const x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
      const x3 = c.x, y3 = c.y, x4 = d.x, y4 = d.y;
      const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (Math.abs(denom) < EPS) return null;
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
      return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1), z: 0 };
    } else {
      // Closest midpoint between skew/coplanar lines in 3D
      const u = sub3(b, a);
      const v = sub3(d, c);
      const w0 = sub3(a, c);
      const aa = dot3(u, u), bb = dot3(u, v), cc = dot3(v, v);
      const dd = dot3(u, w0), ee = dot3(v, w0);
      const denom = aa * cc - bb * bb;
      if (Math.abs(denom) < EPS) return null;
      const s = (bb * ee - cc * dd) / denom;
      const t = (aa * ee - bb * dd) / denom;
      const p1 = add3(a, scale3(u, s));
      const p2 = add3(c, scale3(v, t));
      return scale3(add3(p1, p2), 0.5);
    }
  }

  if (kind === 'circumcenter' && Array.isArray(def.of) && def.of.length >= 3) {
    const a = get(def.of[0]), b = get(def.of[1]), c = get(def.of[2]);
    if (!a || !b || !c) return null;
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(d) < EPS) return null;
    const a2 = a.x * a.x + a.y * a.y;
    const b2 = b.x * b.x + b.y * b.y;
    const c2 = c.x * c.x + c.y * c.y;
    return {
      x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
      y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d,
      z: 0,
    };
  }

  if (kind === 'incenter' && Array.isArray(def.of) && def.of.length >= 3) {
    const a = get(def.of[0]), b = get(def.of[1]), c = get(def.of[2]);
    if (!a || !b || !c) return null;
    const la = len3(sub3(b, c));
    const lb = len3(sub3(c, a));
    const lc = len3(sub3(a, b));
    const per = la + lb + lc;
    if (per < EPS) return null;
    return scale3(add3(add3(scale3(a, la), scale3(b, lb)), scale3(c, lc)), 1 / per);
  }

  if (kind === 'orthocenter' && Array.isArray(def.of) && def.of.length >= 3) {
    const a = get(def.of[0]), b = get(def.of[1]), c = get(def.of[2]);
    if (!a || !b || !c) return null;
    // H = A + B + C - 2*O (exact in 2D!)
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(d) < EPS) return null;
    const a2 = a.x * a.x + a.y * a.y;
    const b2 = b.x * b.x + b.y * b.y;
    const c2 = c.x * c.x + c.y * c.y;
    const ox = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
    const oy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
    return { x: a.x + b.x + c.x - 2 * ox, y: a.y + b.y + c.y - 2 * oy, z: 0 };
  }

  if (kind === 'reflect') {
    const p = get(def.point);
    if (!p) return null;
    if (def.over) {
      const o = get(def.over);
      return o ? sub3(scale3(o, 2), p) : null;
    }
    if (Array.isArray(def.line) && def.line.length >= 2) {
      const foot = computeDerivedPoint({ kind: 'foot', point: def.point, line: def.line }, map, is3D);
      return foot ? sub3(scale3(foot, 2), p) : null;
    }
    if (Array.isArray(def.plane) && def.plane.length >= 3) {
      const foot = computeDerivedPoint({ kind: 'foot', point: def.point, plane: def.plane }, map, is3D);
      return foot ? sub3(scale3(foot, 2), p) : null;
    }
    return null;
  }

  if (kind === 'rotate') {
    const p = get(def.point);
    const o = get(def.center) || { x: 0, y: 0, z: 0 };
    const ang = (parseNumericValue(def.angleDeg ?? 0) * Math.PI) / 180;
    if (!p || !Number.isFinite(ang)) return null;
    const dx = p.x - o.x, dy = p.y - o.y;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    return { x: o.x + dx * cos - dy * sin, y: o.y + dx * sin + dy * cos, z: p.z };
  }

  if (kind === 'extend') {
    const a = get(def.from), b = get(def.through);
    const f = parseNumericValue(def.factor ?? 1.5);
    if (!a || !b || !Number.isFinite(f)) return null;
    return add3(a, scale3(sub3(b, a), f));
  }

  if (kind === 'translate') {
    const p = get(def.point);
    if (!p) return null;
    return {
      x: p.x + (parseNumericValue(def.dx ?? 0) || 0),
      y: p.y + (parseNumericValue(def.dy ?? 0) || 0),
      z: p.z + (parseNumericValue(def.dz ?? 0) || 0),
    };
  }

  return null;
}

function resolveAllPoints(inputs: GeomPointInput[], is3D: boolean): Map<string, ResolvedPoint> {
  const map = new Map<string, ResolvedPoint>();
  const pending: GeomPointInput[] = [];

  for (const def of inputs) {
    const id = String(def.id || def.name || '').trim();
    if (!id) continue;
    const x = parseNumericValue(def.x);
    const y = parseNumericValue(def.y);
    const z = def.z !== undefined ? parseNumericValue(def.z) : 0;
    if (!def.kind && Number.isFinite(x) && Number.isFinite(y) && (!is3D || Number.isFinite(z))) {
      map.set(id, {
        id,
        p: { x, y, z: Number.isFinite(z) ? z : 0 },
        label: def.label !== undefined ? cleanLabelText(def.label) : id,
        labelPos: def.labelPos || 'auto',
        color: def.color,
        showDot: def.showDot !== false,
        hideLabel: Boolean(def.hideLabel),
        dropToPlane: def.dropToPlane,
        dropToAxes: def.dropToAxes,
      });
    } else {
      pending.push({ ...def, id });
    }
  }

  // Multi-pass dependency resolution
  for (let pass = 0; pass < 8 && pending.length > 0; pass++) {
    let progressed = false;
    for (let i = pending.length - 1; i >= 0; i--) {
      const def = pending[i];
      const computed = computeDerivedPoint(def, map, is3D);
      if (computed && isValidVec3(computed)) {
        const id = String(def.id || def.name);
        map.set(id, {
          id,
          p: computed,
          label: def.label !== undefined ? cleanLabelText(def.label) : id,
          labelPos: def.labelPos || 'auto',
          color: def.color,
          showDot: def.showDot !== false,
          hideLabel: Boolean(def.hideLabel),
          dropToPlane: def.dropToPlane,
          dropToAxes: def.dropToAxes,
        });
        pending.splice(i, 1);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  return map;
}

// ============================================================================
// SHARED SVG STYLING, DEFS, LABELS & GEOMETRIC MARKS
// ============================================================================

const COLOR_SOLID = '#0f172a';
const COLOR_HIDDEN = '#475569';
const COLOR_AUX = '#dc2626';
const COLOR_HIGHLIGHT = '#2563eb';
const COLOR_GREEN = '#059669';
const COLOR_FILL_PLANE = 'rgba(37, 99, 235, 0.11)';
const COLOR_FILL_HIGHLIGHT = 'rgba(220, 38, 38, 0.10)';

function resolveLineAttrs(
  style: GeomLineStyle | undefined,
  dashedFlag: boolean | undefined,
  customColor: string | undefined,
  customWidth: number | undefined,
  isHiddenAuto = false
): { stroke: string; width: number; dash: string } {
  const effective: GeomLineStyle =
    style && style !== 'auto'
      ? style
      : dashedFlag
        ? 'dashed'
        : isHiddenAuto
          ? 'dashed'
          : 'solid';

  if (effective === 'dashed') {
    return { stroke: customColor || COLOR_HIDDEN, width: customWidth ?? 1.45, dash: '5,4' };
  }
  if (effective === 'aux') {
    return { stroke: customColor || COLOR_AUX, width: customWidth ?? 1.65, dash: dashedFlag ? '5,3.5' : '' };
  }
  if (effective === 'highlight') {
    return { stroke: customColor || COLOR_HIGHLIGHT, width: customWidth ?? 2.3, dash: dashedFlag ? '6,3.5' : '' };
  }
  return { stroke: customColor || COLOR_SOLID, width: customWidth ?? 1.9, dash: '' };
}

function buildSvgDefs(): string {
  return `<defs>
    <marker id="gf-arrow-dark" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 L 2.2 5 z" fill="#334155"/>
    </marker>
    <marker id="gf-arrow-red" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 L 2.2 5 z" fill="#dc2626"/>
    </marker>
    <marker id="gf-arrow-blue" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 L 2.2 5 z" fill="#2563eb"/>
    </marker>
    <radialGradient id="gf-sphere-grad" cx="35%" cy="32%" r="68%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="#dbeafe" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#60a5fa" stop-opacity="0.28"/>
    </radialGradient>
    <linearGradient id="gf-cone-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#bfdbfe" stop-opacity="0.45"/>
    </linearGradient>
    <linearGradient id="gf-card-bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#f8fafc"/>
    </linearGradient>
  </defs>`;
}

function drawTickMarks2D(a: Vec2, b: Vec2, ticks: number, stroke: string): string {
  if (!ticks || ticks <= 0) return '';
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy);
  if (l < 18) return '';
  const ux = dx / l, uy = dy / l;
  const nx = -uy, ny = ux;
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const count = Math.min(3, Math.max(1, Math.round(ticks)));
  const gap = 4.5;
  const half = 5.2;
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * gap;
    const cx = mx + ux * off;
    const cy = my + uy * off;
    out.push(
      `<line x1="${fmt(cx - nx * half)}" y1="${fmt(cy - ny * half)}" x2="${fmt(cx + nx * half)}" y2="${fmt(cy + ny * half)}" stroke="${escXml(stroke)}" stroke-width="1.6" stroke-linecap="round"/>`
    );
  }
  return out.join('');
}

function drawRightAngleProjected(
  v: Vec2,
  p1: Vec2,
  p2: Vec2,
  size: number,
  color = COLOR_AUX
): string {
  const d1x = p1.x - v.x, d1y = p1.y - v.y;
  const d2x = p2.x - v.x, d2y = p2.y - v.y;
  const l1 = Math.hypot(d1x, d1y);
  const l2 = Math.hypot(d2x, d2y);
  if (l1 < 8 || l2 < 8) return '';
  const s = Math.max(7, Math.min(size, l1 * 0.34, l2 * 0.34));
  const u1x = (d1x / l1) * s, u1y = (d1y / l1) * s;
  const u2x = (d2x / l2) * s, u2y = (d2y / l2) * s;
  const a: Vec2 = { x: v.x + u1x, y: v.y + u1y };
  const b: Vec2 = { x: v.x + u1x + u2x, y: v.y + u1y + u2y };
  const c: Vec2 = { x: v.x + u2x, y: v.y + u2y };
  return `<polygon points="${fmt(v.x)},${fmt(v.y)} ${fmt(a.x)},${fmt(a.y)} ${fmt(b.x)},${fmt(b.y)} ${fmt(c.x)},${fmt(c.y)}" fill="${escXml(color)}" fill-opacity="0.14" stroke="none"/>` +
    `<polyline points="${fmt(a.x)},${fmt(a.y)} ${fmt(b.x)},${fmt(b.y)} ${fmt(c.x)},${fmt(c.y)}" fill="none" stroke="${escXml(color)}" stroke-width="1.35" stroke-linejoin="round"/>`;
}

function drawAngleArc2D(
  v: Vec2,
  p1: Vec2,
  p2: Vec2,
  radius: number,
  label: string | undefined,
  color = COLOR_HIGHLIGHT,
  arcs: 1 | 2 = 1,
  fill?: string
): string {
  const a1 = Math.atan2(p1.y - v.y, p1.x - v.x);
  const a2 = Math.atan2(p2.y - v.y, p2.x - v.x);
  let delta = a2 - a1;
  while (delta <= -Math.PI) delta += Math.PI * 2;
  while (delta > Math.PI) delta -= Math.PI * 2;
  const start = delta >= 0 ? a1 : a2;
  const sweep = Math.abs(delta);
  if (sweep < 0.04) return '';

  const maxR = Math.min(Math.hypot(p1.x - v.x, p1.y - v.y), Math.hypot(p2.x - v.x, p2.y - v.y)) * 0.48;
  const r = Math.max(12, Math.min(radius, maxR));
  const sx = v.x + r * Math.cos(start);
  const sy = v.y + r * Math.sin(start);
  const ex = v.x + r * Math.cos(start + sweep);
  const ey = v.y + r * Math.sin(start + sweep);
  const large = sweep > Math.PI ? 1 : 0;

  const out: string[] = [];
  out.push(
    `<path d="M ${fmt(v.x)} ${fmt(v.y)} L ${fmt(sx)} ${fmt(sy)} A ${fmt(r)} ${fmt(r)} 0 ${large} 1 ${fmt(ex)} ${fmt(ey)} Z" fill="${escXml(fill || color)}" fill-opacity="0.11" stroke="none"/>`
  );
  out.push(
    `<path d="M ${fmt(sx)} ${fmt(sy)} A ${fmt(r)} ${fmt(r)} 0 ${large} 1 ${fmt(ex)} ${fmt(ey)}" fill="none" stroke="${escXml(color)}" stroke-width="1.4"/>`
  );
  if (arcs === 2 && r > 15) {
    const r2 = r - 4;
    const sx2 = v.x + r2 * Math.cos(start);
    const sy2 = v.y + r2 * Math.sin(start);
    const ex2 = v.x + r2 * Math.cos(start + sweep);
    const ey2 = v.y + r2 * Math.sin(start + sweep);
    out.push(
      `<path d="M ${fmt(sx2)} ${fmt(sy2)} A ${fmt(r2)} ${fmt(r2)} 0 ${large} 1 ${fmt(ex2)} ${fmt(ey2)}" fill="none" stroke="${escXml(color)}" stroke-width="1.25"/>`
    );
  }
  if (label) {
    const mid = start + sweep / 2;
    const lr = r + 14;
    const lx = v.x + lr * Math.cos(mid);
    const ly = v.y + lr * Math.sin(mid) + 4;
    out.push(
      `<text x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="middle" font-family="'Times New Roman', Georgia, serif" font-size="12" font-style="italic" font-weight="700" fill="${escXml(color)}" stroke="#ffffff" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">${escXml(cleanLabelText(label))}</text>`
    );
  }
  return out.join('');
}

// Compute smart non-overlapping label offset for each point by checking widest angular gap of incident edges
function placeSmartLabels(
  points: Array<{ id: string; sx: number; sy: number; label: string; labelPos: GeomPointInput['labelPos']; color?: string; showDot: boolean; hideLabel: boolean }>,
  edges: Array<[string, string]>,
  centroid: Vec2,
  bounds: { minX: number; maxX: number; minY: number; maxY: number }
): string {
  const ptById = new Map(points.map((p) => [p.id, p]));
  const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const out: string[] = [];

  const dirMap: Record<string, Vec2> = {
    n: { x: 0, y: -1 }, ne: { x: 0.72, y: -0.72 }, e: { x: 1, y: 0 }, se: { x: 0.72, y: 0.72 },
    s: { x: 0, y: 1 }, sw: { x: -0.72, y: 0.72 }, w: { x: -1, y: 0 }, nw: { x: -0.72, y: -0.72 },
  };

  for (const pt of points) {
    if (pt.showDot) {
      const dotColor = pt.color || COLOR_SOLID;
      out.push(`<circle cx="${fmt(pt.sx)}" cy="${fmt(pt.sy)}" r="3.1" fill="${escXml(dotColor)}" stroke="#ffffff" stroke-width="1"/>`);
    }
    if (pt.hideLabel || !pt.label) continue;

    let bestAngle = Math.atan2(pt.sy - centroid.y, pt.sx - centroid.x);
    if (Math.hypot(pt.sx - centroid.x, pt.sy - centroid.y) < 4) bestAngle = -Math.PI / 4;

    if (pt.labelPos && pt.labelPos !== 'auto' && dirMap[pt.labelPos]) {
      bestAngle = Math.atan2(dirMap[pt.labelPos].y, dirMap[pt.labelPos].x);
    } else {
      // Find largest angular gap among incident edges
      const incAngles: number[] = [];
      for (const [a, b] of edges) {
        let other: typeof pt | undefined;
        if (a === pt.id) other = ptById.get(b);
        else if (b === pt.id) other = ptById.get(a);
        if (other && Math.hypot(other.sx - pt.sx, other.sy - pt.sy) > 2) {
          incAngles.push(Math.atan2(other.sy - pt.sy, other.sx - pt.sx));
        }
      }
      if (incAngles.length >= 2) {
        incAngles.sort((u, v) => u - v);
        let maxGap = -1;
        for (let i = 0; i < incAngles.length; i++) {
          const cur = incAngles[i];
          const nxt = i + 1 < incAngles.length ? incAngles[i + 1] : incAngles[0] + Math.PI * 2;
          const gap = nxt - cur;
          if (gap > maxGap + 0.01) {
            maxGap = gap;
            bestAngle = cur + gap / 2;
          }
        }
      } else if (incAngles.length === 1) {
        bestAngle = incAngles[0] + Math.PI;
      }
    }

    const approxW = Math.max(12, pt.label.length * 8.2);
    const approxH = 15;
    const dist = pt.label.length > 2 ? 17 : 15;

    // Try candidate angles around bestAngle to avoid label collisions & viewport clipping
    const candidates = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, Math.PI];
    let chosenX = pt.sx + Math.cos(bestAngle) * dist;
    let chosenY = pt.sy + Math.sin(bestAngle) * dist;

    for (const delta of candidates) {
      const a = bestAngle + delta;
      const cx = Math.max(bounds.minX + approxW / 2, Math.min(bounds.maxX - approxW / 2, pt.sx + Math.cos(a) * dist));
      const cy = Math.max(bounds.minY + approxH / 2, Math.min(bounds.maxY - approxH / 2, pt.sy + Math.sin(a) * dist));
      const box = { x1: cx - approxW / 2, y1: cy - approxH / 2, x2: cx + approxW / 2, y2: cy + approxH / 2 };
      const collides = placedBoxes.some(
        (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
      );
      if (!collides) {
        chosenX = cx;
        chosenY = cy;
        break;
      }
    }

    placedBoxes.push({ x1: chosenX - approxW / 2, y1: chosenY - approxH / 2, x2: chosenX + approxW / 2, y2: chosenY + approxH / 2 });
    const labelColor = pt.color || COLOR_SOLID;
    const isMathItalic = /^[A-Za-z]['₀-₉0-9]*$/.test(pt.label);
    out.push(
      `<text x="${fmt(chosenX)}" y="${fmt(chosenY + 4.5)}" text-anchor="middle" font-family="'Times New Roman', Georgia, serif" font-size="14.5" ${isMathItalic ? 'font-style="italic" ' : ''}font-weight="700" fill="${escXml(labelColor)}" stroke="#ffffff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${escXml(pt.label)}</text>`
    );
  }

  return out.join('\n');
}

function wrapCardSvg(
  width: number,
  height: number,
  bodySvg: string,
  title?: string,
  caption?: string,
  legendItems?: Array<{ label: string; color: string; dashed?: boolean }>
): string {
  const headerH = title ? 32 : 0;
  const legendH = legendItems && legendItems.length > 0 ? 22 : 0;
  const captionH = caption ? 24 : 0;
  const totalH = height + headerH + legendH + captionH;

  const headerSvg = title
    ? `<rect x="0" y="0" width="${width}" height="${headerH}" rx="10" fill="#f1f5f9"/>
       <rect x="0" y="${headerH - 10}" width="${width}" height="10" fill="#f1f5f9"/>
       <line x1="0" y1="${headerH}" x2="${width}" y2="${headerH}" stroke="#e2e8f0" stroke-width="1"/>
       <text x="${width / 2}" y="21" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="700" fill="#0f172a">${escXml(cleanLabelText(title))}</text>`
    : '';

  let legendSvg = '';
  if (legendItems && legendItems.length > 0) {
    const ly = headerH + height + 13;
    const step = Math.min(175, (width - 36) / legendItems.length);
    const startX = (width - step * legendItems.length) / 2 + 12;
    legendSvg = legendItems
      .map((item, idx) => {
        const lx = startX + idx * step;
        return `<line x1="${fmt(lx)}" y1="${fmt(ly - 3.5)}" x2="${fmt(lx + 20)}" y2="${fmt(ly - 3.5)}" stroke="${escXml(item.color)}" stroke-width="1.8"${item.dashed ? ' stroke-dasharray="4,3"' : ''}/>` +
          `<text x="${fmt(lx + 26)}" y="${fmt(ly)}" font-family="'Segoe UI', Arial, sans-serif" font-size="10.5" fill="#475569">${escXml(item.label)}</text>`;
      })
      .join('');
  }

  const captionSvg = caption
    ? `<text x="${width / 2}" y="${totalH - 8}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-style="italic" fill="#64748b">${escXml(cleanLabelText(caption))}</text>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" data-geom-figure="true" data-figure-type="geometry_exact" viewBox="0 0 ${width} ${totalH}" width="${width}" height="${totalH}" style="max-width:100%;height:auto;display:block;margin:8px auto;">
  ${buildSvgDefs()}
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${totalH - 1.5}" rx="10" fill="url(#gf-card-bg)" stroke="#cbd5e1" stroke-width="1.3"/>
  ${headerSvg}
  <g transform="translate(0, ${headerH})">
    ${bodySvg}
  </g>
  ${legendSvg}
  ${captionSvg}
</svg>`;
}

// ============================================================================
// 2D EXACT PLANE & ANALYTIC (Oxy) GEOMETRY RENDERER
// ============================================================================
function render2D(spec: GeometryDiagramSpec): string | null {
  const width = Math.max(360, Math.min(720, Number(spec.width) || 540));
  const height = Math.max(260, Math.min(520, Number(spec.height) || 350));
  const padL = 48, padR = 48, padT = 40, padB = 40;

  const ptInputs = normalizePointList(spec.points);
  const ptMap = resolveAllPoints(ptInputs, false);

  const circles: GeomCircleInput[] = Array.isArray(spec.circles) ? spec.circles : [];
  const polygons: GeomPolygonInput[] = Array.isArray(spec.polygons) ? spec.polygons : [];
  const segments: GeomSegmentInput[] = Array.isArray(spec.segments) ? spec.segments : [];
  const arcs: GeomArcInput[] = Array.isArray(spec.arcs) ? spec.arcs : [];
  const axesCfg: GeomAxes2D = typeof spec.axes === 'boolean' ? { show: spec.axes } : (spec.axes || {});

  // Resolve circles first so bounding box includes them accurately
  interface ResolvedCircle {
    cx: number; cy: number; r: number;
    style?: GeomLineStyle; dashed?: boolean; color?: string; fill?: string; opacity?: number; label?: string;
  }
  const resolvedCircles: ResolvedCircle[] = [];
  for (const c of circles) {
    let cx = NaN, cy = NaN, r = NaN;
    if (Array.isArray(c.circumcircleOf) && c.circumcircleOf.length >= 3) {
      const a = ptMap.get(c.circumcircleOf[0])?.p;
      const b = ptMap.get(c.circumcircleOf[1])?.p;
      const dPt = ptMap.get(c.circumcircleOf[2])?.p;
      if (a && b && dPt) {
        const denom = 2 * (a.x * (b.y - dPt.y) + b.x * (dPt.y - a.y) + dPt.x * (a.y - b.y));
        if (Math.abs(denom) > EPS) {
          const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = dPt.x * dPt.x + dPt.y * dPt.y;
          cx = (a2 * (b.y - dPt.y) + b2 * (dPt.y - a.y) + c2 * (a.y - b.y)) / denom;
          cy = (a2 * (dPt.x - b.x) + b2 * (a.x - dPt.x) + c2 * (b.x - a.x)) / denom;
          r = Math.hypot(a.x - cx, a.y - cy);
        }
      }
    } else if (Array.isArray(c.incircleOf) && c.incircleOf.length >= 3) {
      const a = ptMap.get(c.incircleOf[0])?.p;
      const b = ptMap.get(c.incircleOf[1])?.p;
      const dPt = ptMap.get(c.incircleOf[2])?.p;
      if (a && b && dPt) {
        const la = Math.hypot(b.x - dPt.x, b.y - dPt.y);
        const lb = Math.hypot(dPt.x - a.x, dPt.y - a.y);
        const lc = Math.hypot(a.x - b.x, a.y - b.y);
        const s = (la + lb + lc) / 2;
        if (s > EPS) {
          cx = (la * a.x + lb * b.x + lc * dPt.x) / (la + lb + lc);
          cy = (la * a.y + lb * b.y + lc * dPt.y) / (la + lb + lc);
          const areaSq = Math.max(0, s * (s - la) * (s - lb) * (s - lc));
          r = Math.sqrt(areaSq) / s;
        }
      }
    } else {
      const cp = c.center ? ptMap.get(c.center)?.p : undefined;
      cx = cp ? cp.x : parseNumericValue(c.cx);
      cy = cp ? cp.y : parseNumericValue(c.cy);
      if (c.through) {
        const tp = ptMap.get(c.through)?.p;
        if (tp && Number.isFinite(cx) && Number.isFinite(cy)) {
          r = Math.hypot(tp.x - cx, tp.y - cy);
        }
      } else {
        r = parseNumericValue(c.r ?? c.radius);
      }
    }
    if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(r) && r > EPS) {
      resolvedCircles.push({
        cx, cy, r,
        style: c.style, dashed: c.dashed, color: c.color, fill: c.fill, opacity: c.opacity, label: c.label,
      });
    }
  }

  if (ptMap.size === 0 && resolvedCircles.length === 0) return null;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const expand = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  };
  for (const pt of ptMap.values()) expand(pt.p.x, pt.p.y);
  for (const c of resolvedCircles) {
    expand(c.cx - c.r, c.cy - c.r);
    expand(c.cx + c.r, c.cy + c.r);
  }
  if (axesCfg.show) {
    expand(axesCfg.xRange ? axesCfg.xRange[0] : -0.5, axesCfg.yRange ? axesCfg.yRange[0] : -0.5);
    expand(axesCfg.xRange ? axesCfg.xRange[1] : 0.5, axesCfg.yRange ? axesCfg.yRange[1] : 0.5);
  }
  if (!Number.isFinite(minX)) return null;

  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const padX = axesCfg.show ? spanX * 0.14 : spanX * 0.08;
  const padY = axesCfg.show ? spanY * 0.14 : spanY * 0.08;
  minX -= padX; maxX += padX; minY -= padY; maxY += padY;

  const effW = width - padL - padR;
  const effH = height - padT - padB;
  // Uniform scale guarantees circles are round and right angles are 90°!
  const scale = Math.min(effW / Math.max(maxX - minX, 1), effH / Math.max(maxY - minY, 1));
  const cxW = (minX + maxX) / 2;
  const cyW = (minY + maxY) / 2;
  const toScreen = (p: Vec3 | Vec2): Vec2 => ({
    x: width / 2 + (p.x - cxW) * scale,
    y: height / 2 - (p.y - cyW) * scale,
  });

  const parts: string[] = [];
  let hasAux = false;
  let hasHighlight = false;
  let hasDashed = false;

  // Optional Oxy Grid & Axes
  if (axesCfg.show) {
    const stepRaw = Math.max(maxX - minX, maxY - minY) / 7;
    const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(stepRaw, 1e-6))));
    const norm = stepRaw / pow10;
    const step = norm < 1.5 ? pow10 : norm < 3.5 ? 2 * pow10 : norm < 7.5 ? 5 * pow10 : 10 * pow10;

    const gridMinX = Math.floor((cxW - width / (2 * scale)) / step) * step;
    const gridMaxX = Math.ceil((cxW + width / (2 * scale)) / step) * step;
    const gridMinY = Math.floor((cyW - height / (2 * scale)) / step) * step;
    const gridMaxY = Math.ceil((cyW + height / (2 * scale)) / step) * step;

    if (axesCfg.grid !== false) {
      for (let gx = gridMinX; gx <= gridMaxX; gx += step) {
        const s = toScreen({ x: gx, y: 0 });
        if (s.x > padL - 22 && s.x < width - padR + 22) {
          parts.push(`<line x1="${fmt(s.x)}" y1="${padT - 12}" x2="${fmt(s.x)}" y2="${height - padB + 12}" stroke="#e2e8f0" stroke-width="0.9"/>`);
        }
      }
      for (let gy = gridMinY; gy <= gridMaxY; gy += step) {
        const s = toScreen({ x: 0, y: gy });
        if (s.y > padT - 12 && s.y < height - padB + 12) {
          parts.push(`<line x1="${padL - 22}" y1="${fmt(s.y)}" x2="${width - padR + 22}" y2="${fmt(s.y)}" stroke="#e2e8f0" stroke-width="0.9"/>`);
        }
      }
    }

    const origin = toScreen({ x: 0, y: 0 });
    const axisY = Math.max(padT, Math.min(height - padB, origin.y));
    const axisX = Math.max(padL, Math.min(width - padR, origin.x));
    parts.push(`<line x1="${padL - 24}" y1="${fmt(axisY)}" x2="${width - padR + 26}" y2="${fmt(axisY)}" stroke="#334155" stroke-width="1.4" marker-end="url(#gf-arrow-dark)"/>`);
    parts.push(`<line x1="${fmt(axisX)}" y1="${height - padB + 18}" x2="${fmt(axisX)}" y2="${padT - 20}" stroke="#334155" stroke-width="1.4" marker-end="url(#gf-arrow-dark)"/>`);
    parts.push(`<text x="${width - padR + 30}" y="${fmt(axisY + 4)}" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="#0f172a">${escXml(axesCfg.xLabel || 'x')}</text>`);
    parts.push(`<text x="${fmt(axisX + 9)}" y="${padT - 15}" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="#0f172a">${escXml(axesCfg.yLabel || 'y')}</text>`);
    if (origin.x >= padL - 10 && origin.x <= width - padR + 10 && origin.y >= padT - 10 && origin.y <= height - padB + 10) {
      parts.push(`<text x="${fmt(origin.x - 10)}" y="${fmt(origin.y + 14)}" text-anchor="middle" font-family="'Times New Roman', serif" font-size="13" font-style="italic" font-weight="700" fill="#334155">${escXml(axesCfg.originLabel || 'O')}</text>`);
    }
    if (axesCfg.ticks !== false) {
      for (let gx = gridMinX; gx <= gridMaxX; gx += step) {
        if (Math.abs(gx) < step * 0.2) continue;
        const s = toScreen({ x: gx, y: 0 });
        if (s.x > padL - 10 && s.x < width - padR + 10) {
          parts.push(`<line x1="${fmt(s.x)}" y1="${fmt(axisY - 3)}" x2="${fmt(s.x)}" y2="${fmt(axisY + 3)}" stroke="#475569" stroke-width="1"/>`);
          parts.push(`<text x="${fmt(s.x)}" y="${fmt(axisY + 14)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="9.5" fill="#64748b">${fmt(gx, 1)}</text>`);
        }
      }
      for (let gy = gridMinY; gy <= gridMaxY; gy += step) {
        if (Math.abs(gy) < step * 0.2) continue;
        const s = toScreen({ x: 0, y: gy });
        if (s.y > padT - 6 && s.y < height - padB + 6) {
          parts.push(`<line x1="${fmt(axisX - 3)}" y1="${fmt(s.y)}" x2="${fmt(axisX + 3)}" y2="${fmt(s.y)}" stroke="#475569" stroke-width="1"/>`);
          parts.push(`<text x="${fmt(axisX - 7)}" y="${fmt(s.y + 3.5)}" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="9.5" fill="#64748b">${fmt(gy, 1)}</text>`);
        }
      }
    }
  }

  const incidentEdges: Array<[string, string]> = [];

  // Polygons (shaded regions first)
  for (const poly of polygons) {
    const ids = poly.points || poly.vertices || [];
    const pts = ids.map((id) => ptMap.get(id)).filter(Boolean) as ResolvedPoint[];
    if (pts.length < 3) continue;
    const screenPts = pts.map((pt) => toScreen(pt.p));
    const pStr = screenPts.map((s) => `${fmt(s.x)},${fmt(s.y)}`).join(' ');
    const fill = poly.fill || COLOR_FILL_PLANE;
    const opacity = poly.opacity ?? 1;
    const showEdges = poly.showEdges !== false;
    const stroke = showEdges ? (poly.stroke || COLOR_SOLID) : 'none';
    const sw = poly.strokeWidth ?? 1.9;
    parts.push(`<polygon points="${pStr}" fill="${escXml(fill)}" fill-opacity="${opacity}" stroke="${escXml(stroke)}" stroke-width="${sw}" stroke-linejoin="round"${poly.dashed ? ' stroke-dasharray="5,4"' : ''}/>`);
    for (let i = 0; i < pts.length; i++) {
      incidentEdges.push([pts[i].id, pts[(i + 1) % pts.length].id]);
    }
    if (poly.label) {
      const mx = screenPts.reduce((s, q) => s + q.x, 0) / screenPts.length;
      const my = screenPts.reduce((s, q) => s + q.y, 0) / screenPts.length;
      parts.push(`<text x="${fmt(mx)}" y="${fmt(my + 4)}" text-anchor="middle" font-family="'Times New Roman', serif" font-size="12.5" font-style="italic" font-weight="700" fill="${escXml(poly.stroke || COLOR_HIGHLIGHT)}" stroke="#ffffff" stroke-width="3" paint-order="stroke">${escXml(cleanLabelText(poly.label))}</text>`);
    }
  }

  // Circles
  for (const c of resolvedCircles) {
    const sc = toScreen({ x: c.cx, y: c.cy });
    const sr = c.r * scale;
    const attrs = resolveLineAttrs(c.style, c.dashed, c.color || COLOR_HIGHLIGHT, 1.75);
    if (c.style === 'aux') hasAux = true;
    if (c.style === 'dashed' || c.dashed) hasDashed = true;
    parts.push(
      `<circle cx="${fmt(sc.x)}" cy="${fmt(sc.y)}" r="${fmt(sr)}" fill="${escXml(c.fill || 'none')}" fill-opacity="${c.opacity ?? 0.1}" stroke="${escXml(attrs.stroke)}" stroke-width="${attrs.width}"${attrs.dash ? ` stroke-dasharray="${attrs.dash}"` : ''}/>`
    );
    if (c.label) {
      parts.push(`<text x="${fmt(sc.x + sr * 0.72)}" y="${fmt(sc.y - sr * 0.72)}" font-family="'Times New Roman', serif" font-size="12.5" font-style="italic" font-weight="700" fill="${escXml(attrs.stroke)}" stroke="#ffffff" stroke-width="3" paint-order="stroke">${escXml(cleanLabelText(c.label))}</text>`);
    }
  }

  // Arcs
  for (const arc of arcs) {
    const cPt = ptMap.get(arc.center)?.p;
    if (!cPt) continue;
    let rWorld = parseNumericValue(arc.radius);
    if (arc.through) {
      const tp = ptMap.get(arc.through)?.p;
      if (tp) rWorld = Math.hypot(tp.x - cPt.x, tp.y - cPt.y);
    }
    if (!Number.isFinite(rWorld) || rWorld <= EPS) continue;
    const sr = rWorld * scale;
    const sc = toScreen(cPt);
    const a1 = (-arc.startDeg * Math.PI) / 180;
    const a2 = (-arc.endDeg * Math.PI) / 180;
    const sx = sc.x + sr * Math.cos(a1), sy = sc.y + sr * Math.sin(a1);
    const ex = sc.x + sr * Math.cos(a2), ey = sc.y + sr * Math.sin(a2);
    const sweep = Math.abs(arc.endDeg - arc.startDeg) > 180 ? 1 : 0;
    const sweepFlag = arc.endDeg >= arc.startDeg ? 0 : 1;
    parts.push(`<path d="M ${fmt(sx)} ${fmt(sy)} A ${fmt(sr)} ${fmt(sr)} 0 ${sweep} ${sweepFlag} ${fmt(ex)} ${fmt(ey)}" fill="none" stroke="${escXml(arc.color || COLOR_HIGHLIGHT)}" stroke-width="${arc.width ?? 1.7}"${arc.dashed ? ' stroke-dasharray="5,4"' : ''}/>`);
  }

  // Angles (draw under segments/dots so crisp)
  const angles: GeomAngleInput[] = Array.isArray(spec.angles) ? spec.angles : [];
  for (const ang of angles) {
    const v = ptMap.get(ang.vertex)?.p;
    const p1 = ptMap.get(ang.p1)?.p;
    const p2 = ptMap.get(ang.p2)?.p;
    if (v && p1 && p2) {
      parts.push(drawAngleArc2D(toScreen(v), toScreen(p1), toScreen(p2), ang.radius ?? 26, ang.label, ang.color || COLOR_HIGHLIGHT, ang.arcs || 1, ang.fill));
    }
  }

  // Right Angles
  const rightAngles = Array.isArray(spec.rightAngles) ? spec.rightAngles : [];
  for (const ra of rightAngles) {
    const tri = Array.isArray(ra)
      ? { p1: ra[0], vertex: ra[1], p2: ra[2], size: 11, color: COLOR_AUX }
      : ra;
    if (!tri?.vertex || !tri?.p1 || !tri?.p2) continue;
    const v = ptMap.get(tri.vertex)?.p;
    const p1 = ptMap.get(tri.p1)?.p;
    const p2 = ptMap.get(tri.p2)?.p;
    if (v && p1 && p2) {
      parts.push(drawRightAngleProjected(toScreen(v), toScreen(p1), toScreen(p2), tri.size ?? 11, tri.color || COLOR_AUX));
    }
  }

  // Segments / Lines / Rays / Vectors
  for (const seg of segments) {
    const aPt = ptMap.get(seg.from);
    const bPt = ptMap.get(seg.to);
    if (!aPt || !bPt) continue;
    incidentEdges.push([aPt.id, bPt.id]);
    const a = toScreen(aPt.p);
    const b = toScreen(bPt.p);
    const attrs = resolveLineAttrs(seg.style, seg.dashed, seg.color, seg.width);
    if (seg.style === 'aux') hasAux = true;
    if (seg.style === 'highlight') hasHighlight = true;
    if (seg.style === 'dashed' || seg.dashed) hasDashed = true;

    let x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len > EPS && (seg.kind === 'line' || seg.kind === 'ray')) {
      const ext = 34;
      if (seg.kind === 'line') {
        x1 = a.x - (dx / len) * ext; y1 = a.y - (dy / len) * ext;
      }
      x2 = b.x + (dx / len) * ext; y2 = b.y + (dy / len) * ext;
    }

    const marker =
      seg.kind === 'vector'
        ? seg.style === 'aux'
          ? ' marker-end="url(#gf-arrow-red)"'
          : seg.style === 'highlight'
            ? ' marker-end="url(#gf-arrow-blue)"'
            : ' marker-end="url(#gf-arrow-dark)"'
        : '';

    parts.push(
      `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${escXml(attrs.stroke)}" stroke-width="${attrs.width}" stroke-linecap="round"${attrs.dash ? ` stroke-dasharray="${attrs.dash}"` : ''}${marker}/>`
    );

    if (seg.ticks) {
      parts.push(drawTickMarks2D(a, b, seg.ticks, attrs.stroke));
    }

    if (seg.label && len > 8) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const nx = -dy / len, ny = dx / len;
      const side = seg.labelSide === 'right' ? -1 : 1;
      const lx = mx + nx * 13 * side;
      const ly = my + ny * 13 * side + 4;
      parts.push(
        `<text x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="${escXml(attrs.stroke)}" stroke="#ffffff" stroke-width="3.6" paint-order="stroke" stroke-linejoin="round">${escXml(cleanLabelText(seg.label))}</text>`
      );
    }
  }

  // Points & Smart Labels
  const screenPts = Array.from(ptMap.values()).map((pt) => {
    const s = toScreen(pt.p);
    return {
      id: pt.id,
      sx: s.x,
      sy: s.y,
      label: pt.label,
      labelPos: pt.labelPos,
      color: pt.color,
      showDot: pt.showDot,
      hideLabel: pt.hideLabel,
    };
  });
  const centroid: Vec2 = screenPts.length > 0
    ? {
        x: screenPts.reduce((s, q) => s + q.sx, 0) / screenPts.length,
        y: screenPts.reduce((s, q) => s + q.sy, 0) / screenPts.length,
      }
    : { x: width / 2, y: height / 2 };

  parts.push(
    placeSmartLabels(screenPts, incidentEdges, centroid, {
      minX: 14, maxX: width - 14, minY: 16, maxY: height - 14,
    })
  );

  const legendItems: Array<{ label: string; color: string; dashed?: boolean }> = [];
  if (spec.showLegend !== false) {
    if (hasDashed) legendItems.push({ label: 'Đường khuất / chiếu', color: COLOR_HIDDEN, dashed: true });
    if (hasAux) legendItems.push({ label: 'Đường phụ / vuông góc', color: COLOR_AUX });
    if (hasHighlight) legendItems.push({ label: 'Đối tượng chính', color: COLOR_HIGHLIGHT });
  }

  return wrapCardSvg(width, height, parts.join('\n'), spec.title, spec.caption, legendItems);
}

// ============================================================================
// 3D SOLID & OXYZ SPATIAL GEOMETRY RENDERER (Exact hidden dashed edges!)
// ============================================================================
function buildSolidPresetData(solid: GeomSolidPreset): {
  points: GeomPointInput[];
  faces: string[][];
  extraSegments: GeomSegmentInput[];
  extraRightAngles: GeomRightAngleInput[];
  parametricKind?: 'cone' | 'cylinder' | 'sphere';
} {
  const kind = String(solid.kind || '').toLowerCase();
  const labels = Array.isArray(solid.labels) ? solid.labels : [];

  if (kind === 'cone' || kind === 'cylinder' || kind === 'sphere') {
    return { points: [], faces: [], extraSegments: [], extraRightAngles: [], parametricKind: kind };
  }

  if (kind === 'cube' || kind === 'box') {
    const isCube = kind === 'cube';
    const a = Math.max(0.5, parseNumericValue(solid.a ?? (isCube ? 4 : 5)) || 4);
    const b = Math.max(0.5, parseNumericValue(solid.b ?? (isCube ? a : 3.4)) || 3.4);
    const h = Math.max(0.5, parseNumericValue(solid.h ?? solid.c ?? (isCube ? a : 3.6)) || 3.6);
    const L = labels.length >= 8 ? labels : ['A', 'B', 'C', 'D', "A'", "B'", "C'", "D'"];
    const pts: GeomPointInput[] = [
      { id: L[0], x: 0, y: 0, z: 0 },
      { id: L[1], x: b, y: 0, z: 0 },
      { id: L[2], x: b, y: a, z: 0 },
      { id: L[3], x: 0, y: a, z: 0 },
      { id: L[4], x: 0, y: 0, z: h },
      { id: L[5], x: b, y: 0, z: h },
      { id: L[6], x: b, y: a, z: h },
      { id: L[7], x: 0, y: a, z: h },
    ];
    const faces = [
      [L[0], L[1], L[2], L[3]],
      [L[4], L[5], L[6], L[7]],
      [L[0], L[1], L[5], L[4]],
      [L[1], L[2], L[6], L[5]],
      [L[2], L[3], L[7], L[6]],
      [L[3], L[0], L[4], L[7]],
    ];
    const extraSegments: GeomSegmentInput[] = [];
    if (solid.showDiagonals) {
      extraSegments.push({ from: L[0], to: L[2], style: 'dashed' }, { from: L[1], to: L[3], style: 'dashed' });
    }
    return { points: pts, faces, extraSegments, extraRightAngles: [] };
  }

  if (kind === 'prism_tri') {
    const a = Math.max(0.5, parseNumericValue(solid.a ?? 4.2) || 4.2);
    const b = Math.max(0.5, parseNumericValue(solid.b ?? 3.2) || 3.2);
    const h = Math.max(0.5, parseNumericValue(solid.h ?? 4.5) || 4.5);
    const L = labels.length >= 6 ? labels : ['A', 'B', 'C', "A'", "B'", "C'"];
    const pts: GeomPointInput[] = [
      { id: L[0], x: 0, y: 0, z: 0 },
      { id: L[1], x: b, y: a * 0.35, z: 0 },
      { id: L[2], x: 0, y: a, z: 0 },
      { id: L[3], x: 0, y: 0, z: h },
      { id: L[4], x: b, y: a * 0.35, z: h },
      { id: L[5], x: 0, y: a, z: h },
    ];
    const faces = [
      [L[0], L[1], L[2]],
      [L[3], L[4], L[5]],
      [L[0], L[1], L[4], L[3]],
      [L[1], L[2], L[5], L[4]],
      [L[2], L[0], L[3], L[5]],
    ];
    return { points: pts, faces, extraSegments: [], extraRightAngles: [] };
  }

  if (kind === 'pyramid_sa' || kind === 'pyramid_regular' || kind === 'pyramid_parallelogram' || kind === 'pyramid_trapezoid') {
    const a = Math.max(0.5, parseNumericValue(solid.a ?? 4.6) || 4.6);
    const b = Math.max(0.5, parseNumericValue(solid.b ?? 3.2) || 3.2);
    const h = Math.max(0.5, parseNumericValue(solid.h ?? 4.6) || 4.6);
    const L = labels.length >= 5 ? labels : ['S', 'A', 'B', 'C', 'D'];
    // Standard SGK orientation: A (back-left), B (front-left), C (front-right), D (back-right)
    const A = { x: 0, y: 0, z: 0 };
    const B = { x: b, y: kind === 'pyramid_parallelogram' ? -0.4 : 0, z: 0 };
    const C = { x: b, y: kind === 'pyramid_trapezoid' ? a * 0.58 : (kind === 'pyramid_parallelogram' ? a - 0.4 : a), z: 0 };
    const D = { x: 0, y: a, z: 0 };
    let S = { x: 0, y: 0, z: h };
    const extraSegments: GeomSegmentInput[] = [];
    const extraRightAngles: GeomRightAngleInput[] = [];

    if (kind === 'pyramid_sa') {
      S = { x: A.x, y: A.y, z: h };
      extraRightAngles.push({ vertex: L[1], p1: L[0], p2: L[2] });
      extraRightAngles.push({ vertex: L[1], p1: L[0], p2: L[4] });
    } else if (kind === 'pyramid_regular') {
      S = { x: b / 2, y: a / 2, z: h };
      extraSegments.push({ from: L[1], to: L[3], style: 'dashed' }, { from: L[2], to: L[4], style: 'dashed' });
      extraSegments.push({ from: L[0], to: 'O', style: 'dashed' });
      extraRightAngles.push({ vertex: 'O', p1: L[0], p2: L[3] });
    } else {
      S = { x: b * 0.15, y: a * 0.25, z: h };
      if (solid.showDiagonals) {
        extraSegments.push({ from: L[1], to: L[3], style: 'dashed' }, { from: L[2], to: L[4], style: 'dashed' });
      }
    }

    const pts: GeomPointInput[] = [
      { id: L[0], ...S },
      { id: L[1], ...A },
      { id: L[2], ...B },
      { id: L[3], ...C },
      { id: L[4], ...D },
    ];
    if (kind === 'pyramid_regular') {
      pts.push({ id: 'O', x: b / 2, y: a / 2, z: 0 });
    }
    const faces = [
      [L[1], L[2], L[3], L[4]],
      [L[0], L[1], L[2]],
      [L[0], L[2], L[3]],
      [L[0], L[3], L[4]],
      [L[0], L[4], L[1]],
    ];
    return { points: pts, faces, extraSegments, extraRightAngles };
  }

  // Tetrahedrons & Triangular Pyramids
  const a = Math.max(0.5, parseNumericValue(solid.a ?? 4.5) || 4.5);
  const h = Math.max(0.5, parseNumericValue(solid.h ?? 4.2) || 4.2);
  const L = labels.length >= 4 ? labels : ['S', 'A', 'B', 'C'];
  const A = { x: 0, y: 0, z: 0 };
  const B = { x: a * 0.72, y: a * 0.42, z: 0 };
  const C = { x: 0, y: a, z: 0 };
  let S = { x: a * 0.24, y: a * 0.47, z: h };
  const extraSegments: GeomSegmentInput[] = [];
  const extraRightAngles: GeomRightAngleInput[] = [];
  const pts: GeomPointInput[] = [];

  if (kind === 'pyramid_tri_sa') {
    S = { x: A.x, y: A.y, z: h };
    extraRightAngles.push({ vertex: L[1], p1: L[0], p2: L[2] });
    extraRightAngles.push({ vertex: L[1], p1: L[0], p2: L[3] });
  } else if (kind === 'pyramid_tri_regular') {
    const gx = (A.x + B.x + C.x) / 3;
    const gy = (A.y + B.y + C.y) / 3;
    S = { x: gx, y: gy, z: h };
    pts.push({ id: 'H', x: gx, y: gy, z: 0 });
    extraSegments.push({ from: L[0], to: 'H', style: 'dashed' });
    extraRightAngles.push({ vertex: 'H', p1: L[0], p2: L[2] });
  }

  pts.unshift(
    { id: L[0], ...S },
    { id: L[1], ...A },
    { id: L[2], ...B },
    { id: L[3], ...C }
  );
  const faces = [
    [L[1], L[2], L[3]],
    [L[0], L[1], L[2]],
    [L[0], L[2], L[3]],
    [L[0], L[3], L[1]],
  ];
  return { points: pts, faces, extraSegments, extraRightAngles };
}

function renderParametricCurvedSolid3D(spec: GeometryDiagramSpec): string {
  const solid = spec.solid!;
  const width = Math.max(380, Math.min(680, Number(spec.width) || 520));
  const height = Math.max(290, Math.min(480, Number(spec.height) || 340));
  const parts: string[] = [];
  const cx = width / 2;
  const kind = solid.kind;
  const rLabel = solid.rLabel || (solid.r ? `R = ${solid.r}` : 'r');
  const hLabel = solid.hLabel || (solid.h ? `h = ${solid.h}` : 'h');
  const lLabel = solid.lLabel || 'l';

  if (kind === 'cone') {
    const r = Math.max(0.5, parseNumericValue(solid.r ?? 3) || 3);
    const h = Math.max(0.5, parseNumericValue(solid.h ?? 4.5) || 4.5);
    const scale = Math.min(130 / r, 185 / h);
    const rx = Math.max(75, Math.min(145, r * scale));
    const ry = Math.round(rx * 0.28);
    const pxH = Math.max(115, Math.min(205, h * scale));
    const baseY = height - 62;
    const apexY = baseY - pxH;

    // Subtle shaded cone body
    parts.push(`<path d="M ${fmt(cx)} ${fmt(apexY)} L ${fmt(cx - rx)} ${fmt(baseY)} A ${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(cx + rx)} ${fmt(baseY)} Z" fill="url(#gf-cone-grad)" stroke="none"/>`);
    // Back dashed arc
    parts.push(`<path d="M ${fmt(cx - rx)} ${fmt(baseY)} A ${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(cx + rx)} ${fmt(baseY)}" fill="none" stroke="${COLOR_HIDDEN}" stroke-width="1.5" stroke-dasharray="5,4"/>`);
    // Front solid arc
    parts.push(`<path d="M ${fmt(cx - rx)} ${fmt(baseY)} A ${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(cx + rx)} ${fmt(baseY)}" fill="none" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    // Slant edges
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(apexY)}" x2="${fmt(cx - rx)}" y2="${fmt(baseY)}" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(apexY)}" x2="${fmt(cx + rx)}" y2="${fmt(baseY)}" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    // Height SO (dashed)
    if (solid.showHeight !== false) {
      parts.push(`<line x1="${fmt(cx)}" y1="${fmt(apexY)}" x2="${fmt(cx)}" y2="${fmt(baseY)}" stroke="${COLOR_AUX}" stroke-width="1.6" stroke-dasharray="5,3.5"/>`);
      parts.push(`<text x="${fmt(cx - 10)}" y="${fmt((apexY + baseY) / 2)}" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="${COLOR_AUX}" stroke="#ffffff" stroke-width="3.2" paint-order="stroke">${escXml(cleanLabelText(hLabel))}</text>`);
    }
    // Radius OA (dashed)
    if (solid.showRadius !== false) {
      parts.push(`<line x1="${fmt(cx)}" y1="${fmt(baseY)}" x2="${fmt(cx + rx)}" y2="${fmt(baseY)}" stroke="${COLOR_HIGHLIGHT}" stroke-width="1.7" stroke-dasharray="5,3.5"/>`);
      parts.push(`<text x="${fmt(cx + rx / 2)}" y="${fmt(baseY + 17)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="${COLOR_HIGHLIGHT}" stroke="#ffffff" stroke-width="3.2" paint-order="stroke">${escXml(cleanLabelText(rLabel))}</text>`);
    }
    if (solid.showSlant !== false) {
      parts.push(`<text x="${fmt(cx + rx / 2 + 12)}" y="${fmt((apexY + baseY) / 2 - 4)}" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="${COLOR_SOLID}" stroke="#ffffff" stroke-width="3.2" paint-order="stroke">${escXml(cleanLabelText(lLabel))}</text>`);
    }
    // Right angle at O
    parts.push(drawRightAngleProjected({ x: cx, y: baseY }, { x: cx, y: apexY }, { x: cx + rx, y: baseY }, 10, COLOR_AUX));
    // Vertices
    parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(apexY)}" r="3.2" fill="${COLOR_SOLID}"/>`);
    parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(baseY)}" r="3" fill="${COLOR_SOLID}"/>`);
    parts.push(`<circle cx="${fmt(cx + rx)}" cy="${fmt(baseY)}" r="3" fill="${COLOR_SOLID}"/>`);
    parts.push(`<text x="${fmt(cx)}" y="${fmt(apexY - 12)}" text-anchor="middle" font-family="'Times New Roman', serif" font-size="15" font-style="italic" font-weight="700" fill="${COLOR_SOLID}">${escXml(solid.apex || 'S')}</text>`);
    parts.push(`<text x="${fmt(cx - 12)}" y="${fmt(baseY + 16)}" text-anchor="end" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="${COLOR_SOLID}">${escXml(solid.center || 'O')}</text>`);
    parts.push(`<text x="${fmt(cx + rx + 13)}" y="${fmt(baseY + 5)}" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="${COLOR_SOLID}">${escXml(solid.basePoint || 'A')}</text>`);

    return wrapCardSvg(width, height, parts.join('\n'), spec.title, spec.caption, [
      { label: 'Cạnh / đường sinh thấy', color: COLOR_SOLID },
      { label: 'Nét khuất', color: COLOR_HIDDEN, dashed: true },
      { label: 'Đường cao', color: COLOR_AUX, dashed: true },
    ]);
  }

  if (kind === 'cylinder') {
    const r = Math.max(0.5, parseNumericValue(solid.r ?? 3) || 3);
    const h = Math.max(0.5, parseNumericValue(solid.h ?? 4.5) || 4.5);
    const scale = Math.min(118 / r, 175 / h);
    const rx = Math.max(70, Math.min(132, r * scale));
    const ry = Math.round(rx * 0.27);
    const pxH = Math.max(110, Math.min(185, h * scale));
    const topY = (height - pxH) / 2 - 4;
    const botY = topY + pxH;

    parts.push(`<path d="M ${fmt(cx - rx)} ${fmt(topY)} L ${fmt(cx - rx)} ${fmt(botY)} A ${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(cx + rx)} ${fmt(botY)} L ${fmt(cx + rx)} ${fmt(topY)} Z" fill="url(#gf-cone-grad)" stroke="none"/>`);
    parts.push(`<ellipse cx="${fmt(cx)}" cy="${fmt(topY)}" rx="${fmt(rx)}" ry="${fmt(ry)}" fill="#eff6ff" fill-opacity="0.7" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    parts.push(`<path d="M ${fmt(cx - rx)} ${fmt(botY)} A ${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(cx + rx)} ${fmt(botY)}" fill="none" stroke="${COLOR_HIDDEN}" stroke-width="1.5" stroke-dasharray="5,4"/>`);
    parts.push(`<path d="M ${fmt(cx - rx)} ${fmt(botY)} A ${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(cx + rx)} ${fmt(botY)}" fill="none" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    parts.push(`<line x1="${fmt(cx - rx)}" y1="${fmt(topY)}" x2="${fmt(cx - rx)}" y2="${fmt(botY)}" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    parts.push(`<line x1="${fmt(cx + rx)}" y1="${fmt(topY)}" x2="${fmt(cx + rx)}" y2="${fmt(botY)}" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(topY)}" x2="${fmt(cx)}" y2="${fmt(botY)}" stroke="${COLOR_AUX}" stroke-width="1.6" stroke-dasharray="5,3.5"/>`);
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(botY)}" x2="${fmt(cx + rx)}" y2="${fmt(botY)}" stroke="${COLOR_HIGHLIGHT}" stroke-width="1.7" stroke-dasharray="5,3.5"/>`);
    parts.push(drawRightAngleProjected({ x: cx, y: botY }, { x: cx, y: topY }, { x: cx + rx, y: botY }, 10, COLOR_AUX));
    parts.push(`<text x="${fmt(cx - 10)}" y="${fmt((topY + botY) / 2)}" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="${COLOR_AUX}" stroke="#ffffff" stroke-width="3.2" paint-order="stroke">${escXml(cleanLabelText(hLabel))}</text>`);
    parts.push(`<text x="${fmt(cx + rx / 2)}" y="${fmt(botY + 17)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="${COLOR_HIGHLIGHT}" stroke="#ffffff" stroke-width="3.2" paint-order="stroke">${escXml(cleanLabelText(rLabel))}</text>`);
    parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(topY)}" r="3" fill="${COLOR_SOLID}"/>`);
    parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(botY)}" r="3" fill="${COLOR_SOLID}"/>`);
    parts.push(`<text x="${fmt(cx - 10)}" y="${fmt(topY - 9)}" text-anchor="end" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="${COLOR_SOLID}">${escXml(solid.topCenter || "O'")}</text>`);
    parts.push(`<text x="${fmt(cx - 10)}" y="${fmt(botY + 15)}" text-anchor="end" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="${COLOR_SOLID}">${escXml(solid.center || 'O')}</text>`);

    return wrapCardSvg(width, height, parts.join('\n'), spec.title, spec.caption, [
      { label: 'Đường sinh / đáy thấy', color: COLOR_SOLID },
      { label: 'Nét khuất', color: COLOR_HIDDEN, dashed: true },
      { label: 'Trục chiều cao', color: COLOR_AUX, dashed: true },
    ]);
  }

  // Sphere
  const cy = height / 2;
  const pxR = Math.min(width, height) * 0.34;
  parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(pxR)}" fill="url(#gf-sphere-grad)" stroke="${COLOR_SOLID}" stroke-width="2"/>`);
  if (solid.showEquator !== false) {
    const ry = pxR * 0.28;
    parts.push(`<path d="M ${fmt(cx - pxR)} ${fmt(cy)} A ${fmt(pxR)} ${fmt(ry)} 0 0 1 ${fmt(cx + pxR)} ${fmt(cy)}" fill="none" stroke="${COLOR_HIDDEN}" stroke-width="1.5" stroke-dasharray="5,4"/>`);
    parts.push(`<path d="M ${fmt(cx - pxR)} ${fmt(cy)} A ${fmt(pxR)} ${fmt(ry)} 0 0 0 ${fmt(cx + pxR)} ${fmt(cy)}" fill="none" stroke="${COLOR_SOLID}" stroke-width="1.8"/>`);
  }
  if (solid.sectionRatio && solid.sectionRatio > 0 && solid.sectionRatio < 0.92) {
    const dy = pxR * solid.sectionRatio;
    const sr = Math.sqrt(Math.max(0, pxR * pxR - dy * dy));
    const sry = sr * 0.28;
    const sy = cy - dy;
    parts.push(`<ellipse cx="${fmt(cx)}" cy="${fmt(sy)}" rx="${fmt(sr)}" ry="${fmt(sry)}" fill="${COLOR_FILL_PLANE}" stroke="${COLOR_HIGHLIGHT}" stroke-width="1.7"/>`);
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(cy)}" x2="${fmt(cx)}" y2="${fmt(sy)}" stroke="${COLOR_AUX}" stroke-width="1.5" stroke-dasharray="4,3"/>`);
    parts.push(`<line x1="${fmt(cx)}" y1="${fmt(sy)}" x2="${fmt(cx + sr)}" y2="${fmt(sy)}" stroke="${COLOR_HIGHLIGHT}" stroke-width="1.6"/>`);
    parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(sy)}" r="2.8" fill="${COLOR_HIGHLIGHT}"/>`);
    if (solid.sectionLabel) {
      parts.push(`<text x="${fmt(cx + sr + 8)}" y="${fmt(sy + 4)}" font-family="'Times New Roman', serif" font-size="12.5" font-style="italic" font-weight="700" fill="${COLOR_HIGHLIGHT}">${escXml(cleanLabelText(solid.sectionLabel))}</text>`);
    }
  }
  // Radius
  parts.push(`<line x1="${fmt(cx)}" y1="${fmt(cy)}" x2="${fmt(cx + pxR * 0.78)}" y2="${fmt(cy - pxR * 0.62)}" stroke="${COLOR_AUX}" stroke-width="1.7" stroke-dasharray="4,3"/>`);
  parts.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="3.2" fill="${COLOR_SOLID}"/>`);
  parts.push(`<text x="${fmt(cx - 10)}" y="${fmt(cy + 16)}" text-anchor="end" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="${COLOR_SOLID}">${escXml(solid.center || 'O')}</text>`);
  parts.push(`<text x="${fmt(cx + pxR * 0.36)}" y="${fmt(cy - pxR * 0.42)}" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="${COLOR_AUX}" stroke="#ffffff" stroke-width="3" paint-order="stroke">${escXml(cleanLabelText(rLabel))}</text>`);
  return wrapCardSvg(width, height, parts.join('\n'), spec.title, spec.caption);
}

function render3D(spec: GeometryDiagramSpec): string | null {
  if (spec.solid && ['cone', 'cylinder', 'sphere'].includes(String(spec.solid.kind).toLowerCase())) {
    return renderParametricCurvedSolid3D(spec);
  }

  const width = Math.max(380, Math.min(720, Number(spec.width) || 560));
  const height = Math.max(300, Math.min(540, Number(spec.height) || 370));
  const padL = 52, padR = 52, padT = 42, padB = 42;

  const preset = spec.solid ? buildSolidPresetData(spec.solid) : null;
  const userPoints = normalizePointList(spec.points);
  const combinedInputs = preset ? [...preset.points, ...userPoints] : userPoints;
  const ptMap = resolveAllPoints(combinedInputs, true);

  const axes3dCfg: GeomAxes3D = typeof spec.axes3d === 'boolean' ? { show: spec.axes3d } : (spec.axes3d || {});
  const faces: string[][] = Array.isArray(spec.faces) && spec.faces.length > 0
    ? spec.faces
    : preset?.faces || [];

  if (ptMap.size === 0 && !axes3dCfg.show) return null;

  // Vietnamese SGK oblique cavalier projection:
  // x goes forward-left (~215 deg), y goes right, z goes straight up!
  const projCfg = spec.projection || {};
  const projType = projCfg.type || 'cavalier';

  let project3D: (p: Vec3) => Vec2;
  let viewDir: Vec3;

  if (projType === 'orbit' || projCfg.azimuthDeg !== undefined || projCfg.elevationDeg !== undefined) {
    const az = ((projCfg.azimuthDeg ?? 38) * Math.PI) / 180;
    const el = ((projCfg.elevationDeg ?? 22) * Math.PI) / 180;
    const cosA = Math.cos(az), sinA = Math.sin(az);
    const cosE = Math.cos(el), sinE = Math.sin(el);
    // Camera vector pointing FROM origin TO viewer
    viewDir = { x: cosE * cosA, y: cosE * sinA, z: sinE };
    const rightVec = norm3({ x: -sinA, y: cosA, z: 0 });
    const upVec = cross3(viewDir, rightVec);
    project3D = (p: Vec3): Vec2 => ({
      x: dot3(p, rightVec),
      y: dot3(p, upVec),
    });
  } else if (projType === 'isometric') {
    const az = (35 * Math.PI) / 180;
    const el = (24 * Math.PI) / 180;
    viewDir = { x: Math.cos(el) * Math.cos(az), y: Math.cos(el) * Math.sin(az), z: Math.sin(el) };
    const rightVec = norm3({ x: -Math.sin(az), y: Math.cos(az), z: 0 });
    const upVec = cross3(viewDir, rightVec);
    project3D = (p: Vec3): Vec2 => ({ x: dot3(p, rightVec), y: dot3(p, upVec) });
  } else {
    // Classic Vietnamese SGK Cavalier Projection:
    // y axis -> right (+X screen), z axis -> up (+Y screen), x axis -> down-left (foreshorten 0.48 at 218°)
    const k = projCfg.foreshorten ?? 0.52;
    const ang = ((projCfg.depthAngleDeg ?? 218) * Math.PI) / 180;
    const dxX = k * Math.cos(ang);
    const dyX = k * Math.sin(ang);
    project3D = (p: Vec3): Vec2 => ({
      x: p.y + p.x * dxX,
      y: p.z + p.x * dyX,
    });
    // View ray matching cavalier foreshortening direction (viewer sits front-right-slightly-above)
    viewDir = norm3({ x: 1, y: 0.46, z: 0.42 });
  }

  // Gather all points + optional Oxyz endpoints for bounding box
  const rawProjected: Vec2[] = [];
  for (const pt of ptMap.values()) {
    rawProjected.push(project3D(pt.p));
    if (axes3dCfg.show && (axes3dCfg.dropLines || pt.dropToPlane)) {
      rawProjected.push(project3D({ x: pt.p.x, y: pt.p.y, z: 0 }));
    }
  }
  let axisLen = parseNumericValue(axes3dCfg.length);
  if (axes3dCfg.show) {
    if (!Number.isFinite(axisLen) || axisLen <= 0) {
      let maxCoord = 3;
      for (const pt of ptMap.values()) {
        maxCoord = Math.max(maxCoord, Math.abs(pt.p.x), Math.abs(pt.p.y), Math.abs(pt.p.z));
      }
      axisLen = Math.max(2.5, maxCoord * 1.28);
    }
    rawProjected.push(
      project3D({ x: 0, y: 0, z: 0 }),
      project3D({ x: axisLen, y: 0, z: 0 }),
      project3D({ x: 0, y: axisLen, z: 0 }),
      project3D({ x: 0, y: 0, z: axisLen })
    );
  }

  if (rawProjected.length === 0) return null;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const q of rawProjected) {
    minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x);
    minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y);
  }
  const spanX = Math.max(maxX - minX, 1);
  const spanY = Math.max(maxY - minY, 1);
  const scale = Math.min((width - padL - padR) / spanX, (height - padT - padB) / spanY);
  const cxW = (minX + maxX) / 2;
  const cyW = (minY + maxY) / 2;
  const toScreen = (p: Vec3): Vec2 => {
    const pr = project3D(p);
    return {
      x: width / 2 + (pr.x - cxW) * scale,
      y: height / 2 - (pr.y - cyW) * scale,
    };
  };

  // Compute polyhedron centroid & outward face visibility for EXACT dashed hidden edges!
  const allPolyVerts = new Set<string>();
  for (const f of faces) for (const id of f) if (ptMap.has(id)) allPolyVerts.add(id);
  let polyCentroid: Vec3 = { x: 0, y: 0, z: 0 };
  if (allPolyVerts.size > 0) {
    for (const id of allPolyVerts) polyCentroid = add3(polyCentroid, ptMap.get(id)!.p);
    polyCentroid = scale3(polyCentroid, 1 / allPolyVerts.size);
  }

  const edgeKey = (a: string, b: string) => (a < b ? `${a}\0${b}` : `${b}\0${a}`);
  const edgeFrontCount = new Map<string, number>();
  const edgeFaceList = new Map<string, boolean[]>();
  const polyEdges: Array<[string, string]> = [];
  const seenEdge = new Set<string>();

  for (const f of faces) {
    const pts = f.map((id) => ptMap.get(id)?.p).filter(Boolean) as Vec3[];
    if (pts.length < 3) continue;
    // Compute face normal pointing OUTWARD from polyhedron centroid
    const fCenter = scale3(pts.reduce((acc, q) => add3(acc, q), { x: 0, y: 0, z: 0 }), 1 / pts.length);
    let normal = norm3(cross3(sub3(pts[1], pts[0]), sub3(pts[2], pts[0])));
    if (dot3(normal, sub3(fCenter, polyCentroid)) < 0) {
      normal = scale3(normal, -1);
    }
    const isFront = dot3(normal, viewDir) > 0.02;

    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      if (!ptMap.has(a) || !ptMap.has(b)) continue;
      const k = edgeKey(a, b);
      if (!seenEdge.has(k)) {
        seenEdge.add(k);
        polyEdges.push([a, b]);
      }
      const list = edgeFaceList.get(k) || [];
      list.push(isFront);
      edgeFaceList.set(k, list);
      if (isFront) edgeFrontCount.set(k, (edgeFrontCount.get(k) || 0) + 1);
    }
  }

  const parts: string[] = [];
  let hasDashed = false;
  let hasAux = false;
  let hasHighlight = false;

  // Optional Oxyz Coordinate Axes
  if (axes3dCfg.show) {
    const O = toScreen({ x: 0, y: 0, z: 0 });
    const X = toScreen({ x: axisLen, y: 0, z: 0 });
    const Y = toScreen({ x: 0, y: axisLen, z: 0 });
    const Z = toScreen({ x: 0, y: 0, z: axisLen });
    parts.push(`<line x1="${fmt(O.x)}" y1="${fmt(O.y)}" x2="${fmt(X.x)}" y2="${fmt(X.y)}" stroke="#334155" stroke-width="1.45" marker-end="url(#gf-arrow-dark)"/>`);
    parts.push(`<line x1="${fmt(O.x)}" y1="${fmt(O.y)}" x2="${fmt(Y.x)}" y2="${fmt(Y.y)}" stroke="#334155" stroke-width="1.45" marker-end="url(#gf-arrow-dark)"/>`);
    parts.push(`<line x1="${fmt(O.x)}" y1="${fmt(O.y)}" x2="${fmt(Z.x)}" y2="${fmt(Z.y)}" stroke="#334155" stroke-width="1.45" marker-end="url(#gf-arrow-dark)"/>`);
    parts.push(`<text x="${fmt(X.x - 10)}" y="${fmt(X.y + 14)}" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="#0f172a">${escXml(axes3dCfg.xLabel || 'x')}</text>`);
    parts.push(`<text x="${fmt(Y.x + 10)}" y="${fmt(Y.y + 4)}" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="#0f172a">${escXml(axes3dCfg.yLabel || 'y')}</text>`);
    parts.push(`<text x="${fmt(Z.x + 9)}" y="${fmt(Z.y + 4)}" font-family="'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" fill="#0f172a">${escXml(axes3dCfg.zLabel || 'z')}</text>`);
    parts.push(`<text x="${fmt(O.x - 12)}" y="${fmt(O.y - 6)}" font-family="'Times New Roman', serif" font-size="13.5" font-style="italic" font-weight="700" fill="#334155">${escXml(axes3dCfg.originLabel || 'O')}</text>`);

    // Coordinate drop-lines for Oxyz points
    for (const pt of ptMap.values()) {
      const doDrop = axes3dCfg.dropLines || pt.dropToPlane;
      if (doDrop && Math.abs(pt.p.z) > 1e-3 && (Math.abs(pt.p.x) > 1e-3 || Math.abs(pt.p.y) > 1e-3)) {
        const sP = toScreen(pt.p);
        const sXY = toScreen({ x: pt.p.x, y: pt.p.y, z: 0 });
        parts.push(`<line x1="${fmt(sP.x)}" y1="${fmt(sP.y)}" x2="${fmt(sXY.x)}" y2="${fmt(sXY.y)}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4,3"/>`);
        parts.push(`<circle cx="${fmt(sXY.x)}" cy="${fmt(sXY.y)}" r="2" fill="#94a3b8"/>`);
        if (Math.abs(pt.p.x) > 1e-3 && Math.abs(pt.p.y) > 1e-3) {
          const sX = toScreen({ x: pt.p.x, y: 0, z: 0 });
          const sY = toScreen({ x: 0, y: pt.p.y, z: 0 });
          parts.push(`<line x1="${fmt(sXY.x)}" y1="${fmt(sXY.y)}" x2="${fmt(sX.x)}" y2="${fmt(sX.y)}" stroke="#94a3b8" stroke-width="1.1" stroke-dasharray="3,3"/>`);
          parts.push(`<line x1="${fmt(sXY.x)}" y1="${fmt(sXY.y)}" x2="${fmt(sY.x)}" y2="${fmt(sY.y)}" stroke="#94a3b8" stroke-width="1.1" stroke-dasharray="3,3"/>`);
        }
        hasDashed = true;
      }
    }
  }

  // Shaded planes / cross-sections (polygons)
  const polygons: GeomPolygonInput[] = Array.isArray(spec.polygons) ? spec.polygons : [];
  for (const poly of polygons) {
    const ids = poly.points || poly.vertices || [];
    const pts = ids.map((id) => ptMap.get(id)?.p).filter(Boolean) as Vec3[];
    if (pts.length < 3) continue;
    const screen = pts.map(toScreen);
    const pStr = screen.map((q) => `${fmt(q.x)},${fmt(q.y)}`).join(' ');
    const fill = poly.fill || COLOR_FILL_HIGHLIGHT;
    const stroke = poly.showEdges !== false ? (poly.stroke || COLOR_AUX) : 'none';
    parts.push(`<polygon points="${pStr}" fill="${escXml(fill)}" fill-opacity="${poly.opacity ?? 1}" stroke="${escXml(stroke)}" stroke-width="${poly.strokeWidth ?? 1.4}" stroke-linejoin="round"${poly.dashed ? ' stroke-dasharray="5,3.5"' : ''}/>`);
    if (poly.stroke === COLOR_AUX || !poly.stroke) hasAux = true;
    if (poly.label) {
      const mx = screen.reduce((s, q) => s + q.x, 0) / screen.length;
      const my = screen.reduce((s, q) => s + q.y, 0) / screen.length;
      parts.push(`<text x="${fmt(mx)}" y="${fmt(my + 4)}" text-anchor="middle" font-family="'Times New Roman', serif" font-size="12" font-style="italic" font-weight="700" fill="${escXml(poly.stroke || COLOR_AUX)}" stroke="#ffffff" stroke-width="3" paint-order="stroke">${escXml(cleanLabelText(poly.label))}</text>`);
    }
  }

  // Gather explicit segment overrides so auto-poly edges don't double-draw
  const userSegments: GeomSegmentInput[] = [
    ...(preset?.extraSegments || []),
    ...(Array.isArray(spec.segments) ? spec.segments : []),
  ];
  const explicitOverride = new Map<string, GeomSegmentInput>();
  for (const seg of userSegments) {
    explicitOverride.set(edgeKey(seg.from, seg.to), seg);
  }

  const incidentEdges: Array<[string, string]> = [];

  // Layer 1: Dashed hidden polyhedron edges
  for (const [a, b] of polyEdges) {
    const k = edgeKey(a, b);
    if (explicitOverride.has(k)) continue;
    const isFront = (edgeFrontCount.get(k) || 0) > 0;
    if (isFront) continue;
    const sa = toScreen(ptMap.get(a)!.p);
    const sb = toScreen(ptMap.get(b)!.p);
    parts.push(`<line x1="${fmt(sa.x)}" y1="${fmt(sa.y)}" x2="${fmt(sb.x)}" y2="${fmt(sb.y)}" stroke="${COLOR_HIDDEN}" stroke-width="1.45" stroke-dasharray="5,4" stroke-linecap="round"/>`);
    incidentEdges.push([a, b]);
    hasDashed = true;
  }

  // Layer 2: Solid visible polyhedron edges
  for (const [a, b] of polyEdges) {
    const k = edgeKey(a, b);
    if (explicitOverride.has(k)) continue;
    const isFront = (edgeFrontCount.get(k) || 0) > 0;
    if (!isFront) continue;
    const sa = toScreen(ptMap.get(a)!.p);
    const sb = toScreen(ptMap.get(b)!.p);
    parts.push(`<line x1="${fmt(sa.x)}" y1="${fmt(sa.y)}" x2="${fmt(sb.x)}" y2="${fmt(sb.y)}" stroke="${COLOR_SOLID}" stroke-width="1.95" stroke-linecap="round"/>`);
    incidentEdges.push([a, b]);
  }

  // Layer 3: Explicit user / construction segments
  for (const seg of userSegments) {
    const aPt = ptMap.get(seg.from);
    const bPt = ptMap.get(seg.to);
    if (!aPt || !bPt) continue;
    incidentEdges.push([aPt.id, bPt.id]);
    const k = edgeKey(seg.from, seg.to);
    const isHiddenFaceEdge = edgeFaceList.has(k) && (edgeFrontCount.get(k) || 0) === 0;
    // If style is 'auto' and not on a front poly face, default to dashed (interior/hidden line!)
    const isInterior = !edgeFaceList.has(k) && faces.length >= 4;
    const attrs = resolveLineAttrs(seg.style, seg.dashed, seg.color, seg.width, isHiddenFaceEdge || isInterior);
    if (seg.style === 'aux') hasAux = true;
    if (seg.style === 'highlight') hasHighlight = true;
    if (attrs.dash) hasDashed = true;

    const sa = toScreen(aPt.p);
    const sb = toScreen(bPt.p);
    const marker =
      seg.kind === 'vector'
        ? seg.style === 'aux'
          ? ' marker-end="url(#gf-arrow-red)"'
          : seg.style === 'highlight'
            ? ' marker-end="url(#gf-arrow-blue)"'
            : ' marker-end="url(#gf-arrow-dark)"'
        : '';
    parts.push(
      `<line x1="${fmt(sa.x)}" y1="${fmt(sa.y)}" x2="${fmt(sb.x)}" y2="${fmt(sb.y)}" stroke="${escXml(attrs.stroke)}" stroke-width="${attrs.width}" stroke-linecap="round"${attrs.dash ? ` stroke-dasharray="${attrs.dash}"` : ''}${marker}/>`
    );
    if (seg.ticks) parts.push(drawTickMarks2D(sa, sb, seg.ticks, attrs.stroke));
    if (seg.label) {
      const mx = (sa.x + sb.x) / 2, my = (sa.y + sb.y) / 2;
      const dx = sb.x - sa.x, dy = sb.y - sa.y;
      const len = Math.hypot(dx, dy) || 1;
      const lx = mx + (-dy / len) * 12;
      const ly = my + (dx / len) * 12 + 4;
      parts.push(`<text x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11.5" font-weight="700" fill="${escXml(attrs.stroke)}" stroke="#ffffff" stroke-width="3.6" paint-order="stroke" stroke-linejoin="round">${escXml(cleanLabelText(seg.label))}</text>`);
    }
  }

  // Layer 4: Projected 3D right angles (parallelogram symbols matching SGK!)
  const rightAngles = [
    ...(preset?.extraRightAngles || []),
    ...(Array.isArray(spec.rightAngles) ? spec.rightAngles : []),
  ];
  for (const ra of rightAngles) {
    const tri = Array.isArray(ra)
      ? { p1: ra[0], vertex: ra[1], p2: ra[2], size: 11, color: COLOR_AUX }
      : ra;
    if (!tri?.vertex || !tri?.p1 || !tri?.p2) continue;
    const v = ptMap.get(tri.vertex)?.p;
    const p1 = ptMap.get(tri.p1)?.p;
    const p2 = ptMap.get(tri.p2)?.p;
    if (v && p1 && p2) {
      parts.push(drawRightAngleProjected(toScreen(v), toScreen(p1), toScreen(p2), tri.size ?? 11, tri.color || COLOR_AUX));
    }
  }

  // Layer 5: Projected 3D angles
  const angles: GeomAngleInput[] = Array.isArray(spec.angles) ? spec.angles : [];
  for (const ang of angles) {
    const v = ptMap.get(ang.vertex)?.p;
    const p1 = ptMap.get(ang.p1)?.p;
    const p2 = ptMap.get(ang.p2)?.p;
    if (v && p1 && p2) {
      parts.push(drawAngleArc2D(toScreen(v), toScreen(p1), toScreen(p2), ang.radius ?? 24, ang.label, ang.color || COLOR_HIGHLIGHT, ang.arcs || 1, ang.fill));
    }
  }

  // Layer 6: Vertices & Smart Labels
  const screenPts = Array.from(ptMap.values()).map((pt) => {
    const s = toScreen(pt.p);
    return {
      id: pt.id, sx: s.x, sy: s.y, label: pt.label, labelPos: pt.labelPos, color: pt.color, showDot: pt.showDot, hideLabel: pt.hideLabel,
    };
  });
  const centroid2D: Vec2 = screenPts.length > 0
    ? {
        x: screenPts.reduce((s, q) => s + q.sx, 0) / screenPts.length,
        y: screenPts.reduce((s, q) => s + q.sy, 0) / screenPts.length,
      }
    : { x: width / 2, y: height / 2 };

  parts.push(
    placeSmartLabels(screenPts, incidentEdges, centroid2D, {
      minX: 16, maxX: width - 16, minY: 18, maxY: height - 16,
    })
  );

  const legendItems: Array<{ label: string; color: string; dashed?: boolean }> = [];
  if (spec.showLegend !== false) {
    legendItems.push({ label: 'Cạnh thấy', color: COLOR_SOLID });
    if (hasDashed) legendItems.push({ label: 'Cạnh khuất / chiếu', color: COLOR_HIDDEN, dashed: true });
    if (hasAux) legendItems.push({ label: 'Đường phụ / thiết diện', color: COLOR_AUX });
    if (hasHighlight) legendItems.push({ label: 'Đối tượng xét', color: COLOR_HIGHLIGHT });
  }

  return wrapCardSvg(width, height, parts.join('\n'), spec.title, spec.caption, legendItems);
}

// ============================================================================
// PUBLIC DISPATCHER & RESILIENT `[GEOM_FIG:{...}]` PARSER
// ============================================================================
export function renderGeometryDiagramSvg(spec: GeometryDiagramSpec): string | null {
  if (!spec || typeof spec !== 'object') return null;
  try {
    const pts = normalizePointList(spec.points);
    const inferred3D =
      Boolean(spec.axes3d) ||
      Boolean(spec.solid) ||
      (Array.isArray(spec.faces) && spec.faces.length >= 3) ||
      pts.some((pt) => pt.z !== undefined && pt.z !== null && Number.isFinite(parseNumericValue(pt.z)));

    const mode = spec.mode === '3d' ? '3d' : spec.mode === '2d' ? '2d' : inferred3D ? '3d' : '2d';
    const svg = mode === '3d' ? render3D(spec) : render2D(spec);
    if (!svg) return null;
    if (/\b(?:NaN|Infinity)\b/.test(svg)) return null;
    return svg;
  } catch (err) {
    console.warn('[geometryDiagramRenderer] Failed to render spec:', err);
    return null;
  }
}

function encodeSvgWrapper(svg: string): string {
  const b64 =
    typeof btoa !== 'undefined'
      ? btoa(encodeURIComponent(svg))
      : Buffer.from(encodeURIComponent(svg)).toString('base64');
  return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
}

function tryParseGeomJson(rawJson: string): GeometryDiagramSpec | null {
  const cleaned = rawJson
    .trim()
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // Convert accidental raw math expressions like sqrt(3) or -sqrt(2) inside numeric JSON slots? Only fix bare trailing tokens safely
    .replace(/:\s*\+?(-?\d*\.?\d+)\s*\/\s*(\d*\.?\d+)\s*(?=[,}\]])/g, (_m, a, b) => {
      const den = Number(b);
      return den ? `: ${Number(a) / den}` : `: 0`;
    });

  try {
    return JSON.parse(cleaned);
  } catch {
    try {
      const fixedBackslash = cleaned.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
      return JSON.parse(fixedBackslash);
    } catch {
      return null;
    }
  }
}

/**
 * Replaces balanced `[GEOM_FIG:{...}]` markers with mathematically exact
 * `<svg-wrapper data-svg="..."></svg-wrapper>` blocks.
 * Gracefully hides incomplete markers while streaming so raw JSON never flashes on screen.
 */
export function resolveGeometryFiguresInText(input: string, isStreaming = false): string {
  if (!input || !/GEOM_FIG\s*:/i.test(input)) return input;
  const markerRegex = /`?\[GEOM_FIG\s*:\s*/gi;
  let out = '';
  let cursor = 0;

  while (cursor < input.length) {
    markerRegex.lastIndex = cursor;
    const match = markerRegex.exec(input);
    if (!match) {
      out += input.slice(cursor);
      break;
    }

    const startIdx = match.index;
    out += input.slice(cursor, startIdx);

    let jsonStart = match.index + match[0].length;
    while (jsonStart < input.length && (input[jsonStart] === '$' || /\s/.test(input[jsonStart]))) {
      jsonStart++;
    }
    if (input[jsonStart] !== '{') {
      out += input.slice(startIdx, match.index + match[0].length);
      cursor = match.index + match[0].length;
      continue;
    }

    let depth = 0;
    let inStr = false;
    let esc = false;
    let jsonEnd = -1;

    for (let i = jsonStart; i < input.length; i++) {
      const ch = input[i];
      if (esc) { esc = false; continue; }
      if (ch === '\\' && inStr) { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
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
      if (isStreaming) {
        out += '\n\n*(📐 Đang dựng hình vẽ hình học chính xác...)*\n\n';
      }
      cursor = input.length;
      break;
    }

    let rawJson = input.slice(jsonStart, jsonEnd + 1);
    if (rawJson.includes('$')) {
      rawJson = rawJson.replace(/(?<!\\)\$/g, '');
    }
    let afterEnd = jsonEnd + 1;
    while (afterEnd < input.length && (input[afterEnd] === '$' || /\s/.test(input[afterEnd]))) afterEnd++;
    if (input[afterEnd] === ']') afterEnd++;
    if (input[afterEnd] === '`') afterEnd++;

    const spec = tryParseGeomJson(rawJson);
    const svg = spec ? renderGeometryDiagramSvg(spec) : null;
    if (svg) {
      out += encodeSvgWrapper(svg);
    }
    cursor = afterEnd;
  }

  return out;
}
