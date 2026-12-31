import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Presentation,
  PenTool,
  Palette,
  X,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  EyeOff,
  Eye,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Columns2,
  Rows2,
  AlignJustify,
} from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';
import { MathView } from './MathView';
import { PresentationDrawingOverlay } from './PresentationDrawingOverlay';
import {
  DottedPaperStyle,
  SlideDottedLinesSection,
  SplitDividerHandle,
  SplitNotesPanel,
  SplitOrientation,
} from './PresentationTeachingNotes';

export interface PresentationSlideItem {
  /** Optional short badge/label for the slide indicator */
  label?: string;
  /** Main markdown/LaTeX slide content */
  content: string;
  /** Optional answer & detailed solution revealed on demand during teaching */
  solution?: string;
}

export interface ClassroomPresentationModalProps {
  isOpen: boolean;
  title?: string;
  slides: PresentationSlideItem[];
  initialSlideIndex?: number;
  initialShowSolution?: boolean;
  onClose: () => void;
}

const PRESENTATION_COLOR_PRESETS = [
  { id: 'whiteboard', label: 'Bảng trắng', bg: '#ffffff', text: '#0f172a', theme: 'light' as const },
  { id: 'darkboard', label: 'Bảng đen', bg: '#0b1120', text: '#f8fafc', theme: 'dark' as const },
  { id: 'chalkboard', label: 'Bảng xanh', bg: '#0f3d2e', text: '#f8fafc', theme: 'dark' as const },
  { id: 'sepia', label: 'Giấy kem', bg: '#fdf6e3', text: '#1f2937', theme: 'light' as const },
  { id: 'contrast', label: 'Đen - Vàng', bg: '#000000', text: '#fde047', theme: 'dark' as const },
  { id: 'navy', label: 'Xanh đậm', bg: '#0f2942', text: '#e0f2fe', theme: 'dark' as const },
];

/**
 * Splits a markdown worksheet/document cleanly into classroom slides
 * (mirrors the presentation splitter used in Exercise Solver).
 */
