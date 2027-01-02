import JSZip from 'jszip';
import { wrapFractionAndNegativePowers } from '../lib/globalMath';

/**
 * ============================================================================
 * MATHTYPE OLE2 (CFB) + MTEF v3/v5 BINARY PARSER -> LATEX
 * ============================================================================
 * Reads embedded MathType equations inside Microsoft Word (.docx) files:
 *   - `<w:object>` -> `<o:OLEObject ProgID="Equation.DSMT4" / "Equation.3" r:id="..."/>`
 *     -> `word/embeddings/oleObject*.bin` -> OLE2 Compound File -> `"Equation Native"` stream
 *     -> MTEF v3 / v5 binary tree -> clean LaTeX (`$...$`)
 *   - Legacy Word `EQ` fields (`<w:fldSimple>`, `<w:instrText>EQ \f(a,b)</w:instrText>`, conditional comments)
 *   - MathType Toggle-TeX inline/display delimiters (`\(...\)`, `\[...\]`)
 *   - Safe preview-image fallback (`<v:imagedata r:id="..."/>`) for unreadable non-MTEF objects
 */

const OLE2_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const ENDOFCHAIN = 0xfffffffe;
const FREESECT = 0xffffffff;

function readU16LE(buf: Uint8Array, off: number): number {
  if (off + 2 > buf.length) return 0;
  return buf[off] | (buf[off + 1] << 8);
}

function readI16LE(buf: Uint8Array, off: number): number {
  const v = readU16LE(buf, off);
  return v >= 0x8000 ? v - 0x10000 : v;
}

function readU32LE(buf: Uint8Array, off: number): number {
  if (off + 4 > buf.length) return 0;
  return (
    (buf[off] |
      (buf[off + 1] << 8) |
      (buf[off + 2] << 16) |
      (buf[off + 3] << 24)) >>>
    0
  );
}

/**
 * Extracts the `"Equation Native"` stream from an OLE2 Compound Binary File (`.bin`).
 * Returns `null` if the buffer is not a valid OLE2 file or does not contain `"Equation Native"`.
 */
export function extractEquationNativeStream(buf: Uint8Array): Uint8Array | null {
  if (!buf || buf.length < 512) return null;
  for (let i = 0; i < 8; i++) {
    if (buf[i] !== OLE2_MAGIC[i]) return null;
  }

  const sectorShift = readU16LE(buf, 30);
  const miniSectorShift = readU16LE(buf, 32);
  const sectorSize = 1 << (sectorShift || 9);
  const miniSectorSize = 1 << (miniSectorShift || 6);
  if (sectorSize < 512 || sectorSize > 65536) return null;

  const firstDirSector = readU32LE(buf, 48);
  const miniStreamCutoff = readU32LE(buf, 56) || 4096;
  const firstMiniFatSector = readU32LE(buf, 60);
  const numMiniFatSectors = readU32LE(buf, 64);
  const firstDifatSector = readU32LE(buf, 68);
  const numDifatSectors = readU32LE(buf, 72);

  const sectorOffset = (secId: number): number => (secId + 1) * sectorSize;

  // 1. Collect FAT sector IDs from header DIFAT (109 entries at offset 76) + extended DIFAT chain
  const fatSectorIds: number[] = [];
  for (let i = 0; i < 109; i++) {
    const sid = readU32LE(buf, 76 + i * 4);
    if (sid !== FREESECT && sid !== ENDOFCHAIN) {
      fatSectorIds.push(sid);
    }
  }

  let difatSec = firstDifatSector;
  let difatGuard = 0;
  const entriesPerSector = sectorSize >>> 2;
  while (
    difatSec !== ENDOFCHAIN &&
    difatSec !== FREESECT &&
    difatGuard++ < Math.max(numDifatSectors + 4, 64)
  ) {
    const off = sectorOffset(difatSec);
    if (off + sectorSize > buf.length) break;
    for (let i = 0; i < entriesPerSector - 1; i++) {
      const sid = readU32LE(buf, off + i * 4);
      if (sid !== FREESECT && sid !== ENDOFCHAIN) {
        fatSectorIds.push(sid);
      }
    }
    difatSec = readU32LE(buf, off + (entriesPerSector - 1) * 4);
  }

  // 2. Build flat FAT array
  const fat: number[] = [];
  for (const fsid of fatSectorIds) {
    const off = sectorOffset(fsid);
    if (off + sectorSize > buf.length) continue;
    for (let i = 0; i < entriesPerSector; i++) {
      fat.push(readU32LE(buf, off + i * 4));
    }
  }

  const readChain = (startSec: number, expectedLen?: number): Uint8Array => {
    const chunks: Uint8Array[] = [];
    let cur = startSec;
    const visited = new Set<number>();
    while (cur !== ENDOFCHAIN && cur !== FREESECT && cur < fat.length && !visited.has(cur)) {
      visited.add(cur);
      const off = sectorOffset(cur);
      if (off < 0 || off >= buf.length) break;
      const end = Math.min(off + sectorSize, buf.length);
      chunks.push(buf.subarray(off, end));
      cur = fat[cur];
    }
    const total = chunks.reduce((acc, c) => acc + c.length, 0);
    const finalLen = expectedLen !== undefined ? Math.min(expectedLen, total) : total;
    const out = new Uint8Array(finalLen);
    let pos = 0;
    for (const c of chunks) {
      if (pos >= finalLen) break;
      const take = Math.min(c.length, finalLen - pos);
      out.set(c.subarray(0, take), pos);
      pos += take;
    }
    return out;
  };

  // 3. Read Directory stream and find Root Entry + "Equation Native" stream
  const dirBytes = readChain(firstDirSector);
  if (dirBytes.length < 128) return null;

  let rootStart = ENDOFCHAIN;
  let rootSize = 0;
  let eqStart = ENDOFCHAIN;
  let eqSize = 0;

  for (let off = 0; off + 128 <= dirBytes.length; off += 128) {
    const nameLen = readU16LE(dirBytes, off + 64);
    const objType = dirBytes[off + 66];
    if (objType === 0 || nameLen < 2 || nameLen > 64) continue;

    let name = '';
    for (let i = 0; i < nameLen - 2; i += 2) {
      const ch = readU16LE(dirBytes, off + i);
      if (ch === 0) break;
      name += String.fromCharCode(ch);
    }

    const startSec = readU32LE(dirBytes, off + 116);
    const size = readU32LE(dirBytes, off + 120);

    if (objType === 5) {
      rootStart = startSec;
      rootSize = size;
    } else if (objType === 2 && name.toLowerCase().trim() === 'equation native') {
      eqStart = startSec;
      eqSize = size;
    }
  }

  if (eqStart === ENDOFCHAIN || eqStart === FREESECT || eqSize === 0) {
    return null;
  }

  // 4. Read stream via FAT (large) or MiniStream + MiniFAT (small < miniStreamCutoff)
  if (eqSize >= miniStreamCutoff || rootStart === ENDOFCHAIN || rootStart === FREESECT) {
    return readChain(eqStart, eqSize);
  }

  const miniStream = readChain(rootStart, rootSize || undefined);
  const miniFatBytes =
    firstMiniFatSector !== ENDOFCHAIN && firstMiniFatSector !== FREESECT
      ? readChain(firstMiniFatSector, numMiniFatSectors ? numMiniFatSectors * sectorSize : undefined)
      : new Uint8Array(0);
  const miniFat: number[] = [];
  for (let i = 0; i + 4 <= miniFatBytes.length; i += 4) {
    miniFat.push(readU32LE(miniFatBytes, i));
  }

  const out = new Uint8Array(eqSize);
  let outPos = 0;
  let curMini = eqStart;
  const visitedMini = new Set<number>();
  while (
    curMini !== ENDOFCHAIN &&
    curMini !== FREESECT &&
    outPos < eqSize &&
    !visitedMini.has(curMini)
  ) {
    visitedMini.add(curMini);
    const off = curMini * miniSectorSize;
    if (off >= miniStream.length) break;
    const take = Math.min(miniSectorSize, eqSize - outPos, miniStream.length - off);
    out.set(miniStream.subarray(off, off + take), outPos);
    outPos += take;
    curMini = curMini < miniFat.length ? miniFat[curMini] : ENDOFCHAIN;
  }

  return outPos > 0 ? out.subarray(0, outPos) : null;
}

