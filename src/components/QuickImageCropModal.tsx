import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Contrast,
  Download,
  Maximize,
  PenTool,
  RotateCw,
  Scissors,
  Sparkles,
  Upload,
  X,
  AlertCircle,
} from 'lucide-react';
import { cn } from '../lib/cn';

export interface CroppedImagePayload {
  dataUrl: string;
  title: string;
}

// Lightweight in-memory queue so cropped images can be pasted immediately into
// TeachingBoardWorkspace even when invoked from another feature before mount.
const pendingBoardCropQueue: CroppedImagePayload[] = [];

export function enqueuePendingBoardCrop(item: CroppedImagePayload): void {
  pendingBoardCropQueue.push(item);
}

export function consumePendingBoardCrops(): CroppedImagePayload[] {
  if (pendingBoardCropQueue.length === 0) return [];
  return pendingBoardCropQueue.splice(0, pendingBoardCropQueue.length);
}

interface CropRect {
  x: number; // 0..1 normalized relative to displayed image
  y: number;
  w: number;
  h: number;
}

type DragHandle =
  | 'new'
  | 'move'
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w';

interface DragSession {
  handle: DragHandle;
  startClientX: number;
  startClientY: number;
  startRect: CropRect;
  boxLeft: number;
  boxTop: number;
  boxWidth: number;
  boxHeight: number;
}

export interface QuickImageCropModalProps {
  isOpen: boolean;
  initialImageUrl?: string | null;
  initialTitle?: string;
  onClose: () => void;
  onSendToBoard: (payload: CroppedImagePayload) => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function formatCropTitle(base?: string): string {
  const timeStr = new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const clean = (base || '').trim();
  return clean ? `Ảnh cắt — ${clean} (${timeStr})` : `Ảnh cắt nhanh (${timeStr})`;
}

async function rotateImageDataUrl(src: string, degrees: 90): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Không thể xoay ảnh.'));
    el.src = src;
  });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;

  if (degrees === 90) {
    canvas.width = img.naturalHeight;
    canvas.height = img.naturalWidth;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  }
  const out = canvas.toDataURL('image/png');
  canvas.width = 0;
  canvas.height = 0;
  return out;
}

async function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.readAsDataURL(file);
  });
}

