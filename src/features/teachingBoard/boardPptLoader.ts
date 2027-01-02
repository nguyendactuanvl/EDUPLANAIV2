import JSZip from 'jszip';
import type { BoardPage } from './types';
import { convertMetafileToPngDataUrl } from './metafileRenderer';

const PPT_TARGET_WIDTH = 1600;
const EMU_PER_PT = 12700;

interface RgbColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface Transform2D {
  x: number;
  y: number;
  cx: number;
  cy: number;
  rot: number; // radians
  flipH: boolean;
  flipV: boolean;
}

interface GroupTransform {
  x: number;
  y: number;
  cx: number;
  cy: number;
  chOffX: number;
  chOffY: number;
  chExtX: number;
  chExtY: number;
  rot: number;
  flipH: boolean;
  flipV: boolean;
}

interface ThemeContext {
  colors: Record<string, string>;
  majorFont: string;
  minorFont: string;
  majorEaFont: string;
  minorEaFont: string;
  fillStyleLst: Element[];
  lnStyleLst: Element[];
  bgFillStyleLst: Element[];
}

interface TextRunStyle {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  fontSizePt: number;
  fontFamily: string;
  color: string;
  baseline: number; // >0 superscript, <0 subscript
  letterSpacingPt: number;
  caps: 'none' | 'all' | 'small';
}

interface ParsedParagraph {
  align: 'left' | 'center' | 'right' | 'justify';
  bullet: string | null;
  bulletColor: string | null;
  bulletSizePct: number;
  lineSpacing: number;
  lineSpacingPt: number | null;
  spaceBeforePt: number;
  spaceAfterPt: number;
  marginLeftPt: number;
  indentPt: number;
  runs: TextRunStyle[];
}

interface PlaceholderStyleRef {
  xfrm: Element | null;
  bodyPr: Element | null;
  lstStyle: Element | null;
  txStyle: Element | null;
}

interface SlideLayoutContext {
  layoutDoc: Document | null;
  masterDoc: Document | null;
  theme: ThemeContext;
  slideNumber: number;
  tableStyles: Map<string, Element>;
}

interface ZipLookup {
  zip: JSZip;
  byLower: Map<string, JSZip.JSZipObject>;
}

type RelsMap = Record<string, string>;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function getLocalName(node: Element): string {
  return node.localName || node.tagName.replace(/^[^:]+:/, '');
}

function getDirectChildren(parent: Element | Document, name: string): Element[] {
  const out: Element[] = [];
  const children = parent.childNodes;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType === 1 && getLocalName(ch as Element) === name) {
      out.push(ch as Element);
    }
  }
  return out;
}

function getFirstChild(parent: Element | Document, name: string): Element | null {
  const children = parent.childNodes;
  for (let i = 0; i < children.length; i++) {
    const ch = children[i];
    if (ch.nodeType === 1 && getLocalName(ch as Element) === name) {
      return ch as Element;
    }
  }
  return null;
}

function getDescendant(parent: Element | Document, name: string): Element | null {
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (getLocalName(all[i]) === name) {
      return all[i];
    }
  }
  return null;
}

function getDescendants(parent: Element | Document, name: string): Element[] {
  const out: Element[] = [];
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (getLocalName(all[i]) === name) {
      out.push(all[i]);
    }
  }
  return out;
}

function getAttr(el: Element | null | undefined, name: string): string | null {
  if (!el) return null;
  if (el.hasAttribute(name)) return el.getAttribute(name);
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    if (attr.localName === name || attr.name === name || attr.name.endsWith(`:${name}`)) {
      return attr.value;
    }
  }
  return null;
}

function getRelAttr(el: Element | null | undefined, localName: string): string | null {
  if (!el) return null;
  const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const nsVal = el.getAttributeNS(REL_NS, localName);
  if (nsVal) return nsVal;
  const prefixed = el.getAttribute(`r:${localName}`);
  if (prefixed) return prefixed;
  for (let i = 0; i < el.attributes.length; i++) {
    const attr = el.attributes[i];
    if (attr.localName === localName || attr.name.endsWith(`:${localName}`)) {
      return attr.value;
    }
  }
  return null;
}

function parseXml(xmlText: string): Document | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length > 0) return null;
    return doc;
  } catch {
    return null;
  }
}

function buildZipLookup(zip: JSZip): ZipLookup {
  const byLower = new Map<string, JSZip.JSZipObject>();
  zip.forEach((relativePath, file) => {
    const clean = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
    byLower.set(clean.toLowerCase(), file);
    try {
      const decoded = decodeURIComponent(clean);
      byLower.set(decoded.toLowerCase(), file);
    } catch {
      // ignore invalid percent-encoding
    }
  });
  return { zip, byLower };
}

function findZipFile(lookup: ZipLookup, rawPath: string): JSZip.JSZipObject | null {
  if (!rawPath) return null;
  const clean = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const exact = lookup.zip.file(clean);
  if (exact) return exact;
  const lower = lookup.byLower.get(clean.toLowerCase());
  if (lower) return lower;
  try {
    const decoded = decodeURIComponent(clean);
    return lookup.zip.file(decoded) || lookup.byLower.get(decoded.toLowerCase()) || null;
  } catch {
    return null;
  }
}

function normalizeZipPath(baseFilePath: string, target: string): string {
  if (!target) return '';
  let clean = target.replace(/\\/g, '/').trim();
  if (/^(https?:|mailto:|file:|data:)/i.test(clean)) return '';
  if (clean.startsWith('/')) return clean.replace(/^\/+/, '');
  const baseParts = baseFilePath.replace(/\\/g, '/').split('/').slice(0, -1);
  const relParts = clean.split('/');
  const resolved = [...baseParts];
  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') resolved.pop();
    else resolved.push(part);
  }
  return resolved.join('/');
}

async function loadRelsDoc(lookup: ZipLookup, xmlPath: string): Promise<Document | null> {
  const clean = xmlPath.replace(/\\/g, '/');
  const slashIdx = clean.lastIndexOf('/');
  const dir = slashIdx >= 0 ? clean.slice(0, slashIdx) : '';
  const name = slashIdx >= 0 ? clean.slice(slashIdx + 1) : clean;
  const relsPath = dir ? `${dir}/_rels/${name}.rels` : `_rels/${name}.rels`;
  const file = findZipFile(lookup, relsPath);
  if (!file) return null;
  return parseXml(await file.async('string'));
}

function relsDocToMap(doc: Document | null, xmlPath: string): RelsMap {
  const map: RelsMap = {};
  if (!doc) return map;
  const rels = doc.getElementsByTagName('*');
  for (let i = 0; i < rels.length; i++) {
    const el = rels[i];
    if (getLocalName(el) !== 'Relationship') continue;
    const mode = getAttr(el, 'TargetMode') || '';
    if (mode.toLowerCase() === 'external') continue;
    const id = getAttr(el, 'Id');
    const target = getAttr(el, 'Target');
    if (id && target) {
      const normalized = normalizeZipPath(xmlPath, target);
      if (normalized) map[id] = normalized;
    }
  }
  return map;
}

function getRelByType(relsXml: Document | null, basePath: string, typeSubstr: string): string | null {
  if (!relsXml) return null;
  const nodes = relsXml.getElementsByTagName('*');
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (getLocalName(el) !== 'Relationship') continue;
    if ((getAttr(el, 'TargetMode') || '').toLowerCase() === 'external') continue;
    const type = getAttr(el, 'Type') || '';
    const target = getAttr(el, 'Target') || '';
    if (type.includes(typeSubstr) && target) {
      const normalized = normalizeZipPath(basePath, target);
      if (normalized) return normalized;
    }
  }
  return null;
}

function getAllRelsByType(relsXml: Document | null, basePath: string, typeSubstr: string): string[] {
  const out: string[] = [];
  if (!relsXml) return out;
  const nodes = relsXml.getElementsByTagName('*');
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (getLocalName(el) !== 'Relationship') continue;
    if ((getAttr(el, 'TargetMode') || '').toLowerCase() === 'external') continue;
    const type = getAttr(el, 'Type') || '';
    const target = getAttr(el, 'Target') || '';
    if (type.includes(typeSubstr) && target) {
      const normalized = normalizeZipPath(basePath, target);
      if (normalized) out.push(normalized);
    }
  }
  return out;
}

function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
    a: 1,
  };
}

function rgbToCss(c: RgbColor): string {
  const r = Math.max(0, Math.min(255, Math.round(c.r)));
  const g = Math.max(0, Math.min(255, Math.round(c.g)));
  const b = Math.max(0, Math.min(255, Math.round(c.b)));
  if (c.a >= 0.995) {
    return `rgb(${r}, ${g}, ${b})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, c.a)).toFixed(3)})`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function applyColorModifiers(base: RgbColor, clrNode: Element): RgbColor {
  let { r, g, b, a } = base;
  const lumModNode = getFirstChild(clrNode, 'lumMod');
  const lumOffNode = getFirstChild(clrNode, 'lumOff');
  const satModNode = getFirstChild(clrNode, 'satMod');
  const satOffNode = getFirstChild(clrNode, 'satOff');
  const hueOffNode = getFirstChild(clrNode, 'hueOff');
  const tintNode = getFirstChild(clrNode, 'tint');
  const shadeNode = getFirstChild(clrNode, 'shade');
  const alphaNode = getFirstChild(clrNode, 'alpha');

  if (lumModNode || lumOffNode || satModNode || satOffNode || hueOffNode) {
    let [h, s, l] = rgbToHsl(r, g, b);
    if (hueOffNode) {
      h = (h + parseFloat(getAttr(hueOffNode, 'val') || '0') / (60000 * 360)) % 1;
      if (h < 0) h += 1;
    }
    if (satModNode) s *= parseFloat(getAttr(satModNode, 'val') || '100000') / 100000;
    if (satOffNode) s += parseFloat(getAttr(satOffNode, 'val') || '0') / 100000;
    if (lumModNode) l *= parseFloat(getAttr(lumModNode, 'val') || '100000') / 100000;
    if (lumOffNode) l += parseFloat(getAttr(lumOffNode, 'val') || '0') / 100000;
    s = Math.max(0, Math.min(1, s));
    l = Math.max(0, Math.min(1, l));
    [r, g, b] = hslToRgb(h, s, l);
  }

  if (tintNode) {
    const val = parseFloat(getAttr(tintNode, 'val') || '100000') / 100000;
    r = r + (255 - r) * (1 - val);
    g = g + (255 - g) * (1 - val);
    b = b + (255 - b) * (1 - val);
  }

  if (shadeNode) {
    const val = parseFloat(getAttr(shadeNode, 'val') || '100000') / 100000;
    r = r * val;
    g = g * val;
    b = b * val;
  }

  if (alphaNode) {
    const val = parseFloat(getAttr(alphaNode, 'val') || '100000') / 100000;
    a *= val;
  }

  return { r, g, b, a };
}

const DEFAULT_THEME_COLORS: Record<string, string> = {
  dk1: '000000',
  lt1: 'FFFFFF',
  dk2: '1F2937',
  lt2: 'F1F5F9',
  accent1: '2563EB',
  accent2: 'EA580C',
  accent3: '64748B',
  accent4: 'D97706',
  accent5: '0284C7',
  accent6: '16A34A',
  hlink: '2563EB',
  folHlink: '7C3AED',
  tx1: '000000',
  tx2: '1F2937',
  bg1: 'FFFFFF',
  bg2: 'F1F5F9',
};

function parseTheme(doc: Document | null): ThemeContext {
  const colors: Record<string, string> = { ...DEFAULT_THEME_COLORS };
  let majorFont = '"Segoe UI", Arial, sans-serif';
  let minorFont = '"Segoe UI", Arial, sans-serif';
  let majorEaFont = '';
  let minorEaFont = '';
  const fillStyleLst: Element[] = [];
  const lnStyleLst: Element[] = [];
  const bgFillStyleLst: Element[] = [];
  if (!doc) {
    return { colors, majorFont, minorFont, majorEaFont, minorEaFont, fillStyleLst, lnStyleLst, bgFillStyleLst };
  }

  const clrScheme = getDescendant(doc, 'clrScheme');
  if (clrScheme) {
    for (let i = 0; i < clrScheme.childNodes.length; i++) {
      const node = clrScheme.childNodes[i];
      if (node.nodeType !== 1) continue;
      const el = node as Element;
      const name = getLocalName(el);
      const srgb = getFirstChild(el, 'srgbClr');
      const sys = getFirstChild(el, 'sysClr');
      const hex = getAttr(srgb, 'val') || getAttr(sys, 'lastClr') || getAttr(sys, 'val');
      if (hex && /^[0-9a-fA-F]{6}$/.test(hex)) {
        colors[name] = hex;
      }
    }
    if (colors.dk1) colors.tx1 = colors.dk1;
    if (colors.dk2) colors.tx2 = colors.dk2;
    if (colors.lt1) colors.bg1 = colors.lt1;
    if (colors.lt2) colors.bg2 = colors.lt2;
  }

  const majorFontEl = getDescendant(doc, 'majorFont');
  const minorFontEl = getDescendant(doc, 'minorFont');
  const mj = getAttr(majorFontEl ? getFirstChild(majorFontEl, 'latin') : null, 'typeface');
  const mn = getAttr(minorFontEl ? getFirstChild(minorFontEl, 'latin') : null, 'typeface');
  const mjEa = getAttr(majorFontEl ? getFirstChild(majorFontEl, 'ea') : null, 'typeface');
  const mnEa = getAttr(minorFontEl ? getFirstChild(minorFontEl, 'ea') : null, 'typeface');
  if (mj && !mj.startsWith('+')) majorFont = `"${mj}", "Segoe UI", Arial, sans-serif`;
  if (mn && !mn.startsWith('+')) minorFont = `"${mn}", "Segoe UI", Arial, sans-serif`;
  if (mjEa && !mjEa.startsWith('+')) majorEaFont = mjEa;
  if (mnEa && !mnEa.startsWith('+')) minorEaFont = mnEa;

  const fmtScheme = getDescendant(doc, 'fmtScheme');
  if (fmtScheme) {
    const fLst = getFirstChild(fmtScheme, 'fillStyleLst');
    if (fLst) {
      for (let i = 0; i < fLst.childNodes.length; i++) {
        if (fLst.childNodes[i].nodeType === 1) fillStyleLst.push(fLst.childNodes[i] as Element);
      }
    }
    const lLst = getFirstChild(fmtScheme, 'lnStyleLst');
    if (lLst) {
      for (let i = 0; i < lLst.childNodes.length; i++) {
        if (lLst.childNodes[i].nodeType === 1) lnStyleLst.push(lLst.childNodes[i] as Element);
      }
    }
    const bLst = getFirstChild(fmtScheme, 'bgFillStyleLst');
    if (bLst) {
      for (let i = 0; i < bLst.childNodes.length; i++) {
        if (bLst.childNodes[i].nodeType === 1) bgFillStyleLst.push(bLst.childNodes[i] as Element);
      }
    }
  }

  return { colors, majorFont, minorFont, majorEaFont, minorEaFont, fillStyleLst, lnStyleLst, bgFillStyleLst };
}

function parseColorRgb(
  container: Element | null | undefined,
  theme: ThemeContext,
  phClrOverride?: RgbColor | null
): RgbColor | null {
  if (!container) return null;
  const srgb = getFirstChild(container, 'srgbClr');
  if (srgb) {
    const val = getAttr(srgb, 'val');
    const base = val ? hexToRgb(val) : null;
    if (base) return applyColorModifiers(base, srgb);
  }
  const scheme = getFirstChild(container, 'schemeClr');
  if (scheme) {
    const key = getAttr(scheme, 'val') || '';
    if (key === 'phClr' && phClrOverride) {
      return applyColorModifiers({ ...phClrOverride }, scheme);
    }
    const mapped =
      key === 'phClr'
        ? theme.colors.accent1
        : theme.colors[key] || theme.colors.tx1 || '000000';
    const base = hexToRgb(mapped);
    if (base) return applyColorModifiers(base, scheme);
  }
  const sys = getFirstChild(container, 'sysClr');
  if (sys) {
    const val = getAttr(sys, 'lastClr') || getAttr(sys, 'val');
    const base = val ? hexToRgb(val) : null;
    if (base) return applyColorModifiers(base, sys);
  }
  const scrgb = getFirstChild(container, 'scrgbClr');
  if (scrgb) {
    const r = (parseFloat(getAttr(scrgb, 'r') || '0') / 100000) * 255;
    const g = (parseFloat(getAttr(scrgb, 'g') || '0') / 100000) * 255;
    const b = (parseFloat(getAttr(scrgb, 'b') || '0') / 100000) * 255;
    return applyColorModifiers({ r, g, b, a: 1 }, scrgb);
  }
  const prst = getFirstChild(container, 'prstClr');
  if (prst) {
    const val = getAttr(prst, 'val');
    if (val) {
      const alphaNode = getFirstChild(prst, 'alpha');
      if (alphaNode) {
        const tmp = document.createElement('canvas').getContext('2d');
        if (tmp) {
          tmp.fillStyle = val;
          const hex = tmp.fillStyle;
          const base = hexToRgb(hex);
          if (base) return applyColorModifiers(base, prst);
        }
      }
      return null;
    }
  }
  return null;
}

function resolveColorNode(
  container: Element | null | undefined,
  theme: ThemeContext,
  phClrOverride?: RgbColor | null
): string | null {
  if (!container) return null;
  const rgb = parseColorRgb(container, theme, phClrOverride);
  if (rgb) return rgbToCss(rgb);
  const prst = getFirstChild(container, 'prstClr');
  if (prst) {
    const val = getAttr(prst, 'val');
    if (val) return val;
  }
  return null;
}

function parseColorCssLuminance(cssColor: string): number | null {
  const m = cssColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) {
    return (0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3])) / 255;
  }
  const rgb = hexToRgb(cssColor);
  if (rgb) {
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  }
  return null;
}

