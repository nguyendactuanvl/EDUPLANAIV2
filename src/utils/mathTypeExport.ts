import { useState, useEffect, useCallback } from 'react';

/**
 * Safe TypeScript definitions for Electron preload bridge (window.electronAPI).
 * Optional properties ensure zero compilation errors on both Web (Vercel/Vite) and Electron.
 */
export interface ElectronMathTypeExportPayload {
  htmlOrLatexContent: string;
  fileName: string;
}

export interface ElectronMathTypeExportResult {
  success: boolean;
  filePath?: string;
  error?: string;
}

export interface ElectronAPI {
  checkMathTypeAvailable?: () => Promise<boolean>;
  exportMathTypeDocx?: (
    payload: ElectronMathTypeExportPayload
  ) => Promise<ElectronMathTypeExportResult>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export type WordMathExportMode = 'omml' | 'mathtype';

export interface MathTypeExportAttemptResult {
  handled: boolean;
  mode: 'electron-mathtype' | 'fallback-omml' | 'web-latex-docx';
  success: boolean;
  filePath?: string;
  error?: string;
}

export const MATHTYPE_LOADING_MESSAGE = 'Đang chuyển đổi công thức sang MathType...';
export const MATHTYPE_WEB_GUIDE_MESSAGE =
  'Mở file trong Word -> Nhấn Ctrl + A -> Tab MathType -> Toggle TeX để chuyển toàn bộ sang MathType';

const DEFAULT_CHECK_TIMEOUT_MS = 2500;
const DEFAULT_EXPORT_TIMEOUT_MS = 45000;

/**
 * Safely checks whether the app is running inside Electron AND MathType is installed/available.
 * Never throws on Web or older Electron shells.
 */
export async function checkElectronMathTypeAvailable(
  timeoutMs: number = DEFAULT_CHECK_TIMEOUT_MS
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const api = window.electronAPI;
  if (!api || typeof api.checkMathTypeAvailable !== 'function') {
    return false;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race<boolean>([
      Promise.resolve(api.checkMathTypeAvailable()).then((v) => Boolean(v)),
      new Promise<boolean>((resolve) => {
        timer = setTimeout(() => resolve(false), timeoutMs);
      }),
    ]);
    return Boolean(result);
  } catch (err) {
    console.warn('[MathTypeExport] checkMathTypeAvailable failed:', err);
    return false;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Normalizes KaTeX/MathJax-only commands to classic LaTeX commands supported by MathType.
 */
export function normalizeClassicLatexForMathType(tex: string): string {
  if (!tex) return '';
  return tex
    .replace(/\\(?:d|t)frac(?![a-zA-Z])/g, '\\frac')
    .replace(/\\geqslant(?![a-zA-Z])/g, '\\geq')
    .replace(/\\leqslant(?![a-zA-Z])/g, '\\leq')
    .replace(/\\ge\s+slant(?![a-zA-Z])/g, '\\geq')
    .replace(/\\le\s+slant(?![a-zA-Z])/g, '\\leq');
}

function stripOuterMathDelimiters(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/^(?:\$\$|\\\[|\\\(|(?<!\\)\$)+/, '')
    .replace(/(?:\$\$|\\\]|\\\)|(?<!\\)\$)+$/, '')
    .trim();
}

/**
 * Extracts clean HTML content from a rendered DOM element while restoring all KaTeX / MathJax
 * rendered formulas back to standard LaTeX delimiters ($...$ for inline, $$...$$ for display).
 */
export function extractCleanHtmlWithLatex(element: HTMLElement): string {
  if (typeof document === 'undefined' || !element) return '';

  const clone = element.cloneNode(true) as HTMLElement;

  // 1. Remove interactive / non-printable UI chrome
  clone
    .querySelectorAll('.no-print, button, [data-no-export="true"], script:not([type*="math/tex"]), style')
    .forEach((node) => node.remove());

  // 2. Restore KaTeX display blocks -> $$...$$
  clone.querySelectorAll('.katex-display').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const tex = normalizeClassicLatexForMathType(stripOuterMathDelimiters(annotation?.textContent || ''));
    if (tex) {
      node.replaceWith(document.createTextNode(`$$${tex}$$`));
    }
  });

  // 3. Restore KaTeX inline nodes -> $...$
  clone.querySelectorAll('.katex').forEach((node) => {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const tex = normalizeClassicLatexForMathType(stripOuterMathDelimiters(annotation?.textContent || ''));
    if (tex) {
      node.replaceWith(document.createTextNode(`$${tex}$`));
    }
  });

