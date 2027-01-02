import { apiFetch } from '../lib/apiFetch';
import {
  openPdfDocument,
  renderLoadedPdfPageWithFigures,
  type PdfDetectedFigure,
} from '../lib/pdfUtils';

export interface ShufflerPdfParseResult {
  content: string;
  imageStore: Record<string, string>;
  pageCount: number;
  usedAiOcr: boolean;
  detectedFigureCount: number;
  notice?: string;
}

type BoxTuple = [number, number, number, number]; // [ymin, xmin, ymax, xmax] in 0..1000

/**
 * Downscales a rendered PDF page data URL to a lean JPEG for fast Vision OCR.
 */
async function downscaleDataUrlForAi(
  dataUrl: string,
  maxWidth: number = 1280,
  quality: number = 0.8
): Promise<{ data: string; mimeType: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            data: dataUrl.replace(/^data:[^;]+;base64,/, ''),
            mimeType: 'image/jpeg',
          });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const outUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          data: outUrl.replace(/^data:[^;]+;base64,/, ''),
          mimeType: 'image/jpeg',
        });
      } catch {
        resolve({
          data: dataUrl.replace(/^data:[^;]+;base64,/, ''),
          mimeType: 'image/jpeg',
        });
      }
    };
    img.onerror = () => {
      resolve({
        data: dataUrl.replace(/^data:[^;]+;base64,/, ''),
        mimeType: 'image/jpeg',
      });
    };
    img.src = dataUrl;
  });
}

/**
 * Crops a normalized [ymin, xmin, ymax, xmax] (0..1000) figure box from an HD page image.
 */
async function cropBoxFromDataUrl(
  pageDataUrl: string,
  box: BoxTuple
): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const [rawYmin, rawXmin, rawYmax, rawXmax] = box;
        const ymin = Math.max(0, Math.min(1000, rawYmin - 6));
        const xmin = Math.max(0, Math.min(1000, rawXmin - 6));
        const ymax = Math.max(0, Math.min(1000, rawYmax + 6));
        const xmax = Math.max(0, Math.min(1000, rawXmax + 6));

        const sx = Math.floor((xmin / 1000) * img.width);
        const sy = Math.floor((ymin / 1000) * img.height);
        const sw = Math.max(10, Math.ceil(((xmax - xmin) / 1000) * img.width));
        const sh = Math.max(10, Math.ceil(((ymax - ymin) / 1000) * img.height));

        const clampedW = Math.min(sw, img.width - sx);
        const clampedH = Math.min(sh, img.height - sy);
        if (clampedW < 20 || clampedH < 16) {
          resolve(null);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = clampedW;
        canvas.height = clampedH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, clampedW, clampedH);
        ctx.drawImage(img, sx, sy, clampedW, clampedH, 0, 0, clampedW, clampedH);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = pageDataUrl;
  });
}

function boxesOverlapSignificantly(a: BoxTuple, b: BoxTuple): boolean {
  const interY = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const interX = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const interArea = interX * interY;
  if (interArea <= 0) return false;
  const areaA = Math.max(1, (a[2] - a[0]) * (a[3] - a[1]));
  const areaB = Math.max(1, (b[2] - b[0]) * (b[3] - b[1]));
  return interArea / Math.min(areaA, areaB) >= 0.35;
}

/**
 * Extracts selectable text from a PDF.js page in natural reading order (supports 1-col and 2-col exams).
 * Used as an instant offline fallback when Gemini Vision API key is unavailable.
 */
