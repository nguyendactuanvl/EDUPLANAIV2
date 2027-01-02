/**
 * Lightweight pure-TypeScript renderer for Windows Metafile (.wmf) and
 * Enhanced Metafile (.emf) assets embedded inside PowerPoint (.pptx) files.
 *
 * Vietnamese Math presentations generated with MathType / Equation Editor store
 * formulas as `.wmf` or `.emf` inside `ppt/media/`, which browsers cannot load
 * via `<img>`. This module replays vector & text records onto an offscreen
 * `<canvas>` so equations, Greek symbols, lines, brackets, and diagrams appear
 * cleanly inside the slide.
 */

interface GdiFont {
  kind: 'font';
  height: number;
  weight: number;
  italic: boolean;
  underline: boolean;
  strikeOut: boolean;
  faceName: string;
}

interface GdiPen {
  kind: 'pen';
  style: number; // 0=solid, 1=dash, 2=dot, 5=null
  width: number;
  color: string;
}

interface GdiBrush {
  kind: 'brush';
  style: number; // 0=solid, 1=null/hollow
  color: string;
}

type GdiObject = GdiFont | GdiPen | GdiBrush | null;

interface DcState {
  winOrgX: number;
  winOrgY: number;
  winExtX: number;
  winExtY: number;
  vpOrgX: number;
  vpOrgY: number;
  vpExtX: number;
  vpExtY: number;
  textColor: string;
  bkColor: string;
  bkMode: number; // 1=TRANSPARENT, 2=OPAQUE
  textAlign: number;
  polyFillMode: number;
  curX: number;
  curY: number;
  pen: GdiPen;
  brush: GdiBrush;
  font: GdiFont;
  // EMF world transform matrix [eM11, eM12, eM21, eM22, eDx, eDy]
  m11: number;
  m12: number;
  m21: number;
  m22: number;
  dx: number;
  dy: number;
  mapMode: number;
}

const DEFAULT_FONT: GdiFont = {
  kind: 'font',
  height: 16,
  weight: 400,
  italic: false,
  underline: false,
  strikeOut: false,
  faceName: 'Times New Roman',
};

const DEFAULT_PEN: GdiPen = {
  kind: 'pen',
  style: 0,
  width: 1,
  color: '#000000',
};

const DEFAULT_BRUSH: GdiBrush = {
  kind: 'brush',
  style: 1, // null brush
  color: '#ffffff',
};

function colorRefToCss(val: number): string {
  const r = val & 0xff;
  const g = (val >>> 8) & 0xff;
  const b = (val >>> 16) & 0xff;
  return `rgb(${r}, ${g}, ${b})`;
}

function normalizeMathFaceName(raw: string): string {
  const clean = raw.replace(/\0/g, '').trim();
  if (!clean) return '"Cambria Math", "Times New Roman", serif';
  const lower = clean.toLowerCase();
  if (lower === 'symbol' || lower.includes('mt extra')) {
    return `"${clean}", "Cambria Math", "DejaVu Serif", "Times New Roman", serif`;
  }
  if (lower.includes('times') || lower.includes('cambria') || lower.includes('euclid')) {
    return `"${clean}", "Times New Roman", "Cambria Math", serif`;
  }
  return `"${clean}", "Segoe UI", Arial, sans-serif`;
}

// Common Windows Symbol font ASCII -> Unicode mapping for MathType formulas
const SYMBOL_FONT_MAP: Record<number, string> = {
  0x22: '∀', 0x24: '∃', 0x27: '∋', 0x2a: '∗', 0x2d: '−', 0x40: '≅',
  0x41: 'Α', 0x42: 'Β', 0x43: 'Χ', 0x44: 'Δ', 0x45: 'Ε', 0x46: 'Φ',
  0x47: 'Γ', 0x48: 'Η', 0x49: 'Ι', 0x4a: 'ϑ', 0x4b: 'Κ', 0x4c: 'Λ',
  0x4d: 'Μ', 0x4e: 'Ν', 0x4f: 'Ο', 0x50: 'Π', 0x51: 'Θ', 0x52: 'Ρ',
  0x53: 'Σ', 0x54: 'Τ', 0x55: 'Υ', 0x56: 'ς', 0x57: 'Ω', 0x58: 'Ξ',
  0x59: 'Ψ', 0x5a: 'Ζ', 0x5c: '∴', 0x5e: '⊥',
  0x61: 'α', 0x62: 'β', 0x63: 'χ', 0x64: 'δ', 0x65: 'ε', 0x66: 'φ',
  0x67: 'γ', 0x68: 'η', 0x69: 'ι', 0x6a: 'ϕ', 0x6b: 'κ', 0x6c: 'λ',
  0x6d: 'μ', 0x6e: 'ν', 0x6f: 'ο', 0x70: 'π', 0x71: 'θ', 0x72: 'ρ',
  0x73: 'σ', 0x74: 'τ', 0x75: 'υ', 0x76: 'ϖ', 0x77: 'ω', 0x78: 'ξ',
  0x79: 'ψ', 0x7a: 'ζ', 0x7e: '∼',
  0xa3: '≤', 0xa4: '⁄', 0xa5: '∞', 0xab: '↔', 0xac: '←', 0xad: '↑',
  0xae: '→', 0xaf: '↓', 0xb0: '°', 0xb1: '±', 0xb3: '≥', 0xb4: '×',
  0xb5: '∝', 0xb6: '∂', 0xb7: '•', 0xb8: '÷', 0xb9: '≠', 0xba: '≡',
  0xbb: '≈', 0xbc: '…', 0xc0: 'ℵ', 0xc4: '⊗', 0xc5: '⊕', 0xc6: '∅',
  0xc7: '∩', 0xc8: '∪', 0xc9: '⊃', 0xca: '⊇', 0xcb: '⊄', 0xcc: '⊂',
  0xcd: '⊆', 0xce: '∈', 0xcf: '∉', 0xd0: '∠', 0xd1: '∇', 0xd5: '∏',
  0xd6: '√', 0xd7: '⋅', 0xd8: '¬', 0xd9: '∧', 0xda: '∨', 0xdb: '⇔',
  0xdc: '⇐', 0xdd: '⇑', 0xde: '⇒', 0xdf: '⇓', 0xe5: '∑',
  0xe6: '⎛', 0xe7: '⎜', 0xe8: '⎝', 0xe9: '⎡', 0xea: '⎢', 0xeb: '⎣',
  0xec: '⎧', 0xed: '⎨', 0xee: '⎩', 0xef: '⎪',
  0xf2: '∫', 0xf3: '⌠', 0xf4: '│', 0xf5: '⌡',
  0xf6: '⎞', 0xf7: '⎟', 0xf8: '⎠', 0xf9: '⎤', 0xfa: '⎥', 0xfb: '⎦',
  0xfc: '⎫', 0xfd: '⎬', 0xfe: '⎭',
};