// ----------------------------------------------------------------------------
// UNICODE / MTCODE / SYMBOL / MT EXTRA -> LATEX CHARACTER TABLES
// ----------------------------------------------------------------------------

const UNICODE_TO_LATEX: Record<number, string> = {
  0x00a0: ' ',
  0x00b0: '^\\circ',
  0x00b1: '\\pm ',
  0x00b2: '^2',
  0x00b3: '^3',
  0x00b7: '\\cdot ',
  0x00d7: '\\times ',
  0x00f7: '\\div ',
  // Greek Uppercase
  0x0391: 'A',
  0x0392: 'B',
  0x0393: '\\Gamma ',
  0x0394: '\\Delta ',
  0x0395: 'E',
  0x0396: 'Z',
  0x0397: 'H',
  0x0398: '\\Theta ',
  0x0399: 'I',
  0x039a: 'K',
  0x039b: '\\Lambda ',
  0x039c: 'M',
  0x039d: 'N',
  0x039e: '\\Xi ',
  0x039f: 'O',
  0x03a0: '\\Pi ',
  0x03a1: 'P',
  0x03a3: '\\Sigma ',
  0x03a4: 'T',
  0x03a5: '\\Upsilon ',
  0x03a6: '\\Phi ',
  0x03a7: 'X',
  0x03a8: '\\Psi ',
  0x03a9: '\\Omega ',
  // Greek Lowercase
  0x03b1: '\\alpha ',
  0x03b2: '\\beta ',
  0x03b3: '\\gamma ',
  0x03b4: '\\delta ',
  0x03b5: '\\varepsilon ',
  0x03b6: '\\zeta ',
  0x03b7: '\\eta ',
  0x03b8: '\\theta ',
  0x03b9: '\\iota ',
  0x03ba: '\\kappa ',
  0x03bb: '\\lambda ',
  0x03bc: '\\mu ',
  0x03bd: '\\nu ',
  0x03be: '\\xi ',
  0x03bf: 'o',
  0x03c0: '\\pi ',
  0x03c1: '\\rho ',
  0x03c2: '\\varsigma ',
  0x03c3: '\\sigma ',
  0x03c4: '\\tau ',
  0x03c5: '\\upsilon ',
  0x03c6: '\\varphi ',
  0x03c7: '\\chi ',
  0x03c8: '\\psi ',
  0x03c9: '\\omega ',
  0x03d1: '\\vartheta ',
  0x03d5: '\\phi ',
  0x03d6: '\\varpi ',
  0x03f5: '\\epsilon ',
  // Spaces & Punctuation
  0x2002: ' ',
  0x2003: ' ',
  0x2004: ' ',
  0x2005: ' ',
  0x2006: ' ',
  0x2009: ' ',
  0x200a: ' ',
  0x200b: '',
  0x2013: '-',
  0x2014: '-',
  0x2018: "'",
  0x2019: "'",
  0x2022: '\\cdot ',
  0x2026: '\\ldots ',
  0x2032: "'",
  0x2033: "''",
  0x2034: "'''",
  // Blackboard bold / sets
  0x2102: '\\mathbb{C}',
  0x210d: '\\mathbb{H}',
  0x2115: '\\mathbb{N}',
  0x2119: '\\mathbb{P}',
  0x211a: '\\mathbb{Q}',
  0x211d: '\\mathbb{R}',
  0x2124: '\\mathbb{Z}',
  0x2111: '\\Im ',
  0x211c: '\\Re ',
  0x2135: '\\aleph ',
  // Arrows
  0x2190: '\\leftarrow ',
  0x2191: '\\uparrow ',
  0x2192: '\\to ',
  0x2193: '\\downarrow ',
  0x2194: '\\leftrightarrow ',
  0x21a6: '\\mapsto ',
  0x21d0: '\\Leftarrow ',
  0x21d2: '\\Rightarrow ',
  0x21d4: '\\Leftrightarrow ',
  0x27f5: '\\longleftarrow ',
  0x27f6: '\\longrightarrow ',
  0x27f7: '\\longleftrightarrow ',
  0x27f8: '\\Longleftarrow ',
  0x27f9: '\\Longrightarrow ',
  0x27fa: '\\Longleftrightarrow ',
  // Math Operators
  0x2200: '\\forall ',
  0x2202: '\\partial ',
  0x2203: '\\exists ',
  0x2204: '\\nexists ',
  0x2205: '\\emptyset ',
  0x2206: '\\Delta ',
  0x2207: '\\nabla ',
  0x2208: '\\in ',
  0x2209: '\\notin ',
  0x220b: '\\ni ',
  0x220f: '\\prod ',
  0x2211: '\\sum ',
  0x2212: '-',
  0x2213: '\\mp ',
  0x2215: '/',
  0x2216: '\\setminus ',
  0x2217: '*',
  0x2218: '\\circ ',
  0x2219: '\\cdot ',
  0x221a: '\\sqrt{}',
  0x221d: '\\propto ',
  0x221e: '\\infty ',
  0x2220: '\\angle ',
  0x2223: '\\mid ',
  0x2225: '\\parallel ',
  0x2226: '\\nparallel ',
  0x2227: '\\wedge ',
  0x2228: '\\vee ',
  0x2229: '\\cap ',
  0x222a: '\\cup ',
  0x222b: '\\int ',
  0x222c: '\\iint ',
  0x222d: '\\iiint ',
  0x222e: '\\oint ',
  0x2234: '\\therefore ',
  0x2235: '\\because ',
  0x223c: '\\sim ',
  0x2243: '\\simeq ',
  0x2245: '\\cong ',
  0x2248: '\\approx ',
  0x2260: '\\ne ',
  0x2261: '\\equiv ',
  0x2264: '\\le ',
  0x2265: '\\ge ',
  0x226a: '\\ll ',
  0x226b: '\\gg ',
  0x2282: '\\subset ',
  0x2283: '\\supset ',
  0x2284: '\\not\\subset ',
  0x2286: '\\subseteq ',
  0x2287: '\\supseteq ',
  0x2295: '\\oplus ',
  0x2297: '\\otimes ',
  0x22a5: '\\perp ',
  0x22c5: '\\cdot ',
  0x22ef: '\\cdots ',
  0x22ee: '\\vdots ',
  0x22f1: '\\ddots ',
  0x2308: '\\lceil ',
  0x2309: '\\rceil ',
  0x230a: '\\lfloor ',
  0x230b: '\\rfloor ',
  0x2329: '\\langle ',
  0x232a: '\\rangle ',
  0x25b3: '\\triangle ',
  0x27e8: '\\langle ',
  0x27e9: '\\rangle ',
  0x2a7d: '\\le ',
  0x2a7e: '\\ge ',
  // MathType Private Use Area (MTCode 0xE000..0xF8FF)
  0xe90b: ' ', // em space
  0xe90c: ' ',
  0xe90d: ' ',
  0xe90e: ' ',
  0xe90f: ' ',
  0xee00: '\\mathbb{A}',
  0xee01: '\\mathbb{B}',
  0xee02: '\\mathbb{C}',
  0xee03: '\\mathbb{D}',
  0xee04: '\\mathbb{E}',
  0xee05: '\\mathbb{F}',
  0xee0c: '\\mathbb{M}',
  0xee0d: '\\mathbb{N}',
  0xee0f: '\\mathbb{P}',
  0xee10: '\\mathbb{Q}',
  0xee11: '\\mathbb{R}',
  0xee19: '\\mathbb{Z}',
  0xef00: ' ', // thin space
  0xef01: ' ',
  0xef02: ' ',
  0xef03: ' ',
  0xef04: ' ',
  0xef05: ' ',
  0xef06: ' ',
  0xef07: ' ',
  0xef08: ' ',
  0xf020: ' ',
  0xf022: '\\forall ',
  0xf024: '\\exists ',
  0xf027: '\\ni ',
  0xf02a: '*',
  0xf02b: '+',
  0xf02d: '-',
  0xf03d: '=',
  0xf040: '\\cong ',
  0xf041: 'A',
  0xf042: 'B',
  0xf043: '\\Chi ',
  0xf044: '\\Delta ',
  0xf045: 'E',
  0xf046: '\\Phi ',
  0xf047: '\\Gamma ',
  0xf048: 'H',
  0xf049: 'I',
  0xf04a: '\\vartheta ',
  0xf04b: 'K',
  0xf04c: '\\Lambda ',
  0xf04d: 'M',
  0xf04e: 'N',
  0xf04f: 'O',
  0xf050: '\\Pi ',
  0xf051: '\\Theta ',
  0xf052: 'P',
  0xf053: '\\Sigma ',
  0xf054: 'T',
  0xf055: '\\Upsilon ',
  0xf056: '\\varsigma ',
  0xf057: '\\Omega ',
  0xf058: '\\Xi ',
  0xf059: '\\Psi ',
  0xf05a: 'Z',
  0xf05c: '\\therefore ',
  0xf05e: '\\perp ',
  0xf061: '\\alpha ',
  0xf062: '\\beta ',
  0xf063: '\\chi ',
  0xf064: '\\delta ',
  0xf065: '\\varepsilon ',
  0xf066: '\\varphi ',
  0xf067: '\\gamma ',
  0xf068: '\\eta ',
  0xf069: '\\iota ',
  0xf06a: '\\phi ',
  0xf06b: '\\kappa ',
  0xf06c: '\\lambda ',
  0xf06d: '\\mu ',
  0xf06e: '\\nu ',
  0xf06f: 'o',
  0xf070: '\\pi ',
  0xf071: '\\theta ',
  0xf072: '\\rho ',
  0xf073: '\\sigma ',
  0xf074: '\\tau ',
  0xf075: '\\upsilon ',
  0xf076: '\\varpi ',
  0xf077: '\\omega ',
  0xf078: '\\xi ',
  0xf079: '\\psi ',
  0xf07a: '\\zeta ',
  0xf07e: '\\sim ',
  0xf0a2: "'",
  0xf0a3: '\\le ',
  0xf0a4: '/',
  0xf0a5: '\\infty ',
  0xf0ab: '\\leftrightarrow ',
  0xf0ac: '\\leftarrow ',
  0xf0ad: '\\uparrow ',
  0xf0ae: '\\to ',
  0xf0af: '\\downarrow ',
  0xf0b0: '^\\circ',
  0xf0b1: '\\pm ',
  0xf0b2: "''",
  0xf0b3: '\\ge ',
  0xf0b4: '\\times ',
  0xf0b5: '\\propto ',
  0xf0b6: '\\partial ',
  0xf0b7: '\\cdot ',
  0xf0b8: '\\div ',
  0xf0b9: '\\ne ',
  0xf0ba: '\\equiv ',
  0xf0bb: '\\approx ',
  0xf0bc: '\\ldots ',
  0xf0c1: '\\Im ',
  0xf0c2: '\\Re ',
  0xf0c4: '\\otimes ',
  0xf0c5: '\\oplus ',
  0xf0c6: '\\emptyset ',
  0xf0c7: '\\cap ',
  0xf0c8: '\\cup ',
  0xf0c9: '\\supset ',
  0xf0ca: '\\supseteq ',
  0xf0cb: '\\not\\subset ',
  0xf0cc: '\\subset ',
  0xf0cd: '\\subseteq ',
  0xf0ce: '\\in ',
  0xf0cf: '\\notin ',
  0xf0d0: '\\angle ',
  0xf0d1: '\\nabla ',
  0xf0d5: '\\prod ',
  0xf0d6: '\\sqrt{}',
  0xf0d7: '\\cdot ',
  0xf0d8: '\\neg ',
  0xf0d9: '\\wedge ',
  0xf0da: '\\vee ',
  0xf0db: '\\Leftrightarrow ',
  0xf0dc: '\\Leftarrow ',
  0xf0dd: '\\Uparrow ',
  0xf0de: '\\Rightarrow ',
  0xf0df: '\\Downarrow ',
  0xf0e1: '\\langle ',
  0xf0e5: '\\sum ',
  0xf0f1: '\\rangle ',
  0xf0f2: '\\int ',
};

