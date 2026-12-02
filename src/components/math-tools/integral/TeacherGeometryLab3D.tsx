import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Download,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  RotateCcw,
  Layers,
  Box,
  Scissors,
  Sparkles,
  Loader2,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { MathView } from '../../MathView';
import { CasioGuideBox } from './CasioGuideBox';
import {
  Curve2D,
  CurveKind,
  CrossSectionShape,
  analyze2DRegion,
  computeRevolutionVolume,
  computeCrossSectionVolume,
  buildCrossSectionAreaExpr,
  compileNumericFn,
  evalNumericScalar,
  normalizeMathExpr,
  exprToKnttLatex,
  formatNumberVN,
  explainMathWithGemini,
  SharedCalculusContext
} from './mathEngine';

interface TeacherGeometryLab3DProps {
  onContextChange?: (ctx: SharedCalculusContext) => void;
}

type LabMode = 'area_2d' | 'revolve_3d' | 'cross_section_3d';
type DisplayStyle3D = 'solid' | 'xray' | 'cross_section';

const CURVE_PALETTE = ['#0284c7', '#e11d48', '#059669', '#d97706', '#7c3aed'];

const PRESETS_2D: Array<{
  id: string;
  badge?: string;
  title: string;
  formulaLatex?: string;
  curves: Curve2D[];
}> = [
  {
    id: '2d_parabola_line',
    title: '2 đồ thị cắt nhau (Parabol & Đường thẳng)',
    formulaLatex: '$y = x^2,\\; y = 2x + 3$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'x^2', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: '2*x + 3', color: '#e11d48', visible: true }
    ]
  },
  {
    id: '2d_three_curves',
    title: 'Miền 3 đường cong',
    formulaLatex: '$y = \\sqrt{x},\\; y = x - 2,\\; y = 0$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'sqrt(x)', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: 'x - 2', color: '#e11d48', visible: true },
      { id: 'c3', kind: 'y_const', expr: '0', color: '#059669', visible: true }
    ]
  },
  {
    id: '2d_by_y',
    title: 'Miền tính theo biến $y$',
    formulaLatex: '$x = y^2,\\; x = 4 - y^2$',
    curves: [
      { id: 'c1', kind: 'x_of_y', expr: 'y^2', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'x_of_y', expr: '4 - y^2', color: '#d97706', visible: true }
    ]
  },
  {
    id: '2d_tn26_0101',
    badge: 'Đề TN 2026 · Lần 1 (Mã 0101)',
    title: 'Mặt cắt hạt cườm elip khoan lỗ trụ',
    formulaLatex: '$y = \\sqrt{1 - \\frac{4x^2}{9}},\\; y = 0{,}2$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'sqrt(1 - 4*x^2/9)', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_const', expr: '0.2', color: '#e11d48', visible: true }
    ]
  },
  {
    id: '2d_tn26_0110',
    badge: 'Đề TN 2026 · Lần 2 (Mã 0110)',
    title: 'Miền $(H)$ giới hạn bởi đường tròn & elip',
    formulaLatex: '$y = \\sqrt{100 - x^2},\\; y = \\sqrt{48 - \\frac{3x^2}{16}}$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'sqrt(100 - x^2)', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: 'sqrt(48 - 3*x^2/16)', color: '#e11d48', visible: true }
    ]
  },
  {
    id: '2d_tn26_l1',
    badge: 'Đề TN 2026 · Lần 1',
    title: 'Hai Parabol đối xứng',
    formulaLatex: '$y = x^2 - 2,\\; y = 2 - x^2$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'x^2 - 2', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: '2 - x^2', color: '#e11d48', visible: true }
    ]
  },
  {
    id: '2d_tn26_l2',
    badge: 'Đề TN 2026 · Lần 2',
    title: 'Parabol & Đường thẳng',
    formulaLatex: '$y = 4x - x^2,\\; y = x$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: '4*x - x^2', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: 'x', color: '#d97706', visible: true }
    ]
  },
  {
    id: '2d_mh25',
    badge: 'Đề MH Bộ 2025',
    title: 'Hai Parabol đối xứng',
    formulaLatex: '$y = x^2,\\; y = 4 - x^2$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'x^2', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: '4 - x^2', color: '#d97706', visible: true }
    ]
  },
  {
    id: '2d_tn25',
    badge: 'Đề TN 2025',
    title: 'Cổng Parabol',
    formulaLatex: '$y = 4 - x^2,\\; y = 0,\\; x = \\pm 2$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: '4 - x^2', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_const', expr: '0', color: '#059669', visible: true },
      { id: 'c3', kind: 'x_const', expr: '-2', color: '#64748b', visible: true },
      { id: 'c4', kind: 'x_const', expr: '2', color: '#64748b', visible: true }
    ]
  },
  {
    id: '2d_tn24',
    badge: 'Đề TN 2024',
    title: 'Parabol & Đường thẳng',
    formulaLatex: '$y = x^2 - 2x,\\; y = x$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'x^2 - 2*x', color: '#0284c7', visible: true },
      { id: 'c2', kind: 'y_of_x', expr: 'x', color: '#e11d48', visible: true }
    ]
  },
  {
    id: '2d_tn23',
    badge: 'Đề TN 2023',
    title: 'Hàm bậc ba cắt trục $Ox$',
    formulaLatex: '$y = x^3 - 3x^2 + 2x,\\; y = 0$',
    curves: [
      { id: 'c1', kind: 'y_of_x', expr: 'x^3 - 3*x^2 + 2*x', color: '#7c3aed', visible: true },
      { id: 'c2', kind: 'y_const', expr: '0', color: '#059669', visible: true }
    ]
  }
];

const PRESETS_3D_REV: Array<{
  id: string;
  badge?: string;
  titleLatex: string;
  formulaLatex: string;
  axis: 'Ox' | 'Oy';
  outer: string;
  inner: string;
  a: string;
  b: string;
}> = [
  {
    id: 'rev_solid_ox',
    titleLatex: 'Khối đặc quanh $Ox$',
    formulaLatex: '$y = \\sqrt{x}$ trên $[0; 4]$',
    axis: 'Ox',
    outer: 'sqrt(x)',
    inner: '0',
    a: '0',
    b: '4'
  },
  {
    id: 'rev_hollow_ox',
    titleLatex: 'Khối rỗng quanh $Ox$',
    formulaLatex: '$y = \\sqrt{x}$ và $y = \\frac{x}{2}$',
    axis: 'Ox',
    outer: 'sqrt(x)',
    inner: 'x/2',
    a: '0',
    b: '4'
  },
  {
    id: 'rev_solid_oy',
    titleLatex: 'Khối đặc quanh $Oy$',
    formulaLatex: '$x = \\sqrt{4 - y}$ trên $[0; 4]$',
    axis: 'Oy',
    outer: 'sqrt(4 - y)',
    inner: '0',
    a: '0',
    b: '4'
  },
  {
    id: 'rev_hollow_oy',
    titleLatex: 'Khối rỗng quanh $Oy$',
    formulaLatex: '$x = 2$ và $x = y$',
    axis: 'Oy',
    outer: '2',
    inner: 'y',
    a: '0',
    b: '2'
  },
  {
    id: 'rev_tn26_0101',
    badge: 'Đề TN 2026 · Lần 1 (Mã 0101)',
    titleLatex: 'Hạt cườm elip khoan lỗ trụ quanh $Ox$',
    formulaLatex: '$\\frac{x^2}{1{,}5^2} + \\frac{y^2}{1^2} = 1,\\; r = 0{,}2\\text{ cm} \\; (V \\approx 5{,}91\\text{ cm}^3)$',
    axis: 'Ox',
    outer: 'sqrt(1 - 4*x^2/9)',
    inner: '0.2',
    a: '-3*sqrt(6)/5',
    b: '3*sqrt(6)/5'
  },
  {
    id: 'rev_tn26_0110',
    badge: 'Đề TN 2026 · Lần 2 (Mã 0110)',
    titleLatex: 'Khối tròn xoay elip & đường tròn quanh $Ox$',
    formulaLatex: '$x^2 + y^2 = 100,\\; \\frac{x^2}{256} + \\frac{y^2}{48} = 1 \\; (V \\approx 1743\\text{ cm}^3)$',
    axis: 'Ox',
    outer: 'sqrt(100 - x^2)',
    inner: 'sqrt(48 - 3*x^2/16)',
    a: '-8',
    b: '8'
  },
  {
    id: 'rev_tn26_l1',
    badge: 'Đề TN 2026 · Lần 1',
    titleLatex: 'Hạt cườm khoan lỗ trụ quanh $Ox$',
    formulaLatex: '$y = \\sqrt{25 - x^2},\\; y = 3\\; (R = 5, r = 3)$',
    axis: 'Ox',
    outer: 'sqrt(25 - x^2)',
    inner: '3',
    a: '-4',
    b: '4'
  },
  {
    id: 'rev_tn26_l2',
    badge: 'Đề TN 2026 · Lần 2',
    titleLatex: 'Bình gốm parabol quanh $Oy$',
    formulaLatex: '$x = \\sqrt{y + 1}$ trên $[0; 3]$',
    axis: 'Oy',
    outer: 'sqrt(y + 1)',
    inner: '0',
    a: '0',
    b: '3'
  },
  {
    id: 'rev_mh25',
    badge: 'Đề MH Bộ 2025',
    titleLatex: 'Khối cầu quanh $Ox$',
    formulaLatex: '$y = \\sqrt{4 - x^2}$ trên $[-2; 2]$',
    axis: 'Ox',
    outer: 'sqrt(4 - x^2)',
    inner: '0',
    a: '-2',
    b: '2'
  },
  {
    id: 'rev_tn25',
    badge: 'Đề TN 2025',
    titleLatex: 'Trống / Thùng gỗ quanh $Ox$',
    formulaLatex: '$y = 2 - \\frac{x^2}{8}$ trên $[-2; 2]$',
    axis: 'Ox',
    outer: '2 - x^2/8',
    inner: '0',
    a: '-2',
    b: '2'
  },
  {
    id: 'rev_tn24',
    badge: 'Đề TN 2024',
    titleLatex: 'Cốc parabol quanh $Ox$',
    formulaLatex: '$y = x^2 + 1$ trên $[0; 2]$',
    axis: 'Ox',
    outer: 'x^2 + 1',
    inner: '0',
    a: '0',
    b: '2'
  }
];