const MT_EXTRA_MAP: Record<number, string> = {
  0x72: '⃗', 0x76: '→', 0x77: '↔', 0x6c: 'ℓ', 0x43: '⋯', 0x4d: '⋮',
  0x4e: '⋱', 0x68: 'ℏ', 0x7b: '⎧', 0x7d: '⎫',
};

function remapSymbolText(text: string, faceName: string): string {
  const lower = faceName.toLowerCase();
  const isSymbol = lower === 'symbol';
  const isMtExtra = lower.includes('mt extra');
  if (!isSymbol && !isMtExtra) return text;
  const map = isMtExtra ? MT_EXTRA_MAP : SYMBOL_FONT_MAP;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    out += map[code] ?? text[i];
  }
  return out;
}

function readAscii(view: DataView, offset: number, maxBytes: number): string {
  let out = '';
  const end = Math.min(view.byteLength, offset + maxBytes);
  for (let i = offset; i < end; i++) {
    const b = view.getUint8(i);
    if (b === 0) break;
    out += String.fromCharCode(b);
  }
  return out;
}

function readUtf16(view: DataView, offset: number, charCount: number): string {
  let out = '';
  for (let i = 0; i < charCount; i++) {
    const pos = offset + i * 2;
    if (pos + 2 > view.byteLength) break;
    const code = view.getUint16(pos, true);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out;
}

function cloneDc(dc: DcState): DcState {
  return { ...dc };
}

function newDc(): DcState {
  return {
    winOrgX: 0,
    winOrgY: 0,
    winExtX: 1,
    winExtY: 1,
    vpOrgX: 0,
    vpOrgY: 0,
    vpExtX: 1,
    vpExtY: 1,
    textColor: '#000000',
    bkColor: '#ffffff',
    bkMode: 1,
    textAlign: 0,
    polyFillMode: 1,
    curX: 0,
    curY: 0,
    pen: { ...DEFAULT_PEN },
    brush: { ...DEFAULT_BRUSH },
    font: { ...DEFAULT_FONT },
    m11: 1,
    m12: 0,
    m21: 0,
    m22: 1,
    dx: 0,
    dy: 0,
    mapMode: 1,
  };
}

function getStockObject(idx: number): GdiObject {
  switch (idx) {
    case 0: return { kind: 'brush', style: 0, color: '#ffffff' }; // WHITE_BRUSH
    case 1: return { kind: 'brush', style: 0, color: '#c0c0c0' }; // LTGRAY_BRUSH
    case 2: return { kind: 'brush', style: 0, color: '#808080' }; // GRAY_BRUSH
    case 3: return { kind: 'brush', style: 0, color: '#404040' }; // DKGRAY_BRUSH
    case 4: return { kind: 'brush', style: 0, color: '#000000' }; // BLACK_BRUSH
    case 5: return { kind: 'brush', style: 1, color: 'transparent' }; // NULL_BRUSH
    case 6: return { kind: 'pen', style: 0, width: 1, color: '#ffffff' }; // WHITE_PEN
    case 7: return { kind: 'pen', style: 0, width: 1, color: '#000000' }; // BLACK_PEN
    case 8: return { kind: 'pen', style: 5, width: 0, color: 'transparent' }; // NULL_PEN
    default: return null;
  }
}

function applyPenStyle(ctx: CanvasRenderingContext2D, pen: GdiPen, scale: number): boolean {
  if (pen.style === 5 || pen.width < 0) return false;
  ctx.strokeStyle = pen.color;
  const lw = Math.max(0.75, Math.abs(pen.width || 1) * scale);
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pen.style === 1) ctx.setLineDash([lw * 4, lw * 2.5]);
  else if (pen.style === 2) ctx.setLineDash([lw * 1.2, lw * 2]);
  else if (pen.style === 3) ctx.setLineDash([lw * 4, lw * 2, lw * 1.2, lw * 2]);
  else ctx.setLineDash([]);
  return true;
}