// Symbol font 8-bit char table (used in MTEF v3 and when typeface == Symbol/LCGreek/UCGreek)
const SYMBOL_8BIT_TO_LATEX: Record<number, string> = {
  0x22: '\\forall ',
  0x24: '\\exists ',
  0x27: '\\ni ',
  0x2a: '*',
  0x2b: '+',
  0x2d: '-',
  0x3d: '=',
  0x40: '\\cong ',
  0x44: '\\Delta ',
  0x46: '\\Phi ',
  0x47: '\\Gamma ',
  0x4c: '\\Lambda ',
  0x50: '\\Pi ',
  0x51: '\\Theta ',
  0x53: '\\Sigma ',
  0x57: '\\Omega ',
  0x58: '\\Xi ',
  0x59: '\\Psi ',
  0x5c: '\\therefore ',
  0x5e: '\\perp ',
  0x61: '\\alpha ',
  0x62: '\\beta ',
  0x63: '\\chi ',
  0x64: '\\delta ',
  0x65: '\\varepsilon ',
  0x66: '\\varphi ',
  0x67: '\\gamma ',
  0x68: '\\eta ',
  0x69: '\\iota ',
  0x6a: '\\phi ',
  0x6b: '\\kappa ',
  0x6c: '\\lambda ',
  0x6d: '\\mu ',
  0x6e: '\\nu ',
  0x6f: 'o',
  0x70: '\\pi ',
  0x71: '\\theta ',
  0x72: '\\rho ',
  0x73: '\\sigma ',
  0x74: '\\tau ',
  0x75: '\\upsilon ',
  0x76: '\\varpi ',
  0x77: '\\omega ',
  0x78: '\\xi ',
  0x79: '\\psi ',
  0x7a: '\\zeta ',
  0x7e: '\\sim ',
  0xa2: "'",
  0xa3: '\\le ',
  0xa5: '\\infty ',
  0xab: '\\leftrightarrow ',
  0xac: '\\leftarrow ',
  0xad: '\\uparrow ',
  0xae: '\\to ',
  0xaf: '\\downarrow ',
  0xb0: '^\\circ',
  0xb1: '\\pm ',
  0xb2: "''",
  0xb3: '\\ge ',
  0xb4: '\\times ',
  0xb5: '\\propto ',
  0xb6: '\\partial ',
  0xb7: '\\cdot ',
  0xb8: '\\div ',
  0xb9: '\\ne ',
  0xba: '\\equiv ',
  0xbb: '\\approx ',
  0xbc: '\\ldots ',
  0xc6: '\\emptyset ',
  0xc7: '\\cap ',
  0xc8: '\\cup ',
  0xc9: '\\supset ',
  0xca: '\\supseteq ',
  0xcc: '\\subset ',
  0xcd: '\\subseteq ',
  0xce: '\\in ',
  0xcf: '\\notin ',
  0xd0: '\\angle ',
  0xd1: '\\nabla ',
  0xd7: '\\cdot ',
  0xd9: '\\wedge ',
  0xda: '\\vee ',
  0xdb: '\\Leftrightarrow ',
  0xdc: '\\Leftarrow ',
  0xde: '\\Rightarrow ',
  0xe1: '\\langle ',
  0xf1: '\\rangle ',
};

// Known math function names to convert cleanly into LaTeX macros when adjacent chars form them
const LATEX_FUNC_NAMES = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'lg',
  'lim',
  'max',
  'min',
  'sup',
  'inf',
  'det',
  'deg',
  'gcd',
  'exp',
  'arg',
  'mod',
]);

