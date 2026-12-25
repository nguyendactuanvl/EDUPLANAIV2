import { apiFetch, getApiHeaders } from '../lib/apiFetch';
import { useSubjects } from '../lib/subjects';
import LZString from 'lz-string';
import React, { useState, useRef, useEffect, useMemo, Suspense } from "react";
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { 
  BookOpen, Download, AlertCircle, Edit3, Eye, Printer, Share2, Copy, CheckCircle2, 
  ExternalLink, Upload, FileText, Palette, LayoutTemplate, GitFork, Sparkles, Zap, Image as ImageIcon, Sliders, Check,
  TrendingUp, BarChart2, Plus, Box, BarChart3, School, User, Wand2, Users, BarChart, Loader2, FileSpreadsheet, Trash2, RefreshCw, X, ShieldCheck, Key, Columns2, Presentation
} from "lucide-react";
import { 
  googleSignIn, 
  googleSignOut, 
  initAuth, 
  createGoogleSheet, 
  syncSubmissionsToSheet, 
  getCachedToken 
} from "../lib/googleAuth";
import { MathView } from "../components/MathView";
import { SplitWordExportButton } from "../components/SplitWordExportButton";
import { run1ClickMathFix } from "../components/math-tools/MathFormulaFixer";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { HeaderConfig, getHeaderConfig, saveHeaderConfig } from "../lib/headerConfig";

const StudentExamView = React.lazy(() =>
  import("./StudentExamView").then((m) => ({ default: m.StudentExamView }))
);
const UploadTeacherExamModal = React.lazy(() =>
  import("../components/UploadTeacherExamModal").then((m) => ({ default: m.UploadTeacherExamModal }))
);
const QuestionEditModal = React.lazy(() =>
  import("../components/QuestionEditModal").then((m) => ({ default: m.QuestionEditModal }))
);
const HeaderConfigModal = React.lazy(() =>
  import("../components/HeaderConfigModal").then((m) => ({ default: m.HeaderConfigModal }))
);
const QuestionVisualizerPanel = React.lazy(() =>
  import("../components/math-tools/QuestionVisualizerPanel").then((m) => ({ default: m.QuestionVisualizerPanel }))
);
const WorksheetAiInspectorModal = React.lazy(() =>
  import("../components/WorksheetAiInspectorModal").then((m) => ({ default: m.WorksheetAiInspectorModal }))
);
import { fetchExamFromCloud, saveExamToCloud, saveExamToWebhook, deleteExamFromLocalStore, fetchSubmissionsFromGoogleSheets, safeLocalStorageSetItem } from "../lib/cloudExamStore";
import { analyzeFunctionToBbt, generateBbtSvg, convertBbtTableToSvg, autoEnrichTextWithVisuals } from "../lib/bbtRenderer";
import { renderRealWorldMathFigureSvg, resolveRealWorldFiguresInText } from "../lib/realWorldMathVisuals";
import { getTikzSvg, embedTikzSvgsInText } from "../components/TikzRenderer";
import { saveToHistory, getHistory, deleteFromHistory } from '../lib/history';
import { HistoryItem } from '../types';
import { cn, parseApiResponse, preProcessMathContent, sanitizeLatexString, fixMath, cleanQuestionStem, cleanOptionText, normalizeMathText, triggerGlobalMathRender, normalizeArithmeticProgressionFormulas, normalizeGeometricProgressionFormulas, formatWorksheetQuestionsAndSections, formatWorksheetSolutionSections, sanitizeExamQuestion, sanitizeAndPolishMath, normalizeArrayAndTableEnvironments, cleanMathAndUnwrapHeadings, formatStructuredJsonToMarkdown, safeJsonParse, getPublicAppUrl } from "../lib/utils";
import { parseRawExamText } from '../lib/examParser';
import { printElement, ensureMathRendered } from '../lib/print';
import { registerExamUrlMapping } from "../lib/smartRouter";
import { KNTT_CURRICULUM, getKnttCurriculum } from "../data/knttCurriculum";
import { LanguageSpeechControls } from "../components/LanguageSpeechControls";
import { FeatureQuickGuideBanner } from "../components/FeatureQuickGuideBanner";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { stripQuickAnswerSection } from "../lib/globalMath";
import {
  ClassroomPresentationModal,
  PresentationSlideItem,
  splitMarkdownIntoPresentationSlides,
} from "../components/ClassroomPresentationModal";

export type LayoutStyle = 'a4_print' | 'infographic' | 'poster' | 'mindmap';

/**
 * Định dạng chuẩn tên chủ đề bài học hiển thị trang trọng trên khung tiêu đề A4
 * Ví dụ: "Bài 7: Cấp số cộng" -> "CHỦ ĐỀ: CẤP SỐ CỘNG"
 */
export function getFormattedLessonTitle(rawName?: string): string {
  if (!rawName) return "CHỦ ĐỀ: CẤP SỐ CỘNG";
  const trimmed = rawName.trim();
  
  if (/cấp\s*số\s*cộng/i.test(trimmed)) {
    return "CHỦ ĐỀ: CẤP SỐ CỘNG";
  }

  const upper = trimmed.toUpperCase();
  if (upper.startsWith("CHỦ ĐỀ:") || upper.startsWith("CHỦ ĐỀ ")) {
    return upper.replace(/^CHỦ\s*ĐỀ\s*[:\s]*/i, "CHỦ ĐỀ: ");
  }

  const matchLessonNum = trimmed.match(/^bài\s*\d+\s*[:\.]?\s*(.+)$/i);
  if (matchLessonNum) {
    return `CHỦ ĐỀ: ${matchLessonNum[1].trim().toUpperCase()}`;
  }

  if (/^bài\s*/i.test(upper)) {
    return upper;
  }

  return `CHỦ ĐỀ: ${upper}`;
}

/**
 * Làm sạch văn bản Markdown tài liệu phiếu học tập:
 * 1. Loại bỏ triệt để các tiêu đề thừa ở đầu tài liệu như # PHIẾU HỌC TẬP..., # BÀI 1: GÓC LƯỢNG GIÁC...
 *    vì hệ thống đã có sẵn khung tiêu đề trường / bài học chính quy.
 * 2. Loại bỏ bất kỳ tiêu đề "Góc lượng giác" bị lẫn khi bài học đang chọn là Cấp số cộng.
 * 3. Chuẩn hóa công thức Cấp số cộng và tách chữ tiếng Việt ra khỏi dấu $.
 */
export function cleanDocumentContent(content: string, lessonName?: string, skipVisualEnrich: boolean = false, isSolution: boolean = false): string {
  if (!content) return '';
  let cleaned = content.trim();

  // 0.0. Chuyển đổi ngay các thẻ đồ họa thực tế [REALWORLD_FIG:{...}] sang <svg-wrapper> để không bị bộ lọc LaTeX làm biến đổi JSON
  cleaned = resolveRealWorldFiguresInText(cleaned, false);

  // 0.05. Gỡ bỏ hoàn toàn các thẻ <details> / </details> / < /details> / <summary> bị rò rỉ trong nội dung
  cleaned = cleaned
    .replace(/<\s*summary\b[^>]*>[\s\S]*?<\s*\/\s*summary\s*>/gi, '')
    .replace(/<\s*\/?\s*details\b[^>]*>/gi, '');

  // 0. Làm sạch công thức LaTeX và giải phóng tiêu đề bị bọc $$
  cleaned = cleanMathAndUnwrapHeadings(normalizeMathText(cleaned));

  // 1. Loại bỏ các dòng tiêu đề thừa/lẫn ở đầu thân văn bản markdown
  cleaned = cleaned.replace(/^\s*#+\s*(?:PHIẾU\s*HỌC\s*TẬP[^\n]*|BÀI\s*\d*[^\n]*|CHỦ\s*ĐỀ[^\n]*)\n+/gi, '');
  cleaned = cleaned.replace(/^\s*\*\*+(?:PHIẾU\s*HỌC\s*TẬP[^\n]*|BÀI\s*\d*[^\n]*|CHỦ\s*ĐỀ[^\n]*)\*\*+\n+/gi, '');

  // 2. Loại bỏ hoàn toàn bất kỳ tiêu đề hoặc dòng nào nhắc đến "Góc lượng giác" nếu bài học hiện tại là Cấp số cộng hoặc bài khác
  if (lessonName && !/lượng\s*giác/i.test(lessonName)) {
    cleaned = cleaned.replace(/^\s*(?:#+\s*|\*\*+)?(?:BÀI\s*\d*\s*:\s*)?Góc\s*lượng\s*giác[^\n]*(?:\*\*+)?\n+/gi, '');
    cleaned = cleaned.replace(/(?:^|\n)\s*#+\s*(?:BÀI\s*\d*\s*:\s*)?Góc\s*lượng\s*giác[^\n]*/gi, '');
  }

  // 3. Chuẩn hóa công thức Cấp số cộng & Cấp số nhân & Tách chữ tiếng Việt ra khỏi dấu $
  cleaned = normalizeArithmeticProgressionFormulas(cleaned);
  cleaned = normalizeGeometricProgressionFormulas(cleaned);

  // 3.5 Chuẩn hóa các môi trường bảng số liệu thống kê \begin{array}... \end{array}
  cleaned = normalizeArrayAndTableEnvironments(cleaned);

  // 4. Chuẩn hóa đánh số câu hỏi (Câu 1, Câu 2...) và tách các phương án A, B, C, D rõ ràng (hoặc tách từng câu phần Hướng dẫn giải)
  if (!isSolution) {
    cleaned = formatWorksheetQuestionsAndSections(cleaned);
  } else {
    cleaned = formatWorksheetSolutionSections(cleaned);
  }

  // 4.5. Bỏ hoàn toàn BẢNG ĐÁP ÁN NHANH khỏi Phiếu học tập, chỉ giữ HƯỚNG DẪN GIẢI CHI TIẾT
  cleaned = stripQuickAnswerSection(cleaned);

  // 5. Tự động hoàn thiện BBT & Đồ thị vector (chỉ chạy sau khi hoàn tất stream để tránh đơ trình duyệt)
  if (!skipVisualEnrich) {
    cleaned = autoEnrichTextWithVisuals(cleaned, isSolution);
  }

  // 6. Loại bỏ các dòng bullet trống (-, *, •) để không sinh dấu chấm đen mồ côi khi render & xuất Word
  cleaned = cleaned.replace(/^[ \t]*[-*•●][ \t]*$/gm, '');

  return cleaned.trim();
}

export type WorksheetPartType = 'mc' | 'tf' | 'sa' | 'essay';

/**
 * Ước lượng số dòng chấm (......) cần thiết dưới mỗi câu hỏi dựa trên độ dài & cấu trúc lời giải của câu đó.
 */
export function estimateDottedLineCountFromSolution(
  solutionText: string,
  partType: WorksheetPartType = 'essay',
  questionStem: string = ''
): number {
  const stemSubParts = (questionStem.match(/(?:^|\n|\s)[a-d]\)\s+/gi) || []).length;

  if (!solutionText || !solutionText.trim()) {
    if (partType === 'mc') return 2;
    if (partType === 'tf') return 4;
    if (partType === 'sa') return Math.min(6, Math.max(3, 3 + stemSubParts));
    return Math.min(14, Math.max(6, 5 + stemSubParts * 2));
  }

  const raw = solutionText.trim();
  const visualCount = Math.min(2, (raw.match(/<svg(?:-wrapper)?|<img\b/gi) || []).length);
  const tableRowCount = (raw.match(/^[ \t]*\|[^\n]+\|/gm) || []).length;
  const tableBonus = tableRowCount >= 2 ? 2 : 0;
  const displayMathCount = Math.min(
    4,
    (raw.match(/\$\$[\s\S]*?\$\$|\\begin\{(?:cases|aligned|align\*?|array)\}/g) || []).length
  );
  const fracCount = Math.min(6, (raw.match(/\\frac\b/g) || []).length);

  // Chuẩn hóa độ dài text thuần để tính số dòng chữ thực tế
  const stripped = raw
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$?/g, '')
    .replace(/\\(?:begin|end)\{[^}]+\}/g, '\n')
    .replace(/\\\\/g, '\n')
    .replace(/\\(?:frac|sqrt|cdot|times|left|right|text|mathrm|mathbf|Rightarrow|Leftrightarrow|quad|qquad)/g, ' ');

  const nonEmptyLines = stripped
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  let wrappedLines = 0;
  for (const line of nonEmptyLines) {
    wrappedLines += Math.max(1, Math.ceil(line.length / 66));
  }

  const subStepMarkers = (raw.match(/(?:^|\n|\s)(?:[a-d]\)|Bước\s*\d+|TH\s*\d+|\+)/gi) || []).length;
  const baseLines = Math.max(wrappedLines, Math.min(8, subStepMarkers));
  const weighted =
    baseLines +
    visualCount * 2 +
    tableBonus +
    displayMathCount * 1.35 +
    fracCount * 0.35;

  if (partType === 'mc') {
    return Math.min(5, Math.max(2, Math.round(weighted * 0.72)));
  }
  if (partType === 'tf') {
    return Math.min(8, Math.max(3, Math.round(weighted * 0.85)));
  }
  if (partType === 'sa') {
    return Math.min(9, Math.max(3, Math.round(weighted * 0.92)));
  }
  return Math.min(18, Math.max(5, Math.round(weighted * 1.2)));
}

/**
 * Tách phần hướng dẫn giải chi tiết thành map theo dạng `${part}:${qNum}` và `ANY:${qNum}`.
 */