  // 4. Restore MathJax containers (v3 mjx-container) -> $...$ or $$...$$
  clone.querySelectorAll('mjx-container').forEach((node) => {
    const isDisplay =
      node.getAttribute('display') === 'true' ||
      node.getAttribute('jax') === 'CHTML-display' ||
      node.classList.contains('MathJax_Display');
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const rawTex =
      annotation?.textContent ||
      node.getAttribute('data-tex') ||
      node.getAttribute('data-latex') ||
      node.getAttribute('aria-label') ||
      '';
    const tex = normalizeClassicLatexForMathType(stripOuterMathDelimiters(rawTex));
    if (tex) {
      node.replaceWith(document.createTextNode(isDisplay ? `$$${tex}$$` : `$${tex}$`));
    }
  });

  // 5. Restore explicit math script tags or data-tex / data-latex spans
  clone.querySelectorAll('script[type*="math/tex"]').forEach((node) => {
    const isDisplay = /mode\s*=\s*display/i.test(node.getAttribute('type') || '');
    const tex = normalizeClassicLatexForMathType(stripOuterMathDelimiters(node.textContent || ''));
    if (tex) {
      node.replaceWith(document.createTextNode(isDisplay ? `$$${tex}$$` : `$${tex}$`));
    } else {
      node.remove();
    }
  });

  clone.querySelectorAll('[data-tex], [data-latex]').forEach((node) => {
    const rawTex = node.getAttribute('data-tex') || node.getAttribute('data-latex') || '';
    const isDisplay = node.getAttribute('data-display') === 'true' || node.tagName === 'DIV';
    const tex = normalizeClassicLatexForMathType(stripOuterMathDelimiters(rawTex));
    if (tex) {
      node.replaceWith(document.createTextNode(isDisplay ? `$$${tex}$$` : `$${tex}$`));
    }
  });

  // 6. Normalize raw \[...\] and \(...\) inside text nodes to $$...$$ and $...$
  const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    textNodes.push(cur as Text);
  }
  textNodes.forEach((tn) => {
    const val = tn.nodeValue;
    if (!val) return;
    if (/\\\[|\\\(|\\(?:d|t)frac|\\(?:ge|le)qslant/.test(val)) {
      tn.nodeValue = val
        .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => {
          const clean = normalizeClassicLatexForMathType(inner.trim());
          return clean ? `$$${clean}$$` : '';
        })
        .replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => {
          const clean = normalizeClassicLatexForMathType(inner.trim());
          return clean ? `$${clean}$` : '';
        })
        .replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner: string) => {
          const clean = normalizeClassicLatexForMathType(inner.trim());
          return clean ? `$$${clean}$$` : '';
        })
        .replace(/(?<!\$)\$(?!\$)([^$\r\n]+?)(?<!\$)\$(?!\$)/g, (_m, inner: string) => {
          const clean = normalizeClassicLatexForMathType(inner.trim());
          return clean ? `$${clean}$` : '';
        });
    }
  });

  return clone.innerHTML;
}

/**
 * Displays a dedicated loading overlay during Electron MathType conversion.
 */