const PRESETS_3D_CS: Array<{
  id: string;
  badge: string;
  titleLatex: string;
  formulaLatex: string;
  shape: CrossSectionShape;
  expr: string;
  a: string;
  b: string;
  rectRatio?: number;
}> = [
  {
    id: 'cs_tn26_l1',
    badge: 'Đề TN 2026 · Lần 1',
    titleLatex: 'Thiết diện hình vuông',
    formulaLatex: 'Cạnh $a(x) = \\sqrt{9 - x^2}$ trên $[-3; 3]$',
    shape: 'square',
    expr: 'sqrt(9 - x^2)',
    a: '-3',
    b: '3'
  },
  {
    id: 'cs_tn26_l2',
    badge: 'Đề TN 2026 · Lần 2',
    titleLatex: 'Thiết diện tam giác đều',
    formulaLatex: 'Cạnh $a(x) = \\sqrt{x + 2}$ trên $[0; 4]$',
    shape: 'equilateral_triangle',
    expr: 'sqrt(x + 2)',
    a: '0',
    b: '4'
  },
  {
    id: 'cs_mh25',
    badge: 'Đề MH Bộ 2025',
    titleLatex: 'Thiết diện tam giác đều',
    formulaLatex: 'Cạnh $a(x) = \\sqrt{4 - x^2}$ trên $[-2; 2]$',
    shape: 'equilateral_triangle',
    expr: 'sqrt(4 - x^2)',
    a: '-2',
    b: '2'
  },
  {
    id: 'cs_tn25',
    badge: 'Đề TN 2025',
    titleLatex: 'Thiết diện hình vuông',
    formulaLatex: 'Cạnh $a(x) = \\sqrt{x + 1}$ trên $[0; 3]$',
    shape: 'square',
    expr: 'sqrt(x + 1)',
    a: '0',
    b: '3'
  },
  {
    id: 'cs_tn24',
    badge: 'Đề TN 2024',
    titleLatex: 'Mái vòm nửa hình tròn',
    formulaLatex: 'Đường kính $d(x) = 4 - x^2$ trên $[-2; 2]$',
    shape: 'semicircle',
    expr: '4 - x^2',
    a: '-2',
    b: '2'
  }
];

// ============================================================================
// THREE.JS SOFTWARE GL PROBE & HELPERS
// ============================================================================

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse(child => {
    const anyChild = child as any;
    if (anyChild.geometry && typeof anyChild.geometry.dispose === 'function') {
      anyChild.geometry.dispose();
    }
    if (anyChild.material) {
      const mats = Array.isArray(anyChild.material) ? anyChild.material : [anyChild.material];
      mats.forEach((m: any) => {
        if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
        if (typeof m.dispose === 'function') m.dispose();
      });
    }
  });
}

function createAxisLabelSprite(text: string, colorHex: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 96, 96);
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillStyle = colorHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 48, 48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.75, 0.75, 1);
  return sprite;
}

/**
 * Build a custom BufferGeometry surface of revolution around either Ox or Oy,
 * supporting arbitrary sweep angle [0..2π] and double-sided shading.
 */
function buildRevolutionSurfaceGeometry(
  axis: 'Ox' | 'Oy',
  rFn: (u: number) => number,
  uMin: number,
  uMax: number,
  sweepRad: number,
  uSegs = 64,
  thetaSegs = 48
): THREE.BufferGeometry {
  const actualThetaSegs = Math.max(4, Math.round((thetaSegs * Math.max(sweepRad, 0.05)) / (Math.PI * 2)));
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = uMin + (i / uSegs) * (uMax - uMin);
    const rRaw = rFn(u);
    const r = Number.isFinite(rRaw) ? Math.max(0, Math.abs(rRaw)) : 0;
    for (let j = 0; j <= actualThetaSegs; j++) {
      const th = (j / actualThetaSegs) * sweepRad;
      const c = Math.cos(th);
      const s = Math.sin(th);
      if (axis === 'Ox') {
        // Revolve (u, r, 0) around X-axis: x = u, y = r cos(th), z = r sin(th)
        positions.push(u, r * c, r * s);
      } else {
        // Revolve (r, u, 0) around Y-axis: x = r cos(th), y = u, z = r sin(th)
        positions.push(r * c, u, r * s);
      }
    }
  }

  const stride = actualThetaSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < actualThetaSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build annular end cap at u = uConst between rInner and rOuter over [0, sweepRad].
 */