function parseSolutionsByPartAndQuestion(solutionText: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!solutionText || !solutionText.trim()) return map;

  const lines = solutionText.split('\n');
  let currentPart = 0;
  let activeKey: string | null = null;
  let activeNum: number | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (activeKey && activeNum !== null) {
      const content = buffer.join('\n').trim();
      if (content) {
        map[activeKey] = content;
        if (!map[`ANY:${activeNum}`]) {
          map[`ANY:${activeNum}`] = content;
        }
      }
    }
    activeKey = null;
    activeNum = null;
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^(?:#{1,4}|\*{1,3})?\s*(?:PHẦN|Phần)\s*(?:IV\b|4\b)/i.test(trimmed)) {
      flush();
      currentPart = 4;
      continue;
    }
    if (/^(?:#{1,4}|\*{1,3})?\s*(?:PHẦN|Phần)\s*(?:III\b|3\b)/i.test(trimmed)) {
      flush();
      currentPart = 3;
      continue;
    }
    if (/^(?:#{1,4}|\*{1,3})?\s*(?:PHẦN|Phần)\s*(?:II\b|2\b)/i.test(trimmed)) {
      flush();
      currentPart = 2;
      continue;
    }
    if (/^(?:#{1,4}|\*{1,3})?\s*(?:PHẦN|Phần)\s*(?:I\b|1\b)/i.test(trimmed)) {
      flush();
      currentPart = 1;
      continue;
    }

    const qMatch = trimmed.match(/^(?:#{1,4}\s*)?(?:\*{0,2})(?:Câu|Bài)\s*(\d+)\s*(?:[:.]\s*|\*{2}\s*|$)([\s\S]*)$/i);
    if (qMatch) {
      flush();
      const qNum = parseInt(qMatch[1], 10);
      activeNum = qNum;
      activeKey = `${currentPart}:${qNum}`;
      const rest = (qMatch[2] || '').replace(/^\*{1,2}\s*/, '').trim();
      if (rest) buffer.push(rest);
      continue;
    }

    if (activeKey) {
      buffer.push(line);
    }
  }
  flush();
  return map;
}

/**
 * Chèn khối dòng chấm (<div data-docx-dotted-lines="N">) ngay sau mỗi câu hỏi trong tài liệu Phiếu học tập.
 * Độ dài số dòng chấm được tính tỷ lệ theo lời giải chi tiết tương ứng của câu hỏi đó.
 */
export function injectDottedLinesIntoWorksheetMarkdown(
  mainMarkdown: string,
  solutionMarkdown: string
): string {
  if (!mainMarkdown || !mainMarkdown.trim()) return mainMarkdown;

  const solMap = parseSolutionsByPartAndQuestion(solutionMarkdown);
  const lines = mainMarkdown.split('\n');
  const out: string[] = [];

  let currentPart: 0 | 1 | 2 | 3 | 4 = 0;
  let inExerciseSection = false;
  let inSvgOrTable = false;
  let inDisplayMath = false;
  let currentQuestion: { part: 0 | 1 | 2 | 3 | 4; num: number; lines: string[] } | null = null;

  const isPlainDotLine = (s: string) => /^[.\s…_]{6,}$/.test(s.trim());

  const flushQuestion = () => {
    if (!currentQuestion) return;
    const qLines = [...currentQuestion.lines];

    // Bỏ dòng chấm text thừa hoặc dòng trống ở cuối câu để tránh trùng lặp
    while (qLines.length > 0) {
      const last = qLines[qLines.length - 1].trim();
      if (!last || isPlainDotLine(last)) {
        qLines.pop();
      } else {
        break;
      }
    }

    const qBodyText = qLines.join('\n');
    let partType: WorksheetPartType = 'essay';
    if (currentQuestion.part === 1) partType = 'mc';
    else if (currentQuestion.part === 2) partType = 'tf';
    else if (currentQuestion.part === 3) partType = 'sa';
    else if (currentQuestion.part === 4) partType = 'essay';
    else if (/(?:^|\n)\s*-\s*\*\*[A-D]\.\*\*/m.test(qBodyText)) partType = 'mc';
    else if (/(?:^|\n)\s*(?:[-*]\s*)?[a-d]\)\s+/m.test(qBodyText)) partType = 'tf';

    const solText =
      solMap[`${currentQuestion.part}:${currentQuestion.num}`] ||
      solMap[`ANY:${currentQuestion.num}`] ||
      '';
    const lineCount = estimateDottedLineCountFromSolution(solText, partType, qBodyText);

    out.push(...qLines);
    out.push('');
    out.push(`<div data-docx-dotted-lines="${lineCount}" class="worksheet-dotted-lines"></div>`);
    out.push('');

    currentQuestion = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();

    // Theo dõi trạng thái khối HTML/SVG hoặc $$...$$ để không cắt ngang công thức/hình vẽ
    const dollarPairs = (trimmed.match(/\$\$/g) || []).length;
    if (dollarPairs % 2 === 1) {
      inDisplayMath = !inDisplayMath;
    }
    if (/<(?:svg|table)\b/i.test(trimmed) && !/<\/(?:svg|table)>/i.test(trimmed)) {
      inSvgOrTable = true;
    }
    if (inSvgOrTable && /<\/(?:svg|table)>/i.test(trimmed)) {
      if (currentQuestion) currentQuestion.lines.push(line);
      else out.push(line);
      inSvgOrTable = false;
      continue;
    }

    if (!inSvgOrTable && !inDisplayMath) {
      const isPartHeader = /^(?:#{1,4}|\*{2,3})?\s*(?:PHẦN|Phần)\s*(I{1,3}|IV|[1-4])\b/i.exec(trimmed);
      if (isPartHeader) {
        flushQuestion();
        const tag = isPartHeader[1].toUpperCase();
        currentPart = tag === 'I' || tag === '1' ? 1 : tag === 'II' || tag === '2' ? 2 : tag === 'III' || tag === '3' ? 3 : 4;
        inExerciseSection = true;
        out.push(line);
        continue;
      }

      if (/^#{1,4}\s*(?:PHẦN\s*BÀI\s*TẬP|BÀI\s*TẬP|LUYỆN\s*TẬP|CÂU\s*HỎI)/i.test(trimmed)) {
        flushQuestion();
        inExerciseSection = true;
        out.push(line);
        continue;
      }

      if (/^---+$/.test(trimmed) && currentQuestion) {
        flushQuestion();
        out.push(line);
        continue;
      }

      const qStartMatch = trimmed.match(/^(?:#{1,4}\s*)?(?:\*{0,2})(?:Câu|Bài)\s*(\d+)\s*[:.](?:\*{0,2})(?:\s+|$)/i);
      if (qStartMatch && (inExerciseSection || !trimmed.startsWith('-'))) {
        const qNum = parseInt(qStartMatch[1], 10);
        // Chỉ xem là câu hỏi nếu đã vào phần bài tập hoặc nội dung là đề câu hỏi thực sự (không phải bullet lý thuyết)
        if (inExerciseSection || currentPart > 0) {
          flushQuestion();
          currentQuestion = { part: currentPart, num: qNum, lines: [line] };
          continue;
        }
      }
    }

    if (currentQuestion) {
      currentQuestion.lines.push(line);
    } else {
      out.push(line);
    }
  }

  flushQuestion();
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

interface LayoutStyleOption {
  id: LayoutStyle;
  title: string;
  shortTitle: string;
  badge: string;
  desc: string;
  icon: any;
  activeColor: string;
  badgeBg: string;
}

const LAYOUT_STYLE_OPTIONS: LayoutStyleOption[] = [
  {
    id: 'a4_print',
    title: 'A4 Chuẩn in ấn',
    shortTitle: 'A4 In ấn',
    badge: 'Đen trắng / Tiết kiệm mực',
    desc: 'Bố cục truyền thống, bảng thông tin học sinh, kẻ khung sắc nét, tối ưu trang in giấy học sinh.',
    icon: FileText,
    activeColor: 'border-slate-800 ring-2 ring-slate-800/10 bg-slate-50/80 text-slate-900',
    badgeBg: 'bg-slate-200 text-slate-800'
  },
  {
    id: 'infographic',
    title: 'Phiếu học tập 2 cột (Phong cách ảnh)',
    shortTitle: 'Phiếu 2 cột màu sắc',
    badge: 'Bố cục 2 cột Trực quan / Màu sắc sinh động',
    desc: 'Bố cục 2 cột đặc biệt: Lý thuyết bên trái, câu hỏi thực hành bên phải, trang trí banner xanh đậm giống ảnh mẫu.',
    icon: Palette,
    activeColor: 'border-blue-600 ring-2 ring-blue-600/15 bg-blue-50/70 text-blue-950',
    badgeBg: 'bg-blue-100 text-blue-700'
  }
];

export function Worksheets() {
  const [selectedGrade, setSelectedGrade] = useState<number>(11);
  const [customLessonName, setCustomLessonName] = useState("CHỦ ĐỀ: CẤP SỐ CỘNG");
  const [subject, setSubject] = useState("Toán");
  const { subjects } = useSubjects();
  const [worksheetType, setWorksheetType] = useState("Kết hợp trắc nghiệm và tự luận");
  const [layoutStyle, setLayoutStyle] = useState<LayoutStyle>('a4_print');

  // Hierarchy KNTT States
  const [selectedSemester, setSelectedSemester] = useState<"semester_1" | "semester_2" | "special_topic">("semester_1");
  const [selectedChapterId, setSelectedChapterId] = useState<string>("g11_s1_c2");
  const [selectedLessonId, setSelectedLessonId] = useState<string>("g11_s1_c2_l2");
  const [additionalNotes, setAdditionalNotes] = useState<string>("");

  // Four custom part counts (Default GDPT 2018: 12 TN ABCD + 4 Đ/S + 6 TL Ngắn + 2 Tự Luận)
  const [numPartI, setNumPartI] = useState<number>(12); // Trắc nghiệm 4 lựa chọn A,B,C,D
  const [numPartII, setNumPartII] = useState<number>(4); // Trắc nghiệm Đúng - Sai
  const [numPartIII, setNumPartIII] = useState<number>(6); // Trắc nghiệm Trả lời ngắn
  const [numPartIV, setNumPartIV] = useState<number>(2); // Tự luận rèn luyện

  // Bài tập thực tế theo mức độ Vận dụng (VD) & Vận dụng cao (VDC)
  const [includeRealWorldVD, setIncludeRealWorldVD] = useState<boolean>(true);
  const [realWorldVDPercent, setRealWorldVDPercent] = useState<number>(25); // 0% - 100%
  const [includeRealWorldVDC, setIncludeRealWorldVDC] = useState<boolean>(true);
  const [realWorldVDCPercent, setRealWorldVDCPercent] = useState<number>(15); // 0% - 100%
  const [includeRealWorldVisuals, setIncludeRealWorldVisuals] = useState<boolean>(true);

  const effectiveVDPercent = includeRealWorldVD ? realWorldVDPercent : 0;
  const effectiveVDCPercent = includeRealWorldVDC ? Math.min(realWorldVDCPercent, Math.max(0, 100 - effectiveVDPercent)) : 0;
  const realWorldPercent = Math.min(100, effectiveVDPercent + effectiveVDCPercent);
  const totalConfiguredQuestions = Math.max(1, numPartI + numPartII + numPartIII + numPartIV);

  const [hasParametric, setHasParametric] = useState<boolean>(true); // Có tham số

  // Legacy compatibility fallbacks
  const [numMC, setNumMC] = useState<string>("auto");
  const [numEssay, setNumEssay] = useState<string>("auto");
  const includeRealWorld = realWorldPercent > 0;
  const [answerMode, setAnswerMode] = useState<'full' | 'summary' | 'none'>('full');

  // Synchronize customLessonName with selected KNTT Lesson and Subject
  useEffect(() => {
    const semData = getKnttCurriculum(subject, selectedGrade, selectedSemester);
    if (semData && semData.chapters.length > 0) {
      let chapId = selectedChapterId;
      let chapter = semData.chapters.find(c => c.id === chapId);
      if (!chapter) {
        chapter = semData.chapters[0];
        setSelectedChapterId(chapter.id);
        chapId = chapter.id;
      }

      let lesId = selectedLessonId;
      let lesson = chapter.lessons.find(l => l.id === lesId);
      if (!lesson) {
        lesson = chapter.lessons[0];
        setSelectedLessonId(lesson.id);
        lesId = lesson.id;
      }

      if (chapter && lesson) {
        if (selectedSemester === 'special_topic') {
          const match = chapter.name.match(/^(Chuyên\s*đề\s*\d+)(?:\s*[:.\-]\s*(.*))?$/i);
          const topicNum = match ? match[1].toUpperCase() : "CHUYÊN ĐỀ";
          const lessonText = lesson.name.toUpperCase();
          setCustomLessonName(`${topicNum} - ${lessonText}`);
        } else if (/cấp\s*số\s*cộng/i.test(lesson.name)) {
          setCustomLessonName("CHỦ ĐỀ: CẤP SỐ CỘNG");
        } else {
          setCustomLessonName(lesson.name);
        }
      }
    }
  }, [subject, selectedGrade, selectedSemester, selectedChapterId, selectedLessonId]);
  
  const [suggestion, setSuggestion] = useState("");
  const [showInspectorModal, setShowInspectorModal] = useState<boolean>(false);
  const [streamProgress, setStreamProgress] = useState<{ percentage: number; text: string } | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>("");
  
  // Tùy chọn Lời giải chi tiết & Hiển thị (Mặc định mở sẵn lời giải khi giáo viên chọn kèm lời giải)
  const [includeDetailedSolution, setIncludeDetailedSolution] = useState<boolean>(true);
  const [includeDottedLines, setIncludeDottedLines] = useState<boolean>(false);
  const [showAllSolutions, setShowAllSolutions] = useState<boolean>(true);
  const [openSolutions, setOpenSolutions] = useState<Record<string | number, boolean>>({ 'doc-solution': true });
  const [worksheetQuestions, setWorksheetQuestions] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'document' | 'questions'>('document');
  const [resultsViewTab, setResultsViewTab] = useState<'table' | 'analytics'>('table');
  const [integrationSolutionTab, setIntegrationSolutionTab] = useState<'quick' | 'link' | 'custom'>('quick');
  const [quickCodeInput, setQuickCodeInput] = useState<string>('');
  const [manualSheetUrlInput, setManualSheetUrlInput] = useState<string>('');

  // BBT & Đồ thị & Hình 3D & Thống kê Visualizer State
  const [activeVisualizer, setActiveVisualizer] = useState<{
    qIndex: number;
    tab: "bbt" | "graph" | "geometry3d" | "statistics" | "ai_sim";
    target: "content" | "solution";
  } | null>(null);
  const [isDocVisualizerOpen, setIsDocVisualizerOpen] = useState(false);
  const [docVisualizerTab, setDocVisualizerTab] = useState<"bbt" | "graph" | "geometry3d" | "statistics">("bbt");
  const [editingQuestion, setEditingQuestion] = useState<{ question: any; index: number } | null>(null);
  const [isAutoGeneratingImages, setIsAutoGeneratingImages] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Chế độ trình chiếu giảng dạy trên lớp (tương tự Giải bài tập)
  const [isPresentationOpen, setIsPresentationOpen] = useState(false);
  const [presentationSlides, setPresentationSlides] = useState<PresentationSlideItem[]>([]);
  const [presentationInitialSlide, setPresentationInitialSlide] = useState(0);
  const [presentationTitle, setPresentationTitle] = useState("Trình chiếu Phiếu học tập");

  // Header information (Trường học, Giáo viên, Năm học 2026-2027...)
  const [headerConfig, setHeaderConfig] = useState<HeaderConfig>(() => getHeaderConfig());
  const [isHeaderModalOpen, setIsHeaderModalOpen] = useState(false);

  const handleSaveHeaderConfig = (newCfg: HeaderConfig) => {
    setHeaderConfig(newCfg);
    saveHeaderConfig(newCfg);
    showToast("Đã lưu thông tin tiêu đề trường & giáo viên!");
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const isMissingBbt = (content?: string): boolean => {
    if (!content) return false;
    const mentionsBbt = /(bảng\s*biến\s*thiên|BBT|bbt|dấu\s*của\s*f'\(x\)|chiều\s*biến\s*thiên|khảo\s*sát\s*sự\s*biến\s*thiên)/i.test(content);
    const hasTable = /\|[^\n]+\|[^\n]+\|/.test(content);
    const hasImgOrSvg = /<(?:img|svg|svg-wrapper)/i.test(content) || /!\[.*?\]\(.*?\)/.test(content);
    return mentionsBbt && !hasTable && !hasImgOrSvg;
  };

  const isMissingGraph = (content?: string): boolean => {
    if (!content) return false;
    const mentionsGraph = /(đồ\s*thị|hình\s*bên|hình\s*vẽ|như\s*hình)/i.test(content);
    const hasImgOrSvg = /<(?:img|svg|svg-wrapper)/i.test(content) || /!\[.*?\]\(.*?\)/.test(content);
    return mentionsGraph && !hasImgOrSvg;
  };

  const handleInsertVisualizerSnippet = (
    qIndex: number,
    target: "content" | "solution",
    snippet: string
  ) => {
    setWorksheetQuestions(prev => {
      const next = [...prev];
      if (!next[qIndex]) return prev;
      const item = { ...next[qIndex] };
      if (target === "content") {
        const cur = item.content || item.question || "";
        const optRegex = /(\n\s*(?:\*{0,2}|[-*]\s*)?(?:[Aa][\.\:\)]|[Aa]\)))/i;
        if (optRegex.test(cur)) {
          item.content = cur.replace(optRegex, `\n\n${snippet}\n\n$1`);
        } else {
          item.content = cur ? `${cur}\n\n${snippet}` : snippet;
        }
        item.question = item.content;
      } else {
        const cur = item.solution || item.explanation || "";
        item.solution = cur ? `${cur}\n\n${snippet}` : snippet;
        item.explanation = item.solution;
      }
      next[qIndex] = item;
      return next;
    });

    // Đồng bộ vào suggestion văn bản (Chỉ tác động trong phần Đề bài, trước phương án A)
    setSuggestion(prev => {
      if (!prev) return prev;
      const qNum = qIndex + 1;
      const solutionBoxIndex = prev.search(/(?:<details\s*class=["']solution-box["']|---\s*HƯỚNG\s*DẪN\s*CHẤM|---\s*BẢNG\s*ĐÁP\s*ÁN|##\s*Hướng\s*dẫn\s*giải|##\s*Lời\s*giải\s*chi\s*tiết)/i);
      let qBody = solutionBoxIndex !== -1 ? prev.substring(0, solutionBoxIndex) : prev;
      const qSol = solutionBoxIndex !== -1 ? prev.substring(solutionBoxIndex) : '';

      const qRegex = new RegExp(`((?:\\*\\*)?(?:Câu|Bài)\\s*${qNum}[:\\.][\\s\\S]*?)(?=(?:\\*\\*)?(?:Câu|Bài)\\s*${qNum + 1}[:\\.]|---|#|$)`, 'i');
      if (qRegex.test(qBody)) {
        qBody = qBody.replace(qRegex, (match) => {
          const optRegex = /(\n\s*(?:\*{0,2}|[-*]\s*)?(?:[Aa][\.\:\)]|[Aa]\)))/i;
          if (optRegex.test(match)) {
            return match.replace(optRegex, `\n\n${snippet}\n\n$1`);
          }
          return `${match.trimEnd()}\n\n${snippet}\n\n`;
        });
        return qBody + qSol;
      }
      return `${prev.trimEnd()}\n\n${snippet}\n\n`;
    });

    showToast(`Đã chèn ${snippet.includes('<svg-wrapper') ? 'BBT (ảnh SVG)' : 'Đồ thị (ảnh PNG)'} vào ${target === 'content' ? 'câu hỏi' : 'lời giải'}!`);
  };

  const handleInsertDocVisualizerSnippet = (target: "content" | "solution", snippet: string) => {
    setSuggestion(prev => {
      const current = prev || "";
      const detailsMatch =
        current.match(/<details(?:\s+class=["']solution-box["'])?[^>]*>([\s\S]*?)<\/details>/i) ||
        current.match(/<details(?:\s+class=["']solution-box["'])?[^>]*>([\s\S]*)$/i);
      const solDelimRegex = /(?:(?:^|\n)\s*---+\s*(?:HƯỚNG DẪN CHẤM|ĐÁP ÁN|LỜI GIẢI|HƯỚNG DẪN GIẢI|BẢNG ĐÁP ÁN)[^\n]*(?:---+)?\s*(?:\n|$)|(?:^|\n)\s*(?:#{1,4}|\*{2,3})\s*(?:(?:PHẦN|Phần)\s*(?:[1-5]|I{1,3}|IV|V)\s*[:.]?\s*)?(?:[1-5]|I{1,3}|IV|V)?\.?\s*(?:HƯỚNG DẪN CHẤM|ĐÁP ÁN|LỜI GIẢI|HƯỚNG DẪN GIẢI|BẢNG ĐÁP ÁN)\b[^\n]*(?:\n|$))/i;

      if (target === "content") {
        if (detailsMatch) {
          const idx = current.indexOf(detailsMatch[0]);
          const before = current.substring(0, idx).trimEnd();
          const after = current.substring(idx);
          return `${before}\n\n${snippet}\n\n${after}`;
        }
        const delimMatch = current.match(solDelimRegex);
        if (delimMatch && delimMatch.index !== undefined) {
          const before = current.substring(0, delimMatch.index).trimEnd();
          const after = current.substring(delimMatch.index);
          return `${before}\n\n${snippet}\n\n${after}`;
        }
        return `${current.trimEnd()}\n\n${snippet}\n\n`;
      } else {
        // target === "solution"
        if (detailsMatch) {
          if (/<\/details>/i.test(detailsMatch[0])) {
            return current.replace(/<\/details>/i, `\n\n${snippet}\n\n</details>`);
          }
          return `${current.trimEnd()}\n\n${snippet}\n\n</details>`;
        }
        return `${current.trimEnd()}\n\n${snippet}\n\n`;
      }
    });

    if (worksheetQuestions.length > 0) {
      handleInsertVisualizerSnippet(0, target, snippet);
    }

    setIsDocVisualizerOpen(false);
    showToast(`Đã chèn ${snippet.includes('<svg-wrapper') ? 'BBT (ảnh SVG)' : 'hình minh họa'} vào ${target === 'content' ? 'đề bài' : 'lời giải'} phiếu học tập!`);
  };

  const handleAiFixBbtForWorksheetQuestion = async (q: any, idx: number) => {
    try {
      // 1. Thử nhận diện hàm số từ nội dung câu hỏi
      const content = q.content || q.question || '';
      const formulaMatch = content.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) || 
                           content.match(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+)/i);
      if (formulaMatch) {
        const formula = formulaMatch[1].trim();
        const bbtData = analyzeFunctionToBbt(formula);
        if (bbtData) {
          const svg = generateBbtSvg(bbtData);
          if (svg) {
            const base64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
            if (base64) {
              const snippet = `\n\n<svg-wrapper data-svg="${base64}"></svg-wrapper>\n\n`;
              handleInsertVisualizerSnippet(idx, 'content', snippet);
              showToast('✨ Đã tự động tạo ảnh BBT (SVG chuẩn SGK) thành công!');
              return;
            }
          }
        }
      }

      // 2. Gọi API /api/fix-question nếu không phân tích trực tiếp được
      const res = await apiFetch('/api/fix-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, mode: 'fix_bbt', subject, grade: selectedGrade })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.question) {
          let newContent = data.question.content || '';
          const tableMatch = newContent.match(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/m);
          if (tableMatch) {
            const svg = convertBbtTableToSvg(tableMatch[1]);
            if (svg) {
              const base64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
              if (base64) {
                newContent = newContent.replace(tableMatch[1], `\n\n<svg-wrapper data-svg="${base64}"></svg-wrapper>\n\n`);
              }
            }
          }
          const updatedQ = { ...data.question, content: newContent };
          setWorksheetQuestions(prev => {
            const next = [...prev];
            next[idx] = { ...next[idx], ...updatedQ };
            return next;
          });
          showToast('✨ AI đã vẽ Bảng biến thiên (dạng ảnh SVG chuẩn SGK) hoàn chỉnh!');
          return;
        }
      }
    } catch (e) {
      console.warn("Lỗi vẽ BBT:", e);
    }

    // Fallback: chèn BBT mẫu chuẩn SGK dạng SVG
    const fallbackBbtTable = `| $x$ | $-\\infty$ | | $-1$ | | $2$ | | $+\\infty$ |\n|---|---|---|---|---|---|---|---|\n| $y'$ | | $+$ | $0$ | $-$ | $0$ | $+$ |\n| $y$ | $-\\infty$ | $\\nearrow$ | $3$ | $\\searrow$ | $-1$ | $\\nearrow$ | $+\\infty$ |`;
    const fallbackSvg = convertBbtTableToSvg(fallbackBbtTable);
    const base64 = fallbackSvg && typeof btoa !== 'undefined' ? btoa(encodeURIComponent(fallbackSvg)) : '';
    const snippet = base64 ? `\n\n<svg-wrapper data-svg="${base64}"></svg-wrapper>\n\n` : `\n\n${fallbackBbtTable}\n\n`;
    handleInsertVisualizerSnippet(idx, 'content', snippet);
    showToast('Đã thêm BBT dạng ảnh SVG vào câu hỏi!');
  };

  const handleAutoGenerateGraphForWorksheetQuestion = (q: any, idx: number) => {
    const content = q.content || q.question || '';
    const formulaMatch = content.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) || 
                         content.match(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+)/i);
    if (formulaMatch) {
      const formula = formulaMatch[1].trim();
      const bbtData = analyzeFunctionToBbt(formula);
      if (bbtData && bbtData.points && bbtData.points.length > 0) {
        // Mở Visualizer ở tab Graph với hàm số đã nhận diện để giáo viên chèn ảnh đồ họa ngay
        setActiveVisualizer({ qIndex: idx, tab: "graph", target: "content" });
        showToast(`Đã nhận diện hàm số ${formula}, sẵn sàng xuất ảnh đồ thị!`);
        return;
      }
    }
    setActiveVisualizer({ qIndex: idx, tab: "graph", target: "content" });
  };

  const handleAutoGenerateAllBbtAndGraphs = async () => {
    setIsAutoGeneratingImages(true);
    let count = 0;
    try {
      // 1. Quét toàn bộ worksheetQuestions
      const updatedQuestions = [...worksheetQuestions];
      for (let i = 0; i < updatedQuestions.length; i++) {
        const q = updatedQuestions[i];
        let content = q.content || q.question || '';
        let solution = q.solution || q.explanation || '';

        const enrichedContent = autoEnrichTextWithVisuals(content, false);
        const enrichedSolution = autoEnrichTextWithVisuals(solution, true);

        if (enrichedContent !== content || enrichedSolution !== solution) {
          count++;
          updatedQuestions[i] = {
            ...q,
            content: enrichedContent,
            solution: enrichedSolution,
            explanation: enrichedSolution
          };
        }
      }
      setWorksheetQuestions(updatedQuestions);

      // 2. Quét và chuyển đổi trong suggestion (document view)
      if (suggestion) {
        const newSuggestion = autoEnrichTextWithVisuals(suggestion);
        if (newSuggestion !== suggestion) {
          count++;
          setSuggestion(newSuggestion);
        }
      }

      showToast(`🎉 Đã tự động tạo và xuất ảnh vector cho ${count > 0 ? `${count} phần (BBT/Đồ thị)` : 'tất cả phần trong phiếu bài tập'}!`);
    } catch (err) {
      console.warn("Lỗi auto generate:", err);
      showToast("Đã hoàn tất kiểm tra BBT và Đồ thị.");
    } finally {
      setIsAutoGeneratingImages(false);
    }
  };

  const toggleSolution = (id: string | number) => {
    setOpenSolutions(prev => ({
      ...prev,
      [id]: !(prev[id] !== undefined ? prev[id] : showAllSolutions)
    }));
  };

  const toggleAllSolutions = () => {
    const nextState = !showAllSolutions;
    setShowAllSolutions(nextState);
    if (nextState && !includeDetailedSolution) {
      setIncludeDetailedSolution(true);
    }
    const updated: Record<string | number, boolean> = { 'doc-solution': nextState };
    if (worksheetQuestions && worksheetQuestions.length > 0) {
      worksheetQuestions.forEach((q, idx) => {
        updated[q.id || idx + 1] = nextState;
      });
    }
    setOpenSolutions(updated);
    showToast(nextState ? "👁️ Đã hiện tất cả lời giải chi tiết!" : "🙈 Đã ẩn tất cả lời giải chi tiết!");
  };

  const isSolutionOpen = (id: string | number) => {
    return openSolutions[id] !== undefined ? openSolutions[id] : showAllSolutions;
  };
  
  useEffect(() => {
    setHistoryItems(getHistory().filter(item => item.type === 'PHT'));
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [isGeneratingInteractive, setIsGeneratingInteractive] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [isUploadExamModalOpen, setIsUploadExamModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Google Auth & Room History States
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);
  const [examsHistory, setExamsHistory] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem("eduplan_worksheet_exams_history");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [selectedRoomForResults, setSelectedRoomForResults] = useState<string | null>(null);
  const [selectedRoomResultsData, setSelectedRoomResultsData] = useState<any | null>(null);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [previewRoomCode, setPreviewRoomCode] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth((user, token) => {
      setGoogleUser(user);
      setGoogleToken(token || null);
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleGoogleLogin = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setGoogleToken(res.accessToken);
        alert(`Đăng nhập Google thành công: ${res.user.displayName}`);
      }
    } catch (err: any) {
      alert("Lỗi đăng nhập Google: " + err.message);
    }
  };

  const handleGoogleLogout = async () => {
    if (confirm("Bạn có chắc chắn muốn đăng xuất tài khoản Google không?")) {
      await googleSignOut();
      setGoogleUser(null);
      setGoogleToken(null);
    }
  };

  const isValidGoogleSheetUrl = (url?: string | null): boolean => {
    if (!url || typeof url !== 'string') return false;
    if (!url.includes("docs.google.com/spreadsheets/d/")) return false;
    const match = url.match(/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (!match || !match[1]) return false;
    return match[1].length >= 15;
  };

  const handleCreateAndLinkSheet = async () => {
    if (!selectedRoomResultsData) return;
    const code = selectedRoomForResults;
    if (!code) return;

    setIsSyncingSheet(true);
    try {
      let token = getCachedToken();
      if (!token) {
        const authRes = await googleSignIn();
        if (authRes) {
          setGoogleUser(authRes.user);
          setGoogleToken(authRes.accessToken);
          token = authRes.accessToken;
        }
      }

      if (!token) {
        throw new Error("Chưa xác thực tài khoản Google. Vui lòng nhấn đăng nhập Google.");
      }

      const sheet = await createGoogleSheet(selectedRoomResultsData.examTitle || code);
      const updatedData = {
        ...selectedRoomResultsData,
        linkedSheetId: sheet.id,
        linkedSheetUrl: sheet.url
      };

      const savedLocal = await saveExamToCloud(code, updatedData, { syncToSheets: false });
      if (!savedLocal) {
        throw new Error("Không thể cập nhật liên kết tệp Trang tính vào bộ nhớ trình duyệt.");
      }

      const subs = updatedData.submissions || [];
      if (subs.length > 0) {
        await syncSubmissionsToSheet(sheet.id, updatedData.examTitle || code, subs).catch(() => {});
      }

      setSelectedRoomResultsData(updatedData);

      const updatedHistory = examsHistory.map((h: any) => {
        if (h.code === code) {
          return { ...h, linkedSheetId: sheet.id, linkedSheetUrl: sheet.url };
        }
        return h;
      });
      setExamsHistory(updatedHistory);
      safeLocalStorageSetItem("eduplan_worksheet_exams_history", JSON.stringify(updatedHistory));

      window.open(sheet.url, '_blank');
    } catch (err: any) {
      if (err?.message) {
        alert("Lỗi tạo/liên kết Trang tính: " + err.message);
      }
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleSyncExistingSheet = async () => {
    if (!selectedRoomResultsData) return;
    const code = selectedRoomForResults;
    if (!code) return;

    const sheetId = selectedRoomResultsData.linkedSheetId;
    if (!sheetId) return;

    setIsSyncingSheet(true);
    try {
      const subs = selectedRoomResultsData.submissions || [];
      await syncSubmissionsToSheet(sheetId, selectedRoomResultsData.examTitle || code, subs);
      alert("⚡ Đã đồng bộ hóa dữ liệu bảng điểm mới nhất lên Google Sheets thành công!");
    } catch (err: any) {
      alert("Lỗi đồng bộ Trang tính: " + err.message);
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleSaveCustomSheetUrl = async (urlToSave?: string) => {
    const targetUrl = (urlToSave || manualSheetUrlInput || '').trim();
    if (!targetUrl) {
      alert("Vui lòng nhập đường link Google Sheet (ví dụ: https://docs.google.com/spreadsheets/d/.../edit).");
      return;
    }
    if (!isValidGoogleSheetUrl(targetUrl)) {
      alert("Đường link Google Sheet không hợp lệ. Link phải có dạng: https://docs.google.com/spreadsheets/d/.../edit");
      return;
    }

    const match = targetUrl.match(/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    const sheetId = match ? match[1] : '';
    const code = selectedRoomForResults;
    if (!code) return;

    const updatedData = {
      ...(selectedRoomResultsData || {}),
      linkedSheetId: sheetId,
      linkedSheetUrl: targetUrl
    };

    try {
      await saveExamToCloud(code, updatedData, { syncToSheets: false });

      setSelectedRoomResultsData(updatedData);

      const updatedHistory = examsHistory.map((h: any) => {
        if (h.code === code) {
          return { ...h, linkedSheetId: sheetId, linkedSheetUrl: targetUrl };
        }
        return h;
      });
      setExamsHistory(updatedHistory);
      safeLocalStorageSetItem("eduplan_worksheet_exams_history", JSON.stringify(updatedHistory));

      showToast(`✅ Đã liên kết Google Sheet thành công với phòng thi ${code}!`);
    } catch (e: any) {
      alert("Lỗi khi lưu liên kết: " + e.message);
    }
  };

  const handleUnlinkSheet = async () => {
    const code = selectedRoomForResults;
    if (!code) return;

    const updatedData = {
      ...(selectedRoomResultsData || {}),
      linkedSheetId: null,
      linkedSheetUrl: null
    };

    try {
      await saveExamToCloud(code, updatedData, { syncToSheets: false });

      setSelectedRoomResultsData(updatedData);

      const updatedHistory = examsHistory.map((h: any) => {
        if (h.code === code) {
          return { ...h, linkedSheetId: null, linkedSheetUrl: null };
        }
        return h;
      });
      setExamsHistory(updatedHistory);
      safeLocalStorageSetItem("eduplan_worksheet_exams_history", JSON.stringify(updatedHistory));

      setManualSheetUrlInput('');
      showToast(`Đã hủy liên kết Google Sheet cho phòng ${code}`);
    } catch (e: any) {
      alert("Lỗi: " + e.message);
    }
  };

  const handleOneClickQuickConnectSheet = async () => {
    if (!selectedRoomForResults) return;

    // If already valid Google Sheet, open directly
    const existingUrl = selectedRoomResultsData?.linkedSheetUrl;
    if (isValidGoogleSheetUrl(existingUrl)) {
      window.open(existingUrl, '_blank');
      return;
    }

    setIsSyncingSheet(true);
    try {
      const code = selectedRoomForResults;
      const title = selectedRoomResultsData?.examTitle || `Phòng thi ${code}`;

      let token = getCachedToken();
      if (!token) {
        try {
          const authRes = await googleSignIn();
          if (authRes) {
            setGoogleUser(authRes.user);
            setGoogleToken(authRes.accessToken);
            token = authRes.accessToken;
          }
        } catch (authErr) {
          console.warn("Google auth bypassed or not available in this environment:", authErr);
        }
      }

      // Khi có token Google OAuth hợp lệ (ví dụ tên miền đã duyệt)
      if (token) {
        const sheet = await createGoogleSheet(title);
        const subs = selectedRoomResultsData?.submissions || [];
        if (subs.length > 0) {
          await syncSubmissionsToSheet(sheet.id, title, subs).catch(() => {});
        }

        const updatedData = {
          ...(selectedRoomResultsData || {}),
          linkedSheetId: sheet.id,
          linkedSheetUrl: sheet.url
        };

        await saveExamToCloud(code, updatedData, { syncToSheets: false });

        setSelectedRoomResultsData(updatedData);

        const updatedHistory = examsHistory.map((h: any) => {
          if (h.code === code) {
            return { ...h, linkedSheetId: sheet.id, linkedSheetUrl: sheet.url };
          }
          return h;
        });
        setExamsHistory(updatedHistory);
        safeLocalStorageSetItem("eduplan_worksheet_exams_history", JSON.stringify(updatedHistory));

        setManualSheetUrlInput(sheet.url);
        window.open(sheet.url, '_blank');
        showToast("✅ Đã tạo Google Sheet và đồng bộ dữ liệu điểm số thành công!");
        return;
      }

      // CƠ CHẾ 1-CLICK DỰ PHÒNG THÔNG MINH CHO DESKTOP / WEBVIEW / KHÔNG CẦN ĐĂNG NHẬP:
      // 1. Sao chép dữ liệu bảng điểm học sinh dạng bảng (TSV) vào Clipboard
      const subs = selectedRoomResultsData?.submissions || [];
      const tsvHeaders = ["STT", "Họ và tên học sinh", "Lớp", "Tổng điểm (10)", "Thời gian nộp"].join("\t");
      const tsvRows = subs.map((s: any, idx: number) => [
        idx + 1,
        s.studentName || "Học sinh",
        s.studentClass || "N/A",
        s.totalScore ?? 0,
        new Date(s.submittedAt || Date.now()).toLocaleString('vi-VN')
      ].join("\t")).join("\n");
      const tsvContent = `${tsvHeaders}\n${tsvRows}`;

      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(tsvContent).catch(() => {});
      }

      // 2. Xuất ngay file Excel .xlsx chuẩn về máy tính
      handleExportResultsToExcel();

      // 3. Mở tab Google Sheet mới trực tiếp trên trình duyệt
      window.open('https://sheets.new', '_blank');

      showToast(`⚡ Đã mở Google Sheets & sao chép bảng điểm phòng ${code}! Dán (Ctrl+V) vào ô A1 để xem.`);
    } catch (e: any) {
      if (e?.message) {
        showToast("Thông báo: " + e.message);
      }
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleLoadRoomResults = async (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    setSelectedRoomForResults(cleanCode);
    setIsLoadingResults(true);
    try {
      const data = await fetchExamFromCloud(cleanCode);

      if (data) {
        try {
          const remoteSubs = await fetchSubmissionsFromGoogleSheets(cleanCode);
          if (remoteSubs.length > 0) {
            const mergedSubs = Array.isArray(data.submissions) ? [...data.submissions] : [];
            remoteSubs.forEach((s: any) => {
              const isDup = mergedSubs.some((m: any) =>
                String(m.studentName || '').trim().toLowerCase() === String(s.studentName || '').trim().toLowerCase() &&
                String(m.studentClass || m.className || '').trim().toLowerCase() === String(s.studentClass || s.className || '').trim().toLowerCase() &&
                Math.abs(new Date(m.timestamp || m.submittedAt || 0).getTime() - new Date(s.timestamp || s.submittedAt || 0).getTime()) < 3 * 60 * 1000
              );
              if (!isDup) {
                mergedSubs.push({
                  ...s,
                  studentClass: s.studentClass || s.className || '',
                  totalScore: s.totalScore ?? s.score ?? 0,
                  submittedAt: s.submittedAt || s.timestamp
                });
              }
            });
            data.submissions = mergedSubs;
          }
        } catch (e) {}

        setSelectedRoomResultsData(data);
        if (data.linkedSheetUrl) {
          setManualSheetUrlInput(data.linkedSheetUrl);
        } else {
          setManualSheetUrlInput('');
        }
      } else {
        throw new Error("Không tìm thấy dữ liệu phòng thi trên Google Sheets hoặc bộ nhớ trình duyệt.");
      }
    } catch (err: any) {
      alert("Lỗi tải kết quả phòng thi: " + err.message);
    } finally {
      setIsLoadingResults(false);
    }
  };

  const handleExportResultsToExcel = async () => {
    if (!selectedRoomResultsData || !selectedRoomResultsData.submissions) return;
    const XLSX = await import('xlsx');
    const excelRows = selectedRoomResultsData.submissions.map((sub: any, idx: number) => ({
      "STT": idx + 1,
      "Họ và tên": sub.studentName,
      "Lớp": sub.studentClass,
      "Điểm số": sub.totalScore,
      "Thời gian nộp": new Date(sub.submittedAt || Date.now()).toLocaleString('vi-VN')
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Kết quả phòng thi");
    XLSX.writeFile(workbook, `BangDiem_${selectedRoomForResults}.xlsx`);
  };

  const handleDeleteRoomFromHistory = async (code: string) => {
    let confirmed = true;
    try {
      if (typeof window !== 'undefined' && window.confirm) {
        confirmed = window.confirm(`Bạn có chắc muốn xóa phòng thi / phiếu online ${code} khỏi lịch sử?`);
      }
    } catch (e) {
      confirmed = true;
    }

    if (confirmed) {
      // 1. Update local state & localStorage immediately
      setExamsHistory(prev => {
        const updated = prev.filter(r => r.code !== code);
        try {
          localStorage.setItem("eduplan_worksheet_exams_history", JSON.stringify(updated));
          localStorage.removeItem(`examCache_${code}`);
        } catch (e) {
          console.warn("Could not update localStorage on room delete:", e);
        }
        return updated;
      });

      try {
        const teacherSaved = localStorage.getItem("eduplan_teacher_exams_history");
        if (teacherSaved) {
          const parsed = JSON.parse(teacherSaved);
          if (Array.isArray(parsed)) {
            const updatedTeacher = parsed.filter((r: any) => r.code !== code && r.id !== code);
            localStorage.setItem("eduplan_teacher_exams_history", JSON.stringify(updatedTeacher));
          }
        }
      } catch (e) {
        console.warn("Could not clean teacher history:", e);
      }

      if (selectedRoomForResults === code) {
        setSelectedRoomForResults(null);
        setSelectedRoomResultsData(null);
      }

      deleteExamFromLocalStore(code);

      showToast(`Đã xóa phiếu online ${code} thành công!`);
    }
  };

  const handleRefreshExamUrl = async (roomCode: string) => {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) return;

    try {
      const examData = await fetchExamFromCloud(cleanCode);

      if (!examData) {
        throw new Error(`Không tìm thấy dữ liệu phiếu bài tập / đề thi cho mã "${cleanCode}" trong bộ nhớ trình duyệt.`);
      }

      const refreshedPayload = {
        ...examData,
        id: cleanCode,
        customId: cleanCode,
        updatedAt: new Date().toISOString()
      };

      await saveExamToCloud(cleanCode, refreshedPayload);

      // Register mappings via registerExamUrlMapping
      registerExamUrlMapping(cleanCode, cleanCode);
      registerExamUrlMapping(`/exam/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/p/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/thi/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/worksheet/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/?pin=${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/#/exam/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/?view=worksheet&data=${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/?data=${cleanCode}`, cleanCode);

      const publicBase = getPublicAppUrl() || window.location.origin;
      const newShareUrl = `${publicBase}/?pin=${cleanCode}`;
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(newShareUrl);
      }

      showToast(`🎉 Đã làm mới & tái ánh xạ URL kỳ thi ${cleanCode} thành công! Link đã được sao chép.`);
    } catch (err: any) {
      alert("Lỗi khi làm mới URL kỳ thi: " + err.message);
    }
  };

  const handleDeleteSubmission = async (subIndex: number) => {
    if (!selectedRoomResultsData) return;
    const code = selectedRoomForResults;
    if (!code) return;

    const student = selectedRoomResultsData.submissions?.[subIndex];
    if (!student) return;

    if (!confirm(`Bạn có chắc chắn muốn xóa bài làm của học sinh ${student.studentName} (Lớp ${student.studentClass})?`)) {
      return;
    }

    const updatedSubmissions = selectedRoomResultsData.submissions.filter((_: any, i: number) => i !== subIndex);
    const updatedData = {
      ...selectedRoomResultsData,
      submissions: updatedSubmissions
    };

    try {
      const savedLocal = await saveExamToCloud(code, updatedData, { syncToSheets: false });
      if (!savedLocal) {
        throw new Error("Không thể cập nhật danh sách bài làm trong bộ nhớ trình duyệt.");
      }

      setSelectedRoomResultsData(updatedData);
      showToast("Đã xóa kết quả bài làm của học sinh!");
    } catch (err: any) {
      alert("Lỗi khi xóa bài làm: " + err.message);
    }
  };
  
  const exportRef = useRef<HTMLDivElement>(null);
  const worksheetTypes = [
    "Đề 3 phần (12 câu TN nhiều lựa chọn; 4 câu Đ/S; 6 câu TL ngắn)",
    "Đề 4 phần (12 câu TN; 2 câu Đ/S; 4 câu TL ngắn; 3 câu Tự luận)",
    "Kết hợp trắc nghiệm và tự luận",
    "Chỉ trắc nghiệm khách quan",
    "Chỉ tự luận",
    "Bài tập thực hành / Dự án nhỏ"
  ];

  
  const handleGenerateInteractive = async () => {
    if (!customLessonName) {
      setError("Vui lòng nhập tên bài học / chủ đề.");
      return;
    }
    
    setIsGeneratingInteractive(true);
    setError(null);
    setShareLink("");
    
    try {
      // 1. Generate Interactive Worksheet JSON
      const response = await apiFetch('/api/generate-interactive-worksheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lesson: customLessonName,
          subject: subject,
          grade: selectedGrade,
          type: worksheetType,
          additionalNotes,
          numPartI,
          numPartII,
          numPartIII,
          numPartIV,
          realWorldPercent,
          includeRealWorldVD,
          realWorldVDPercent: effectiveVDPercent,
          includeRealWorldVDC,
          realWorldVDCPercent: effectiveVDCPercent,
          includeRealWorldVisuals,
          hasParametric
        })
      });

      if (!response.ok) {
        let errMsg = "Lỗi khi tạo phiếu bài tập tương tác.";
        try {
          const errRes = await response.json();
          if (errRes && errRes.error) {
            errMsg = typeof errRes.error === 'string' ? errRes.error : (errRes.error.message || JSON.stringify(errRes.error));
          }
        } catch (e) {
          try {
            const rawText = await response.text();
            if (rawText && !rawText.trim().startsWith('<')) errMsg = rawText;
          } catch (e2) {}
        }
        throw new Error(errMsg);
      }

      let examData: any;
      try {
        examData = await response.json();
      } catch (e) {
        let rawText = "";
        try {
          rawText = await response.text();
        } catch (e2) {}
        if (rawText.trim().startsWith('<') || rawText.includes('<!DOCTYPE html>')) {
          throw new Error("Dịch vụ tạo đề tạm thời gián đoạn hoặc API Key chưa được nạp đúng. Vui lòng kiểm tra lại cấu hình API trong Cài đặt.");
        }
        try {
          examData = parseApiResponse(rawText);
        } catch (e3) {
          throw new Error("Máy chủ AI hiện đang tạm thời quá tải (Lỗi 503 Service Unavailable). Thầy cô vui lòng bấm thử lại sau ít phút.");
        }
      }

      if (examData?.error) {
        throw new Error(typeof examData.error === 'string' ? examData.error : (examData.error.message || JSON.stringify(examData.error)));
      }

      if (typeof examData === 'string') {
        examData = parseApiResponse(examData);
      } else if (examData && !examData.questions && (examData.result || examData.text)) {
        const raw = examData.result || examData.text;
        try {
          examData = parseApiResponse(raw);
        } catch (e) {}
      }

      if (!examData || !Array.isArray(examData.questions) || examData.questions.length === 0) {
        throw new Error("Dữ liệu phiếu bài tập trả về từ AI rỗng hoặc chưa đúng định dạng. Thầy cô vui lòng nhấn 'Tự động tạo Phiếu học tập' để thử lại.");
      }
      
      // Clean and sanitize math formulas & embed mathematically exact real-world figures for interactive online worksheet questions
      const sanitizedInteractiveQuestions = (examData.questions || []).map((q: any, idx: number) => {
        const sol = (q.solution || q.explanation || "").trim();
        let cleanContent = sanitizeExamQuestion(resolveRealWorldFiguresInText(q.content || q.question || '', false));
        let cleanSolution = sanitizeAndPolishMath(resolveRealWorldFiguresInText(sol, false));

        if (includeRealWorldVisuals && q.figureSpec && typeof q.figureSpec === 'object' && !cleanContent.includes('<svg-wrapper')) {
          const figSvg = renderRealWorldMathFigureSvg(q.figureSpec, q.content || q.question || '');
          if (figSvg) {
            const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(figSvg)) : '';
            if (b64) {
              cleanContent = `${cleanContent.trimEnd()}\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
            }
          }
        }

        return {
          ...q,
          id: idx + 1,
          number: idx + 1,
          content: cleanContent,
          question: cleanContent,
          options: Array.isArray(q.options) ? q.options.map((opt: string) => cleanOptionText(opt)) : q.options,
          tfStatements: Array.isArray(q.tfStatements) ? q.tfStatements.map((tf: any) => ({
            ...tf,
            statement: sanitizeExamQuestion(tf.statement || '')
          })) : q.tfStatements,
          correctAnswer: q.correctAnswer ? sanitizeAndPolishMath(q.correctAnswer) : undefined,
          solution: cleanSolution,
          explanation: cleanSolution
        };
      });

      // 2. Wrap it for the StudentExamView
      const payload = {
        examData: {
          examName: examData.examName || `Phiếu bài tập: ${customLessonName}`,
          subject: subject,
          grade: selectedGrade,
        },
        codes: [
          {
            code: "PHT_01",
            questions: sanitizedInteractiveQuestions
          }
        ]
      };
      
      // 3. Generate 6-char fallback PIN and save to server/cloud store
      const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let fallbackCode = '';
      for (let i = 0; i < 6; i++) {
        fallbackCode += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      const examId = fallbackCode;

      // Lưu cấu hình phiếu trực tiếp vào localStorage trình duyệt
      try {
        await saveExamToCloud(examId, payload);
        registerExamUrlMapping(`/exam/${examId}`, examId);
        registerExamUrlMapping(`/p/${examId}`, examId);
        registerExamUrlMapping(`/thi/${examId}`, examId);
        registerExamUrlMapping(`/?pin=${examId}`, examId);
        registerExamUrlMapping(`/#/exam/${examId}`, examId);
      } catch (e) {}

      // Primary link is clean short PIN url (~40 chars)
      const publicBase = getPublicAppUrl() || window.location.origin;
      const shortLink = `${publicBase}/?pin=${examId}`;
      let compressed = '';
      try {
        const payloadJson = JSON.stringify(payload);
        if (payloadJson.length <= 80_000) {
          compressed = LZString.compressToEncodedURIComponent(payloadJson);
        }
      } catch (compErr) {
        console.warn("LZString compression error:", compErr);
      }

      const fullBackupLink = compressed 
        ? `${publicBase}/?pin=${examId}#data=${compressed}`
        : shortLink;
       
      setShareLink(shortLink);

      // Save room to history
      const roomCode = examId;
      const newRoom = {
        code: roomCode,
        examTitle: payload.examData.examName,
        subject: subject,
        grade: selectedGrade,
        duration: 45,
        createdAt: new Date().toISOString(),
        shareLink: shortLink,
        backupLink: fullBackupLink,
        linkedSheetId: null,
        linkedSheetUrl: null
      };
      const updatedHistory = [newRoom, ...examsHistory.filter(h => h.code !== newRoom.code)].slice(0, 50);
      setExamsHistory(updatedHistory);
      if (!safeLocalStorageSetItem("eduplan_worksheet_exams_history", JSON.stringify(updatedHistory))) {
        const slimHistory = updatedHistory.map((h, idx) =>
          idx === 0 ? h : { ...h, backupLink: h.shareLink || '' }
        );
        safeLocalStorageSetItem("eduplan_worksheet_exams_history", JSON.stringify(slimHistory));
      }
      safeLocalStorageSetItem(`examCache_${roomCode}`, JSON.stringify(payload));
      
      // Cập nhật danh sách câu hỏi để giáo viên kiểm tra lời giải chi tiết trực quan
      const formattedQuestions = (sanitizedInteractiveQuestions || []).map((q: any, idx: number) => {
        let content = resolveRealWorldFiguresInText(embedTikzSvgsInText(q.content || q.question || ''), false);
        let solution = resolveRealWorldFiguresInText(embedTikzSvgsInText((q.solution || q.explanation || "").trim()), false);

        // Chuyển đổi toàn bộ BBT markdown tables sang SVG vector chuẩn SGK
        content = content.replace(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm, (match) => {
          if (/(?:y'|f'\(x\)|\\searrow|\\nearrow)/i.test(match)) {
            const svg = convertBbtTableToSvg(match);
            if (svg) {
              const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
              if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
            }
          }
          return match;
        });

        solution = solution.replace(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm, (match) => {
          if (/(?:y'|f'\(x\)|\\searrow|\\nearrow)/i.test(match)) {
            const svg = convertBbtTableToSvg(match);
            if (svg) {
              const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
              if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
            }
          }
          return match;
        });

        // Tự động phân tích và tạo ảnh BBT nếu câu hỏi nhắc đến BBT mà chưa có bảng
        if (isMissingBbt(content)) {
          const fMatch = content.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) || 
                         content.match(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+)/i);
          if (fMatch) {
            const bbt = analyzeFunctionToBbt(fMatch[1].trim());
            if (bbt) {
              const svg = generateBbtSvg(bbt);
              if (svg) {
                const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
                if (b64) content += `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
              }
            }
          }
        }

        // Tự động phân tách phương án nếu còn dính trong content
        let finalContent = content;
        let finalOptions = q.options ? q.options.map((opt: string) => cleanOptionText(opt)) : [];
        if (q.type === 'mc' || !q.type || finalOptions.length < 2) {
          const mcMatch = content.match(/^(.*?)(?:\s+)(?:[-*]\s*)?(?:\*{0,2}|<b>)?A[\.\):]\s*([\s\S]*?)(?:\s+)(?:[-*]\s*)?(?:\*{0,2}|<b>)?B[\.\):]\s*([\s\S]*?)(?:\s+)(?:[-*]\s*)?(?:\*{0,2}|<b>)?C[\.\):]\s*([\s\S]*?)(?:\s+)(?:[-*]\s*)?(?:\*{0,2}|<b>)?D[\.\):]\s*([\s\S]*)$/i);
          if (mcMatch) {
            finalContent = mcMatch[1].trim();
            finalOptions = [
              cleanOptionText(mcMatch[2]),
              cleanOptionText(mcMatch[3]),
              cleanOptionText(mcMatch[4]),
              cleanOptionText(mcMatch[5])
            ];
          } else {
            finalContent = cleanQuestionStem(content, finalOptions, q.tfStatements);
          }
        } else {
          finalContent = cleanQuestionStem(content, finalOptions, q.tfStatements);
        }

        return {
          ...q,
          id: q.id || idx + 1,
          content: finalContent,
          solution,
          explanation: solution,
          options: finalOptions
        };
      });

      setWorksheetQuestions(formattedQuestions);
      setViewMode('questions');

      // Tạo gợi ý hiển thị cho chế độ Bản in A4
      const generatedDoc = formattedQuestions.map((q: any, i: number) => {
        let t = `### Câu ${i + 1}: ${q.content}\n`;
        if (q.options && q.options.length > 0) {
          t += q.options.map((opt: string, oIdx: number) => `- **${String.fromCharCode(65 + oIdx)}.** ${opt}`).join('\n') + '\n';
        }
        if (q.tfStatements && q.tfStatements.length > 0) {
          t += q.tfStatements.map((s: any, sIdx: number) => `- **${String.fromCharCode(97 + sIdx)})** ${s.statement || s}`).join('\n') + '\n';
        }
        if (q.solution) {
          t += `\n*Lời giải chi tiết:*\n${q.solution}\n`;
        }
        return t;
      }).join('\n---\n\n');
      setSuggestion(generatedDoc);
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Không thể tạo phiếu bài tập tương tác lúc này.");
    } finally {
      setIsGeneratingInteractive(false);
    }
  };


  const handleGenerate = async () => {
    if (!customLessonName) {
      setError("Vui lòng nhập tên bài học hoặc chủ đề.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setSuggestion("");
    setStreamProgress({ percentage: 10, text: "Khởi tạo kết nối tạo phiếu học tập..." });
    
    try {
      const semData = getKnttCurriculum(subject, selectedGrade, selectedSemester);
      const currentChapter = semData?.chapters.find(c => c.id === selectedChapterId);
      const selectedChapterName = currentChapter?.name || "";

      const response = await apiFetch('/api/generate-worksheet-stream', {
        method: 'POST',
        headers: getApiHeaders({
          headers: { 'Content-Type': 'application/json' }
        }),
        body: JSON.stringify({
          lesson: customLessonName,
          chapter: selectedChapterName,
          semester: selectedSemester,
          subject: subject,
          grade: selectedGrade,
          type: worksheetType,
          layoutStyle: layoutStyle,
          numMC: numMC !== "auto" ? Number(numMC) : undefined,
          numEssay: numEssay !== "auto" ? Number(numEssay) : undefined,
          includeRealWorld: includeRealWorld,
          answerMode: answerMode,
          additionalNotes,
          numPartI,
          numPartII,
          numPartIII,
          numPartIV,
          realWorldPercent,
          includeRealWorldVD,
          realWorldVDPercent: effectiveVDPercent,
          includeRealWorldVDC,
          realWorldVDCPercent: effectiveVDCPercent,
          includeRealWorldVisuals,
          hasParametric,
          includeDottedLines
        })
      });

      // Key status and auto-fallback rotation are managed centrally by apiFetch & Key Pool

      if (!response.ok || !response.body) {
        let errMessage = "";
        try {
          const errData = await response.json();
          errMessage = errData.error || errData.message || "";
        } catch (e) {
          try { errMessage = await response.text(); } catch (e2) {}
        }

        if (errMessage) {
          setError(errMessage);
          setIsLoading(false);
          setStreamProgress(null);
          return;
        }

        // Fallback to non-stream if streaming unavailable
        try {
          const resNonStream = await apiFetch('/api/generate-worksheet', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lesson: customLessonName,
              chapter: selectedChapterName,
              semester: selectedSemester,
              subject,
              grade: selectedGrade,
              type: worksheetType, layoutStyle, answerMode, additionalNotes,
              numPartI, numPartII, numPartIII, numPartIV,
              realWorldPercent,
              includeRealWorldVD,
              realWorldVDPercent: effectiveVDPercent,
              includeRealWorldVDC,
              realWorldVDCPercent: effectiveVDCPercent,
              includeRealWorldVisuals,
              hasParametric,
              includeDottedLines
            })
          });
          const data = await resNonStream.json();
          if (data && data.result) {
            let resText = data.result;
            if (typeof resText === 'string' && resText.trim().startsWith('{')) {
              try {
                const parsedObj = safeJsonParse(resText);
                if (parsedObj && (parsedObj.part1 || parsedObj.part2 || parsedObj.part3 || parsedObj.questions || parsedObj.summary)) {
                  resText = formatStructuredJsonToMarkdown(parsedObj);
                }
              } catch (e) {}
            }
            const resolvedNonStream = normalizeMathText(resolveRealWorldFiguresInText(resText || '', false));
            setSuggestion(resolvedNonStream);
            setStreamProgress({ percentage: 100, text: "Tạo phiếu học tập hoàn tất!" });
            setTimeout(() => setStreamProgress(null), 1000);
            setIsLoading(false);
            triggerGlobalMathRender();
            return;
          }
        } catch (nonStreamErr: any) {
          console.warn("Non-stream fallback also failed:", nonStreamErr);
          if (nonStreamErr?.message) {
            setError(nonStreamErr.message);
            setIsLoading(false);
            setStreamProgress(null);
            return;
          }
        }

        setError("Máy chủ AI hiện đang tạm thời quá tải (Lỗi 503 Service Unavailable). Thầy cô vui lòng nhấn nút 'Tự động tạo Phiếu học tập' để thử lại sau ít phút.");
        setIsLoading(false);
        setStreamProgress(null);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let rawAccumulated = "";

      let lastProgressTime = 0;
      let lastPreviewTime = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        rawAccumulated += chunk;

        // Check if stream contains raw server error string
        if (rawAccumulated.includes('SERVER_ERROR:') || rawAccumulated.includes('"code": 503') || rawAccumulated.includes('"code":503') || rawAccumulated.includes('Service Unavailable')) {
          setError("Máy chủ AI hiện đang quá tải (Lỗi 503 Service Unavailable). Thầy cô vui lòng nhấn nút 'Tự động tạo Phiếu học tập' bên dưới để thử lại.");
          // Clean out raw server error json from suggestion preview
          const cleanText = rawAccumulated
            .replace(/SERVER_ERROR:[\s\S]*/g, '')
            .replace(/\{"error":[\s\S]*/g, '')
            .trim();
          setSuggestion(normalizeMathText(cleanText));
          setIsLoading(false);
          setStreamProgress(null);
          return;
        }

        const now = Date.now();
        if (now - lastPreviewTime > 450) {
          lastPreviewTime = now;
          if (!rawAccumulated.trim().startsWith('{')) {
            setSuggestion(resolveRealWorldFiguresInText(rawAccumulated, true));
          }
        }

        if (now - lastProgressTime > 220) {
          lastProgressTime = now;
          // Update progress bar based on structural sections inside throttle window
          if (rawAccumulated.includes('details') || rawAccumulated.includes('ĐÁP ÁN') || rawAccumulated.includes('HƯỚNG DẪN GIẢI')) {
            setStreamProgress({ percentage: 95, text: "Đang hoàn thiện Đáp án & Hướng dẫn giải..." });
          } else if (rawAccumulated.includes('PHẦN IV')) {
            setStreamProgress({ percentage: 80, text: "Đang sinh PHẦN IV: Bài tập tự luận..." });
          } else if (rawAccumulated.includes('PHẦN III')) {
            setStreamProgress({ percentage: 60, text: "Đang sinh PHẦN III: Trắc nghiệm trả lời ngắn..." });
          } else if (rawAccumulated.includes('PHẦN II')) {
            setStreamProgress({ percentage: 40, text: "Đang sinh PHẦN II: Trắc nghiệm Đúng / Sai..." });
          } else if (rawAccumulated.includes('PHẦN I')) {
            setStreamProgress({ percentage: 25, text: "Đang sinh PHẦN I: Trắc nghiệm lựa chọn..." });
          } else {
            setStreamProgress({ percentage: 15, text: "Đang thiết lập lý thuyết trọng tâm..." });
          }
        }
      }

      let inputToFormat = rawAccumulated;
      if (rawAccumulated.trim().startsWith('{')) {
        try {
          const parsedObj = safeJsonParse(rawAccumulated);
          if (parsedObj && (parsedObj.part1 || parsedObj.part2 || parsedObj.part3 || parsedObj.questions || parsedObj.summary)) {
            inputToFormat = formatStructuredJsonToMarkdown(parsedObj);
          }
        } catch (e) {}
      }

      let processedResult = preProcessMathContent(inputToFormat);
      processedResult = resolveRealWorldFiguresInText(processedResult, false);
      processedResult = embedTikzSvgsInText(processedResult);
      processedResult = processedResult.replace(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm, (match) => {
        if (/(?:y'|f'\(x\)|\\searrow|\\nearrow)/i.test(match)) {
          const svg = convertBbtTableToSvg(match);
          if (svg) {
            const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
            if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
          }
        }
        return match;
      });

      setSuggestion(processedResult);
      setStreamProgress({ percentage: 100, text: "Tạo phiếu học tập thành công!" });

      // Automatically parse structured questions
      try {
        const parsed = parseRawExamText(processedResult);
        if (parsed && parsed.length > 0) {
          const enriched = parsed.map((q, idx) => {
            let content = resolveRealWorldFiguresInText(embedTikzSvgsInText(q.content || ''), false);
            let solution = resolveRealWorldFiguresInText(embedTikzSvgsInText(q.solution || q.explanation || ''), false);

            content = content.replace(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm, (match) => {
              if (/(?:y'|f'\(x\)|\\searrow|\\nearrow)/i.test(match)) {
                const svg = convertBbtTableToSvg(match);
                if (svg) {
                  const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
                  if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
                }
              }
              return match;
            });

            solution = solution.replace(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm, (match) => {
              if (/(?:y'|f'\(x\)|\\searrow|\\nearrow)/i.test(match)) {
                const svg = convertBbtTableToSvg(match);
                if (svg) {
                  const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
                  if (b64) return `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
                }
              }
              return match;
            });

            if (isMissingBbt(content)) {
              const fMatch = content.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) || 
                             content.match(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+)/i);
              if (fMatch) {
                const bbt = analyzeFunctionToBbt(fMatch[1].trim());
                if (bbt) {
                  const svg = generateBbtSvg(bbt);
                  if (svg) {
                    const b64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(svg)) : '';
                    if (b64) content += `\n\n<svg-wrapper data-svg="${b64}"></svg-wrapper>\n\n`;
                  }
                }
              }
            }

            return {
              ...q,
              id: q.id || idx + 1,
              content,
              solution,
              explanation: solution,
              options: q.options ? q.options.map((opt: string) => cleanOptionText(opt)) : []
            };
          });

          setWorksheetQuestions(enriched);
          setViewMode('document');
        } else {
          setWorksheetQuestions([]);
          setViewMode('document');
        }
      } catch (e) {
        setWorksheetQuestions([]);
        setViewMode('document');
      }
      
      // Save to history
      saveToHistory({
        type: "PHT",
        grade: selectedGrade,
        subject: subject,
        lessonName: customLessonName,
        content: processedResult
      });
      setHistoryItems(getHistory().filter(item => item.type === 'PHT'));

      // MathView renders and typesets scoped MathJax asynchronously once isLoading finishes
      setTimeout(() => setStreamProgress(null), 900);

    } catch (err: any) {
      console.error(err);
      let errMsg = err?.message || "";
      if (!errMsg || errMsg.includes("503") || errMsg.includes("quá tải") || errMsg.includes("overload") || errMsg.includes("định dạng") || errMsg.includes("Service Unavailable")) {
        errMsg = "Máy chủ AI hiện đang tạm thời quá tải (Lỗi 503 Service Unavailable). Thầy cô vui lòng nhấn nút 'Tự động tạo Phiếu học tập' để thử lại sau ít phút.";
      }
      setError(errMsg);
      setStreamProgress(null);
    } finally {
      setIsLoading(false);
    }
  };

  const sanitizeExportName = (raw: string) => {
    return (raw || 'PhieuHocTap')
      .replace(/[:\\/*?"<>|]+/g, '')
      .trim()
      .replace(/\s+/g, '_');
  };

  const runAfterPreviewReady = async (callback: (el: HTMLElement) => Promise<void>) => {
    if (isEditing) {
      setIsEditing(false);
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    if (!exportRef.current) {
      showToast("Không tìm thấy vùng nội dung phiếu học tập để xuất file.");
      return;
    }
    await ensureMathRendered(exportRef.current);
    if (typeof window !== 'undefined' && (window as any).MathJax && (window as any).MathJax.typesetPromise) {
      try {
        await (window as any).MathJax.typesetPromise([exportRef.current]);
      } catch (e) {}
    }
    await callback(exportRef.current);
  };

  const handleExportPNG = async () => {
    setIsExportingImage(true);
    try {
      await runAfterPreviewReady(async (el) => {
        const { exportElementToImage } = await import("../lib/exportUtils");
        const cleanTitle = sanitizeExportName(customLessonName);
        await exportElementToImage(el, `Poster_${cleanTitle}_${layoutStyle}.png`);
        showToast("🖼️ Đã tải ảnh Poster (PNG) thành công!");
      });
    } catch (err) {
      console.error("Lỗi khi tải ảnh Poster:", err);
      showToast("Không thể tải ảnh lúc này. Bạn có thể dùng nút 'In / PDF' để lưu tài liệu.");
    } finally {
      setIsExportingImage(false);
    }
  };

  const handleExportPDF = async () => {
    await runAfterPreviewReady(async (el) => {
      const cleanTitle = `PhieuHocTap_${sanitizeExportName(customLessonName)}`;
      printElement(el, cleanTitle);
    });
  };

  const handleExportWord = async () => {
    await runAfterPreviewReady(async (el) => {
      const { exportHtmlToWord } = await import("../lib/exportUtils");
      const cleanTitle = sanitizeExportName(customLessonName);
      const blob = await exportHtmlToWord(el, `PhieuHocTap_${cleanTitle}.docx`, 'omml');
      if (blob) {
        showToast("✅ Đã xuất file Word (Equation - OMML) thành công!");
      } else {
        showToast("⚠️ Có lỗi khi xuất file Word. Vui lòng thử lại.");
      }
    });
  };

  const handleExportWordLatex = async () => {
    await runAfterPreviewReady(async (el) => {
      const { exportHtmlToWord } = await import("../lib/exportUtils");
      const cleanTitle = sanitizeExportName(customLessonName);
      const blob = await exportHtmlToWord(el, `PhieuHocTap_${cleanTitle}_MathType.docx`, 'mathtype');
      if (blob) {
        showToast("✅ Đã xuất file Word (MathType) thành công!");
      } else {
        showToast("⚠️ Có lỗi khi xuất file Word (MathType). Vui lòng thử lại.");
      }
    });
  };

  const handleExportWordImage = async () => {
    await runAfterPreviewReady(async (el) => {
      const { exportHtmlToWord } = await import("../lib/exportUtils");
      const cleanTitle = sanitizeExportName(customLessonName);
      const blob = await exportHtmlToWord(el, `PhieuHocTap_${cleanTitle}_Anh.docx`, 'image');
      if (blob) {
        showToast("✅ Đã xuất file Word (Ảnh) thành công!");
      } else {
        showToast("⚠️ Có lỗi khi xuất file Word (Ảnh). Vui lòng thử lại.");
      }
    });
  };

  const handleExportWordTwoColumn = async () => {
    await runAfterPreviewReady(async (el) => {
      const { exportHtmlToWord } = await import("../lib/exportUtils");
      const cleanTitle = sanitizeExportName(customLessonName);
      const blob = await exportHtmlToWord(
        el,
        `PhieuHocTap_${cleanTitle}_2Cot_TietKiemGiay.docx`,
        'omml',
        false,
        { layout: 'two-column', showPageNumbers: true }
      );
      if (blob) {
        showToast("✅ Đã tải file Word 2 cột tiết kiệm giấy (có đường kẻ chia cột & đánh số trang)!");
      } else {
        showToast("⚠️ Có lỗi khi xuất file Word 2 cột. Vui lòng thử lại.");
      }
    });
  };

  const handleExportWordBorderless = async () => {
    await runAfterPreviewReady(async (el) => {
      const { exportHtmlToWord } = await import("../lib/exportUtils");
      const cleanTitle = sanitizeExportName(customLessonName);
      const blob = await exportHtmlToWord(
        el,
        `PhieuHocTap_${cleanTitle}_KhongKeBang.docx`,
        'omml',
        false,
        { hideTableBorders: true }
      );
      if (blob) {
        showToast("✅ Đã tải file Word (không đường kẻ bảng) thành công!");
      } else {
        showToast("⚠️ Có lỗi khi xuất file Word (không kẻ bảng). Vui lòng thử lại.");
      }
    });
  };

  const handleExportWordNoTable = async () => {
    await runAfterPreviewReady(async (el) => {
      const { exportHtmlToWord } = await import("../lib/exportUtils");
      const cleanTitle = sanitizeExportName(customLessonName);
      const blob = await exportHtmlToWord(
        el,
        `PhieuHocTap_${cleanTitle}_KhongDangBang.docx`,
        'omml',
        false,
        { noTables: true }
      );
      if (blob) {
        showToast("✅ Đã tải file Word (không dạng bảng) thành công!");
      } else {
        showToast("⚠️ Có lỗi khi xuất file Word (không dạng bảng). Vui lòng thử lại.");
      }
    });
  };

  const splitContent = (content: string) => {
    // Attempt to split content at first heading or question block mentioning "Bài tập", "Trắc nghiệm", "Câu 1", "Luyện tập"
    const regex = /(?:PHẦN BÀI TẬP|BÀI TẬP|CÂU HỎI TRẮC NGHIỆM|##\s*Bài tập|##\s*Luyện tập|Câu 1:|Câu 1\.|###\s*A\.\s*Trắc nghiệm|##\s*A\.\s*TRẮC NGHIỆM|##\s*Bài tập tự luyện)/i;
    const match = content.match(regex);
    if (match && match.index !== undefined) {
      return {
        left: content.substring(0, match.index),
        right: content.substring(match.index)
      };
    }
    // Fallback: split roughly in half by paragraph if no clear separator
    const paragraphs = content.split("\n\n");
    const half = Math.ceil(paragraphs.length / 2);
    return {
      left: paragraphs.slice(0, half).join("\n\n"),
      right: paragraphs.slice(half).join("\n\n")
    };
  };

  const { mainDocContent, solutionDocContent } = useMemo(() => {
    if (!suggestion) {
      return { mainDocContent: "", solutionDocContent: "" };
    }
    // During streaming, skip the heavy multi-pass regex cleaner and render lightly until stream finishes
    if (isLoading) {
      const openDetailsIdx = suggestion.search(/<\s*details(?:\s+class=["']solution-box["'])?[^>]*>/i);
      const mainStream = openDetailsIdx !== -1 ? suggestion.substring(0, openDetailsIdx).trim() : suggestion;
      const solStream = openDetailsIdx !== -1
        ? suggestion.substring(openDetailsIdx).replace(/<\s*summary[\s\S]*?<\s*\/\s*summary\s*>|<\s*\/?\s*details\b[^>]*>/gi, "").trim()
        : "";
      return { mainDocContent: mainStream, solutionDocContent: solStream };
    }

    const SOLUTION_DELIMITER_REGEX = /(?:(?:^|\n)\s*---+\s*(?:HƯỚNG DẪN CHẤM|ĐÁP ÁN|LỜI GIẢI|HƯỚNG DẪN GIẢI|BẢNG ĐÁP ÁN)[^\n]*(?:---+)?\s*(?:\n|$)|(?:^|\n)\s*(?:#{1,4}|\*{2,3})?\s*(?:(?:PHẦN|Phần)\s*(?:[1-5]|I{1,3}|IV|V)\s*[:.]?\s*)?(?:[1-5]|I{1,3}|IV|V)?\.?\s*(?:HƯỚNG DẪN CHẤM|ĐÁP ÁN\s*(?:VÀ|&)?\s*HƯỚNG DẪN GIẢI|LỜI GIẢI CHI TIẾT|HƯỚNG DẪN GIẢI CHI TIẾT|BẢNG ĐÁP ÁN)\b[^\n]*(?:\n|$))/i;

    let mainPart = suggestion;
    let solPart = "";

    // Thu thập TẤT CẢ các khối <details>...</details> trên toàn văn bản để nếu AI đặt <details> sau từng phần (Phần I, Phần II, Phần III)
    // thì KHÔNG BAO GIỜ bị cắt mất Phần II và Phần III phía sau!
    const detailsBlocks: string[] = [];
    const closedDetailsRegex = /<\s*details(?:\s+class=["']solution-box["'])?[^>]*>([\s\S]*?)<\s*\/\s*details\s*>/gi;
    let match: RegExpExecArray | null;
    while ((match = closedDetailsRegex.exec(suggestion)) !== null) {
      const inner = match[1].replace(/<\s*summary[\s\S]*?<\s*\/\s*summary\s*>/gi, "").replace(/<\s*\/?\s*details\b[^>]*>/gi, "").trim();
      if (inner) detailsBlocks.push(inner);
    }

    if (detailsBlocks.length > 0) {
      mainPart = suggestion.replace(closedDetailsRegex, "\n\n").trim();
      const unclosedMatch = mainPart.match(/<\s*details(?:\s+class=["']solution-box["'])?[^>]*>([\s\S]*)$/i);
      if (unclosedMatch && unclosedMatch.index !== undefined) {
        const inner = unclosedMatch[1].replace(/<\s*summary[\s\S]*?<\s*\/\s*summary\s*>/gi, "").replace(/<\s*\/?\s*details\b[^>]*>/gi, "").trim();
        if (inner) detailsBlocks.push(inner);
        mainPart = mainPart.substring(0, unclosedMatch.index).trim();
      }
      solPart = detailsBlocks.join("\n\n");
    } else {
      const unclosedMatch = suggestion.match(/<\s*details(?:\s+class=["']solution-box["'])?[^>]*>([\s\S]*)$/i);
      if (unclosedMatch && unclosedMatch.index !== undefined) {
        mainPart = suggestion.substring(0, unclosedMatch.index).trim();
        solPart = unclosedMatch[1].replace(/<\s*summary[\s\S]*?<\s*\/\s*summary\s*>/gi, "").replace(/<\s*\/?\s*details\b[^>]*>/gi, "").trim();
      } else {
        const delimiterMatch = suggestion.match(SOLUTION_DELIMITER_REGEX);
        if (delimiterMatch && delimiterMatch.index !== undefined) {
          const candidateMain = suggestion.substring(0, delimiterMatch.index).trim();
          const candidateSol = suggestion.substring(delimiterMatch.index).trim();
          // Chỉ tách nếu phần sau không chứa đề bài PHẦN II / PHẦN III bị sót
          const missingPart2InMain = !/PHẦN\s*(?:II|2)\b/i.test(candidateMain) && /PHẦN\s*(?:II|2)\s*[:.\-]\s*(?:CÂU\s*HỎI|TRẮC\s*NGHIỆM\s*ĐÚNG)/i.test(candidateSol);
          if (!missingPart2InMain) {
            mainPart = candidateMain;
            solPart = candidateSol;
          }
        }
      }
    }

    // Lưu bản lời giải thô trước khi lọc để ước lượng độ dài dòng chấm cho bản HS (nếu bật tùy chọn dòng chấm)
    const rawSolForLines = solPart;

    if (!includeDetailedSolution) {
      mainPart = mainPart.replace(/<details[\s\S]*?(?:<\/details>|$)/gi, "").trim();
      solPart = "";
    }

    const cleanedMain = cleanDocumentContent(mainPart, customLessonName, false, false);
    const cleanedSol = solPart ? cleanDocumentContent(solPart, customLessonName, false, true) : "";
    const cleanedSolForLines = rawSolForLines
      ? (cleanedSol || cleanDocumentContent(rawSolForLines, customLessonName, true, true))
      : "";
    const finalMain = includeDottedLines
      ? injectDottedLinesIntoWorksheetMarkdown(cleanedMain, cleanedSolForLines)
      : cleanedMain;

    return { mainDocContent: finalMain, solutionDocContent: cleanedSol };
  }, [suggestion, includeDetailedSolution, includeDottedLines, customLessonName, isLoading]);

  const infographicSplit = useMemo(() => {
    if (layoutStyle !== 'infographic' || !mainDocContent) {
      return { left: "", right: "" };
    }
    return splitContent(mainDocContent);
  }, [layoutStyle, mainDocContent]);

  const buildWorksheetQuestionSlides = (): PresentationSlideItem[] => {
    return worksheetQuestions.map((q: any, idx: number) => {
      const levelTag = q.level ? ` _[${q.level}]_` : "";
      const stem = cleanQuestionStem(q.content || q.question || "", q.options, q.tfStatements);
      const qParts: string[] = [`### Câu ${idx + 1}${levelTag}\n\n${stem}`];

      if (q.type === "tf" && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
        const stmtLines = q.tfStatements.map(
          (stmt: any, sIdx: number) =>
            `**${["a)", "b)", "c)", "d)"][sIdx] || String.fromCharCode(97 + sIdx) + ")"}** ${
              stmt.statement || stmt.text || stmt.content || ""
            }`
        );
        qParts.push(stmtLines.join("\n\n"));
      } else if (q.type === "mc" && Array.isArray(q.options) && q.options.length > 0) {
        const optLines = q.options.map(
          (opt: string, oIdx: number) =>
            `**${String.fromCharCode(65 + oIdx)}.** ${cleanOptionText(opt)}`
        );
        qParts.push(optLines.join("\n\n"));
      }

      const solParts: string[] = [];
      if (q.type === "mc" && q.correctOptionIndex !== undefined && q.correctOptionIndex >= 0) {
        solParts.push(`**Đáp án đúng:** **${String.fromCharCode(65 + q.correctOptionIndex)}**`);
      } else if (q.type === "tf" && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
        const tfAns = q.tfStatements
          .map(
            (stmt: any, sIdx: number) =>
              `**${["a)", "b)", "c)", "d)"][sIdx] || String.fromCharCode(97 + sIdx) + ")"}** ${
                stmt.correct ? "Đúng" : "Sai"
              }`
          )
          .join(" &nbsp;•&nbsp; ");
        solParts.push(`**Đáp án:** ${tfAns}`);
      } else if (q.correctAnswer) {
        solParts.push(`**Đáp án:** ${q.correctAnswer}`);
      }
      const detailedSol = q.solution || q.explanation || "";
      if (detailedSol) {
        solParts.push(detailedSol);
      }

      return {
        label: `Câu ${idx + 1}`,
        content: qParts.join("\n\n"),
        solution: solParts.join("\n\n"),
      };
    });
  };

  const handleOpenWorksheetPresentation = (startQuestionIdx?: number) => {
    const lessonHeading = customLessonName ? getFormattedLessonTitle(customLessonName) : "Phiếu học tập";

    // Mở trực tiếp 1 câu hỏi cụ thể hoặc danh sách câu hỏi
    if (
      worksheetQuestions.length > 0 &&
      (typeof startQuestionIdx === "number" || viewMode === "questions" || !mainDocContent)
    ) {
      const qSlides = buildWorksheetQuestionSlides();
      setPresentationSlides(qSlides);
      setPresentationInitialSlide(
        typeof startQuestionIdx === "number"
          ? Math.max(0, Math.min(qSlides.length - 1, startQuestionIdx))
          : 0
      );
      setPresentationTitle(`Trình chiếu: ${lessonHeading}`);
      setIsPresentationOpen(true);
      return;
    }

    // Chế độ Bản in phiếu học tập (Markdown / A4)
    const strippedDoc = (mainDocContent || "")
      .replace(/<div[^>]*data-docx-dotted-lines[^>]*>[\s\S]*?<\/div>/gi, "")
      .replace(/<div[^>]*class="[^"]*worksheet-dotted-line[^"]*"[^>]*\/?\s*>/gi, "")
      .replace(/^[ \t]*(?:\.{5,}|_{5,})[ \t]*$/gm, "")
      .trim();

    if (!strippedDoc) {
      showToast("Chưa có nội dung phiếu học tập để trình chiếu.");
      return;
    }

    const mainChunks = splitMarkdownIntoPresentationSlides(strippedDoc);
    const slides: PresentationSlideItem[] = mainChunks.map((chunk, i) => ({
      label: mainChunks.length > 1 ? `Phần ${i + 1}` : undefined,
      content: chunk,
    }));

    if (solutionDocContent && solutionDocContent.trim()) {
      const solChunks = splitMarkdownIntoPresentationSlides(solutionDocContent);
      solChunks.forEach((chunk, i) => {
        slides.push({
          label: solChunks.length > 1 ? `Lời giải ${i + 1}` : "Lời giải",
          content: i === 0 && !/^#{1,3}\s/m.test(chunk.trim())
            ? `## 💡 Đáp án & Hướng dẫn giải chi tiết\n\n${chunk}`
            : chunk,
        });
      });
    }

    setPresentationSlides(slides);
    setPresentationInitialSlide(0);
    setPresentationTitle(`Trình chiếu: ${lessonHeading}`);
    setIsPresentationOpen(true);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-full bg-slate-50 lg:overflow-hidden">
      {/* Left Sidebar - Settings */}
      <div className="w-full lg:w-[400px] lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col h-auto lg:h-full shrink-0">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50">
          <FeatureQuickGuideBanner sectionId="worksheet_generator" />
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            Phiếu học tập
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Tạo phiếu bài tập, tóm tắt kiến thức cho học sinh
          </p>
        </div>

        {historyItems.length > 0 && (
          <div className="p-4 border-b border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-700">
                Lịch sử đã tạo ({historyItems.length})
              </label>
              {selectedHistoryId && (
                <button
                  onClick={() => {
                    if (confirm("Bạn có chắc muốn xóa phiếu học tập này khỏi lịch sử?")) {
                      deleteFromHistory(selectedHistoryId);
                      const updated = getHistory().filter(item => item.type === 'PHT');
                      setHistoryItems(updated);
                      setSelectedHistoryId("");
                      setToastMessage("Đã xóa phiếu học tập khỏi lịch sử!");
                    }
                  }}
                  className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Xóa phiếu
                </button>
              )}
            </div>
            <select
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
              value={selectedHistoryId}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedHistoryId(val);
                if (val) {
                  const item = historyItems.find(h => h.id === val);
                  if (item) {
                    const cleaned = preProcessMathContent(item.content || "");
                    setSuggestion(cleaned);
                    setCustomLessonName(item.lessonName);
                    if (item.subject) setSubject(item.subject);
                    if (item.grade) setSelectedGrade(item.grade);
                    try {
                      const parsed = parseRawExamText(cleaned);
                      if (parsed && parsed.length > 0) {
                        setWorksheetQuestions(parsed.map((q: any, idx: number) => ({
                          ...q,
                          id: q.id || idx + 1,
                          solution: q.solution || q.explanation || "",
                          explanation: q.explanation || q.solution || ""
                        })));
                      } else {
                        setWorksheetQuestions([]);
                      }
                    } catch (err) {
                      setWorksheetQuestions([]);
                    }
                    setTimeout(() => triggerGlobalMathRender(), 100);
                  }
                }
              }}
            >
              <option value="">-- Chọn phiếu học tập đã tạo --</option>
              {historyItems.map(item => (
                <option key={item.id} value={item.id}>
                  {new Date(item.createdAt).toLocaleDateString('vi-VN')} - {item.lessonName}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Môn học
              </label>
              <select
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setSelectedChapterId("");
                  setSelectedLessonId("");
                }}
              >
                {subjects.map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>

            {/* Hierarchical KNTT Curriculum Selectors */}
            <div className="p-3 bg-slate-50/50 rounded-xl border border-slate-200/60 space-y-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                <Sliders className="w-3.5 h-3.5 text-emerald-600" />
                <span>Chương trình SGK Kết nối tri thức</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Khối lớp
                  </label>
                  <select 
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-xs font-semibold text-slate-800"
                    value={selectedGrade}
                    onChange={(e) => {
                      const gradeVal = Number(e.target.value);
                      setSelectedGrade(gradeVal);
                      setSelectedChapterId("");
                      setSelectedLessonId("");
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(g => (
                      <option key={g} value={g}>Lớp {g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Học kỳ
                  </label>
                  <select 
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-xs font-semibold text-slate-800"
                    value={selectedSemester}
                    onChange={(e) => {
                      setSelectedSemester(e.target.value as any);
                      setSelectedChapterId("");
                      setSelectedLessonId("");
                    }}
                  >
                    <option value="semester_1">Học kỳ 1</option>
                    <option value="semester_2">Học kỳ 2</option>
                    <option value="special_topic">Chuyên đề học tập</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  {selectedSemester === 'special_topic' ? 'Chuyên đề' : 'Chương / Chủ đề'}
                </label>
                <select 
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-xs font-semibold text-slate-800"
                  value={selectedChapterId}
                  onChange={(e) => {
                    const cId = e.target.value;
                    setSelectedChapterId(cId);
                    setSelectedLessonId("");
                    const semData = getKnttCurriculum(subject, selectedGrade, selectedSemester);
                    const chapters = semData?.chapters || [];
                    const selectedChapter = chapters.find(c => c.id === cId) || chapters[0];
                    const lesson = selectedChapter?.lessons[0];
                    if (selectedChapter && lesson && selectedSemester === 'special_topic') {
                      const match = selectedChapter.name.match(/^(Chuyên\s*đề\s*\d+)(?:\s*[:.\-]\s*(.*))?$/i);
                      const topicNum = match ? match[1].toUpperCase() : "CHUYÊN ĐỀ";
                      const lessonText = lesson.name.toUpperCase();
                      setCustomLessonName(`${topicNum} - ${lessonText}`);
                    }
                  }}
                >
                  {(() => {
                    const semData = getKnttCurriculum(subject, selectedGrade, selectedSemester);
                    const chapters = semData?.chapters || [];
                    return chapters.map(chap => (
                      <option key={chap.id} value={chap.id}>{chap.name}</option>
                    ));
                  })()}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Bài học cụ thể
                </label>
                <select 
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-xs font-semibold text-slate-800"
                  value={selectedLessonId}
                  onChange={(e) => {
                    const lId = e.target.value;
                    setSelectedLessonId(lId);
                    const semData = getKnttCurriculum(subject, selectedGrade, selectedSemester);
                    const chapters = semData?.chapters || [];
                    const selectedChapter = chapters.find(c => c.id === selectedChapterId) || chapters[0];
                    const lesson = selectedChapter?.lessons.find(l => l.id === lId);
                    if (selectedChapter && lesson) {
                      if (selectedSemester === 'special_topic') {
                        const match = selectedChapter.name.match(/^(Chuyên\s*đề\s*\d+)(?:\s*[:.\-]\s*(.*))?$/i);
                        const topicNum = match ? match[1].toUpperCase() : "CHUYÊN ĐỀ";
                        const lessonText = lesson.name.toUpperCase();
                        setCustomLessonName(`${topicNum} - ${lessonText}`);
                      } else if (/cấp\s*số\s*cộng/i.test(lesson.name)) {
                        setCustomLessonName("CHỦ ĐỀ: CẤP SỐ CỘNG");
                      } else {
                        setCustomLessonName(lesson.name);
                      }
                    }
                  }}
                >
                  {(() => {
                    const semData = getKnttCurriculum(subject, selectedGrade, selectedSemester);
                    const chapters = semData?.chapters || [];
                    const selectedChapter = chapters.find(c => c.id === selectedChapterId) || chapters[0];
                    const lessons = selectedChapter?.lessons || [];
                    return lessons.map(les => (
                      <option key={les.id} value={les.id}>{les.name}</option>
                    ));
                  })()}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Tiêu đề chuẩn bài học / Chủ đề
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: CHỦ ĐỀ: CẤP SỐ CỘNG"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-xs text-slate-800 font-semibold uppercase"
                  value={customLessonName}
                  onChange={(e) => setCustomLessonName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Nội dung bổ sung / Trọng tâm nhấn mạnh (nếu có)
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: Tập trung vào GTLN của hàm phân thức..."
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-xs text-slate-800 font-medium"
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                />
              </div>
            </div>

            {/* Layout Style Selector */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-indigo-600" />
                  Phong cách trình bày (Layout Style)
                </label>
                <span className="text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full font-medium border border-indigo-200/60">
                  2 phong cách
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LAYOUT_STYLE_OPTIONS.map((style) => {
                  const Icon = style.icon;
                  const isSelected = layoutStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setLayoutStyle(style.id)}
                      className={cn(
                        "relative text-left p-3 rounded-xl border transition-all flex flex-col justify-between group",
                        isSelected
                          ? style.activeColor
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50 text-slate-700 shadow-2xs"
                      )}
                    >
                      <div className="flex items-start justify-between gap-1.5 mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                            isSelected ? "bg-white shadow-xs" : "bg-slate-100 group-hover:bg-white text-slate-600"
                          )}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-bold leading-tight line-clamp-1">
                            {style.title}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <div className="mt-1">
                        <span className={cn(
                          "inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md mb-1 border border-current/20",
                          style.badgeBg
                        )}>
                          {style.badge}
                        </span>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {style.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Advanced Exercise & Answer Settings - New 4 Parts Selector */}
            <div className="pt-2 border-t border-slate-200/80">
              <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                    <Sliders className="w-3.5 h-3.5 text-slate-600" />
                    <span>Cấu trúc 4 Phần Cấu hình Số câu</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Tổng: {numPartI + numPartII + numPartIII + numPartIV} câu
                  </span>
                </div>

                {/* Worksheet Structure Type Selector */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>Hình thức cấu trúc phiếu học tập:</span>
                    {numPartIV === 0 ? (
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                        Đề 3 phần (KHÔNG TỰ LUẬN)
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                        Đề 4 phần (+ {numPartIV} Tự luận)
                      </span>
                    )}
                  </label>
                  <select
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 shadow-2xs"
                    value={worksheetType}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWorksheetType(val);
                      if (val.includes("Đề 3 phần")) {
                        setNumPartI(12);
                        setNumPartII(4);
                        setNumPartIII(6);
                        setNumPartIV(0);
                      } else if (val.includes("Đề 4 phần")) {
                        setNumPartI(12);
                        setNumPartII(2);
                        setNumPartIII(4);
                        setNumPartIV(3);
                      } else if (val.includes("Chỉ trắc nghiệm")) {
                        setNumPartI(20);
                        setNumPartII(0);
                        setNumPartIII(0);
                        setNumPartIV(0);
                      } else if (val.includes("Chỉ tự luận")) {
                        setNumPartI(0);
                        setNumPartII(0);
                        setNumPartIII(0);
                        setNumPartIV(4);
                      }
                    }}
                  >
                    {worksheetTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Quick Structure Presets */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 block">⚡ Mẫu cấu trúc nhanh BGD 2025:</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setNumPartI(12);
                        setNumPartII(4);
                        setNumPartIII(6);
                        setNumPartIV(0);
                        setWorksheetType("Đề 3 phần (12 câu TN nhiều lựa chọn; 4 câu Đ/S; 6 câu TL ngắn)");
                      }}
                      className={cn(
                        "p-1.5 rounded-lg border text-left font-medium transition-all cursor-pointer",
                        (numPartI === 12 && numPartII === 4 && numPartIII === 6 && numPartIV === 0)
                          ? "bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-emerald-400"
                      )}
                    >
                      🎯 3 Phần BGD (12 TN + 4 ĐS + 6 TLN - 0 Tự luận)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNumPartI(12);
                        setNumPartII(4);
                        setNumPartIII(6);
                        setNumPartIV(2);
                        setWorksheetType("Đề 4 phần (12 câu TN; 4 câu Đ/S; 6 câu TL ngắn; 2 câu Tự luận)");
                      }}
                      className={cn(
                        "p-1.5 rounded-lg border text-left font-medium transition-all cursor-pointer",
                        (numPartI === 12 && numPartII === 4 && numPartIII === 6 && numPartIV === 2)
                          ? "bg-emerald-600 text-white border-emerald-700 font-bold shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-emerald-400"
                      )}
                    >
                      ⭐ 4 Phần Đầy đủ (+ 2 Tự luận)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNumPartI(20);
                        setNumPartII(0);
                        setNumPartIII(0);
                        setNumPartIV(0);
                        setWorksheetType("Chỉ trắc nghiệm khách quan");
                      }}
                      className={cn(
                        "p-1.5 rounded-lg border text-left font-medium transition-all cursor-pointer",
                        (numPartI === 20 && numPartII === 0 && numPartIII === 0 && numPartIV === 0)
                          ? "bg-indigo-600 text-white border-indigo-700 font-bold shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-400"
                      )}
                    >
                      📝 Chỉ Trắc nghiệm (20 câu ABCD)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNumPartI(0);
                        setNumPartII(0);
                        setNumPartIII(0);
                        setNumPartIV(4);
                        setWorksheetType("Chỉ tự luận");
                      }}
                      className={cn(
                        "p-1.5 rounded-lg border text-left font-medium transition-all cursor-pointer",
                        (numPartI === 0 && numPartII === 0 && numPartIII === 0 && numPartIV === 4)
                          ? "bg-indigo-600 text-white border-indigo-700 font-bold shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-400"
                      )}
                    >
                      ✍️ Chỉ Tự luận (4 Bài Tự luận)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-medium text-slate-700 pt-1">
                  <div className="bg-white p-2 border border-slate-200 rounded-lg">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Phần I: Trắc nghiệm (A,B,C,D)
                    </label>
                    <select
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none text-xs font-semibold"
                      value={numPartI}
                      onChange={(e) => setNumPartI(Number(e.target.value))}
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 20, 24, 30, 40].map(n => (
                        <option key={n} value={n}>{n} câu</option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-white p-2 border border-slate-200 rounded-lg">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Phần II: Đúng - Sai (a,b,c,d)
                    </label>
                    <select
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none text-xs font-semibold"
                      value={numPartII}
                      onChange={(e) => setNumPartII(Number(e.target.value))}
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 8, 10].map(n => (
                        <option key={n} value={n}>{n} câu</option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-white p-2 border border-slate-200 rounded-lg">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Phần III: Trả lời ngắn
                    </label>
                    <select
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none text-xs font-semibold"
                      value={numPartIII}
                      onChange={(e) => setNumPartIII(Number(e.target.value))}
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 8, 10].map(n => (
                        <option key={n} value={n}>{n} câu</option>
                      ))}
                    </select>
                  </div>

                  <div className="bg-white p-2 border border-slate-200 rounded-lg">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Phần IV: Tự luận rèn luyện
                    </label>
                    <select
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-none text-xs font-semibold"
                      value={numPartIV}
                      onChange={(e) => setNumPartIV(Number(e.target.value))}
                    >
                      {[0, 1, 2, 3, 4, 5, 6, 8].map(n => (
                        <option key={n} value={n}>{n} bài</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Bài tập Vận dụng & Vận dụng cao có nội dung thực tế */}
                <div className="bg-white p-3 border border-emerald-200/80 rounded-xl space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Bài tập thực tế (Vận dụng &amp; Vận dụng cao)</span>
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-mono shrink-0">
                      Tổng: {realWorldPercent}%
                    </span>
                  </div>

                  {/* Thanh phân bổ trực quan: VD thực tế | VDC thực tế | Cơ bản */}
                  <div className="space-y-1">
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex border border-slate-200/70">
                      {effectiveVDPercent > 0 && (
                        <div
                          className="h-full bg-emerald-500 transition-all duration-200"
                          style={{ width: `${effectiveVDPercent}%` }}
                          title={`Bài tập vận dụng thực tế: ${effectiveVDPercent}%`}
                        />
                      )}
                      {effectiveVDCPercent > 0 && (
                        <div
                          className="h-full bg-amber-500 transition-all duration-200"
                          style={{ width: `${effectiveVDCPercent}%` }}
                          title={`Bài tập vận dụng cao thực tế: ${effectiveVDCPercent}%`}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500 font-medium">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                        VD thực tế ({effectiveVDPercent}%)
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                        VDC thực tế ({effectiveVDCPercent}%)
                      </span>
                      <span>Cơ bản ({Math.max(0, 100 - realWorldPercent)}%)</span>
                    </div>
                  </div>

                  {/* Tùy chọn 1: Bài tập vận dụng có nội dung thực tế */}
                  <div className={`p-2 rounded-lg border transition-colors ${includeRealWorldVD ? 'bg-emerald-50/40 border-emerald-200/90' : 'bg-slate-50/70 border-slate-200'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer text-[11.5px] font-semibold text-slate-700 select-none">
                        <input
                          type="checkbox"
                          checked={includeRealWorldVD}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setIncludeRealWorldVD(checked);
                            if (checked && realWorldVDPercent === 0) {
                              setRealWorldVDPercent(Math.min(25, Math.max(5, 100 - (includeRealWorldVDC ? realWorldVDCPercent : 0))));
                            }
                          }}
                          className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 cursor-pointer shrink-0"
                        />
                        <span>Bài tập vận dụng có nội dung thực tế</span>
                      </label>
                      <span className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${includeRealWorldVD ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'}`}>
                        {effectiveVDPercent}%{effectiveVDPercent > 0 ? ` (~${Math.max(1, Math.round((totalConfiguredQuestions * effectiveVDPercent) / 100))} câu)` : ''}
                      </span>
                    </div>
                    {includeRealWorldVD && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-white rounded-lg"
                          value={realWorldVDPercent}
                          onChange={(e) => {
                            const nextVD = Number(e.target.value);
                            setRealWorldVDPercent(nextVD);
                            if (includeRealWorldVDC && nextVD + realWorldVDCPercent > 100) {
                              setRealWorldVDCPercent(Math.max(0, 100 - nextVD));
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Tùy chọn 2: Bài tập vận dụng cao có nội dung thực tế */}
                  <div className={`p-2 rounded-lg border transition-colors ${includeRealWorldVDC ? 'bg-amber-50/40 border-amber-200/90' : 'bg-slate-50/70 border-slate-200'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer text-[11.5px] font-semibold text-slate-700 select-none">
                        <input
                          type="checkbox"
                          checked={includeRealWorldVDC}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setIncludeRealWorldVDC(checked);
                            if (checked && realWorldVDCPercent === 0) {
                              setRealWorldVDCPercent(Math.min(15, Math.max(5, 100 - (includeRealWorldVD ? realWorldVDPercent : 0))));
                            }
                          }}
                          className="w-3.5 h-3.5 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer shrink-0"
                        />
                        <span>Bài tập vận dụng cao có nội dung thực tế</span>
                      </label>
                      <span className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${includeRealWorldVDC ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-500'}`}>
                        {effectiveVDCPercent}%{effectiveVDCPercent > 0 ? ` (~${Math.max(1, Math.round((totalConfiguredQuestions * effectiveVDCPercent) / 100))} câu)` : ''}
                      </span>
                    </div>
                    {includeRealWorldVDC && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="5"
                          className="w-full accent-amber-500 cursor-pointer h-1.5 bg-white rounded-lg"
                          value={realWorldVDCPercent}
                          onChange={(e) => {
                            const nextVDC = Number(e.target.value);
                            setRealWorldVDCPercent(nextVDC);
                            if (includeRealWorldVD && nextVDC + realWorldVDPercent > 100) {
                              setRealWorldVDPercent(Math.max(0, 100 - nextVDC));
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Tùy chọn kèm hình ảnh minh họa chuẩn toán học 100% */}
                  {realWorldPercent > 0 && (
                    <label className="flex items-start gap-2 pt-1.5 border-t border-slate-100 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeRealWorldVisuals}
                        onChange={(e) => setIncludeRealWorldVisuals(e.target.checked)}
                        className="mt-0.5 w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer shrink-0"
                      />
                      <span className="text-[11px] text-slate-600 leading-snug">
                        <strong className="text-indigo-700">Kèm hình minh họa sát đề, chuẩn Toán học 100%</strong> (tự động dựng vector đồ thị, đo đạc, hình phẳng, khối 3D, vectơ, sơ đồ cây khớp đúng số liệu đề bài).
                      </span>
                    </label>
                  )}
                </div>

                {/* Parametric switch */}
                <div className="bg-white p-2.5 border border-slate-200 rounded-lg space-y-2">
                  <span className="block text-[11px] font-bold text-slate-600">Phân hóa tham số thực</span>
                  <div className="flex flex-col gap-1.5 text-xs text-slate-700">
                    <label className="flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="radio"
                        name="parametric_option"
                        className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-slate-300"
                        checked={!hasParametric}
                        onChange={() => setHasParametric(false)}
                      />
                      <span>Không có bài toán chứa tham số</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="radio"
                        name="parametric_option"
                        className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-slate-300"
                        checked={hasParametric}
                        onChange={() => setHasParametric(true)}
                      />
                      <span>Có bài toán chứa tham số ($m, a, b...$) để phân hóa học sinh</span>
                    </label>
                  </div>
                </div>

                {/* Answer Mode selection */}
                <div className="bg-white p-2.5 border border-slate-200 rounded-lg">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Chế độ đáp án hiển thị
                  </label>
                  <select
                    className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs font-semibold focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    value={answerMode}
                    onChange={(e) => {
                      const val = e.target.value as 'full' | 'summary' | 'none';
                      setAnswerMode(val);
                      setIncludeDetailedSolution(val !== 'none');
                      if (val !== 'none') {
                        setShowAllSolutions(true);
                        setOpenSolutions(prev => ({ ...prev, 'doc-solution': true }));
                      }
                    }}
                  >
                    <option value="full">Đầy đủ lời giải & hướng dẫn chấm chi tiết</option>
                    <option value="summary">Chỉ kèm bảng đáp án nhanh / kết số</option>
                    <option value="none">Không kèm đáp án (cho học sinh làm bài)</option>
                  </select>
                </div>

                {/* Dotted lines option */}
                <label className="flex items-start gap-2.5 bg-white p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:border-emerald-300 transition-colors">
                  <input
                    type="checkbox"
                    checked={includeDottedLines}
                    onChange={(e) => setIncludeDottedLines(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 cursor-pointer shrink-0"
                  />
                  <div className="text-xs leading-snug">
                    <div className="font-bold text-slate-700">Tạo dòng chấm theo lời giải của phiếu</div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Chèn sẵn các dòng kẻ chấm chấm dưới mỗi câu (số dòng căn theo độ dài lời giải) để HS làm trực tiếp khi in hoặc xuất Word.
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50">
          
          <div className="flex gap-2">
            <button
              onClick={handleGenerate}
              disabled={isLoading || isGeneratingInteractive || !customLessonName}
              className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-lg shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang tạo bản In...</span>
                </>
              ) : (
                <>
                  <Printer className="w-5 h-5" />
                  <span>Tạo bản Word/In</span>
                </>
              )}
            </button>

            <button
              onClick={handleGenerateInteractive}
              disabled={isLoading || isGeneratingInteractive || !customLessonName}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              {isGeneratingInteractive ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5" />
                  <span>Tạo Link Làm Online</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-2.5">
            <button
              onClick={() => setIsUploadExamModalOpen(true)}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all hover:shadow"
              title="Tải đề Word/PDF/Text của giáo viên lên để tạo link làm online kèm sửa lỗi"
            >
              <Upload className="w-4 h-4" />
              <span>Tải đề của tôi lên (Word/PDF/Text)</span>
            </button>
          </div>
          
          {shareLink && (
            <div className="mt-4 p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-2.5 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Link online cho học sinh (đã rút gọn):
                </span>
                <span className="text-xs text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full font-medium shrink-0">
                  Gửi qua Zalo / Facebook
                </span>
              </div>
              <input
                type="text"
                readOnly
                value={shareLink}
                className="w-full min-w-0 bg-white border border-emerald-300 rounded-lg px-3 py-2 text-xs sm:text-sm text-emerald-800 font-semibold shadow-inner focus:outline-none select-all"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(shareLink);
                    showToast('✅ Đã sao chép link! Cô có thể dán vào nhóm Zalo/Facebook cho học sinh làm bài.');
                  }}
                  className="flex-1 min-w-fit px-3 py-2 bg-emerald-600 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-emerald-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" /> Sao chép
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matchPin = shareLink.match(/pin=([A-Za-z0-9_-]+)/);
                    const pin = matchPin ? matchPin[1] : '';
                    if (pin) {
                      handleRefreshExamUrl(pin);
                    }
                  }}
                  title="Làm mới liên kết chia sẻ & tái ánh xạ mã phòng thi vào hệ thống"
                  className="flex-1 min-w-fit px-3 py-2 bg-amber-500 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-amber-600 flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Làm mới URL
                </button>
                <a
                  href={shareLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 min-w-fit px-3 py-2 bg-slate-800 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-slate-700 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" /> Mở thử
                </a>
              </div>
              <p className="text-xs text-slate-500">
                💡 Link ngắn gọn, học sinh mở trực tiếp trên điện thoại/máy tính mà không bị lỗi đứt link.
              </p>
            </div>
          )}

          {/* TEACHER EXAMS HISTORY & RESULTS DASHBOARD FOR WORKSHEETS */}
          <div className="mt-6 p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                Quản lý Phòng thi Online / Phiếu bài tập ({examsHistory.length})
              </span>
            </div>

            {examsHistory.length === 0 ? (
              <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center text-slate-400">
                <AlertCircle className="w-8 h-8 mx-auto text-slate-300 mb-1" />
                <p className="text-xs font-semibold">Chưa có phòng thi trực tuyến nào được tạo từ phiếu học tập này.</p>
                <p className="text-[10px] text-slate-400 mt-1">Bấm nút "Tạo Link Làm Online" để khởi tạo phòng thi trực tuyến cho học sinh.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {examsHistory.map((room) => (
                  <div 
                    key={room.code}
                    className={`p-3 border rounded-xl flex flex-col gap-2 transition-all ${
                      selectedRoomForResults === room.code 
                        ? "bg-emerald-50/50 border-emerald-300 shadow-xs" 
                        : "bg-slate-50/50 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-slate-800 line-clamp-1">{room.examTitle}</span>
                        <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Mã phòng: {room.code}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => setPreviewRoomCode(room.code)}
                        className="py-1 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1 transition-colors"
                        title="Xem trước giao diện làm bài của học sinh"
                      >
                        <Eye className="w-3 h-3" /> Xem trước
                      </button>
                      <button
                        onClick={() => handleLoadRoomResults(room.code)}
                        className="py-1 px-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1 transition-colors"
                      >
                        <BarChart className="w-3 h-3" /> Kết quả
                      </button>
                      <button
                        onClick={() => handleRefreshExamUrl(room.code)}
                        title="Cập nhật hoặc tạo lại liên kết chia sẻ mới & tái ánh xạ mã phòng thi"
                        className="py-1 px-2 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1 transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" /> Làm mới URL
                      </button>
                      <button
                        onClick={() => {
                          const publicBase = getPublicAppUrl() || window.location.origin;
                          const rawLink = room.shareLink || `${publicBase}/?pin=${room.code}`;
                          const cleanLink = rawLink.includes('&d=') ? rawLink.split('&d=')[0] : rawLink;
                          navigator.clipboard.writeText(cleanLink);
                          alert("Đã copy Link Rút Gọn học sinh cho phòng: " + room.code + "\nLink: " + cleanLink);
                        }}
                        className="py-1 px-2 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1 transition-colors"
                      >
                        <Copy className="w-3 h-3" /> Link Ngắn
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRoomFromHistory(room.code);
                        }}
                        className="py-1 px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold rounded-lg cursor-pointer flex items-center justify-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" /> Xóa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Submissions Results & Google Sheets Integration Dashboard */}
            {selectedRoomForResults && (
              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-indigo-600" />
                      Báo cáo điểm số phòng: <span className="font-mono text-indigo-600">{selectedRoomForResults}</span>
                    </h4>
                    <p className="text-[10px] text-slate-500">{selectedRoomResultsData?.examTitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleExportResultsToExcel}
                      disabled={isLoadingResults || !selectedRoomResultsData?.submissions?.length}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 disabled:opacity-50"
                    >
                      <Download className="w-3 h-3" /> Excel
                    </button>
                    <button
                      onClick={() => handleLoadRoomResults(selectedRoomForResults)}
                      disabled={isLoadingResults}
                      className="px-2.5 py-1 border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold rounded-lg flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoadingResults ? "animate-spin" : ""}`} />
                    </button>
                  </div>
                </div>

                {/* DEDICATED 3-OPTION INTEGRATION & ANALYTICS SELECTION CARD */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                      <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                        Tùy Chọn Phương Án Xem Thống Kê & Liên Kết
                      </h5>
                    </div>
                    <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full border border-indigo-100">
                      Dành cho Giáo viên EduPlan
                    </span>
                  </div>

                  {/* 3 Solution Selector Tabs */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {/* Option 1: 1-Click Fast */}
                    <button
                      type="button"
                      onClick={() => setIntegrationSolutionTab('quick')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        integrationSolutionTab === 'quick'
                          ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-200 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-black text-emerald-800 flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5 text-emerald-600 fill-emerald-500" /> PA 1: 1-Click Siêu Tốc
                        </span>
                        {integrationSolutionTab === 'quick' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        Tạo Bảng điểm Google Sheets tự động. Không cần đăng nhập hay thao tác kỹ thuật.
                      </p>
                    </button>

                    {/* Option 2: Live Link Zalo */}
                    <button
                      type="button"
                      onClick={() => setIntegrationSolutionTab('link')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        integrationSolutionTab === 'link'
                          ? 'bg-indigo-50/80 border-indigo-500 ring-2 ring-indigo-200 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-black text-indigo-800 flex items-center gap-1">
                          <Share2 className="w-3.5 h-3.5 text-indigo-600" /> PA 2: Link Xem Zalo
                        </span>
                        {integrationSolutionTab === 'link' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        Tạo Link báo cáo gửi Zalo cho Ban Giám Hiệu, GVCN hoặc Phụ huynh nhấp xem ngay.
                      </p>
                    </button>

                    {/* Option 3: Personal Google Sheets */}
                    <button
                      type="button"
                      onClick={() => setIntegrationSolutionTab('custom')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        integrationSolutionTab === 'custom'
                          ? 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-400 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-black flex items-center gap-1 ${integrationSolutionTab === 'custom' ? 'text-amber-300' : 'text-slate-800'}`}>
                          <Key className="w-3.5 h-3.5 text-amber-400" /> PA 3: Sheet Cá Nhân
                        </span>
                        {integrationSolutionTab === 'custom' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
                        )}
                      </div>
                      <p className={`text-[10px] leading-tight ${integrationSolutionTab === 'custom' ? 'text-slate-300' : 'text-slate-500'}`}>
                        Đăng nhập tài khoản Google cá nhân để đồng bộ trực tiếp vào Google Drive cá nhân.
                      </p>
                    </button>
                  </div>

                  {/* ACTIVE TAB CONTENT BOX */}
                  <div className="pt-2">
                    {integrationSolutionTab === 'quick' && (
                      <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/90 rounded-xl space-y-3">
                        <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                          <div className="flex items-center gap-1.5">
                            <Zap className="w-4 h-4 text-emerald-600 fill-emerald-500" />
                            <span className="text-xs font-black text-emerald-900 uppercase">
                              Giải Pháp Liên Kết Nhanh Qua Mã Code (3 Bước)
                            </span>
                          </div>
                          <span className="text-[9px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded-full">
                            Dành cho GV yếu CNTT
                          </span>
                        </div>

                        {/* 3-Step Simplified Guide Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
                          <div className="p-2.5 bg-white rounded-xl border border-emerald-100 shadow-2xs space-y-1">
                            <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">1</span>
                              Mã Kết Nối Phòng
                            </div>
                            <p className="text-[10px] text-slate-500 leading-tight">
                              Mã phòng thi là <strong className="font-mono text-indigo-600">{selectedRoomForResults}</strong> (tự động lấy theo phòng chọn).
                            </p>
                          </div>

                          <div className="p-2.5 bg-white rounded-xl border border-emerald-100 shadow-2xs space-y-1">
                            <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">2</span>
                              Xác Nhận Mã
                            </div>
                            <p className="text-[10px] text-slate-500 leading-tight">
                              Nhập hoặc giữ nguyên mã xác nhận ở ô bên dưới (không cần nhớ mật khẩu Google).
                            </p>
                          </div>

                          <div className="p-2.5 bg-white rounded-xl border border-emerald-100 shadow-2xs space-y-1">
                            <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">3</span>
                              Bấm Kích Hoạt
                            </div>
                            <p className="text-[10px] text-slate-500 leading-tight">
                              Bấm "Xác Nhận Kết Nối 1-Click" để tự mở Bảng điểm Google Sheet tức thì!
                            </p>
                          </div>
                        </div>

                        {/* Interactive Code Form Row */}
                        <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/60">
                          <div className="flex items-center gap-2 flex-1 max-w-xs">
                            <span className="text-[11px] font-bold text-emerald-900 whitespace-nowrap">Mã Code:</span>
                            <input
                              type="text"
                              value={quickCodeInput || selectedRoomForResults || 'EDU2026'}
                              onChange={(e) => setQuickCodeInput(e.target.value.toUpperCase())}
                              placeholder="VD: 3M835U hoặc EDU2026"
                              className="px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-mono font-bold text-indigo-700 w-full focus:ring-2 focus:ring-emerald-400 outline-none shadow-2xs"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            {isValidGoogleSheetUrl(selectedRoomResultsData?.linkedSheetUrl) ? (
                              <div className="flex items-center gap-1.5">
                                <a
                                  href={selectedRoomResultsData!.linkedSheetUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs flex items-center gap-1 text-[11px]"
                                >
                                  <FileSpreadsheet className="w-3.5 h-3.5" /> Mở Google Sheet Đã Kết Nối ↗
                                </a>
                                <button
                                  type="button"
                                  onClick={handleUnlinkSheet}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Hủy liên kết sheet này để dán link khác"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleOneClickQuickConnectSheet}
                                  disabled={isSyncingSheet}
                                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg shadow-xs flex items-center gap-1.5 text-[11px] disabled:opacity-50 cursor-pointer"
                                >
                                  <Zap className="w-3.5 h-3.5 fill-white" />
                                  {isSyncingSheet ? "Đang xử lý..." : "⚡ Xác Nhận Kết Nối 1-Click (Tạo Google Sheet)"}
                                </button>
                                <button
                                  type="button"
                                  onClick={handleExportResultsToExcel}
                                  className="px-3 py-1.5 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 font-bold rounded-lg shadow-2xs flex items-center gap-1 text-[11px] cursor-pointer"
                                  title="Tải bảng điểm Excel về máy tính"
                                >
                                  <Download className="w-3.5 h-3.5" /> Tải Excel (.xlsx)
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Direct Paste Google Sheet URL input */}
                        <div className="pt-2 border-t border-emerald-200/50 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-bold text-slate-700 whitespace-nowrap">🔗 Hoặc dán link Google Sheet có sẵn:</span>
                          <input
                            type="url"
                            value={manualSheetUrlInput}
                            onChange={(e) => setManualSheetUrlInput(e.target.value)}
                            placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                            className="flex-1 min-w-[200px] px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-emerald-400 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveCustomSheetUrl()}
                            className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
                          >
                            Lưu Link
                          </button>
                        </div>
                      </div>
                    )}

                    {integrationSolutionTab === 'link' && (
                      <div className="p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl flex flex-wrap items-center justify-between gap-2.5 text-[11px]">
                        <div className="space-y-0.5">
                          <p className="font-bold text-indigo-900 flex items-center gap-1">
                            <Share2 className="w-3.5 h-3.5 text-indigo-600" /> Phương án 2: Chia sẻ Link Báo Cáo Thống Kê Zalo
                          </p>
                          <p className="text-[10px] text-indigo-700">
                            Không cần file Excel hay Google Sheet, người nhận chỉ cần nhấp vào link là xem ngay đồ thị phổ điểm.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}/?room=${selectedRoomForResults}&mode=stats`;
                            navigator.clipboard.writeText(url);
                            alert("🔗 Đã copy Link Báo Cáo Thống Kê phòng " + selectedRoomForResults + "!\nThầy cô gửi qua Zalo cho BGH / GVCN để xem trực tiếp.");
                          }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs flex items-center gap-1 text-[11px] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" /> Sao Chép Link Báo Cáo Zalo
                        </button>
                      </div>
                    )}

                    {integrationSolutionTab === 'custom' && (
                      <div className="p-3 bg-slate-100 border border-slate-200 rounded-xl space-y-2 text-[11px]">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-800 flex items-center gap-1">
                              <Key className="w-3.5 h-3.5 text-amber-600" /> Phương án 3: Kết nối Google Drive Cá nhân
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Yêu cầu đăng nhập tài khoản Google để tạo tệp Sheet vào thư mục Drive cá nhân của thầy cô.
                            </p>
                          </div>

                          {googleUser ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold">
                                {googleUser.displayName || googleUser.email}
                              </span>
                              <button onClick={handleGoogleLogout} className="text-[10px] text-rose-600 font-bold hover:underline">
                                Đăng xuất
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={handleGoogleLogin}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg flex items-center gap-1 text-[11px] cursor-pointer"
                            >
                              🔑 Đăng Nhập Tài Khoản Google
                            </button>
                          )}
                        </div>

                        {googleUser && (
                          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                            {isValidGoogleSheetUrl(selectedRoomResultsData?.linkedSheetUrl) ? (
                              <div className="text-emerald-700 font-bold flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <a href={selectedRoomResultsData!.linkedSheetUrl} target="_blank" rel="noreferrer" className="underline hover:text-indigo-600">
                                  Mở Google Sheet Cá nhân ↗
                                </a>
                              </div>
                            ) : (
                              <span className="text-amber-700 font-medium">⚠️ Chưa liên kết tệp Google Sheets cá nhân.</span>
                            )}

                            <div>
                              {selectedRoomResultsData?.linkedSheetId ? (
                                <button
                                  onClick={handleSyncExistingSheet}
                                  disabled={isSyncingSheet}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg disabled:opacity-50 cursor-pointer"
                                >
                                  {isSyncingSheet ? "Đang đồng bộ..." : "⚡ Đồng Bộ Trang Tính Cá Nhân"}
                                </button>
                              ) : (
                                <button
                                  onClick={handleCreateAndLinkSheet}
                                  disabled={isSyncingSheet}
                                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg disabled:opacity-50 cursor-pointer"
                                >
                                  {isSyncingSheet ? "Đang khởi tạo..." : "🚀 Tạo Tệp Sheet Trong Drive Cá Nhân"}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Submissions list & Analytics with Recharts */}
                {isLoadingResults ? (
                  <div className="py-6 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-1" />
                    <p className="text-[11px]">Đang tải bài nộp...</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(!selectedRoomResultsData?.submissions || selectedRoomResultsData.submissions.length === 0) ? (
                      <p className="text-center text-[11px] text-slate-400 py-4">Chưa có học sinh nộp bài.</p>
                    ) : (
                      <>
                        {/* Summary Stats Cards */}
                        {(() => {
                          const subs = selectedRoomResultsData.submissions;
                          const scores = subs.map((s: any) => Number(s.totalScore) || 0);
                          const avg = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2);
                          const max = Math.max(...scores).toFixed(2);
                          const min = Math.min(...scores).toFixed(2);
                          return (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                                <span className="text-[10px] text-slate-400 font-bold block">Tổng số HS</span>
                                <span className="text-base font-black text-slate-800">{subs.length} em</span>
                              </div>
                              <div className="bg-blue-50/50 p-2.5 rounded-xl border border-blue-100">
                                <span className="text-[10px] text-blue-600 font-bold block">Điểm trung bình</span>
                                <span className="text-base font-black text-blue-800">{avg}đ</span>
                              </div>
                              <div className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100">
                                <span className="text-[10px] text-emerald-600 font-bold block">Điểm cao nhất</span>
                                <span className="text-base font-black text-emerald-800">{max}đ</span>
                              </div>
                              <div className="bg-rose-50/50 p-2.5 rounded-xl border border-rose-100">
                                <span className="text-[10px] text-rose-600 font-bold block">Điểm thấp nhất</span>
                                <span className="text-base font-black text-rose-800">{min}đ</span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Tabs */}
                        <div className="flex border-b border-slate-200 text-xs font-bold">
                          <button
                            onClick={() => setResultsViewTab('table')}
                            className={`px-3 py-1.5 border-b-2 transition-all cursor-pointer ${resultsViewTab === 'table' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                          >
                            📋 Danh sách học sinh ({selectedRoomResultsData.submissions.length})
                          </button>
                          <button
                            onClick={() => setResultsViewTab('analytics')}
                            className={`px-3 py-1.5 border-b-2 transition-all cursor-pointer ${resultsViewTab === 'analytics' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                          >
                            📊 Biểu đồ thống kê (Recharts)
                          </button>
                        </div>

                        {resultsViewTab === 'table' ? (
                          <div className="max-h-60 overflow-y-auto space-y-1.5">
                            {selectedRoomResultsData.submissions.map((sub: any, sIdx: number) => (
                              <div key={sIdx} className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                                <div>
                                  <p className="font-bold text-slate-800">{sub.studentName} <span className="font-normal text-slate-500">(Lớp {sub.studentClass})</span></p>
                                  <p className="text-[10px] text-slate-400">{new Date(sub.submittedAt || Date.now()).toLocaleString('vi-VN')}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-sm">{sub.totalScore}đ</span>
                                  <button
                                    onClick={() => handleDeleteSubmission(sIdx)}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                    title="Xóa bài làm của học sinh này"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <BarChart2 className="w-4 h-4 text-indigo-600" /> Phổ điểm học sinh (Recharts)
                            </div>
                            <div className="h-52 w-full">
                              {(() => {
                                const scores = selectedRoomResultsData.submissions.map((s: any) => Number(s.totalScore) || 0);
                                const distribution = [
                                  { range: '0 - <2', count: scores.filter(s => s >= 0 && s < 2).length },
                                  { range: '2 - <4', count: scores.filter(s => s >= 2 && s < 4).length },
                                  { range: '4 - <6', count: scores.filter(s => s >= 4 && s < 6).length },
                                  { range: '6 - <8', count: scores.filter(s => s >= 6 && s < 8).length },
                                  { range: '8 - 10', count: scores.filter(s => s >= 8 && s <= 10).length },
                                ];
                                return (
                                  <ResponsiveContainer width="100%" height="100%">
                                    <RechartsBarChart data={distribution}>
                                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                      <XAxis dataKey="range" tick={{ fontSize: 10 }} stroke="#64748b" />
                                      <YAxis allowDecimals={false} tick={{ fontSize: 10 }} stroke="#64748b" />
                                      <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                                      <Bar dataKey="count" name="Số học sinh" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                    </RechartsBarChart>
                                  </ResponsiveContainer>
                                );
                              })()}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="mt-3 p-3 bg-red-50 text-red-700 rounded-lg text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Content - Preview */}
      <div className="flex-1 flex flex-col min-h-screen lg:min-h-0 lg:overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-white flex flex-wrap justify-between items-center gap-2.5 shrink-0 min-h-[73px]">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-800">
              Kết quả hiển thị
            </h2>

            {/* Quick Layout Style Switcher Pills */}
            <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
              {LAYOUT_STYLE_OPTIONS.map((style) => (
                <button
                  key={style.id}
                  onClick={() => setLayoutStyle(style.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md font-medium transition-all",
                    layoutStyle === style.id
                      ? "bg-white text-slate-900 shadow-2xs font-bold"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                  title={style.desc}
                >
                  {style.shortTitle}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(suggestion || worksheetQuestions.length > 0) && (
              <>
                <LanguageSpeechControls
                  content={suggestion}
                  onContentChange={(translatedContent) => setSuggestion(translatedContent)}
                  questions={worksheetQuestions}
                  onQuestionsChange={(qs) => setWorksheetQuestions(qs)}
                  subject={subject}
                />

                <button
                  type="button"
                  onClick={() => {
                    if (suggestion) {
                      setSuggestion(prev => cleanDocumentContent(run1ClickMathFix(prev), customLessonName, false));
                    }
                    if (worksheetQuestions.length > 0) {
                      setWorksheetQuestions(prev => prev.map((q: any) => ({
                        ...q,
                        content: run1ClickMathFix(q.content || q.question || ''),
                        question: run1ClickMathFix(q.question || q.content || ''),
                        solution: q.solution ? run1ClickMathFix(q.solution) : q.solution,
                        explanation: q.explanation ? run1ClickMathFix(q.explanation) : q.explanation,
                        options: Array.isArray(q.options) ? q.options.map((opt: string) => run1ClickMathFix(opt)) : q.options,
                        tfStatements: Array.isArray(q.tfStatements)
                          ? q.tfStatements.map((st: any) =>
                              typeof st === 'string'
                                ? run1ClickMathFix(st)
                                : { ...st, text: st.text ? run1ClickMathFix(st.text) : st.text, content: st.content ? run1ClickMathFix(st.content) : st.content }
                            )
                          : q.tfStatements
                      })));
                    }
                    setTimeout(() => triggerGlobalMathRender(), 80);
                    showToast("⚡ Đã sửa lỗi công thức Toán và chuẩn hóa định dạng phiếu học tập!");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg transition-all shadow-xs text-xs font-bold cursor-pointer active:scale-95"
                  title="Tự động sửa lỗi rách dấu $, lỗi dính chữ và lỗi MathJax trong phiếu học tập"
                >
                  <Wand2 className="w-3.5 h-3.5 text-emerald-200 animate-pulse" />
                  <span>⚡ Sửa lỗi Toán 1-Click</span>
                </button>

                {worksheetQuestions.length > 0 && (
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
                    <button
                      onClick={() => setViewMode('document')}
                      className={cn(
                        "px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer",
                        viewMode === 'document' ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                      )}
                      title="Hiển thị bố cục toàn trang phiếu học tập chuẩn GDPT 2018 (Khổ A4 in ấn / Xuất Word)"
                    >
                      <FileText className="w-3.5 h-3.5" /> Bản in phiếu học tập (A4)
                    </button>
                    <button
                      onClick={() => setViewMode('questions')}
                      className={cn(
                        "px-3 py-1.5 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer",
                        viewMode === 'questions' ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                      )}
                      title="Hiển thị từng câu hỏi kèm thanh công cụ chèn BBT, Đồ thị và lời giải chi tiết"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Chi tiết từng câu ({worksheetQuestions.length})
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={toggleAllSolutions}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  title="Bật/Tắt hiển thị lời giải chi tiết cho tất cả câu hỏi"
                >
                  <span>{showAllSolutions ? "🙈 Ẩn tất cả lời giải" : "👁️ Hiện tất cả lời giải"}</span>
                </button>

                {/* Auto Generate BBT & Graph Images */}
                <button
                  type="button"
                  onClick={handleAutoGenerateAllBbtAndGraphs}
                  disabled={isAutoGeneratingImages}
                  className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  title="Tự động quét và kết xuất toàn bộ Bảng biến thiên và Đồ thị dưới dạng ảnh SVG/PNG sắc nét (không dùng mã tex)"
                >
                  {isAutoGeneratingImages ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Đang xuất ảnh...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                      <span>✨ Tự động xuất BBT & Đồ thị ảnh</span>
                    </>
                  )}
                </button>

                {/* AI Inspector / Check Results Button */}
                <button
                  type="button"
                  onClick={() => setShowInspectorModal(true)}
                  className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
                  title="AI Kiểm tra kết quả phiếu học tập: kiểm tra đúng bài/chủ đề, đủ số lượng câu hỏi, không sai sót"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-300 animate-pulse" />
                  <span>🔍 AI Kiểm Tra Kết Quả</span>
                </button>

                {/* Manual Visualizer Drawer Toggles for Document Mode */}
                <button
                  type="button"
                  onClick={() => {
                    setDocVisualizerTab("bbt");
                    setIsDocVisualizerOpen(prev => (docVisualizerTab === "bbt" ? !prev : true));
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border shadow-2xs transition-colors cursor-pointer",
                    isDocVisualizerOpen && docVisualizerTab === "bbt"
                      ? "bg-emerald-600 text-white border-emerald-700"
                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                  )}
                  title="Mở Module Bảng biến thiên (chuẩn SGK) để tạo và chèn vào phiếu"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>📈 BBT</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDocVisualizerTab("graph");
                    setIsDocVisualizerOpen(prev => (docVisualizerTab === "graph" ? !prev : true));
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border shadow-2xs transition-colors cursor-pointer",
                    isDocVisualizerOpen && docVisualizerTab === "graph"
                      ? "bg-blue-600 text-white border-blue-700"
                      : "bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-300"
                  )}
                  title="Mở Module Đồ thị & BPT để vẽ và chèn ảnh vào phiếu"
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  <span>📊 Đồ thị</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDocVisualizerTab("geometry3d");
                    setIsDocVisualizerOpen(prev => (docVisualizerTab === "geometry3d" ? !prev : true));
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border shadow-2xs transition-colors cursor-pointer",
                    isDocVisualizerOpen && docVisualizerTab === "geometry3d"
                      ? "bg-purple-600 text-white border-purple-700"
                      : "bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-300"
                  )}
                  title="Mở Module Hình học không gian 3D (Chóp, Lăng trụ, Hộp, Nón, Trụ, Cầu)"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>🧊 Hình 3D</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDocVisualizerTab("statistics");
                    setIsDocVisualizerOpen(prev => (docVisualizerTab === "statistics" ? !prev : true));
                  }}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border shadow-2xs transition-colors cursor-pointer",
                    isDocVisualizerOpen && docVisualizerTab === "statistics"
                      ? "bg-amber-600 text-white border-amber-700"
                      : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300"
                  )}
                  title="Mở Module Biểu đồ & Bảng Thống kê (Mẫu số liệu ghép nhóm và rời rạc)"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>📉 Thống kê</span>
                </button>

                {viewMode === 'document' && suggestion && (
                  <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button
                      onClick={() => setIsEditing(false)}
                      className={cn(
                        "px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors flex items-center gap-1.5",
                        !isEditing ? "bg-white text-emerald-700 shadow-xs" : "text-slate-500 hover:text-slate-700"
                      )}
                    >
                      <Eye className="w-4 h-4" /> Xem trước
                    </button>
                    <button
                      onClick={() => setIsEditing(true)}
                      className={cn(
                        "px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors flex items-center gap-1.5",
                        isEditing ? "bg-white text-emerald-700 shadow-xs" : "text-slate-500 hover:text-slate-700"
                      )}
                    >
                      <Edit3 className="w-4 h-4" /> Chỉnh sửa
                    </button>
                  </div>
                )}

                {/* Trình chiếu giảng dạy trên lớp (tương tự Giải bài tập) */}
                <button
                  type="button"
                  onClick={() => handleOpenWorksheetPresentation()}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-blue-400/30"
                  title="Trình chiếu phiếu học tập toàn màn hình để giảng dạy (hỗ trợ phóng to không giới hạn, viết/vẽ bảng trắng, laser, đổi màu nền và hiện/ẩn đáp án)"
                >
                  <Presentation className="w-4 h-4 text-blue-100" />
                  <span>Trình chiếu</span>
                </button>

                {/* Export Poster Image (PNG) */}
                <button
                  type="button"
                  onClick={handleExportPNG}
                  disabled={isExportingImage}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors bg-purple-600 hover:bg-purple-700 active:bg-purple-800 cursor-pointer"
                  title="Tải ảnh Poster sắc nét (PNG) để chia sẻ Zalo/Facebook hoặc in màu"
                >
                  {isExportingImage ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Đang tạo ảnh...</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4" />
                      <span>Tải ảnh Poster (PNG)</span>
                    </>
                  )}
                </button>

                {/* Tùy chỉnh thông tin Tiêu đề (Trường, GV, Năm học 2026-2027) */}
                <button
                  type="button"
                  onClick={() => setIsHeaderModalOpen(true)}
                  className="px-3 py-1.5 sm:py-2 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-xs sm:text-sm font-semibold rounded-lg flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  title="Tùy chỉnh thông tin Trường học, Họ và tên giáo viên, Năm học 2026 - 2027 xuất hiện ở đầu phiếu..."
                >
                  <School className="w-4 h-4 text-emerald-600" />
                  <span className="hidden sm:inline">Tiêu đề (Trường, GV, 2026-2027)</span>
                  <span className="sm:hidden">Tiêu đề</span>
                </button>

                {/* Export PDF / In */}
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors bg-slate-700 hover:bg-slate-800 cursor-pointer"
                  title="In trực tiếp hoặc Lưu file PDF chuẩn A4/A3"
                >
                  <Printer className="w-4 h-4" />
                  <span>In / PDF</span>
                </button>

                {/* 2 lựa chọn Xuất Word: Equation (OMML) và MathType */}
                <button
                  type="button"
                  onClick={handleExportWord}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-emerald-600 hover:bg-emerald-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-emerald-400/30"
                  title="Xuất phiếu học tập sang tệp Word (.docx) công thức chuẩn Word Equation (OMML)"
                >
                  <FileText className="w-4 h-4 text-emerald-100" />
                  <span>Xuất Word (Equation)</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportWordLatex}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-indigo-400/30"
                  title="Xuất phiếu học tập sang tệp Word (.docx) công thức chuẩn Word MathType"
                >
                  <Download className="w-4 h-4 text-indigo-100" />
                  <span>Xuất Word (MathType)</span>
                </button>

                <SplitWordExportButton
                  targetRef={exportRef}
                  documentTitle={customLessonName || "Phiếu học tập"}
                  label="Tải Word từng phần"
                  onBeforeScan={async () => {
                    if (exportRef.current) {
                      await ensureMathRendered(exportRef.current);
                    }
                  }}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-violet-600 hover:bg-violet-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-violet-400/30"
                />

                {/* Export Word 2 cột in tiết kiệm giấy (có đường chia cột & đánh số trang) */}
                <button
                  type="button"
                  onClick={handleExportWordTwoColumn}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-sky-600 hover:bg-sky-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-sky-400/30"
                  title="Tải file Word (.docx) định dạng 2 cột in tiết kiệm giấy đẹp mắt, có đường kẻ chia giữa 2 cột và tự động đánh số trang"
                >
                  <Columns2 className="w-4 h-4 text-sky-100" />
                  <span>Word 2 cột (Tiết kiệm giấy)</span>
                </button>

                {/* Export Word (Không kẻ bảng) */}
                <button
                  type="button"
                  onClick={handleExportWordBorderless}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-amber-600 hover:bg-amber-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-amber-400/30"
                  title="Tải file Word (.docx) công thức chuẩn Equation (OMML) và ẩn toàn bộ đường kẻ bảng"
                >
                  <FileText className="w-4 h-4 text-amber-100" />
                  <span>Word (Không kẻ bảng)</span>
                </button>

                {/* Export Word (Không dạng bảng) */}
                <button
                  type="button"
                  onClick={handleExportWordNoTable}
                  className="px-3.5 py-1.5 sm:py-2 text-white text-xs sm:text-sm font-bold rounded-lg flex items-center gap-1.5 shadow-md transition-all bg-teal-600 hover:bg-teal-700 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ring-2 ring-teal-400/30"
                  title="Tải file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
                >
                  <FileText className="w-4 h-4 text-teal-100" />
                  <span>Word (Không dạng bảng)</span>
                </button>

                {/* Export Word (Ảnh) */}
                <button
                  type="button"
                  onClick={handleExportWordImage}
                  className="px-3 py-1.5 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors bg-teal-600 hover:bg-teal-700 cursor-pointer"
                  title="Xuất file Word với toàn bộ Bảng biến thiên, Đồ thị và công thức toán học dưới dạng chuẩn sắc nét"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Word (Ảnh)</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tùy chọn In & Xuất file: Kèm lời giải (Bản GV) vs Không kèm lời giải (Bản HS) */}
        {(suggestion || worksheetQuestions.length > 0) && (
          <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs shrink-0">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              📄 Chế độ In & Xuất file:
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="worksheet-solution-mode"
                checked={includeDetailedSolution}
                onChange={() => setIncludeDetailedSolution(true)}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-bold text-emerald-800">
                Kèm theo lời giải chi tiết (Bản dành cho Giáo viên)
              </span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="worksheet-solution-mode"
                checked={!includeDetailedSolution}
                onChange={() => setIncludeDetailedSolution(false)}
                className="w-4 h-4 text-slate-600 focus:ring-slate-500"
              />
              <span className="font-medium text-slate-600">
                Không kèm lời giải chi tiết (Bản dành cho Học sinh)
              </span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer ml-auto px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:border-emerald-300 transition-colors">
              <input
                type="checkbox"
                checked={includeDottedLines}
                onChange={(e) => setIncludeDottedLines(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
              />
              <span className="font-semibold text-slate-700">
                Tạo dòng chấm làm bài trên phiếu
              </span>
            </label>
          </div>
        )}
        
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-8">
          {isLoading && !suggestion ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center space-y-4">
              <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
              <div className="text-emerald-700 font-bold text-base">Đang khởi tạo phiếu học tập phong cách {LAYOUT_STYLE_OPTIONS.find(s => s.id === layoutStyle)?.title}...</div>
              <div className="text-slate-500 text-sm max-w-sm text-center">
                {streamProgress?.text || "AI đang cấu trúc hóa kiến thức trọng tâm, bài toán thực tế và lời giải chi tiết. Vui lòng đợi trong giây lát..."}
              </div>
              {streamProgress && (
                <div className="w-64 bg-slate-200 rounded-full h-2.5 overflow-hidden mt-2">
                  <div 
                    className="bg-emerald-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${streamProgress.percentage}%` }}
                  ></div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              {isLoading && streamProgress && (
                <div className="sticky top-0 z-20 mb-4 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl shadow-lg flex items-center justify-between animate-pulse">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{streamProgress.text}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-24 sm:w-32 bg-white/30 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-white h-2 rounded-full transition-all duration-300"
                        style={{ width: `${streamProgress.percentage}%` }}
                      ></div>
                    </div>
                    <span className="font-mono text-xs font-bold">{streamProgress.percentage}%</span>
                  </div>
                </div>
              )}
              {/* Document-level BBT, Graph, 3D Geometry & Statistics Visualizer Drawer */}
              {isDocVisualizerOpen && (
                <div className="mb-6 p-4 bg-white rounded-2xl border-2 border-emerald-400 shadow-md no-print max-w-[210mm] mx-auto">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      {docVisualizerTab === 'bbt' && (
                        <>
                          <TrendingUp className="w-4 h-4 text-emerald-600" />
                          <span>Module Tạo Bảng Biến Thiên Dạng Ảnh Vector SVG (Chuẩn SGK)</span>
                        </>
                      )}
                      {docVisualizerTab === 'graph' && (
                        <>
                          <BarChart2 className="w-4 h-4 text-blue-600" />
                          <span>Module Vẽ & Xuất Đồ Thị 2D & Bất Phương Trình</span>
                        </>
                      )}
                      {docVisualizerTab === 'geometry3d' && (
                        <>
                          <Box className="w-4 h-4 text-purple-600" />
                          <span>Module Vẽ Hình Học Không Gian 3D (Chóp, Lăng trụ, Nón, Trụ, Cầu)</span>
                        </>
                      )}
                      {docVisualizerTab === 'statistics' && (
                        <>
                          <BarChart3 className="w-4 h-4 text-amber-600" />
                          <span>Module Biểu Đồ & Bảng Thống Kê (Mẫu số liệu ghép nhóm và rời rạc)</span>
                        </>
                      )}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsDocVisualizerOpen(false)}
                      className="text-xs px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                  <Suspense fallback={<div className="p-4 text-xs text-slate-500">Đang tải công cụ vẽ hình...</div>}>
                    <QuestionVisualizerPanel
                      questionNumber={1}
                      questionContent={customLessonName || "Hàm số"}
                      solutionContent=""
                      defaultTab={docVisualizerTab}
                      defaultTarget="content"
                      onInsertSnippet={handleInsertDocVisualizerSnippet}
                      onClose={() => setIsDocVisualizerOpen(false)}
                    />
                  </Suspense>
                </div>
              )}

              {(() => {
                if (viewMode === 'questions' && worksheetQuestions.length > 0) {
                  return (
                    <div 
                      ref={exportRef}
                      style={{
                        fontFamily: "'Times New Roman', 'Tinos', 'Liberation Serif', 'Be Vietnam Pro', Georgia, serif"
                      }}
                      className="bg-white p-8 md:p-12 shadow-sm border border-slate-300 rounded-xl min-h-[500px] font-serif text-slate-900 max-w-[210mm] mx-auto space-y-6 text-[15px] leading-relaxed"
                    >
                      {/* School Exam Header for A4 Print (Chuẩn Sư Phạm GDPT 2018) */}
                      <div
                        data-docx-worksheet-header="true"
                        data-department={headerConfig.department || "SỞ GIÁO DỤC VÀ ĐÀO TẠO"}
                        data-school={headerConfig.schoolName ? `TRƯỜNG: ${headerConfig.schoolName}` : "TRƯỜNG THPT: ................................................"}
                        data-subject-group={headerConfig.subjectGroup || `TỔ CHUYÊN MÔN: ${subject || "TOÁN - TIN HỌC"}`}
                        data-teacher={headerConfig.teacherName ? `Giáo viên: ${headerConfig.teacherName}` : "Giáo viên: ................................................"}
                        data-title="PHIẾU HỌC TẬP"
                        data-lesson={getFormattedLessonTitle(customLessonName)}
                        data-meta={`Môn: ${subject} • Lớp ${selectedGrade} • Năm học ${headerConfig.schoolYear || "2026 - 2027"}`}
                        className="border-2 border-slate-800 mb-6 p-4 bg-white text-xs sm:text-sm text-slate-800 leading-normal"
                      >
                        <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-300">
                          <div className="text-center font-bold">
                            <div className="uppercase text-[11px] sm:text-xs tracking-wider text-slate-700">{headerConfig.department || "SỞ GIÁO DỤC VÀ ĐÀO TẠO"}</div>
                            <div className="uppercase text-[12px] sm:text-sm text-slate-900 font-extrabold">{headerConfig.schoolName ? `TRƯỜNG: ${headerConfig.schoolName}` : "TRƯỜNG THPT: ................................................"}</div>
                            <div className="text-[11px] font-semibold text-slate-600 uppercase">{headerConfig.subjectGroup || `TỔ CHUYÊN MÔN: ${subject || "TOÁN - TIN HỌC"}`}</div>
                            <div className="text-[11px] font-semibold text-slate-800 mt-0.5">
                              {headerConfig.teacherName ? `Giáo viên: ${headerConfig.teacherName}` : "Giáo viên: ................................................"}
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsHeaderModalOpen(true)}
                              className="no-print mt-1 text-[10px] text-emerald-600 hover:text-emerald-800 underline font-normal cursor-pointer flex items-center justify-center gap-1 mx-auto"
                            >
                              ✏️ Chỉnh sửa thông tin Trường / GV / Năm học
                            </button>
                          </div>
                          <div className="text-center">
                            <div className="font-black uppercase text-slate-900 text-sm sm:text-base tracking-wide">PHIẾU HỌC TẬP</div>
                            <div className="font-bold text-emerald-800 text-xs sm:text-sm mt-0.5 uppercase">{getFormattedLessonTitle(customLessonName)}</div>
                            <div className="text-[11px] text-slate-600 mt-0.5">Môn: {subject} • Lớp {selectedGrade} • Năm học {headerConfig.schoolYear || "2026 - 2027"}</div>
                          </div>
                        </div>

                        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 border-b border-dashed border-slate-300 text-xs sm:text-sm">
                          <div>
                            <span className="font-semibold">Họ và tên học sinh:</span> .................................................
                          </div>
                          <div>
                            <span className="font-semibold">Lớp:</span> .................... <span className="font-semibold ml-2">STT:</span> ......
                          </div>
                          <div className="sm:text-right">
                            <span className="font-semibold">Ngày nộp:</span> ....../....../202...
                          </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2 pt-2.5 items-stretch">
                          <div className="col-span-3 border border-slate-700 p-2 text-center rounded bg-slate-50 flex flex-col justify-center">
                            <span className="font-bold block text-[11px] uppercase text-slate-700">ĐIỂM SỐ</span>
                            <span className="text-base font-bold text-slate-400 italic mt-0.5">......... / 10</span>
                          </div>
                          <div className="col-span-9 pl-3 border-l border-slate-200">
                            <span className="font-bold block text-slate-800 text-xs">Lời phê & Nhận xét của Thầy / Cô:</span>
                            <div className="border-b border-dotted border-slate-400 mt-2 h-4" />
                            <div className="border-b border-dotted border-slate-400 mt-2.5 h-4" />
                          </div>
                        </div>
                      </div>

                      {/* Optional Collapsible Theory Box at Top of Questions Mode */}
                      {mainDocContent && (
                        <div className="mb-6 p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl no-print">
                          <details className="group">
                            <summary className="font-bold text-emerald-900 cursor-pointer list-none flex items-center justify-between text-sm">
                              <span className="flex items-center gap-1.5">
                                <BookOpen className="w-4 h-4 text-emerald-700" />
                                <span>📚 Xem Mục tiêu & Kiến thức trọng tâm của phiếu học tập</span>
                              </span>
                              <span className="text-xs text-emerald-700 group-open:rotate-180 transition-transform">▼</span>
                            </summary>
                            <div className="mt-3 pt-3 border-t border-emerald-200/80 text-slate-800 text-sm prose max-w-none">
                              <MathView content={mainDocContent} />
                            </div>
                          </details>
                        </div>
                      )}

                      {/* Questions List with Accordion Toggle for Detailed Solution & Visualizer */}
                      <div className="space-y-6">
                        {worksheetQuestions.map((q, idx) => (
                          <div key={idx} className="pb-4 border-b border-slate-200 last:border-0 relative">
                            {/* Question Action Toolbar */}
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 no-print">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 text-sm">Câu {idx + 1}:</span>
                                {q.level && <span className="text-xs text-emerald-600 font-medium px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">[{q.level}]</span>}
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenWorksheetPresentation(idx)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-md bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 shadow-2xs transition-colors cursor-pointer"
                                  title="Trình chiếu câu hỏi này lên màn chiếu (kèm bảng trắng viết/vẽ và nút hiện/ẩn đáp án)"
                                >
                                  <Presentation className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Trình chiếu</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "bbt" && activeVisualizer?.target === "content") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "bbt", target: "content" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "bbt" && activeVisualizer?.target === "content"
                                      ? "bg-emerald-600 text-white border-emerald-700"
                                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                                  }`}
                                  title="Tích hợp Module BBT: Chèn Bảng biến thiên (dạng ảnh SVG chuẩn SGK) vào câu hỏi"
                                >
                                  <TrendingUp className="w-3.5 h-3.5" />
                                  <span>+ BBT</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "graph" && activeVisualizer?.target === "content") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "graph", target: "content" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "graph" && activeVisualizer?.target === "content"
                                      ? "bg-blue-600 text-white border-blue-700"
                                      : "bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-300"
                                  }`}
                                  title="Tích hợp Module Đồ thị: Chèn Đồ thị & BPT (dạng ảnh đồ họa) vào câu hỏi"
                                >
                                  <BarChart2 className="w-3.5 h-3.5" />
                                  <span>+ Đồ thị</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "geometry3d" && activeVisualizer?.target === "content") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "geometry3d", target: "content" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "geometry3d" && activeVisualizer?.target === "content"
                                      ? "bg-purple-600 text-white border-purple-700"
                                      : "bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-300"
                                  }`}
                                  title="Tích hợp Module Hình học không gian 3D: Chóp, Lăng trụ, Hộp, Nón, Trụ, Cầu"
                                >
                                  <Box className="w-3.5 h-3.5" />
                                  <span>+ Hình 3D</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "statistics" && activeVisualizer?.target === "content") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "statistics", target: "content" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "statistics" && activeVisualizer?.target === "content"
                                      ? "bg-amber-600 text-white border-amber-700"
                                      : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300"
                                  }`}
                                  title="Tích hợp Module Thống kê: Chèn Biểu đồ hoặc Bảng tần số"
                                >
                                  <BarChart3 className="w-3.5 h-3.5" />
                                  <span>+ Thống kê</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleAiFixBbtForWorksheetQuestion(q, idx)}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs transition-colors cursor-pointer"
                                  title="AI tự động phân tích hàm số và vẽ BBT dạng ảnh SVG chuẩn SGK"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                                  <span>✨ AI vẽ BBT ảnh</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "ai_sim" && activeVisualizer?.target === "content") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "ai_sim", target: "content" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "ai_sim" && activeVisualizer?.target === "content"
                                      ? "bg-purple-600 text-white border-purple-700"
                                      : "bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-300"
                                  }`}
                                  title="AI Vẽ hình mô phỏng sinh động từ đề bài (Flat Design SVG)"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                                  <span>✨ AI Mô phỏng</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setEditingQuestion({ question: q, index: idx })}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition-colors cursor-pointer"
                                  title="Chỉnh sửa chi tiết nội dung, phương án và lời giải câu hỏi"
                                >
                                  <Edit3 className="w-3 h-3 text-slate-500" />
                                  <span>Sửa</span>
                                </button>
                              </div>
                            </div>

                            {/* Missing BBT Alert Banner */}
                            {isMissingBbt(q.content || (q as any).question) && (
                              <div className="flex flex-wrap items-center justify-between p-2.5 my-2 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 shadow-2xs gap-2 no-print">
                                <div className="flex items-center gap-1.5 font-medium">
                                  <span className="text-base">⚠️</span>
                                  <span>Đề bài nhắc đến <strong>Bảng biến thiên</strong> nhưng chưa có bảng/hình hiển thị.</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setActiveVisualizer({ qIndex: idx, tab: "bbt", target: "content" })}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-md shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Mở Module Bảng biến thiên để chọn mẫu hoặc tinh chỉnh và chèn vào câu hỏi"
                                  >
                                    <TrendingUp className="w-3.5 h-3.5" />
                                    <span>📈 Mở Module BBT & Chọn</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAiFixBbtForWorksheetQuestion(q, idx)}
                                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-md shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Tự động vẽ BBT dạng ảnh SVG chuẩn SGK"
                                  >
                                    <span>✨ Tự động xuất BBT ảnh</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingQuestion({ question: q, index: idx })}
                                    className="px-2 py-1 bg-white hover:bg-slate-100 text-amber-800 border border-amber-300 rounded-md font-medium cursor-pointer"
                                  >
                                    <span>✏️ Tự chèn BBT</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Missing Graph Alert Banner */}
                            {isMissingGraph(q.content || (q as any).question) && (
                              <div className="flex flex-wrap items-center justify-between p-2.5 my-2 bg-blue-50 border border-blue-300 rounded-lg text-xs text-blue-900 shadow-2xs gap-2 no-print">
                                <div className="flex items-center gap-1.5 font-medium">
                                  <span className="text-base">📊</span>
                                  <span>Đề bài nhắc đến <strong>Đồ thị / Hình vẽ</strong> nhưng chưa có hình hiển thị.</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setActiveVisualizer({ qIndex: idx, tab: "graph", target: "content" })}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Mở Module Đồ thị để vẽ và chèn hình vào câu hỏi"
                                  >
                                    <BarChart2 className="w-3.5 h-3.5" />
                                    <span>📊 Mở Module Đồ thị & Chèn</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAutoGenerateGraphForWorksheetQuestion(q, idx)}
                                    className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white font-medium rounded-md shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    <span>✨ Tự động xuất Đồ thị ảnh</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="font-medium text-slate-800 mb-3 flex items-start gap-2">
                              <span className="font-bold whitespace-nowrap mt-1">Câu {idx + 1}:</span>
                              <MathView className="inline-block flex-1" content={cleanQuestionStem(q.content || (q as any).question || '', q.options, q.tfStatements)} />
                              {q.level && <span className="text-xs text-emerald-600 font-normal mt-1 shrink-0">[{q.level}]</span>}
                            </div>

                            {/* TF */}
                            {q.type === 'tf' && q.tfStatements && (
                              <div className="flex flex-col gap-2 pl-4 mb-3">
                                {q.tfStatements.map((stmt: any, sIdx: number) => (
                                  <div key={sIdx} className="flex items-start gap-1 p-2 rounded-md bg-slate-50 border border-slate-200 text-sm">
                                    <span className="shrink-0 font-medium">{['a)', 'b)', 'c)', 'd)'][sIdx] || String.fromCharCode(97 + sIdx) + ')'}</span>
                                    <span className="flex-1"><MathView content={stmt.statement || ''} /></span>
                                    {includeDetailedSolution && (
                                      <span className={`shrink-0 font-bold px-2 rounded text-xs ${stmt.correct ? 'text-emerald-700 bg-emerald-100' : 'text-red-700 bg-red-100'}`}>
                                        {stmt.correct ? 'Đ' : 'S'}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* MC */}
                            {q.type === 'mc' && q.options && (() => {
                              const cleanedOpts = q.options.map((opt: string) => cleanOptionText(opt));
                              const maxLen = Math.max(...cleanedOpts.map((o: string) => (o || '').length), 0);
                              const gridCols = maxLen <= 18 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4' : maxLen <= 45 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1';
                              return (
                                <div className={cn("w-full grid gap-2 pl-2 mt-2 mb-3", gridCols)}>
                                  {cleanedOpts.map((opt: string, oIdx: number) => (
                                    <div key={oIdx} className={cn(
                                      "min-h-[38px] flex items-center px-3.5 py-1.5 text-left rounded-lg border text-sm break-words overflow-hidden",
                                      includeDetailedSolution && oIdx === q.correctOptionIndex
                                        ? "bg-emerald-50 border-emerald-300 font-medium text-emerald-950"
                                        : "bg-slate-50/50 border-slate-200/80 text-slate-800"
                                    )}>
                                      <span className="shrink-0 font-bold select-none min-w-[1.75rem] whitespace-nowrap text-slate-900">{String.fromCharCode(65 + oIdx)}.</span>
                                      <span className="flex-1 break-words overflow-hidden">
                                        <MathView inline content={opt} />
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}

                            {/* Hiển thị rõ đáp án đúng cho câu trắc nghiệm nhiều phương án (MC) khi kèm theo lời giải */}
                            {q.type === 'mc' && includeDetailedSolution && q.correctOptionIndex !== undefined && q.correctOptionIndex >= 0 && (
                              <div className="mt-1 mb-3 pl-4 p-2.5 bg-emerald-50/80 border border-emerald-200 rounded-lg text-sm flex items-center gap-2">
                                <span className="font-semibold text-emerald-800">Đáp án đúng:</span>
                                <span className="font-bold text-base text-emerald-900 px-2.5 py-0.5 rounded bg-emerald-100 border border-emerald-300">
                                  {String.fromCharCode(65 + q.correctOptionIndex)}
                                </span>
                              </div>
                            )}

                            {/* Short Answer / Essay answer */}
                            {q.type !== 'mc' && q.type !== 'tf' && q.correctAnswer && includeDetailedSolution && (
                              <div className="mt-2 pl-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm">
                                <span className="font-semibold text-emerald-800">Đáp án:</span> <MathView inline content={q.correctAnswer || ''} />
                              </div>
                            )}

                            {/* Tùy chọn dòng chấm làm bài trên phiếu cho học sinh */}
                            {includeDottedLines && (() => {
                              const qPartType: WorksheetPartType =
                                q.type === 'mc'
                                  ? 'mc'
                                  : q.type === 'tf'
                                  ? 'tf'
                                  : q.type === 'sa' || q.type === 'short_answer'
                                  ? 'sa'
                                  : 'essay';
                              const qDottedCount = estimateDottedLineCountFromSolution(
                                q.solution || q.explanation || '',
                                qPartType,
                                q.content || (q as any).question || ''
                              );
                              return (
                                <div data-docx-dotted-lines={qDottedCount} className="worksheet-dotted-lines my-2.5 space-y-0.5">
                                  {Array.from({ length: qDottedCount }).map((_, dIdx) => (
                                    <div
                                      key={dIdx}
                                      className="worksheet-dotted-line"
                                      style={{ borderBottom: '1px dotted #94a3b8', height: '22px', width: '100%' }}
                                    />
                                  ))}
                                </div>
                              );
                            })()}

                            {/* Lời giải chi tiết - Accordion toggle & BBT/Đồ thị buttons */}
                            <div className="mt-3 pl-2 no-print">
                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => toggleSolution(q.id || idx + 1)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors cursor-pointer"
                                >
                                  <span>{isSolutionOpen(q.id || idx + 1) ? "🙈 Ẩn lời giải" : "💡 Xem lời giải chi tiết"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isSolutionOpen(q.id || idx + 1)) toggleSolution(q.id || idx + 1);
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "bbt" && activeVisualizer?.target === "solution") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "bbt", target: "solution" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "bbt" && activeVisualizer?.target === "solution"
                                      ? "bg-emerald-600 text-white border-emerald-700"
                                      : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                                  }`}
                                  title="Tích hợp Module BBT: Chèn Bảng biến thiên (dạng ảnh SVG chuẩn SGK) vào lời giải chi tiết"
                                >
                                  <TrendingUp className="w-3.5 h-3.5" />
                                  <span>+ BBT vào lời giải</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isSolutionOpen(q.id || idx + 1)) toggleSolution(q.id || idx + 1);
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "graph" && activeVisualizer?.target === "solution") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "graph", target: "solution" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "graph" && activeVisualizer?.target === "solution"
                                      ? "bg-blue-600 text-white border-blue-700"
                                      : "bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-300"
                                  }`}
                                  title="Tích hợp Module Đồ thị: Chèn Đồ thị & BPT (dạng ảnh đồ họa) vào lời giải chi tiết"
                                >
                                  <BarChart2 className="w-3.5 h-3.5" />
                                  <span>+ Đồ thị vào lời giải</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isSolutionOpen(q.id || idx + 1)) toggleSolution(q.id || idx + 1);
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "geometry3d" && activeVisualizer?.target === "solution") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "geometry3d", target: "solution" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "geometry3d" && activeVisualizer?.target === "solution"
                                      ? "bg-purple-600 text-white border-purple-700"
                                      : "bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-300"
                                  }`}
                                  title="Tích hợp Module Hình không gian 3D: Chèn hình chóp, lăng trụ, nón, trụ, cầu vào lời giải"
                                >
                                  <Box className="w-3.5 h-3.5" />
                                  <span>+ Hình 3D vào lời giải</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isSolutionOpen(q.id || idx + 1)) toggleSolution(q.id || idx + 1);
                                    if (activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "statistics" && activeVisualizer?.target === "solution") {
                                      setActiveVisualizer(null);
                                    } else {
                                      setActiveVisualizer({ qIndex: idx, tab: "statistics", target: "solution" });
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border shadow-2xs transition-colors cursor-pointer ${
                                    activeVisualizer?.qIndex === idx && activeVisualizer?.tab === "statistics" && activeVisualizer?.target === "solution"
                                      ? "bg-amber-600 text-white border-amber-700"
                                      : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300"
                                  }`}
                                  title="Tích hợp Module Thống kê: Chèn Biểu đồ hoặc Bảng tần số vào lời giải"
                                >
                                  <BarChart3 className="w-3.5 h-3.5" />
                                  <span>+ Thống kê vào lời giải</span>
                                </button>
                              </div>

                              {isSolutionOpen(q.id || idx + 1) && (
                                <div 
                                  style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '12px', marginTop: '8px' }}
                                  className="text-slate-800 text-sm leading-relaxed"
                                >
                                  <div className="font-bold text-slate-900 mb-1.5 flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                      <span>💡 Lời giải chi tiết:</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() => setActiveVisualizer({ qIndex: idx, tab: "bbt", target: "solution" })}
                                        className="text-emerald-700 hover:text-emerald-900 font-semibold px-2 py-0.5 rounded bg-emerald-100/70 border border-emerald-200 cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Mở Module BBT để chèn vào lời giải"
                                      >
                                        <TrendingUp className="w-3 h-3" />
                                        <span>Mở BBT</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setActiveVisualizer({ qIndex: idx, tab: "graph", target: "solution" })}
                                        className="text-blue-700 hover:text-blue-900 font-semibold px-2 py-0.5 rounded bg-blue-100/70 border border-blue-200 cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Mở Module Đồ thị để chèn vào lời giải"
                                      >
                                        <BarChart2 className="w-3 h-3" />
                                        <span>Mở Đồ thị</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setActiveVisualizer({ qIndex: idx, tab: "geometry3d", target: "solution" })}
                                        className="text-purple-700 hover:text-purple-900 font-semibold px-2 py-0.5 rounded bg-purple-100/70 border border-purple-200 cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Mở Module Hình 3D để chèn vào lời giải"
                                      >
                                        <Box className="w-3 h-3" />
                                        <span>Mở Hình 3D</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setActiveVisualizer({ qIndex: idx, tab: "statistics", target: "solution" })}
                                        className="text-amber-700 hover:text-amber-900 font-semibold px-2 py-0.5 rounded bg-amber-100/70 border border-amber-200 cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Mở Module Thống kê để chèn vào lời giải"
                                      >
                                        <BarChart3 className="w-3 h-3" />
                                        <span>Mở Thống kê</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setActiveVisualizer({ qIndex: idx, tab: "ai_sim", target: "solution" })}
                                        className="text-purple-700 hover:text-purple-900 font-semibold px-2 py-0.5 rounded bg-purple-100/70 border border-purple-200 cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Mở Module AI Mô phỏng để vẽ hình vào lời giải"
                                      >
                                        <Sparkles className="w-3 h-3 text-purple-600" />
                                        <span>Mở AI Mô phỏng</span>
                                      </button>
                                    </div>
                                  </div>
                                  <div className="text-slate-800 whitespace-pre-line">
                                    <MathView content={q.solution || q.explanation || "Chưa có lời giải chi tiết cho câu hỏi này."} preserveOriginalNumbering />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Integrated BBT & Graph Visualizer Panel directly inside the Question & Solution block */}
                            {activeVisualizer?.qIndex === idx && (
                              <div className="mt-3 no-print">
                                <Suspense fallback={<div className="p-3 text-xs text-slate-500">Đang tải công cụ vẽ hình...</div>}>
                                  <QuestionVisualizerPanel
                                    questionNumber={idx + 1}
                                    questionContent={q.content || (q as any).question}
                                    solutionContent={q.solution || q.explanation}
                                    defaultTab={activeVisualizer.tab}
                                    defaultTarget={activeVisualizer.target}
                                    onInsertSnippet={(target, snippet) => handleInsertVisualizerSnippet(idx, target, snippet)}
                                    onClose={() => setActiveVisualizer(null)}
                                  />
                                </Suspense>
                              </div>
                            )}

                            {/* Lời giải chi tiết - Kèm theo khi In và Xuất Word (Bản Giáo viên) */}
                            {includeDetailedSolution && (q.solution || q.explanation) && (
                              <div 
                                className="export-solution-block hidden print:block"
                                style={{ 
                                  backgroundColor: '#f8fafc', 
                                  border: '1px solid #cbd5e1', 
                                  borderRadius: '6px', 
                                  padding: '8pt 10pt', 
                                  marginTop: '6pt', 
                                  marginBottom: '8pt',
                                  pageBreakInside: 'avoid'
                                }}
                              >
                                <div style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '3pt', fontSize: '11pt' }}>
                                  💡 Lời giải chi tiết:
                                </div>
                                <div className="whitespace-pre-line" style={{ fontSize: '11pt', color: '#1e293b' }}>
                                  <MarkdownRenderer className="markdown-body inline-block whitespace-pre-line" content={fixMath(q.solution || q.explanation || '')} />
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                if (suggestion) {
                  return isEditing ? (
                    <textarea
                      className="w-full h-[70vh] min-h-[500px] p-6 border border-slate-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none font-mono text-sm bg-white"
                      value={suggestion}
                      onChange={(e) => setSuggestion(e.target.value)}
                    />
                  ) : (
                    <>

                      {/* Live Streaming Progress Bar */}
                      {streamProgress && (
                        <div className="bg-emerald-50/90 border border-emerald-300 rounded-2xl p-4 mb-6 shadow-sm space-y-2 backdrop-blur-xs">
                          <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                            <div className="flex items-center gap-2">
                              <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                              <span>{streamProgress.text}</span>
                            </div>
                            <span className="font-mono text-emerald-700 font-extrabold">{streamProgress.percentage}%</span>
                          </div>
                          <div className="w-full bg-emerald-200/80 rounded-full h-2.5 overflow-hidden">
                            <div 
                              className="bg-emerald-600 h-2.5 rounded-full transition-all duration-300 ease-out"
                              style={{ width: `${streamProgress.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      )}

                      {/* Preview Canvas Container Styled by LayoutStyle */}
                      <div 
                        ref={exportRef}
                        data-math-streaming={isLoading ? "true" : undefined}
                        style={{
                          fontFamily: layoutStyle === 'a4_print' 
                            ? "'Times New Roman', 'Tinos', 'Liberation Serif', 'Be Vietnam Pro', Georgia, serif" 
                            : "'Be Vietnam Pro', 'Inter', system-ui, -apple-system, sans-serif"
                        }}
                        className={cn(
                          "transition-all duration-300 antialiased",
                          layoutStyle === 'a4_print' && "bg-white p-8 md:p-12 shadow-sm border border-slate-300 rounded-xl min-h-[500px] text-slate-900 max-w-[210mm] mx-auto text-[15px] leading-relaxed",
                          layoutStyle === 'infographic' && "bg-gradient-to-b from-sky-50/40 via-white to-indigo-50/30 p-6 md:p-10 shadow-md border-2 border-indigo-200/80 rounded-2xl min-h-[500px]",
                          layoutStyle === 'poster' && "bg-white p-6 md:p-10 shadow-xl border-4 border-indigo-500/80 rounded-3xl min-h-[500px]",
                          layoutStyle === 'mindmap' && "bg-slate-50/80 p-6 md:p-10 shadow-md border-2 border-emerald-300/80 rounded-2xl min-h-[500px]"
                        )}
                      >
                      {/* 1. Header decor for A4 Chuẩn In Ấn (Chuẩn Sư Phạm GDPT 2018) */}
                      {layoutStyle === 'a4_print' && (
                        <div
                          data-docx-worksheet-header="true"
                          data-department={headerConfig.department || "SỞ GIÁO DỤC VÀ ĐÀO TẠO"}
                          data-school={headerConfig.schoolName ? `TRƯỜNG: ${headerConfig.schoolName}` : "TRƯỜNG THPT: ................................................"}
                          data-subject-group={headerConfig.subjectGroup || `TỔ CHUYÊN MÔN: ${subject || "TOÁN - TIN HỌC"}`}
                          data-teacher={headerConfig.teacherName ? `Giáo viên: ${headerConfig.teacherName}` : "Giáo viên: ................................................"}
                          data-title="PHIẾU HỌC TẬP"
                          data-lesson={getFormattedLessonTitle(customLessonName)}
                          data-meta={`Môn: ${subject} • Lớp ${selectedGrade} • Năm học ${headerConfig.schoolYear || "2026 - 2027"}`}
                          className="border-2 border-slate-800 mb-8 p-4 bg-white text-xs sm:text-sm text-slate-800 leading-normal"
                        >
                          <div className="grid grid-cols-2 gap-4 pb-3 border-b border-slate-300">
                            <div className="text-center font-bold">
                            <div className="uppercase text-[11px] sm:text-xs tracking-wider text-slate-700">{headerConfig.department || "SỞ GIÁO DỤC VÀ ĐÀO TẠO"}</div>
                            <div className="uppercase text-[12px] sm:text-sm text-slate-900 font-extrabold">{headerConfig.schoolName ? `TRƯỜNG: ${headerConfig.schoolName}` : "TRƯỜNG THPT: ................................................"}</div>
                            <div className="text-[11px] font-semibold text-slate-600 uppercase">{headerConfig.subjectGroup || `TỔ CHUYÊN MÔN: ${subject || "TOÁN - TIN HỌC"}`}</div>
                            <div className="text-[11px] font-semibold text-slate-800 mt-0.5">
                              {headerConfig.teacherName ? `Giáo viên: ${headerConfig.teacherName}` : "Giáo viên: ................................................"}
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsHeaderModalOpen(true)}
                              className="no-print mt-1 text-[10px] text-emerald-600 hover:text-emerald-800 underline font-normal cursor-pointer flex items-center justify-center gap-1 mx-auto"
                            >
                              ✏️ Chỉnh sửa thông tin Trường / GV / Năm học
                            </button>
                          </div>
                          <div className="text-center">
                            <div className="font-black uppercase text-slate-900 text-sm sm:text-base tracking-wide">PHIẾU HỌC TẬP</div>
                            <div className="font-bold text-emerald-800 text-xs sm:text-sm mt-0.5 uppercase">{getFormattedLessonTitle(customLessonName)}</div>
                            <div className="text-[11px] text-slate-600 mt-0.5">Môn: {subject} • Lớp {selectedGrade} • Năm học {headerConfig.schoolYear || "2026 - 2027"}</div>
                          </div>
                          </div>

                          <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 border-b border-dashed border-slate-300 text-xs sm:text-sm">
                            <div>
                              <span className="font-semibold">Họ và tên học sinh:</span> .................................................
                            </div>
                            <div>
                              <span className="font-semibold">Lớp:</span> .................... <span className="font-semibold ml-2">STT:</span> ......
                            </div>
                            <div className="sm:text-right">
                              <span className="font-semibold">Ngày nộp:</span> ....../....../202...
                            </div>
                          </div>

                          <div className="grid grid-cols-12 gap-2 pt-2.5 items-stretch">
                            <div className="col-span-3 border border-slate-700 p-2 text-center rounded bg-slate-50 flex flex-col justify-center">
                              <span className="font-bold block text-[11px] uppercase text-slate-700">ĐIỂM SỐ</span>
                              <span className="text-base font-bold text-slate-400 italic mt-0.5">......... / 10</span>
                            </div>
                            <div className="col-span-9 pl-3 border-l border-slate-200">
                              <span className="font-bold block text-slate-800 text-xs">Lời phê & Nhận xét của Thầy / Cô:</span>
                              <div className="border-b border-dotted border-slate-400 mt-2 h-4" />
                              <div className="border-b border-dotted border-slate-400 mt-2.5 h-4" />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 3. Header decor for Poster tóm tắt tư duy */}
                      {layoutStyle === 'poster' && (
                        <div className="mb-8">
                          <div className="bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-950 text-white p-7 sm:p-9 rounded-2xl shadow-xl border-2 border-indigo-400/40 relative overflow-hidden">
                            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-52 h-52 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
                            <div className="flex items-center justify-between gap-3 mb-3">
                              <div className="flex items-center gap-2">
                                <span className="px-3 py-1 rounded-full text-xs font-black tracking-widest uppercase bg-amber-400 text-slate-950 shadow-sm flex items-center gap-1">
                                  <Zap className="w-3.5 h-3.5 fill-current" /> CHEAT SHEET TƯ DUY
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 text-indigo-200 border border-indigo-400/30">
                                  {subject} {selectedGrade}
                                </span>
                              </div>
                              <span className="text-xs text-indigo-300 font-mono hidden sm:inline-block">BẢN TỔNG HỢP CỐT LÕI KHỔ LỚN</span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-2 uppercase">
                              {getFormattedLessonTitle(customLessonName)}
                            </h1>
                            <p className="text-xs sm:text-sm text-indigo-200/90 font-medium max-w-2xl leading-relaxed">
                              Toàn bộ công thức then chốt, quy trình các bước giải toán mẫu và mẹo thực chiến dán góc học tập hoặc lưu điện thoại.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* 4. Header decor for Mindmap / Sơ đồ nhánh */}
                      {layoutStyle === 'mindmap' && (
                        <div className="mb-8 text-center">
                          <div className="inline-flex flex-col items-center bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white px-8 py-5 rounded-2xl shadow-lg border-2 border-emerald-300 ring-4 ring-emerald-100 max-w-2xl mx-auto">
                            <span className="text-xs font-bold tracking-widest uppercase text-emerald-200 mb-1 flex items-center gap-1.5">
                              <GitFork className="w-4 h-4" /> BẢN ĐỒ TƯ DUY & PHÂN NHÁNH
                            </span>
                            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                              🌳 {getFormattedLessonTitle(customLessonName)}
                            </h1>
                            <span className="text-xs text-emerald-100 mt-1 font-medium">
                              Môn {subject} - Lớp {selectedGrade} • Chuẩn GDPT 2018
                            </span>
                          </div>
                          <div className="flex flex-wrap justify-center items-center gap-2 mt-4 text-xs font-semibold text-emerald-800">
                            <span className="bg-emerald-100/80 px-2.5 py-1 rounded-full border border-emerald-200">🌿 Khái niệm</span>
                            <span className="text-emerald-500">➔</span>
                            <span className="bg-teal-100/80 px-2.5 py-1 rounded-full border border-teal-200">⚡ Công thức</span>
                            <span className="text-emerald-500">➔</span>
                            <span className="bg-cyan-100/80 px-2.5 py-1 rounded-full border border-cyan-200">🎯 Dạng bài</span>
                            <span className="text-emerald-500">➔</span>
                            <span className="bg-amber-100/80 px-2.5 py-1 rounded-full border border-amber-200">⚠️ Bẫy sai lầm</span>
                          </div>
                        </div>
                      )}

                      {/* Content Renderer with Layout-specific typography */}
                      {layoutStyle === 'infographic' ? (
                        <div data-docx-2col-grid="true" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch text-slate-900 font-sans leading-relaxed">
                          
                          {/* COL 1: LEFT COLUMN (LÝ THUYẾT & ĐỊNH NGHĨA) */}
                          <div className="lg:col-span-6 bg-white border-2 border-blue-900 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs">
                            <div>
                              {/* Deep blue header banner */}
                              <div className="bg-[#1e40af] text-white p-5 text-center border-b-2 border-blue-900">
                                <div className="flex items-center justify-center gap-2 mb-1.5">
                                  <BookOpen className="w-5 h-5 text-sky-300" />
                                  <span className="text-[11px] font-bold uppercase tracking-widest text-sky-200">PHIẾU HỌC TẬP: LÝ THUYẾT</span>
                                </div>
                                <h2 className="text-sm sm:text-base font-black uppercase text-white leading-tight">
                                  {getFormattedLessonTitle(customLessonName)}
                                </h2>
                                <div className="text-[10px] text-sky-100 font-semibold mt-0.5">Chương trình {subject} {selectedGrade} (KNTT)</div>
                              </div>

                              {/* Student info */}
                              <div className="p-3 bg-slate-50 border-b border-slate-100 text-[11px] sm:text-xs flex justify-between font-semibold text-slate-700">
                                <span>Họ và tên: ................................................................</span>
                                <span>Lớp: ........................</span>
                              </div>

                              {/* Left Content prose rendering */}
                              <div className="p-5 prose prose-blue prose-sm max-w-none [&_h2]:bg-blue-50/80 [&_h2]:text-blue-950 [&_h2]:p-3 [&_h2]:rounded-xl [&_h2]:border-l-4 [&_h2]:border-blue-600 [&_h2]:text-[12px] [&_h2]:font-black [&_h2]:mt-5 [&_h2]:mb-3 [&_blockquote]:bg-amber-50/80 [&_blockquote]:border-l-4 [&_blockquote]:border-amber-400 [&_blockquote]:p-3.5 [&_blockquote]:rounded-r-xl [&_blockquote]:text-amber-950 [&_blockquote]:text-[11px] [&_blockquote]:font-semibold [&_blockquote]:not-italic [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_td]:border [&_td]:border-slate-300 leading-relaxed font-sans">
                                <MathView content={infographicSplit.left} deferTypeset={isLoading} />
                              </div>
                            </div>

                            {/* Decorative light bulb callout card at the bottom */}
                            <div className="p-4 m-5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                              <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 animate-pulse" />
                              <div>
                                <div className="text-[10px] font-black uppercase text-amber-800 tracking-wider">Góc ôn tập cốt lõi</div>
                                <div className="text-[11px] font-semibold text-amber-950 mt-0.5 leading-relaxed">
                                  Nắm chắc khái niệm và phân tích các ví dụ mẫu sẽ giúp thầy cô rèn luyện tư duy tự luận và tăng tốc độ làm trắc nghiệm của học sinh!
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* COL 2: RIGHT COLUMN (PHẦN BÀI TẬP THỰC HÀNH) */}
                          <div className="lg:col-span-6 bg-white border-2 border-blue-900 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs">
                            <div>
                              {/* Deep blue header banner */}
                              <div className="bg-[#1e40af] text-white p-5 text-center border-b-2 border-blue-900">
                                <div className="flex items-center justify-center gap-2 mb-1.5">
                                  <Edit3 className="w-5 h-5 text-sky-300" />
                                  <span className="text-[11px] font-bold uppercase tracking-widest text-sky-200">PHẦN BÀI TẬP THỰC HÀNH</span>
                                </div>
                                <h2 className="text-sm sm:text-base font-black uppercase text-white leading-tight">
                                  (Phần Dành Cho Học Sinh Luyện Tập)
                                </h2>
                                <div className="text-[10px] text-sky-100 font-semibold mt-0.5">Yêu cầu hoàn thành đầy đủ các phần bên dưới</div>
                              </div>

                              {/* Student info */}
                              <div className="p-3 bg-slate-50 border-b border-slate-100 text-[11px] sm:text-xs flex justify-between font-semibold text-slate-700">
                                <span>Họ và tên: ................................................................</span>
                                <span>Lớp: ........................</span>
                              </div>

                              {/* Right Content prose rendering */}
                              <div className="p-5 prose prose-indigo prose-sm max-w-none [&_h2]:bg-indigo-50/80 [&_h2]:text-indigo-950 [&_h2]:p-3 [&_h2]:rounded-xl [&_h2]:border-l-4 [&_h2]:border-indigo-600 [&_h2]:text-[12px] [&_h2]:font-black [&_h2]:mt-5 [&_h2]:mb-3 [&_blockquote]:bg-rose-50/80 [&_blockquote]:border-l-4 [&_blockquote]:border-rose-400 [&_blockquote]:p-3.5 [&_blockquote]:rounded-r-xl [&_blockquote]:text-rose-950 [&_blockquote]:text-[11px] [&_blockquote]:font-semibold [&_blockquote]:not-italic [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_td]:border [&_td]:border-slate-300 leading-relaxed font-sans">
                                <MathView content={infographicSplit.right} deferTypeset={isLoading} />
                              </div>
                            </div>

                            {/* Decorative footer ribbon */}
                            <div className="bg-[#1e40af] text-white p-4 text-center border-t-2 border-blue-900 mt-5 flex items-center justify-center gap-2">
                              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                              <span className="text-[10px] font-black uppercase tracking-wider text-sky-100">
                                Học tốt Toán! • "Kiến thức hôm nay là hành trang cho tương lai!"
                              </span>
                            </div>
                          </div>

                        </div>
                      ) : (
                        <div className={cn(
                          "prose max-w-none",
                          layoutStyle === 'a4_print' && "prose-slate font-serif [&_h1]:font-serif [&_h2]:font-serif [&_h3]:font-serif [&_table]:border-collapse [&_th]:border [&_th]:border-slate-800 [&_td]:border [&_td]:border-slate-800 leading-relaxed",
                          layoutStyle === 'poster' && "prose-blue [&_h2]:bg-gradient-to-r [&_h2]:from-slate-900 [&_h2]:to-indigo-900 [&_h2]:text-white [&_h2]:p-3.5 [&_h2]:rounded-xl [&_h2]:font-black [&_blockquote]:bg-blue-50/80 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-600 [&_blockquote]:p-4 [&_blockquote]:rounded-r-xl [&_blockquote]:shadow-2xs",
                          layoutStyle === 'mindmap' && "prose-emerald [&_h2]:bg-emerald-50 [&_h2]:text-emerald-950 [&_h2]:p-3.5 [&_h2]:rounded-xl [&_h2]:border-l-4 [&_h2]:border-emerald-600 [&_h2]:font-bold [&_blockquote]:bg-teal-50 [&_blockquote]:border-l-4 [&_blockquote]:border-teal-500 [&_blockquote]:p-4 [&_blockquote]:rounded-r-xl"
                        )}>
                          <ErrorBoundary>
                            <MathView content={mainDocContent} deferTypeset={isLoading} />
                          </ErrorBoundary>
                        </div>
                      )}

                        {/* Document Solution Section Accordion Toggle on Screen & Print/Export */}
                        {includeDetailedSolution && solutionDocContent && (
                          <div className="mt-8 pt-6 border-t border-slate-200">
                            <div className="no-print mb-3">
                              <button
                                type="button"
                                onClick={() => toggleSolution('doc-solution')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors cursor-pointer shadow-2xs"
                              >
                                <span>{isSolutionOpen('doc-solution') ? "🙈 Ẩn lời giải chi tiết" : "💡 Xem lời giải chi tiết"}</span>
                              </button>
                            </div>

                            {/* Khi mở trên màn hình hoặc khi In / Xuất Word (Bản dành cho Giáo viên) */}
                            <div className={cn("docx-page-break page-break", !isSolutionOpen('doc-solution') && "hidden print:block")} style={{ pageBreakBefore: 'always' }}></div>
                            <div 
                              className={cn(
                                "export-solution-block mt-2 p-5 rounded-xl bg-slate-50/80 border border-slate-200 not-prose",
                                !isSolutionOpen('doc-solution') && "hidden print:block"
                              )}
                            >
                              <div className="font-bold text-slate-900 mb-3 text-base flex items-center gap-1.5">
                                <span>💡 Đáp án & Hướng dẫn giải chi tiết:</span>
                              </div>
                              <ErrorBoundary>
                                <MathView content={solutionDocContent} deferTypeset={isLoading} preserveOriginalNumbering />
                              </ErrorBoundary>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  );
              }

                return (
                  <div className="h-full min-h-[500px] flex flex-col items-center justify-center text-slate-400 bg-white/50 rounded-xl border border-dashed border-slate-300 p-8">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-4 text-indigo-400">
                      <BookOpen className="w-8 h-8" />
                    </div>
                    <div className="text-lg font-bold text-slate-700">Phiếu học tập sẽ xuất hiện ở đây</div>
                    <div className="text-sm mt-1 text-slate-500 max-w-md text-center">
                      Chọn môn học, chủ đề và phong cách trình bày mong muốn (A4 Chuẩn in ấn hoặc Phiếu học tập dạng ảnh 2 cột) rồi nhấn "Tạo bản Word/In".
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 mt-4">
                      {LAYOUT_STYLE_OPTIONS.map(s => (
                        <span key={s.id} className="text-xs bg-white px-2.5 py-1 rounded-full border border-slate-200 text-slate-600 font-medium">
                          {s.shortTitle}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Teacher Exam Upload & Edit Modal */}
      {isUploadExamModalOpen && (
        <Suspense fallback={null}>
          <UploadTeacherExamModal
            isOpen={isUploadExamModalOpen}
            onClose={() => setIsUploadExamModalOpen(false)}
            defaultSubject={subject}
            defaultGrade={selectedGrade}
          />
        </Suspense>
      )}

      {/* Header Config Modal (Trường, GV, Năm học 2026-2027) */}
      {isHeaderModalOpen && (
        <Suspense fallback={null}>
          <HeaderConfigModal
            isOpen={isHeaderModalOpen}
            onClose={() => setIsHeaderModalOpen(false)}
            config={headerConfig}
            onSave={handleSaveHeaderConfig}
            title="Tùy chỉnh thông tin tiêu đề phiếu học tập (Trường, GV, Năm học 2026 - 2027...)"
          />
        </Suspense>
      )}

      {/* Question Edit Modal with integrated BBT & Graph visualizer */}
      {editingQuestion && (
        <Suspense fallback={null}>
          <QuestionEditModal
            isOpen={true}
            question={editingQuestion.question}
            questionNumber={editingQuestion.index + 1}
            subject={subject}
            grade={String(selectedGrade)}
            onClose={() => setEditingQuestion(null)}
            onSave={(updated) => {
              setWorksheetQuestions(prev => {
                const next = [...prev];
                next[editingQuestion.index] = { ...next[editingQuestion.index], ...updated };
                return next;
              });
              setEditingQuestion(null);
              showToast("Đã lưu cập nhật câu hỏi!");
            }}
          />
        </Suspense>
      )}

      {/* Student Exam View Modal Preview */}
      {previewRoomCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-5xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            <div className="p-3 px-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-emerald-400" />
                <span className="font-semibold text-sm sm:text-base">
                  Xem trước giao diện học sinh (Mã phòng: <span className="font-mono text-emerald-300">{previewRoomCode}</span>)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.open(`/?examId=${previewRoomCode}`, '_blank')}
                  className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-slate-200 flex items-center gap-1.5 transition-colors"
                  title="Mở trong tab mới"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở Tab Mới</span>
                </button>
                <button
                  onClick={() => setPreviewRoomCode(null)}
                  className="p-1.5 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
                  title="Đóng"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto bg-slate-100 p-2 sm:p-4">
              <Suspense fallback={<div className="p-8 text-center text-slate-500">Đang tải giao diện học sinh...</div>}>
                <StudentExamView examId={previewRoomCode} />
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {/* Worksheet AI Inspector Modal */}
      {showInspectorModal && (
        <Suspense fallback={null}>
          <WorksheetAiInspectorModal
            isOpen={showInspectorModal}
            onClose={() => setShowInspectorModal(false)}
            worksheetText={suggestion}
            selectedGrade={selectedGrade}
            selectedSubject={subject}
            selectedSemester={selectedSemester}
            selectedChapterName={getKnttCurriculum(subject, selectedGrade, selectedSemester)?.chapters.find(c => c.id === selectedChapterId)?.name || ""}
            selectedLessonName={customLessonName}
            configCounts={{
              numPartI,
              numPartII,
              numPartIII,
              numPartIV
            }}
            onApplyAutoFix={(fixedText: string) => {
              setSuggestion(fixedText);
              showToast("Đã tự động sửa lỗi và hoàn thiện phiếu học tập!");
              setTimeout(() => triggerGlobalMathRender(), 100);
            }}
            onRegenerateWorksheet={() => {
              setShowInspectorModal(false);
              handleGenerate();
            }}
          />
        </Suspense>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2 text-sm font-medium animate-in fade-in slide-in-from-bottom-2 no-print">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Full-Screen Classroom Presentation Mode (mirrors Exercise Solver) */}
      <ClassroomPresentationModal
        isOpen={isPresentationOpen}
        title={presentationTitle}
        slides={presentationSlides}
        initialSlideIndex={presentationInitialSlide}
        initialShowSolution={false}
        onClose={() => setIsPresentationOpen(false)}
      />
    </div>
  );
}

export default Worksheets;