class MtefReader {
  private buf: Uint8Array;
  private pos: number;
  private ver: number;
  private fontNames: Map<number, string> = new Map();
  private fontStyleToFont: Map<number, number> = new Map();

  constructor(buf: Uint8Array, startPos: number, ver: number) {
    this.buf = buf;
    this.pos = startPos;
    this.ver = ver;
  }

  private eof(): boolean {
    return this.pos >= this.buf.length;
  }

  private u8(): number {
    if (this.pos >= this.buf.length) return 0;
    return this.buf[this.pos++];
  }

  private u16(): number {
    const v = readU16LE(this.buf, this.pos);
    this.pos = Math.min(this.buf.length, this.pos + 2);
    return v;
  }

  private skip(n: number): void {
    this.pos = Math.min(this.buf.length, this.pos + Math.max(0, n));
  }

  private readNullStr(): string {
    let s = '';
    while (this.pos < this.buf.length) {
      const b = this.buf[this.pos++];
      if (b === 0) break;
      s += String.fromCharCode(b);
    }
    return s;
  }

  private skipNudge(): void {
    const dx = this.u8();
    const dy = this.u8();
    if (dx === 128 && dy === 128) {
      this.skip(4);
    }
  }

  private skipRuler(): void {
    const nStops = this.u8();
    this.skip(nStops * 3);
  }

  private skipDimArray(): void {
    const count = this.u8();
    let dimsRead = 0;
    while (dimsRead < count && !this.eof()) {
      const b = this.u8();
      const hi = (b >> 4) & 0x0f;
      const lo = b & 0x0f;
      if (hi === 0x0f) dimsRead++;
      if (dimsRead < count && lo === 0x0f) dimsRead++;
    }
  }

  private skipEqnPrefs(): void {
    this.u8(); // options
    this.skipDimArray(); // sizes
    this.skipDimArray(); // spaces
    const styleCount = this.u8();
    for (let i = 0; i < styleCount && !this.eof(); i++) {
      const c = this.u8();
      if (c !== 0) {
        this.u8(); // char_style
      }
    }
  }

  private isSymbolTypeface(typeface: number): boolean {
    // Style indices: 4 = LCGreek, 5 = UCGreek, 6 = Symbol, 11 = MT Extra
    if (typeface === 4 || typeface === 5 || typeface === 6 || typeface === 11) return true;
    if (typeface < 0) {
      const fontIdx = -typeface;
      const name = (this.fontNames.get(fontIdx) || '').toLowerCase();
      if (name.includes('symbol') || name.includes('mt extra')) return true;
    }
    return false;
  }

  private isBlackboardTypeface(typeface: number): boolean {
    if (typeface < 0) {
      const name = (this.fontNames.get(-typeface) || '').toLowerCase();
      if (name.includes('euclid math two') || name.includes('blackboard') || name.includes('msbm')) {
        return true;
      }
    }
    return false;
  }

  private isVectorTypeface(typeface: number): boolean {
    return typeface === 7; // fnVECTOR
  }

  private formatChar(mtcode: number, char8: number, typeface: number): string {
    if (mtcode > 0) {
      if (UNICODE_TO_LATEX[mtcode] !== undefined) {
        return UNICODE_TO_LATEX[mtcode];
      }
      if (mtcode >= 0x20 && mtcode <= 0x7e) {
        const ch = String.fromCharCode(mtcode);
        if (this.isBlackboardTypeface(typeface) && /[A-Z]/.test(ch)) {
          return `\\mathbb{${ch}}`;
        }
        if (ch === '\\') return '\\setminus ';
        if (ch === '{') return '\\{';
        if (ch === '}') return '\\}';
        if (ch === '%') return '\\%';
        if (ch === '&') return '\\&';
        if (ch === '#') return '\\#';
        if (ch === '_') return '\\_';
        return ch;
      }
      // Printable BMP characters (Vietnamese, accented Latin, etc.)
      if (mtcode > 0x7e && mtcode < 0xe000) {
        return String.fromCharCode(mtcode);
      }
    }

    if (char8 > 0) {
      if (this.isSymbolTypeface(typeface) && SYMBOL_8BIT_TO_LATEX[char8] !== undefined) {
        return SYMBOL_8BIT_TO_LATEX[char8];
      }
      if (char8 >= 0x20 && char8 <= 0x7e) {
        const ch = String.fromCharCode(char8);
        if (this.isBlackboardTypeface(typeface) && /[A-Z]/.test(ch)) {
          return `\\mathbb{${ch}}`;
        }
        if (ch === '\\') return '\\setminus ';
        if (ch === '{') return '\\{';
        if (ch === '}') return '\\}';
        if (ch === '%') return '\\%';
        if (ch === '&') return '\\&';
        if (ch === '#') return '\\#';
        if (ch === '_') return '\\_';
        return ch;
      }
    }

    return '';
  }

  private applyEmbellishments(base: string, embells: number[]): string {
    let out = base;
    for (const emb of embells) {
      switch (emb) {
        case 2: // emb1DOT
          out = `\\dot{${out}}`;
          break;
        case 3: // emb2DOT
          out = `\\ddot{${out}}`;
          break;
        case 4: // emb3DOT
          out = `\\dddot{${out}}`;
          break;
        case 5: // emb1PRIME
          out = `${out}'`;
          break;
        case 6: // emb2PRIME
          out = `${out}''`;
          break;
        case 7: // embBPRIME
          out = `\`${out}`;
          break;
        case 8: // embTILDE
          out = `\\tilde{${out}}`;
          break;
        case 9: // embHAT
          out = `\\hat{${out}}`;
          break;
        case 10: // embNOT
          out = `\\not ${out}`;
          break;
        case 11: // embRARROW
          out = `\\vec{${out}}`;
          break;
        case 12: // embLARROW
          out = `\\overleftarrow{${out}}`;
          break;
        case 13: // embBARROW
          out = `\\overleftrightarrow{${out}}`;
          break;
        case 14: // embR1ARROW
          out = `\\vec{${out}}`;
          break;
        case 15: // embL1ARROW
          out = `\\overleftarrow{${out}}`;
          break;
        case 16: // embMBAR
        case 17: // embOBAR
          out = `\\overline{${out}}`;
          break;
        case 18: // emb3PRIME
          out = `${out}'''`;
          break;
        case 19: // embFROWN
          out = `\\widehat{${out}}`;
          break;
        case 20: // embSMILE
          out = `\\check{${out}}`;
          break;
        default:
          break;
      }
    }
    return out;
  }

  private readEmbellList(): number[] {
    const embells: number[] = [];
    let guard = 0;
    while (!this.eof() && guard++ < 64) {
      const rawTag = this.u8();
      const recType = this.ver >= 5 ? rawTag : rawTag & 0x0f;
      if (recType === 0) break; // END
      if (recType === 6) {
        if (this.ver >= 5) {
          const opts = this.u8();
          if (opts & 0x08) this.skipNudge();
        } else {
          if (rawTag & 0x80) this.skipNudge();
        }
        embells.push(this.u8());
      } else {
        // Unexpected record inside embell list: step back and exit
        this.pos--;
        break;
      }
    }
    return embells;
  }