async function extractSelectableTextFromPage(page: any): Promise<string> {
  try {
    const vp = page.getViewport({ scale: 1 });
    const W = vp.width || 595;
    const textContent = await page.getTextContent();
    const items = (textContent?.items || []) as any[];
    if (items.length === 0) return '';

    interface TItem {
      str: string;
      x: number;
      y: number;
      w: number;
    }

    const parsed: TItem[] = [];
    for (const it of items) {
      if (!it || typeof it.str !== 'string' || !it.str.trim()) continue;
      const tr = it.transform || [1, 0, 0, 1, 0, 0];
      const x = tr[4];
      // PDF y goes upward from bottom; convert to top-down y
      const y = vp.height - tr[5];
      parsed.push({ str: it.str, x, y, w: it.width || 0 });
    }

    if (parsed.length === 0) return '';

    // Group into visual lines
    parsed.sort((a, b) => a.y - b.y || a.x - b.x);
    const lines: Array<{ y: number; x1: number; x2: number; items: TItem[] }> = [];
    for (const it of parsed) {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - it.y) < 5) {
        last.items.push(it);
        last.x1 = Math.min(last.x1, it.x);
        last.x2 = Math.max(last.x2, it.x + it.w);
      } else {
        lines.push({ y: it.y, x1: it.x, x2: it.x + it.w, items: [it] });
      }
    }

    // Detect 2-column exam layout
    let leftOnly = 0;
    let rightOnly = 0;
    for (const ln of lines) {
      if (ln.x2 < W * 0.51 && ln.x2 - ln.x1 > W * 0.12) leftOnly++;
      if (ln.x1 > W * 0.49 && ln.x2 - ln.x1 > W * 0.12) rightOnly++;
    }
    const isTwoCol = leftOnly >= 5 && rightOnly >= 5;

    const renderLineItems = (its: TItem[]): string => {
      its.sort((a, b) => a.x - b.x);
      let s = '';
      for (let i = 0; i < its.length; i++) {
        const cur = its[i];
        if (i > 0) {
          const prev = its[i - 1];
          const gap = cur.x - (prev.x + prev.w);
          if (gap > 2.5 && !s.endsWith(' ') && !cur.str.startsWith(' ')) {
            s += ' ';
          }
        }
        s += cur.str;
      }
      return s.replace(/\s+/g, ' ').trim();
    };

    if (!isTwoCol) {
      return lines
        .map((ln) => renderLineItems(ln.items))
        .filter((t) => t && !/^Trang\s*\d+\s*\/\s*\d+/i.test(t))
        .join('\n');
    }

    const leftLines: string[] = [];
    const rightLines: string[] = [];
    for (const ln of lines) {
      const leftIts = ln.items.filter((i) => i.x + i.w * 0.5 < W * 0.5);
      const rightIts = ln.items.filter((i) => i.x + i.w * 0.5 >= W * 0.5);
      if (leftIts.length > 0) {
        const t = renderLineItems(leftIts);
        if (t && !/^Trang\s*\d+\s*\/\s*\d+/i.test(t)) leftLines.push(t);
      }
      if (rightIts.length > 0) {
        const t = renderLineItems(rightIts);
        if (t && !/^Trang\s*\d+\s*\/\s*\d+/i.test(t)) rightLines.push(t);
      }
    }
    return [...leftLines, ...rightLines].join('\n');
  } catch {
    return '';
  }
}

/**
 * Normalizes OCR Markdown + HTML Table output into clean text/HTML expected by `parseStructuredContentToExam`,
 * preserving `<u>...</u>` underlines, `*A.` markers, `[[IMG_N]]` tokens, and `$...$` LaTeX formulas.
 */
function normalizeOcrOutputForShuffler(rawText: string): string {
  let out = rawText
    .replace(/\r\n/g, '\n')
    // Remove page break banners
    .replace(/---\s*\[Hết Trang \d+\s*\/\s*Sang Trang \d+\]\s*---/gi, '\n')
    // Remove standalone page footers
    .replace(/^\s*Trang\s*\d+\s*\/\s*\d+[^\n]*$/gim, '')
    // Convert Markdown headings (#, ##, ###) to plain lines
    .replace(/^\s*#{1,6}\s+/gm, '')
    // Unwrap borderless exam header tables into plain lines so they don't trigger table warnings
    .replace(/<table\b[^>]*class=["'][^"']*borderless[^"']*["'][^>]*>([\s\S]*?)<\/table>/gi, (_m, inner: string) => {
      return inner
        .replace(/<\/(?:tr|p|div|td|th)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, ' ');
    })
    // Strip Markdown bold **...** around structural tokens while keeping inner <u>...</u> and *A. intact!
    .replace(/\*\*([^*]+?)\*\*/g, '$1')
    // Convert <strong> / <b> around Câu/PHẦN/A./a) safely while leaving <u> untouched
    .replace(/<\/?(?:strong|b)\b[^>]*>/gi, '')
    // Normalize \(...\) and \[...\] delimiters to $...$
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => ` $${inner.trim()}$ `)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => `$${inner.trim()}$`)
    // Normalize \dfrac -> \frac per user math formatting preference
    .replace(/\\dfrac\b/g, '\\frac')
    // Remove escaped markdown punctuation in plain text like "Câu 1\." -> "Câu 1." or "a\)" -> "a)"
    .replace(/(Câu\s*\d+|Bài\s*\d+|[A-D]|PHẦN\s*(?:I{1,3}|IV|[1-4]))\\\./gi, '$1.')
    .replace(/\b([a-d])\\\)/g, '$1)')
    // Ensure <Key= ...> escaped as &lt;Key= ...&gt; is unescaped
    .replace(/&lt;\s*Key\s*=\s*([^&]+?)&gt;/gi, '<Key= $1>');

  return out;
}