export function showMathTypeLoadingOverlay(message: string = MATHTYPE_LOADING_MESSAGE): void {
  if (typeof document === 'undefined') return;
  let overlay = document.getElementById('mathtype-electron-loading-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'mathtype-electron-loading-overlay';
    overlay.style.cssText = [
      'position: fixed',
      'inset: 0',
      'background: rgba(15, 23, 42, 0.52)',
      'backdrop-filter: blur(4px)',
      'z-index: 1000010',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'padding: 16px',
    ].join('; ');
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <div style="background: #ffffff; border-radius: 16px; padding: 24px 28px; max-width: 420px; width: 100%; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.28); border: 1px solid #e2e8f0; display: flex; flex-direction: column; align-items: center; text-align: center; font-family: system-ui, -apple-system, sans-serif;">
      <div style="width: 46px; height: 46px; border: 4px solid #4f46e5; border-bottom-color: transparent; border-radius: 50%; animation: mtSpin 0.9s linear infinite;"></div>
      <style>@keyframes mtSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }</style>
      <div style="margin-top: 16px; font-size: 15px; font-weight: 700; color: #0f172a;">${escapeHtml(message)}</div>
      <div style="margin-top: 6px; font-size: 12.5px; color: #64748b; line-height: 1.5;">
        Hệ thống đang kết nối MathType trên máy tính để tạo đối tượng công thức trực tiếp.
      </div>
    </div>
  `;
  overlay.style.display = 'flex';
}

export function hideMathTypeLoadingOverlay(): void {
  if (typeof document === 'undefined') return;
  const overlay = document.getElementById('mathtype-electron-loading-overlay');
  if (overlay) {
    overlay.style.display = 'none';
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface MathTypeToastOptions {
  variant: 'info' | 'success' | 'warning';
  title: string;
  message: string;
  durationMs?: number;
}

/**
 * Displays a sleek, non-blocking floating toast notification (works across every page/modal).
 */
export function showMathTypeToast({
  variant,
  title,
  message,
  durationMs = 10000,
}: MathTypeToastOptions): void {
  if (typeof document === 'undefined') return;

  const existing = document.getElementById('mathtype-export-toast');
  if (existing) existing.remove();

  const palette =
    variant === 'success'
      ? { bg: '#ecfdf5', border: '#6ee7b7', accent: '#059669', titleColor: '#065f46', textColor: '#047857' }
      : variant === 'warning'
      ? { bg: '#fffbeb', border: '#fcd34d', accent: '#d97706', titleColor: '#92400e', textColor: '#b45309' }
      : { bg: '#eef2ff', border: '#a5b4fc', accent: '#4f46e5', titleColor: '#312e81', textColor: '#3730a3' };

  const toast = document.createElement('div');
  toast.id = 'mathtype-export-toast';
  toast.setAttribute('role', 'status');
  toast.style.cssText = [
    'position: fixed',
    'right: 20px',
    'bottom: 20px',
    'z-index: 1000020',
    'max-width: 440px',
    'width: calc(100vw - 32px)',
    `background: ${palette.bg}`,
    `border: 1px solid ${palette.border}`,
    'border-radius: 14px',
    'box-shadow: 0 14px 36px rgba(15, 23, 42, 0.18)',
    'padding: 14px 16px',
    'font-family: system-ui, -apple-system, sans-serif',
    'display: flex',
    'align-items: flex-start',
    'gap: 12px',
    'transition: opacity 0.2s ease, transform 0.2s ease',
  ].join('; ');

  const iconSvg =
    variant === 'success'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
      : variant === 'warning'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;

  toast.innerHTML = `
    <div style="flex-shrink: 0; margin-top: 1px;">${iconSvg}</div>
    <div style="flex: 1; min-width: 0;">
      <div style="font-size: 13.5px; font-weight: 700; color: ${palette.titleColor}; line-height: 1.35;">${escapeHtml(title)}</div>
      <div style="margin-top: 4px; font-size: 12.5px; color: ${palette.textColor}; line-height: 1.5; word-break: break-word;">${escapeHtml(message)}</div>
    </div>
    <button id="mathtype-toast-close" type="button" aria-label="Đóng" style="flex-shrink: 0; background: transparent; border: none; color: ${palette.titleColor}; opacity: 0.7; cursor: pointer; font-size: 18px; line-height: 1; padding: 0 2px;">&times;</button>
  `;

  document.body.appendChild(toast);

  const dismiss = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 180);
  };

  const closeBtn = toast.querySelector('#mathtype-toast-close');
  closeBtn?.addEventListener('click', dismiss);

  if (durationMs > 0) {
    setTimeout(() => {
      if (document.body.contains(toast)) dismiss();
    }, durationMs);
  }
}

/**
 * Case B concise guide toast (Web or machine without MathType installed).
 */
export function showMathTypeWebGuideToast(): void {
  showMathTypeToast({
    variant: 'info',
    title: 'Đã tải file Word (.docx) giữ nguyên công thức LaTeX ($...$ / $$...$$)',
    message: MATHTYPE_WEB_GUIDE_MESSAGE,
    durationMs: 12000,
  });
}

/**
 * Case A fallback notice toast when Electron MathType conversion fails or times out.
 */
export function showMathTypeFallbackToast(reason?: string): void {
  showMathTypeToast({
    variant: 'warning',
    title: 'Đã tự động chuyển sang xuất Word chuẩn Equation (OMML)',
    message: reason
      ? `Chuyển đổi tự động sang MathType chưa hoàn tất (${reason}). Hệ thống đã tự động tải về bản Word Equation (OMML) để thầy cô dùng ngay.`
      : 'Chuyển đổi tự động sang MathType không thành công hoặc quá thời gian. Hệ thống đã tự động tải về bản Word Equation (OMML) để thầy cô dùng ngay.',
    durationMs: 9000,
  });
}

/**
 * Case A success notice toast when Electron MathType conversion succeeds.
 */
export function showMathTypeElectronSuccessToast(filePath?: string): void {
  showMathTypeToast({
    variant: 'success',
    title: 'Xuất file Word chuẩn MathType thành công!',
    message: filePath
      ? `Toàn bộ công thức đã được chuyển đổi sang đối tượng MathType thật và lưu tại: ${filePath}`
      : 'Toàn bộ công thức đã được chuyển đổi tự động sang đối tượng MathType thật.',
    durationMs: 7000,
  });
}

export interface RunElectronMathTypeOptions {
  element: HTMLElement;
  fileName: string;
  htmlOrLatexContent?: string;
  timeoutMs?: number;
  fallbackToOmml: () => Promise<unknown>;
  onStatusChange?: (status: string | null) => void;
}

/**
 * Case A orchestrator:
 * - Checks window.electronAPI.checkMathTypeAvailable() and window.electronAPI.exportMathTypeDocx.
 * - If unavailable (Web or MathType not installed), returns { handled: false } so caller executes Case B.
 * - If available, displays "Đang chuyển đổi công thức sang MathType...", invokes Electron conversion
 *   with timeout protection, and automatically falls back to OMML + notifies user if it fails or times out.
 */
export async function runElectronMathTypeExportIfAvailable(
  options: RunElectronMathTypeOptions
): Promise<MathTypeExportAttemptResult> {
  const available = await checkElectronMathTypeAvailable();
  const exportFn = typeof window !== 'undefined' ? window.electronAPI?.exportMathTypeDocx : undefined;

  if (!available || typeof exportFn !== 'function') {
    return {
      handled: false,
      mode: 'web-latex-docx',
      success: false,
    };
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_EXPORT_TIMEOUT_MS;
  const cleanFileName = options.fileName.toLowerCase().endsWith('.docx')
    ? options.fileName
    : `${options.fileName.replace(/\.(docx?|DOCX?)$/i, '')}.docx`;

  showMathTypeLoadingOverlay(MATHTYPE_LOADING_MESSAGE);
  options.onStatusChange?.(MATHTYPE_LOADING_MESSAGE);

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const htmlOrLatexContent =
      options.htmlOrLatexContent ?? extractCleanHtmlWithLatex(options.element);

    const result = await Promise.race<ElectronMathTypeExportResult>([
      Promise.resolve(exportFn({ htmlOrLatexContent, fileName: cleanFileName })),
      new Promise<ElectronMathTypeExportResult>((resolve) => {
        timer = setTimeout(
          () =>
            resolve({
              success: false,
              error: 'quá thời gian phản hồi',
            }),
          timeoutMs
        );
      }),
    ]);

    if (result?.success) {
      hideMathTypeLoadingOverlay();
      options.onStatusChange?.(null);
      showMathTypeElectronSuccessToast(result.filePath);
      return {
        handled: true,
        mode: 'electron-mathtype',
        success: true,
        filePath: result.filePath,
      };
    }

    const reason = result?.error || 'lỗi xử lý MathType';
    console.warn('[MathTypeExport] Electron exportMathTypeDocx failed, falling back to OMML:', reason);
    hideMathTypeLoadingOverlay();
    options.onStatusChange?.(null);
    showMathTypeFallbackToast(reason);
    await options.fallbackToOmml();
    return {
      handled: true,
      mode: 'fallback-omml',
      success: true,
      error: reason,
    };
  } catch (err: any) {
    const reason = err?.message || 'lỗi kết nối Electron';
    console.error('[MathTypeExport] Electron exportMathTypeDocx threw, falling back to OMML:', err);
    hideMathTypeLoadingOverlay();
    options.onStatusChange?.(null);
    showMathTypeFallbackToast(reason);
    await options.fallbackToOmml();
    return {
      handled: true,
      mode: 'fallback-omml',
      success: true,
      error: reason,
    };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    hideMathTypeLoadingOverlay();
    options.onStatusChange?.(null);
  }
}

/**
 * Reusable React hook for UI components to query Electron MathType availability
 * and display live loading state when exporting MathType .docx files.
 */
export function useMathTypeExport() {
  const [isElectronMathTypeAvailable, setIsElectronMathTypeAvailable] = useState<boolean>(false);
  const [isCheckingMathType, setIsCheckingMathType] = useState<boolean>(true);
  const [isExportingMathType, setIsExportingMathType] = useState<boolean>(false);
  const [mathTypeStatusMessage, setMathTypeStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    checkElectronMathTypeAvailable()
      .then((ok) => {
        if (active) setIsElectronMathTypeAvailable(ok);
      })
      .finally(() => {
        if (active) setIsCheckingMathType(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runWithMathTypeState = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T> => {
      setIsExportingMathType(true);
      if (isElectronMathTypeAvailable) {
        setMathTypeStatusMessage(MATHTYPE_LOADING_MESSAGE);
      }
      try {
        return await task();
      } finally {
        setIsExportingMathType(false);
        setMathTypeStatusMessage(null);
      }
    },
    [isElectronMathTypeAvailable]
  );

  return {
    isElectronMathTypeAvailable,
    isCheckingMathType,
    isExportingMathType,
    mathTypeStatusMessage,
    runWithMathTypeState,
  };
}