  public readObjectList(stopAtEnd: boolean = true): string[] {
    const items: string[] = [];
    let guard = 0;
    while (!this.eof() && guard++ < 4000) {
      const rawTag = this.u8();
      const recType = this.ver >= 5 ? rawTag : rawTag & 0x0f;

      if (recType === 0) {
        if (stopAtEnd) break;
        continue;
      }

      if (this.ver >= 5 && recType >= 100) {
        // FUTURE record: length byte (or 0xFF followed by u16)
        const len = this.u8();
        if (len === 0xff) {
          const extLen = this.u16();
          this.skip(extLen);
        } else {
          this.skip(len);
        }
        continue;
      }

      switch (recType) {
        case 1: {
          // LINE
          let opts = 0;
          let isNull = false;
          let hasNudge = false;
          let hasLspace = false;
          let hasRuler = false;
          if (this.ver >= 5) {
            opts = this.u8();
            hasNudge = Boolean(opts & 0x08);
            hasLspace = Boolean(opts & 0x04);
            hasRuler = Boolean(opts & 0x02);
            isNull = Boolean(opts & 0x01);
          } else {
            hasNudge = Boolean(rawTag & 0x80);
            hasLspace = Boolean(rawTag & 0x40);
            hasRuler = Boolean(rawTag & 0x20);
            isNull = Boolean(rawTag & 0x10);
          }
          if (hasNudge) this.skipNudge();
          if (hasLspace) this.skip(2);
          if (hasRuler) {
            // Next record is RULER (7)
            const peek = this.u8();
            const peekType = this.ver >= 5 ? peek : peek & 0x0f;
            if (peekType === 7) this.skipRuler();
            else this.pos--;
          }
          if (isNull) {
            items.push('');
          } else {
            const sub = this.readObjectList(true);
            items.push(postProcessLineTokens(sub));
          }
          break;
        }

        case 2: {
          // CHAR
          let hasNudge = false;
          let hasEmbell = false;
          let enc8 = false;
          let enc16 = false;
          let noMtcode = false;

          if (this.ver >= 5) {
            const opts = this.u8();
            hasNudge = Boolean(opts & 0x08);
            hasEmbell = Boolean(opts & 0x01);
            enc8 = Boolean(opts & 0x04);
            enc16 = Boolean(opts & 0x10);
            noMtcode = Boolean(opts & 0x20);
          } else {
            hasNudge = Boolean(rawTag & 0x80);
            hasEmbell = Boolean(rawTag & 0x10);
          }

          if (hasNudge) this.skipNudge();
          const rawTypeface = this.u8();
          const typeface = rawTypeface - 128;

          let mtcode = 0;
          let char8 = 0;

          if (this.ver >= 5) {
            if (!noMtcode) mtcode = this.u16();
            if (enc8) char8 = this.u8();
            if (enc16) {
              const c16 = this.u16();
              if (!mtcode) mtcode = c16;
            }
          } else {
            const c16 = this.u16();
            if (this.isSymbolTypeface(typeface)) {
              char8 = c16 & 0xff;
            } else if (c16 < 0x100) {
              mtcode = c16;
              char8 = c16;
            } else {
              mtcode = c16;
            }
          }

          let chStr = this.formatChar(mtcode, char8, typeface);
          if (this.isVectorTypeface(typeface) && chStr && /^[a-zA-Z]$/.test(chStr)) {
            chStr = `\\mathbf{${chStr}}`;
          }
          if (hasEmbell) {
            const embells = this.readEmbellList();
            if (embells.length > 0 && chStr) {
              chStr = this.applyEmbellishments(chStr, embells);
            }
          }
          if (chStr) items.push(chStr);
          break;
        }

        case 3: {
          // TMPL
          let hasNudge = false;
          if (this.ver >= 5) {
            const opts = this.u8();
            hasNudge = Boolean(opts & 0x08);
          } else {
            hasNudge = Boolean(rawTag & 0x80);
          }
          if (hasNudge) this.skipNudge();

          const selector = this.u8();
          const varByte1 = this.u8();
          let variation = varByte1;
          if (varByte1 & 0x80) {
            const varByte2 = this.u8();
            variation = (varByte1 & 0x7f) | (varByte2 << 8);
          }
          const tmplOpts = this.u8();
          const slots = this.readObjectList(true);
          items.push(renderTemplateToLatex(selector, variation, tmplOpts, slots));
          break;
        }

        case 4: {
          // PILE
          let hasNudge = false;
          let hasLspace = false;
          let hasRuler = false;
          if (this.ver >= 5) {
            const opts = this.u8();
            hasNudge = Boolean(opts & 0x08);
            hasLspace = Boolean(opts & 0x04);
            hasRuler = Boolean(opts & 0x02);
          } else {
            hasNudge = Boolean(rawTag & 0x80);
            hasLspace = Boolean(rawTag & 0x40);
            hasRuler = Boolean(rawTag & 0x20);
          }
          if (hasNudge) this.skipNudge();
          if (hasLspace) this.skip(2);
          this.u8(); // halign
          this.u8(); // valign
          if (hasRuler) {
            const peek = this.u8();
            const peekType = this.ver >= 5 ? peek : peek & 0x0f;
            if (peekType === 7) this.skipRuler();
            else this.pos--;
          }
          const lines = this.readObjectList(true).filter((l) => l.trim().length > 0);
          // Mark multi-line pile with internal separator so tmBRACE left-only turns it into \begin{cases}...\end{cases}
          items.push(lines.length > 1 ? `@@PILE_START@@${lines.join(' \\\\ ')}@@PILE_END@@` : (lines[0] || ''));
          break;
        }

        case 5: {
          // MATRIX
          let hasNudge = false;
          if (this.ver >= 5) {
            const opts = this.u8();
            hasNudge = Boolean(opts & 0x08);
          } else {
            hasNudge = Boolean(rawTag & 0x80);
          }
          if (hasNudge) this.skipNudge();
          this.u8(); // valign
          this.u8(); // h_just
          this.u8(); // v_just
          const rows = this.u8();
          const cols = this.u8();
          const rowPartBytes = Math.ceil(((rows + 1) * 2) / 8);
          const colPartBytes = Math.ceil(((cols + 1) * 2) / 8);
          this.skip(rowPartBytes + colPartBytes);
          const cells = this.readObjectList(true);
          if (rows > 0 && cols > 0) {
            const rowStrs: string[] = [];
            for (let r = 0; r < rows; r++) {
              const rowCells: string[] = [];
              for (let c = 0; c < cols; c++) {
                rowCells.push((cells[r * cols + c] || '').trim());
              }
              rowStrs.push(rowCells.join(' & '));
            }
            items.push(`\\begin{matrix} ${rowStrs.join(' \\\\ ')} \\end{matrix}`);
          }
          break;
        }

        case 6: {
          // Standalone EMBELL
          if (this.ver >= 5) {
            const opts = this.u8();
            if (opts & 0x08) this.skipNudge();
          } else if (rawTag & 0x80) {
            this.skipNudge();
          }
          this.u8();
          break;
        }

        case 7: {
          // RULER
          this.skipRuler();
          break;
        }

        case 8: {
          // FONT_STYLE_DEF (v5) or FONT (v3)
          if (this.ver >= 5) {
            const fontDefIdx = this.u8();
            const charStyle = this.u8();
            this.fontStyleToFont.set(charStyle, fontDefIdx);
          } else {
            const tface = this.u8();
            this.u8(); // style
            const name = this.readNullStr();
            this.fontNames.set(tface, name);
          }
          break;
        }

        case 9: {
          // SIZE
          const b = this.u8();
          if (b === 101) {
            this.skip(2);
          } else if (b === 100) {
            this.skip(3);
          } else {
            this.skip(1);
          }
          break;
        }

        case 10: // FULL
        case 11: // SUB
        case 12: // SUB2
        case 13: // SYM
        case 14: // SUBSYM
          break;

        case 15: // COLOR
          this.u8();
          break;

        case 16: {
          // COLOR_DEF
          const opts = this.u8();
          const numVals = opts & 0x01 ? 4 : 3;
          this.skip(numVals * 2);
          if (opts & 0x04) this.readNullStr();
          break;
        }

        case 17: {
          // FONT_DEF (v5)
          this.u8(); // enc_def_index
          const name = this.readNullStr();
          this.fontNames.set(this.fontNames.size + 1, name);
          break;
        }

        case 18: {
          // EQN_PREFS
          this.skipEqnPrefs();
          break;
        }

        case 19: {
          // ENCODING_DEF
          this.readNullStr();
          break;
        }

        default:
          break;
      }
    }

    return items;
  }
}

function unwrapPile(s: string): { isPile: boolean; content: string } {
  const m = s.trim().match(/^@@PILE_START@@([\s\S]*)@@PILE_END@@$/);
  if (m) return { isPile: true, content: m[1].trim() };
  return { isPile: false, content: s.replace(/@@PILE_START@@|@@PILE_END@@/g, '').trim() };
}