function buildAnnularCapGeometry(
  axis: 'Ox' | 'Oy',
  uConst: number,
  rInner: number,
  rOuter: number,
  sweepRad: number,
  thetaSegs = 48
): THREE.BufferGeometry {
  const segs = Math.max(4, Math.round((thetaSegs * Math.max(sweepRad, 0.05)) / (Math.PI * 2)));
  const positions: number[] = [];
  const indices: number[] = [];
  const r0 = Math.min(Math.abs(rInner), Math.abs(rOuter));
  const r1 = Math.max(Math.abs(rInner), Math.abs(rOuter));

  for (let j = 0; j <= segs; j++) {
    const th = (j / segs) * sweepRad;
    const c = Math.cos(th);
    const s = Math.sin(th);
    if (axis === 'Ox') {
      positions.push(uConst, r0 * c, r0 * s);
      positions.push(uConst, r1 * c, r1 * s);
    } else {
      positions.push(r0 * c, uConst, r0 * s);
      positions.push(r1 * c, uConst, r1 * s);
    }
  }
  for (let j = 0; j < segs; j++) {
    const a = j * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d);
    indices.push(a, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build flat meridian profile slice at angle theta showing the 2D generating region.
 */
function buildMeridianSliceGeometry(
  axis: 'Ox' | 'Oy',
  fOuter: (u: number) => number,
  fInner: (u: number) => number,
  uMin: number,
  uMax: number,
  thetaRad: number,
  uSegs = 60
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const c = Math.cos(thetaRad);
  const s = Math.sin(thetaRad);

  for (let i = 0; i <= uSegs; i++) {
    const u = uMin + (i / uSegs) * (uMax - uMin);
    const rA = Number.isFinite(fInner(u)) ? Math.abs(fInner(u)) : 0;
    const rB = Number.isFinite(fOuter(u)) ? Math.abs(fOuter(u)) : 0;
    const rLo = Math.min(rA, rB);
    const rHi = Math.max(rA, rB);
    if (axis === 'Ox') {
      positions.push(u, rLo * c, rLo * s);
      positions.push(u, rHi * c, rHi * s);
    } else {
      positions.push(rLo * c, u, rLo * s);
      positions.push(rHi * c, u, rHi * s);
    }
  }
  for (let i = 0; i < uSegs; i++) {
    const a = i * 2;
    const b = a + 1;
    const d = a + 2;
    const e = a + 3;
    indices.push(a, b, e);
    indices.push(a, e, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a 2D polygon cross-section perimeter in YZ plane at x = xPos for Cross-Section S(x) mode.
 */
function getCrossSectionContourYZ(
  shape: CrossSectionShape,
  sizeParam: number,
  rectRatio = 0.6
): Array<[number, number]> {
  const a = Math.max(0.02, Math.abs(sizeParam));
  if (shape === 'square' || shape === 'custom') {
    const side = shape === 'custom' ? Math.sqrt(a) : a;
    const h = side / 2;
    return [
      [0, -h],
      [0, h],
      [side, h],
      [side, -h]
    ];
  }
  if (shape === 'rectangle') {
    const w = a;
    const h = a * rectRatio;
    return [
      [0, -w / 2],
      [0, w / 2],
      [h, w / 2],
      [h, -w / 2]
    ];
  }
  if (shape === 'equilateral_triangle') {
    const h = (a * Math.sqrt(3)) / 2;
    return [
      [0, -a / 2],
      [0, a / 2],
      [h, 0]
    ];
  }
  if (shape === 'circle') {
    const r = a / 2;
    const pts: Array<[number, number]> = [];
    const segs = 28;
    for (let k = 0; k < segs; k++) {
      const th = (k / segs) * Math.PI * 2;
      pts.push([r + r * Math.sin(th), r * Math.cos(th)]);
    }
    return pts;
  }
  // semicircle
  const r = a / 2;
  const pts: Array<[number, number]> = [];
  const segs = 20;
  for (let k = 0; k <= segs; k++) {
    const th = (k / segs) * Math.PI;
    pts.push([r * Math.sin(th), r * Math.cos(th)]);
  }
  return pts;
}

function buildLoftedCrossSectionGeometry(
  shape: CrossSectionShape,
  paramFn: (x: number) => number,
  xMin: number,
  xMax: number,
  rectRatio = 0.6,
  xSegs = 48
): THREE.BufferGeometry {
  const sampleContour = getCrossSectionContourYZ(shape, 1, rectRatio);
  const ringLen = sampleContour.length;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= xSegs; i++) {
    const x = xMin + (i / xSegs) * (xMax - xMin);
    const val = paramFn(x);
    const contour = getCrossSectionContourYZ(shape, Number.isFinite(val) ? val : 0.02, rectRatio);
    for (let j = 0; j < ringLen; j++) {
      const [y, z] = contour[j];
      positions.push(x, y, z);
    }
  }

  for (let i = 0; i < xSegs; i++) {
    for (let j = 0; j < ringLen; j++) {
      const nextJ = (j + 1) % ringLen;
      const a = i * ringLen + j;
      const b = i * ringLen + nextJ;
      const c = (i + 1) * ringLen + nextJ;
      const d = (i + 1) * ringLen + j;
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const TeacherGeometryLab3D: React.FC<TeacherGeometryLab3DProps> = ({ onContextChange }) => {
  const [labMode, setLabMode] = useState<LabMode>('area_2d');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // ---------- MODE 1: 2D MULTI-CURVE AREA ----------
  const [curves, setCurves] = useState<Curve2D[]>(PRESETS_2D[0].curves);
  const [fillStyle2D, setFillStyle2D] = useState<'hatch' | 'color'>('hatch');
  const [pngTransparent, setPngTransparent] = useState<boolean>(false);
  const [view2D, setView2D] = useState<{ zoom: number; panX: number; panY: number }>({
    zoom: 1,
    panX: 0,
    panY: 0
  });
  const [isDragging2D, setIsDragging2D] = useState<boolean>(false);
  const canvas2DRef = useRef<HTMLCanvasElement>(null);
  const canvas2DWrapRef = useRef<HTMLDivElement>(null);
  const drag2DRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    spanX: number;
    spanY: number;
    plotW: number;
    plotH: number;
  } | null>(null);
  const pinch2DRef = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    initialDist: number;
    initialZoom: number;
  }>({
    pointers: new Map(),
    initialDist: 0,
    initialZoom: 1
  });

  // ---------- MODE 2: 3D SOLID OF REVOLUTION ----------
  const [revAxis, setRevAxis] = useState<'Ox' | 'Oy'>('Ox');
  const [revOuterExpr, setRevOuterExpr] = useState<string>('sqrt(x)');
  const [revInnerExpr, setRevInnerExpr] = useState<string>('x/2');
  const [revAStr, setRevAStr] = useState<string>('0');
  const [revBStr, setRevBStr] = useState<string>('4');
  const [sweepDeg, setSweepDeg] = useState<number>(360);
  const [isPlayingSweep, setIsPlayingSweep] = useState<boolean>(false);
  const [display3DStyle, setDisplay3DStyle] = useState<DisplayStyle3D>('solid');

  // ---------- MODE 3: 3D CROSS-SECTION S(x) ----------
  const [csShape, setCsShape] = useState<CrossSectionShape>('equilateral_triangle');
  const [csExpr, setCsExpr] = useState<string>('sqrt(4 - x^2)');
  const [csAStr, setCsAStr] = useState<string>('-2');
  const [csBStr, setCsBStr] = useState<string>('2');
  const [csSliceRatio, setCsSliceRatio] = useState<number>(0.45);
  const [csRectRatio, setCsRectRatio] = useState<number>(0.6);

  // AI Explanation state
  const [aiSolution, setAiSolution] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Three.js Refs (stable single mount lifecycle)
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const threeMountRef = useRef<HTMLDivElement>(null);
  const threeStateRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    dynamicGroup: THREE.Group;
    envTex: THREE.Texture | null;
    isSoftwareGl: boolean;
    requestRender: () => void;
    dispose: () => void;
  } | null>(null);

  // ---------- CALCULATIONS ----------
  const area2DAnalysis = useMemo(() => analyze2DRegion(curves, -16, 16), [curves]);

  const revA = useMemo(() => {
    const v = evalNumericScalar(revAStr);
    return Number.isFinite(v) ? v : 0;
  }, [revAStr]);
  const revB = useMemo(() => {
    const v = evalNumericScalar(revBStr);
    return Number.isFinite(v) ? v : 4;
  }, [revBStr]);

  const revVolume = useMemo(
    () => computeRevolutionVolume(revAxis, revOuterExpr, revInnerExpr, revA, revB),
    [revAxis, revOuterExpr, revInnerExpr, revA, revB]
  );

  const csA = useMemo(() => {
    const v = evalNumericScalar(csAStr);
    return Number.isFinite(v) ? v : -2;
  }, [csAStr]);
  const csB = useMemo(() => {
    const v = evalNumericScalar(csBStr);
    return Number.isFinite(v) ? v : 2;
  }, [csBStr]);

  const csVolume = useMemo(
    () => computeCrossSectionVolume(csShape, csExpr, csA, csB, csRectRatio),
    [csShape, csExpr, csA, csB, csRectRatio]
  );

  const csCurrentX = useMemo(() => csA + csSliceRatio * (csB - csA), [csA, csB, csSliceRatio]);
  const csCurrentArea = useMemo(() => {
    const { sExpr } = buildCrossSectionAreaExpr(csShape, csExpr, csRectRatio);
    const fn = compileNumericFn(sExpr, 'x');
    if (!fn) return 0;
    const val = fn(csCurrentX);
    return Number.isFinite(val) ? Math.max(0, val) : 0;
  }, [csShape, csExpr, csRectRatio, csCurrentX]);

  // Share current context with Tab 4
  useEffect(() => {
    if (!onContextChange) return;
    if (labMode === 'area_2d' && area2DAnalysis.ok) {
      onContextChange({
        sourceTab: 'geometry',
        summaryTitle: 'Diện tích hình phẳng 2D (Bài 13)',
        expression: curves.filter(c => c.visible).map(c => c.expr).join(' ; '),
        latexSummary: `$${area2DAnalysis.formulaLatex} = ${area2DAnalysis.totalAreaExactLatex}$`,
        numericResult: formatNumberVN(area2DAnalysis.totalAreaNumeric, 4)
      });
    } else if (labMode === 'revolve_3d' && revVolume.ok) {
      onContextChange({
        sourceTab: 'geometry',
        summaryTitle: `Thể tích khối tròn xoay quanh ${revAxis}`,
        expression: `${revOuterExpr}${revVolume.isHollow ? ` ; ${revInnerExpr}` : ''}`,
        latexSummary: `$${revVolume.formulaLatex} = ${revVolume.exactLatex}$`,
        numericResult: formatNumberVN(revVolume.numericValue, 4)
      });
    } else if (labMode === 'cross_section_3d' && csVolume.ok) {
      onContextChange({
        sourceTab: 'geometry',
        summaryTitle: 'Thể tích vật thể theo diện tích mặt cắt $S(x)$',
        expression: csExpr,
        latexSummary: `$${csVolume.formulaLatex} = ${csVolume.exactLatex}$`,
        numericResult: formatNumberVN(csVolume.numericValue, 4)
      });
    }
  }, [labMode, area2DAnalysis, revVolume, csVolume, curves, revAxis, revOuterExpr, revInnerExpr, csExpr, onContextChange]);

  // Compute smart auto-fit base bounds from intersections AND sampled curve extrema inside sub-intervals
  const baseBounds2D = useMemo(() => {
    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    const includePoint = (x: number, y: number) => {
      if (Number.isFinite(x) && Math.abs(x) < 1e4) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
      if (Number.isFinite(y) && Math.abs(y) < 1e4) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    };

    if (area2DAnalysis.ok && area2DAnalysis.intersections.length > 0) {
      includePoint(0, 0);
      area2DAnalysis.intersections.forEach(p => includePoint(p.x, p.y));

      // Also sample upper & lower boundaries of every enclosed sub-interval so peaks/valleys (e.g. y = 4 - x^2 at x = 0) never clip!
      area2DAnalysis.subIntervals.forEach(sub => {
        const fUp = compileNumericFn(sub.upperExpr, area2DAnalysis.variable);
        const fLo = compileNumericFn(sub.lowerExpr, area2DAnalysis.variable);
        const samples = 48;
        for (let s = 0; s <= samples; s++) {
          const v = sub.from + (s / samples) * (sub.to - sub.from);
          if (fUp) {
            const u = fUp(v);
            if (area2DAnalysis.variable === 'x') includePoint(v, u);
            else includePoint(u, v);
          }
          if (fLo) {
            const u = fLo(v);
            if (area2DAnalysis.variable === 'x') includePoint(v, u);
            else includePoint(u, v);
          }
        }
      });
    }

    if (!Number.isFinite(minX) || !Number.isFinite(maxX) || !Number.isFinite(minY) || !Number.isFinite(maxY)) {
      return { xMin: -4, xMax: 6, yMin: -3, yMax: 10 };
    }

    const spanX = Math.max(maxX - minX, 3);
    const spanY = Math.max(maxY - minY, 3);
    return {
      xMin: minX - spanX * 0.28,
      xMax: maxX + spanX * 0.28,
      yMin: minY - spanY * 0.24,
      yMax: maxY + spanY * 0.26
    };
  }, [area2DAnalysis]);

  // Auto-fit view whenever the user changes curves or selects a preset
  const curvesSignature = useMemo(
    () => curves.map(c => `${c.kind}:${c.expr}:${c.visible}`).join('|'),
    [curves]
  );
  useEffect(() => {
    setView2D({ zoom: 1, panX: 0, panY: 0 });
  }, [curvesSignature]);

  const effectiveBounds2D = useMemo(() => {
    const cx = (baseBounds2D.xMin + baseBounds2D.xMax) / 2 + view2D.panX;
    const cy = (baseBounds2D.yMin + baseBounds2D.yMax) / 2 + view2D.panY;
    const halfW = (baseBounds2D.xMax - baseBounds2D.xMin) / (2 * view2D.zoom);
    const halfH = (baseBounds2D.yMax - baseBounds2D.yMin) / (2 * view2D.zoom);
    return {
      xMin: cx - halfW,
      xMax: cx + halfW,
      yMin: cy - halfH,
      yMax: cy + halfH
    };
  }, [baseBounds2D, view2D]);

  const clampZoom2D = (z: number) => Math.min(12, Math.max(0.2, z));

  const handleZoom2D = useCallback((factor: number) => {
    setView2D(prev => ({ ...prev, zoom: clampZoom2D(prev.zoom * factor) }));
  }, []);

  const handleSetZoom2D = useCallback((nextZoom: number) => {
    setView2D(prev => ({ ...prev, zoom: clampZoom2D(nextZoom) }));
  }, []);

  const handleResetView2D = useCallback(() => {
    setView2D({ zoom: 1, panX: 0, panY: 0 });
  }, []);

  // ---------- DRAW 2D CANVAS (WITH EXAM HATCHING, ZOOM/PAN & INTERSECTION LABELS) ----------
  const render2DCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement, transparentBg: boolean) => {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = targetCanvas.clientWidth || 720;
      const cssH = targetCanvas.clientHeight || 460;
      targetCanvas.width = Math.round(cssW * dpr);
      targetCanvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (transparentBg) {
        ctx.clearRect(0, 0, cssW, cssH);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cssW, cssH);
      }

      const { xMin, xMax, yMin, yMax } = effectiveBounds2D;

      const pad = { left: 46, right: 26, top: 26, bottom: 38 };
      const plotW = cssW - pad.left - pad.right;
      const plotH = cssH - pad.top - pad.bottom;

      const toPxX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
      const toPxY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

      const niceGridStep = (span: number, targetTicks: number) => {
        const raw = Math.max(span / targetTicks, 1e-4);
        const exp = Math.floor(Math.log10(raw));
        const base = Math.pow(10, exp);
        const norm = raw / base;
        if (norm <= 1.2) return base;
        if (norm <= 2.5) return 2 * base;
        if (norm <= 6) return 5 * base;
        return 10 * base;
      };

      // Grid lines
      ctx.strokeStyle = transparentBg ? 'rgba(148,163,184,0.28)' : '#f1f5f9';
      ctx.lineWidth = 1;
      const stepX = niceGridStep(xMax - xMin, 8);
      const stepY = niceGridStep(yMax - yMin, 6);

      const startGx = Math.ceil(xMin / stepX) * stepX;
      for (let gx = startGx, guard = 0; gx <= xMax + stepX * 0.01 && guard < 60; gx += stepX, guard++) {
        const px = toPxX(gx);
        ctx.beginPath();
        ctx.moveTo(px, pad.top);
        ctx.lineTo(px, cssH - pad.bottom);
        ctx.stroke();
      }
      const startGy = Math.ceil(yMin / stepY) * stepY;
      for (let gy = startGy, guard = 0; gy <= yMax + stepY * 0.01 && guard < 60; gy += stepY, guard++) {
        const py = toPxY(gy);
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(cssW - pad.right, py);
        ctx.stroke();
      }

      // Clip inside plot area for shaded region and curves
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left, pad.top, plotW, plotH);
      ctx.clip();

      // Create exam-style diagonal hatching pattern
      const createHatchPattern = (strokeColor: string, bgTint: string, reverse = false) => {
        const pCanvas = document.createElement('canvas');
        pCanvas.width = 10;
        pCanvas.height = 10;
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          pCtx.fillStyle = bgTint;
          pCtx.fillRect(0, 0, 10, 10);
          pCtx.strokeStyle = strokeColor;
          pCtx.lineWidth = 1.15;
          pCtx.beginPath();
          if (!reverse) {
            pCtx.moveTo(-2, 10);
            pCtx.lineTo(10, -2);
            pCtx.moveTo(0, 12);
            pCtx.lineTo(12, 0);
          } else {
            pCtx.moveTo(-2, 0);
            pCtx.lineTo(10, 12);
            pCtx.moveTo(0, -2);
            pCtx.lineTo(12, 10);
          }
          pCtx.stroke();
        }
        return ctx.createPattern(pCanvas, 'repeat');
      };

      // Shade each enclosed sub-interval cleanly
      if (area2DAnalysis.ok) {
        const subColors = [
          { fill: 'rgba(14, 165, 233, 0.22)', hatch: '#0284c7', tint: 'rgba(14, 165, 233, 0.08)' },
          { fill: 'rgba(244, 63, 94, 0.20)', hatch: '#e11d48', tint: 'rgba(244, 63, 94, 0.08)' },
          { fill: 'rgba(16, 185, 129, 0.22)', hatch: '#059669', tint: 'rgba(16, 185, 129, 0.08)' }
        ];
        area2DAnalysis.subIntervals.forEach((sub, idx) => {
          const fUp = compileNumericFn(sub.upperExpr, area2DAnalysis.variable);
          const fLo = compileNumericFn(sub.lowerExpr, area2DAnalysis.variable);
          if (!fUp || !fLo) return;

          const steps = 80;
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const v = sub.from + (s / steps) * (sub.to - sub.from);
            const u = fUp(v);
            if (!Number.isFinite(u)) continue;
            const px = area2DAnalysis.variable === 'x' ? toPxX(v) : toPxX(u);
            const py = area2DAnalysis.variable === 'x' ? toPxY(u) : toPxY(v);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          for (let s = steps; s >= 0; s--) {
            const v = sub.from + (s / steps) * (sub.to - sub.from);
            const u = fLo(v);
            if (!Number.isFinite(u)) continue;
            const px = area2DAnalysis.variable === 'x' ? toPxX(v) : toPxX(u);
            const py = area2DAnalysis.variable === 'x' ? toPxY(u) : toPxY(v);
            ctx.lineTo(px, py);
          }
          ctx.closePath();

          const styleObj = subColors[idx % subColors.length];
          if (fillStyle2D === 'hatch') {
            const pat = createHatchPattern(styleObj.hatch, styleObj.tint, idx % 2 === 1);
            ctx.fillStyle = pat || styleObj.fill;
          } else {
            ctx.fillStyle = styleObj.fill;
          }
          ctx.fill();
        });
      }

      // Draw all visible curves
      curves
        .filter(c => c.visible && c.expr.trim())
        .forEach(c => {
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 2.4;
          if (c.kind === 'x_const') {
            const xv = parseFloat(c.expr.replace(',', '.'));
            if (!Number.isFinite(xv)) return;
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(toPxX(xv), pad.top);
            ctx.lineTo(toPxX(xv), cssH - pad.bottom);
            ctx.stroke();
            ctx.restore();
            return;
          }
          if (c.kind === 'y_const') {
            const yv = parseFloat(c.expr.replace(',', '.'));
            if (!Number.isFinite(yv)) return;
            ctx.beginPath();
            ctx.moveTo(pad.left, toPxY(yv));
            ctx.lineTo(cssW - pad.right, toPxY(yv));
            ctx.stroke();
            return;
          }
          if (c.kind === 'y_of_x') {
            const fn = compileNumericFn(c.expr, 'x');
            if (!fn) return;
            ctx.beginPath();
            let penDown = false;
            const samples = 300;
            for (let i = 0; i <= samples; i++) {
              const x = xMin + (i / samples) * (xMax - xMin);
              const y = fn(x);
              if (!Number.isFinite(y) || Math.abs(y) > (yMax - yMin) * 10) {
                penDown = false;
                continue;
              }
              const px = toPxX(x);
              const py = toPxY(y);
              if (!penDown) {
                ctx.moveTo(px, py);
                penDown = true;
              } else {
                ctx.lineTo(px, py);
              }
            }
            ctx.stroke();
            return;
          }
          if (c.kind === 'x_of_y') {
            const fn = compileNumericFn(c.expr, 'y');
            if (!fn) return;
            ctx.beginPath();
            let penDown = false;
            const samples = 300;
            for (let i = 0; i <= samples; i++) {
              const y = yMin + (i / samples) * (yMax - yMin);
              const x = fn(y);
              if (!Number.isFinite(x) || Math.abs(x) > (xMax - xMin) * 10) {
                penDown = false;
                continue;
              }
              const px = toPxX(x);
              const py = toPxY(y);
              if (!penDown) {
                ctx.moveTo(px, py);
                penDown = true;
              } else {
                ctx.lineTo(px, py);
              }
            }
            ctx.stroke();
          }
        });

      ctx.restore();

      // Coordinate Axes with Arrows
      const axY = toPxY(0);
      const axX = toPxX(0);
      ctx.strokeStyle = '#0f172a';
      ctx.fillStyle = '#0f172a';
      ctx.lineWidth = 1.6;

      if (axY >= pad.top && axY <= cssH - pad.bottom) {
        ctx.beginPath();
        ctx.moveTo(pad.left, axY);
        ctx.lineTo(cssW - pad.right, axY);
        ctx.stroke();
        // X arrow
        ctx.beginPath();
        ctx.moveTo(cssW - pad.right, axY);
        ctx.lineTo(cssW - pad.right - 8, axY - 4);
        ctx.lineTo(cssW - pad.right - 8, axY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.font = 'italic bold 13px Georgia, serif';
        ctx.fillText('x', cssW - pad.right - 4, axY + 16);
      }

      if (axX >= pad.left && axX <= cssW - pad.right) {
        ctx.beginPath();
        ctx.moveTo(axX, cssH - pad.bottom);
        ctx.lineTo(axX, pad.top);
        ctx.stroke();
        // Y arrow
        ctx.beginPath();
        ctx.moveTo(axX, pad.top);
        ctx.lineTo(axX - 4, pad.top + 8);
        ctx.lineTo(axX + 4, pad.top + 8);
        ctx.closePath();
        ctx.fill();
        ctx.font = 'italic bold 13px Georgia, serif';
        ctx.fillText('y', axX + 10, pad.top + 10);
      }

      // Origin O
      if (axX >= pad.left && axX <= cssW - pad.right && axY >= pad.top && axY <= cssH - pad.bottom) {
        ctx.font = 'italic 12px Georgia, serif';
        ctx.fillText('O', axX - 14, axY + 14);
      }

      // Axis ticks
      ctx.fillStyle = '#475569';
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      const decX = stepX >= 1 ? 0 : stepX >= 0.1 ? 1 : 2;
      const decY = stepY >= 1 ? 0 : stepY >= 0.1 ? 1 : 2;
      for (let gx = startGx, guard = 0; gx <= xMax + stepX * 0.01 && guard < 60; gx += stepX, guard++) {
        if (Math.abs(gx) < stepX * 1e-4) continue;
        ctx.fillText(formatNumberVN(gx, decX), toPxX(gx), cssH - pad.bottom + 16);
      }
      ctx.textAlign = 'right';
      for (let gy = startGy, guard = 0; gy <= yMax + stepY * 0.01 && guard < 60; gy += stepY, guard++) {
        if (Math.abs(gy) < stepY * 1e-4) continue;
        ctx.fillText(formatNumberVN(gy, decY), pad.left - 8, toPxY(gy) + 4);
      }

      // Draw Intersection Points A, B, C... with dashed projections
      if (area2DAnalysis.ok) {
        area2DAnalysis.intersections.forEach(pt => {
          const px = toPxX(pt.x);
          const py = toPxY(pt.y);
          if (px < pad.left - 4 || px > cssW - pad.right + 4 || py < pad.top - 4 || py > cssH - pad.bottom + 4) return;

          // Dashed projection lines to axes
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.5)';
          ctx.lineWidth = 1;
          if (axY >= pad.top && axY <= cssH - pad.bottom) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px, axY);
            ctx.stroke();
          }
          if (axX >= pad.left && axX <= cssW - pad.right) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(axX, py);
            ctx.stroke();
          }
          ctx.restore();

          // Point dot
          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();

          // Label A(x; y)
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(
            `${pt.label}(${formatNumberVN(pt.x, 2)}; ${formatNumberVN(pt.y, 2)})`,
            px + 8,
            py - 8
          );
        });
      }
    },
    [curves, area2DAnalysis, fillStyle2D, effectiveBounds2D]
  );

  useEffect(() => {
    if (labMode !== 'area_2d' || !canvas2DRef.current) return;
    render2DCanvas(canvas2DRef.current, false);
  }, [labMode, render2DCanvas, isFullscreen]);

  // Re-render 2D canvas smoothly when container resizes
  useEffect(() => {
    if (labMode !== 'area_2d') return;
    const wrapEl = canvas2DWrapRef.current;
    if (!wrapEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (canvas2DRef.current) {
        render2DCanvas(canvas2DRef.current, false);
      }
    });
    ro.observe(wrapEl);
    return () => ro.disconnect();
  }, [labMode, render2DCanvas]);

  // Non-passive mouse wheel zoom on 2D canvas (zooms around mouse cursor without scrolling page)
  useEffect(() => {
    if (labMode !== 'area_2d') return;
    const canvas = canvas2DRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const pad = { left: 46, right: 26, top: 26, bottom: 38 };
      const plotW = Math.max(1, rect.width - pad.left - pad.right);
      const plotH = Math.max(1, rect.height - pad.top - pad.bottom);
      const relX = Math.min(1, Math.max(0, (e.clientX - rect.left - pad.left) / plotW));
      const relY = Math.min(1, Math.max(0, (e.clientY - rect.top - pad.top) / plotH));
      const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15;

      setView2D(prev => {
        const nextZoom = clampZoom2D(prev.zoom * zoomFactor);
        const baseW = baseBounds2D.xMax - baseBounds2D.xMin;
        const baseH = baseBounds2D.yMax - baseBounds2D.yMin;
        const oldSpanX = baseW / prev.zoom;
        const oldSpanY = baseH / prev.zoom;
        const newSpanX = baseW / nextZoom;
        const newSpanY = baseH / nextZoom;
        // Keep the math coordinate under the cursor stationary while zooming
        const deltaPanX = (relX - 0.5) * (oldSpanX - newSpanX);
        const deltaPanY = (0.5 - relY) * (oldSpanY - newSpanY);
        return {
          zoom: nextZoom,
          panX: prev.panX + deltaPanX,
          panY: prev.panY + deltaPanY
        };
      });
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [labMode, baseBounds2D]);

  // Pointer drag (pan) + 2-finger pinch-to-zoom handlers for 2D canvas
  const handle2DPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvas2DRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    pinch2DRef.current.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinch2DRef.current.pointers.size === 2) {
      const pts = Array.from(pinch2DRef.current.pointers.values());
      pinch2DRef.current.initialDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinch2DRef.current.initialZoom = view2D.zoom;
      drag2DRef.current = null;
      setIsDragging2D(false);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const plotW = Math.max(1, rect.width - 72);
    const plotH = Math.max(1, rect.height - 64);
    drag2DRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: view2D.panX,
      origPanY: view2D.panY,
      spanX: effectiveBounds2D.xMax - effectiveBounds2D.xMin,
      spanY: effectiveBounds2D.yMax - effectiveBounds2D.yMin,
      plotW,
      plotH
    };
    setIsDragging2D(true);
  };

  const handle2DPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pinch2DRef.current.pointers.has(e.pointerId)) {
      pinch2DRef.current.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pinch2DRef.current.pointers.size === 2 && pinch2DRef.current.initialDist > 10) {
      const pts = Array.from(pinch2DRef.current.pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / pinch2DRef.current.initialDist;
      setView2D(prev => ({ ...prev, zoom: clampZoom2D(pinch2DRef.current.initialZoom * ratio) }));
      return;
    }
    const d = drag2DRef.current;
    if (!d || !d.active) return;
    const dxPx = e.clientX - d.startX;
    const dyPx = e.clientY - d.startY;
    setView2D(prev => ({
      ...prev,
      panX: d.origPanX - (dxPx / d.plotW) * d.spanX,
      panY: d.origPanY + (dyPx / d.plotH) * d.spanY
    }));
  };

  const handle2DPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pinch2DRef.current.pointers.delete(e.pointerId);
    if (pinch2DRef.current.pointers.size < 2) {
      pinch2DRef.current.initialDist = 0;
    }
    if (drag2DRef.current) {
      drag2DRef.current.active = false;
      drag2DRef.current = null;
    }
    setIsDragging2D(false);
  };

  // Export crisp PNG (white or transparent background, zero toolbars)
  const handleExportPng = () => {
    const offscreen = document.createElement('canvas');
    offscreen.style.width = '1200px';
    offscreen.style.height = '760px';
    Object.defineProperty(offscreen, 'clientWidth', { value: 1200 });
    Object.defineProperty(offscreen, 'clientHeight', { value: 760 });
    render2DCanvas(offscreen, pngTransparent);
    const dataUrl = offscreen.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `hinh-phang-tich-phan-${pngTransparent ? 'trong-suot' : 'nen-trang'}.png`;
    a.click();
  };

  // ---------- THREE.JS LIFECYCLE (MOUNT ONCE WHEN IN 3D MODE, FULL CLEANUP ON UNMOUNT) ----------
  const is3DMode = labMode === 'revolve_3d' || labMode === 'cross_section_3d';

  useEffect(() => {
    if (!is3DMode) return;
    const mountEl = threeMountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mountEl.clientWidth || 700;
    const height = mountEl.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(6.5, 5.2, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    // Studio Environment Reflection (RoomEnvironment)
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch {
      envTex = null;
    }

    // Warm Key + Cool Hemisphere + Rim lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(8, 12, 9);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-8, -4, -7);
    scene.add(rimLight);

    // Coordinate grid & axes (Ox, Oy, Oz)
    const grid = new THREE.GridHelper(14, 14, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = -0.01;
    scene.add(grid);

    const axesGroup = new THREE.Group();
    const addAxisArrow = (dir: THREE.Vector3, color: number, label: string) => {
      const arrow = new THREE.ArrowHelper(dir, new THREE.Vector3(0, 0, 0), 5.6, color, 0.35, 0.18);
      axesGroup.add(arrow);
      const negLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), dir.clone().multiplyScalar(-3.5)]),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.35 })
      );
      axesGroup.add(negLine);
      const sp = createAxisLabelSprite(label, `#${color.toString(16).padStart(6, '0')}`);
      sp.position.copy(dir.clone().multiplyScalar(6.1));
      axesGroup.add(sp);
    };
    addAxisArrow(new THREE.Vector3(1, 0, 0), 0xdc2626, 'x');
    addAxisArrow(new THREE.Vector3(0, 1, 0), 0x059669, 'y');
    addAxisArrow(new THREE.Vector3(0, 0, 1), 0x2563eb, 'z');
    scene.add(axesGroup);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(1.5, 1.0, 0);
    controls.update();

    // Coalesced on-demand renderer with Software-WebGL fence pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 60);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 70);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const handleResize = () => {
      if (disposed || !mountEl) return;
      const w = mountEl.clientWidth || 700;
      const h = mountEl.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(mountEl);

    const disposeAll = () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposeObject3D(dynamicGroup);
      disposeObject3D(axesGroup);
      disposeObject3D(grid);
      if (envTex) envTex.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if already lost
      }
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };

    threeStateRef.current = {
      renderer,
      scene,
      camera,
      controls,
      dynamicGroup,
      envTex,
      isSoftwareGl,
      requestRender,
      dispose: disposeAll
    };

    requestRender();

    return () => {
      disposeAll();
      threeStateRef.current = null;
    };
  }, [is3DMode]);

  // ---------- REBUILD 3D GEOMETRY ON PARAMETER CHANGES ----------
  useEffect(() => {
    const st = threeStateRef.current;
    if (!st || !is3DMode) return;

    const { dynamicGroup, requestRender } = st;
    // Dispose previous meshes before rebuilding
    while (dynamicGroup.children.length > 0) {
      const child = dynamicGroup.children[0];
      dynamicGroup.remove(child);
      disposeObject3D(child);
    }

    if (labMode === 'revolve_3d') {
      const variable = revAxis === 'Ox' ? 'x' : 'y';
      const fOuter = compileNumericFn(revOuterExpr, variable);
      const fInner = compileNumericFn(revInnerExpr || '0', variable);
      const uMin = Math.min(revA, revB);
      const uMax = Math.max(revA, revB);
      const sweepRad = THREE.MathUtils.degToRad(Math.max(5, Math.min(360, sweepDeg)));

      if (fOuter && fInner && uMax - uMin > 1e-4) {
        const outerFn = (u: number) => {
          const a = Math.abs(fOuter(u));
          const b = Math.abs(fInner(u));
          return Math.max(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
        };
        const innerFn = (u: number) => {
          const a = Math.abs(fOuter(u));
          const b = Math.abs(fInner(u));
          return Math.min(Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 0);
        };
        const hasHollow = normalizeMathExpr(revInnerExpr || '0', variable) !== '0';

        // Materials tailored to Solid / X-Ray / Cross-Section display modes
        const outerMat =
          display3DStyle === 'solid'
            ? new THREE.MeshPhysicalMaterial({
                color: 0x0284c7,
                roughness: 0.28,
                metalness: 0.12,
                clearcoat: 0.45,
                side: THREE.DoubleSide
              })
            : display3DStyle === 'xray'
            ? new THREE.MeshPhysicalMaterial({
                color: 0x0ea5e9,
                roughness: 0.2,
                metalness: 0.05,
                transparent: true,
                opacity: 0.34,
                depthWrite: false,
                side: THREE.DoubleSide
              })
            : new THREE.MeshBasicMaterial({
                color: 0x0284c7,
                wireframe: true,
                transparent: true,
                opacity: 0.38
              });

        const innerMat =
          display3DStyle === 'solid'
            ? new THREE.MeshPhysicalMaterial({
                color: 0xe11d48,
                roughness: 0.45,
                metalness: 0.08,
                side: THREE.DoubleSide
              })
            : new THREE.MeshPhysicalMaterial({
                color: 0xf43f5e,
                roughness: 0.3,
                transparent: true,
                opacity: display3DStyle === 'xray' ? 0.65 : 0.4,
                side: THREE.DoubleSide
              });

        // 1. Outer revolution shell
        const outerGeo = buildRevolutionSurfaceGeometry(revAxis, outerFn, uMin, uMax, sweepRad);
        const outerMesh = new THREE.Mesh(outerGeo, outerMat);
        outerMesh.renderOrder = 2;
        dynamicGroup.add(outerMesh);

        // 2. Inner hollow core (when bounded by 2 curves not touching axis)
        if (hasHollow) {
          const innerGeo = buildRevolutionSurfaceGeometry(revAxis, innerFn, uMin, uMax, sweepRad);
          const innerMesh = new THREE.Mesh(innerGeo, innerMat);
          innerMesh.renderOrder = 1;
          dynamicGroup.add(innerMesh);
        }

        // 3. Annular end caps at u = uMin & u = uMax
        const capMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.4,
          metalness: 0.1,
          transparent: display3DStyle === 'xray',
          opacity: display3DStyle === 'xray' ? 0.45 : 1,
          side: THREE.DoubleSide
        });
        [uMin, uMax].forEach(uEnd => {
          const rLo = innerFn(uEnd);
          const rHi = outerFn(uEnd);
          if (rHi - rLo > 0.01) {
            const capGeo = buildAnnularCapGeometry(revAxis, uEnd, rLo, rHi, sweepRad);
            dynamicGroup.add(new THREE.Mesh(capGeo, capMat.clone()));
          }
        });

        // 4. Meridian generating 2D plane slice at theta = 0 and theta = sweepRad
        const sliceMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          roughness: 0.35,
          metalness: 0.1,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide
        });
        const startSliceGeo = buildMeridianSliceGeometry(revAxis, outerFn, innerFn, uMin, uMax, 0);
        dynamicGroup.add(new THREE.Mesh(startSliceGeo, sliceMat));

        if (sweepDeg < 358) {
          const endSliceGeo = buildMeridianSliceGeometry(revAxis, outerFn, innerFn, uMin, uMax, sweepRad);
          dynamicGroup.add(new THREE.Mesh(endSliceGeo, sliceMat.clone()));
        }

        // 5. Cross-section washer disks when in 'cross_section' display mode
        if (display3DStyle === 'cross_section') {
          const diskCount = 9;
          for (let k = 0; k < diskCount; k++) {
            const uPos = uMin + ((k + 0.5) / diskCount) * (uMax - uMin);
            const rLo = innerFn(uPos);
            const rHi = outerFn(uPos);
            if (rHi - rLo > 0.01) {
              const diskGeo = buildAnnularCapGeometry(revAxis, uPos, rLo, rHi, sweepRad, 44);
              const diskMat = new THREE.MeshStandardMaterial({
                color: k === Math.floor(diskCount / 2) ? 0xe11d48 : 0x10b981,
                roughness: 0.35,
                transparent: true,
                opacity: 0.82,
                side: THREE.DoubleSide
              });
              dynamicGroup.add(new THREE.Mesh(diskGeo, diskMat));
            }
          }
        }
      }
    } else if (labMode === 'cross_section_3d') {
      const paramFn = compileNumericFn(csExpr, 'x');
      const xMin = Math.min(csA, csB);
      const xMax = Math.max(csA, csB);

      if (paramFn && xMax - xMin > 1e-4) {
        // Lofted translucent body
        const bodyGeo = buildLoftedCrossSectionGeometry(csShape, paramFn, xMin, xMax, csRectRatio, 52);
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: 0x0d9488,
          roughness: 0.32,
          metalness: 0.08,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
          side: THREE.DoubleSide
        });
        dynamicGroup.add(new THREE.Mesh(bodyGeo, bodyMat));

        // Wireframe ribs along X
        const ribCount = 8;
        const ribMat = new THREE.LineBasicMaterial({ color: 0x0f766e, transparent: true, opacity: 0.45 });
        for (let k = 0; k <= ribCount; k++) {
          const x = xMin + (k / ribCount) * (xMax - xMin);
          const contour = getCrossSectionContourYZ(csShape, paramFn(x), csRectRatio);
          const pts = [...contour, contour[0]].map(([y, z]) => new THREE.Vector3(x, y, z));
          dynamicGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ribMat.clone()));
        }

        // Highlighted movable cross-section slice at x = csCurrentX
        const activeVal = paramFn(csCurrentX);
        const activeContour = getCrossSectionContourYZ(csShape, Number.isFinite(activeVal) ? activeVal : 0.05, csRectRatio);
        if (activeContour.length >= 3) {
          const shape2d = new THREE.Shape();
          activeContour.forEach(([y, z], idx) => {
            if (idx === 0) shape2d.moveTo(z, y);
            else shape2d.lineTo(z, y);
          });
          shape2d.closePath();
          const sliceGeo = new THREE.ShapeGeometry(shape2d);
          // Rotate XY -> ZY plane at x = csCurrentX
          sliceGeo.rotateY(Math.PI / 2);
          sliceGeo.translate(csCurrentX, 0, 0);
          const sliceMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            roughness: 0.3,
            metalness: 0.1,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide
          });
          dynamicGroup.add(new THREE.Mesh(sliceGeo, sliceMat));

          // Bright perimeter outline of moving slice
          const borderPts = [...activeContour, activeContour[0]].map(([y, z]) => new THREE.Vector3(csCurrentX, y, z));
          dynamicGroup.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(borderPts),
              new THREE.LineBasicMaterial({ color: 0xb45309 })
            )
          );
        }
      }
    }

    requestRender();
  }, [
    is3DMode,
    labMode,
    revAxis,
    revOuterExpr,
    revInnerExpr,
    revA,
    revB,
    sweepDeg,
    display3DStyle,
    csShape,
    csExpr,
    csA,
    csB,
    csCurrentX,
    csRectRatio
  ]);

  // ---------- PLAY/PAUSE SWEEP ANIMATION ----------
  useEffect(() => {
    if (!isPlayingSweep || labMode !== 'revolve_3d') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSweepDeg(prev => {
        const next = prev + dt * 95;
        return next >= 360 ? 5 : next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlayingSweep, labMode]);

  // ---------- CURVE LIST HANDLERS ----------
  const handleAddCurve = () => {
    if (curves.length >= 5) return;
    const nextIdx = curves.length;
    setCurves(prev => [
      ...prev,
      {
        id: `c_${Date.now()}`,
        kind: 'y_of_x',
        expr: '0',
        color: CURVE_PALETTE[nextIdx % CURVE_PALETTE.length],
        visible: true
      }
    ]);
  };

  const updateCurve = (id: string, patch: Partial<Curve2D>) => {
    setCurves(prev => prev.map(c => (c.id === id ? { ...c, ...patch } : c)));
    setAiSolution('');
  };

  const removeCurve = (id: string) => {
    if (curves.length <= 1) return;
    setCurves(prev => prev.filter(c => c.id !== id));
    setAiSolution('');
  };

  // Auto-frame 3D camera cleanly whenever geometry bounds/expressions change (not during sweep animation)
  const fitCameraToDynamicGroup = useCallback(() => {
    const st = threeStateRef.current;
    if (!st) return;
    const box = new THREE.Box3().setFromObject(st.dynamicGroup);
    if (box.isEmpty()) {
      st.camera.position.set(6.5, 5.2, 8.2);
      st.controls.target.set(1.5, 1.0, 0);
      st.controls.update();
      st.requestRender();
      return;
    }
    const sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);
    const radius = Math.max(0.8, sphere.radius);
    const fovRad = THREE.MathUtils.degToRad(st.camera.fov);
    const dist = (radius / Math.sin(fovRad / 2)) * 1.18;
    const dir = new THREE.Vector3(0.55, 0.45, 0.7).normalize();
    st.controls.target.copy(sphere.center);
    st.camera.position.copy(sphere.center).addScaledVector(dir, dist);
    st.camera.near = Math.max(0.05, dist / 200);
    st.camera.far = Math.max(200, dist * 12);
    st.camera.updateProjectionMatrix();
    st.controls.update();
    st.requestRender();
  }, []);

  useEffect(() => {
    if (!is3DMode) return;
    fitCameraToDynamicGroup();
  }, [
    is3DMode,
    labMode,
    revAxis,
    revOuterExpr,
    revInnerExpr,
    revA,
    revB,
    csShape,
    csExpr,
    csA,
    csB,
    fitCameraToDynamicGroup
  ]);

  const handleResetCamera = () => {
    fitCameraToDynamicGroup();
  };

  const handleZoom3D = (distanceScale: number) => {
    const st = threeStateRef.current;
    if (!st) return;
    const offset = st.camera.position.clone().sub(st.controls.target);
    const currentDist = offset.length();
    const nextDist = Math.min(90, Math.max(1.2, currentDist * distanceScale));
    offset.setLength(nextDist);
    st.camera.position.copy(st.controls.target).add(offset);
    st.controls.update();
    st.requestRender();
  };

  const handleAskAi = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      if (labMode === 'area_2d' && area2DAnalysis.ok) {
        const payload = {
          mode: 'area_2d',
          variable: area2DAnalysis.variable,
          curves: curves.filter(c => c.visible).map(c => ({ kind: c.kind, expr: c.expr })),
          intersections: area2DAnalysis.intersections,
          subIntervals: area2DAnalysis.subIntervals.map(s => ({
            from: s.from,
            to: s.to,
            upper: s.upperLatex,
            lower: s.lowerLatex,
            area: s.areaExactLatex
          })),
          totalAreaExactLatex: area2DAnalysis.totalAreaExactLatex,
          totalAreaNumeric: Number(formatNumberVN(area2DAnalysis.totalAreaNumeric, 4))
        };
        const key = `area2d::${JSON.stringify(payload.curves)}`;
        const res = await explainMathWithGemini(key, payload, 'area_2d');
        setAiSolution(res.text);
      } else if (labMode === 'revolve_3d' && revVolume.ok) {
        const payload = {
          mode: 'revolve_3d',
          axis: revAxis,
          outerExpr: revOuterExpr,
          innerExpr: revInnerExpr,
          bounds: [revA, revB],
          isHollow: revVolume.isHollow,
          formulaLatex: revVolume.formulaLatex,
          exactLatex: revVolume.exactLatex,
          numericValue: Number(formatNumberVN(revVolume.numericValue, 4))
        };
        const key = `vol3d::${revAxis}::${revOuterExpr}::${revInnerExpr}::${revA}::${revB}`;
        const res = await explainMathWithGemini(key, payload, 'volume_3d');
        setAiSolution(res.text);
      } else if (labMode === 'cross_section_3d' && csVolume.ok) {
        const payload = {
          mode: 'cross_section_3d',
          shape: csShape,
          edgeOrAreaExpr: csExpr,
          bounds: [csA, csB],
          formulaLatex: csVolume.formulaLatex,
          exactLatex: csVolume.exactLatex,
          numericValue: Number(formatNumberVN(csVolume.numericValue, 4))
        };
        const key = `volsx::${csShape}::${csExpr}::${csA}::${csB}`;
        const res = await explainMathWithGemini(key, payload, 'volume_3d');
        setAiSolution(res.text);
      }
    } catch (err: any) {
      setAiError(err?.message || 'Không thể tải lời giải từ AI.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div
      ref={stageContainerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-50 p-4 sm:p-6 overflow-y-auto flex flex-col gap-4'
          : 'space-y-4'
      }
    >
      {/* Top Mode Switcher + Fullscreen Classroom Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white rounded-2xl border border-slate-200 p-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'area_2d', label: '1. Diện tích hình phẳng 2D', icon: Layers },
            { id: 'revolve_3d', label: '2. Khối tròn xoay 3D ($Ox$ / $Oy$)', icon: Box },
            { id: 'cross_section_3d', label: '3. Thể tích mặt cắt $S(x)$', icon: Scissors }
          ].map(m => {
            const Icon = m.icon;
            const active = labMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setLabMode(m.id as LabMode);
                  setIsPlayingSweep(false);
                  setAiSolution('');
                  setAiError(null);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-emerald-700 shadow-2xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <MathView inline className="inline" content={m.label} />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen(prev => !prev)}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? 'Thu gọn màn hình' : 'Toàn màn hình trình chiếu'}</span>
        </button>
      </div>

      {/* Main 2-Column Split: Left Controls (4 cols) — Right Interactive Stage (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch flex-1">
        {/* LEFT CONTROL DECK */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
          {/* MODE 1 CONTROLS: 2D MULTI-CURVE */}
          {labMode === 'area_2d' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Danh sách đường giới hạn ({curves.length}/5)</h3>
                <button
                  type="button"
                  onClick={handleAddCurve}
                  disabled={curves.length >= 5}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm đường</span>
                </button>
              </div>

              {/* Quick Classroom Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">Bộ mẫu trình chiếu nhanh:</div>
                <div className="flex flex-col gap-1.5">
                  {PRESETS_2D.map(p => {
                    const isActive =
                      curves.length === p.curves.length &&
                      p.curves.every((pc, idx) => curves[idx]?.kind === pc.kind && curves[idx]?.expr === pc.expr);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setCurves(p.curves.map(c => ({ ...c })));
                          setAiSolution('');
                        }}
                        className={`text-left px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer space-y-0.5 ${
                          isActive
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-2xs'
                            : 'border-slate-200 bg-slate-50/70 hover:bg-emerald-50/60 hover:border-emerald-300 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center flex-wrap gap-1.5">
                          {p.badge && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-md">
                              {p.badge}
                            </span>
                          )}
                          <span className="font-semibold text-slate-800">
                            <MathView inline className="inline" content={p.title} />
                          </span>
                        </div>
                        {p.formulaLatex && (
                          <div className="text-[12px] text-slate-700 pt-0.5">
                            <MathView inline className="inline" content={p.formulaLatex} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Curve Rows */}
              <div className="space-y-2.5">
                {curves.map(c => {
                  const lhs = c.kind === 'y_of_x' || c.kind === 'y_const' ? 'y' : 'x';
                  const v = c.kind === 'x_of_y' ? 'y' : 'x';
                  const previewLatex = c.expr.trim() ? exprToKnttLatex(normalizeMathExpr(c.expr, v), v) : '';
                  return (
                    <div key={c.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={c.kind}
                          onChange={e => updateCurve(c.id, { kind: e.target.value as CurveKind })}
                          className="text-xs font-semibold bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        >
                          <option value="y_of_x">y = f(x)</option>
                          <option value="x_of_y">x = g(y)</option>
                          <option value="x_const">x = a (đứng)</option>
                          <option value="y_const">y = c (ngang)</option>
                        </select>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={c.color}
                            onChange={e => updateCurve(c.id, { color: e.target.value })}
                            title="Đổi màu nét vẽ"
                            className="w-6 h-6 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                          />
                          <button
                            type="button"
                            onClick={() => updateCurve(c.id, { visible: !c.visible })}
                            title={c.visible ? 'Ẩn đường' : 'Hiện đường'}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            {c.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCurve(c.id)}
                            disabled={curves.length <= 1}
                            title="Xóa đường"
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 disabled:opacity-35 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-serif italic font-bold text-slate-700 shrink-0">
                          <MathView inline className="inline" content={`$${lhs} =$`} />
                        </span>
                        <input
                          type="text"
                          value={c.expr}
                          onChange={e => updateCurve(c.id, { expr: e.target.value })}
                          placeholder={c.kind === 'x_of_y' ? '4 - y^2' : 'x^2'}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      {previewLatex && (
                        <div className="flex items-center justify-end text-xs text-slate-700 bg-white/90 border border-slate-200/80 rounded-lg px-2.5 py-1">
                          <MathView inline className="inline" content={`$${lhs} = ${previewLatex}$`} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Fill Style & Export PNG Controls */}
              <div className="pt-2 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">Kiểu tô miền phẳng:</span>
                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setFillStyle2D('hatch')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        fillStyle2D === 'hatch' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Gạch sọc đề thi
                    </button>
                    <button
                      type="button"
                      onClick={() => setFillStyle2D('color')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        fillStyle2D === 'color' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      Tô 2 màu
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pngTransparent}
                      onChange={e => setPngTransparent(e.target.checked)}
                      className="rounded border-slate-300 accent-emerald-600"
                    />
                    <span>Nền trong suốt khi tải PNG</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleExportPng}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải ảnh hình vẽ (PNG)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: 3D SOLID OF REVOLUTION */}
          {labMode === 'revolve_3d' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">Trục quay khối tròn xoay:</div>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setRevAxis('Ox');
                      setRevOuterExpr('sqrt(x)');
                      setRevInnerExpr('x/2');
                      setRevAStr('0');
                      setRevBStr('4');
                    }}
                    className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      revAxis === 'Ox' ? 'bg-white text-sky-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <MathView inline className="inline" content="Quay quanh trục $Ox$" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRevAxis('Oy');
                      setRevOuterExpr('2');
                      setRevInnerExpr('y');
                      setRevAStr('0');
                      setRevBStr('2');
                    }}
                    className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      revAxis === 'Oy' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <MathView inline className="inline" content="Quay quanh trục $Oy$" />
                  </button>
                </div>
              </div>

              {/* 3D Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">Mẫu 3D nhanh:</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {PRESETS_3D_REV.map(p => {
                    const isActive =
                      revAxis === p.axis &&
                      revOuterExpr === p.outer &&
                      revInnerExpr === p.inner &&
                      revAStr === p.a &&
                      revBStr === p.b;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setRevAxis(p.axis);
                          setRevOuterExpr(p.outer);
                          setRevInnerExpr(p.inner);
                          setRevAStr(p.a);
                          setRevBStr(p.b);
                          setAiSolution('');
                        }}
                        className={`text-left px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer space-y-0.5 ${
                          isActive
                            ? 'bg-sky-50 border-sky-400 text-sky-950 shadow-2xs'
                            : 'border-slate-200 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center flex-wrap gap-1.5">
                          {p.badge && (
                            <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-md">
                              {p.badge}
                            </span>
                          )}
                          <span className="font-semibold text-slate-800">
                            <MathView inline className="inline" content={p.titleLatex} />
                          </span>
                        </div>
                        <div className="text-[12px] text-slate-700 pt-0.5">
                          <MathView inline className="inline" content={p.formulaLatex} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700">
                      <MathView
                        inline
                        className="inline"
                        content={revAxis === 'Ox' ? 'Đường bao ngoài $y = f(x)$' : 'Đường bao ngoài $x = g_1(y)$'}
                      />
                    </label>
                    {revOuterExpr.trim() && (
                      <span className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-2 py-0.5">
                        <MathView
                          inline
                          className="inline"
                          content={`$${revAxis === 'Ox' ? 'y' : 'x'} = ${exprToKnttLatex(
                            normalizeMathExpr(revOuterExpr, revAxis === 'Ox' ? 'x' : 'y'),
                            revAxis === 'Ox' ? 'x' : 'y'
                          )}$`}
                        />
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={revOuterExpr}
                    onChange={e => setRevOuterExpr(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-xs font-semibold text-slate-700">
                      <MathView
                        inline
                        className="inline"
                        content={
                          revAxis === 'Ox'
                            ? 'Đường lõi trong $y = g(x)$ (nhập $0$ nếu khối đặc)'
                            : 'Đường lõi trong $x = g_2(y)$ (nhập $0$ nếu khối đặc)'
                        }
                      />
                    </label>
                    {revInnerExpr.trim() && (
                      <span className="text-xs text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-2 py-0.5">
                        <MathView
                          inline
                          className="inline"
                          content={`$${revAxis === 'Ox' ? 'y' : 'x'} = ${exprToKnttLatex(
                            normalizeMathExpr(revInnerExpr, revAxis === 'Ox' ? 'x' : 'y'),
                            revAxis === 'Ox' ? 'x' : 'y'
                          )}$`}
                        />
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={revInnerExpr}
                    onChange={e => setRevInnerExpr(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      <MathView inline className="inline" content={revAxis === 'Ox' ? 'Cận $x = a$' : 'Cận $y = c$'} />
                    </label>
                    <input
                      type="text"
                      value={revAStr}
                      onChange={e => setRevAStr(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      <MathView inline className="inline" content={revAxis === 'Ox' ? 'Cận $x = b$' : 'Cận $y = d$'} />
                    </label>
                    <input
                      type="text"
                      value={revBStr}
                      onChange={e => setRevBStr(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Sweep Slider + Play/Pause + Display Modes */}
              <div className="pt-2 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Góc quét tạo khối:</span>
                  <span className="font-mono font-bold text-sky-700 tabular-nums">{Math.round(sweepDeg)}°</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlayingSweep(p => !p)}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {isPlayingSweep ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlayingSweep ? 'Tạm dừng' : 'Quét 360°'}</span>
                  </button>
                  <input
                    type="range"
                    min={5}
                    max={360}
                    step={1}
                    value={Math.round(sweepDeg)}
                    onChange={e => {
                      setIsPlayingSweep(false);
                      setSweepDeg(Number(e.target.value));
                    }}
                    className="flex-1 accent-sky-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-700">Chế độ hiển thị 3D:</div>
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                    {[
                      { id: 'solid', label: 'Khối đặc' },
                      { id: 'xray', label: 'X-Ray lõi' },
                      { id: 'cross_section', label: 'Mặt cắt' }
                    ].map(st => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setDisplay3DStyle(st.id as DisplayStyle3D)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                          display3DStyle === st.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MODE 3 CONTROLS: CROSS-SECTION S(x) */}
          {labMode === 'cross_section_3d' && (
            <div className="space-y-4">
              {/* MOET Cross-Section Quick Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500">
                  <MathView inline className="inline" content="Mẫu Đề Bộ GD&ĐT (Thiết diện $S(x)$):" />
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {PRESETS_3D_CS.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setCsShape(p.shape);
                        setCsExpr(p.expr);
                        setCsAStr(p.a);
                        setCsBStr(p.b);
                        if (p.rectRatio !== undefined) setCsRectRatio(p.rectRatio);
                        setAiSolution('');
                      }}
                      className={`text-left px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors space-y-0.5 ${
                        csShape === p.shape && csExpr === p.expr && csAStr === p.a && csBStr === p.b
                          ? 'bg-teal-50 border-teal-400 text-teal-950 shadow-2xs'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-teal-50/60 hover:border-teal-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-200/80 px-1.5 py-0.5 rounded-md">
                          {p.badge}
                        </span>
                        <span className="font-semibold text-slate-800">
                          <MathView inline className="inline" content={p.titleLatex} />
                        </span>
                      </div>
                      <div className="text-[12px] text-slate-700 pt-0.5">
                        <MathView inline className="inline" content={p.formulaLatex} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  <MathView inline className="inline" content="Hình dạng thiết diện vuông góc trục $Ox$:" />
                </label>
                <select
                  value={csShape}
                  onChange={e => setCsShape(e.target.value as CrossSectionShape)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800"
                >
                  <option value="equilateral_triangle">Tam giác đều cạnh a(x)</option>
                  <option value="square">Hình vuông cạnh a(x)</option>
                  <option value="circle">Hình tròn đường kính a(x)</option>
                  <option value="semicircle">Nửa hình tròn đường kính a(x)</option>
                  <option value="rectangle">Hình chữ nhật cạnh a(x) và k·a(x)</option>
                  <option value="custom">Nhập trực tiếp diện tích S(x)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="text-xs font-semibold text-slate-700">
                    <MathView
                      inline
                      className="inline"
                      content={
                        csShape === 'custom'
                          ? 'Biểu thức diện tích mặt cắt $S(x)$'
                          : 'Hàm độ dài cạnh / đường kính $a(x)$'
                      }
                    />
                  </label>
                  {csExpr.trim() && (
                    <span className="text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-lg px-2 py-0.5">
                      <MathView
                        inline
                        className="inline"
                        content={`$${csShape === 'custom' ? 'S(x)' : 'a(x)'} = ${exprToKnttLatex(
                          normalizeMathExpr(csExpr, 'x'),
                          'x'
                        )}$`}
                      />
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={csExpr}
                  onChange={e => setCsExpr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
                  placeholder="sqrt(4 - x^2)"
                />
              </div>

              {csShape === 'rectangle' && (
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">
                      <MathView inline className="inline" content="Tỉ lệ chiều cao $k$:" />
                    </span>
                    <span className="font-mono font-bold text-teal-700 tabular-nums">{csRectRatio}</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.5}
                    step={0.1}
                    value={csRectRatio}
                    onChange={e => setCsRectRatio(Number(e.target.value))}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    <MathView inline className="inline" content="Cận $x = a$" />
                  </label>
                  <input
                    type="text"
                    value={csAStr}
                    onChange={e => setCsAStr(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    <MathView inline className="inline" content="Cận $x = b$" />
                  </label>
                  <input
                    type="text"
                    value={csBStr}
                    onChange={e => setCsBStr(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                  <span className="font-semibold text-slate-700">
                    <MathView inline className="inline" content="Mặt phẳng cắt tại $x_0$:" />
                  </span>
                  <span className="font-bold text-amber-800 tabular-nums">
                    <MathView
                      inline
                      className="inline"
                      content={`$x_0 = ${formatNumberVN(csCurrentX, 2)} \\cdot S(x_0) \\approx ${formatNumberVN(csCurrentArea, 3)}$`}
                    />
                  </span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.98}
                  step={0.01}
                  value={csSliceRatio}
                  onChange={e => setCsSliceRatio(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Bottom AI + Casio Actions */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleAskAi}
              disabled={aiLoading}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Trình bày lời giải chi tiết (AI)</span>
            </button>

            <CasioGuideBox
              mode={
                labMode === 'area_2d'
                  ? 'area_2d'
                  : labMode === 'revolve_3d'
                  ? revAxis === 'Oy'
                    ? 'volume_oy'
                    : 'volume_ox'
                  : 'volume_sx'
              }
              a={labMode === 'area_2d' ? area2DAnalysis.boundFrom : labMode === 'revolve_3d' ? revA : csA}
              b={labMode === 'area_2d' ? area2DAnalysis.boundTo : labMode === 'revolve_3d' ? revB : csB}
            />
          </div>
        </div>

        {/* RIGHT LARGE INTERACTIVE 2D / 3D STAGE */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Interactive Canvas / WebGL Viewport */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-2xs flex flex-col gap-3 flex-1">
            {labMode === 'area_2d' ? (
              <>
                <div
                  ref={canvas2DWrapRef}
                  className="relative w-full rounded-xl border border-slate-200 overflow-hidden bg-white"
                >
                  <canvas
                    ref={canvas2DRef}
                    onPointerDown={handle2DPointerDown}
                    onPointerMove={handle2DPointerMove}
                    onPointerUp={handle2DPointerUp}
                    onPointerCancel={handle2DPointerUp}
                    className={`w-full block touch-none select-none ${
                      isDragging2D ? 'cursor-grabbing' : 'cursor-grab'
                    } ${isFullscreen ? 'h-[62vh]' : 'h-[400px] sm:h-[460px]'}`}
                  />

                  {/* Interactive 2D Zoom & Reset Floating Toolbar */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl p-1 shadow-xs">
                    <button
                      type="button"
                      onClick={() => handleZoom2D(1 / 1.25)}
                      className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
                      title="Thu nhỏ hình vẽ"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={25}
                      max={400}
                      step={5}
                      value={Math.min(400, Math.max(25, Math.round(view2D.zoom * 100)))}
                      onChange={e => handleSetZoom2D(Number(e.target.value) / 100)}
                      aria-label="Tỉ lệ thu phóng hình 2D"
                      className="w-16 sm:w-20 accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono font-bold text-slate-700 tabular-nums w-10 text-center">
                      {Math.round(view2D.zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleZoom2D(1.25)}
                      className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
                      title="Phóng to hình vẽ"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-4 bg-slate-200 mx-0.5" />
                    <button
                      type="button"
                      onClick={handleResetView2D}
                      className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Đặt lại vừa khung hình"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span className="hidden sm:inline">Vừa khung</span>
                    </button>
                  </div>

                  <div className="absolute bottom-2.5 left-3 text-[11px] font-medium text-slate-500 bg-white/90 px-2.5 py-1 rounded-lg border border-slate-200/80 select-none pointer-events-none">
                    Cuộn chuột để phóng to/thu nhỏ · Kéo để di chuyển hình
                  </div>
                </div>

                {/* Area Formula & Intersection Summary */}
                {area2DAnalysis.ok ? (
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2 overflow-x-auto">
                    <div className="text-xs font-semibold text-emerald-900">
                      Tọa độ giao điểm:{' '}
                      {area2DAnalysis.intersections
                        .map(p => `${p.label}(${formatNumberVN(p.x, 2)}; ${formatNumberVN(p.y, 2)})`)
                        .join(' · ')}
                    </div>
                    <MathView
                      content={`$$${area2DAnalysis.formulaLatex} = ${area2DAnalysis.totalAreaExactLatex} \\approx ${formatNumberVN(area2DAnalysis.totalAreaNumeric, 4)}$$`}
                      className="text-slate-900"
                    />
                    {area2DAnalysis.subIntervals.length > 1 && (
                      <div className="text-xs text-slate-700 pt-1 border-t border-emerald-200/70">
                        <span className="font-semibold">Tách khoảng bỏ dấu trị tuyệt đối:</span>
                        <MathView content={`$$${area2DAnalysis.expandedFormulaLatex}$$`} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                    <MathView content={area2DAnalysis.error || 'Chưa xác định được miền khép kín.'} />
                  </div>
                )}
              </>
            ) : (
              <>
                {/* 3D WebGL Viewport with clean minimal top bar */}
                <div className="relative w-full rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <div
                    ref={threeMountRef}
                    className={`w-full ${isFullscreen ? 'h-[62vh]' : 'h-[400px] sm:h-[460px]'}`}
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl p-1 shadow-xs">
                    <button
                      type="button"
                      onClick={() => handleZoom3D(1.22)}
                      className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
                      title="Thu nhỏ mô hình 3D"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleZoom3D(0.82)}
                      className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer transition-colors"
                      title="Phóng to mô hình 3D"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-4 bg-slate-200 mx-0.5" />
                    <button
                      type="button"
                      onClick={handleResetCamera}
                      className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Đặt lại góc nhìn</span>
                    </button>
                  </div>
                  <div className="absolute bottom-2.5 left-3 text-[11px] font-medium text-slate-500 bg-white/90 px-2.5 py-1 rounded-lg border border-slate-200/80 select-none">
                    Kéo chuột để xoay 3D · Cuộn hoặc bấm +/− để thu phóng
                  </div>
                </div>

                {/* Live Volume Formula Banner */}
                {labMode === 'revolve_3d' && revVolume.ok && (
                  <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-3.5 overflow-x-auto">
                    <div className="text-xs font-semibold text-sky-900 mb-1">
                      <MathView
                        inline
                        className="inline"
                        content={
                          revVolume.isHollow
                            ? `Khối tròn xoay có lõi rỗng quay quanh trục $${revAxis}$`
                            : `Khối tròn xoay đặc quay quanh trục $${revAxis}$`
                        }
                      />
                    </div>
                    <MathView
                      content={`$$${revVolume.formulaLatex} = ${revVolume.exactLatex}$$`}
                      className="text-slate-900"
                    />
                  </div>
                )}

                {labMode === 'cross_section_3d' && csVolume.ok && (
                  <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3.5 overflow-x-auto">
                    <MathView
                      content={`$$${csVolume.formulaLatex} = ${csVolume.exactLatex}$$`}
                      className="text-slate-900"
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Optional AI Step-by-step Solution */}
          {(aiLoading || aiSolution || aiError) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-2.5 shadow-2xs">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Lời giải chi tiết trình chiếu trên lớp</span>
              </div>
              {aiLoading && (
                <div className="py-4 flex items-center gap-2 text-xs text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Đang trình bày lời giải từ dữ liệu hình học CAS...</span>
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

export default TeacherGeometryLab3D;