/**
 * Calls `/api/pdf-to-word` for a single rendered PDF page with retry on transient 429/503 errors.
 */
async function ocrSinglePageViaApi(
  aiData: string,
  aiMimeType: string,
  pageNum: number,
  totalPages: number,
  detectedQuestionLabels: string[],
  preferCropStatTables = false
): Promise<{ ok: boolean; isAuthMissing: boolean; text: string; error?: string }> {
  const retryDelays = [1200, 3000];
  let lastError = '';

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      const resp = await apiFetch('/api/pdf-to-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: [
            {
              data: aiData,
              type: aiMimeType,
              name: `Trang_${pageNum}.jpg`,
            },
          ],
          pageNum,
          totalPages,
          preferStream: attempt === 2,
          ...(preferCropStatTables ? { preferCropStatTables: true } : {}),
          ...(detectedQuestionLabels.length > 0 ? { detectedQuestionLabels } : {}),
        }),
      });

      const bodyText = await resp.text();
      const trimmed = bodyText.trim();
      let parsed: any = null;
      if (trimmed.startsWith('{')) {
        try {
          parsed = JSON.parse(trimmed);
        } catch {}
      }

      const bodyErr =
        parsed && parsed.error && !parsed.result
          ? typeof parsed.error === 'string'
            ? parsed.error
            : parsed.error?.message || JSON.stringify(parsed.error)
          : '';
      const combinedLower = (bodyErr || trimmed).toLowerCase();

      const isAuthMissing =
        resp.status === 401 ||
        resp.status === 403 ||
        combinedLower.includes('missing gemini api key') ||
        combinedLower.includes('api_key_invalid') ||
        combinedLower.includes('api key not valid') ||
        combinedLower.includes('yêu cầu gemini api key');

      if (isAuthMissing) {
        return { ok: false, isAuthMissing: true, text: '', error: bodyErr || 'Chưa cấu hình Gemini API Key' };
      }

      if (resp.ok && !bodyErr && parsed) {
        const resultStr =
          typeof parsed.result === 'string'
            ? parsed.result
            : parsed.result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (resultStr.trim()) {
          return { ok: true, isAuthMissing: false, text: resultStr };
        }
      }

      lastError = bodyErr || `HTTP ${resp.status}`;
      const isTransient =
        resp.status === 429 ||
        resp.status === 500 ||
        resp.status === 502 ||
        resp.status === 503 ||
        resp.status === 504 ||
        /overloaded|unavailable|quota|rate.?limit|high demand|timeout|quá tải/i.test(combinedLower);

      if (isTransient && attempt < retryDelays.length) {
        await new Promise((r) => setTimeout(r, retryDelays[attempt] + Math.floor(Math.random() * 400)));
        continue;
      }
      return { ok: false, isAuthMissing: false, text: '', error: lastError };
    } catch (err: any) {
      lastError = err?.message || 'Lỗi kết nối dịch vụ OCR';
      if (attempt < retryDelays.length) {
        await new Promise((r) => setTimeout(r, retryDelays[attempt]));
        continue;
      }
    }
  }

  return { ok: false, isAuthMissing: false, text: '', error: lastError };
}