function parseXfrm(xfrm: Element | null | undefined, groupStack: GroupTransform[]): Transform2D | null {
  if (!xfrm) return null;
  const off = getFirstChild(xfrm, 'off');
  const ext = getFirstChild(xfrm, 'ext');
  if (!off || !ext) return null;

  let x = parseFloat(getAttr(off, 'x') || '0');
  let y = parseFloat(getAttr(off, 'y') || '0');
  let cx = parseFloat(getAttr(ext, 'cx') || '0');
  let cy = parseFloat(getAttr(ext, 'cy') || '0');
  let rot = (parseFloat(getAttr(xfrm, 'rot') || '0') / 60000) * (Math.PI / 180);
  let flipH = getAttr(xfrm, 'flipH') === '1' || getAttr(xfrm, 'flipH') === 'true';
  let flipV = getAttr(xfrm, 'flipV') === '1' || getAttr(xfrm, 'flipV') === 'true';

  // Apply nested group transforms bottom-up
  for (let i = groupStack.length - 1; i >= 0; i--) {
    const g = groupStack[i];
    const scaleX = g.chExtX > 0 ? g.cx / g.chExtX : 1;
    const scaleY = g.chExtY > 0 ? g.cy / g.chExtY : 1;
    x = g.x + (x - g.chOffX) * scaleX;
    y = g.y + (y - g.chOffY) * scaleY;
    cx *= scaleX;
    cy *= scaleY;
    if (g.flipH) {
      x = g.x + g.cx - (x - g.x) - cx;
      flipH = !flipH;
    }
    if (g.flipV) {
      y = g.y + g.cy - (y - g.y) - cy;
      flipV = !flipV;
    }
    if (g.rot) {
      const gCx = g.x + g.cx / 2;
      const gCy = g.y + g.cy / 2;
      const sCx = x + cx / 2 - gCx;
      const sCy = y + cy / 2 - gCy;
      const cosR = Math.cos(g.rot);
      const sinR = Math.sin(g.rot);
      const rCx = gCx + sCx * cosR - sCy * sinR;
      const rCy = gCy + sCx * sinR + sCy * cosR;
      x = rCx - cx / 2;
      y = rCy - cy / 2;
      rot += g.rot;
    }
  }

  return { x, y, cx, cy, rot, flipH, flipV };
}

function parseGroupTransform(xfrm: Element | null | undefined): GroupTransform | null {
  if (!xfrm) return null;
  const off = getFirstChild(xfrm, 'off');
  const ext = getFirstChild(xfrm, 'ext');
  const chOff = getFirstChild(xfrm, 'chOff');
  const chExt = getFirstChild(xfrm, 'chExt');
  if (!off || !ext) return null;
  const x = parseFloat(getAttr(off, 'x') || '0');
  const y = parseFloat(getAttr(off, 'y') || '0');
  const cx = parseFloat(getAttr(ext, 'cx') || '0');
  const cy = parseFloat(getAttr(ext, 'cy') || '0');
  return {
    x,
    y,
    cx,
    cy,
    chOffX: parseFloat(getAttr(chOff, 'x') || String(x)),
    chOffY: parseFloat(getAttr(chOff, 'y') || String(y)),
    chExtX: parseFloat(getAttr(chExt, 'cx') || String(cx)),
    chExtY: parseFloat(getAttr(chExt, 'cy') || String(cy)),
    rot: (parseFloat(getAttr(xfrm, 'rot') || '0') / 60000) * (Math.PI / 180),
    flipH: getAttr(xfrm, 'flipH') === '1' || getAttr(xfrm, 'flipH') === 'true',
    flipV: getAttr(xfrm, 'flipV') === '1' || getAttr(xfrm, 'flipV') === 'true',
  };
}

/**
 * Find matching placeholder shape in slideLayout or slideMaster for a slide shape's `<p:ph>`.
 */
function findPlaceholderInDoc(doc: Document | null, phType: string | null, phIdx: string | null): Element | null {
  if (!doc) return null;
  const spTree = getDescendant(doc, 'spTree');
  if (!spTree) return null;
  const candidates = getDirectChildren(spTree, 'sp');
  let typeMatch: Element | null = null;
  let normalizedType = phType || '';
  if (normalizedType === 'ctrTitle') normalizedType = 'title';
  if (normalizedType === 'subTitle') normalizedType = 'body';

  for (const sp of candidates) {
    const ph = getDescendant(sp, 'ph');
    if (!ph) continue;
    const cIdx = getAttr(ph, 'idx');
    const cType = getAttr(ph, 'type') || '';
    if (phIdx && cIdx && phIdx === cIdx) {
      return sp;
    }
    if (phType && cType === phType && !typeMatch) {
      typeMatch = sp;
    } else if (
      normalizedType &&
      (cType === normalizedType || (normalizedType === 'body' && cType === '')) &&
      !typeMatch
    ) {
      typeMatch = sp;
    }
  }
  return typeMatch;
}

function resolvePlaceholderRef(node: Element, layoutCtx: SlideLayoutContext | undefined): PlaceholderStyleRef {
  if (!layoutCtx) return { xfrm: null, bodyPr: null, lstStyle: null, txStyle: null };
  const ph = getDescendant(node, 'ph');
  if (!ph) return { xfrm: null, bodyPr: null, lstStyle: null, txStyle: null };
  const phType = getAttr(ph, 'type');
  const phIdx = getAttr(ph, 'idx');

  const layoutSp = findPlaceholderInDoc(layoutCtx.layoutDoc, phType, phIdx);
  const masterSp = findPlaceholderInDoc(layoutCtx.masterDoc, phType, phIdx);

  const lSpPr = layoutSp ? getFirstChild(layoutSp, 'spPr') : null;
  const mSpPr = masterSp ? getFirstChild(masterSp, 'spPr') : null;
  const lTxBody = layoutSp ? getFirstChild(layoutSp, 'txBody') : null;
  const mTxBody = masterSp ? getFirstChild(masterSp, 'txBody') : null;

  let txStyle: Element | null = null;
  const masterTxStyles = layoutCtx.masterDoc ? getDescendant(layoutCtx.masterDoc, 'txStyles') : null;
  if (masterTxStyles) {
    if (phType === 'title' || phType === 'ctrTitle') {
      txStyle = getFirstChild(masterTxStyles, 'titleStyle');
    } else if (phType === 'body' || phType === 'subTitle' || phType === 'obj' || !phType) {
      txStyle = getFirstChild(masterTxStyles, 'bodyStyle');
    } else {
      txStyle = getFirstChild(masterTxStyles, 'otherStyle');
    }
  }

  return {
    xfrm:
      (lSpPr ? getFirstChild(lSpPr, 'xfrm') : null) ||
      (mSpPr ? getFirstChild(mSpPr, 'xfrm') : null),
    bodyPr:
      (lTxBody ? getFirstChild(lTxBody, 'bodyPr') : null) ||
      (mTxBody ? getFirstChild(mTxBody, 'bodyPr') : null),
    lstStyle:
      (lTxBody ? getFirstChild(lTxBody, 'lstStyle') : null) ||
      (mTxBody ? getFirstChild(mTxBody, 'lstStyle') : null),
    txStyle,
  };
}

function getLevelPPr(container: Element | null | undefined, lvl: number): Element | null {
  if (!container) return null;
  return getFirstChild(container, `lvl${lvl + 1}pPr`) || getFirstChild(container, 'defPPr');
}

function extractMathText(node: Element): string {
  const name = getLocalName(node);
  if (name === 't') return node.textContent || '';
  if (name === 'f') {
    const num = getFirstChild(node, 'num');
    const den = getFirstChild(node, 'den');
    const nTxt = num ? extractMathText(num).trim() : '';
    const dTxt = den ? extractMathText(den).trim() : '';
    return `(${nTxt})/(${dTxt})`;
  }
  if (name === 'sSup' || name === 'sup') {
    const e = getFirstChild(node, 'e');
    const sup = getFirstChild(node, 'sup');
    if (name === 'sup' && !e) {
      let s = '';
      for (let i = 0; i < node.childNodes.length; i++) {
        if (node.childNodes[i].nodeType === 1) s += extractMathText(node.childNodes[i] as Element);
      }
      return s;
    }
    return `${e ? extractMathText(e) : ''}^${sup ? extractMathText(sup) : ''}`;
  }
  if (name === 'sSub' || name === 'sub') {
    const e = getFirstChild(node, 'e');
    const sub = getFirstChild(node, 'sub');
    if (name === 'sub' && !e) {
      let s = '';
      for (let i = 0; i < node.childNodes.length; i++) {
        if (node.childNodes[i].nodeType === 1) s += extractMathText(node.childNodes[i] as Element);
      }
      return s;
    }
    return `${e ? extractMathText(e) : ''}_${sub ? extractMathText(sub) : ''}`;
  }
  if (name === 'sSubSup') {
    const e = getFirstChild(node, 'e');
    const sub = getFirstChild(node, 'sub');
    const sup = getFirstChild(node, 'sup');
    return `${e ? extractMathText(e) : ''}_${sub ? extractMathText(sub) : ''}^${sup ? extractMathText(sup) : ''}`;
  }
  if (name === 'rad') {
    const deg = getFirstChild(node, 'deg');
    const e = getFirstChild(node, 'e');
    const degTxt = deg ? extractMathText(deg).trim() : '';
    const baseTxt = e ? extractMathText(e) : '';
    return degTxt ? `^${degTxt}√(${baseTxt})` : `√(${baseTxt})`;
  }
  if (name === 'acc') {
    // Accent: vector arrow, hat, tilde, bar, etc.
    const accPr = getFirstChild(node, 'accPr');
    const chr = accPr ? getAttr(getFirstChild(accPr, 'chr'), 'val') : null;
    const e = getFirstChild(node, 'e');
    const inner = e ? extractMathText(e).trim() : '';
    if (!inner) return '';
    if (chr === '\u20D7' || chr === '→' || chr === '⃗' || !chr) {
      return inner.length === 1 ? `${inner}\u20D7` : `vec(${inner})`;
    }
    if (chr === '\u0302' || chr === '^') return `${inner}\u0302`;
    if (chr === '\u0304' || chr === '¯') return `${inner}\u0304`;
    return `${inner}${chr}`;
  }
  if (name === 'bar') {
    const e = getFirstChild(node, 'e');
    const inner = e ? extractMathText(e).trim() : '';
    return inner.length === 1 ? `${inner}\u0304` : `(${inner})̄`;
  }
  if (name === 'd') {
    // Delimiters: (), [], {}, ||
    const dPr = getFirstChild(node, 'dPr');
    const begChr = getAttr(dPr ? getFirstChild(dPr, 'begChr') : null, 'val') ?? '(';
    const endChr = getAttr(dPr ? getFirstChild(dPr, 'endChr') : null, 'val') ?? ')';
    const sepChr = getAttr(dPr ? getFirstChild(dPr, 'sepChr') : null, 'val') ?? '|';
    const parts = getDirectChildren(node, 'e').map((e) => extractMathText(e).trim());
    return `${begChr}${parts.join(sepChr)}${endChr}`;
  }
  if (name === 'nary') {
    const naryPr = getFirstChild(node, 'naryPr');
    const chr = getAttr(naryPr ? getFirstChild(naryPr, 'chr') : null, 'val') || '∫';
    const sub = getFirstChild(node, 'sub');
    const sup = getFirstChild(node, 'sup');
    const e = getFirstChild(node, 'e');
    const sTxt = sub ? extractMathText(sub).trim() : '';
    const pTxt = sup ? extractMathText(sup).trim() : '';
    const eTxt = e ? extractMathText(e).trim() : '';
    return `${chr}${sTxt ? `_${sTxt}` : ''}${pTxt ? `^${pTxt}` : ''} ${eTxt}`;
  }
  if (name === 'limLow') {
    const e = getFirstChild(node, 'e');
    const lim = getFirstChild(node, 'lim');
    return `${e ? extractMathText(e).trim() : ''}_${lim ? extractMathText(lim).trim() : ''}`;
  }
  if (name === 'limUpp') {
    const e = getFirstChild(node, 'e');
    const lim = getFirstChild(node, 'lim');
    return `${e ? extractMathText(e).trim() : ''}^${lim ? extractMathText(lim).trim() : ''}`;
  }
  if (name === 'func') {
    const fName = getFirstChild(node, 'fName');
    const e = getFirstChild(node, 'e');
    return `${fName ? extractMathText(fName).trim() : ''} ${e ? extractMathText(e).trim() : ''}`;
  }
  if (name === 'm') {
    const rows = getDirectChildren(node, 'mr').map((mr) =>
      getDirectChildren(mr, 'e')
        .map((cell) => extractMathText(cell).trim())
        .join(', ')
    );
    return `[${rows.join(' ; ')}]`;
  }
  if (name === 'eqArr') {
    return getDirectChildren(node, 'e')
      .map((e) => extractMathText(e).trim())
      .filter(Boolean)
      .join('\n');
  }
  let res = '';
  for (let i = 0; i < node.childNodes.length; i++) {
    const ch = node.childNodes[i];
    if (ch.nodeType === 1) res += extractMathText(ch as Element);
  }
  return res;
}