function drawGdiText(
  ctx: CanvasRenderingContext2D,
  dc: DcState,
  x: number,
  y: number,
  rawText: string,
  mapX: (lx: number) => number,
  mapY: (ly: number) => number,
  scaleY: number
) {
  if (!rawText) return;
  const text = remapSymbolText(rawText, dc.font.faceName);
  const px = mapX(x);
  const py = mapY(y);
  const fontPx = Math.max(6, Math.abs(dc.font.height || 16) * Math.abs(scaleY));
  const weight = dc.font.weight >= 600 ? '700' : '400';
  const style = dc.font.italic ? 'italic' : 'normal';
  ctx.font = `${style} ${weight} ${fontPx.toFixed(1)}px ${normalizeMathFaceName(dc.font.faceName)}`;

  const taH = dc.textAlign & 0x06;
  const taV = dc.textAlign & 0x18;
  ctx.textAlign = taH === 6 ? 'center' : taH === 2 ? 'right' : 'left';
  // TA_TOP=0, TA_BOTTOM=8, TA_BASELINE=24
  ctx.textBaseline = taV === 24 ? 'alphabetic' : taV === 8 ? 'bottom' : 'top';

  if (dc.bkMode === 2) {
    const m = ctx.measureText(text);
    const drawX =
      ctx.textAlign === 'center' ? px - m.width / 2 : ctx.textAlign === 'right' ? px - m.width : px;
    const drawY =
      ctx.textBaseline === 'alphabetic'
        ? py - fontPx * 0.8
        : ctx.textBaseline === 'bottom'
        ? py - fontPx
        : py;
    ctx.fillStyle = dc.bkColor;
    ctx.fillRect(drawX, drawY, m.width, fontPx * 1.15);
  }

  ctx.fillStyle = dc.textColor;
  ctx.fillText(text, px, py);

  if (dc.font.underline) {
    const m = ctx.measureText(text);
    const drawX =
      ctx.textAlign === 'center' ? px - m.width / 2 : ctx.textAlign === 'right' ? px - m.width : px;
    const uy =
      ctx.textBaseline === 'alphabetic'
        ? py + fontPx * 0.1
        : ctx.textBaseline === 'bottom'
        ? py - fontPx * 0.05
        : py + fontPx * 0.95;
    ctx.strokeStyle = dc.textColor;
    ctx.lineWidth = Math.max(0.75, fontPx * 0.06);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(drawX, uy);
    ctx.lineTo(drawX + m.width, uy);
    ctx.stroke();
  }
}

function allocWmfSlot(table: GdiObject[], obj: GdiObject) {
  for (let i = 0; i < table.length; i++) {
    if (table[i] === null) {
      table[i] = obj;
      return;
    }
  }
  table.push(obj);
}

