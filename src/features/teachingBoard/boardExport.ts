import {
  isDarkHexColor,
  type BoardLayerState,
  type BoardPage,
  type BoardStroke,
  type BoardTextItem,
  type PaperPattern,
} from './types';

const REF_WIDTH = 1200;

export function drawPaperPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pattern: PaperPattern,
  bgColor?: string
): void {
  const effectiveBg = bgColor || (pattern === 'darkboard' ? '#153129' : '#ffffff');
  const dark = isDarkHexColor(effectiveBg);

  ctx.fillStyle = effectiveBg;
  ctx.fillRect(0, 0, width, height);

  if (pattern === 'blank') return;

  if (pattern === 'darkboard') {
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    ctx.lineWidth = Math.max(1, width / 900);
    const step = Math.max(28, width / 34);
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    return;
  }

  const scale = width / REF_WIDTH;
  if (pattern === 'lined') {
    const gap = 36 * scale;
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.16)' : 'rgba(37,99,235,0.18)';
    ctx.lineWidth = Math.max(1, 1.1 * scale);
    ctx.beginPath();
    for (let y = gap * 1.4; y < height; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    // Subtle left margin rule
    ctx.strokeStyle = dark ? 'rgba(251,113,133,0.34)' : 'rgba(239,68,68,0.28)';
    ctx.beginPath();
    ctx.moveTo(64 * scale, 0);
    ctx.lineTo(64 * scale, height);
    ctx.stroke();
  } else if (pattern === 'dotted') {
    const gap = 28 * scale;
    const radius = Math.max(1.2, 1.5 * scale);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.28)' : 'rgba(100,116,139,0.42)';
    for (let y = gap; y < height; y += gap) {
      for (let x = gap; x < width; x += gap) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'grid') {
    const gap = 30 * scale;
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.13)' : 'rgba(100,116,139,0.22)';
    ctx.lineWidth = Math.max(0.8, 0.9 * scale);
    ctx.beginPath();
    for (let x = gap; x < width; x += gap) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = gap; y < height; y += gap) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }
}

export function drawBoardStroke(
  ctx: CanvasRenderingContext2D,
  stroke: BoardStroke,
  width: number,
  height: number
): void {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  const scale = width / REF_WIDTH;
  const lineWidth = Math.max(1, stroke.size * scale);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = Math.max(10 * scale, lineWidth * 3.1);
  } else {
    ctx.globalAlpha = 1;
    ctx.lineWidth = lineWidth;
  }

  if (stroke.dashed && stroke.tool !== 'highlighter') {
    ctx.setLineDash([lineWidth * 3.2, lineWidth * 2.1]);
  } else {
    ctx.setLineDash([]);
  }

  const toPx = (pt: { x: number; y: number }) => ({
    x: pt.x * width,
    y: pt.y * height,
  });

  if (stroke.tool === 'pen' || stroke.tool === 'highlighter') {
    if (pts.length === 1) {
      const p = toPx(pts[0]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      const first = toPx(pts[0]);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < pts.length - 1; i++) {
        const curr = toPx(pts[i]);
        const next = toPx(pts[i + 1]);
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      const last = toPx(pts[pts.length - 1]);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  } else {
    const start = toPx(pts[0]);
    const end = toPx(pts[pts.length - 1]);

    if (stroke.tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    } else if (stroke.tool === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();

      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const headLen = Math.max(12 * scale, lineWidth * 3.8);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle - Math.PI / 6),
        end.y - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        end.x - headLen * Math.cos(angle + Math.PI / 6),
        end.y - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    } else if (stroke.tool === 'rect') {
      const rx = Math.min(start.x, end.x);
      const ry = Math.min(start.y, end.y);
      const rw = Math.abs(end.x - start.x);
      const rh = Math.abs(end.y - start.y);
      ctx.strokeRect(rx, ry, rw, rh);
    } else if (stroke.tool === 'ellipse') {
      const cx = (start.x + end.x) / 2;
      const cy = (start.y + end.y) / 2;
      const rx = Math.max(1, Math.abs(end.x - start.x) / 2);
      const ry = Math.max(1, Math.abs(end.y - start.y) / 2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawBoardTextItem(
  ctx: CanvasRenderingContext2D,
  item: BoardTextItem,
  width: number,
  height: number
): void {
  if (!item.text) return;
  const scale = width / REF_WIDTH;
  const px = item.x * width;
  const py = item.y * height;
  const fSize = Math.max(12, item.fontSize * scale);
  const lineH = fSize * 1.32;

  ctx.save();
  ctx.font = `600 ${fSize}px "Be Vietnam Pro", system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = item.color;
  ctx.textBaseline = 'top';
  const lines = item.text.split('\n');
  lines.forEach((line, idx) => {
    ctx.fillText(line, px, py + idx * lineH);
  });
  ctx.restore();
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh nền trang khi xuất file.'));
    img.src = src;
  });
}

export async function renderPageToFlattenedCanvas(
  page: BoardPage,
  layer?: BoardLayerState
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(200, Math.round(page.width));
  canvas.height = Math.max(200, Math.round(page.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ tạo khung vẽ để xuất file.');
  }

  if (page.imageUrl) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const img = await loadImageElement(page.imageUrl);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  } else {
    drawPaperPattern(ctx, canvas.width, canvas.height, page.pattern, page.bgColor);
  }

  if (layer) {
    for (const s of layer.strokes) {
      drawBoardStroke(ctx, s, canvas.width, canvas.height);
    }
    for (const t of layer.texts) {
      drawBoardTextItem(ctx, t, canvas.width, canvas.height);
    }
  }

  return canvas;
}

function triggerDownloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function exportBoardPageAsPng(
  page: BoardPage,
  layer: BoardLayerState | undefined,
  pageNumber: number
): Promise<void> {
  const canvas = await renderPageToFlattenedCanvas(page, layer);
  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Không tạo được file PNG.'));
        return;
      }
      triggerDownloadBlob(blob, `BaiGiang_Trang_${pageNumber}.png`);
      resolve();
    }, 'image/png');
  });
  canvas.width = 0;
  canvas.height = 0;
}

export async function exportAllBoardPagesAsPdf(
  pages: BoardPage[],
  layersMap: Record<string, BoardLayerState>,
  filename = 'BaiGiang_DaGhiChu.pdf',
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (pages.length === 0) return;
  const { jsPDF } = await import('jspdf');

  let pdf: any = null;
  for (let i = 0; i < pages.length; i++) {
    onProgress?.(i + 1, pages.length);
    const page = pages[i];
    const canvas = await renderPageToFlattenedCanvas(page, layersMap[page.id]);
    const isLandscape = canvas.width > canvas.height;
    const orientation = isLandscape ? 'landscape' : 'portrait';
    const wMm = (canvas.width / 150) * 25.4;
    const hMm = (canvas.height / 150) * 25.4;

    if (!pdf) {
      pdf = new jsPDF({ orientation, unit: 'mm', format: [wMm, hMm] });
    } else {
      pdf.addPage([wMm, hMm], orientation);
    }

    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, wMm, hMm);
    canvas.width = 0;
    canvas.height = 0;
  }

  if (pdf) {
    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  }
}