export const QuickImageCropModal: React.FC<QuickImageCropModalProps> = ({
  isOpen,
  initialImageUrl,
  initialTitle,
  onClose,
  onSendToBoard,
}) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceTitle, setSourceTitle] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [crop, setCrop] = useState<CropRect>({ x: 0.15, y: 0.15, w: 0.7, h: 0.7 });
  const [enhanceDoc, setEnhanceDoc] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedOk, setCopiedOk] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);
  const [displayBox, setDisplayBox] = useState<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  });

  const flashStatus = useCallback((type: 'info' | 'success' | 'error', text: string, ms = 3600) => {
    setStatusMsg({ type, text });
    window.setTimeout(() => {
      setStatusMsg((curr) => (curr?.text === text ? null : curr));
    }, ms);
  }, []);

  // Sync initial image when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setCopiedOk(false);
    setStatusMsg(null);
    setEnhanceDoc(false);
    if (initialImageUrl) {
      setSourceUrl(initialImageUrl);
      setSourceTitle(initialTitle || '');
      setCrop({ x: 0.12, y: 0.12, w: 0.76, h: 0.76 });
    } else {
      setSourceUrl(null);
      setSourceTitle('');
      setNaturalSize({ w: 0, h: 0 });
    }
  }, [isOpen, initialImageUrl, initialTitle]);

  // Measure rendered image rectangle accurately inside stage
  const measureImageBox = useCallback(() => {
    const img = imgRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return;
    const stageRect = stage.getBoundingClientRect();
    const imgRect = img.getBoundingClientRect();
    setDisplayBox({
      left: imgRect.left - stageRect.left,
      top: imgRect.top - stageRect.top,
      width: imgRect.width,
      height: imgRect.height,
    });
  }, []);

  useEffect(() => {
    if (!isOpen || !sourceUrl) return;
    const raf = requestAnimationFrame(measureImageBox);
    window.addEventListener('resize', measureImageBox);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureImageBox);
    };
  }, [isOpen, sourceUrl, naturalSize, measureImageBox]);

  // Export cropped region to canvas Blob & dataURL
  const buildCroppedOutput = useCallback(async (): Promise<{ blob: Blob; dataUrl: string; w: number; h: number }> => {
    if (!sourceUrl) throw new Error('Chưa có ảnh để cắt.');
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không tải được ảnh gốc để cắt.'));
      el.src = sourceUrl;
    });

    const sx = Math.max(0, Math.round(crop.x * img.naturalWidth));
    const sy = Math.max(0, Math.round(crop.y * img.naturalHeight));
    const sw = Math.max(8, Math.min(img.naturalWidth - sx, Math.round(crop.w * img.naturalWidth)));
    const sh = Math.max(8, Math.min(img.naturalHeight - sy, Math.round(crop.h * img.naturalHeight)));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không tạo được khung cắt ảnh.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sw, sh);
    if (enhanceDoc) {
      ctx.filter = 'grayscale(1) contrast(1.42) brightness(1.08)';
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    ctx.filter = 'none';

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Không xuất được ảnh PNG.'))), 'image/png');
    });
    canvas.width = 0;
    canvas.height = 0;
    return { blob, dataUrl, w: sw, h: sh };
  }, [sourceUrl, crop, enhanceDoc]);

  // Capture live screen/tab/window frame
  const handleCaptureScreen = useCallback(async () => {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
      flashStatus(
        'error',
        'Trình duyệt không hỗ trợ chụp màn hình trực tiếp. Thầy/cô nhấn Win+Shift+S rồi bấm Ctrl+V dán ảnh vào đây nhé!'
      );
      return;
    }

    setIsCapturing(true);
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 1, max: 5 } },
        audio: false,
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      // Give browser 1 frame to decode crisp pixels
      await new Promise((r) => window.setTimeout(r, 120));

      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const canvas = document.createElement('canvas');
      canvas.width = vw;
      canvas.height = vh;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Không chụp được khung hình.');
      ctx.drawImage(video, 0, 0, vw, vh);
      const dataUrl = canvas.toDataURL('image/png');
      canvas.width = 0;
      canvas.height = 0;
      video.srcObject = null;

      setSourceUrl(dataUrl);
      setSourceTitle('Chụp màn hình');
      setCrop({ x: 0.12, y: 0.12, w: 0.76, h: 0.76 });
      flashStatus('info', 'Kéo chuột để chọn vùng cần cắt, sau đó bấm Sao chép hoặc Dán vào Bảng viết.');
    } catch (err: any) {
      const msg = String(err?.name || err?.message || '');
      if (msg.includes('NotAllowedError') || msg.includes('AbortError')) {
        flashStatus('info', 'Đã hủy chụp màn hình — thầy/cô có thể dán ảnh (Ctrl+V) hoặc chọn file ảnh.');
      } else {
        flashStatus(
          'error',
          'Không chụp được màn hình trong cửa sổ nhúng. Thầy/cô nhấn Win+Shift+S rồi bấm Ctrl+V để cắt ngay!'
        );
      }
    } finally {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      setIsCapturing(false);
    }
  }, [flashStatus]);

  // Paste from clipboard button
  const handlePasteClipboard = useCallback(async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
        flashStatus('info', 'Thầy/cô nhấn tổ hợp Ctrl + V (hoặc Cmd + V) để dán ảnh trực tiếp vào khung cắt.');
        return;
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const dataUrl = await fileToDataUrl(blob);
          setSourceUrl(dataUrl);
          setSourceTitle('Ảnh dán');
          setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
          flashStatus('success', 'Đã tải ảnh từ bộ nhớ tạm — kéo chọn vùng cần cắt!');
          return;
        }
      }
      flashStatus('info', 'Chưa có ảnh trong bộ nhớ tạm. Hãy copy/chụp màn hình trước rồi nhấn Ctrl + V.');
    } catch {
      flashStatus('info', 'Trình duyệt chặn nút đọc clipboard — thầy/cô nhấn phím Ctrl + V trực tiếp nhé!');
    }
  }, [flashStatus]);

  // Upload image file
  const handleFileChange = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flashStatus('error', 'Vui lòng chọn file ảnh (.png, .jpg, .webp, .bmp).');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setSourceUrl(dataUrl);
      setSourceTitle(file.name.replace(/\.[^.]+$/, ''));
      setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    } catch {
      flashStatus('error', 'Không mở được file ảnh này.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Copy cropped PNG to clipboard
  const handleCopyCropped = useCallback(async () => {
    if (!sourceUrl || isExporting) return;
    setIsExporting(true);
    try {
      const { blob, w, h } = await buildCroppedOutput();
      if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedOk(true);
        flashStatus('success', `Đã sao chép ảnh cắt (${w}×${h} px) — nhấn Ctrl+V dán ngay vào nơi cần dùng!`);
        window.setTimeout(() => setCopiedOk(false), 2200);
      } else {
        throw new Error('no-clipboard-write');
      }
    } catch {
      flashStatus(
        'error',
        'Trình duyệt chặn sao chép ảnh trực tiếp. Thầy/cô bấm "Dán vào Bảng viết" hoặc "Tải PNG" nhé!'
      );
    } finally {
      setIsExporting(false);
    }
  }, [sourceUrl, isExporting, buildCroppedOutput, flashStatus]);

  // Send cropped PNG straight to Teaching Board
  const handleSendToBoard = useCallback(async () => {
    if (!sourceUrl || isExporting) return;
    setIsExporting(true);
    try {
      const { dataUrl } = await buildCroppedOutput();
      onSendToBoard({
        dataUrl,
        title: formatCropTitle(sourceTitle),
      });
      onClose();
    } catch (err: any) {
      flashStatus('error', err?.message || 'Không thể dán ảnh cắt vào bảng viết.');
    } finally {
      setIsExporting(false);
    }
  }, [sourceUrl, isExporting, buildCroppedOutput, sourceTitle, onSendToBoard, onClose, flashStatus]);

  // Download cropped PNG
  const handleDownloadPng = useCallback(async () => {
    if (!sourceUrl || isExporting) return;
    setIsExporting(true);
    try {
      const { blob } = await buildCroppedOutput();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AnhCat_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 15000);
      flashStatus('success', 'Đã tải file PNG ảnh cắt về máy!');
    } catch {
      flashStatus('error', 'Không tải được file ảnh PNG.');
    } finally {
      setIsExporting(false);
    }
  }, [sourceUrl, isExporting, buildCroppedOutput, flashStatus]);

  // Rotate source image 90 degrees
  const handleRotate = useCallback(async () => {
    if (!sourceUrl) return;
    try {
      const rotated = await rotateImageDataUrl(sourceUrl, 90);
      setSourceUrl(rotated);
      setCrop({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
    } catch {
      flashStatus('error', 'Không xoay được ảnh.');
    }
  }, [sourceUrl, flashStatus]);

  // Keyboard shortcuts while open: Esc, Ctrl+V, Ctrl+C, Enter
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && sourceUrl) {
        e.preventDefault();
        handleCopyCropped();
        return;
      }
      if (e.key === 'Enter' && sourceUrl) {
        e.preventDefault();
        handleSendToBoard();
      }
    };

    const onPaste = async (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find((i) => i.type.startsWith('image/'));
      if (!imgItem) return;
      e.preventDefault();
      const blob = imgItem.getAsFile();
      if (!blob) return;
      const dataUrl = await fileToDataUrl(blob);
      setSourceUrl(dataUrl);
      setSourceTitle('Ảnh dán');
      setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
      flashStatus('success', 'Đã dán ảnh vào khung cắt — kéo chọn vùng cần lấy!');
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [isOpen, sourceUrl, onClose, handleCopyCropped, handleSendToBoard, flashStatus]);

  // Pointer drag logic (new / move / 8 resize handles)
  const beginDrag = (e: React.PointerEvent, handle: DragHandle) => {
    if (!displayBox.width || !displayBox.height || !stageRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const stageRect = stageRef.current.getBoundingClientRect();
    const absLeft = stageRect.left + displayBox.left;
    const absTop = stageRect.top + displayBox.top;

    let startRect = crop;
    if (handle === 'new') {
      const nx = clamp((e.clientX - absLeft) / displayBox.width, 0, 1);
      const ny = clamp((e.clientY - absTop) / displayBox.height, 0, 1);
      startRect = { x: nx, y: ny, w: 0.001, h: 0.001 };
      setCrop(startRect);
    }

    dragRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect,
      boxLeft: absLeft,
      boxTop: absTop,
      boxWidth: displayBox.width,
      boxHeight: displayBox.height,
    };

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const onMove = (e: PointerEvent) => {
      const s = dragRef.current;
      if (!s) return;
      const dx = (e.clientX - s.startClientX) / s.boxWidth;
      const dy = (e.clientY - s.startClientY) / s.boxHeight;
      const MIN = 0.03;

      if (s.handle === 'new') {
        const curX = clamp((e.clientX - s.boxLeft) / s.boxWidth, 0, 1);
        const curY = clamp((e.clientY - s.boxTop) / s.boxHeight, 0, 1);
        const x1 = Math.min(s.startRect.x, curX);
        const y1 = Math.min(s.startRect.y, curY);
        const x2 = Math.max(s.startRect.x, curX);
        const y2 = Math.max(s.startRect.y, curY);
        setCrop({ x: x1, y: y1, w: Math.max(0.015, x2 - x1), h: Math.max(0.015, y2 - y1) });
        return;
      }

      if (s.handle === 'move') {
        const nx = clamp(s.startRect.x + dx, 0, 1 - s.startRect.w);
        const ny = clamp(s.startRect.y + dy, 0, 1 - s.startRect.h);
        setCrop({ ...s.startRect, x: nx, y: ny });
        return;
      }

      let x1 = s.startRect.x;
      let y1 = s.startRect.y;
      let x2 = s.startRect.x + s.startRect.w;
      let y2 = s.startRect.y + s.startRect.h;

      if (s.handle.includes('w')) x1 = clamp(x1 + dx, 0, x2 - MIN);
      if (s.handle.includes('e')) x2 = clamp(x2 + dx, x1 + MIN, 1);
      if (s.handle.includes('n')) y1 = clamp(y1 + dy, 0, y2 - MIN);
      if (s.handle.includes('s')) y2 = clamp(y2 + dy, y1 + MIN, 1);

      setCrop({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const cropPxX = displayBox.left + crop.x * displayBox.width;
  const cropPxY = displayBox.top + crop.y * displayBox.height;
  const cropPxW = crop.w * displayBox.width;
  const cropPxH = crop.h * displayBox.height;
  const outW = naturalSize.w ? Math.max(1, Math.round(crop.w * naturalSize.w)) : 0;
  const outH = naturalSize.h ? Math.max(1, Math.round(crop.h * naturalSize.h)) : 0;

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/92 backdrop-blur-xs flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Cắt và dán ảnh nhanh"
    >
      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => handleFileChange(e.target.files)}
      />

      {/* Top compact header bar */}
      <div className="shrink-0 h-13 px-3 sm:px-5 bg-slate-900/95 border-b border-slate-700/80 flex items-center justify-between gap-2 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shrink-0 shadow-sm">
            <Scissors className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight truncate">
              Cắt ảnh nhanh khi giảng dạy
            </div>
            <div className="text-[11px] text-slate-300 hidden sm:block truncate">
              {sourceUrl
                ? 'Kéo chọn vùng cần cắt · Ctrl+C sao chép · Enter dán vào Bảng viết · Esc đóng'
                : 'Chọn chụp màn hình, dán ảnh (Ctrl+V) hoặc mở ảnh từ máy tính'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {sourceUrl && (
            <>
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-xs font-semibold text-slate-100 cursor-pointer"
                title="Xoay ảnh 90°"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Xoay 90°</span>
              </button>

              <button
                type="button"
                onClick={() => setEnhanceDoc((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition',
                  enhanceDoc
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600/80 text-slate-100'
                )}
                title="Làm rõ nét đề bài / ảnh chụp vở (đen trắng tương phản cao)"
              >
                <Contrast className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Làm nét đề</span>
              </button>

              <button
                type="button"
                onClick={() => setCrop({ x: 0, y: 0, w: 1, h: 1 })}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-xs font-semibold text-slate-100 cursor-pointer"
                title="Chọn toàn bộ ảnh"
              >
                <Maximize className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Toàn ảnh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSourceUrl(null);
                  setSourceTitle('');
                  setNaturalSize({ w: 0, h: 0 });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/80 text-xs font-semibold text-slate-100 cursor-pointer"
                title="Chụp hoặc chọn ảnh khác"
              >
                <Camera className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden sm:inline">Đổi ảnh</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 border border-slate-600/80 text-xs font-bold text-white cursor-pointer transition"
            title="Đóng (Esc)"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Đóng</span>
          </button>
        </div>
      </div>

      {/* Inline status toast inside modal */}
      {statusMsg && (
        <div
          className={cn(
            'absolute top-16 left-1/2 -translate-x-1/2 z-[140] px-4 py-2 rounded-xl shadow-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 max-w-[92vw]',
            statusMsg.type === 'success' && 'bg-emerald-600 text-white border-emerald-400',
            statusMsg.type === 'error' && 'bg-rose-600 text-white border-rose-400',
            statusMsg.type === 'info' && 'bg-slate-900/95 text-sky-100 border-sky-500/60'
          )}
        >
          {statusMsg.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : statusMsg.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 shrink-0 text-sky-300" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Body */}
      {!sourceUrl ? (
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
          <div className="max-w-2xl w-full rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 sm:p-8 text-center space-y-6 text-white">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 flex items-center justify-center shadow-lg shadow-rose-500/25">
              <Scissors className="w-7 h-7 text-white" />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                Chọn nguồn ảnh để cắt &amp; dán ngay khi dạy
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
                Thầy/cô có thể chụp trực tiếp màn hình đang trình chiếu, dán ảnh bằng{' '}
                <strong className="text-white">Ctrl + V</strong>, hoặc tải ảnh bài tập từ máy để cắt
                đúng câu hỏi rồi sao chép / dán thẳng lên Bảng viết.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={isCapturing}
                onClick={handleCaptureScreen}
                className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl bg-gradient-to-br from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white font-bold shadow-lg cursor-pointer transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                <Camera className="w-7 h-7" />
                <span className="text-sm">{isCapturing ? 'Đang chụp…' : 'Chụp màn hình'}</span>
                <span className="text-[11px] font-medium text-rose-100/90">
                  Cửa sổ, tab, PDF, GeoGebra…
                </span>
              </button>

              <button
                type="button"
                onClick={handlePasteClipboard}
                className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold shadow-lg cursor-pointer transition hover:-translate-y-0.5"
              >
                <ClipboardPaste className="w-7 h-7" />
                <span className="text-sm">Dán ảnh (Ctrl+V)</span>
                <span className="text-[11px] font-medium text-emerald-100/90">
                  Từ Zalo, Snipping Tool…
                </span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold shadow-lg cursor-pointer transition hover:-translate-y-0.5"
              >
                <Upload className="w-7 h-7" />
                <span className="text-sm">Chọn ảnh từ máy</span>
                <span className="text-[11px] font-medium text-blue-100/90">
                  PNG, JPG, WebP, ảnh vở…
                </span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Mẹo: Đang ở mục <strong className="text-slate-200">11. Bảng viết giảng bài</strong>, bấm nút{' '}
              <strong className="text-slate-200">Cắt ảnh</strong> sẽ mở ngay trang PDF / slide hiện tại để cắt tức thì không cần cấp quyền.
            </p>
          </div>
        </div>
      ) : (
        <div
          ref={stageRef}
          onPointerDown={(e) => beginDrag(e, 'new')}
          className="flex-1 min-h-0 relative flex items-center justify-center p-3 sm:p-5 overflow-hidden cursor-crosshair touch-none"
        >
          <img
            ref={imgRef}
            src={sourceUrl}
            alt="Nguồn cắt ảnh"
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
              requestAnimationFrame(measureImageBox);
            }}
            className={cn(
              'max-w-full max-h-full object-contain pointer-events-none shadow-2xl',
              enhanceDoc && 'grayscale contrast-140 brightness-105'
            )}
          />

          {/* 4-rect dimmed mask around selection */}
          {displayBox.width > 0 && displayBox.height > 0 && (
            <>
              <div
                className="absolute bg-slate-950/60 pointer-events-none"
                style={{
                  left: displayBox.left,
                  top: displayBox.top,
                  width: displayBox.width,
                  height: Math.max(0, cropPxY - displayBox.top),
                }}
              />
              <div
                className="absolute bg-slate-950/60 pointer-events-none"
                style={{
                  left: displayBox.left,
                  top: cropPxY + cropPxH,
                  width: displayBox.width,
                  height: Math.max(0, displayBox.top + displayBox.height - (cropPxY + cropPxH)),
                }}
              />
              <div
                className="absolute bg-slate-950/60 pointer-events-none"
                style={{
                  left: displayBox.left,
                  top: cropPxY,
                  width: Math.max(0, cropPxX - displayBox.left),
                  height: cropPxH,
                }}
              />
              <div
                className="absolute bg-slate-950/60 pointer-events-none"
                style={{
                  left: cropPxX + cropPxW,
                  top: cropPxY,
                  width: Math.max(0, displayBox.left + displayBox.width - (cropPxX + cropPxW)),
                  height: cropPxH,
                }}
              />

              {/* Active crop rectangle */}
              <div
                onPointerDown={(e) => beginDrag(e, 'move')}
                className="absolute border-2 border-sky-400 shadow-[0_0_0_1px_rgba(0,0,0,0.65)] cursor-move touch-none"
                style={{
                  left: cropPxX,
                  top: cropPxY,
                  width: cropPxW,
                  height: cropPxH,
                }}
              >
                {/* Rule-of-thirds subtle grid */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/35" />
                  <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/35" />
                  <div className="absolute top-1/3 left-0 right-0 h-px bg-white/35" />
                  <div className="absolute top-2/3 left-0 right-0 h-px bg-white/35" />
                </div>

                {/* Live dimensions pill */}
                {outW > 0 && outH > 0 && (
                  <div className="absolute -top-7 left-0 px-2 py-0.5 rounded bg-slate-900/90 border border-sky-400/70 text-[11px] font-bold text-sky-200 tabular-nums whitespace-nowrap pointer-events-none">
                    {outW} × {outH} px
                  </div>
                )}

                {/* 8 resize handles */}
                {([
                  { h: 'nw', cls: '-top-2 -left-2 cursor-nwse-resize' },
                  { h: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                  { h: 'ne', cls: '-top-2 -right-2 cursor-nesw-resize' },
                  { h: 'e', cls: 'top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize' },
                  { h: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                  { h: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                  { h: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                  { h: 'w', cls: 'top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize' },
                ] as Array<{ h: DragHandle; cls: string }>).map((item) => (
                  <div
                    key={item.h}
                    onPointerDown={(e) => beginDrag(e, item.h)}
                    className={cn(
                      'absolute w-3.5 h-3.5 rounded-full bg-white border-2 border-sky-500 shadow-md touch-none',
                      item.cls
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Bottom prominent action bar when cropping */}
      {sourceUrl && (
        <div className="shrink-0 px-3 sm:px-5 py-2.5 bg-slate-900/98 border-t border-slate-700/90 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleSendToBoard}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs sm:text-sm font-bold shadow-lg shadow-blue-600/30 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <PenTool className="w-4 h-4" />
            Dán vào Bảng viết ngay
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleCopyCropped}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-md cursor-pointer disabled:opacity-60 whitespace-nowrap transition',
              copiedOk
                ? 'bg-emerald-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            )}
          >
            {copiedOk ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
            {copiedOk ? 'Đã sao chép!' : 'Sao chép (Ctrl+C)'}
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Tải PNG
          </button>
        </div>
      )}
    </div>
  );
};