function renderWmfToImage(bytes: Uint8Array): string | null {
  if (bytes.byteLength < 22) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;

  let boundL = 0;
  let boundT = 0;
  let boundR = 0;
  let boundB = 0;
  let hasPlaceable = false;

  // Aldus Placeable Metafile header
  if (view.getUint32(0, true) === 0x9ac6cdd7) {
    hasPlaceable = true;
    boundL = view.getInt16(6, true);
    boundT = view.getInt16(8, true);
    boundR = view.getInt16(10, true);
    boundB = view.getInt16(12, true);
    offset = 22;
  }

  if (offset + 18 > view.byteLength) return null;
  const headerWords = view.getUint16(offset + 2, true);
  offset += Math.max(18, headerWords * 2);

  // Pre-scan for window origin/ext if not placeable
  let scanOff = offset;
  let dcScanOrgX = 0;
  let dcScanOrgY = 0;
  let dcScanExtX = 0;
  let dcScanExtY = 0;
  while (scanOff + 6 <= view.byteLength) {
    const sizeWords = view.getUint32(scanOff, true);
    const fn = view.getUint16(scanOff + 4, true);
    if (sizeWords < 3 || scanOff + sizeWords * 2 > view.byteLength || fn === 0) break;
    if (fn === 0x020b) {
      dcScanOrgY = view.getInt16(scanOff + 6, true);
      dcScanOrgX = view.getInt16(scanOff + 8, true);
    } else if (fn === 0x020c) {
      dcScanExtY = view.getInt16(scanOff + 6, true);
      dcScanExtX = view.getInt16(scanOff + 8, true);
    }
    scanOff += sizeWords * 2;
  }

  if (!hasPlaceable && dcScanExtX !== 0 && dcScanExtY !== 0) {
    boundL = dcScanOrgX;
    boundT = dcScanOrgY;
    boundR = dcScanOrgX + dcScanExtX;
    boundB = dcScanOrgY + dcScanExtY;
  }

  const metaW = Math.abs(boundR - boundL) || 400;
  const metaH = Math.abs(boundB - boundT) || 120;
  const maxDim = 960;
  const ratio = metaW / metaH;
  let canvasW = Math.max(240, Math.min(maxDim, Math.round(metaW)));
  let canvasH = Math.max(48, Math.round(canvasW / Math.max(0.1, ratio)));
  if (canvasH > maxDim) {
    canvasH = maxDim;
    canvasW = Math.max(48, Math.round(canvasH * ratio));
  }
  // Ensure crisp resolution for small inline math equations
  if (canvasW < 420 && canvasH < 160) {
    const boost = Math.min(3, 520 / Math.max(1, canvasW));
    canvasW = Math.round(canvasW * boost);
    canvasH = Math.round(canvasH * boost);
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let dc = newDc();
  dc.winOrgX = boundL;
  dc.winOrgY = boundT;
  dc.winExtX = boundR - boundL || metaW;
  dc.winExtY = boundB - boundT || metaH;
  const dcStack: DcState[] = [];
  const table: GdiObject[] = [];
  let hasAnyDraw = false;

  const mapX = (lx: number) =>
    dc.winExtX !== 0 ? ((lx - dc.winOrgX) / dc.winExtX) * canvasW : 0;
  const mapY = (ly: number) =>
    dc.winExtY !== 0 ? ((ly - dc.winOrgY) / dc.winExtY) * canvasH : 0;
  const getScale = () => {
    const sx = dc.winExtX !== 0 ? canvasW / Math.abs(dc.winExtX) : 1;
    const sy = dc.winExtY !== 0 ? canvasH / Math.abs(dc.winExtY) : 1;
    return (sx + sy) / 2;
  };

  const fillAndStroke = () => {
    if (dc.brush.style === 0) {
      ctx.fillStyle = dc.brush.color;
      ctx.fill(dc.polyFillMode === 2 ? 'nonzero' : 'evenodd');
      hasAnyDraw = true;
    }
    if (applyPenStyle(ctx, dc.pen, getScale())) {
      ctx.stroke();
      hasAnyDraw = true;
    }
  };

  while (offset + 6 <= view.byteLength) {
    const sizeWords = view.getUint32(offset, true);
    const fn = view.getUint16(offset + 4, true);
    if (sizeWords < 3 || offset + sizeWords * 2 > view.byteLength || fn === 0) break;
    const p = offset + 6;
    const pEnd = offset + sizeWords * 2;

    try {
      switch (fn) {
        case 0x001e: // SAVEDC
          dcStack.push(cloneDc(dc));
          break;
        case 0x0127: { // RESTOREDC
          if (dcStack.length > 0) dc = dcStack.pop()!;
          break;
        }
        case 0x020b: // SETWINDOWORG
          if (p + 4 <= pEnd) {
            dc.winOrgY = view.getInt16(p, true);
            dc.winOrgX = view.getInt16(p + 2, true);
          }
          break;
        case 0x020c: // SETWINDOWEXT
          if (p + 4 <= pEnd) {
            const ey = view.getInt16(p, true);
            const ex = view.getInt16(p + 2, true);
            if (ex !== 0) dc.winExtX = ex;
            if (ey !== 0) dc.winExtY = ey;
          }
          break;
        case 0x0102: // SETBKMODE
          if (p + 2 <= pEnd) dc.bkMode = view.getInt16(p, true);
          break;
        case 0x0106: // SETPOLYFILLMODE
          if (p + 2 <= pEnd) dc.polyFillMode = view.getInt16(p, true);
          break;
        case 0x012e: // SETTEXTALIGN
          if (p + 2 <= pEnd) dc.textAlign = view.getUint16(p, true);
          break;
        case 0x0201: // SETBKCOLOR
          if (p + 4 <= pEnd) dc.bkColor = colorRefToCss(view.getUint32(p, true));
          break;
        case 0x0209: // SETTEXTCOLOR
          if (p + 4 <= pEnd) dc.textColor = colorRefToCss(view.getUint32(p, true));
          break;
        case 0x012d: { // SELECTOBJECT
          if (p + 2 <= pEnd) {
            const idx = view.getUint16(p, true);
            const obj = table[idx];
            if (obj?.kind === 'font') dc.font = obj;
            else if (obj?.kind === 'pen') dc.pen = obj;
            else if (obj?.kind === 'brush') dc.brush = obj;
          }
          break;
        }
        case 0x01f0: { // DELETEOBJECT
          if (p + 2 <= pEnd) {
            const idx = view.getUint16(p, true);
            if (idx < table.length) table[idx] = null;
          }
          break;
        }
        case 0x02fa: { // CREATEPENINDIRECT
          if (p + 10 <= pEnd) {
            const style = view.getUint16(p, true);
            const width = view.getInt16(p + 2, true);
            const color = colorRefToCss(view.getUint32(p + 6, true));
            allocWmfSlot(table, { kind: 'pen', style, width, color });
          }
          break;
        }
        case 0x02fc: { // CREATEBRUSHINDIRECT
          if (p + 8 <= pEnd) {
            const style = view.getUint16(p, true);
            const color = colorRefToCss(view.getUint32(p + 2, true));
            allocWmfSlot(table, { kind: 'brush', style, color });
          }
          break;
        }
        case 0x02fb: { // CREATEFONTINDIRECT
          if (p + 18 <= pEnd) {
            const height = view.getInt16(p, true);
            const weight = view.getInt16(p + 8, true);
            const italic = view.getUint8(p + 10) !== 0;
            const underline = view.getUint8(p + 11) !== 0;
            const strikeOut = view.getUint8(p + 12) !== 0;
            const faceName = readAscii(view, p + 18, Math.min(32, pEnd - (p + 18)));
            allocWmfSlot(table, { kind: 'font', height, weight, italic, underline, strikeOut, faceName });
          }
          break;
        }
        case 0x06ff: // CREATEPATTERNBRUSH (reserve slot)
        case 0x0142:
          allocWmfSlot(table, { kind: 'brush', style: 1, color: 'transparent' });
          break;
        case 0x00f7: // CREATEPALETTE (reserve slot)
          allocWmfSlot(table, null);
          break;
        case 0x0214: // MOVETO
          if (p + 4 <= pEnd) {
            dc.curY = view.getInt16(p, true);
            dc.curX = view.getInt16(p + 2, true);
          }
          break;
        case 0x0213: // LINETO
          if (p + 4 <= pEnd) {
            const ny = view.getInt16(p, true);
            const nx = view.getInt16(p + 2, true);
            if (applyPenStyle(ctx, dc.pen, getScale())) {
              ctx.beginPath();
              ctx.moveTo(mapX(dc.curX), mapY(dc.curY));
              ctx.lineTo(mapX(nx), mapY(ny));
              ctx.stroke();
              hasAnyDraw = true;
            }
            dc.curX = nx;
            dc.curY = ny;
          }
          break;
        case 0x0325: { // POLYLINE
          if (p + 2 <= pEnd) {
            const count = view.getInt16(p, true);
            if (count > 1 && p + 2 + count * 4 <= pEnd && applyPenStyle(ctx, dc.pen, getScale())) {
              ctx.beginPath();
              for (let i = 0; i < count; i++) {
                const px = view.getInt16(p + 2 + i * 4, true);
                const py = view.getInt16(p + 4 + i * 4, true);
                if (i === 0) ctx.moveTo(mapX(px), mapY(py));
                else ctx.lineTo(mapX(px), mapY(py));
              }
              ctx.stroke();
              hasAnyDraw = true;
            }
          }
          break;
        }
        case 0x0324: { // POLYGON
          if (p + 2 <= pEnd) {
            const count = view.getInt16(p, true);
            if (count > 1 && p + 2 + count * 4 <= pEnd) {
              ctx.beginPath();
              for (let i = 0; i < count; i++) {
                const px = view.getInt16(p + 2 + i * 4, true);
                const py = view.getInt16(p + 4 + i * 4, true);
                if (i === 0) ctx.moveTo(mapX(px), mapY(py));
                else ctx.lineTo(mapX(px), mapY(py));
              }
              ctx.closePath();
              fillAndStroke();
            }
          }
          break;
        }
        case 0x0538: { // POLYPOLYGON
          if (p + 2 <= pEnd) {
            const numPolys = view.getUint16(p, true);
            const counts: number[] = [];
            let cur = p + 2;
            for (let i = 0; i < numPolys && cur + 2 <= pEnd; i++) {
              counts.push(view.getUint16(cur, true));
              cur += 2;
            }
            ctx.beginPath();
            for (const c of counts) {
              for (let i = 0; i < c && cur + 4 <= pEnd; i++) {
                const px = view.getInt16(cur, true);
                const py = view.getInt16(cur + 2, true);
                cur += 4;
                if (i === 0) ctx.moveTo(mapX(px), mapY(py));
                else ctx.lineTo(mapX(px), mapY(py));
              }
              ctx.closePath();
            }
            fillAndStroke();
          }
          break;
        }
        case 0x041b: { // RECTANGLE
          if (p + 8 <= pEnd) {
            const b = view.getInt16(p, true);
            const r = view.getInt16(p + 2, true);
            const t = view.getInt16(p + 4, true);
            const l = view.getInt16(p + 6, true);
            const rx = Math.min(mapX(l), mapX(r));
            const ry = Math.min(mapY(t), mapY(b));
            const rw = Math.abs(mapX(r) - mapX(l));
            const rh = Math.abs(mapY(b) - mapY(t));
            ctx.beginPath();
            ctx.rect(rx, ry, rw, rh);
            fillAndStroke();
          }
          break;
        }
        case 0x0418: { // ELLIPSE
          if (p + 8 <= pEnd) {
            const b = view.getInt16(p, true);
            const r = view.getInt16(p + 2, true);
            const t = view.getInt16(p + 4, true);
            const l = view.getInt16(p + 6, true);
            const cx = (mapX(l) + mapX(r)) / 2;
            const cy = (mapY(t) + mapY(b)) / 2;
            const rx = Math.abs(mapX(r) - mapX(l)) / 2;
            const ry = Math.abs(mapY(b) - mapY(t)) / 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            fillAndStroke();
          }
          break;
        }
        case 0x061c: { // ROUNDRECT
          if (p + 12 <= pEnd) {
            const b = view.getInt16(p + 4, true);
            const r = view.getInt16(p + 6, true);
            const t = view.getInt16(p + 8, true);
            const l = view.getInt16(p + 10, true);
            const rx = Math.min(mapX(l), mapX(r));
            const ry = Math.min(mapY(t), mapY(b));
            const rw = Math.abs(mapX(r) - mapX(l));
            const rh = Math.abs(mapY(b) - mapY(t));
            ctx.beginPath();
            ctx.rect(rx, ry, rw, rh);
            fillAndStroke();
          }
          break;
        }
        case 0x0521: { // TEXTOUT
          if (p + 2 <= pEnd) {
            const len = view.getInt16(p, true);
            if (len > 0 && p + 2 + len <= pEnd) {
              const str = readAscii(view, p + 2, len);
              const pad = len % 2 === 1 ? 1 : 0;
              const coordOff = p + 2 + len + pad;
              if (coordOff + 4 <= pEnd) {
                const ty = view.getInt16(coordOff, true);
                const tx = view.getInt16(coordOff + 2, true);
                const scaleY = dc.winExtY !== 0 ? canvasH / Math.abs(dc.winExtY) : 1;
                drawGdiText(ctx, dc, tx, ty, str, mapX, mapY, scaleY);
                hasAnyDraw = true;
              }
            }
          }
          break;
        }
        case 0x0a32: { // EXTTEXTOUT
          if (p + 8 <= pEnd) {
            const ty = view.getInt16(p, true);
            const tx = view.getInt16(p + 2, true);
            const len = view.getInt16(p + 4, true);
            const opts = view.getUint16(p + 6, true);
            let strOff = p + 8;
            if ((opts & 0x06) !== 0) strOff += 8; // clip/opaque rect
            if (len > 0 && strOff + len <= pEnd) {
              const str = readAscii(view, strOff, len);
              const scaleY = dc.winExtY !== 0 ? canvasH / Math.abs(dc.winExtY) : 1;
              drawGdiText(ctx, dc, tx, ty, str, mapX, mapY, scaleY);
              hasAnyDraw = true;
            }
          }
          break;
        }
        default:
          break;
      }
    } catch {
      // Skip malformed individual record safely
    }

    offset += sizeWords * 2;
  }

  return hasAnyDraw ? canvas.toDataURL('image/png') : null;
}

function renderEmfToImage(bytes: Uint8Array): string | null {
  if (bytes.byteLength < 88) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sig = view.getUint32(40, true);
  if (sig !== 0x464d4520) return null; // " EMF"

  const boundL = view.getInt32(8, true);
  const boundT = view.getInt32(12, true);
  const boundR = view.getInt32(16, true);
  const boundB = view.getInt32(20, true);

  const metaW = Math.abs(boundR - boundL) || 400;
  const metaH = Math.abs(boundB - boundT) || 120;
  const maxDim = 960;
  const ratio = metaW / metaH;
  let canvasW = Math.max(240, Math.min(maxDim, Math.round(metaW * 2)));
  let canvasH = Math.max(48, Math.round(canvasW / Math.max(0.1, ratio)));
  if (canvasH > maxDim) {
    canvasH = maxDim;
    canvasW = Math.max(48, Math.round(canvasH * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let dc = newDc();
  dc.winOrgX = boundL;
  dc.winOrgY = boundT;
  dc.winExtX = boundR - boundL || metaW;
  dc.winExtY = boundB - boundT || metaH;
  dc.vpOrgX = boundL;
  dc.vpOrgY = boundT;
  dc.vpExtX = dc.winExtX;
  dc.vpExtY = dc.winExtY;
  const dcStack: DcState[] = [];
  const table: Record<number, GdiObject> = {};
  let hasAnyDraw = false;
  let inPath = false;

  const mapX = (lx: number) => {
    const wx = dc.m11 * lx + dc.m21 * 0 + dc.dx;
    return dc.winExtX !== 0 ? ((wx - boundL) / (boundR - boundL || metaW)) * canvasW : 0;
  };
  const mapY = (ly: number) => {
    const wy = dc.m12 * 0 + dc.m22 * ly + dc.dy;
    return dc.winExtY !== 0 ? ((wy - boundT) / (boundB - boundT || metaH)) * canvasH : 0;
  };
  const mapPt = (lx: number, ly: number): [number, number] => {
    let wx = dc.m11 * lx + dc.m21 * ly + dc.dx;
    let wy = dc.m12 * lx + dc.m22 * ly + dc.dy;
    if (dc.mapMode === 7 || dc.mapMode === 8) {
      // ISOTROPIC / ANISOTROPIC: window -> viewport
      wx = ((wx - dc.winOrgX) / (dc.winExtX || 1)) * dc.vpExtX + dc.vpOrgX;
      wy = ((wy - dc.winOrgY) / (dc.winExtY || 1)) * dc.vpExtY + dc.vpOrgY;
    }
    const sx = ((wx - boundL) / (boundR - boundL || metaW)) * canvasW;
    const sy = ((wy - boundT) / (boundB - boundT || metaH)) * canvasH;
    return [sx, sy];
  };
  const getScale = () => {
    const base = Math.min(canvasW / Math.max(1, metaW), canvasH / Math.max(1, metaH));
    return base * Math.max(0.1, Math.abs(dc.m22));
  };

  let offset = 0;
  while (offset + 8 <= view.byteLength) {
    const iType = view.getUint32(offset, true);
    const nSize = view.getUint32(offset + 4, true);
    if (nSize < 8 || offset + nSize > view.byteLength) break;
    const p = offset + 8;
    const pEnd = offset + nSize;

    try {
      switch (iType) {
        case 14: // EMR_EOF
          offset = view.byteLength;
          continue;
        case 9: // EMR_SETWINDOWEXTEX
          if (p + 8 <= pEnd) {
            dc.winExtX = view.getInt32(p, true) || 1;
            dc.winExtY = view.getInt32(p + 4, true) || 1;
          }
          break;
        case 10: // EMR_SETWINDOWORGEX
          if (p + 8 <= pEnd) {
            dc.winOrgX = view.getInt32(p, true);
            dc.winOrgY = view.getInt32(p + 4, true);
          }
          break;
        case 11: // EMR_SETVIEWPORTEXTEX
          if (p + 8 <= pEnd) {
            dc.vpExtX = view.getInt32(p, true) || 1;
            dc.vpExtY = view.getInt32(p + 4, true) || 1;
          }
          break;
        case 12: // EMR_SETVIEWPORTORGEX
          if (p + 8 <= pEnd) {
            dc.vpOrgX = view.getInt32(p, true);
            dc.vpOrgY = view.getInt32(p + 4, true);
          }
          break;
        case 17: // EMR_SETMAPMODE
          if (p + 4 <= pEnd) dc.mapMode = view.getUint32(p, true);
          break;
        case 18: // EMR_SETBKMODE
          if (p + 4 <= pEnd) dc.bkMode = view.getUint32(p, true);
          break;
        case 19: // EMR_SETPOLYFILLMODE
          if (p + 4 <= pEnd) dc.polyFillMode = view.getUint32(p, true);
          break;
        case 22: // EMR_SETTEXTALIGN
          if (p + 4 <= pEnd) dc.textAlign = view.getUint32(p, true);
          break;
        case 24: // EMR_SETTEXTCOLOR
          if (p + 4 <= pEnd) dc.textColor = colorRefToCss(view.getUint32(p, true));
          break;
        case 25: // EMR_SETBKCOLOR
          if (p + 4 <= pEnd) dc.bkColor = colorRefToCss(view.getUint32(p, true));
          break;
        case 27: // EMR_MOVETOEX
          if (p + 8 <= pEnd) {
            dc.curX = view.getInt32(p, true);
            dc.curY = view.getInt32(p + 4, true);
            if (inPath) {
              const [sx, sy] = mapPt(dc.curX, dc.curY);
              ctx.moveTo(sx, sy);
            }
          }
          break;
        case 54: // EMR_LINETO
          if (p + 8 <= pEnd) {
            const nx = view.getInt32(p, true);
            const ny = view.getInt32(p + 4, true);
            const [x1, y1] = mapPt(dc.curX, dc.curY);
            const [x2, y2] = mapPt(nx, ny);
            if (inPath) {
              ctx.lineTo(x2, y2);
            } else if (applyPenStyle(ctx, dc.pen, getScale())) {
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
              hasAnyDraw = true;
            }
            dc.curX = nx;
            dc.curY = ny;
          }
          break;
        case 33: // EMR_SAVEDC
          dcStack.push(cloneDc(dc));
          break;
        case 34: // EMR_RESTOREDC
          if (dcStack.length > 0) dc = dcStack.pop()!;
          break;
        case 35: // EMR_SETWORLDTRANSFORM
          if (p + 24 <= pEnd) {
            dc.m11 = view.getFloat32(p, true);
            dc.m12 = view.getFloat32(p + 4, true);
            dc.m21 = view.getFloat32(p + 8, true);
            dc.m22 = view.getFloat32(p + 12, true);
            dc.dx = view.getFloat32(p + 16, true);
            dc.dy = view.getFloat32(p + 20, true);
          }
          break;
        case 36: // EMR_MODIFYWORLDTRANSFORM
          if (p + 28 <= pEnd) {
            const mode = view.getUint32(p + 24, true);
            const a = view.getFloat32(p, true);
            const b = view.getFloat32(p + 4, true);
            const c = view.getFloat32(p + 8, true);
            const d = view.getFloat32(p + 12, true);
            const e = view.getFloat32(p + 16, true);
            const f = view.getFloat32(p + 20, true);
            if (mode === 1) {
              dc.m11 = 1; dc.m12 = 0; dc.m21 = 0; dc.m22 = 1; dc.dx = 0; dc.dy = 0;
            } else if (mode === 4) {
              dc.m11 = a; dc.m12 = b; dc.m21 = c; dc.m22 = d; dc.dx = e; dc.dy = f;
            } else if (mode === 2) {
              const nm11 = a * dc.m11 + b * dc.m21;
              const nm12 = a * dc.m12 + b * dc.m22;
              const nm21 = c * dc.m11 + d * dc.m21;
              const nm22 = c * dc.m12 + d * dc.m22;
              const ndx = e * dc.m11 + f * dc.m21 + dc.dx;
              const ndy = e * dc.m12 + f * dc.m22 + dc.dy;
              dc.m11 = nm11; dc.m12 = nm12; dc.m21 = nm21; dc.m22 = nm22; dc.dx = ndx; dc.dy = ndy;
            }
          }
          break;
        case 37: { // EMR_SELECTOBJECT
          if (p + 4 <= pEnd) {
            const ih = view.getUint32(p, true);
            const obj = (ih & 0x80000000) !== 0 ? getStockObject(ih & 0x7fffffff) : table[ih];
            if (obj?.kind === 'font') dc.font = obj;
            else if (obj?.kind === 'pen') dc.pen = obj;
            else if (obj?.kind === 'brush') dc.brush = obj;
          }
          break;
        }
        case 38: { // EMR_CREATEPEN
          if (p + 20 <= pEnd) {
            const ih = view.getUint32(p, true);
            const style = view.getUint32(p + 4, true) & 0x0f;
            const width = view.getInt32(p + 8, true);
            const color = colorRefToCss(view.getUint32(p + 16, true));
            table[ih] = { kind: 'pen', style, width, color };
          }
          break;
        }
        case 95: { // EMR_EXTCREATEPEN
          if (p + 44 <= pEnd) {
            const ih = view.getUint32(p, true);
            const style = view.getUint32(p + 20, true) & 0x0f;
            const width = view.getInt32(p + 24, true);
            const color = colorRefToCss(view.getUint32(p + 32, true));
            table[ih] = { kind: 'pen', style, width, color };
          }
          break;
        }
        case 39: { // EMR_CREATEBRUSHINDIRECT
          if (p + 16 <= pEnd) {
            const ih = view.getUint32(p, true);
            const style = view.getUint32(p + 4, true);
            const color = colorRefToCss(view.getUint32(p + 8, true));
            table[ih] = { kind: 'brush', style, color };
          }
          break;
        }
        case 40: { // EMR_DELETEOBJECT
          if (p + 4 <= pEnd) {
            const ih = view.getUint32(p, true);
            delete table[ih];
          }
          break;
        }
        case 82: { // EMR_EXTCREATEFONTINDIRECTW
          if (p + 92 <= pEnd) {
            const ih = view.getUint32(p, true);
            const height = view.getInt32(p + 4, true);
            const weight = view.getInt32(p + 20, true);
            const italic = view.getUint8(p + 24) !== 0;
            const underline = view.getUint8(p + 25) !== 0;
            const strikeOut = view.getUint8(p + 26) !== 0;
            const faceName = readUtf16(view, p + 32, 32);
            table[ih] = { kind: 'font', height, weight, italic, underline, strikeOut, faceName };
          }
          break;
        }
        case 59: // EMR_BEGINPATH
          ctx.beginPath();
          inPath = true;
          break;
        case 60: // EMR_ENDPATH
          inPath = false;
          break;
        case 61: // EMR_CLOSEFIGURE
          ctx.closePath();
          break;
        case 62: // EMR_FILLPATH
          if (dc.brush.style === 0) {
            ctx.fillStyle = dc.brush.color;
            ctx.fill(dc.polyFillMode === 2 ? 'nonzero' : 'evenodd');
            hasAnyDraw = true;
          }
          break;
        case 63: // EMR_STROKEANDFILLPATH
          if (dc.brush.style === 0) {
            ctx.fillStyle = dc.brush.color;
            ctx.fill(dc.polyFillMode === 2 ? 'nonzero' : 'evenodd');
            hasAnyDraw = true;
          }
          if (applyPenStyle(ctx, dc.pen, getScale())) {
            ctx.stroke();
            hasAnyDraw = true;
          }
          break;
        case 64: // EMR_STROKEPATH
          if (applyPenStyle(ctx, dc.pen, getScale())) {
            ctx.stroke();
            hasAnyDraw = true;
          }
          break;
        case 42: // EMR_ELLIPSE
        case 43: { // EMR_RECTANGLE
          if (p + 16 <= pEnd) {
            const l = view.getInt32(p, true);
            const t = view.getInt32(p + 4, true);
            const r = view.getInt32(p + 8, true);
            const b = view.getInt32(p + 12, true);
            const [x1, y1] = mapPt(l, t);
            const [x2, y2] = mapPt(r, b);
            if (!inPath) ctx.beginPath();
            if (iType === 42) {
              ctx.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 0, Math.PI * 2);
            } else {
              ctx.rect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
            }
            if (!inPath) {
              if (dc.brush.style === 0) {
                ctx.fillStyle = dc.brush.color;
                ctx.fill();
                hasAnyDraw = true;
              }
              if (applyPenStyle(ctx, dc.pen, getScale())) {
                ctx.stroke();
                hasAnyDraw = true;
              }
            }
          }
          break;
        }
        case 3: // EMR_POLYGON
        case 4: // EMR_POLYLINE
        case 86: // EMR_POLYGON16
        case 87: { // EMR_POLYLINE16
          if (p + 20 <= pEnd) {
            const is16 = iType === 86 || iType === 87;
            const isPoly = iType === 3 || iType === 86;
            const count = view.getUint32(p + 16, true);
            const stride = is16 ? 4 : 8;
            if (count > 1 && p + 20 + count * stride <= pEnd) {
              if (!inPath) ctx.beginPath();
              for (let i = 0; i < count; i++) {
                const lx = is16 ? view.getInt16(p + 20 + i * 4, true) : view.getInt32(p + 20 + i * 8, true);
                const ly = is16 ? view.getInt16(p + 22 + i * 4, true) : view.getInt32(p + 24 + i * 8, true);
                const [sx, sy] = mapPt(lx, ly);
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              if (isPoly) ctx.closePath();
              if (!inPath) {
                if (isPoly && dc.brush.style === 0) {
                  ctx.fillStyle = dc.brush.color;
                  ctx.fill(dc.polyFillMode === 2 ? 'nonzero' : 'evenodd');
                  hasAnyDraw = true;
                }
                if (applyPenStyle(ctx, dc.pen, getScale())) {
                  ctx.stroke();
                  hasAnyDraw = true;
                }
              }
            }
          }
          break;
        }
        case 83: // EMR_EXTTEXTOUTA
        case 84: { // EMR_EXTTEXTOUTW
          if (p + 68 <= pEnd) {
            const isWide = iType === 84;
            const refX = view.getInt32(p + 28, true);
            const refY = view.getInt32(p + 32, true);
            const nChars = view.getUint32(p + 36, true);
            const offString = view.getUint32(p + 40, true);
            const strAbs = offset + offString;
            if (nChars > 0 && strAbs + nChars * (isWide ? 2 : 1) <= pEnd) {
              const str = isWide ? readUtf16(view, strAbs, nChars) : readAscii(view, strAbs, nChars);
              const [px, py] = mapPt(refX, refY);
              drawGdiText(ctx, dc, 0, 0, str, () => px, () => py, getScale());
              hasAnyDraw = true;
            }
          }
          break;
        }
        default:
          break;
      }
    } catch {
      // Skip malformed EMF record safely
    }

    offset += nSize;
  }

  // Silence unused helper warning
  void mapX;
  void mapY;

  return hasAnyDraw ? canvas.toDataURL('image/png') : null;
}

/**
 * Converts a `.wmf` or `.emf` binary buffer into a PNG data URL on the client.
 * Returns `null` if the file has no drawable vector/text records or is corrupted.
 */
export function convertMetafileToPngDataUrl(bytes: Uint8Array, ext: string): string | null {
  try {
    const cleanExt = ext.toLowerCase().replace(/^\./, '');
    if (cleanExt === 'emf') {
      return renderEmfToImage(bytes);
    }
    if (cleanExt === 'wmf') {
      return renderWmfToImage(bytes);
    }
    // Auto-detect by signature
    if (bytes.byteLength >= 44) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (view.getUint32(40, true) === 0x464d4520) return renderEmfToImage(bytes);
      if (view.getUint32(0, true) === 0x9ac6cdd7) return renderWmfToImage(bytes);
    }
    return null;
  } catch {
    return null;
  }
}