function mimeFromPath(path: string): string {
  const ext = path.toLowerCase().split('.').pop() || '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp') return 'image/bmp';
  if (ext === 'svg') return 'image/svg+xml';
  if (ext === 'ico') return 'image/x-icon';
  return '';
}

async function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement | null> {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => resolve(null);
    el.src = dataUrl;
  });
}

async function loadZipImage(
  lookup: ZipLookup,
  mediaPath: string,
  perDocCache: Map<string, HTMLImageElement | null>
): Promise<HTMLImageElement | null> {
  if (!mediaPath) return null;
  const cacheKey = mediaPath.toLowerCase();
  if (perDocCache.has(cacheKey)) return perDocCache.get(cacheKey) || null;

  const file = findZipFile(lookup, mediaPath);
  if (!file) {
    perDocCache.set(cacheKey, null);
    return null;
  }

  const ext = (mediaPath.toLowerCase().split('.').pop() || '').trim();
  try {
    // Support embedded Windows/Enhanced Metafiles (MathType equations, vector clipart)
    if (ext === 'wmf' || ext === 'emf') {
      const bytes = await file.async('uint8array');
      const pngDataUrl = convertMetafileToPngDataUrl(bytes, ext);
      if (pngDataUrl) {
        const img = await loadImageFromDataUrl(pngDataUrl);
        perDocCache.set(cacheKey, img);
        return img;
      }
      perDocCache.set(cacheKey, null);
      return null;
    }

    const mime = mimeFromPath(mediaPath);
    if (!mime) {
      perDocCache.set(cacheKey, null);
      return null;
    }

    if (ext === 'svg') {
      const svgText = await file.async('string');
      const encoded = btoa(unescape(encodeURIComponent(svgText)));
      const img = await loadImageFromDataUrl(`data:image/svg+xml;base64,${encoded}`);
      perDocCache.set(cacheKey, img);
      return img;
    }

    const b64 = await file.async('base64');
    const img = await loadImageFromDataUrl(`data:${mime};base64,${b64}`);
    perDocCache.set(cacheKey, img);
    return img;
  } catch {
    perDocCache.set(cacheKey, null);
    return null;
  }
}

async function resolveBlipImage(
  blipFill: Element | null | undefined,
  lookup: ZipLookup,
  rels: RelsMap,
  perDocCache: Map<string, HTMLImageElement | null>
): Promise<{ img: HTMLImageElement; opacity: number } | null> {
  if (!blipFill) return null;
  const blip = getFirstChild(blipFill, 'blip');
  if (!blip) return null;

  const alphaMod = getFirstChild(blip, 'alphaModFix');
  const amtAttr = alphaMod ? getAttr(alphaMod, 'amt') : null;
  const opacity = amtAttr ? Math.max(0, Math.min(1, parseFloat(amtAttr) / 100000)) : 1;

  // Prefer SVG blip if present, otherwise standard r:embed raster/metafile
  const svgBlip = getDescendant(blip, 'svgBlip');
  const svgEmbed = svgBlip ? getRelAttr(svgBlip, 'embed') : null;
  if (svgEmbed && rels[svgEmbed]) {
    const svgImg = await loadZipImage(lookup, rels[svgEmbed], perDocCache);
    if (svgImg) return { img: svgImg, opacity };
  }

  const rEmbed = getRelAttr(blip, 'embed');
  if (rEmbed && rels[rEmbed]) {
    const img = await loadZipImage(lookup, rels[rEmbed], perDocCache);
    if (img) return { img, opacity };
  }

  return null;
}

function drawBlipImageInRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  blipFill: Element,
  x: number,
  y: number,
  w: number,
  h: number,
  opacity: number
) {
  const srcRect = getFirstChild(blipFill, 'srcRect');
  const cl = Math.max(0, parseFloat(getAttr(srcRect, 'l') || '0') / 100000);
  const ct = Math.max(0, parseFloat(getAttr(srcRect, 't') || '0') / 100000);
  const cr = Math.max(0, parseFloat(getAttr(srcRect, 'r') || '0') / 100000);
  const cb = Math.max(0, parseFloat(getAttr(srcRect, 'b') || '0') / 100000);
  const sx = cl * img.naturalWidth;
  const sy = ct * img.naturalHeight;
  const sw = Math.max(1, img.naturalWidth * (1 - cl - cr));
  const sh = Math.max(1, img.naturalHeight * (1 - ct - cb));

  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * opacity;

  const tile = getFirstChild(blipFill, 'tile');
  if (tile) {
    const pattern = ctx.createPattern(img, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = prevAlpha;
      return;
    }
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.globalAlpha = prevAlpha;
}

function buildFillFromNode(
  ctx: CanvasRenderingContext2D,
  fillNode: Element | null | undefined,
  theme: ThemeContext,
  x: number,
  y: number,
  w: number,
  h: number,
  phClrOverride?: RgbColor | null
): string | CanvasGradient | null {
  if (!fillNode) return null;
  const tag = getLocalName(fillNode);
  if (tag === 'noFill') return null;

  if (tag === 'solidFill') {
    return resolveColorNode(fillNode, theme, phClrOverride);
  }

  if (tag === 'gradFill') {
    const gsLst = getFirstChild(fillNode, 'gsLst');
    const stops: Array<{ pos: number; color: string }> = [];
    if (gsLst) {
      for (const gs of getDirectChildren(gsLst, 'gs')) {
        const pos = Math.max(0, Math.min(1, parseFloat(getAttr(gs, 'pos') || '0') / 100000));
        const col = resolveColorNode(gs, theme, phClrOverride);
        if (col) stops.push({ pos, color: col });
      }
    }
    if (stops.length >= 2) {
      stops.sort((a, b) => a.pos - b.pos);
      const lin = getFirstChild(fillNode, 'lin');
      const pathNode = getFirstChild(fillNode, 'path');
      if (pathNode && (getAttr(pathNode, 'path') === 'circle' || getAttr(pathNode, 'path') === 'shape')) {
        const rg = ctx.createRadialGradient(
          x + w / 2,
          y + h / 2,
          Math.min(w, h) * 0.05,
          x + w / 2,
          y + h / 2,
          Math.max(w, h) * 0.72
        );
        stops.forEach((s) => rg.addColorStop(s.pos, s.color));
        return rg;
      }
      const angDeg = parseFloat(getAttr(lin, 'ang') || '0') / 60000;
      const rad = (angDeg * Math.PI) / 180;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.hypot(w, h) / 2;
      const dx = Math.cos(rad) * r;
      const dy = Math.sin(rad) * r;
      const lg = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      stops.forEach((s) => lg.addColorStop(s.pos, s.color));
      return lg;
    }
  }

  if (tag === 'pattFill') {
    const fg = resolveColorNode(getFirstChild(fillNode, 'fgClr'), theme, phClrOverride);
    const bg = resolveColorNode(getFirstChild(fillNode, 'bgClr'), theme, phClrOverride);
    return fg || bg || null;
  }

  return null;
}

function buildFillStyle(
  ctx: CanvasRenderingContext2D,
  spPr: Element | null | undefined,
  theme: ThemeContext,
  x: number,
  y: number,
  w: number,
  h: number,
  phClrOverride?: RgbColor | null
): string | CanvasGradient | null {
  if (!spPr) return null;
  if (getFirstChild(spPr, 'noFill')) return null;

  const solid = getFirstChild(spPr, 'solidFill');
  if (solid) return buildFillFromNode(ctx, solid, theme, x, y, w, h, phClrOverride);

  const grad = getFirstChild(spPr, 'gradFill');
  if (grad) return buildFillFromNode(ctx, grad, theme, x, y, w, h, phClrOverride);

  const patt = getFirstChild(spPr, 'pattFill');
  if (patt) return buildFillFromNode(ctx, patt, theme, x, y, w, h, phClrOverride);

  return null;
}

function buildRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * Renders `<a:custGeom>` freeform vector shapes (curves, banners, diagonal ribbons,
 * custom polygons, mathematical curves) directly onto canvas.
 */
function buildCustomGeometryPath(
  ctx: CanvasRenderingContext2D,
  custGeom: Element,
  x: number,
  y: number,
  w: number,
  h: number
): boolean {
  const pathLst = getFirstChild(custGeom, 'pathLst');
  if (!pathLst) return false;
  const paths = getDirectChildren(pathLst, 'path');
  if (paths.length === 0) return false;

  ctx.beginPath();
  let drewAny = false;

  for (const pathEl of paths) {
    const pw = parseFloat(getAttr(pathEl, 'w') || '0');
    const ph = parseFloat(getAttr(pathEl, 'h') || '0');
    const sx = pw > 0 ? w / pw : 1 / EMU_PER_PT;
    const sy = ph > 0 ? h / ph : 1 / EMU_PER_PT;
    const tx = (raw: string | null) => x + parseFloat(raw || '0') * sx;
    const ty = (raw: string | null) => y + parseFloat(raw || '0') * sy;
    let curX = x;
    let curY = y;

    for (let i = 0; i < pathEl.childNodes.length; i++) {
      const ch = pathEl.childNodes[i];
      if (ch.nodeType !== 1) continue;
      const cmd = ch as Element;
      const name = getLocalName(cmd);
      if (name === 'moveTo') {
        const pt = getFirstChild(cmd, 'pt');
        if (pt) {
          curX = tx(getAttr(pt, 'x'));
          curY = ty(getAttr(pt, 'y'));
          ctx.moveTo(curX, curY);
          drewAny = true;
        }
      } else if (name === 'lnTo') {
        const pt = getFirstChild(cmd, 'pt');
        if (pt) {
          curX = tx(getAttr(pt, 'x'));
          curY = ty(getAttr(pt, 'y'));
          ctx.lineTo(curX, curY);
          drewAny = true;
        }
      } else if (name === 'cubicBezTo') {
        const pts = getDirectChildren(cmd, 'pt');
        if (pts.length >= 3) {
          const x1 = tx(getAttr(pts[0], 'x'));
          const y1 = ty(getAttr(pts[0], 'y'));
          const x2 = tx(getAttr(pts[1], 'x'));
          const y2 = ty(getAttr(pts[1], 'y'));
          curX = tx(getAttr(pts[2], 'x'));
          curY = ty(getAttr(pts[2], 'y'));
          ctx.bezierCurveTo(x1, y1, x2, y2, curX, curY);
          drewAny = true;
        }
      } else if (name === 'quadBezTo') {
        const pts = getDirectChildren(cmd, 'pt');
        if (pts.length >= 2) {
          const x1 = tx(getAttr(pts[0], 'x'));
          const y1 = ty(getAttr(pts[0], 'y'));
          curX = tx(getAttr(pts[1], 'x'));
          curY = ty(getAttr(pts[1], 'y'));
          ctx.quadraticCurveTo(x1, y1, curX, curY);
          drewAny = true;
        }
      } else if (name === 'arcTo') {
        const wR = parseFloat(getAttr(cmd, 'wR') || '0') * sx;
        const hR = parseFloat(getAttr(cmd, 'hR') || '0') * sy;
        const stAng = (parseFloat(getAttr(cmd, 'stAng') || '0') / 60000) * (Math.PI / 180);
        const swAng = (parseFloat(getAttr(cmd, 'swAng') || '0') / 60000) * (Math.PI / 180);
        if (wR > 0 && hR > 0) {
          const cx = curX - Math.cos(stAng) * wR;
          const cy = curY - Math.sin(stAng) * hR;
          const endAng = stAng + swAng;
          ctx.ellipse(cx, cy, Math.abs(wR), Math.abs(hR), 0, stAng, endAng, swAng < 0);
          curX = cx + Math.cos(endAng) * wR;
          curY = cy + Math.sin(endAng) * hR;
          drewAny = true;
        }
      } else if (name === 'close') {
        ctx.closePath();
      }
    }
  }

  return drewAny;
}

function getAdjValue(prstGeom: Element | null, defaultVal: number, name = 'adj'): number {
  if (!prstGeom) return defaultVal;
  const avLst = getFirstChild(prstGeom, 'avLst');
  if (!avLst) return defaultVal;
  for (const gd of getDirectChildren(avLst, 'gd')) {
    const gName = getAttr(gd, 'name');
    if (gName === name || (!gName && name === 'adj') || name === 'any') {
      const fmla = getAttr(gd, 'fmla');
      if (fmla) {
        const m = fmla.match(/val\s+(-?\d+)/);
        if (m) return Math.max(0, Math.min(1, parseInt(m[1], 10) / 100000));
      }
    }
  }
  return defaultVal;
}

function buildGeometryPath(
  ctx: CanvasRenderingContext2D,
  prst: string,
  x: number,
  y: number,
  w: number,
  h: number,
  prstGeom: Element | null
) {
  switch (prst) {
    case 'roundRect':
    case 'snip1Rect':
    case 'round1Rect':
    case 'round2SameRect':
    case 'round2DiagRect':
    case 'snip2SameRect':
    case 'snip2DiagRect':
    case 'snipRoundRect': {
      const adj = getAdjValue(prstGeom, 0.16, 'any');
      buildRoundedRectPath(ctx, x, y, w, h, Math.min(w, h) * Math.min(0.5, adj));
      break;
    }
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
      break;
    case 'donut': {
      const adj = getAdjValue(prstGeom, 0.25, 'any');
      const rx = Math.abs(w) / 2;
      const ry = Math.abs(h) / 2;
      const thickness = Math.min(rx, ry) * Math.max(0.05, Math.min(0.49, adj * 2));
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, rx, ry, 0, 0, Math.PI * 2);
      ctx.moveTo(x + w / 2 + Math.max(1, rx - thickness), y + h / 2);
      ctx.ellipse(
        x + w / 2,
        y + h / 2,
        Math.max(1, rx - thickness),
        Math.max(1, ry - thickness),
        0,
        0,
        Math.PI * 2,
        true
      );
      ctx.closePath();
      break;
    }
    case 'triangle':
    case 'flowChartExtract': {
      const adj = getAdjValue(prstGeom, 0.5, 'any');
      ctx.beginPath();
      ctx.moveTo(x + w * adj, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    }
    case 'rtTriangle':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    case 'diamond':
    case 'flowChartDecision':
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      break;
    case 'parallelogram':
    case 'flowChartInputOutput': {
      const skew = Math.min(w * 0.28, h * 0.45);
      ctx.beginPath();
      ctx.moveTo(x + skew, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - skew, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    }
    case 'trapezoid': {
      const inset = Math.min(w * 0.2, h * 0.4);
      ctx.beginPath();
      ctx.moveTo(x + inset, y);
      ctx.lineTo(x + w - inset, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    }
    case 'homePlate':
    case 'pentagon': {
      const head = Math.min(w * 0.35, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w - head, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - head, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      break;
    }
    case 'chevron': {
      const head = Math.min(w * 0.3, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w - head, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - head, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + head, y + h / 2);
      ctx.closePath();
      break;
    }
    case 'rightArrow':
    case 'notchedRightArrow':
    case 'stripedRightArrow': {
      const headW = Math.min(w * 0.45, h * 0.85);
      const shaftTop = y + h * 0.25;
      const shaftBot = y + h * 0.75;
      ctx.beginPath();
      ctx.moveTo(x, shaftTop);
      ctx.lineTo(x + w - headW, shaftTop);
      ctx.lineTo(x + w - headW, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - headW, y + h);
      ctx.lineTo(x + w - headW, shaftBot);
      ctx.lineTo(x, shaftBot);
      ctx.closePath();
      break;
    }
    case 'leftArrow': {
      const headW = Math.min(w * 0.45, h * 0.85);
      const shaftTop = y + h * 0.25;
      const shaftBot = y + h * 0.75;
      ctx.beginPath();
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + headW, y);
      ctx.lineTo(x + headW, shaftTop);
      ctx.lineTo(x + w, shaftTop);
      ctx.lineTo(x + w, shaftBot);
      ctx.lineTo(x + headW, shaftBot);
      ctx.lineTo(x + headW, y + h);
      ctx.closePath();
      break;
    }
    case 'upArrow': {
      const headH = Math.min(h * 0.45, w * 0.85);
      const shaftL = x + w * 0.25;
      const shaftR = x + w * 0.75;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + headH);
      ctx.lineTo(shaftR, y + headH);
      ctx.lineTo(shaftR, y + h);
      ctx.lineTo(shaftL, y + h);
      ctx.lineTo(shaftL, y + headH);
      ctx.lineTo(x, y + headH);
      ctx.closePath();
      break;
    }
    case 'downArrow': {
      const headH = Math.min(h * 0.45, w * 0.85);
      const shaftL = x + w * 0.25;
      const shaftR = x + w * 0.75;
      ctx.beginPath();
      ctx.moveTo(shaftL, y);
      ctx.lineTo(shaftR, y);
      ctx.lineTo(shaftR, y + h - headH);
      ctx.lineTo(x + w, y + h - headH);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x, y + h - headH);
      ctx.lineTo(shaftL, y + h - headH);
      ctx.closePath();
      break;
    }
    case 'leftRightArrow': {
      const headW = Math.min(w * 0.28, h * 0.75);
      const shaftTop = y + h * 0.28;
      const shaftBot = y + h * 0.72;
      ctx.beginPath();
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + headW, y);
      ctx.lineTo(x + headW, shaftTop);
      ctx.lineTo(x + w - headW, shaftTop);
      ctx.lineTo(x + w - headW, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - headW, y + h);
      ctx.lineTo(x + w - headW, shaftBot);
      ctx.lineTo(x + headW, shaftBot);
      ctx.lineTo(x + headW, y + h);
      ctx.closePath();
      break;
    }
    case 'upDownArrow': {
      const headH = Math.min(h * 0.28, w * 0.75);
      const shaftL = x + w * 0.28;
      const shaftR = x + w * 0.72;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + headH);
      ctx.lineTo(shaftR, y + headH);
      ctx.lineTo(shaftR, y + h - headH);
      ctx.lineTo(x + w, y + h - headH);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x, y + h - headH);
      ctx.lineTo(shaftL, y + h - headH);
      ctx.lineTo(shaftL, y + headH);
      ctx.lineTo(x, y + headH);
      ctx.closePath();
      break;
    }
    case 'plus':
    case 'mathPlus': {
      const t = Math.min(w, h) * 0.25;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - t / 2, y);
      ctx.lineTo(x + w / 2 + t / 2, y);
      ctx.lineTo(x + w / 2 + t / 2, y + h / 2 - t / 2);
      ctx.lineTo(x + w, y + h / 2 - t / 2);
      ctx.lineTo(x + w, y + h / 2 + t / 2);
      ctx.lineTo(x + w / 2 + t / 2, y + h / 2 + t / 2);
      ctx.lineTo(x + w / 2 + t / 2, y + h);
      ctx.lineTo(x + w / 2 - t / 2, y + h);
      ctx.lineTo(x + w / 2 - t / 2, y + h / 2 + t / 2);
      ctx.lineTo(x, y + h / 2 + t / 2);
      ctx.lineTo(x, y + h / 2 - t / 2);
      ctx.lineTo(x + w / 2 - t / 2, y + h / 2 - t / 2);
      ctx.closePath();
      break;
    }
    case 'hexagon':
    case 'flowChartPreparation': {
      const inset = w * 0.22;
      ctx.beginPath();
      ctx.moveTo(x + inset, y);
      ctx.lineTo(x + w - inset, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - inset, y + h);
      ctx.lineTo(x + inset, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      break;
    }
    case 'octagon': {
      const inset = Math.min(w, h) * 0.28;
      ctx.beginPath();
      ctx.moveTo(x + inset, y);
      ctx.lineTo(x + w - inset, y);
      ctx.lineTo(x + w, y + inset);
      ctx.lineTo(x + w, y + h - inset);
      ctx.lineTo(x + w - inset, y + h);
      ctx.lineTo(x + inset, y + h);
      ctx.lineTo(x, y + h - inset);
      ctx.lineTo(x, y + inset);
      ctx.closePath();
      break;
    }
    case 'star4':
    case 'star5':
    case 'star6':
    case 'star8': {
      const spikes = prst === 'star4' ? 4 : prst === 'star6' ? 6 : prst === 'star8' ? 8 : 5;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const outerX = w / 2;
      const outerY = h / 2;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / spikes;
        const factor = i % 2 === 0 ? 1 : 0.44;
        const px = cx + Math.cos(angle) * outerX * factor;
        const py = cy + Math.sin(angle) * outerY * factor;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'flowChartTerminator':
      buildRoundedRectPath(ctx, x, y, w, h, Math.min(w, h) / 2);
      break;
    case 'flowChartDocument':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h * 0.85);
      ctx.quadraticCurveTo(x + w * 0.75, y + h * 0.68, x + w * 0.5, y + h * 0.85);
      ctx.quadraticCurveTo(x + w * 0.25, y + h * 1.02, x, y + h * 0.85);
      ctx.closePath();
      break;
    case 'can':
    case 'flowChartMagneticDisk': {
      const ry = Math.min(h * 0.16, w * 0.25);
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + ry, w / 2, ry, 0, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h - ry);
      ctx.ellipse(x + w / 2, y + h - ry, w / 2, ry, 0, 0, Math.PI, false);
      ctx.closePath();
      break;
    }
    case 'wedgeRectCallout':
    case 'wedgeRoundRectCallout': {
      const bodyH = h * 0.8;
      if (prst === 'wedgeRoundRectCallout') {
        buildRoundedRectPath(ctx, x, y, w, bodyH, Math.min(w, bodyH) * 0.14);
      } else {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + bodyH);
        ctx.lineTo(x + w * 0.38, y + bodyH);
        ctx.lineTo(x + w * 0.2, y + h);
        ctx.lineTo(x + w * 0.24, y + bodyH);
        ctx.lineTo(x, y + bodyH);
        ctx.closePath();
      }
      break;
    }
    case 'cloud':
    case 'cloudCallout': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.44, h * 0.36, 0, 0, Math.PI * 2);
      ctx.closePath();
      break;
    }
    case 'heart': {
      const cx = x + w / 2;
      ctx.beginPath();
      ctx.moveTo(cx, y + h * 0.92);
      ctx.bezierCurveTo(x, y + h * 0.55, x, y + h * 0.05, cx, y + h * 0.28);
      ctx.bezierCurveTo(x + w, y + h * 0.05, x + w, y + h * 0.55, cx, y + h * 0.92);
      ctx.closePath();
      break;
    }
    case 'line':
    case 'straightConnector1':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      break;
    case 'bentConnector2':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      break;
    case 'bentConnector3':
    case 'bentConnector4':
    case 'bentConnector5': {
      const adj = getAdjValue(prstGeom, 0.5, 'any');
      const midX = x + w * adj;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(midX, y);
      ctx.lineTo(midX, y + h);
      ctx.lineTo(x + w, y + h);
      break;
    }
    case 'curvedConnector2':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + h);
      break;
    case 'curvedConnector3':
    case 'curvedConnector4':
    case 'curvedConnector5':
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + w / 2, y, x + w / 2, y + h, x + w, y + h);
      break;
    default:
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.closePath();
      break;
  }
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  fromX: number,
  fromY: number,
  type: string,
  color: string,
  lineWidth: number
) {
  if (!type || type === 'none') return;
  const angle = Math.atan2(tipY - fromY, tipX - fromX);
  const size = Math.max(7, lineWidth * 3.8);
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, lineWidth * 0.9);
  ctx.setLineDash([]);

  if (type === 'oval') {
    ctx.beginPath();
    ctx.arc(-size * 0.35, 0, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 0.55, -size * 0.38);
    ctx.lineTo(-size * 1.1, 0);
    ctx.lineTo(-size * 0.55, size * 0.38);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.45);
    ctx.lineTo(0, 0);
    ctx.lineTo(-size, size * 0.45);
    ctx.stroke();
  } else {
    // triangle / stealth
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size * 0.42);
    if (type === 'stealth') ctx.lineTo(-size * 0.72, 0);
    ctx.lineTo(-size, size * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function formatAutoNumber(type: string, idx: number): string {
  const n = idx + 1;
  switch (type) {
    case 'alphaLcParenR':
      return `${String.fromCharCode(97 + (idx % 26))})`;
    case 'alphaUcParenR':
      return `${String.fromCharCode(65 + (idx % 26))})`;
    case 'alphaLcPeriod':
      return `${String.fromCharCode(97 + (idx % 26))}.`;
    case 'alphaUcPeriod':
      return `${String.fromCharCode(65 + (idx % 26))}.`;
    case 'romanUcPeriod': {
      const vals: Array<[number, string]> = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      let rem = n;
      let res = '';
      for (const [v, s] of vals) {
        while (rem >= v) {
          res += s;
          rem -= v;
        }
      }
      return `${res}.`;
    }
    case 'arabicParenR':
      return `${n})`;
    default:
      return `${n}.`;
  }
}

function resolveDefaultFontSizeForShape(sp: Element): number {
  const ph = getDescendant(sp, 'ph');
  const phType = getAttr(ph, 'type') || '';
  if (phType === 'title' || phType === 'ctrTitle') return 36;
  if (phType === 'subTitle') return 22;
  if (phType === 'ftr' || phType === 'dt' || phType === 'sldNum') return 12;
  return 18;
}

function parseParagraphsFromTxBody(
  txBody: Element | null | undefined,
  theme: ThemeContext,
  defaultFontSizePt: number,
  defaultColor: string,
  phRef?: PlaceholderStyleRef,
  slideNumber?: number,
  isTitleOrCentered = false
): ParsedParagraph[] {
  if (!txBody) return [];
  const pNodes = getDirectChildren(txBody, 'p');
  const localLstStyle = getFirstChild(txBody, 'lstStyle');
  const result: ParsedParagraph[] = [];

  for (let pIdx = 0; pIdx < pNodes.length; pIdx++) {
    const pEl = pNodes[pIdx];
    const pPr = getFirstChild(pEl, 'pPr');
    const lvl = Math.max(0, Math.min(8, parseInt(getAttr(pPr, 'lvl') || '0', 10) || 0));

    // Inherit paragraph properties bottom-up: master txStyle -> master/layout lstStyle -> shape lstStyle -> paragraph pPr
    const txStylePPr = getLevelPPr(phRef?.txStyle, lvl);
    const refLstPPr = getLevelPPr(phRef?.lstStyle, lvl);
    const localLstPPr = getLevelPPr(localLstStyle, lvl);
    const pPrChain = [txStylePPr, refLstPPr, localLstPPr, pPr].filter(Boolean) as Element[];

    const pickAttr = (attrName: string): string | null => {
      for (let k = pPrChain.length - 1; k >= 0; k--) {
        const v = getAttr(pPrChain[k], attrName);
        if (v !== null) return v;
      }
      return null;
    };

    const pickChild = (childName: string): Element | null => {
      for (let k = pPrChain.length - 1; k >= 0; k--) {
        const ch = getFirstChild(pPrChain[k], childName);
        if (ch) return ch;
      }
      return null;
    };

    const algn = pickAttr('algn');
    const align: ParsedParagraph['align'] =
      algn === 'ctr'
        ? 'center'
        : algn === 'r'
        ? 'right'
        : algn === 'just' || algn === 'dist' || algn === 'thaiDist'
        ? 'justify'
        : algn === 'l'
        ? 'left'
        : isTitleOrCentered
        ? 'center'
        : 'left';

    const marLRaw = parseFloat(pickAttr('marL') || '0');
    const marginLeftPt = marLRaw > 0 ? marLRaw / EMU_PER_PT : 0;
    const indentRaw = parseFloat(pickAttr('indent') || '0');
    const indentPt = indentRaw / EMU_PER_PT;

    let bullet: string | null = null;
    let bulletColor: string | null = null;
    let bulletSizePct = 1;
    let hasBuNone = false;
    for (let k = pPrChain.length - 1; k >= 0; k--) {
      if (getFirstChild(pPrChain[k], 'buNone')) {
        hasBuNone = true;
        break;
      }
      const buChar = getFirstChild(pPrChain[k], 'buChar');
      const buAuto = getFirstChild(pPrChain[k], 'buAutoNum');
      if (buChar) {
        const ch = getAttr(buChar, 'char');
        bullet = ch && ch.trim() ? ch : '•';
        break;
      } else if (buAuto) {
        const bType = getAttr(buAuto, 'type') || 'arabicPeriod';
        const startAt = Math.max(1, parseInt(getAttr(buAuto, 'startAt') || '1', 10) || 1);
        bullet = formatAutoNumber(bType, startAt - 1 + pIdx);
        break;
      }
    }
    if (hasBuNone) bullet = null;
    if (bullet) {
      const buClr = pickChild('buClr');
      if (buClr) bulletColor = resolveColorNode(buClr, theme);
      const buSzPct = pickChild('buSzPct');
      if (buSzPct) {
        bulletSizePct = Math.max(0.5, Math.min(2, parseFloat(getAttr(buSzPct, 'val') || '100000') / 100000));
      }
    }

    const lnSpc = pickChild('lnSpc');
    const spcPct = lnSpc ? getFirstChild(lnSpc, 'spcPct') : null;
    const spcPts = lnSpc ? getFirstChild(lnSpc, 'spcPts') : null;
    const lineSpacing = spcPct
      ? Math.max(0.9, Math.min(2.5, parseFloat(getAttr(spcPct, 'val') || '115000') / 100000))
      : 1.18;
    const lineSpacingPt = spcPts ? parseFloat(getAttr(spcPts, 'val') || '0') / 100 : null;

    const spcBef = pickChild('spcBef');
    const spcBefPts = spcBef ? getFirstChild(spcBef, 'spcPts') : null;
    const spaceBeforePt = spcBefPts ? parseFloat(getAttr(spcBefPts, 'val') || '0') / 100 : 0;

    const spcAft = pickChild('spcAft');
    const spcAftPts = spcAft ? getFirstChild(spcAft, 'spcPts') : null;
    const spaceAfterPt = spcAftPts ? parseFloat(getAttr(spcAftPts, 'val') || '0') / 100 : 4;

    // Build default run property inheritance chain
    const defRPrChain = pPrChain
      .map((el) => getFirstChild(el, 'defRPr'))
      .filter(Boolean) as Element[];

    const pickDefRAttr = (name: string): string | null => {
      for (let k = defRPrChain.length - 1; k >= 0; k--) {
        const v = getAttr(defRPrChain[k], name);
        if (v !== null) return v;
      }
      return null;
    };
    const pickDefRChild = (name: string): Element | null => {
      for (let k = defRPrChain.length - 1; k >= 0; k--) {
        const ch = getFirstChild(defRPrChain[k], name);
        if (ch) return ch;
      }
      return null;
    };

    const defSzRaw = pickDefRAttr('sz');
    const defSz = defSzRaw ? Math.max(6, Math.min(180, parseFloat(defSzRaw) / 100)) : defaultFontSizePt;
    const defFillNode = pickDefRChild('solidFill');
    const defColor = resolveColorNode(defFillNode, theme) || defaultColor;
    const defBoldAttr = pickDefRAttr('b');
    const defBold = defBoldAttr === '1' || defBoldAttr === 'true';
    const defItalicAttr = pickDefRAttr('i');
    const defItalic = defItalicAttr === '1' || defItalicAttr === 'true';
    const defLatin = pickDefRChild('latin');
    const defRawFont = getAttr(defLatin, 'typeface');
    const defFontFamily =
      defRawFont && !defRawFont.startsWith('+')
        ? `"${defRawFont}", "Segoe UI", Arial, sans-serif`
        : isTitleOrCentered
        ? theme.majorFont
        : theme.minorFont;

    const runs: TextRunStyle[] = [];

    const parseRun = (rEl: Element, isField = false) => {
      const rPr = getFirstChild(rEl, 'rPr');
      const tNode = getFirstChild(rEl, 't');
      let text = tNode?.textContent ?? '';
      if (isField && getAttr(rEl, 'type') === 'slidenum' && slideNumber) {
        text = String(slideNumber);
      }
      if (!text) return;

      const szAttr = getAttr(rPr, 'sz');
      const fontSizePt = szAttr ? Math.max(6, Math.min(180, parseFloat(szAttr) / 100)) : defSz;
      const boldAttr = getAttr(rPr, 'b');
      const bold = boldAttr !== null ? boldAttr === '1' || boldAttr === 'true' : defBold;
      const italicAttr = getAttr(rPr, 'i');
      const italic = italicAttr !== null ? italicAttr === '1' || italicAttr === 'true' : defItalic;
      const uAttr = getAttr(rPr, 'u');
      const underline = Boolean(uAttr && uAttr !== 'none');
      const strikeAttr = getAttr(rPr, 'strike');
      const strike = Boolean(strikeAttr && strikeAttr !== 'noStrike');
      const baseline = parseFloat(getAttr(rPr, 'baseline') || '0');
      const spcAttr = getAttr(rPr, 'spc');
      const letterSpacingPt = spcAttr ? parseFloat(spcAttr) / 100 : 0;
      const capAttr = getAttr(rPr, 'cap');
      const caps: TextRunStyle['caps'] =
        capAttr === 'all' ? 'all' : capAttr === 'small' ? 'small' : 'none';

      const fillCol = rPr ? resolveColorNode(getFirstChild(rPr, 'solidFill'), theme) : null;
      const latinNode = rPr ? getFirstChild(rPr, 'latin') : null;
      const eaNode = rPr ? getFirstChild(rPr, 'ea') : null;
      const csNode = rPr ? getFirstChild(rPr, 'cs') : null;
      const rawFont =
        getAttr(latinNode, 'typeface') || getAttr(eaNode, 'typeface') || getAttr(csNode, 'typeface');
      const fontFamily =
        rawFont && !rawFont.startsWith('+')
          ? `"${rawFont}", "Segoe UI", Arial, sans-serif`
          : defFontFamily;

      runs.push({
        text: caps === 'all' ? text.toUpperCase() : text,
        bold,
        italic,
        underline,
        strike,
        fontSizePt,
        fontFamily,
        color: fillCol || defColor,
        baseline,
        letterSpacingPt,
        caps,
      });
    };

    const visitParagraphChildren = (parent: Element) => {
      for (let i = 0; i < parent.childNodes.length; i++) {
        const ch = parent.childNodes[i];
        if (ch.nodeType !== 1) continue;
        const el = ch as Element;
        const tag = getLocalName(el);
        if (tag === 'r') {
          parseRun(el, false);
        } else if (tag === 'fld') {
          parseRun(el, true);
        } else if (tag === 'br') {
          runs.push({
            text: '\n',
            bold: defBold,
            italic: defItalic,
            underline: false,
            strike: false,
            fontSizePt: defSz,
            fontFamily: defFontFamily,
            color: defColor,
            baseline: 0,
            letterSpacingPt: 0,
            caps: 'none',
          });
        } else if (tag === 'm' || tag === 'oMath' || tag === 'oMathPara') {
          const mathTxt = extractMathText(el).trim();
          if (mathTxt) {
            runs.push({
              text: mathTxt,
              bold: defBold,
              italic: true,
              underline: false,
              strike: false,
              fontSizePt: defSz,
              fontFamily: '"Cambria Math", "Times New Roman", serif',
              color: defColor,
              baseline: 0,
              letterSpacingPt: 0,
              caps: 'none',
            });
          }
        } else if (tag === 'AlternateContent') {
          const choice = getFirstChild(el, 'Choice');
          const fallback = getFirstChild(el, 'Fallback');
          const target = choice || fallback;
          if (target) visitParagraphChildren(target);
        }
      }
    };

    visitParagraphChildren(pEl);

    result.push({
      align,
      bullet,
      bulletColor,
      bulletSizePct,
      lineSpacing,
      lineSpacingPt,
      spaceBeforePt,
      spaceAfterPt,
      marginLeftPt,
      indentPt,
      runs,
    });
  }

  return result;
}

interface PositionedLineSegment {
  run: TextRunStyle;
  text: string;
  width: number;
  fontPx: number;
  fontCss: string;
}

interface WrappedLine {
  segments: PositionedLineSegment[];
  width: number;
  maxFontPx: number;
  lineHeight: number;
  align: ParsedParagraph['align'];
  bullet: string | null;
  bulletColor: string;
  bulletFontPx: number;
  indentPx: number;
  hangingPx: number;
  spaceBeforePx: number;
  spaceAfterPx: number;
}

function makeCanvasFontCss(
  run: TextRunStyle,
  ptToPx: number,
  fontScale: number
): { fontPx: number; fontCss: string } {
  const scale = (run.baseline !== 0 ? 0.68 : 1) * fontScale;
  const fontPx = Math.max(7, run.fontSizePt * ptToPx * scale);
  const weight = run.bold ? '700' : '400';
  const style = run.italic ? 'italic' : 'normal';
  return {
    fontPx,
    fontCss: `${style} ${weight} ${fontPx.toFixed(1)}px ${run.fontFamily}`,
  };
}

function drawRichTextBox(
  ctx: CanvasRenderingContext2D,
  paragraphs: ParsedParagraph[],
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  vAnchor: 'top' | 'middle' | 'bottom',
  ptToPx: number,
  padL: number,
  padT: number,
  padR: number,
  padB: number,
  opts?: { wrap?: boolean; fontScale?: number; lnSpcReduction?: number }
) {
  if (paragraphs.length === 0) return;
  const wrap = opts?.wrap !== false;
  const fontScale = opts?.fontScale ?? 1;
  const lnSpcScale = 1 - (opts?.lnSpcReduction ?? 0);
  const availW = Math.max(12, boxW - padL - padR);
  const wrappedLines: WrappedLine[] = [];

  for (const para of paragraphs) {
    const indentPx = Math.min(availW * 0.35, Math.max(0, para.marginLeftPt * ptToPx));
    const hangingPx = para.indentPt < 0 ? Math.min(indentPx, Math.abs(para.indentPt) * ptToPx) : 0;
    const bulletText = para.bullet;
    const lineMaxW = wrap ? Math.max(12, availW - indentPx) : Number.POSITIVE_INFINITY;

    if (para.runs.length === 0) {
      const emptyPx = 12 * ptToPx * fontScale;
      const baseH = para.lineSpacingPt ? para.lineSpacingPt * ptToPx : emptyPx * para.lineSpacing;
      wrappedLines.push({
        segments: [],
        width: 0,
        maxFontPx: emptyPx,
        lineHeight: baseH * lnSpcScale,
        align: para.align,
        bullet: null,
        bulletColor: '#000',
        bulletFontPx: emptyPx,
        indentPx,
        hangingPx,
        spaceBeforePx: para.spaceBeforePt * ptToPx,
        spaceAfterPx: para.spaceAfterPt * ptToPx,
      });
      continue;
    }

    let curSegs: PositionedLineSegment[] = [];
    let curW = 0;
    let curMaxPx = 10 * ptToPx * fontScale;
    let isFirstLineOfPara = true;

    const flushLine = (isLastOfPara: boolean) => {
      const rawLineH = para.lineSpacingPt
        ? Math.max(curMaxPx * 0.95, para.lineSpacingPt * ptToPx)
        : curMaxPx * para.lineSpacing;
      wrappedLines.push({
        segments: curSegs,
        width: curW,
        maxFontPx: curMaxPx,
        lineHeight: rawLineH * lnSpcScale,
        align: para.align,
        bullet: isFirstLineOfPara ? bulletText : null,
        bulletColor: para.bulletColor || curSegs[0]?.run.color || '#0f172a',
        bulletFontPx: curMaxPx * para.bulletSizePct,
        indentPx,
        hangingPx,
        spaceBeforePx: isFirstLineOfPara ? para.spaceBeforePt * ptToPx : 0,
        spaceAfterPx: isLastOfPara ? para.spaceAfterPt * ptToPx : 0,
      });
      curSegs = [];
      curW = 0;
      curMaxPx = 10 * ptToPx * fontScale;
      isFirstLineOfPara = false;
    };

    for (const run of para.runs) {
      const { fontPx, fontCss } = makeCanvasFontCss(run, ptToPx, fontScale);
      ctx.font = fontCss;
      const parts = run.text.split('\n');
      for (let pi = 0; pi < parts.length; pi++) {
        if (pi > 0) flushLine(false);
        const textPart = parts[pi];
        if (!textPart) continue;

        const tokens = wrap ? textPart.split(/(\s+)/) : [textPart];
        for (const tok of tokens) {
          if (!tok) continue;
          const tokW = ctx.measureText(tok).width;
          if (wrap && curW > 0 && curW + tokW > lineMaxW && tok.trim().length > 0) {
            flushLine(false);
            ctx.font = fontCss;
          }
          if (curW === 0 && !tok.trim() && !isFirstLineOfPara) continue;
          curSegs.push({ run, text: tok, width: tokW, fontPx, fontCss });
          curW += tokW;
          if (fontPx > curMaxPx) curMaxPx = fontPx;
        }
      }
    }
    flushLine(true);
  }

  let totalH = 0;
  for (const ln of wrappedLines) {
    totalH += ln.spaceBeforePx + ln.lineHeight + ln.spaceAfterPx;
  }

  const innerH = Math.max(10, boxH - padT - padB);
  let cursorY = boxY + padT;
  if (vAnchor === 'middle') {
    cursorY = boxY + padT + (innerH - totalH) / 2;
  } else if (vAnchor === 'bottom') {
    cursorY = boxY + padT + (innerH - totalH);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  for (const ln of wrappedLines) {
    cursorY += ln.spaceBeforePx;
    const baseLineY = cursorY + ln.lineHeight * 0.78;
    const lineStartBase = boxX + padL + ln.indentPx;
    const innerW = Math.max(10, availW - ln.indentPx);
    let drawX = lineStartBase;
    if (ln.align === 'center') {
      drawX = lineStartBase + (innerW - ln.width) / 2;
    } else if (ln.align === 'right') {
      drawX = lineStartBase + innerW - ln.width;
    }

    if (ln.bullet) {
      ctx.font = `600 ${ln.bulletFontPx.toFixed(1)}px "Segoe UI", Arial, sans-serif`;
      ctx.fillStyle = ln.bulletColor;
      const bW = ctx.measureText(`${ln.bullet} `).width;
      const bulletX = ln.hangingPx > 0 ? drawX - ln.hangingPx : Math.max(boxX + 2, drawX - bW);
      ctx.fillText(ln.bullet, bulletX, baseLineY);
    }

    for (const seg of ln.segments) {
      ctx.font = seg.fontCss;
      ctx.fillStyle = seg.run.color;
      const yOffset =
        seg.run.baseline > 0 ? -seg.fontPx * 0.35 : seg.run.baseline < 0 ? seg.fontPx * 0.2 : 0;
      ctx.fillText(seg.text, drawX, baseLineY + yOffset);
      if (seg.run.underline && seg.text.trim()) {
        ctx.strokeStyle = seg.run.color;
        ctx.lineWidth = Math.max(1, seg.fontPx * 0.06);
        ctx.beginPath();
        ctx.moveTo(drawX, baseLineY + yOffset + seg.fontPx * 0.1);
        ctx.lineTo(drawX + seg.width, baseLineY + yOffset + seg.fontPx * 0.1);
        ctx.stroke();
      }
      if (seg.run.strike && seg.text.trim()) {
        ctx.strokeStyle = seg.run.color;
        ctx.lineWidth = Math.max(1, seg.fontPx * 0.06);
        ctx.beginPath();
        ctx.moveTo(drawX, baseLineY + yOffset - seg.fontPx * 0.3);
        ctx.lineTo(drawX + seg.width, baseLineY + yOffset - seg.fontPx * 0.3);
        ctx.stroke();
      }
      drawX += seg.width;
    }

    cursorY += ln.lineHeight + ln.spaceAfterPx;
  }
}

async function renderBackground(
  ctx: CanvasRenderingContext2D,
  lookup: ZipLookup,
  bgNodes: Array<{ doc: Document; rels: RelsMap }>,
  theme: ThemeContext,
  width: number,
  height: number,
  perDocCache: Map<string, HTMLImageElement | null>
): Promise<number> {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  for (const { doc, rels } of bgNodes) {
    const bg = getDescendant(doc, 'bg');
    if (!bg) continue;
    const bgPr = getFirstChild(bg, 'bgPr');
    const bgRef = getFirstChild(bg, 'bgRef');

    if (bgPr) {
      const blipFill = getFirstChild(bgPr, 'blipFill');
      if (blipFill) {
        const resolved = await resolveBlipImage(blipFill, lookup, rels, perDocCache);
        if (resolved) {
          drawBlipImageInRect(ctx, resolved.img, blipFill, 0, 0, width, height, resolved.opacity);
          return 0.9;
        }
      }
      const fill = buildFillStyle(ctx, bgPr, theme, 0, 0, width, height);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, width, height);
        return typeof fill === 'string' ? parseColorCssLuminance(fill) ?? 0.9 : 0.7;
      }
    }

    if (bgRef) {
      const phClr = parseColorRgb(bgRef, theme);
      const idx = parseInt(getAttr(bgRef, 'idx') || '0', 10);
      if (idx >= 1001 && theme.bgFillStyleLst.length > 0) {
        const styleEl = theme.bgFillStyleLst[idx - 1001];
        if (styleEl) {
          const stTag = getLocalName(styleEl);
          if (stTag === 'blipFill') {
            const resolved = await resolveBlipImage(styleEl, lookup, rels, perDocCache);
            if (resolved) {
              drawBlipImageInRect(ctx, resolved.img, styleEl, 0, 0, width, height, resolved.opacity);
              return 0.85;
            }
          }
          const styleFill = buildFillFromNode(ctx, styleEl, theme, 0, 0, width, height, phClr);
          if (styleFill) {
            ctx.fillStyle = styleFill;
            ctx.fillRect(0, 0, width, height);
            return typeof styleFill === 'string' ? parseColorCssLuminance(styleFill) ?? 0.9 : 0.7;
          }
        }
      }
      if (phClr) {
        const css = rgbToCss(phClr);
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, width, height);
        return parseColorCssLuminance(css) ?? 0.9;
      }
    }
  }
  return 1;
}