/**
 * Parses an uploaded PDF exam file into structured text + cropped `[[IMG_N]]` figure store
 * ready to be fed directly into `parseStructuredContentToExam` of the Exam Shuffler.
 */
export async function extractPdfContentForShuffler(
  arrayBuffer: ArrayBuffer,
  options?: { onProgress?: (status: string) => void; preferCropStatTables?: boolean }
): Promise<ShufflerPdfParseResult> {
  const onProgress = options?.onProgress;
  const preferCropStatTables = options?.preferCropStatTables === true;
  onProgress?.('Đang mở tài liệu PDF...');

  const docHandle = await openPdfDocument(arrayBuffer.slice(0));
  const totalPages = docHandle.numPages || 1;
  const maxSupportedPages = Math.min(totalPages, 25);

  const imageStore: Record<string, string> = {};
  let imageCounter = 0;

  const pageHdImages: Record<number, string> = {};
  const pageDetectedFigures: Record<number, PdfDetectedFigure[]> = {};
  const pageLabelsMap: Record<number, string[]> = {};
  const pageCompactAi: Record<number, { data: string; mimeType: string }> = {};
  const pageSelectableText: Record<number, string> = {};

  try {
    // 1. Render pages & deterministically detect figures + selectable text
    for (let p = 1; p <= maxSupportedPages; p++) {
      onProgress?.(`Đang phân tích bố cục & hình vẽ trang ${p}/${maxSupportedPages}...`);
      const rendered = await renderLoadedPdfPageWithFigures(docHandle.pdf, p, 1.55, 'jpeg');
      pageHdImages[p] = rendered.dataUrl;
      pageDetectedFigures[p] = rendered.detectedFigures || [];
      pageLabelsMap[p] = rendered.detectedQuestionLabels || [];
      pageCompactAi[p] = await downscaleDataUrlForAi(rendered.dataUrl, 1280, 0.8);

      // Also grab selectable text cheaply in case we need offline fallback
      try {
        const page = await docHandle.pdf.getPage(p);
        pageSelectableText[p] = await extractSelectableTextFromPage(page);
      } catch {
        pageSelectableText[p] = '';
      }
    }
  } finally {
    await docHandle.destroy();
  }

  // 2. Run Vision OCR page-by-page (parallel pool of 2 workers after testing page 1)
  let usedAiOcr = false;
  let aiFallbackReason = '';
  const ocrPageTexts: string[] = new Array(maxSupportedPages).fill('');

  onProgress?.(`Đang nhận diện công thức Toán & câu hỏi (trang 1/${maxSupportedPages})...`);
  const firstRes = await ocrSinglePageViaApi(
    pageCompactAi[1].data,
    pageCompactAi[1].mimeType,
    1,
    maxSupportedPages,
    pageLabelsMap[1],
    preferCropStatTables
  );

  if (firstRes.ok) {
    usedAiOcr = true;
    ocrPageTexts[0] = firstRes.text;

    if (maxSupportedPages > 1) {
      let nextPage = 2;
      let donePages = 1;
      const concurrency = Math.min(2, maxSupportedPages - 1);

      const runWorker = async () => {
        while (true) {
          const p = nextPage++;
          if (p > maxSupportedPages) return;
          onProgress?.(
            `Đang số hóa công thức Toán & cấu trúc đề (${donePages}/${maxSupportedPages} trang)...`
          );
          const res = await ocrSinglePageViaApi(
            pageCompactAi[p].data,
            pageCompactAi[p].mimeType,
            p,
            maxSupportedPages,
            pageLabelsMap[p],
            preferCropStatTables
          );
          if (res.ok) {
            ocrPageTexts[p - 1] = res.text;
          } else {
            // Fall back to selectable text for this page so we don't lose content
            ocrPageTexts[p - 1] = pageSelectableText[p] || '';
          }
          donePages++;
          onProgress?.(
            `Đã nhận diện xong ${donePages}/${maxSupportedPages} trang PDF...`
          );
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => runWorker()));
    }
  } else {
    // AI OCR unavailable (e.g. no Gemini API key) -> switch to deterministic selectable text + figure crop
    usedAiOcr = false;
    aiFallbackReason = firstRes.isAuthMissing
      ? 'Đang dùng chế độ đọc nhanh văn bản PDF cục bộ (chưa cấu hình Gemini API Key để OCR công thức phức tạp/PDF scan).'
      : `Không kết nối được dịch vụ OCR AI (${firstRes.error || 'tạm bận'}), đã tự động chuyển sang đọc văn bản PDF cục bộ.`;
    for (let p = 1; p <= maxSupportedPages; p++) {
      ocrPageTexts[p - 1] = pageSelectableText[p] || '';
    }
  }

  // 3. Resolve [CROP_FIG ...] markers and deterministically detected figures into [[IMG_N]]
  onProgress?.('Đang tách ảnh đồ thị / bảng biến thiên và dựng cấu trúc đề...');
  const finalPageTexts: string[] = [];

  for (let p = 1; p <= maxSupportedPages; p++) {
    let pageText = normalizeOcrOutputForShuffler(ocrPageTexts[p - 1] || '');
    const hdUrl = pageHdImages[p];
    const croppedBoxes: BoxTuple[] = [];

    // 3a. Replace [CROP_FIG page="..." box="ymin,xmin,ymax,xmax" desc="..."] with [[IMG_N]]
    const cropRegex = /\[CROP_FIG\b([^\]]*)\]/gi;
    const cropMatches = Array.from(pageText.matchAll(cropRegex));
    if (cropMatches.length > 0 && hdUrl) {
      let rebuilt = '';
      let cursor = 0;
      for (const m of cropMatches) {
        const start = m.index ?? 0;
        rebuilt += pageText.slice(cursor, start);
        const attrs = m[1] || '';
        const boxMatch = /box=["']?\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*["']?/i.exec(attrs);
        let replacement = '';
        if (boxMatch) {
          const box: BoxTuple = [
            parseInt(boxMatch[1], 10),
            parseInt(boxMatch[2], 10),
            parseInt(boxMatch[3], 10),
            parseInt(boxMatch[4], 10),
          ];
          const cropped = await cropBoxFromDataUrl(hdUrl, box);
          if (cropped) {
            const tokenId = `IMG_${imageCounter++}`;
            imageStore[tokenId] = cropped;
            croppedBoxes.push(box);
            replacement = ` [[${tokenId}]] `;
          }
        }
        rebuilt += replacement;
        cursor = start + m[0].length;
      }
      rebuilt += pageText.slice(cursor);
      pageText = rebuilt;
    }

    // 3b. Recover any deterministically detected non-answer-key figure not already cropped
    const detFigs = (pageDetectedFigures[p] || []).filter((f) => !f.isAnswerKeyPage);
    if (detFigs.length > 0 && hdUrl) {
      for (const fig of detFigs) {
        if (croppedBoxes.some((b) => boxesOverlapSignificantly(b, fig.box))) {
          continue;
        }
        const cropped = await cropBoxFromDataUrl(hdUrl, fig.box);
        if (!cropped) continue;
        const tokenId = `IMG_${imageCounter++}`;
        imageStore[tokenId] = cropped;
        croppedBoxes.push(fig.box);

        // Attach [[IMG_N]] right inside the matching question stem if label exists
        if (fig.questionLabel) {
          const escapedLabel = fig.questionLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const qRe = new RegExp(`(${escapedLabel}\\s*[.:)]?[^\\n]*)`, 'i');
          if (qRe.test(pageText)) {
            pageText = pageText.replace(qRe, `$1 [[${tokenId}]]`);
          } else {
            pageText += `\n[[${tokenId}]]`;
          }
        } else {
          pageText += `\n[[${tokenId}]]`;
        }
      }
    }

    finalPageTexts.push(pageText.trim());
  }

  const combinedText = finalPageTexts.filter(Boolean).join('\n\n');
  const trimmedNotice =
    totalPages > maxSupportedPages
      ? `File PDF có ${totalPages} trang; hệ thống đã xử lý ${maxSupportedPages} trang đầu tiên.${aiFallbackReason ? ' ' + aiFallbackReason : ''}`
      : aiFallbackReason || undefined;

  return {
    content: combinedText,
    imageStore,
    pageCount: totalPages,
    usedAiOcr,
    detectedFigureCount: imageCounter,
    notice: trimmedNotice,
  };
}