export function splitMarkdownIntoPresentationSlides(rawContent: string): string[] {
  const raw = String(rawContent || '').trim();
  if (!raw) return [];
  const h2Parts = raw.split(/(?=\n##\s)/g).filter((p) => p.trim());
  const refined: string[] = [];
  for (const part of h2Parts) {
    const h3QuestionMatches = part.match(/\n###\s+(?:Câu|Bài|Question|Part|Phần)\b/gi);
    if (h3QuestionMatches && h3QuestionMatches.length >= 2) {
      const subParts = part
        .split(/(?=\n###\s+(?:Câu|Bài|Question|Part|Phần)\b)/gi)
        .filter((p) => p.trim());
      refined.push(...subParts);
    } else {
      refined.push(part);
    }
  }
  return refined.length > 0 ? refined : [raw];
}

export const ClassroomPresentationModal: React.FC<ClassroomPresentationModalProps> = ({
  isOpen,
  title = 'Trình chiếu Phiếu học tập',
  slides,
  initialSlideIndex = 0,
  initialShowSolution = false,
  onClose,
}) => {
  const [currentSlide, setCurrentSlide] = useState(initialSlideIndex);
  const [presentationFontScale, setPresentationFontScale] = useState(115);
  const [presentationZoomInput, setPresentationZoomInput] = useState('115');
  const [presentationPresetId, setPresentationPresetId] = useState<string>('whiteboard');
  const [presentationBgColor, setPresentationBgColor] = useState<string>('#ffffff');
  const [presentationTextColor, setPresentationTextColor] = useState<string>('#0f172a');
  const [presentationTheme, setPresentationTheme] = useState<'light' | 'dark'>('light');
  const [showPresentationColorPanel, setShowPresentationColorPanel] = useState(false);
  const [isPresentationChromeHidden, setIsPresentationChromeHidden] = useState(false);
  const [isPresentationDrawingOpen, setIsPresentationDrawingOpen] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [showSolutionOnSlide, setShowSolutionOnSlide] = useState(initialShowSolution);
  const [dottedRowsBySlide, setDottedRowsBySlide] = useState<Record<number, number>>({});
  const [dottedPaperStyle, setDottedPaperStyle] = useState<DottedPaperStyle>('dotted');
  const [dottedSpacingId, setDottedSpacingId] = useState<'compact' | 'normal' | 'wide'>('normal');
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [splitOrientation, setSplitOrientation] = useState<SplitOrientation>('vertical');
  const [splitPercent, setSplitPercent] = useState(50);

  const presentationOverlayRef = useRef<HTMLDivElement | null>(null);
  const presentationScrollRef = useRef<HTMLDivElement | null>(null);
  const presentationStageRef = useRef<HTMLDivElement | null>(null);

  // Sync initial slide index and solution visibility whenever reopened
  useEffect(() => {
    if (isOpen) {
      const clampedIdx = Math.max(0, Math.min(Math.max(0, slides.length - 1), initialSlideIndex));
      setCurrentSlide(clampedIdx);
      setShowSolutionOnSlide(initialShowSolution);
      setShowPresentationColorPanel(false);
      setIsPresentationChromeHidden(false);
      setIsPresentationDrawingOpen(false);
      setDottedRowsBySlide({});
      setIsSplitMode(false);
      setSplitPercent(50);
    }
  }, [isOpen, initialSlideIndex, initialShowSolution, slides.length]);

  const isPresentationBgDark = useMemo(() => {
    const hex = (presentationBgColor || '#ffffff').replace('#', '').trim();
    if (hex.length !== 6) return presentationTheme === 'dark';
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return presentationTheme === 'dark';
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance < 0.5;
  }, [presentationBgColor, presentationTheme]);

  const applyPresentationPreset = (presetId: string) => {
    const found = PRESENTATION_COLOR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setPresentationPresetId(found.id);
    setPresentationBgColor(found.bg);
    setPresentationTextColor(found.text);
    setPresentationTheme(found.theme);
  };

  const applyPresentationZoom = (nextScale: number) => {
    const clamped = Math.max(40, Math.min(600, Math.round(nextScale)));
    setPresentationFontScale(clamped);
    setPresentationZoomInput(String(clamped));
  };

  const toggleBrowserFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = presentationOverlayRef.current || document.documentElement;
        if (target.requestFullscreen) {
          await target.requestFullscreen();
        }
      }
    } catch {
      setIsPresentationChromeHidden((prev) => !prev);
    }
  };

  const handleClose = () => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setIsPresentationChromeHidden(false);
    setShowPresentationColorPanel(false);
    setIsPresentationDrawingOpen(false);
    onClose();
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Clamp slide index if slide count shrinks
  useEffect(() => {
    if (currentSlide >= slides.length && slides.length > 0) {
      setCurrentSlide(0);
    }
  }, [slides.length, currentSlide]);

  // Scroll viewport to top on slide switch
  useEffect(() => {
    if (isOpen && presentationScrollRef.current) {
      presentationScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [isOpen, currentSlide]);

  const activeSlide = slides[currentSlide];
  const hasCurrentSolution = Boolean(activeSlide?.solution && activeSlide.solution.trim().length > 0);
  const hasAnySolution = useMemo(
    () => slides.some((s) => Boolean(s.solution && s.solution.trim().length > 0)),
    [slides]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen || slides.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement)?.blur();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (showPresentationColorPanel) {
          setShowPresentationColorPanel(false);
        } else {
          handleClose();
        }
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentSlide((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentSlide((prev) => Math.max(0, prev - 1));
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setPresentationFontScale((prev) => {
          const next = Math.min(600, prev + 15);
          setPresentationZoomInput(String(next));
          return next;
        });
      } else if (e.key === '-') {
        e.preventDefault();
        setPresentationFontScale((prev) => {
          const next = Math.max(40, prev - 15);
          setPresentationZoomInput(String(next));
          return next;
        });
      } else if (e.key === '0') {
        applyPresentationZoom(100);
      } else if (e.key === 'h' || e.key === 'H') {
        setIsPresentationChromeHidden((prev) => !prev);
      } else if ((e.key === 'd' || e.key === 'D') && hasAnySolution) {
        setShowSolutionOnSlide((prev) => !prev);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setDottedRowsBySlide((prev) => {
          const cur = prev[currentSlide] || 0;
          return { ...prev, [currentSlide]: cur > 0 ? cur + 3 : 6 };
        });
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setIsSplitMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, slides.length, showPresentationColorPanel, hasAnySolution, currentSlide]);

  if (!isOpen || slides.length === 0 || !activeSlide) return null;

  const combinedSlideMarkdown =
    showSolutionOnSlide && hasCurrentSolution
      ? `${activeSlide.content}\n\n---\n\n### 💡 Đáp án & Hướng dẫn giải\n\n${activeSlide.solution}`
      : activeSlide.content;

  return (
    <div
      ref={presentationOverlayRef}
      className={`fixed inset-0 z-[70] flex flex-col pres-overlay ${
        isPresentationBgDark ? 'pres-tone-dark' : 'pres-tone-light'
      }`}
      style={{
        ['--pres-scale' as string]: String(presentationFontScale / 100),
        ['--pres-bg' as string]: presentationBgColor,
        ['--pres-text' as string]: presentationTextColor,
        ['--pres-heading' as string]:
          presentationPresetId === 'whiteboard'
            ? '#1d4ed8'
            : presentationPresetId === 'sepia'
              ? '#b45309'
              : presentationPresetId === 'contrast'
                ? '#ffffff'
                : isPresentationBgDark
                  ? '#7dd3fc'
                  : presentationTextColor,
        ['--pres-subheading' as string]:
          presentationPresetId === 'whiteboard'
            ? '#047857'
            : presentationPresetId === 'contrast'
              ? '#fde047'
              : isPresentationBgDark
                ? '#6ee7b7'
                : presentationTextColor,
        ['--pres-border' as string]: isPresentationBgDark
          ? 'rgba(255,255,255,0.22)'
          : 'rgba(15,23,42,0.18)',
        ['--pres-surface' as string]: isPresentationBgDark
          ? 'rgba(255,255,255,0.08)'
          : 'rgba(15,23,42,0.05)',
      }}
    >
      <style>{`
        .pres-overlay {
          background-color: var(--pres-bg, #ffffff) !important;
          color: var(--pres-text, #0f172a) !important;
        }
        .pres-overlay .pres-header,
        .pres-overlay .pres-footer {
          background-color: ${isPresentationBgDark ? 'rgba(9, 14, 26, 0.94)' : 'rgba(255, 255, 255, 0.96)'} !important;
          color: ${isPresentationBgDark ? '#f8fafc' : '#0f172a'} !important;
          border-color: ${isPresentationBgDark ? 'rgba(148, 163, 184, 0.28)' : '#cbd5e1'} !important;
          backdrop-filter: blur(8px);
        }
        .pres-overlay .pres-card {
          background-color: var(--pres-bg, #ffffff) !important;
          color: var(--pres-text, #0f172a) !important;
          border-color: transparent !important;
          box-shadow: none !important;
        }
        .pres-overlay .pres-slide-content,
        .pres-overlay .pres-slide-content .math-view-container,
        .pres-overlay .pres-slide-content p,
        .pres-overlay .pres-slide-content div:not(.svg-wrapper):not(.svg-wrapper *),
        .pres-overlay .pres-slide-content span:not(.svg-wrapper):not(.svg-wrapper *),
        .pres-overlay .pres-slide-content li,
        .pres-overlay .pres-slide-content ul,
        .pres-overlay .pres-slide-content ol,
        .pres-overlay .pres-slide-content .choice-label,
        .pres-overlay .pres-slide-content .choice-text,
        .pres-overlay .pres-slide-content td,
        .pres-overlay .pres-slide-content th {
          color: var(--pres-text, #0f172a) !important;
        }
        .pres-overlay .pres-slide-content strong,
        .pres-overlay .pres-slide-content b {
          color: var(--pres-text, #0f172a) !important;
          font-weight: 800 !important;
        }
        .pres-overlay .pres-slide-content h1,
        .pres-overlay .pres-slide-content h2 {
          color: var(--pres-heading, #1d4ed8) !important;
          border-bottom: 3px solid var(--pres-border) !important;
          padding-bottom: 0.55rem !important;
          margin-bottom: 1.25rem !important;
          font-weight: 800 !important;
        }
        .pres-overlay .pres-slide-content h3,
        .pres-overlay .pres-slide-content h4 {
          color: var(--pres-subheading, #047857) !important;
          font-weight: 700 !important;
          margin-top: 1.15rem !important;
          margin-bottom: 0.65rem !important;
        }
        .pres-overlay .pres-slide-content hr {
          border-color: var(--pres-border) !important;
          margin: 1.4rem 0 !important;
        }
        .pres-overlay .pres-slide-content blockquote {
          background-color: var(--pres-surface) !important;
          border-left: 5px solid var(--pres-heading) !important;
          color: var(--pres-text) !important;
          padding: 0.85rem 1.2rem !important;
          border-radius: 0 0.75rem 0.75rem 0 !important;
        }
        .pres-overlay .pres-slide-content table {
          background-color: transparent !important;
          border-color: var(--pres-border) !important;
          display: table !important;
          width: auto !important;
          min-width: min(100%, 440px);
          max-width: 100%;
          border-collapse: collapse !important;
          margin: 1.15rem auto !important;
        }
        .pres-overlay .pres-slide-content th {
          background-color: var(--pres-surface) !important;
          border: 1px solid var(--pres-border) !important;
          color: var(--pres-text) !important;
          padding: 0.65rem 1.05rem !important;
          text-align: center;
        }
        .pres-overlay .pres-slide-content td {
          background-color: transparent !important;
          border: 1px solid var(--pres-border) !important;
          color: var(--pres-text) !important;
          padding: 0.65rem 1.05rem !important;
          text-align: center;
        }
        .pres-overlay .pres-slide-content mjx-container,
        .pres-overlay .pres-slide-content mjx-container svg,
        .pres-overlay .pres-slide-content mjx-container * {
          color: var(--pres-text) !important;
        }
        .pres-overlay .pres-slide-content .svg-wrapper {
          margin: 1.25rem auto !important;
          width: 100%;
        }
        .pres-overlay .pres-slide-content .svg-wrapper .no-print {
          display: none !important;
        }
        .pres-overlay .pres-slide-content .svg-wrapper svg.bbt-svg {
          width: min(100%, calc(660px * var(--pres-scale, 1))) !important;
          height: auto !important;
          margin: 0 auto !important;
          display: block !important;
        }
        .pres-overlay.pres-tone-dark .pres-slide-content .svg-wrapper > div,
        .pres-overlay.pres-tone-dark .pres-slide-content .svg-wrapper > span {
          background-color: #ffffff !important;
          color: #0f172a !important;
          border: 2px solid rgba(255, 255, 255, 0.25) !important;
          padding: 1rem 1.25rem !important;
          border-radius: 0.9rem !important;
          box-shadow: 0 12px 30px -8px rgba(0, 0, 0, 0.45) !important;
        }
        .pres-overlay.pres-tone-dark .pres-slide-content img {
          background-color: #ffffff !important;
          padding: 0.35rem !important;
          border-radius: 0.75rem !important;
        }
        .pres-overlay.pres-tone-light .pres-slide-content .svg-wrapper > div,
        .pres-overlay.pres-tone-light .pres-slide-content .svg-wrapper > span {
          background-color: #ffffff !important;
          color: #0f172a !important;
          border: 1.5px solid #cbd5e1 !important;
          padding: 0.9rem 1.15rem !important;
          border-radius: 0.85rem !important;
          box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.14) !important;
        }
        .pres-slide-content {
          font-size: calc(1.38rem * var(--pres-scale, 1)) !important;
          line-height: 1.78 !important;
          letter-spacing: 0.005em;
          word-break: break-word;
        }
        .pres-slide-content .math-view-container {
          font-size: inherit !important;
          line-height: inherit !important;
        }
        .pres-slide-content h1,
        .pres-slide-content h2 {
          font-size: calc(2.05rem * var(--pres-scale, 1)) !important;
          line-height: 1.28 !important;
        }
        .pres-slide-content h3,
        .pres-slide-content h4 {
          font-size: calc(1.62rem * var(--pres-scale, 1)) !important;
          line-height: 1.35 !important;
        }
        .pres-slide-content table {
          font-size: calc(1.12rem * var(--pres-scale, 1)) !important;
        }
        .pres-slide-content mjx-container:not([display="true"]) {
          display: inline !important;
          font-size: 1.04em !important;
          max-width: none !important;
          overflow: visible !important;
          vertical-align: baseline !important;
          margin: 0 0.04em !important;
          line-height: normal !important;
        }
        .pres-slide-content mjx-container[display="true"] {
          display: block !important;
          font-size: calc(1.42rem * var(--pres-scale, 1)) !important;
          max-width: 100%;
          overflow-x: auto;
          overflow-y: visible;
          margin: 1.1rem 0 !important;
          padding: 0.25rem 0 !important;
          scrollbar-width: thin;
        }
      `}</style>

      {/* Top Classroom Toolbar */}
      {!isPresentationChromeHidden && (
        <div className="pres-header relative flex flex-wrap items-center justify-between gap-2 px-3 py-2 md:px-5 border-b shadow-xs shrink-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-1.5 rounded-lg shrink-0 ${
                !isPresentationBgDark ? 'bg-blue-50 text-blue-700' : 'bg-blue-950/80 text-sky-300'
              }`}
            >
              <Presentation className="w-4 h-4 md:w-5 md:h-5" />
            </div>
            <div className="min-w-0">
              <h3
                className={`font-bold text-sm md:text-base leading-tight truncate ${
                  !isPresentationBgDark ? 'text-slate-900' : 'text-white'
                }`}
              >
                {title}
                {activeSlide.label ? ` — ${activeSlide.label}` : ''}
              </h3>
              <p
                className={`text-[11px] font-medium ${
                  !isPresentationBgDark ? 'text-slate-600' : 'text-slate-300'
                }`}
              >
                Trang {currentSlide + 1}/{slides.length} • ←/→ chuyển trang • +/- phóng to
                {hasAnySolution ? ' • D đáp án' : ''} • N dòng chấm • S chia 1/2 • W viết/vẽ • L laser • H ẩn thanh
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            {/* Reveal / Hide Answer & Solution toggle when slide has solution */}
            {hasAnySolution && (
              <button
                type="button"
                onClick={() => setShowSolutionOnSlide((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  showSolutionOnSlide
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-xs'
                    : !isPresentationBgDark
                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                      : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border-emerald-500/50'
                }`}
                title="Hiện / Ẩn đáp án và lời giải chi tiết khi giảng bài (Phím D)"
              >
                <Lightbulb className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {showSolutionOnSlide ? 'Ẩn đáp án' : 'Hiện đáp án'}
                </span>
              </button>
            )}

            {/* Whiteboard Drawing Toggle */}
            <button
              type="button"
              onClick={() => {
                setShowPresentationColorPanel(false);
                setIsPresentationDrawingOpen((prev) => !prev);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                isPresentationDrawingOpen
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 shadow-xs'
                  : !isPresentationBgDark
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-500/50'
              }`}
              title="Viết, vẽ trực tiếp lên màn hình chiếu bằng chuột, cảm ứng hoặc bút stylus (Phím W)"
            >
              <PenTool className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isPresentationDrawingOpen ? 'Đang viết / vẽ' : 'Viết / Vẽ'}
              </span>
            </button>

            {/* Add Dotted Note Lines Directly on Slide */}
            <button
              type="button"
              onClick={() => {
                setDottedRowsBySlide((prev) => {
                  const cur = prev[currentSlide] || 0;
                  const next = cur > 0 ? Math.min(40, cur + 3) : 6;
                  return { ...prev, [currentSlide]: next };
                });
                window.setTimeout(() => {
                  const el = presentationStageRef.current?.querySelector('[data-dotted-lines-section="true"]');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }, 80);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                (dottedRowsBySlide[currentSlide] || 0) > 0
                  ? 'bg-violet-600 hover:bg-violet-700 text-white border-violet-500 shadow-xs'
                  : !isPresentationBgDark
                    ? 'bg-violet-50 hover:bg-violet-100 text-violet-900 border-violet-300'
                    : 'bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 border-violet-500/50'
              }`}
              title="Tạo / thêm dòng chấm ngay bên dưới bài chiếu để ghi chú giảng giải (Phím N)"
            >
              <AlignJustify className="w-4 h-4" />
              <span className="hidden sm:inline">
                {(dottedRowsBySlide[currentSlide] || 0) > 0
                  ? `+ Dòng chấm (${dottedRowsBySlide[currentSlide]})`
                  : 'Dòng chấm'}
              </span>
            </button>

            {/* Split 1/2 Screen Teaching Notes Toggle + Dọc/Ngang Switch */}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowPresentationColorPanel(false);
                  setIsSplitMode((prev) => !prev);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  isSplitMode
                    ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-500 shadow-xs'
                    : !isPresentationBgDark
                      ? 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-300'
                      : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border-sky-500/50'
                }`}
                title="Chia 1/2 màn hình: một bên bài chiếu, một bên bảng ghi chú giảng bài (Phím S)"
              >
                {splitOrientation === 'horizontal' ? (
                  <Rows2 className="w-4 h-4" />
                ) : (
                  <Columns2 className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">
                  {isSplitMode ? 'Chia 1/2' : 'Chia 1/2'}
                </span>
              </button>
              {isSplitMode && (
                <div
                  className={`inline-flex rounded-lg border overflow-hidden ${
                    !isPresentationBgDark
                      ? 'border-sky-300 bg-sky-50'
                      : 'border-sky-700 bg-slate-800'
                  }`}
                  title="Chọn hướng chia 1/2 màn hình"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSplitOrientation('vertical');
                      setSplitPercent(50);
                    }}
                    className={`px-2 py-1.5 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      splitOrientation === 'vertical'
                        ? 'bg-sky-600 text-white'
                        : !isPresentationBgDark
                          ? 'text-sky-900 hover:bg-sky-100'
                          : 'text-sky-200 hover:bg-slate-700'
                    }`}
                    title="Chia dọc (Trái / Phải)"
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Dọc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSplitOrientation('horizontal');
                      setSplitPercent(50);
                    }}
                    className={`px-2 py-1.5 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      splitOrientation === 'horizontal'
                        ? 'bg-sky-600 text-white'
                        : !isPresentationBgDark
                          ? 'text-sky-900 hover:bg-sky-100'
                          : 'text-sky-200 hover:bg-slate-700'
                    }`}
                    title="Chia ngang (Trên / Dưới)"
                  >
                    <Rows2 className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Ngang</span>
                  </button>
                </div>
              )}
            </div>

            {/* Color & Theme Customizer */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowPresentationColorPanel((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  showPresentationColorPanel
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : !isPresentationBgDark
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                }`}
                title="Tùy chỉnh màu nền chiếu và màu chữ"
              >
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">Màu nền / Chữ</span>
                <span
                  className="w-3.5 h-3.5 rounded-full border border-slate-400 inline-block shrink-0"
                  style={{ backgroundColor: presentationBgColor }}
                />
                <span
                  className="w-3.5 h-3.5 rounded-full border border-slate-400 inline-block shrink-0 -ml-1.5"
                  style={{ backgroundColor: presentationTextColor }}
                />
              </button>

              {showPresentationColorPanel && (
                <div
                  className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-300 bg-white text-slate-900 shadow-2xl p-4 z-50 space-y-3.5"
                  style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-indigo-600" />
                      Tùy chỉnh Màu nền &amp; Màu chữ trình chiếu
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPresentationColorPanel(false)}
                      className="p-1 text-slate-500 hover:text-slate-800 rounded cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">
                      Bảng màu gợi ý cho lớp học
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {PRESENTATION_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPresentationPreset(preset.id)}
                          className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                            presentationPresetId === preset.id
                              ? 'ring-2 ring-indigo-600 border-indigo-600'
                              : 'border-slate-200 hover:border-slate-400'
                          }`}
                          style={{ backgroundColor: preset.bg, color: preset.text }}
                        >
                          <span className="truncate">{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200">
                    <label className="flex flex-col gap-1.5 cursor-pointer">
                      <span className="text-[11px] font-bold text-slate-700">
                        Màu nền chiếu tùy chọn
                      </span>
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50">
                        <input
                          type="color"
                          value={presentationBgColor}
                          onChange={(e) => {
                            setPresentationBgColor(e.target.value);
                            setPresentationPresetId('custom');
                          }}
                          className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="text-xs font-mono font-semibold text-slate-700 uppercase">
                          {presentationBgColor}
                        </span>
                      </div>
                    </label>

                    <label className="flex flex-col gap-1.5 cursor-pointer">
                      <span className="text-[11px] font-bold text-slate-700">
                        Màu chữ &amp; công thức
                      </span>
                      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50">
                        <input
                          type="color"
                          value={presentationTextColor}
                          onChange={(e) => {
                            setPresentationTextColor(e.target.value);
                            setPresentationPresetId('custom');
                          }}
                          className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="text-xs font-mono font-semibold text-slate-700 uppercase">
                          {presentationTextColor}
                        </span>
                      </div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-500">
                      Công thức Toán tự đồng bộ theo màu chữ.
                    </span>
                    <button
                      type="button"
                      onClick={() => applyPresentationPreset('whiteboard')}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Mặc định
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Unlimited Custom Zoom Controls */}
            <div
              className={`inline-flex items-center rounded-lg border overflow-hidden ${
                !isPresentationBgDark
                  ? 'bg-slate-100 border-slate-300 text-slate-900'
                  : 'bg-slate-800 border-slate-600 text-white'
              }`}
            >
              <button
                type="button"
                onClick={() => applyPresentationZoom(presentationFontScale - 15)}
                className={`px-2 py-1.5 text-xs md:text-sm font-bold flex items-center gap-0.5 cursor-pointer transition-colors ${
                  !isPresentationBgDark ? 'hover:bg-slate-200' : 'hover:bg-slate-700'
                }`}
                title="Thu nhỏ cỡ chữ (-)"
              >
                <ZoomOut className="w-3.5 h-3.5" /> A-
              </button>

              <div
                className={`flex items-center border-x px-1.5 ${
                  !isPresentationBgDark
                    ? 'border-slate-300 bg-white'
                    : 'border-slate-600 bg-slate-900'
                }`}
              >
                <input
                  type="range"
                  min={50}
                  max={350}
                  step={5}
                  value={Math.min(350, Math.max(50, presentationFontScale))}
                  onChange={(e) => applyPresentationZoom(Number(e.target.value))}
                  className="hidden lg:block w-20 xl:w-24 accent-blue-600 cursor-pointer mr-1.5"
                  title="Kéo để chỉnh tỷ lệ thu phóng nhanh (50% - 350%)"
                />
                <input
                  type="number"
                  min={40}
                  max={600}
                  step={10}
                  value={presentationZoomInput}
                  onChange={(e) => {
                    setPresentationZoomInput(e.target.value);
                    const num = parseInt(e.target.value, 10);
                    if (!Number.isNaN(num) && num >= 40 && num <= 600) {
                      setPresentationFontScale(num);
                    }
                  }}
                  onBlur={() => {
                    const num = parseInt(presentationZoomInput, 10);
                    if (Number.isNaN(num)) {
                      setPresentationZoomInput(String(presentationFontScale));
                    } else {
                      applyPresentationZoom(num);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const num = parseInt(presentationZoomInput, 10);
                      if (!Number.isNaN(num)) applyPresentationZoom(num);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  className={`w-12 py-1 text-center text-xs md:text-sm font-extrabold bg-transparent focus:outline-none ${
                    !isPresentationBgDark ? 'text-slate-900' : 'text-white'
                  }`}
                  title="Nhập tỷ lệ phóng to tùy ý (40% - 600%)"
                />
                <span
                  className={`text-xs font-bold pr-1 ${
                    !isPresentationBgDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  %
                </span>
              </div>

              <button
                type="button"
                onClick={() => applyPresentationZoom(presentationFontScale + 15)}
                className={`px-2 py-1.5 text-xs md:text-sm font-bold flex items-center gap-0.5 cursor-pointer transition-colors ${
                  !isPresentationBgDark ? 'hover:bg-slate-200' : 'hover:bg-slate-700'
                }`}
                title="Phóng to cỡ chữ (+)"
              >
                <ZoomIn className="w-3.5 h-3.5" /> A+
              </button>
            </div>

            {/* Quick Zoom Jumps */}
            <div className="hidden xl:inline-flex items-center gap-1">
              {[100, 150, 200, 250].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyPresentationZoom(pct)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-colors ${
                    presentationFontScale === pct
                      ? 'bg-blue-600 text-white border-blue-600'
                      : !isPresentationBgDark
                        ? 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                  }`}
                  title={`Đặt cỡ chữ ${pct}%`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            {/* Hide Toolbar */}
            <button
              type="button"
              onClick={() => {
                setShowPresentationColorPanel(false);
                setIsPresentationChromeHidden(true);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                !isPresentationBgDark
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-600'
              }`}
              title="Ẩn thanh công cụ để tối đa hóa diện tích màn hình chiếu (phím H)"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tối đa</span>
            </button>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleBrowserFullscreen}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border cursor-pointer transition-colors ${
                isBrowserFullscreen
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : !isPresentationBgDark
                    ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                    : 'bg-sky-950/80 hover:bg-sky-900 text-sky-200 border-sky-700'
              }`}
              title={
                isBrowserFullscreen
                  ? 'Thoát toàn màn hình trình duyệt'
                  : 'Mở toàn màn hình trình duyệt (Fullscreen)'
              }
            >
              {isBrowserFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
              <span className="hidden md:inline">
                {isBrowserFullscreen ? 'Thu gọn' : 'Toàn màn hình'}
              </span>
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={handleClose}
              className={`px-2.5 py-1.5 rounded-lg font-bold text-xs md:text-sm flex items-center gap-1 transition-colors cursor-pointer border ${
                !isPresentationBgDark
                  ? 'bg-red-50 hover:bg-red-100 text-red-700 border-red-200'
                  : 'bg-red-950/70 hover:bg-red-900 text-red-200 border-red-800'
              }`}
              title="Đóng trình chiếu (Esc)"
            >
              <X className="w-4 h-4" /> Đóng
            </button>
          </div>
        </div>
      )}

      {/* Main Edge-to-Edge Slide Canvas (Full-width or 1/2 Split-Screen Vertical/Horizontal) */}
      <div
        className={`flex-1 w-full min-h-0 flex overflow-hidden ${
          isSplitMode && splitOrientation === 'horizontal'
            ? 'flex-col'
            : 'flex-col lg:flex-row'
        }`}
      >
        <div
          ref={presentationScrollRef}
          onClick={() => {
            if (showPresentationColorPanel) setShowPresentationColorPanel(false);
          }}
          style={
            isSplitMode
              ? splitOrientation === 'horizontal'
                ? { flexBasis: `${splitPercent}%` }
                : { flexBasis: `${splitPercent}%` }
              : undefined
          }
          className={`overflow-auto min-h-0 min-w-0 ${
            isSplitMode
              ? splitOrientation === 'horizontal'
                ? 'flex-none w-full'
                : 'flex-1 lg:flex-none lg:h-full w-full lg:w-auto'
              : 'flex-1 w-full h-full'
          }`}
        >
          <div
            ref={presentationStageRef}
            className={`pres-card relative w-full max-w-none min-h-full ${
              isSplitMode
                ? 'px-4 py-4 sm:px-6 md:px-7'
                : isPresentationChromeHidden
                  ? 'px-6 py-5 sm:px-10 md:px-14 lg:px-16'
                  : 'px-5 py-4 sm:px-8 md:px-12 lg:px-16'
            }`}
          >
            <div className="pres-slide-content markdown-body w-full">
              <ErrorBoundary>
                <MathView
                  key={`${currentSlide}-${showSolutionOnSlide ? 'sol' : 'q'}-${presentationBgColor}-${presentationTextColor}`}
                  content={combinedSlideMarkdown}
                  preserveOriginalNumbering
                />
              </ErrorBoundary>
            </div>

            <SlideDottedLinesSection
              rowCount={dottedRowsBySlide[currentSlide] || 0}
              paperStyle={dottedPaperStyle}
              spacingId={dottedSpacingId}
              isDarkBg={isPresentationBgDark}
              onChangeRowCount={(next) =>
                setDottedRowsBySlide((prev) => ({ ...prev, [currentSlide]: next }))
              }
              onChangePaperStyle={setDottedPaperStyle}
              onChangeSpacingId={setDottedSpacingId}
              onActivatePen={() => setIsPresentationDrawingOpen(true)}
              onClose={() =>
                setDottedRowsBySlide((prev) => ({ ...prev, [currentSlide]: 0 }))
              }
            />

            <PresentationDrawingOverlay
              slideKey={currentSlide}
              sessionKey={`${title}-${slides.length}-${(slides[0]?.content || '').slice(0, 64)}`}
              isDarkBg={isPresentationBgDark}
              bgColor={presentationBgColor}
              isToolbarOpen={isPresentationDrawingOpen}
              onToggleToolbar={setIsPresentationDrawingOpen}
              isChromeHidden={isPresentationChromeHidden}
              stageRef={presentationStageRef}
            />
          </div>
        </div>

        {isSplitMode && (
          <>
            <SplitDividerHandle
              splitPercent={splitPercent}
              orientation={splitOrientation}
              isDarkBg={isPresentationBgDark}
              onChangeSplitPercent={setSplitPercent}
            />
            <div
              className={`flex-1 min-w-0 overflow-hidden ${
                splitOrientation === 'horizontal'
                  ? 'min-h-[180px] w-full'
                  : 'min-h-[260px] lg:min-h-0 w-full lg:w-auto'
              }`}
            >
              <SplitNotesPanel
                slideKey={currentSlide}
                sessionKey={`${title}-${slides.length}-${(slides[0]?.content || '').slice(0, 64)}`}
                isDarkSlideBg={isPresentationBgDark}
                orientation={splitOrientation}
                onChangeOrientation={(next) => {
                  setSplitOrientation(next);
                  setSplitPercent(50);
                }}
                onExitSplit={() => setIsSplitMode(false)}
              />
            </div>
          </>
        )}
      </div>

      {/* Floating Compact Bar when Chrome is Hidden */}
      {isPresentationChromeHidden && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-1.5 px-3 py-2 rounded-full bg-slate-900/85 text-white shadow-2xl border border-slate-700 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => Math.max(0, prev - 1))}
            disabled={currentSlide === 0}
            className="p-1.5 rounded-full hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
            title="Trang trước (←)"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold px-1.5">
            {currentSlide + 1}/{slides.length}
          </span>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => Math.min(slides.length - 1, prev + 1))}
            disabled={currentSlide === slides.length - 1}
            className="p-1.5 rounded-full hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
            title="Trang sau (→)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-slate-600 mx-0.5" />
          {hasAnySolution && (
            <button
              type="button"
              onClick={() => setShowSolutionOnSlide((prev) => !prev)}
              className={`px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                showSolutionOnSlide
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200'
              }`}
              title="Hiện / Ẩn đáp án (D)"
            >
              <Lightbulb className="w-3.5 h-3.5" /> Đáp án
            </button>
          )}
          <button
            type="button"
            onClick={() => applyPresentationZoom(presentationFontScale - 15)}
            className="px-1.5 py-1 rounded text-xs font-bold hover:bg-slate-700 cursor-pointer"
            title="Thu nhỏ (-)"
          >
            A-
          </button>
          <span className="text-[11px] font-bold text-sky-300 min-w-[40px] text-center">
            {presentationFontScale}%
          </span>
          <button
            type="button"
            onClick={() => applyPresentationZoom(presentationFontScale + 15)}
            className="px-1.5 py-1 rounded text-xs font-bold hover:bg-slate-700 cursor-pointer"
            title="Phóng to (+)"
          >
            A+
          </button>
          <span className="w-px h-4 bg-slate-600 mx-0.5" />
          <button
            type="button"
            onClick={() => setIsPresentationDrawingOpen((prev) => !prev)}
            className={`px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              isPresentationDrawingOpen
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200'
            }`}
            title="Bật / Tắt bút viết vẽ trên màn chiếu (Phím W)"
          >
            <PenTool className="w-3.5 h-3.5" /> Viết
          </button>
          <button
            type="button"
            onClick={() =>
              setDottedRowsBySlide((prev) => ({
                ...prev,
                [currentSlide]: (prev[currentSlide] || 0) > 0 ? Math.min(40, (prev[currentSlide] || 0) + 3) : 6,
              }))
            }
            className={`px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              (dottedRowsBySlide[currentSlide] || 0) > 0
                ? 'bg-violet-600 hover:bg-violet-500 text-white'
                : 'bg-violet-500/20 hover:bg-violet-500/35 text-violet-200'
            }`}
            title="Thêm dòng chấm trên slide (Phím N)"
          >
            <AlignJustify className="w-3.5 h-3.5" /> Chấm
          </button>
          <button
            type="button"
            onClick={() => setIsSplitMode((prev) => !prev)}
            className={`px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              isSplitMode
                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                : 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-200'
            }`}
            title="Chia 1/2 màn hình ghi chú (Phím S)"
          >
            <Columns2 className="w-3.5 h-3.5" /> 1/2
          </button>
          <button
            type="button"
            onClick={() => setIsPresentationChromeHidden(false)}
            className="px-2 py-1 rounded-full bg-indigo-600 hover:bg-indigo-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
            title="Hiện lại thanh công cụ & chọn màu (H)"
          >
            <Eye className="w-3.5 h-3.5" /> Hiện thanh
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-full bg-red-600/80 hover:bg-red-600 text-white cursor-pointer"
            title="Đóng trình chiếu (Esc)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom Slide Navigation Bar */}
      {!isPresentationChromeHidden && (
        <div className="pres-footer px-4 py-2.5 md:px-6 border-t flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => Math.max(0, prev - 1))}
            disabled={currentSlide === 0}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer border ${
              !isPresentationBgDark
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
            }`}
          >
            <ChevronLeft className="w-4 h-4" /> Trang trước
          </button>

          <div className="flex flex-col items-center gap-1 min-w-0">
            <span
              className={`text-xs font-bold ${
                !isPresentationBgDark ? 'text-slate-700' : 'text-slate-200'
              }`}
            >
              Trang {currentSlide + 1} / {slides.length}
              {activeSlide.label ? ` • ${activeSlide.label}` : ''}
            </span>
            {slides.length <= 24 ? (
              <div className="flex flex-wrap justify-center gap-1.5 max-w-lg">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentSlide(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === currentSlide
                        ? !isPresentationBgDark
                          ? 'w-6 bg-blue-600'
                          : 'w-6 bg-sky-400'
                        : !isPresentationBgDark
                          ? 'w-2.5 bg-slate-300 hover:bg-slate-400'
                          : 'w-2.5 bg-slate-600 hover:bg-slate-400'
                    }`}
                    title={`Chuyển tới trang ${idx + 1}`}
                  />
                ))}
              </div>
            ) : (
              <input
                type="range"
                min={0}
                max={slides.length - 1}
                value={currentSlide}
                onChange={(e) => setCurrentSlide(Number(e.target.value))}
                className="w-48 md:w-72 accent-blue-600 cursor-pointer"
              />
            )}
          </div>

          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => Math.min(slides.length - 1, prev + 1))}
            disabled={currentSlide === slides.length - 1}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer ${
              !isPresentationBgDark
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-xs'
            }`}
          >
            Trang sau <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ClassroomPresentationModal;