function drawCellBorder(
  ctx: CanvasRenderingContext2D,
  ln: Element | null,
  theme: ThemeContext,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ptToPx: number
) {
  if (!ln || getFirstChild(ln, 'noFill')) return;
  const col = resolveColorNode(getFirstChild(ln, 'solidFill'), theme) || '#cbd5e1';
  const wRaw = parseFloat(getAttr(ln, 'w') || '12700');
  const lw = Math.max(0.8, (wRaw / EMU_PER_PT) * ptToPx);
  const dashVal = getAttr(getFirstChild(ln, 'prstDash'), 'val');
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  if (dashVal === 'dash' || dashVal === 'lgDash') ctx.setLineDash([lw * 4, lw * 2.5]);
  else if (dashVal === 'dot' || dashVal === 'sysDot') ctx.setLineDash([lw * 1.5, lw * 2]);
  else ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

async function renderTableElement(
  ctx: CanvasRenderingContext2D,
  tbl: Element,
  tr: Transform2D,
  theme: ThemeContext,
  emuToPx: number,
  ptToPx: number,
  tableStyles: Map<string, Element>
) {
  const x = tr.x * emuToPx;
  const y = tr.y * emuToPx;
  const w = tr.cx * emuToPx;
  const h = tr.cy * emuToPx;

  const grid = getFirstChild(tbl, 'tblGrid');
  const colWidthsRaw = grid
    ? getDirectChildren(grid, 'gridCol').map((gc) => parseFloat(getAttr(gc, 'w') || '0'))
    : [];
  const totalColRaw = colWidthsRaw.reduce((a, b) => a + b, 0);
  const colWidths = totalColRaw > 0 ? colWidthsRaw.map((cw) => (cw / totalColRaw) * w) : [];

  const rows = getDirectChildren(tbl, 'tr');
  if (rows.length === 0) return;
  const rowHeightsRaw = rows.map((r) => parseFloat(getAttr(r, 'h') || '0'));
  const totalRowRaw = rowHeightsRaw.reduce((a, b) => a + b, 0);
  const rowHeights =
    totalRowRaw > 0
      ? rowHeightsRaw.map((rh) => (rh / totalRowRaw) * h)
      : rows.map(() => h / rows.length);

  const tblPr = getFirstChild(tbl, 'tblPr');
  const firstRowAccent = getAttr(tblPr, 'firstRow') !== '0';
  const bandRow = getAttr(tblPr, 'bandRow') !== '0';
  const styleId = getFirstChild(tblPr || tbl, 'tableStyleId')?.textContent?.trim() || '';
  const styleEl = styleId ? tableStyles.get(styleId) : undefined;
  const firstRowStyle = styleEl ? getFirstChild(styleEl, 'firstRow') : null;
  const wholeTblStyle = styleEl ? getFirstChild(styleEl, 'wholeTbl') : null;

  const numCols = colWidths.length || getDirectChildren(rows[0], 'tc').length || 1;
  const resolvedCols =
    colWidths.length > 0 ? colWidths : Array.from({ length: numCols }, () => w / numCols);

  const colOffsets: number[] = [x];
  for (const cw of resolvedCols) colOffsets.push(colOffsets[colOffsets.length - 1] + cw);
  const rowOffsets: number[] = [y];
  for (const rh of rowHeights) rowOffsets.push(rowOffsets[rowOffsets.length - 1] + rh);

  const headerAccentFallback = (() => {
    const tcStyle = firstRowStyle ? getFirstChild(firstRowStyle, 'tcStyle') : null;
    const fill = tcStyle ? getFirstChild(tcStyle, 'fill') : null;
    const solid = fill ? getFirstChild(fill, 'solidFill') : null;
    return resolveColorNode(solid, theme) || (theme.colors.accent1 ? `#${theme.colors.accent1}` : '#2563eb');
  })();

  const wholeBorderColor = (() => {
    const tcStyle = wholeTblStyle ? getFirstChild(wholeTblStyle, 'tcStyle') : null;
    const bdr = tcStyle ? getFirstChild(tcStyle, 'tcBdr') : null;
    const insideH = bdr ? getFirstChild(bdr, 'insideH') : null;
    const ln = insideH ? getFirstChild(insideH, 'ln') : null;
    return resolveColorNode(ln ? getFirstChild(ln, 'solidFill') : null, theme) || '#cbd5e1';
  })();

  for (let ri = 0; ri < rows.length; ri++) {
    const cells = getDirectChildren(rows[ri], 'tc');
    for (let ci = 0; ci < cells.length; ci++) {
      const tc = cells[ci];
      if (getAttr(tc, 'hMerge') === '1' || getAttr(tc, 'vMerge') === '1') continue;

      const gridSpan = Math.max(1, parseInt(getAttr(tc, 'gridSpan') || '1', 10) || 1);
      const rowSpan = Math.max(1, parseInt(getAttr(tc, 'rowSpan') || '1', 10) || 1);

      const cellX = colOffsets[ci] ?? x;
      const cellY = rowOffsets[ri] ?? y;
      const endColIdx = Math.min(colOffsets.length - 1, ci + gridSpan);
      const endRowIdx = Math.min(rowOffsets.length - 1, ri + rowSpan);
      const cellW = Math.max(8, colOffsets[endColIdx] - cellX);
      const cellH = Math.max(8, rowOffsets[endRowIdx] - cellY);

      const tcPr = getFirstChild(tc, 'tcPr');
      const hasNoFill = Boolean(tcPr && getFirstChild(tcPr, 'noFill'));
      const explicitFill = tcPr ? buildFillStyle(ctx, tcPr, theme, cellX, cellY, cellW, cellH) : null;
      let cellBgLum = 1;

      if (explicitFill) {
        ctx.fillStyle = explicitFill;
        ctx.fillRect(cellX, cellY, cellW, cellH);
        if (typeof explicitFill === 'string') cellBgLum = parseColorCssLuminance(explicitFill) ?? 1;
      } else if (!hasNoFill) {
        if (ri === 0 && firstRowAccent) {
          ctx.fillStyle = headerAccentFallback;
          ctx.fillRect(cellX, cellY, cellW, cellH);
          cellBgLum = parseColorCssLuminance(headerAccentFallback) ?? 0.35;
        } else {
          const fillHex = bandRow && ri % 2 === 1 ? '#f8fafc' : '#ffffff';
          ctx.fillStyle = fillHex;
          ctx.fillRect(cellX, cellY, cellW, cellH);
          cellBgLum = 0.96;
        }
      }

      const lnL = tcPr ? getFirstChild(tcPr, 'lnL') : null;
      const lnR = tcPr ? getFirstChild(tcPr, 'lnR') : null;
      const lnT = tcPr ? getFirstChild(tcPr, 'lnT') : null;
      const lnB = tcPr ? getFirstChild(tcPr, 'lnB') : null;

      if (lnL || lnR || lnT || lnB) {
        drawCellBorder(ctx, lnL, theme, cellX, cellY, cellX, cellY + cellH, ptToPx);
        drawCellBorder(ctx, lnR, theme, cellX + cellW, cellY, cellX + cellW, cellY + cellH, ptToPx);
        drawCellBorder(ctx, lnT, theme, cellX, cellY, cellX + cellW, cellY, ptToPx);
        drawCellBorder(ctx, lnB, theme, cellX, cellY + cellH, cellX + cellW, cellY + cellH, ptToPx);
      } else {
        ctx.strokeStyle = wholeBorderColor;
        ctx.lineWidth = Math.max(1, 0.75 * ptToPx);
        ctx.strokeRect(cellX, cellY, cellW, cellH);
      }

      const txBody = getFirstChild(tc, 'txBody');
      if (txBody) {
        const defaultCellColor =
          cellBgLum < 0.45 ? '#ffffff' : `#${theme.colors.tx1 || '0f172a'}`;
        const paras = parseParagraphsFromTxBody(
          txBody,
          theme,
          13,
          defaultCellColor,
          undefined,
          undefined,
          ri === 0 && firstRowAccent
        );
        const anchorAttr = getAttr(tcPr, 'anchor');
        const vAnchor = anchorAttr === 'b' ? 'bottom' : anchorAttr === 't' ? 'top' : 'middle';
        const marL = (parseFloat(getAttr(tcPr, 'marL') || '91440') / EMU_PER_PT) * ptToPx;
        const marR = (parseFloat(getAttr(tcPr, 'marR') || '91440') / EMU_PER_PT) * ptToPx;
        const marT = (parseFloat(getAttr(tcPr, 'marT') || '45720') / EMU_PER_PT) * ptToPx;
        const marB = (parseFloat(getAttr(tcPr, 'marB') || '45720') / EMU_PER_PT) * ptToPx;
        drawRichTextBox(ctx, paras, cellX, cellY, cellW, cellH, vAnchor, ptToPx, marL, marT, marR, marB);
      }
    }
  }
}

interface ParsedChartSeries {
  name: string;
  values: number[];
  color: string;
}

function extractChartCacheStrings(parent: Element | null, tagName: string): string[] {
  if (!parent) return [];
  const container = getFirstChild(parent, tagName);
  if (!container) return [];
  const pts = getDescendants(container, 'pt');
  pts.sort((a, b) => (parseInt(getAttr(a, 'idx') || '0', 10) || 0) - (parseInt(getAttr(b, 'idx') || '0', 10) || 0));
  return pts.map((pt) => getFirstChild(pt, 'v')?.textContent?.trim() || '');
}

function extractChartCacheNumbers(parent: Element | null, tagName: string): number[] {
  return extractChartCacheStrings(parent, tagName).map((s) => {
    const v = parseFloat(s);
    return Number.isFinite(v) ? v : 0;
  });
}

function renderChartXml(
  ctx: CanvasRenderingContext2D,
  chartDoc: Document,
  tr: Transform2D,
  theme: ThemeContext,
  emuToPx: number,
  ptToPx: number
) {
  const x = tr.x * emuToPx;
  const y = tr.y * emuToPx;
  const w = tr.cx * emuToPx;
  const h = tr.cy * emuToPx;
  if (w < 40 || h < 40) return;

  const palette = [
    theme.colors.accent1 ? `#${theme.colors.accent1}` : '#2563eb',
    theme.colors.accent2 ? `#${theme.colors.accent2}` : '#ea580c',
    theme.colors.accent3 ? `#${theme.colors.accent3}` : '#16a34a',
    theme.colors.accent4 ? `#${theme.colors.accent4}` : '#d97706',
    theme.colors.accent5 ? `#${theme.colors.accent5}` : '#0284c7',
    theme.colors.accent6 ? `#${theme.colors.accent6}` : '#7c3aed',
  ];

  // Soft white chart card backdrop
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = Math.max(1, 0.8 * ptToPx);
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  // Title
  const titleEl = getDescendant(chartDoc, 'title');
  let titleText = '';
  if (titleEl) {
    const ts = getDescendants(titleEl, 't');
    titleText = ts.map((t) => t.textContent || '').join('').trim();
  }
  let topPad = 14 * ptToPx;
  if (titleText) {
    const titlePx = Math.max(12, Math.min(24, 15 * ptToPx));
    ctx.font = `700 ${titlePx.toFixed(1)}px ${theme.majorFont}`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(titleText, x + w / 2, y + 8 * ptToPx, w - 24 * ptToPx);
    topPad = titlePx + 18 * ptToPx;
  }

  const plotArea = getDescendant(chartDoc, 'plotArea');
  if (!plotArea) {
    ctx.restore();
    return;
  }

  const barChart = getFirstChild(plotArea, 'barChart');
  const lineChart = getFirstChild(plotArea, 'lineChart');
  const areaChart = getFirstChild(plotArea, 'areaChart');
  const pieChart = getFirstChild(plotArea, 'pieChart') || getFirstChild(plotArea, 'doughnutChart');
  const chartNode = barChart || lineChart || areaChart || pieChart;
  if (!chartNode) {
    ctx.restore();
    return;
  }

  const serEls = getDirectChildren(chartNode, 'ser');
  if (serEls.length === 0) {
    ctx.restore();
    return;
  }

  let categories: string[] = [];
  const series: ParsedChartSeries[] = serEls.map((ser, sIdx) => {
    const tx = getFirstChild(ser, 'tx');
    const nameStrs = extractChartCacheStrings(tx, 'strRef');
    const name = nameStrs[0] || getFirstChild(tx || ser, 'v')?.textContent?.trim() || `Series ${sIdx + 1}`;
    const cat = getFirstChild(ser, 'cat');
    if (categories.length === 0 && cat) {
      categories = extractChartCacheStrings(cat, 'strRef');
      if (categories.length === 0) categories = extractChartCacheStrings(cat, 'numRef');
    }
    const val = getFirstChild(ser, 'val');
    const values = extractChartCacheNumbers(val, 'numRef');
    const spPr = getFirstChild(ser, 'spPr');
    const col = resolveColorNode(spPr ? getFirstChild(spPr, 'solidFill') : null, theme) || palette[sIdx % palette.length];
    return { name, values, color: col };
  });

  const labelFontPx = Math.max(9, Math.min(14, 10 * ptToPx));
  ctx.font = `500 ${labelFontPx.toFixed(1)}px ${theme.minorFont}`;

  // Pie / Doughnut chart
  if (pieChart) {
    const isDoughnut = getLocalName(pieChart) === 'doughnutChart';
    const vals = series[0].values;
    const sum = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1;
    const radius = Math.min((w * 0.56) / 2, (h - topPad - 20 * ptToPx) / 2);
    const cx = x + w * 0.36;
    const cy = y + topPad + (h - topPad) / 2;
    let angle = -Math.PI / 2;

    vals.forEach((v, i) => {
      const slice = (Math.max(0, v) / sum) * Math.PI * 2;
      ctx.fillStyle = palette[i % palette.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, angle, angle + slice);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      angle += slice;
    });

    if (isDoughnut) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.52, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend on right
    const legX = x + w * 0.68;
    let legY = y + topPad + 12 * ptToPx;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    vals.forEach((v, i) => {
      if (legY > y + h - 16) return;
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(legX, legY - 5, 10, 10);
      ctx.fillStyle = '#1e293b';
      const pct = Math.round((Math.max(0, v) / sum) * 100);
      const lbl = `${categories[i] || `Mục ${i + 1}`} (${pct}%)`;
      ctx.fillText(lbl, legX + 16, legY, w * 0.29);
      legY += labelFontPx + 8;
    });

    ctx.restore();
    return;
  }

  // Bar / Column / Line / Area chart
  const hasLegend = series.length > 1;
  const botPad = (hasLegend ? 44 : 28) * ptToPx;
  const leftPad = 42 * ptToPx;
  const rightPad = 16 * ptToPx;
  const px = x + leftPad;
  const py = y + topPad;
  const pw = Math.max(20, w - leftPad - rightPad);
  const ph = Math.max(20, h - topPad - botPad);

  let maxVal = 0;
  let minVal = 0;
  for (const s of series) {
    for (const v of s.values) {
      if (v > maxVal) maxVal = v;
      if (v < minVal) minVal = v;
    }
  }
  if (maxVal === minVal) maxVal = minVal + 10;
  const span = maxVal - minVal;

  // Gridlines
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const val = minVal + (span * i) / ticks;
    const gy = py + ph - (i / ticks) * ph;
    ctx.beginPath();
    ctx.moveTo(px, gy);
    ctx.lineTo(px + pw, gy);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillText(Math.abs(val) >= 100 ? Math.round(val).toString() : val.toFixed(1).replace(/\.0$/, ''), px - 6, gy);
  }

  const count = Math.max(categories.length, ...series.map((s) => s.values.length), 1);
  const groupW = pw / count;
  const zeroY = py + ph - ((0 - minVal) / span) * ph;

  if (barChart) {
    const innerPad = groupW * 0.16;
    const bw = (groupW - innerPad * 2) / series.length;
    series.forEach((s, si) => {
      ctx.fillStyle = s.color;
      s.values.forEach((v, ci) => {
        const valY = py + ph - ((v - minVal) / span) * ph;
        const bx = px + ci * groupW + innerPad + si * bw;
        const bh = zeroY - valY;
        ctx.fillRect(bx, Math.min(valY, zeroY), Math.max(2, bw - 2), Math.max(1, Math.abs(bh)));
      });
    });
  } else {
    series.forEach((s) => {
      if (s.values.length === 0) return;
      ctx.beginPath();
      s.values.forEach((v, ci) => {
        const cx = px + (ci + 0.5) * groupW;
        const cy = py + ph - ((v - minVal) / span) * ph;
        if (ci === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(2, 2.2 * ptToPx);
      ctx.stroke();
      s.values.forEach((v, ci) => {
        const cx = px + (ci + 0.5) * groupW;
        const cy = py + ph - ((v - minVal) / span) * ph;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(3, 3.2 * ptToPx), 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  // X-axis categories
  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i < count; i++) {
    const lbl = categories[i] || `${i + 1}`;
    ctx.fillText(lbl, px + (i + 0.5) * groupW, py + ph + 6, groupW - 4);
  }

  // Legend
  if (hasLegend) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const legY = y + h - 14 * ptToPx;
    let legX = px;
    for (const s of series) {
      if (legX > x + w - 40) break;
      ctx.fillStyle = s.color;
      ctx.fillRect(legX, legY - 4, 10, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillText(s.name, legX + 14, legY);
      legX += ctx.measureText(s.name).width + 30;
    }
  }

  ctx.restore();
}

function applyOuterShadow(
  ctx: CanvasRenderingContext2D,
  spPr: Element | null | undefined,
  theme: ThemeContext,
  ptToPx: number
) {
  const effectLst = spPr ? getFirstChild(spPr, 'effectLst') : null;
  const shdw = effectLst ? getFirstChild(effectLst, 'outerShdw') : null;
  if (!shdw) return;
  const blur = (parseFloat(getAttr(shdw, 'blurRad') || '0') / EMU_PER_PT) * ptToPx;
  const dist = (parseFloat(getAttr(shdw, 'dist') || '0') / EMU_PER_PT) * ptToPx;
  const dir = (parseFloat(getAttr(shdw, 'dir') || '0') / 60000) * (Math.PI / 180);
  const col = resolveColorNode(shdw, theme) || 'rgba(15, 23, 42, 0.25)';
  ctx.shadowColor = col;
  ctx.shadowBlur = Math.max(0, Math.min(24, blur));
  ctx.shadowOffsetX = Math.cos(dir) * dist;
  ctx.shadowOffsetY = Math.sin(dir) * dist;
}

function clearShadow(ctx: CanvasRenderingContext2D) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

async function renderShapeNode(
  ctx: CanvasRenderingContext2D,
  node: Element,
  lookup: ZipLookup,
  rels: RelsMap,
  theme: ThemeContext,
  emuToPx: number,
  ptToPx: number,
  groupStack: GroupTransform[],
  perDocCache: Map<string, HTMLImageElement | null>,
  skipPlaceholders: boolean,
  layoutCtx?: SlideLayoutContext,
  bgLuminance = 1
): Promise<boolean> {
  const tag = getLocalName(node);

  // Handle mc:AlternateContent (Office Math, SmartArt, WordArt, SVG, icons, OLE fallback)
  if (tag === 'AlternateContent') {
    const choice = getFirstChild(node, 'Choice');
    const fallback = getFirstChild(node, 'Fallback');
    if (choice) {
      let renderedAny = false;
      for (let c = 0; c < choice.childNodes.length; c++) {
        const ch = choice.childNodes[c];
        if (ch.nodeType !== 1) continue;
        const ok = await renderShapeNode(
          ctx,
          ch as Element,
          lookup,
          rels,
          theme,
          emuToPx,
          ptToPx,
          groupStack,
          perDocCache,
          skipPlaceholders,
          layoutCtx,
          bgLuminance
        );
        if (ok) renderedAny = true;
      }
      if (renderedAny) return true;
    }
    if (fallback) {
      let renderedAny = false;
      for (let c = 0; c < fallback.childNodes.length; c++) {
        const ch = fallback.childNodes[c];
        if (ch.nodeType !== 1) continue;
        const ok = await renderShapeNode(
          ctx,
          ch as Element,
          lookup,
          rels,
          theme,
          emuToPx,
          ptToPx,
          groupStack,
          perDocCache,
          skipPlaceholders,
          layoutCtx,
          bgLuminance
        );
        if (ok) renderedAny = true;
      }
      return renderedAny;
    }
    return false;
  }

  if (tag === 'grpSp') {
    const grpSpPr = getFirstChild(node, 'grpSpPr');
    const gXfrm = parseGroupTransform(grpSpPr ? getFirstChild(grpSpPr, 'xfrm') : null);
    const nextStack = gXfrm ? [...groupStack, gXfrm] : groupStack;
    await renderShapeTree(
      ctx,
      lookup,
      node,
      rels,
      theme,
      emuToPx,
      ptToPx,
      nextStack,
      perDocCache,
      skipPlaceholders,
      layoutCtx,
      bgLuminance
    );
    return true;
  }

  if (tag === 'pic') {
    if (skipPlaceholders && getDescendant(node, 'ph')) return false;
    const phRef = resolvePlaceholderRef(node, layoutCtx);
    const spPr = getFirstChild(node, 'spPr');
    const tr = parseXfrm(
      (spPr ? getFirstChild(spPr, 'xfrm') : null) || phRef.xfrm,
      groupStack
    );
    if (!tr || tr.cx <= 0 || tr.cy <= 0) return false;

    const blipFill = getFirstChild(node, 'blipFill') || (spPr ? getFirstChild(spPr, 'blipFill') : null);
    const resolved = await resolveBlipImage(blipFill, lookup, rels, perDocCache);
    if (!resolved || !blipFill) return false;

    const x = tr.x * emuToPx;
    const y = tr.y * emuToPx;
    const w = tr.cx * emuToPx;
    const h = tr.cy * emuToPx;

    const prstGeom = spPr ? getFirstChild(spPr, 'prstGeom') : null;
    const prst = getAttr(prstGeom, 'prst') || 'rect';
    const custGeom = spPr ? getFirstChild(spPr, 'custGeom') : null;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (tr.rot) ctx.rotate(tr.rot);
    ctx.scale(tr.flipH ? -1 : 1, tr.flipV ? -1 : 1);

    applyOuterShadow(ctx, spPr, theme, ptToPx);

    if (custGeom || (prst && prst !== 'rect')) {
      ctx.save();
      const built = custGeom
        ? buildCustomGeometryPath(ctx, custGeom, -w / 2, -h / 2, w, h)
        : (buildGeometryPath(ctx, prst, -w / 2, -h / 2, w, h, prstGeom), true);
      if (built) ctx.clip();
      drawBlipImageInRect(ctx, resolved.img, blipFill, -w / 2, -h / 2, w, h, resolved.opacity);
      ctx.restore();
    } else {
      drawBlipImageInRect(ctx, resolved.img, blipFill, -w / 2, -h / 2, w, h, resolved.opacity);
    }

    clearShadow(ctx);

    // Optional border on picture
    const ln = spPr ? getFirstChild(spPr, 'ln') : null;
    if (ln && !getFirstChild(ln, 'noFill')) {
      const strokeCol = resolveColorNode(getFirstChild(ln, 'solidFill'), theme);
      if (strokeCol) {
        const wRaw = parseFloat(getAttr(ln, 'w') || '12700');
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = Math.max(1, (wRaw / EMU_PER_PT) * ptToPx);
        if (custGeom) {
          buildCustomGeometryPath(ctx, custGeom, -w / 2, -h / 2, w, h);
        } else {
          buildGeometryPath(ctx, prst, -w / 2, -h / 2, w, h, prstGeom);
        }
        ctx.stroke();
      }
    }

    ctx.restore();
    return true;
  }

  if (tag === 'sp' || tag === 'cxnSp') {
    if (skipPlaceholders && getDescendant(node, 'ph')) return false;
    const phRef = resolvePlaceholderRef(node, layoutCtx);
    const spPr = getFirstChild(node, 'spPr');
    const tr = parseXfrm(
      (spPr ? getFirstChild(spPr, 'xfrm') : null) || phRef.xfrm,
      groupStack
    );
    if (!tr || (tr.cx <= 0 && tr.cy <= 0)) return false;

    const x = tr.x * emuToPx;
    const y = tr.y * emuToPx;
    const w = tr.cx * emuToPx;
    const h = tr.cy * emuToPx;

    const custGeom = spPr ? getFirstChild(spPr, 'custGeom') : null;
    const prstGeom = spPr ? getFirstChild(spPr, 'prstGeom') : null;
    const prst = getAttr(prstGeom, 'prst') || (tag === 'cxnSp' ? 'line' : 'rect');
    const isLine =
      !custGeom &&
      (prst === 'line' ||
        prst === 'straightConnector1' ||
        prst.startsWith('bentConnector') ||
        prst.startsWith('curvedConnector'));

    const styleNode = getFirstChild(node, 'style');
    let fill = buildFillStyle(ctx, spPr, theme, -w / 2, -h / 2, w, h);

    // Check shape style fillRef referencing theme fillStyleLst
    if (!fill && !isLine && spPr && !getFirstChild(spPr, 'noFill') && styleNode) {
      const fillRef = getFirstChild(styleNode, 'fillRef');
      const idx = parseInt(getAttr(fillRef, 'idx') || '0', 10);
      if (idx > 0 && fillRef) {
        const phClr = parseColorRgb(fillRef, theme);
        const themeFillEl = theme.fillStyleLst[idx - 1];
        if (themeFillEl) {
          fill = buildFillFromNode(ctx, themeFillEl, theme, -w / 2, -h / 2, w, h, phClr);
        }
        if (!fill && phClr) fill = rgbToCss(phClr);
      }
    }

    // Check image fill inside shape (<p:sp><p:spPr><a:blipFill>)
    const shapeBlipFill = spPr ? getFirstChild(spPr, 'blipFill') : null;
    const resolvedShapeBlip = shapeBlipFill
      ? await resolveBlipImage(shapeBlipFill, lookup, rels, perDocCache)
      : null;

    const ln = spPr ? getFirstChild(spPr, 'ln') : null;
    let strokeColor: string | null = null;
    let strokeWidthPx = 1;
    let strokeDash: number[] = [];
    let headEndType = '';
    let tailEndType = '';
    if (ln && !getFirstChild(ln, 'noFill')) {
      strokeColor = resolveColorNode(getFirstChild(ln, 'solidFill'), theme);
      const wRaw = parseFloat(getAttr(ln, 'w') || '12700');
      strokeWidthPx = Math.max(1, (wRaw / EMU_PER_PT) * ptToPx);
      const dashVal = getAttr(getFirstChild(ln, 'prstDash'), 'val');
      if (dashVal === 'dash' || dashVal === 'lgDash') {
        strokeDash = [strokeWidthPx * 4, strokeWidthPx * 2.5];
      } else if (dashVal === 'sysDot' || dashVal === 'dot') {
        strokeDash = [strokeWidthPx * 1.5, strokeWidthPx * 2];
      } else if (dashVal === 'dashDot' || dashVal === 'lgDashDot') {
        strokeDash = [strokeWidthPx * 4, strokeWidthPx * 2, strokeWidthPx * 1.2, strokeWidthPx * 2];
      }
      headEndType = getAttr(getFirstChild(ln, 'headEnd'), 'type') || '';
      tailEndType = getAttr(getFirstChild(ln, 'tailEnd'), 'type') || '';
    } else if (!ln && styleNode) {
      const lnRef = getFirstChild(styleNode, 'lnRef');
      const idx = parseInt(getAttr(lnRef, 'idx') || '0', 10);
      if (idx > 0 && lnRef) {
        const phClr = parseColorRgb(lnRef, theme);
        const themeLn = theme.lnStyleLst[idx - 1];
        if (themeLn) {
          const wRaw = parseFloat(getAttr(themeLn, 'w') || '12700');
          strokeWidthPx = Math.max(1, (wRaw / EMU_PER_PT) * ptToPx);
          strokeColor =
            resolveColorNode(getFirstChild(themeLn, 'solidFill'), theme, phClr) ||
            (phClr ? rgbToCss(phClr) : null);
        } else if (phClr) {
          strokeColor = rgbToCss(phClr);
        }
      }
    }

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (tr.rot) ctx.rotate(tr.rot);
    ctx.scale(tr.flipH ? -1 : 1, tr.flipV ? -1 : 1);

    const tracePath = () => {
      if (custGeom) {
        const ok = buildCustomGeometryPath(ctx, custGeom, -w / 2, -h / 2, w, h);
        if (!ok) buildGeometryPath(ctx, 'rect', -w / 2, -h / 2, w, h, null);
      } else {
        buildGeometryPath(ctx, prst, -w / 2, -h / 2, w, h, prstGeom);
      }
    };

    if (fill || resolvedShapeBlip || strokeColor) {
      applyOuterShadow(ctx, spPr, theme, ptToPx);

      if (fill && !isLine) {
        tracePath();
        ctx.fillStyle = fill;
        ctx.fill('evenodd');
      }

      if (resolvedShapeBlip && shapeBlipFill && !isLine) {
        clearShadow(ctx);
        ctx.save();
        tracePath();
        ctx.clip();
        drawBlipImageInRect(
          ctx,
          resolvedShapeBlip.img,
          shapeBlipFill,
          -w / 2,
          -h / 2,
          w,
          h,
          resolvedShapeBlip.opacity
        );
        ctx.restore();
      }

      clearShadow(ctx);

      if (strokeColor) {
        tracePath();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidthPx;
        ctx.setLineDash(strokeDash);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isLine && (headEndType || tailEndType)) {
          if (tailEndType) {
            drawArrowHead(ctx, w / 2, h / 2, -w / 2, -h / 2, tailEndType, strokeColor, strokeWidthPx);
          }
          if (headEndType) {
            drawArrowHead(ctx, -w / 2, -h / 2, w / 2, h / 2, headEndType, strokeColor, strokeWidthPx);
          }
        }
      }
    }

    const txBody = getFirstChild(node, 'txBody');
    if (txBody && !isLine && w > 6 && h > 6) {
      const bodyPr = getFirstChild(txBody, 'bodyPr') || phRef.bodyPr;
      const anchorAttr = getAttr(bodyPr, 'anchor') || getAttr(phRef.bodyPr, 'anchor');
      const vAnchor = anchorAttr === 'ctr' ? 'middle' : anchorAttr === 'b' ? 'bottom' : 'top';
      const lIns = (parseFloat(getAttr(bodyPr, 'lIns') || '91440') / EMU_PER_PT) * ptToPx;
      const rIns = (parseFloat(getAttr(bodyPr, 'rIns') || '91440') / EMU_PER_PT) * ptToPx;
      const tIns = (parseFloat(getAttr(bodyPr, 'tIns') || '45720') / EMU_PER_PT) * ptToPx;
      const bIns = (parseFloat(getAttr(bodyPr, 'bIns') || '45720') / EMU_PER_PT) * ptToPx;
      const wrapAttr = getAttr(bodyPr, 'wrap');
      const wrap = wrapAttr !== 'none';

      const normAutofit = bodyPr ? getFirstChild(bodyPr, 'normAutofit') : null;
      const fontScale = normAutofit
        ? Math.max(0.4, Math.min(1, parseFloat(getAttr(normAutofit, 'fontScale') || '100000') / 100000))
        : 1;
      const lnSpcReduction = normAutofit
        ? Math.max(0, Math.min(0.4, parseFloat(getAttr(normAutofit, 'lnSpcReduction') || '0') / 100000))
        : 0;

      // Smart readable default text color based on shape fill or slide background brightness
      let defaultTextColor = `#${theme.colors.tx1 || '0f172a'}`;
      if (typeof fill === 'string') {
        const lum = parseColorCssLuminance(fill);
        if (lum !== null) defaultTextColor = lum < 0.45 ? '#ffffff' : '#0f172a';
      } else if (!resolvedShapeBlip) {
        if (bgLuminance < 0.42) defaultTextColor = '#f8fafc';
      }

      const ph = getDescendant(node, 'ph');
      const phType = getAttr(ph, 'type') || '';
      const isCenteredDefault = phType === 'ctrTitle' || phType === 'subTitle';

      const paragraphs = parseParagraphsFromTxBody(
        txBody,
        theme,
        resolveDefaultFontSizeForShape(node),
        defaultTextColor,
        phRef,
        layoutCtx?.slideNumber,
        isCenteredDefault
      );

      drawRichTextBox(
        ctx,
        paragraphs,
        -w / 2,
        -h / 2,
        w,
        h,
        vAnchor,
        ptToPx,
        lIns,
        tIns,
        rIns,
        bIns,
        { wrap, fontScale, lnSpcReduction }
      );
    }

    ctx.restore();
    return true;
  }

  if (tag === 'graphicFrame') {
    const tr = parseXfrm(getFirstChild(node, 'xfrm'), groupStack);
    if (!tr || tr.cx <= 0 || tr.cy <= 0) return false;

    // 1. Tables
    const tbl = getDescendant(node, 'tbl');
    if (tbl) {
      await renderTableElement(
        ctx,
        tbl,
        tr,
        theme,
        emuToPx,
        ptToPx,
        layoutCtx?.tableStyles || new Map()
      );
      return true;
    }

    // 2. Charts (ppt/charts/chartN.xml)
    const chartRef = getDescendant(node, 'chart');
    if (chartRef) {
      const rId = getRelAttr(chartRef, 'id');
      if (rId && rels[rId]) {
        const cFile = findZipFile(lookup, rels[rId]);
        if (cFile) {
          const cDoc = parseXml(await cFile.async('string'));
          if (cDoc) {
            renderChartXml(ctx, cDoc, tr, theme, emuToPx, ptToPx);
            return true;
          }
        }
      }
    }

    // 3. SmartArt Diagrams (ppt/diagrams/drawingN.xml)
    const dgmRelIds = getDescendant(node, 'relIds');
    if (dgmRelIds) {
      const dmId = getRelAttr(dgmRelIds, 'dm');
      const dmPath = dmId ? rels[dmId] : '';
      let drawingPath = '';
      if (dmPath) {
        const dmFile = findZipFile(lookup, dmPath);
        if (dmFile) {
          const dmDoc = parseXml(await dmFile.async('string'));
          const dataModelExt = dmDoc ? getDescendant(dmDoc, 'dataModelExt') : null;
          const drawRid = dataModelExt ? getAttr(dataModelExt, 'relId') : null;
          if (drawRid && rels[drawRid]) drawingPath = rels[drawRid];
        }
      }
      if (!drawingPath) {
        const match = dmPath.match(/data(\d+)\.xml$/i);
        if (match) {
          const candidate = dmPath.replace(/data(\d+)\.xml$/i, `drawing${match[1]}.xml`);
          if (findZipFile(lookup, candidate)) drawingPath = candidate;
        }
      }
      if (drawingPath) {
        const drwFile = findZipFile(lookup, drawingPath);
        if (drwFile) {
          const drwDoc = parseXml(await drwFile.async('string'));
          const drwTree = drwDoc ? getDescendant(drwDoc, 'spTree') : null;
          if (drwTree) {
            const drwRels = relsDocToMap(await loadRelsDoc(lookup, drawingPath), drawingPath);
            await renderShapeTree(
              ctx,
              lookup,
              drwTree,
              drwRels,
              theme,
              emuToPx,
              ptToPx,
              groupStack,
              perDocCache,
              false,
              layoutCtx,
              bgLuminance
            );
            return true;
          }
        }
      }
    }

    // 4. OLE Objects (e.g. MathType equations) that carry a fallback <p:pic>
    const olePic = getDescendant(node, 'pic');
    if (olePic) {
      return renderShapeNode(
        ctx,
        olePic,
        lookup,
        rels,
        theme,
        emuToPx,
        ptToPx,
        groupStack,
        perDocCache,
        false,
        layoutCtx,
        bgLuminance
      );
    }
  }

  return false;
}

async function renderShapeTree(
  ctx: CanvasRenderingContext2D,
  lookup: ZipLookup,
  spTree: Element,
  rels: RelsMap,
  theme: ThemeContext,
  emuToPx: number,
  ptToPx: number,
  groupStack: GroupTransform[],
  perDocCache: Map<string, HTMLImageElement | null>,
  skipPlaceholders = false,
  layoutCtx?: SlideLayoutContext,
  bgLuminance = 1
) {
  const children = spTree.childNodes;
  for (let i = 0; i < children.length; i++) {
    const raw = children[i];
    if (raw.nodeType !== 1) continue;
    try {
      await renderShapeNode(
        ctx,
        raw as Element,
        lookup,
        rels,
        theme,
        emuToPx,
        ptToPx,
        groupStack,
        perDocCache,
        skipPlaceholders,
        layoutCtx,
        bgLuminance
      );
    } catch {
      // Never let one malformed shape abort the entire slide
    }
  }
}

function extractNotesPlainText(notesDoc: Document | null): string {
  if (!notesDoc) return '';
  const txBodies = notesDoc.getElementsByTagName('*');
  const lines: string[] = [];
  for (let i = 0; i < txBodies.length; i++) {
    const el = txBodies[i];
    if (getLocalName(el) !== 'sp') continue;
    const ph = getDescendant(el, 'ph');
    if (ph && getAttr(ph, 'type') !== 'body') continue;
    const tNodes = el.getElementsByTagName('*');
    let chunk = '';
    for (let j = 0; j < tNodes.length; j++) {
      if (getLocalName(tNodes[j]) === 't') {
        chunk += tNodes[j].textContent || '';
      } else if (getLocalName(tNodes[j]) === 'p' && chunk.trim()) {
        lines.push(chunk.trim());
        chunk = '';
      }
    }
    if (chunk.trim()) lines.push(chunk.trim());
  }
  return lines.join('\n').trim();
}

/**
 * Loads a PowerPoint `.pptx` file completely client-side via JSZip and renders
 * every slide to a crisp high-DPI canvas image (`BoardPage`) with broad OOXML
 * fidelity: AlternateContent, placeholders, SmartArt, charts, OMML math,
 * MathType WMF/EMF equations, custom geometry, image-filled shapes, and tables.
 */
export async function loadPptxFileAsBoardPages(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<BoardPage[]> {
  const lower = (file.name || '').toLowerCase();
  if (lower.endsWith('.ppt') && !lower.endsWith('.pptx')) {
    throw new Error(
      'Định dạng .ppt cũ không thể mở trực tiếp trên trình duyệt. Thầy/cô vui lòng mở file trong PowerPoint và chọn "Save As → PowerPoint Presentation (.pptx)" hoặc xuất sang PDF rồi tải lên nhé!'
    );
  }

  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const lookup = buildZipLookup(zip);

  const presFile = findZipFile(lookup, 'ppt/presentation.xml');
  if (!presFile) {
    throw new Error('File PowerPoint (.pptx) không hợp lệ hoặc bị hỏng.');
  }

  const presDoc = parseXml(await presFile.async('string'));
  if (!presDoc) {
    throw new Error('Không đọc được cấu trúc slide của file PowerPoint.');
  }

  const presRelsDoc = await loadRelsDoc(lookup, 'ppt/presentation.xml');
  const presRels = relsDocToMap(presRelsDoc, 'ppt/presentation.xml');

  // Slide size in EMUs (default widescreen 16:9)
  const sldSz = getDescendant(presDoc, 'sldSz');
  const slideW_Emu = parseFloat(getAttr(sldSz, 'cx') || '12192000') || 12192000;
  const slideH_Emu = parseFloat(getAttr(sldSz, 'cy') || '6858000') || 6858000;

  const canvasW = PPT_TARGET_WIDTH;
  const canvasH = Math.max(600, Math.round((canvasW * slideH_Emu) / slideW_Emu));
  const emuToPx = canvasW / slideW_Emu;
  const ptToPx = emuToPx * EMU_PER_PT;

  // Default theme colors & fonts
  const defaultThemePath =
    getRelByType(presRelsDoc, 'ppt/presentation.xml', '/theme') || 'ppt/theme/theme1.xml';
  const defaultThemeFile = findZipFile(lookup, defaultThemePath);
  const defaultTheme = parseTheme(
    defaultThemeFile ? parseXml(await defaultThemeFile.async('string')) : null
  );

  // Table styles (optional)
  const tableStyles = new Map<string, Element>();
  const tblStylesFile = findZipFile(lookup, 'ppt/tableStyles.xml');
  if (tblStylesFile) {
    const tblDoc = parseXml(await tblStylesFile.async('string'));
    if (tblDoc) {
      for (const st of getDescendants(tblDoc, 'tblStyle')) {
        const id = getAttr(st, 'styleId');
        if (id) tableStyles.set(id.trim(), st);
      }
    }
  }

  // Ordered slide list from presentation.xml
  const slidePaths: string[] = [];
  const sldIdLst = getDescendant(presDoc, 'sldIdLst');
  if (sldIdLst) {
    for (const sldId of getDirectChildren(sldIdLst, 'sldId')) {
      const ridAttr = getRelAttr(sldId, 'id');
      if (ridAttr && presRels[ridAttr]) {
        slidePaths.push(presRels[ridAttr]);
      }
    }
  }

  if (slidePaths.length === 0) {
    const fallbackKeys = Object.keys(zip.files)
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
        const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
        return na - nb;
      });
    slidePaths.push(...fallbackKeys);
  }

  if (slidePaths.length === 0) {
    throw new Error('Không tìm thấy trang trình chiếu (slide) nào trong file .pptx này.');
  }

  const perDocCache = new Map<string, HTMLImageElement | null>();
  const themeCache = new Map<string, ThemeContext>();
  const pages: BoardPage[] = [];
  const total = slidePaths.length;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không khởi tạo được khung vẽ slide.');
  }

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const slidePath = slidePaths[i];
    const slideFile = findZipFile(lookup, slidePath);
    if (!slideFile) continue;

    const slideDoc = parseXml(await slideFile.async('string'));
    if (!slideDoc) continue;

    const slideRelsDoc = await loadRelsDoc(lookup, slidePath);
    const slideRels = relsDocToMap(slideRelsDoc, slidePath);

    // Resolve slideLayout, slideMaster & master-specific theme
    const layoutPath = getRelByType(slideRelsDoc, slidePath, 'slideLayout');
    let layoutDoc: Document | null = null;
    let layoutRels: RelsMap = {};
    let masterDoc: Document | null = null;
    let masterRels: RelsMap = {};
    let activeTheme = defaultTheme;

    if (layoutPath) {
      const lFile = findZipFile(lookup, layoutPath);
      if (lFile) {
        layoutDoc = parseXml(await lFile.async('string'));
        const lRelsDoc = await loadRelsDoc(lookup, layoutPath);
        layoutRels = relsDocToMap(lRelsDoc, layoutPath);
        const masterPath = getRelByType(lRelsDoc, layoutPath, 'slideMaster');
        if (masterPath) {
          const mFile = findZipFile(lookup, masterPath);
          if (mFile) {
            masterDoc = parseXml(await mFile.async('string'));
            const mRelsDoc = await loadRelsDoc(lookup, masterPath);
            masterRels = relsDocToMap(mRelsDoc, masterPath);
            const mThemePath = getRelByType(mRelsDoc, masterPath, '/theme');
            if (mThemePath) {
              if (themeCache.has(mThemePath)) {
                activeTheme = themeCache.get(mThemePath)!;
              } else {
                const tFile = findZipFile(lookup, mThemePath);
                if (tFile) {
                  activeTheme = parseTheme(parseXml(await tFile.async('string')));
                  themeCache.set(mThemePath, activeTheme);
                }
              }
            }
          }
        }
      }
    }

    // Load optional speaker notes
    const notesPath = getRelByType(slideRelsDoc, slidePath, 'notesSlide');
    let speakerNotes = '';
    if (notesPath) {
      const nFile = findZipFile(lookup, notesPath);
      if (nFile) {
        speakerNotes = extractNotesPlainText(parseXml(await nFile.async('string')));
      }
    }

    // Respect both slide-level and layout-level showMasterSp flags
    const slideShowMaster = getAttr(slideDoc.documentElement, 'showMasterSp') !== '0';
    const layoutShowMaster = !layoutDoc || getAttr(layoutDoc.documentElement, 'showMasterSp') !== '0';

    const bgChain: Array<{ doc: Document; rels: RelsMap }> = [{ doc: slideDoc, rels: slideRels }];
    if (layoutDoc) bgChain.push({ doc: layoutDoc, rels: layoutRels });
    if (masterDoc) bgChain.push({ doc: masterDoc, rels: masterRels });

    const layoutCtx: SlideLayoutContext = {
      layoutDoc,
      masterDoc,
      theme: activeTheme,
      slideNumber: i + 1,
      tableStyles,
    };

    ctx.clearRect(0, 0, canvasW, canvasH);
    const bgLuminance = await renderBackground(
      ctx,
      lookup,
      bgChain,
      activeTheme,
      canvasW,
      canvasH,
      perDocCache
    );

    if (slideShowMaster && layoutShowMaster && masterDoc) {
      const mTree = getDescendant(masterDoc, 'spTree');
      if (mTree) {
        await renderShapeTree(
          ctx,
          lookup,
          mTree,
          masterRels,
          activeTheme,
          emuToPx,
          ptToPx,
          [],
          perDocCache,
          true,
          layoutCtx,
          bgLuminance
        );
      }
    }
    if (slideShowMaster && layoutDoc) {
      const lTree = getDescendant(layoutDoc, 'spTree');
      if (lTree) {
        await renderShapeTree(
          ctx,
          lookup,
          lTree,
          layoutRels,
          activeTheme,
          emuToPx,
          ptToPx,
          [],
          perDocCache,
          true,
          layoutCtx,
          bgLuminance
        );
      }
    }

    const sTree = getDescendant(slideDoc, 'spTree');
    if (sTree) {
      await renderShapeTree(
        ctx,
        lookup,
        sTree,
        slideRels,
        activeTheme,
        emuToPx,
        ptToPx,
        [],
        perDocCache,
        false,
        layoutCtx,
        bgLuminance
      );
    }

    // Keep references tidy for lint/future extensibility
    void getAllRelsByType;

    const imageUrl = canvas.toDataURL('image/jpeg', 0.92);
    pages.push({
      id: makeId(`ppt_s${i + 1}`),
      title: `${file.name} — Slide ${i + 1}`,
      kind: 'ppt',
      width: canvasW,
      height: canvasH,
      imageUrl,
      pattern: 'blank',
      sourceName: file.name,
      speakerNotes: speakerNotes || undefined,
    });
  }

  canvas.width = 0;
  canvas.height = 0;
  perDocCache.clear();
  themeCache.clear();

  return pages;
}