function renderFence(
  leftDelim: string,
  rightDelim: string,
  variation: number,
  slots: string[],
  allowCasesForLeftBrace = false
): string {
  const innerRaw = (slots[0] || '').trim();
  const pile = unwrapPile(innerRaw);
  const hasLeft = variation === 0 ? true : Boolean(variation & 0x01);
  const hasRight = variation === 0 ? true : Boolean(variation & 0x02);

  // Special case: left-only curly brace around a PILE -> system of equations / piecewise function!
  if (allowCasesForLeftBrace && hasLeft && !hasRight) {
    if (pile.isPile) {
      return `\\begin{cases} ${pile.content} \\end{cases}`;
    }
    return `\\left\\{ ${pile.content} \\right.`;
  }

  // Matrix wrapped in fences -> convert \begin{matrix}...\end{matrix} cleanly
  const content = pile.isPile ? `\\begin{array}{l} ${pile.content} \\end{array}` : pile.content;
  const L = hasLeft ? `\\left${leftDelim}` : '\\left.';
  const R = hasRight ? `\\right${rightDelim}` : '\\right.';

  // Avoid overly verbose \left( ... \right) for tiny atomic arguments like (x) or (1; 2)
  const isSimpleParen =
    leftDelim === '(' &&
    rightDelim === ')' &&
    hasLeft &&
    hasRight &&
    !content.includes('\\frac') &&
    !content.includes('\\begin') &&
    !content.includes('\\sum') &&
    !content.includes('\\int');
  if (isSimpleParen) {
    return `(${content})`;
  }
  const isSimpleBrack =
    leftDelim === '[' &&
    rightDelim === ']' &&
    hasLeft &&
    hasRight &&
    !content.includes('\\frac') &&
    !content.includes('\\begin');
  if (isSimpleBrack) {
    return `[${content}]`;
  }

  return `${L}${content}${R}`;
}

function renderBigOp(opCmd: string, slots: string[]): string {
  const body = unwrapPile(slots[0] || '').content;
  const lower = unwrapPile(slots[1] || '').content;
  const upper = unwrapPile(slots[2] || '').content;
  let res = opCmd;
  if (lower) res += `_{${lower}}`;
  if (upper) res += `^{${upper}}`;
  if (body) res += ` ${body}`;
  return res;
}

function renderTemplateToLatex(
  selector: number,
  variation: number,
  _tmplOpts: number,
  slots: string[]
): string {
  const s = (idx: number) => unwrapPile(slots[idx] || '').content;

  switch (selector) {
    case 0: // tmANGLE
      return renderFence('\\langle ', '\\rangle ', variation, slots);
    case 1: // tmPAREN
      return renderFence('(', ')', variation, slots);
    case 2: // tmBRACE
      return renderFence('\\{', '\\}', variation, slots, true);
    case 3: // tmBRACK
      return renderFence('[', ']', variation, slots);
    case 4: // tmBAR
      return renderFence('|', '|', variation, slots);
    case 5: // tmDBAR
      return renderFence('\\|', '\\|', variation, slots);
    case 6: // tmFLOOR
      return renderFence('\\lfloor ', '\\rfloor ', variation, slots);
    case 7: // tmCEIL
      return renderFence('\\lceil ', '\\rceil ', variation, slots);
    case 8: // tmLBLB  [...[
      return `\\left[${s(0)}\\right[`;
    case 9: // tmRBRB  ]...]
      return `\\left]${s(0)}\\right]`;
    case 10: {
      // tmROOT: slot 0 = radicand, slot 1 = root index
      const radicand = s(0);
      const index = s(1);
      if (variation === 1 && index) {
        return `\\sqrt[${index}]{${radicand}}`;
      }
      return `\\sqrt{${radicand}}`;
    }
    case 11: {
      // tmFRACT: slot 0 = numerator, slot 1 = denominator
      const num = s(0);
      const den = s(1);
      return `\\frac{${num}}{${den}}`;
    }
    case 12: // tmUBAR
      return `\\underline{${s(0)}}`;
    case 13: // tmOBAR
      return `\\overline{${s(0)}}`;
    case 14: {
      // tmARROW (arrow with top/bottom labels)
      const top = s(0);
      const bot = s(1);
      const isLeft = (variation & 0x0c) === 0x04;
      const cmd = isLeft ? '\\xleftarrow' : '\\xrightarrow';
      if (bot) return `${cmd}[${bot}]{${top}}`;
      if (top) return `${cmd}{${top}}`;
      return isLeft ? '\\leftarrow ' : '\\to ';
    }
    case 15: {
      // tmINTEG
      const intType = variation & 0x0f;
      let intCmd = '\\int';
      if (intType === 2) intCmd = '\\iint';
      else if (intType === 3) intCmd = '\\iiint';
      else if (intType === 4 || (variation & 0x04)) intCmd = '\\oint';
      return renderBigOp(intCmd, slots);
    }
    case 16: // tmSUM
      return renderBigOp('\\sum', slots);
    case 17: // tmPROD
      return renderBigOp('\\prod', slots);
    case 18: // tmCOPROD
      return renderBigOp('\\coprod', slots);
    case 19: // tmUNION
      return renderBigOp('\\bigcup', slots);
    case 20: // tmINTER
      return renderBigOp('\\bigcap', slots);
    case 21: // tmINTOP
    case 22: {
      // tmSUMOP
      const op = s(3) || '\\sum';
      return renderBigOp(op, slots);
    }
    case 23: {
      // tmLIM: slot 0 = main ("lim"), slot 1 = lower ("x -> 0"), slot 2 = upper
      let main = s(0) || '\\lim';
      if (/^lim$/i.test(main.replace(/\s+/g, ''))) main = '\\lim';
      const lower = s(1);
      const upper = s(2);
      let res = main;
      if (lower) res += `_{${lower}}`;
      if (upper) res += `^{${upper}}`;
      return res;
    }
    case 24: {
      // tmHBRACE
      const main = s(0);
      const label = s(1);
      const isTop = Boolean(variation & 0x01);
      if (isTop) return label ? `\\overbrace{${main}}^{${label}}` : `\\overbrace{${main}}`;
      return label ? `\\underbrace{${main}}_{${label}}` : `\\underbrace{${main}}`;
    }
    case 25: {
      // tmHBRACK
      const main = s(0);
      const label = s(1);
      const isTop = Boolean(variation & 0x01);
      if (isTop) return label ? `\\overbrace{${main}}^{${label}}` : `\\overline{${main}}`;
      return label ? `\\underbrace{${main}}_{${label}}` : `\\underline{${main}}`;
    }
    case 26: // tmLDIV
      return `\\frac{${s(0)}}{${s(1)}}`;
    case 27: {
      // tmSUB
      const sub = s(0) || s(1);
      return sub ? `_{${sub}}` : '';
    }
    case 28: {
      // tmSUP: MTEF v5 puts superscript in slot 1 (with slot 0 empty/null), v3 may use slot 0
      const sup = s(1) || s(0);
      return sup ? `^{${sup}}` : '';
    }
    case 29: {
      // tmSUBSUP
      const sub = s(0);
      const sup = s(1);
      return `${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''}`;
    }
    case 30: // tmDIRAC
      return `\\langle ${s(0)} | ${s(1)} \\rangle`;
    case 31: {
      // tmVEC (vector over-arrow)
      const body = s(0);
      if (body.length === 1 && /[a-zA-Z]/.test(body)) {
        return `\\vec{${body}}`;
      }
      return `\\overrightarrow{${body}}`;
    }
    case 32: // tmHAT
      return `\\widehat{${s(0)}}`;
    case 33: // tmARC
      return `\\widehat{${s(0)}}`;
    case 34: // tmJNT
      return s(0);
    case 35: // tmSTRIKE
      return s(0);
    case 36: // tmBOX
      return `\\boxed{${s(0)}}`;
    case 37: // tmRBLB ]...[
      return `\\left]${s(0)}\\right[`;
    case 38: // tmLBRP [...)
      return `\\left[${s(0)}\\right)`;
    case 39: // tmLPRB (...]
      return `\\left(${s(0)}\\right]`;
    default:
      return slots.map((slot) => unwrapPile(slot).content).filter(Boolean).join(' ');
  }
}

