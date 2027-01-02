/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Menu, Sparkles, Key, AlertCircle, HelpCircle, Sun, Moon, Maximize2, Minimize2, Search, Scissors } from "lucide-react";
import React, { useState, Suspense, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { CountdownTimerWidget } from "./components/CountdownTimerWidget";
import { LiveClockBadge } from "./components/LiveClockBadge";
import { FeatureSearchModal } from "./components/FeatureSearchModal";
import {
  QuickImageCropModal,
  enqueuePendingBoardCrop,
  type CroppedImagePayload,
} from "./components/QuickImageCropModal";
import type { AppFeatureItem } from "./components/featureCatalog";
import { getInitialTheme, applyTheme, ThemeMode } from "./lib/theme";
import { getActiveApiKeyPool, hasActiveApiKey } from "./services/geminiService";

function safeLazy<T extends React.ComponentType<any>>(
  factory: () => Promise<any>,
  componentName?: string,
  retries = 3
): React.LazyExoticComponent<T> {
  return React.lazy(() => {
    return new Promise<{ default: T }>((resolve, reject) => {
      const attempt = (left: number) => {
        factory()
          .then((mod) => {
            const comp =
              mod?.default ||
              (componentName ? mod?.[componentName] : undefined) ||
              (typeof mod === 'function' ? mod : undefined) ||
              Object.values(mod || {}).find((v) => typeof v === 'function');
            if (comp) {
              resolve({ default: comp as T });
            } else {
              reject(new Error(`Không thể tìm thấy component ${componentName || ''} trong module tải về.`));
            }
          })
          .catch((error) => {
            if (left > 0) {
              const delayMs = 900 * (retries - left + 1);
              setTimeout(() => attempt(left - 1), delayMs);
            } else {
              reject(error);
            }
          });
      };
      attempt(retries);
    });
  });
}

const Worksheets = safeLazy(() => import("./pages/Worksheets.tsx"), "Worksheets");
const EduAiAssistantWorkspace = safeLazy(() => import("./pages/EduAiAssistantWorkspace.tsx"), "EduAiAssistantWorkspace");

const EducationalPlan = safeLazy(() => import("./pages/EducationalPlan.tsx"), "EducationalPlan");
const LessonPlan = safeLazy(() => import("./pages/LessonPlan.tsx"), "LessonPlan");
const HistoryPage = safeLazy(() => import("./pages/HistoryPage.tsx"), "HistoryPage");
const ExerciseSolver = safeLazy(() => import('./pages/ExerciseSolver.tsx'), "ExerciseSolver");
const PdfToWord = safeLazy(() => import('./pages/PdfToWord.tsx'), "PdfToWord");
const ExamGenerator = safeLazy(() => import('./pages/ExamGenerator.tsx'), "ExamGenerator");
const StudentExamView = safeLazy(() => import('./pages/StudentExamView.tsx'), "StudentExamView");
const StudentLiveView = safeLazy(() => import('./features/liveClassroom/StudentLiveView.tsx'), "StudentLiveView");
const WeeklyTimetable = safeLazy(() => import('./pages/WeeklyTimetable.tsx'), "WeeklyTimetable");
const Gamification = safeLazy(() => import('./pages/Gamification.tsx'), "Gamification");
const MathTools = safeLazy(() => import('./pages/MathTools.tsx'), "MathTools");
const DeOnlinePdf = safeLazy(() => import('./pages/DeOnlinePdf.tsx'), "DeOnlinePdf");
const ExamShufflerView = safeLazy(() => import('./components/ExamShuffler/ExamShufflerView.tsx'), "ExamShufflerView");
const BiologyWorkspace = safeLazy(() => import('./features/biology/BiologyWorkspace.tsx'), "BiologyWorkspace");
const PhysicsWorkspace = safeLazy(() => import('./features/physics/PhysicsWorkspace.tsx'), "PhysicsWorkspace");
const SubjectHubWorkspace = safeLazy(() => import('./features/subjects/SubjectHubWorkspace.tsx'), "SubjectHubWorkspace");
const GraduationReviewPlanner = safeLazy(() => import('./features/graduationReview/GraduationReviewPlanner.tsx'), "GraduationReviewPlannerModule");
const IsomorphicExamGenerator = safeLazy(() => import('./features/isomorphicExam/IsomorphicExamGenerator.tsx'), "IsomorphicExamGenerator");
const StudyGuideMatrixPage = safeLazy(() => import('./pages/StudyGuideMatrixPage.tsx'), "StudyGuideMatrixPage");
const OnThiTNTHPTModule = safeLazy(() => import('./components/OnThiTNTHPTModule.tsx'), "OnThiTNTHPTModule");
const ExerciseDeveloper = safeLazy(() => import('./components/ExerciseDeveloper.tsx'), "ExerciseDeveloper");
const AiDocBeautifierWorkspace = safeLazy(() => import('./features/aiDocBeautifier/AiDocBeautifierWorkspace.tsx'), "AiDocBeautifierWorkspace");
const TopicSplitterWorkspace = safeLazy(() => import('./features/topicSplitter/TopicSplitterWorkspace.tsx'), "TopicSplitterWorkspace");
const TeachingBoardWorkspace = safeLazy(() => import('./features/teachingBoard/TeachingBoardWorkspace.tsx'), "TeachingBoardWorkspace");
const SettingsModal = safeLazy(() => import("./components/SettingsModal.tsx"), "SettingsModal");
const UserGuideModal = safeLazy(() => import("./components/UserGuideModal.tsx"), "UserGuideModal");

import { parseExamIdFromLocation, registerExamUrlMapping } from "./lib/smartRouter";

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab') || urlParams.get('view');
    if (tabParam === 'biology' || tabParam === 'bio') return 'biology';
    if (tabParam === 'physics' || tabParam === 'phy') return 'physics';
    if (tabParam === 'chemistry' || tabParam === 'chem' || tabParam === 'hoa') return 'chemistry';
    if (tabParam === 'english' || tabParam === 'eng' || tabParam === 'anh') return 'english';
    if (tabParam === 'subjects_hub' || tabParam === 'hub') return 'subjects_hub';
    const removedTabs = new Set([
      'spatial_geometry',
      'hsa_tsa',
      'ai_studio',
      'math_ocr',
      'ink',
      'circulars',
      'classmap',
      'homeroom',
      'exam_stats',
      'stats',
      'overall_dashboard',
    ]);
    if (tabParam && !removedTabs.has(tabParam)) return tabParam;
    try {
      if (sessionStorage.getItem('eduplan_pending_live_qr_title_v1')) {
        return 'teaching_board';
      }
      const saved = localStorage.getItem('eduplan_last_active_tab');
      if (saved && !removedTabs.has(saved)) return saved;
    } catch (_) {}
    return "worksheets";
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsDefaultTab, setSettingsDefaultTab] = useState<"apikey" | "subjects">("apikey");
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isFeatureSearchOpen, setIsFeatureSearchOpen] = useState(false);
  const [isQuickCropOpen, setIsQuickCropOpen] = useState(false);
  const [quickCropInitial, setQuickCropInitial] = useState<{ imageUrl: string | null; title?: string }>({
    imageUrl: null,
  });
  const [guideSectionId, setGuideSectionId] = useState<string | undefined>(undefined);
  const [retryStatus, setRetryStatus] = useState<{ attempt: number, maxRetries: number, message?: string } | null>(null);

  // Theme State
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => hasActiveApiKey());
  const [activeKeyCount, setActiveKeyCount] = useState<number>(() => getActiveApiKeyPool().length);

  const checkApiKeyStatus = () => {
    setHasApiKey(hasActiveApiKey());
    setActiveKeyCount(getActiveApiKeyPool().length);
  };

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleFocusMode = () => {
    const next = !isFocusMode;
    window.dispatchEvent(new CustomEvent('toggle-focus-mode', { detail: next }));
  };

  useEffect(() => {
    // Auto-register exam URL mappings from teacher exam history
    try {
      const teacherHist = JSON.parse(localStorage.getItem("eduplan_teacher_exams_history") || "[]");
      const worksheetHist = JSON.parse(localStorage.getItem("eduplan_worksheet_exams_history") || "[]");
      const combined = [...(Array.isArray(teacherHist) ? teacherHist : []), ...(Array.isArray(worksheetHist) ? worksheetHist : [])];
      combined.forEach((item: any) => {
        const code = (item.code || item.id || item.examId || "").trim().toUpperCase();
        if (code) {
          registerExamUrlMapping(`/exam/${code}`, code);
          registerExamUrlMapping(`/p/${code}`, code);
          registerExamUrlMapping(`/thi/${code}`, code);
          registerExamUrlMapping(`/?pin=${code}`, code);
          registerExamUrlMapping(`/#/exam/${code}`, code);
        }
      });
    } catch (e) {}

    const handleShowModal = () => {
      setSettingsDefaultTab("apikey");
      setIsSettingsOpen(true);
      checkApiKeyStatus();
    };
    const handleShowGuide = (e: any) => {
      if (e?.detail?.sectionId) {
        setGuideSectionId(e.detail.sectionId);
      }
      setIsGuideOpen(true);
    };
    const handleRetryStatus = (e: any) => {
      setRetryStatus(e.detail);
      setTimeout(() => setRetryStatus(null), 14000);
    };
    const handleFocusMode = (e: any) => {
      if (typeof e?.detail === 'boolean') {
        setIsFocusMode(e.detail);
      } else if (e?.detail && typeof e.detail.enabled === 'boolean') {
        setIsFocusMode(e.detail.enabled);
      } else {
        setIsFocusMode(prev => !prev);
      }
    };

    // Defer pre-December exam cleanup so it never blocks initial page load or pulls localforage/lz-string into entry chunk
    const purgeTimer = window.setTimeout(() => {
      import('./lib/cloudExamStore')
        .then((m) => m.purgePreDecemberExamResults())
        .catch(() => {});
    }, 2500);

    const handleOpenStats = () => {
      setActiveTab("exam_results");
      try { localStorage.setItem('eduplan_last_active_tab', 'exam_results'); } catch (_) {}
    };

    const handleSwitchTab = (e: any) => {
      const target = typeof e?.detail === 'string' ? e.detail : e?.detail?.tab;
      const blocked = new Set(['circulars', 'classmap', 'homeroom', 'exam_stats', 'stats', 'overall_dashboard']);
      if (target && !blocked.has(target)) {
        setActiveTab(target);
        try { localStorage.setItem('eduplan_last_active_tab', target); } catch (_) {}
      }
    };

    window.addEventListener('show-api-key-modal', handleShowModal);
    window.addEventListener('show-user-guide-modal', handleShowGuide);
    window.addEventListener('api-retry-status', handleRetryStatus);
    window.addEventListener('toggle-focus-mode', handleFocusMode);
    window.addEventListener('focus-mode', handleFocusMode);
    window.addEventListener('hsa-focus-mode', handleFocusMode);
    window.addEventListener('open-exam-stats', handleOpenStats);
    window.addEventListener('switch-tab', handleSwitchTab);
    window.addEventListener('storage', checkApiKeyStatus);
    window.addEventListener('api-key-updated', checkApiKeyStatus);
    window.addEventListener('api-key-pool-updated', checkApiKeyStatus);

    // Auto-prompt API Key modal on first visit if no key is set
    const hasPrompted = sessionStorage.getItem("eduplan_apikey_first_prompted");
    if (!hasActiveApiKey() && !hasPrompted) {
      sessionStorage.setItem("eduplan_apikey_first_prompted", "true");
      setTimeout(() => {
        setSettingsDefaultTab("apikey");
        setIsSettingsOpen(true);
      }, 600);
    }

    const handleOpenQuickCrop = (e: any) => {
      const detail = e?.detail || {};
      setQuickCropInitial({
        imageUrl: typeof detail.imageUrl === 'string' ? detail.imageUrl : null,
        title: typeof detail.title === 'string' ? detail.title : undefined,
      });
      setIsQuickCropOpen(true);
    };
    window.addEventListener('open-quick-crop', handleOpenQuickCrop);

    const handleSearchShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsFeatureSearchOpen(prev => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setQuickCropInitial({ imageUrl: null });
        setIsQuickCropOpen(true);
      }
    };
    window.addEventListener('keydown', handleSearchShortcut);

    return () => {
      window.clearTimeout(purgeTimer);
      window.removeEventListener('keydown', handleSearchShortcut);
      window.removeEventListener('open-quick-crop', handleOpenQuickCrop);
      window.removeEventListener('show-api-key-modal', handleShowModal);
      window.removeEventListener('show-user-guide-modal', handleShowGuide);
      window.removeEventListener('api-retry-status', handleRetryStatus);
      window.removeEventListener('toggle-focus-mode', handleFocusMode);
      window.removeEventListener('focus-mode', handleFocusMode);
      window.removeEventListener('hsa-focus-mode', handleFocusMode);
      window.removeEventListener('open-exam-stats', handleOpenStats);
      window.removeEventListener('switch-tab', handleSwitchTab);
      window.removeEventListener('storage', checkApiKeyStatus);
      window.removeEventListener('api-key-updated', checkApiKeyStatus);
      window.removeEventListener('api-key-pool-updated', checkApiKeyStatus);
    };
  }, []);

  // Smart URL parser & HashRouter redirect engine
  const { examId: studentExamId, examData: studentExamData, isStudentMode } = parseExamIdFromLocation();

  const urlParams = new URLSearchParams(window.location.search);
  const hashStr = window.location.hash.startsWith('#') ? window.location.hash.substring(1) : window.location.hash;
  const hashParams = new URLSearchParams(hashStr);

  const viewMode = urlParams.get('view') || hashParams.get('view');
  const examPdfData = urlParams.get('data') || hashParams.get('d') || hashParams.get('data');
  const liveRoomCode = urlParams.get('live') || urlParams.get('class') || hashParams.get('live') || hashParams.get('class');

  if (liveRoomCode || viewMode === 'live') {
    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center bg-slate-900 text-white font-sans font-medium">Đang kết nối lớp học tương tác…</div>}>
        <StudentLiveView initialCode={liveRoomCode || ''} />
      </Suspense>
    );
  }

  if (viewMode === 'exam_pdf' && examPdfData) {
    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center bg-slate-100 font-sans font-medium text-slate-500">Đang tải phòng thi PDF...</div>}>
        <DeOnlinePdf studentModeData={examPdfData} />
      </Suspense>
    );
  }

  if (studentExamData || studentExamId) {
    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center bg-slate-100 font-sans">Đang tải phòng thi...</div>}>
        <StudentExamView examId={studentExamId || undefined} examRawData={studentExamData || undefined} />
      </Suspense>
    );
  }

  if (isStudentMode) {
    return (
      <Suspense fallback={<div className="flex h-screen items-center justify-center bg-slate-100 font-sans">Đang tải phòng thi...</div>}>
        <StudentExamView />
      </Suspense>
    );
  }

  return (
    <div className="flex h-screen bg-slate-100 font-sans overflow-hidden">
      {retryStatus && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[100] bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-in fade-in slide-in-from-top-5">
          <AlertCircle className="w-5 h-5 text-amber-500 animate-pulse" />
          <div className="text-sm">
            <p className="font-semibold">{retryStatus.message || "Hệ thống AI đang bận (Lỗi quá tải - 429)"}</p>
            <p>Đang tự động thử lại... ({retryStatus.attempt}/{retryStatus.maxRetries})</p>
          </div>
        </div>
      )}
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      {!isFocusMode && (
        <div className={`fixed inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <Sidebar 
            activeTab={activeTab} 
            setActiveTab={(tab) => {
              setActiveTab(tab);
              try { localStorage.setItem('eduplan_last_active_tab', tab); } catch (_) {}
              setIsSidebarOpen(false);
            }} 
            onOpenSettings={(tab) => {
              setSettingsDefaultTab(tab || "apikey");
              setIsSettingsOpen(true);
              setIsSidebarOpen(false);
            }}
            onOpenGuide={() => {
              setIsGuideOpen(true);
              setIsSidebarOpen(false);
            }}
            onOpenSearch={() => {
              setIsFeatureSearchOpen(true);
              setIsSidebarOpen(false);
            }}
            isDarkMode={theme === 'dark'}
            onToggleTheme={toggleTheme}
          />
        </div>
      )}

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden h-screen">
        {/* Main Header */}
        <header className="flex items-center justify-between gap-2 px-2.5 sm:px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 shadow-xs z-10 relative min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
            {!isFocusMode && (
              <button 
                onClick={() => setIsSidebarOpen(true)} 
                className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
                title="Mở menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <div className="flex items-center gap-1.5 sm:gap-2 text-emerald-600 dark:text-emerald-400 shrink-0">
               <Sparkles className="h-5 w-5 shrink-0" />
               <span className="font-bold text-base hidden md:inline whitespace-nowrap">EduPlan AI</span>
               {isFocusMode && (
                 <span className="hidden sm:inline-flex text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800 animate-pulse whitespace-nowrap">
                   Chế độ Tập trung
                 </span>
               )}
            </div>

            {/* Live Real-Time Clock — always visible across all widths */}
            <LiveClockBadge />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Feature Search Button */}
            <button
              type="button"
              onClick={() => setIsFeatureSearchOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-200 border-blue-200 dark:border-sky-700/70 hover:bg-blue-100 dark:hover:bg-sky-900/70 hover:border-blue-400 transition shadow-2xs"
              title="Tìm nhanh chức năng theo từ khóa (Ctrl + K)"
            >
              <Search className="h-3.5 w-3.5 text-blue-600 dark:text-sky-300 shrink-0" />
              <span>Tìm kiếm</span>
              <kbd className="hidden 2xl:inline-block px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 leading-none">
                Ctrl K
              </kbd>
            </button>

            {/* Quick Screen / Image Crop Button */}
            <button
              type="button"
              onClick={() => {
                setQuickCropInitial({ imageUrl: null });
                setIsQuickCropOpen(true);
              }}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-700/70 hover:bg-rose-100 dark:hover:bg-rose-900/70 hover:border-rose-400 transition shadow-2xs"
              title="Cắt ảnh nhanh từ màn hình, PDF, slide hoặc clipboard (Alt + C)"
            >
              <Scissors className="h-3.5 w-3.5 text-rose-600 dark:text-rose-300 shrink-0" />
              <span>Cắt ảnh</span>
            </button>

            {/* Global Classroom Countdown Timer */}
            <CountdownTimerWidget />

            {/* Focus Mode Toggle Button */}
            <button
              onClick={handleToggleFocusMode}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                isFocusMode
                  ? "bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 border-slate-300/90 dark:border-slate-700 hover:border-blue-400 hover:text-blue-700 dark:hover:border-sky-500/70 dark:hover:text-sky-300 hover:bg-blue-50/70 dark:hover:bg-slate-700"
              }`}
              title={isFocusMode ? "Thoát Chế độ Tập trung (Hiện lại thanh menu)" : "Bật Chế độ Tập trung (Ẩn menu, mở rộng tối đa màn hình)"}
            >
              {isFocusMode ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Thoát Focus Mode</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Focus Mode</span>
                </>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 border border-slate-300/90 dark:border-slate-700 rounded-lg text-xs hover:border-amber-400/80 dark:hover:border-indigo-400/70 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer shrink-0"
              title="Chuyển giao diện Sáng/Tối"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4 text-sky-300" /> : <Sun className="h-4 w-4 text-amber-500" />}
            </button>

            {/* User Guide Button */}
            <button 
              onClick={() => setIsGuideOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 border border-slate-300/90 dark:border-slate-700 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 hover:border-emerald-400 hover:text-emerald-700 dark:hover:border-emerald-500/70 dark:hover:text-emerald-300 hover:bg-emerald-50/70 dark:hover:bg-slate-700 cursor-pointer"
              title="Hướng dẫn sử dụng"
            >
              <HelpCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>HDSD</span>
            </button>

            {/* API Key Primary Header Button */}
            <button 
              onClick={() => {
                setSettingsDefaultTab("apikey");
                setIsSettingsOpen(true);
              }} 
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                hasApiKey
                  ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white border-emerald-700/60"
                  : "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white border-amber-600/60"
              }`}
              title="Quản lý danh sách API Key (Xoay vòng & Dự phòng)"
            >
              <Key className="h-3.5 w-3.5" />
              <span className="hidden sm:inline tabular-nums">API Key{activeKeyCount > 0 ? ` (${activeKeyCount})` : ""}</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto relative w-full h-full">
          <ErrorBoundary key={activeTab}>
            <Suspense fallback={<div className="flex items-center justify-center h-full text-slate-500">Đang tải...</div>}>
              {activeTab === "edu_ai_assistant" && <EduAiAssistantWorkspace />}
              {activeTab === "khgd" && <EducationalPlan />}
              {activeTab === "khdh" && <LessonPlan />}
              {activeTab === "graduation_review" && <GraduationReviewPlanner />}
              {activeTab === "on_thi_tn_thpt" && <OnThiTNTHPTModule />}
              {activeTab === "worksheets" && <Worksheets />}
              {activeTab === "exercise" && <ExerciseSolver />}
              {activeTab === "exercise_developer" && <ExerciseDeveloper />}
              {activeTab === "math_tools" && <MathTools />}
              {(activeTab === "physics" || activeTab === "physics_toolkit") && <SubjectHubWorkspace initialSubject="physics" />}
              {(activeTab === "chemistry" || activeTab === "chemistry_toolkit") && <SubjectHubWorkspace initialSubject="chemistry" />}
              {activeTab === "biology" && <BiologyWorkspace />}
              {(activeTab === "english" || activeTab === "english_toolkit") && <SubjectHubWorkspace initialSubject="english" />}
              {activeTab === "subjects_hub" && <SubjectHubWorkspace initialSubject="physics" />}
              {activeTab === "gamification" && <Gamification />}
              {activeTab === "timetable" && <WeeklyTimetable />}
              {activeTab === "exam_shuffler" && <ExamShufflerView />}
              {activeTab === "exam" && <ExamGenerator key="exam-generator-page" />}
              {activeTab === "exam_results" && <ExamGenerator key="exam-results-page" initialTab="results" resultsOnly />}
              {activeTab === "isomorphic_exam" && <IsomorphicExamGenerator />}
              {activeTab === "study_guide_matrix" && <StudyGuideMatrixPage />}
              {activeTab === "pdf2word" && <PdfToWord />}
              {activeTab === "ai_doc_beautifier" && <AiDocBeautifierWorkspace />}
              {activeTab === "topic_splitter" && <TopicSplitterWorkspace />}
              {activeTab === "teaching_board" && <TeachingBoardWorkspace />}
              {activeTab === "de_online_pdf" && <DeOnlinePdf />}
              {activeTab === "history" && <HistoryPage />}
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      {isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal 
            isOpen={isSettingsOpen} 
            onClose={() => setIsSettingsOpen(false)} 
            defaultTab={settingsDefaultTab}
          />
        </Suspense>
      )}
      {isGuideOpen && (
        <Suspense fallback={null}>
          <UserGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} initialSectionId={guideSectionId} />
        </Suspense>
      )}
      <FeatureSearchModal
        isOpen={isFeatureSearchOpen}
        onClose={() => setIsFeatureSearchOpen(false)}
        activeTab={activeTab}
        onSelectFeature={(item: AppFeatureItem) => {
          if (item.actionKind === "guide") {
            setIsGuideOpen(true);
          } else if (item.actionKind === "settings_apikey") {
            setSettingsDefaultTab("apikey");
            setIsSettingsOpen(true);
          } else if (item.actionKind === "quick_crop") {
            setQuickCropInitial({ imageUrl: null });
            setIsQuickCropOpen(true);
          } else if (item.actionKind === "toggle_theme") {
            toggleTheme();
          } else {
            setActiveTab(item.id);
            try { localStorage.setItem('eduplan_last_active_tab', item.id); } catch (_) {}
          }
          setIsSidebarOpen(false);
        }}
      />
      <QuickImageCropModal
        isOpen={isQuickCropOpen}
        initialImageUrl={quickCropInitial.imageUrl}
        initialTitle={quickCropInitial.title}
        onClose={() => setIsQuickCropOpen(false)}
        onSendToBoard={(payload: CroppedImagePayload) => {
          enqueuePendingBoardCrop(payload);
          setActiveTab("teaching_board");
          try { localStorage.setItem('eduplan_last_active_tab', 'teaching_board'); } catch (_) {}
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent('teaching-board-insert-crop', { detail: payload }));
          }, 40);
        }}
      />
    </div>
  );
}

