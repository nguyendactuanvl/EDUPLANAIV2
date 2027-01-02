import type { BoardPage, PaperPattern } from './types';

const PDF_RENDER_TARGET_WIDTH = 1600;
const PDF_MAX_SCALE = 2.4;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function readFileAsDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được dữ liệu hình ảnh.'));
    reader.readAsDataURL(file);
  });
}

function measureImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        width: Math.max(100, img.naturalWidth || 1200),
        height: Math.max(100, img.naturalHeight || 900),
      });
    };
    img.onerror = () => reject(new Error('Ảnh bị lỗi hoặc không đúng định dạng.'));
    img.src = dataUrl;
  });
}

export async function loadImageBlobAsBoardPage(
  blob: File | Blob,
  title?: string
): Promise<BoardPage> {
  const dataUrl = await readFileAsDataUrl(blob);
  const { width, height } = await measureImageDimensions(dataUrl);
  const label =
    title?.trim() ||
    (blob instanceof File && blob.name ? blob.name : `Ảnh dán ${new Date().toLocaleTimeString('vi-VN')}`);

  return {
    id: makeId('img'),
    title: label,
    kind: 'image',
    width,
    height,
    imageUrl: dataUrl,
    pattern: 'blank',
    sourceName: label,
  };
}

export function createBlankBoardPage(
  pattern: PaperPattern = 'dotted',
  title = 'Trang giấy giảng bài',
  bgColor?: string
): BoardPage {
  return {
    id: makeId('blank'),
    title,
    kind: 'blank',
    width: 1400,
    height: 990,
    pattern,
    bgColor,
  };
}

/**
 * Loads a PDF file into high-sharpness BoardPage[] objects using the project's bundled pdfjs-dist worker.
 * Clones the ArrayBuffer before transferring to worker so the original file remains safe.
 */
export async function loadPdfFileAsBoardPages(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<BoardPage[]> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  const version = pdfjsLib.version || '4.10.38';
  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      (workerMod as any)?.default ||
      `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.mjs`;
  }

  const rawBuf = await file.arrayBuffer();
  const safeCopy = new Uint8Array(rawBuf.slice(0));

  const loadingTask = pdfjsLib.getDocument({
    data: safeCopy,
    cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/standard_fonts/`,
  });

  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;
  const pages: BoardPage[] = [];

  try {
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onProgress?.(pageNum, totalPages);
      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const targetScale = Math.min(
        PDF_MAX_SCALE,
        Math.max(1.25, PDF_RENDER_TARGET_WIDTH / Math.max(1, baseViewport.width))
      );
      const viewport = page.getViewport({ scale: targetScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      // JPEG 0.9 keeps crisp vector text while saving significant RAM on 20+ page PDFs
      const imageUrl = canvas.toDataURL('image/jpeg', 0.9);
      canvas.width = 0;
      canvas.height = 0;

      pages.push({
        id: makeId(`pdf_p${pageNum}`),
        title: `${file.name} — Trang ${pageNum}`,
        kind: 'pdf',
        width: Math.round(viewport.width),
        height: Math.round(viewport.height),
        imageUrl,
        pattern: 'blank',
        pdfPageNumber: pageNum,
        sourceName: file.name,
      });
    }
  } finally {
    try {
      await pdfDoc.destroy();
    } catch {
      // ignore cleanup errors
    }
  }

  return pages;
}