function postProcessLineTokens(tokens: string[]): string {
  // Concatenate tokens while converting plain ASCII math function runs (sin, cos, lim, log...) to \sin, \cos, etc.
  let out = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    // Prevent fusing a LaTeX macro like `\alpha` with an immediately following ASCII letter
    if (out.endsWith(' ') && tok.startsWith(' ')) {
      out += tok.trimStart();
    } else if (/\\[a-zA-Z]+$/.test(out) && /^[a-zA-Z]/.test(tok)) {
      out += ' ' + tok;
    } else {
      out += tok;
    }
  }

  // Convert bare standard function names (not already preceded by `\`) into LaTeX commands
  out = out.replace(/(?<![\\a-zA-Z])(arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|cot|sec|csc|log|ln|lim|max|min|det|deg|gcd|exp)(?![a-zA-Z])/g, (m, fn) => {
    return LATEX_FUNC_NAMES.has(fn) ? `\\${fn} ` : m;
  });

  // Clean stray internal pile markers if a PILE wasn't enclosed in tmBRACE
  out = out.replace(/@@PILE_START@@([\s\S]*?)@@PILE_END@@/g, (_m, inner: string) => {
    return `\\begin{aligned} ${inner.trim()} \\end{aligned}`;
  });

  return out.replace(/\s{2,}/g, ' ').trim();
}

/**
 * Decodes an `"Equation Native"` stream (with or without the 28-byte `EQNOLEFILEHDR`) into LaTeX.
 */
export function decodeMtefToLatex(stream: Uint8Array): string {
  if (!stream || stream.length < 6) return '';

  let offset = 0;
  // Detect 28-byte EQNOLEFILEHDR: cbHdr (u16) == 28, version == 0x00020000
  const maybeCbHdr = readU16LE(stream, 0);
  if (maybeCbHdr >= 12 && maybeCbHdr <= 64 && maybeCbHdr + 5 < stream.length) {
    const candidateVer = stream[maybeCbHdr];
    if (candidateVer === 3 || candidateVer === 5 || candidateVer === 2 || candidateVer === 4) {
      offset = maybeCbHdr;
    }
  }

  const mtefVer = stream[offset];
  if (mtefVer < 2 || mtefVer > 5) return '';

  // Skip fixed 5-byte MTEF header: mtefVer, platform, product, productVer, productSubver
  offset += 5;

  if (mtefVer >= 5) {
    // Null-terminated applicationKey (e.g. "DSMT6\0", "DSMT7\0")
    while (offset < stream.length && stream[offset] !== 0) {
      offset++;
    }
    offset++; // skip null terminator
    offset++; // skip equationOptions byte
  }

  if (offset >= stream.length) return '';

  const reader = new MtefReader(stream, offset, mtefVer);
  const topItems = reader.readObjectList(false);
  const latex = postProcessLineTokens(topItems)
    .replace(/\s+([,.;:)])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return latex;
}

/**
 * Decodes an OLE2 `.bin` buffer (e.g. `word/embeddings/oleObject1.bin`) directly to LaTeX.
 */
export function decodeMathTypeOleBinToLatex(oleBin: Uint8Array): string {
  const eqNative = extractEquationNativeStream(oleBin);
  if (!eqNative) return '';
  return decodeMtefToLatex(eqNative);
}

// ----------------------------------------------------------------------------
// WORD EQ FIELD DECODER (EQ \f(a,b), EQ \r(n,x), EQ \s\up..., EQ \x\to...)
// ----------------------------------------------------------------------------

