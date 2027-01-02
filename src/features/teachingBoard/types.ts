export type BoardTool =
  | 'pan'
  | 'pen'
  | 'highlighter'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'text'
  | 'eraser'
  | 'laser';

export type PaperPattern = 'blank' | 'lined' | 'dotted' | 'grid' | 'darkboard';

export type SplitLayout = 'single' | 'vertical' | 'horizontal';

export interface BoardPoint {
  /** Normalized X coordinate in [0..1] relative to page width */
  x: number;
  /** Normalized Y coordinate in [0..1] relative to page height */
  y: number;
  /** Stylus/touch pressure [0.1..1] */
  p?: number;
}

export interface BoardStroke {
  id: string;
  tool: 'pen' | 'highlighter' | 'line' | 'arrow' | 'rect' | 'ellipse';
  color: string;
  /** Stroke width in logical px on a 1200px-wide reference page */
  size: number;
  dashed: boolean;
  points: BoardPoint[];
}

export interface BoardTextItem {
  id: string;
  /** Normalized X position [0..1] */
  x: number;
  /** Normalized Y position [0..1] */
  y: number;
  text: string;
  color: string;
  /** Font size in logical px on a 1200px-wide reference page */
  fontSize: number;
}

export interface BoardLayerState {
  strokes: BoardStroke[];
  texts: BoardTextItem[];
  undoStack: Array<{ strokes: BoardStroke[]; texts: BoardTextItem[] }>;
  redoStack: Array<{ strokes: BoardStroke[]; texts: BoardTextItem[] }>;
}

export interface BoardPage {
  id: string;
  title: string;
  kind: 'pdf' | 'image' | 'blank' | 'ppt';
  /** Natural rendered width in px */
  width: number;
  /** Natural rendered height in px */
  height: number;
  /** Background image dataUrl for image/pdf/ppt pages */
  imageUrl?: string;
  /** Background pattern for blank pages (or scratchpad) */
  pattern: PaperPattern;
  /** Custom background color hex for blank pages / scratchpad */
  bgColor?: string;
  /** Source PDF metadata for lazy on-demand high-res rendering */
  pdfPageNumber?: number;
  sourceName?: string;
  /** Optional PowerPoint speaker notes for presenter view */
  speakerNotes?: string;
}

export interface LaserSample {
  x: number;
  y: number;
  t: number;
}

export const DEFAULT_LIGHT_COLORS = [
  { hex: '#dc2626', label: 'Đỏ nổi bật' },
  { hex: '#2563eb', label: 'Xanh dương' },
  { hex: '#059669', label: 'Xanh lá' },
  { hex: '#d97706', label: 'Cam đậm' },
  { hex: '#7c3aed', label: 'Tím' },
  { hex: '#0f172a', label: 'Đen mực' },
];

export const DEFAULT_DARK_COLORS = [
  { hex: '#facc15', label: 'Vàng phấn' },
  { hex: '#fb7185', label: 'Đỏ sáng' },
  { hex: '#38bdf8', label: 'Xanh lam sáng' },
  { hex: '#4ade80', label: 'Xanh lá sáng' },
  { hex: '#e879f9', label: 'Tím sáng' },
  { hex: '#ffffff', label: 'Trắng phấn' },
];

export const STROKE_SIZES = [
  { value: 2.5, label: 'Mảnh' },
  { value: 4.5, label: 'Vừa' },
  { value: 7.5, label: 'Đậm' },
  { value: 12, label: 'Rất đậm' },
];

export const PAPER_PATTERNS: { id: PaperPattern; label: string }[] = [
  { id: 'blank', label: 'Nền trơn' },
  { id: 'dotted', label: 'Dòng chấm' },
  { id: 'lined', label: 'Kẻ ngang' },
  { id: 'grid', label: 'Ô ly vuông' },
  { id: 'darkboard', label: 'Bảng phấn' },
];

export const BOARD_BG_PRESETS: { hex: string; label: string }[] = [
  { hex: '#ffffff', label: 'Trắng tinh' },
  { hex: '#fdfbf3', label: 'Kem chống chói' },
  { hex: '#eff6ff', label: 'Xanh dịu mắt' },
  { hex: '#f0fdf4', label: 'Xanh bạc hà' },
  { hex: '#153129', label: 'Bảng xanh lớp học' },
  { hex: '#0f172a', label: 'Bảng đen hiện đại' },
];

export function isDarkHexColor(hex?: string): boolean {
  if (!hex) return false;
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function createEmptyLayer(): BoardLayerState {
  return {
    strokes: [],
    texts: [],
    undoStack: [],
    redoStack: [],
  };
}