function splitTopLevelCommas(str: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(' || ch === '{' || ch === '[') depth++;
    else if (ch === ')' || ch === '}' || ch === ']') depth = Math.max(0, depth - 1);
    if ((ch === ',' || ch === ';') && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cur.trim());
  return parts;
}

function findMatchingParen(str: string, openIdx: number): number {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

export function decodeWordEqFieldToLatex(rawInstr: string): string {
  if (!rawInstr) return '';
  let s = rawInstr.replace(/^\s*EQ\s+/i, '').trim();
  if (!s) return '';

  // Recursively expand Word EQ switches: \f(a,b), \r(a,b), \i(a,b,c), \s\upN(a), \s\doN(a), \x\to(a), \b\lc\{(...)
  let guard = 0;
  while (guard++ < 30) {
    const m = /\\(f|r|i|s(?:\\(?:up|do)\d*)?|x\\to|o(?:\\ac)?|b(?:\\(?:lc|rc|bc)\\?.)*)\s*\(/i.exec(s);
    if (!m) break;
    const sw = m[1].toLowerCase();
    const openIdx = m.index + m[0].length - 1;
    const closeIdx = findMatchingParen(s, openIdx);
    if (closeIdx < 0) break;

    const innerRaw = s.slice(openIdx + 1, closeIdx);
    const args = splitTopLevelCommas(innerRaw).map((a) => decodeWordEqFieldToLatex(a));

    let replacement = innerRaw;
    if (sw === 'f') {
      replacement = `\\frac{${args[0] || ''}}{${args[1] || ''}}`;
    } else if (sw === 'r') {
      if (args.length >= 2 && args[0]) {
        replacement = `\\sqrt[${args[0]}]{${args[1]}}`;
      } else {
        replacement = `\\sqrt{${args[0] || ''}}`;
      }
    } else if (sw === 'i') {
      replacement = `\\int_{${args[0] || ''}}^{${args[1] || ''}} ${args[2] || ''}`;
    } else if (sw.startsWith('s\\up')) {
      replacement = `^{${args.join(', ')}}`;
    } else if (sw.startsWith('s\\do')) {
      replacement = `_{${args.join(', ')}}`;
    } else if (sw === 's') {
      replacement = args.join('');
    } else if (sw === 'x\\to') {
      replacement = `\\overline{${args[0] || ''}}`;
    } else if (sw.startsWith('b')) {
      replacement = `\\left(${args.join(', ')}\\right)`;
    } else if (sw.startsWith('o')) {
      replacement = args.join('');
    }

    s = s.slice(0, m.index) + replacement + s.slice(closeIdx + 1);
  }

  return s.replace(/\s{2,}/g, ' ').trim();
}

// ----------------------------------------------------------------------------
// DOCX XML INTEGRATION: REPLACE ALL MATHTYPE OLE OBJECTS & EQ FIELDS
// ----------------------------------------------------------------------------

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function xmlUnescape(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function getMimeFromPath(targetPath: string): string | null {
  const lower = targetPath.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export interface MathTypeDocxExtractionResult {
  xml: string;
  convertedCount: number;
  fallbackImageCount: number;
  unparsedCount: number;
  fallbackImages: Record<string, string>;
}

/**
 * Scans `word/document.xml` + `word/_rels/document.xml.rels` inside a loaded `JSZip`
 * and converts all MathType OLE equations (`Equation.DSMT4`, `Equation.3`, etc.) and
 * Word `EQ` fields into clean `$...$` `<w:t>` runs while preserving parent `<w:rPr>`
 * formatting (underline / red / bold) so answer-key detection still works 100%.
 */
export async function replaceMathTypeObjectsInDocxXml(
  zip: JSZip,
  xml: string
): Promise<MathTypeDocxExtractionResult> {
  let convertedCount = 0;
  let fallbackImageCount = 0;
  let unparsedCount = 0;
  const fallbackImages: Record<string, string> = {};

  // 1. Parse word/_rels/document.xml.rels to map rId -> zip path
  const relMap = new Map<string, string>();
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsXml = await relsFile.async('string');
    const relRegex = /<Relationship\b[^>]*>/gi;
    let rm: RegExpExecArray | null;
    while ((rm = relRegex.exec(relsXml)) !== null) {
      const tag = rm[0];
      const idMatch = /\bId=["']([^"']+)["']/i.exec(tag);
      const targetMatch = /\bTarget=["']([^"']+)["']/i.exec(tag);
      if (idMatch && targetMatch) {
        let target = targetMatch[1].replace(/^\/+/, '');
        if (!target.startsWith('word/') && !target.startsWith('http')) {
          target = `word/${target.replace(/^\.\//, '')}`;
        }
        relMap.set(idMatch[1], target);
      }
    }
  }

  // 2. Deduplicate <mc:AlternateContent> when <mc:Choice> contains math/objects (drop <mc:Fallback>)
  if (xml.includes('<mc:AlternateContent')) {
    xml = xml.replace(
      /<mc:AlternateContent\b[^>]*>([\s\S]*?)<\/mc:AlternateContent>/gi,
      (full, inner: string) => {
        const choiceMatch = /<mc:Choice\b[^>]*>([\s\S]*?)<\/mc:Choice>/i.exec(inner);
        if (choiceMatch && /<(?:m:oMath|m:oMathPara|w:object)\b/i.test(choiceMatch[1])) {
          return choiceMatch[1];
        }
        return full;
      }
    );
  }

  // 3. Replace <w:object>...</w:object> elements containing MathType / Equation OLE objects
  if (xml.includes('<w:object')) {
    const objectRegex = /<w:object\b[^>]*>[\s\S]*?<\/w:object>/gi;
    const matches: Array<{ full: string; start: number; end: number }> = [];
    let om: RegExpExecArray | null;
    while ((om = objectRegex.exec(xml)) !== null) {
      matches.push({ full: om[0], start: om.index, end: om.index + om[0].length });
    }

    if (matches.length > 0) {
      const replacements: string[] = [];
      for (const m of matches) {
        const objXml = m.full;
        const oleTagMatch = /<o:OLEObject\b[^>]*>/i.exec(objXml);
        if (!oleTagMatch) {
          replacements.push(objXml);
          continue;
        }

        const oleTag = oleTagMatch[0];
        const progIdMatch = /\bProgID=["']([^"']+)["']/i.exec(oleTag);
        const rIdMatch = /\br:id=["']([^"']+)["']/i.exec(oleTag);
        const progId = progIdMatch ? progIdMatch[1] : '';
        const oleRId = rIdMatch ? rIdMatch[1] : '';
        const olePath = oleRId ? relMap.get(oleRId) : undefined;

        const looksLikeEquation =
          /equation|mathtype|dsmt/i.test(progId) ||
          Boolean(olePath && /oleObject/i.test(olePath));

        if (!looksLikeEquation || !olePath) {
          replacements.push(objXml);
          continue;
        }

        const oleFile = zip.file(olePath);
        let decodedLatex = '';
        if (oleFile) {
          try {
            const bytes = await oleFile.async('uint8array');
            decodedLatex = decodeMathTypeOleBinToLatex(bytes);
          } catch (e) {
            console.warn(`[MathTypeParser] Failed reading ${olePath}:`, e);
          }
        }

        if (decodedLatex) {
          convertedCount++;
          const cleanLatex = wrapFractionAndNegativePowers(
            decodedLatex.replace(/^\$+|\$+$/g, '').trim()
          );
          // Return `<w:t>` directly so it inherits parent `<w:r>`'s `<w:rPr>` (underline/red/bold)!
          replacements.push(`<w:t xml:space="preserve"> $${xmlEscape(cleanLatex)}$ </w:t>`);
        } else {
          // Try raster preview image inside <v:imagedata r:id="..."/> if available (PNG/JPEG/GIF/WebP)
          const imgMatch = /<v:imagedata\b[^>]*\br:id=["']([^"']+)["'][^>]*>/i.exec(objXml);
          const imgPath = imgMatch ? relMap.get(imgMatch[1]) : undefined;
          const mime = imgPath ? getMimeFromPath(imgPath) : null;
          const imgFile = imgPath && mime ? zip.file(imgPath) : null;

          if (imgFile && mime) {
            try {
              const imgBytes = await imgFile.async('uint8array');
              const tokenId = `IMG_MT_${fallbackImageCount++}`;
              fallbackImages[tokenId] = `data:${mime};base64,${uint8ToBase64(imgBytes)}`;
              replacements.push(`<w:t xml:space="preserve"> [[${tokenId}]] </w:t>`);
            } catch {
              unparsedCount++;
              replacements.push(objXml);
            }
          } else {
            if (/equation|mathtype|dsmt/i.test(progId)) {
              unparsedCount++;
            }
            replacements.push(objXml);
          }
        }
      }

      // Rebuild XML with replacements
      let rebuilt = '';
      let cursor = 0;
      for (let i = 0; i < matches.length; i++) {
        rebuilt += xml.slice(cursor, matches[i].start) + replacements[i];
        cursor = matches[i].end;
      }
      rebuilt += xml.slice(cursor);
      xml = rebuilt;
    }
  }

  // 4. Replace <w:fldSimple w:instr=" EQ ... ">...</w:fldSimple>
  if (xml.includes('<w:fldSimple')) {
    xml = xml.replace(
      /<w:fldSimple\b[^>]*w:instr=["']([^"']*\bEQ\b[^"']*)["'][^>]*>[\s\S]*?<\/w:fldSimple>/gi,
      (full, rawInstr: string) => {
        const latex = decodeWordEqFieldToLatex(xmlUnescape(rawInstr));
        if (!latex) return full;
        convertedCount++;
        const clean = wrapFractionAndNegativePowers(latex.replace(/^\$+|\$+$/g, '').trim());
        return `<w:r><w:t xml:space="preserve"> $${xmlEscape(clean)}$ </w:t></w:r>`;
      }
    );
  }

  // 5. Replace complex Word EQ fields: <w:fldChar begin/> ... <w:instrText>EQ ...</w:instrText> ... <w:fldChar end/>
  if (xml.includes('instrText') && /\bEQ\b/.test(xml)) {
    xml = xml.replace(
      /<w:r\b[^>]*>(?:(?!<\/w:r>)[\s\S])*?<w:fldChar\b[^>]*w:fldCharType=["']begin["'][^>]*\/>[\s\S]*?<\/w:r>([\s\S]*?)<w:r\b[^>]*>(?:(?!<\/w:r>)[\s\S])*?<w:fldChar\b[^>]*w:fldCharType=["']end["'][^>]*\/>[\s\S]*?<\/w:r>/gi,
      (full, middle: string) => {
        const instrParts: string[] = [];
        const instrRe = /<w:instrText\b[^>]*>([\s\S]*?)<\/w:instrText>/gi;
        let im: RegExpExecArray | null;
        while ((im = instrRe.exec(middle)) !== null) {
          instrParts.push(xmlUnescape(im[1]));
        }
        const combined = instrParts.join('').trim();
        if (!/^EQ\s+/i.test(combined)) return full;
        const latex = decodeWordEqFieldToLatex(combined);
        if (!latex) return full;
        convertedCount++;
        const clean = wrapFractionAndNegativePowers(latex.replace(/^\$+|\$+$/g, '').trim());
        return `<w:r><w:t xml:space="preserve"> $${xmlEscape(clean)}$ </w:t></w:r>`;
      }
    );
  }

  // 6. Normalize MathType Toggle-TeX delimiters inside <w:t> (\(...\) and \[...\] -> $...$)
  if (xml.includes('\\(') || xml.includes('\\[')) {
    xml = xml.replace(/(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/gi, (_m, openT, content: string, closeT) => {
      if (!content.includes('\\(') && !content.includes('\\[')) return _m;
      const updated = content
        .replace(/\\\[([\s\S]*?)\\\]/g, (_x, inner: string) => ` $${inner.trim()}$ `)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_x, inner: string) => `$${inner.trim()}$`);
      return `${openT}${updated}${closeT}`;
    });
  }

  return {
    xml,
    convertedCount,
    fallbackImageCount,
    unparsedCount,
    fallbackImages,
  };
}
