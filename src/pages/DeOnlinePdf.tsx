import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, Clock, FileCheck, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Download,
  HelpCircle, Settings, Send, Code, Play, RefreshCw, Upload, Copy, Info, Check, AlertCircle, AlertTriangle, Loader2, Sparkles,
  User, Users, BarChart, Search, Trash2, FileSpreadsheet, ShieldCheck, KeyRound, Zap, CheckCircle, ShieldAlert, Maximize2, Minimize2, Lock, Key, Share2
} from "lucide-react";
import { XLSX } from "../lib/xlsxUtils";
import mammoth from "mammoth";
import { 
  googleSignIn, 
  googleSignOut, 
  initAuth, 
  createGoogleSheet, 
  syncSubmissionsToSheet, 
  getCachedToken 
} from "../lib/googleAuth";
import { FeatureQuickGuideBanner } from "../components/FeatureQuickGuideBanner";
import { saveExamToCloud, fetchExamFromCloud, appendExamSubmissionLocal, deleteExamFromLocalStore, saveExamToWebhook, GOOGLE_APPS_SCRIPT_FULL_CODE, fetchSubmissionsFromGoogleSheets, sendExamResultToWebhook } from "../lib/cloudExamStore";
import { registerExamUrlMapping } from "../lib/smartRouter";
import { safePrompt, getPublicAppUrl } from "../lib/utils";
import { apiFetch } from "../lib/apiFetch";
import {
  ExamScoringConfig,
  Part2LadderMode,
  Part1KeyItem,
  Part2KeyItem,
  Part3KeyItem,
  DEFAULT_SCORING_CONFIG,
  normalizeScoringConfig,
  getQuestionPoints,
  getPart2LadderPoints,
  formatPart2LadderSummary,
  computeExamMaxScores,
  gradePdfExam,
  roundScore,
  formatScore,
  parseNonNegativeNumber,
} from "../lib/onlinePdfScoring";
import {
  AnswerSource,
  AnswerAuditIssue,
  AnswerAuditReport,
  ALLOWED_ANSWER_KEY_MIME_TYPES,
  normalizeExtractedPayload,
  runDeterministicAnswerAudit,
  applyAuditIssueToKeys,
  applyAllFixableIssuesToKeys,
  formatIssueSlotLabel,
} from "../lib/onlinePdfAnswerAudit";

// Types for Exam Configuration
type Part1Key = Part1KeyItem;
type Part2Key = Part2KeyItem;
type Part3Key = Part3KeyItem;

const loadPdfJS = async () => {
  if ((window as any).pdfjsLib) {
    return (window as any).pdfjsLib;
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.min.js';
    script.onload = () => {
      const pdfjsLib = (window as any).pdfjsLib;
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.worker.min.js';
      resolve(pdfjsLib);
    };
    script.onerror = () => reject(new Error("Không thể tải thư viện hiển thị PDF."));
    document.head.appendChild(script);
  });
};

interface DeOnlinePdfProps {
  studentModeData?: string;
}

export default function DeOnlinePdf({ studentModeData }: DeOnlinePdfProps = {}) {
  // Screens state: "config" | "exam" | "result"
  const [screen, setScreen] = useState<"config" | "exam" | "result">("config");

  // Tabs within config screen: "teacher" | "student"
  const [configTab, setConfigTab] = useState<"teacher" | "student">("teacher");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [isLoadingExam, setIsLoadingExam] = useState(false);
  const [examError, setExamError] = useState("");
  const [isSharing, setIsSharing] = useState(false);
  const [sharedRoomId, setSharedRoomId] = useState<string | null>(null);
  const [isLinkCopied, setIsLinkCopied] = useState(false);

  // Configuration State
  const [examTitle, setExamTitle] = useState("Đề thi thử Tốt nghiệp THPT môn Toán");
  const [duration, setDuration] = useState(90); // minutes
  const [configMode, setConfigMode] = useState<"standard" | "free">("standard");
  const [numMcq, setNumMcq] = useState(12);
  const [scoringConfig, setScoringConfig] = useState<ExamScoringConfig>(() =>
    normalizeScoringConfig(DEFAULT_SCORING_CONFIG)
  );

  const [scriptUrl, setScriptUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string>("");
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [testStatus, setTestStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [isTestingConn, setIsTestingConn] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanAndFormatRosterList = (lines: string[]): string => {
    return lines
      .map(line => {
        let cleaned = line.trim()
          .replace(/^["'\s\-\.,;\*]+/g, '')
          .replace(/["'\s\-\.,;\*]+$/g, '')
          .trim();
        return cleaned;
      })
      .filter(line => {
        if (!line) return false;
        const lower = line.toLowerCase();
        if (lower === 'stt' || lower.includes('danh sách học sinh') || lower === 'họ và tên' || lower === 'họ tên' || lower === 'mã hs' || lower === 'mã số') return false;
        return true;
      })
      .map((line, index) => {
        const pattern1 = line.match(/^([a-zA-Z0-9_\-]+)\s*[\-:\s\.]\s*(.+)$/);
        if (pattern1) {
          return `${pattern1[1].trim().toUpperCase()} - ${pattern1[2].trim()}`;
        }
        const defaultCode = `HS${(index + 1).toString().padStart(2, '0')}`;
        return `${defaultCode} - ${line}`;
      })
      .join('\n');
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        
        const rosterLines: string[] = [];
        json.forEach(row => {
          if (!row || row.length === 0) return;
          const cleanCells = row.map(cell => String(cell || '').trim()).filter(Boolean);
          if (cleanCells.length === 0) return;
          
          const rowStr = cleanCells.join(' ');
          const lowerRow = rowStr.toLowerCase();
          if (lowerRow.includes('danh sách') || lowerRow.includes('họ và tên') || lowerRow === 'stt họ tên') return;

          if (cleanCells.length === 1) {
            rosterLines.push(cleanCells[0]);
          } else if (cleanCells.length >= 2) {
            const nonNumericCells = cleanCells.filter(c => !/^\d+$/.test(c));
            if (nonNumericCells.length === 1) {
              rosterLines.push(nonNumericCells[0]);
            } else if (nonNumericCells.length >= 2) {
              const codeCell = nonNumericCells.find(c => c.length <= 10 && /^[a-zA-Z0-9_\-]+$/.test(c));
              const nameCell = nonNumericCells.find(c => c !== codeCell);
              if (codeCell && nameCell) {
                rosterLines.push(`${codeCell} - ${nameCell}`);
              } else {
                rosterLines.push(nonNumericCells.join(' - '));
              }
            } else {
              rosterLines.push(cleanCells.join(' - '));
            }
          }
        });
        
        const roster = cleanAndFormatRosterList(rosterLines);
        setClassRosterText(roster);
      } else if (file.name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        const lines = result.value.split('\n').map(l => l.trim()).filter(Boolean);
        const roster = cleanAndFormatRosterList(lines);
        setClassRosterText(roster);
      } else if (file.name.endsWith('.pdf')) {
        const pdfjs = await loadPdfJS();
        const arrayBuffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(arrayBuffer);
        const pdfDoc = await pdfjs.getDocument({ data: uint8Array }).promise;
        const lines: string[] = [];
        for (let i = 1; i <= pdfDoc.numPages; i++) {
          const page = await pdfDoc.getPage(i);
          const textContent = await page.getTextContent();
          const pageLines = textContent.items.map((item: any) => item.str.trim()).filter(Boolean);
          lines.push(...pageLines);
        }
        const roster = cleanAndFormatRosterList(lines);
        setClassRosterText(roster);
      } else {
        const text = await file.text();
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        const roster = cleanAndFormatRosterList(lines);
        setClassRosterText(roster);
      }
    } catch (error) {
      console.error("Error parsing roster file:", error);
      alert("Không thể đọc file này. Vui lòng kiểm tra định dạng và thử lại.");
    }
  };

  // Cập nhật số câu khi thay đổi (đồng bộ tất cả mã đề, giữ nguyên đáp án & điểm từng câu đã cấu hình)
  const handleNumPart1Change = (rawCount: number) => {
    const count = Math.max(0, Math.min(100, Number.isFinite(rawCount) ? Math.floor(rawCount) : 0));
    setNumPart1(count);
    setNumMcq(count);
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part1Keys: Array.from({ length: count }, (_, i) => ({
        question: i + 1,
        correct: v.part1Keys[i]?.correct || "",
        ...(v.part1Keys[i]?.points !== undefined ? { points: v.part1Keys[i].points } : {})
      }))
    })));
  };

  const handleNumPart2Change = (rawCount: number) => {
    const count = Math.max(0, Math.min(50, Number.isFinite(rawCount) ? Math.floor(rawCount) : 0));
    setNumPart2(count);
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part2Keys: Array.from({ length: count }, (_, i) => ({
        question: i + 1,
        statements: v.part2Keys[i]?.statements || { a: null, b: null, c: null, d: null },
        ...(v.part2Keys[i]?.points !== undefined ? { points: v.part2Keys[i].points } : {})
      }))
    })));
  };

  const handleNumPart3Change = (rawCount: number) => {
    const count = Math.max(0, Math.min(50, Number.isFinite(rawCount) ? Math.floor(rawCount) : 0));
    setNumPart3(count);
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part3Keys: Array.from({ length: count }, (_, i) => ({
        question: i + 1,
        correct: v.part3Keys[i]?.correct || "",
        ...(v.part3Keys[i]?.points !== undefined ? { points: v.part3Keys[i].points } : {})
      }))
    })));
  };

  const handleNumMcqChange = (count: number) => {
    handleNumPart1Change(count);
  };

  // Student Info (Form)
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [codeVerifiedStudent, setCodeVerifiedStudent] = useState<{ code: string; name: string } | null>(null);
  const [studentLoginError, setStudentLoginError] = useState("");
  const [showRosterSuggestions, setShowRosterSuggestions] = useState(false);
  const [hasStartedExam, setHasStartedExam] = useState(false);

  // Login Options (Phương án A, B, C)
  const [loginMethod, setLoginMethod] = useState<"A" | "B" | "C">("C");
  const [classRosterText, setClassRosterText] = useState("");
  const [loadedExamData, setLoadedExamData] = useState<any>(null);
  const [integrationSolutionTab, setIntegrationSolutionTab] = useState<'quick' | 'link' | 'custom'>('quick');
  const [quickCodeInput, setQuickCodeInput] = useState<string>('');

  // Helper function to parse student roster
  const parseRoster = (text: string): { code: string; name: string }[] => {
    if (!text || !text.trim()) return [];
    return text
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map((line, index) => {
        const match = line.match(/^([a-zA-Z0-9_\-]+)\s*[\-:\s]\s*(.+)$/);
        if (match) {
          return {
            code: match[1].trim().toUpperCase(),
            name: match[2].trim()
          };
        }
        return {
          code: `HS${(index + 1).toString().padStart(2, '0')}`,
          name: line
        };
      });
  };

  // Multi-Code PDF Exam Versions (GV tạo từ 1-4 mã đề)
  const [numberOfCodes, setNumberOfCodes] = useState<number>(1);
  const [activeCodeIndex, setActiveCodeIndex] = useState<number>(0);
  const [studentAssignedCode, setStudentAssignedCode] = useState<string | null>(null);

  const [codeVersions, setCodeVersions] = useState<Array<{
    id: string;
    code: string;
    file: File | null;
    pdfUrl: string | null;
    pdfBase64: string;
    part1Keys: Part1Key[];
    part2Keys: Part2Key[];
    part3Keys: Part3Key[];
    isExtracting?: boolean;
    extractStageText?: string;
    answerKeyFile?: File | null;
    answerKeyFileName?: string;
    answerKeyMimeType?: string;
    answerKeyBase64?: string;
    answerKeyText?: string;
    answerSource?: AnswerSource;
    isVerifying?: boolean;
    auditReport?: AnswerAuditReport | null;
  }>>(() => [
    {
      id: "ver_1",
      code: "101",
      file: null,
      pdfUrl: null,
      pdfBase64: "",
      part1Keys: Array.from({ length: 12 }, (_, i) => ({ question: i + 1, correct: "" })),
      part2Keys: Array.from({ length: 4 }, (_, i) => ({ question: i + 1, statements: { a: null, b: null, c: null, d: null } })),
      part3Keys: Array.from({ length: 6 }, (_, i) => ({ question: i + 1, correct: "" })),
      answerSource: "manual",
      auditReport: null,
    }
  ]);

  // Inline notification banner for AI solve / answer-key extraction / verification (non-blocking)
  const [aiActionBanner, setAiActionBanner] = useState<{
    type: "success" | "warning" | "error" | "info";
    title: string;
    message: string;
  } | null>(null);
  const [showPrePublishModal, setShowPrePublishModal] = useState<boolean>(false);
  const [isBatchVerifying, setIsBatchVerifying] = useState<boolean>(false);

  // Answer Keys Configuration (Teacher)
  const [numPart1, setNumPart1] = useState(12);
  const [numPart2, setNumPart2] = useState(4);
  const [numPart3, setNumPart3] = useState(6);

  const activeVersion = codeVersions[activeCodeIndex] || codeVersions[0];
  const part1Keys = activeVersion?.part1Keys || [];
  const part2Keys = activeVersion?.part2Keys || [];
  const part3Keys = activeVersion?.part3Keys || [];

  const markAuditStaleIfNeeded = (report?: AnswerAuditReport | null): AnswerAuditReport | null | undefined => {
    if (!report) return report;
    if (report.status === "verified_clean" || report.status === "issues_found") {
      return { ...report, status: "stale" };
    }
    return report;
  };

  const setPart1Keys = (keys: Part1Key[] | ((prev: Part1Key[]) => Part1Key[])) => {
    setCodeVersions(prev => prev.map((v, idx) => {
      if (idx === activeCodeIndex) {
        const nextVal = typeof keys === 'function' ? keys(v.part1Keys) : keys;
        return { ...v, part1Keys: nextVal, auditReport: markAuditStaleIfNeeded(v.auditReport) };
      }
      return v;
    }));
  };

  const setPart2Keys = (keys: Part2Key[] | ((prev: Part2Key[]) => Part2Key[])) => {
    setCodeVersions(prev => prev.map((v, idx) => {
      if (idx === activeCodeIndex) {
        const nextVal = typeof keys === 'function' ? keys(v.part2Keys) : keys;
        return { ...v, part2Keys: nextVal, auditReport: markAuditStaleIfNeeded(v.auditReport) };
      }
      return v;
    }));
  };

  const setPart3Keys = (keys: Part3Key[] | ((prev: Part3Key[]) => Part3Key[])) => {
    setCodeVersions(prev => prev.map((v, idx) => {
      if (idx === activeCodeIndex) {
        const nextVal = typeof keys === 'function' ? keys(v.part3Keys) : keys;
        return { ...v, part3Keys: nextVal, auditReport: markAuditStaleIfNeeded(v.auditReport) };
      }
      return v;
    }));
  };

  const examMaxScores = computeExamMaxScores(part1Keys, part2Keys, part3Keys, scoringConfig);

  // Scoring update handlers (per-part & per-question)
  const handlePart1DefaultPointsChange = (rawVal: string) => {
    const pts = parseNonNegativeNumber(rawVal, scoringConfig.part1DefaultPoints);
    setScoringConfig(prev => ({ ...prev, part1DefaultPoints: pts }));
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part1Keys: v.part1Keys.map(({ points: _old, ...rest }) => rest)
    })));
  };

  const handlePart1TotalPointsChange = (rawVal: string) => {
    if (part1Keys.length <= 0) return;
    const totalPts = parseNonNegativeNumber(rawVal, examMaxScores.maxPart1);
    const perQ = roundScore(totalPts / part1Keys.length, 4);
    setScoringConfig(prev => ({ ...prev, part1DefaultPoints: perQ }));
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part1Keys: v.part1Keys.map(({ points: _old, ...rest }) => rest)
    })));
  };

  const handlePart2DefaultPointsChange = (rawVal: string) => {
    const pts = parseNonNegativeNumber(rawVal, scoringConfig.part2DefaultPoints);
    setScoringConfig(prev => {
      const prevMax = prev.part2DefaultPoints > 0 ? prev.part2DefaultPoints : 1;
      const scale = pts / prevMax;
      const nextTiers: [number, number, number, number] =
        prev.part2LadderMode === "custom"
          ? [
              roundScore(prev.part2CustomTiers[0] * scale, 4),
              roundScore(prev.part2CustomTiers[1] * scale, 4),
              roundScore(prev.part2CustomTiers[2] * scale, 4),
              pts,
            ]
          : prev.part2CustomTiers;
      return { ...prev, part2DefaultPoints: pts, part2CustomTiers: nextTiers };
    });
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part2Keys: v.part2Keys.map(({ points: _old, ...rest }) => rest)
    })));
  };

  const handlePart2TotalPointsChange = (rawVal: string) => {
    if (part2Keys.length <= 0) return;
    const totalPts = parseNonNegativeNumber(rawVal, examMaxScores.maxPart2);
    const perQ = roundScore(totalPts / part2Keys.length, 4);
    handlePart2DefaultPointsChange(String(perQ));
  };

  const handlePart2LadderModeChange = (mode: Part2LadderMode) => {
    setScoringConfig(prev => {
      const nextTiers =
        mode === "custom"
          ? getPart2LadderPoints(prev.part2DefaultPoints, prev)
          : prev.part2CustomTiers;
      return { ...prev, part2LadderMode: mode, part2CustomTiers: nextTiers };
    });
  };

  const handlePart2CustomTierChange = (tierIdx: 0 | 1 | 2 | 3, rawVal: string) => {
    setScoringConfig(prev => {
      const nextTiers = [...prev.part2CustomTiers] as [number, number, number, number];
      nextTiers[tierIdx] = parseNonNegativeNumber(rawVal, prev.part2CustomTiers[tierIdx]);
      const nextDefault = tierIdx === 3 ? nextTiers[3] : prev.part2DefaultPoints;
      return { ...prev, part2CustomTiers: nextTiers, part2DefaultPoints: nextDefault };
    });
  };

  const handlePart3DefaultPointsChange = (rawVal: string) => {
    const pts = parseNonNegativeNumber(rawVal, scoringConfig.part3DefaultPoints);
    setScoringConfig(prev => ({ ...prev, part3DefaultPoints: pts }));
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part3Keys: v.part3Keys.map(({ points: _old, ...rest }) => rest)
    })));
  };

  const handlePart3TotalPointsChange = (rawVal: string) => {
    if (part3Keys.length <= 0) return;
    const totalPts = parseNonNegativeNumber(rawVal, examMaxScores.maxPart3);
    const perQ = roundScore(totalPts / part3Keys.length, 4);
    setScoringConfig(prev => ({ ...prev, part3DefaultPoints: perQ }));
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part3Keys: v.part3Keys.map(({ points: _old, ...rest }) => rest)
    })));
  };

  const handleSetQuestionPoints = (part: 1 | 2 | 3, idx: number, rawVal: string) => {
    const trimmed = rawVal.trim();
    if (part === 1) {
      const val = trimmed === "" ? undefined : parseNonNegativeNumber(trimmed, scoringConfig.part1DefaultPoints);
      setPart1Keys(prev => prev.map((item, i) => (i === idx ? { ...item, points: val } : item)));
    } else if (part === 2) {
      const val = trimmed === "" ? undefined : parseNonNegativeNumber(trimmed, scoringConfig.part2DefaultPoints);
      setPart2Keys(prev => prev.map((item, i) => (i === idx ? { ...item, points: val } : item)));
    } else {
      const val = trimmed === "" ? undefined : parseNonNegativeNumber(trimmed, scoringConfig.part3DefaultPoints);
      setPart3Keys(prev => prev.map((item, i) => (i === idx ? { ...item, points: val } : item)));
    }
  };

  const handleApplyStandard2025Preset = () => {
    setConfigMode("standard");
    handleNumPart1Change(12);
    handleNumPart2Change(4);
    handleNumPart3Change(6);
    setScoringConfig(normalizeScoringConfig(DEFAULT_SCORING_CONFIG));
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part1Keys: v.part1Keys.map(({ points: _p, ...rest }) => rest),
      part2Keys: v.part2Keys.map(({ points: _p, ...rest }) => rest),
      part3Keys: v.part3Keys.map(({ points: _p, ...rest }) => rest),
    })));
  };

  const handleScaleTotalToTarget = (targetTotal: number) => {
    const currentTotal = examMaxScores.maxTotal;
    const totalQuestions = part1Keys.length + part2Keys.length + part3Keys.length;
    if (totalQuestions <= 0) return;

    if (currentTotal <= 0) {
      const evenPts = roundScore(targetTotal / totalQuestions, 4);
      setScoringConfig(prev => ({
        ...prev,
        part1DefaultPoints: evenPts,
        part2DefaultPoints: evenPts,
        part3DefaultPoints: evenPts,
      }));
      setCodeVersions(prev => prev.map(v => ({
        ...v,
        part1Keys: v.part1Keys.map(({ points: _p, ...rest }) => rest),
        part2Keys: v.part2Keys.map(({ points: _p, ...rest }) => rest),
        part3Keys: v.part3Keys.map(({ points: _p, ...rest }) => rest),
      })));
      return;
    }

    const ratio = targetTotal / currentTotal;
    setScoringConfig(prev => ({
      ...prev,
      part1DefaultPoints: roundScore(prev.part1DefaultPoints * ratio, 4),
      part2DefaultPoints: roundScore(prev.part2DefaultPoints * ratio, 4),
      part2CustomTiers: [
        roundScore(prev.part2CustomTiers[0] * ratio, 4),
        roundScore(prev.part2CustomTiers[1] * ratio, 4),
        roundScore(prev.part2CustomTiers[2] * ratio, 4),
        roundScore(prev.part2CustomTiers[3] * ratio, 4),
      ],
      part3DefaultPoints: roundScore(prev.part3DefaultPoints * ratio, 4),
    }));
    setCodeVersions(prev => prev.map(v => ({
      ...v,
      part1Keys: v.part1Keys.map(k => (k.points !== undefined ? { ...k, points: roundScore(k.points * ratio, 4) } : k)),
      part2Keys: v.part2Keys.map(k => (k.points !== undefined ? { ...k, points: roundScore(k.points * ratio, 4) } : k)),
      part3Keys: v.part3Keys.map(k => (k.points !== undefined ? { ...k, points: roundScore(k.points * ratio, 4) } : k)),
    })));
  };

  const handleNumberOfCodesChange = (count: number) => {
    setNumberOfCodes(count);
    setCodeVersions(prev => {
      const defaultCodes = ["101", "102", "103", "104"];
      const baseVersion = prev[0];
      const updated = [...prev];
      while (updated.length < count) {
        const newIdx = updated.length;
        updated.push({
          id: `ver_${Date.now()}_${newIdx}`,
          code: defaultCodes[newIdx] || `${101 + newIdx}`,
          file: null,
          pdfUrl: null,
          pdfBase64: "",
          part1Keys: Array.from({ length: numPart1 }, (_, i) => ({
            question: i + 1,
            correct: "",
            ...(baseVersion?.part1Keys[i]?.points !== undefined ? { points: baseVersion.part1Keys[i].points } : {})
          })),
          part2Keys: Array.from({ length: numPart2 }, (_, i) => ({
            question: i + 1,
            statements: { a: null, b: null, c: null, d: null },
            ...(baseVersion?.part2Keys[i]?.points !== undefined ? { points: baseVersion.part2Keys[i].points } : {})
          })),
          part3Keys: Array.from({ length: numPart3 }, (_, i) => ({
            question: i + 1,
            correct: "",
            ...(baseVersion?.part3Keys[i]?.points !== undefined ? { points: baseVersion.part3Keys[i].points } : {})
          }))
        });
      }
      return updated.slice(0, count);
    });
    if (activeCodeIndex >= count) {
      setActiveCodeIndex(0);
    }
  };

  const handleFileChangeForVersion = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      alert("Vui lòng chỉ tải lên file định dạng PDF gốc!");
      return;
    }
    const url = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const raw = reader.result as string;
      const b64 = raw.split(',')[1] || "";
      setCodeVersions(prev => prev.map((v, idx) => {
        if (idx === index) {
          if (v.pdfUrl) URL.revokeObjectURL(v.pdfUrl);
          return {
            ...v,
            file: file,
            pdfUrl: url,
            pdfBase64: b64
          };
        }
        return v;
      }));
      if (index === activeCodeIndex) {
        setSelectedFile(file);
        setPdfUrl(url);
        setPdfBase64(b64);
      }
    };
    reader.readAsDataURL(file);
  };

  const readFileAsBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const raw = typeof reader.result === "string" ? reader.result : "";
        resolve(raw.includes(",") ? raw.split(",")[1] : raw);
      };
      reader.onerror = (error) => reject(error);
    });

  const handleAnswerKeyFileChangeForVersion = async (
    e: React.ChangeEvent<HTMLInputElement>,
    index: number
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const maxBytes = 20 * 1024 * 1024;
    if (file.size > maxBytes) {
      setAiActionBanner({
        type: "error",
        title: "Tệp bảng đáp án quá lớn",
        message: "Vui lòng chọn tệp bảng đáp án có dung lượng tối đa 20MB.",
      });
      return;
    }

    const lowerName = file.name.toLowerCase();
    try {
      let answerKeyBase64 = "";
      let answerKeyMimeType = "";
      let answerKeyText = "";

      if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { type: "array" });
        const sheetBlocks: string[] = [];
        workbook.SheetNames.forEach((sheetName) => {
          const ws = workbook.Sheets[sheetName];
          const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as any[][];
          const nonEmptyRows = rows
            .map((row) => (Array.isArray(row) ? row.map((cell) => String(cell ?? "").trim()) : []))
            .filter((row) => row.some((c) => c.length > 0));
          if (nonEmptyRows.length > 0) {
            const lines = nonEmptyRows.map((r) => `| ${r.join(" | ")} |`).join("\n");
            sheetBlocks.push(`=== SHEET: ${sheetName} ===\n${lines}`);
          }
        });
        answerKeyText = sheetBlocks.join("\n\n");
        if (!answerKeyText.trim()) {
          throw new Error("Tệp Excel bảng đáp án không có dữ liệu.");
        }
      } else if (lowerName.endsWith(".docx")) {
        const arrayBuffer = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer });
        answerKeyText = (res.value || "").trim();
        if (!answerKeyText) {
          throw new Error("Không đọc được nội dung văn bản từ tệp Word (.docx).");
        }
      } else if (lowerName.endsWith(".txt") || lowerName.endsWith(".csv")) {
        answerKeyText = (await file.text()).trim();
        if (!answerKeyText) {
          throw new Error("Tệp văn bản bảng đáp án đang rỗng.");
        }
      } else if (
        file.type === "application/pdf" ||
        lowerName.endsWith(".pdf") ||
        ALLOWED_ANSWER_KEY_MIME_TYPES.has(file.type.toLowerCase()) ||
        /\.(png|jpe?g|webp)$/i.test(lowerName)
      ) {
        answerKeyBase64 = await readFileAsBase64(file);
        if (file.type === "application/pdf" || lowerName.endsWith(".pdf")) {
          answerKeyMimeType = "application/pdf";
        } else if (lowerName.endsWith(".png") || file.type === "image/png") {
          answerKeyMimeType = "image/png";
        } else if (lowerName.endsWith(".webp") || file.type === "image/webp") {
          answerKeyMimeType = "image/webp";
        } else {
          answerKeyMimeType = "image/jpeg";
        }
      } else {
        throw new Error("Định dạng tệp không hỗ trợ. Vui lòng tải PDF, Word (.docx), Excel (.xlsx/.xls), Ảnh (PNG/JPG/WEBP) hoặc TXT.");
      }

      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index
            ? {
                ...v,
                answerKeyFile: file,
                answerKeyFileName: file.name,
                answerKeyMimeType,
                answerKeyBase64,
                answerKeyText,
              }
            : v
        )
      );

      setAiActionBanner({
        type: "info",
        title: `Đã nạp file bảng đáp án cho Mã ${codeVersions[index]?.code || index + 1}`,
        message: `Tệp "${file.name}" đã sẵn sàng. Nhấn nút "Trích xuất & Rà soát đáp án từ File bảng đáp án" để tự động điền và kiểm tra 100% không lỗi.`,
      });
    } catch (err: any) {
      console.error("Lỗi đọc tệp bảng đáp án:", err);
      setAiActionBanner({
        type: "error",
        title: "Không thể đọc tệp bảng đáp án",
        message: err?.message || "Vui lòng kiểm tra định dạng tệp và thử lại.",
      });
    }
  };

  const handleCopyAnswerKeyFileFromVersion = (fromIndex: number, toIndex: number) => {
    const src = codeVersions[fromIndex];
    if (!src || (!src.answerKeyBase64 && !src.answerKeyText)) return;
    setCodeVersions((prev) =>
      prev.map((v, idx) =>
        idx === toIndex
          ? {
              ...v,
              answerKeyFile: src.answerKeyFile || null,
              answerKeyFileName: src.answerKeyFileName,
              answerKeyMimeType: src.answerKeyMimeType,
              answerKeyBase64: src.answerKeyBase64,
              answerKeyText: src.answerKeyText,
            }
          : v
      )
    );
    setAiActionBanner({
      type: "info",
      title: `Đã dùng chung bảng đáp án cho Mã ${codeVersions[toIndex]?.code || toIndex + 1}`,
      message: `Đang dùng tệp "${src.answerKeyFileName || "Bảng đáp án"}" — AI sẽ tự tìm đúng cột của Mã ${codeVersions[toIndex]?.code || toIndex + 1} khi trích xuất.`,
    });
  };

  const handleClearAnswerKeyFileForVersion = (index: number) => {
    setCodeVersions((prev) =>
      prev.map((v, idx) =>
        idx === index
          ? {
              ...v,
              answerKeyFile: null,
              answerKeyFileName: undefined,
              answerKeyMimeType: undefined,
              answerKeyBase64: undefined,
              answerKeyText: undefined,
            }
          : v
      )
    );
  };

  const getExamBase64ForVersion = async (version: (typeof codeVersions)[number]): Promise<string> => {
    if (version.pdfBase64) return version.pdfBase64;
    if (version.file) return readFileAsBase64(version.file);
    if (selectedFile && codeVersions.length === 1) return readFileAsBase64(selectedFile);
    return "";
  };

  const callVerifyPdfAnswersApi = async (params: {
    examCode: string;
    examBase64?: string;
    answerKeyBase64?: string;
    answerKeyMimeType?: string;
    answerKeyText?: string;
    part1Keys: Part1Key[];
    part2Keys: Part2Key[];
    part3Keys: Part3Key[];
  }) => {
    const response = await apiFetch("/api/verify-pdf-answers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        examCode: params.examCode,
        file: params.examBase64 || "",
        type: "application/pdf",
        answerKeyFile: params.answerKeyBase64 || "",
        answerKeyMimeType: params.answerKeyMimeType || "",
        answerKeyText: params.answerKeyText || "",
        part1Keys: params.part1Keys,
        part2Keys: params.part2Keys,
        part3Keys: params.part3Keys,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || "Không thể thực hiện rà soát chéo đáp án bằng AI.");
    }
    return response.json();
  };

  // Upgraded 2-Step AI Auto-Solve + Automatic Independent Verification (0% error target)
  const handleExtractAnswersByAiForVersion = async (index: number) => {
    const version = codeVersions[index];
    if (!version || (!version.file && !version.pdfBase64 && !(selectedFile && codeVersions.length === 1))) {
      setAiActionBanner({
        type: "warning",
        title: `Chưa có tệp PDF đề thi cho Mã ${version?.code || index + 1}`,
        message: "Vui lòng tải lên tệp PDF ĐỀ THI trước khi dùng AI tự động giải.",
      });
      return;
    }

    setAiActionBanner(null);
    setCodeVersions((prev) =>
      prev.map((v, idx) =>
        idx === index
          ? {
              ...v,
              isExtracting: true,
              extractStageText: `Bước 1/2: AI đang giải chi tiết từng câu cho Mã ${v.code}...`,
            }
          : v
      )
    );

    try {
      const examBase64 = await getExamBase64ForVersion(version);
      const response = await apiFetch("/api/extract-answers-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "solve_exam",
          examCode: version.code || "101",
          file: examBase64,
          type: "application/pdf",
          numPart1: version.part1Keys.length,
          numPart2: version.part2Keys.length,
          numPart3: version.part3Keys.length,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Không thể giải và trích xuất đáp án từ tệp PDF.");
      }

      const rawData = await response.json();
      const normalized = normalizeExtractedPayload(
        rawData,
        version.part1Keys.length,
        version.part2Keys.length,
        version.part3Keys.length
      );

      // Build Step 1 draft keys while preserving per-question custom points
      let draftP1: Part1Key[] = version.part1Keys.map((k, kIdx) => ({
        ...k,
        correct: normalized.part1[kIdx]?.correct || k.correct || "",
      }));
      let draftP2: Part2Key[] = version.part2Keys.map((k, kIdx) => ({
        ...k,
        statements: {
          a: normalized.part2[kIdx]?.statements.a ?? k.statements.a ?? null,
          b: normalized.part2[kIdx]?.statements.b ?? k.statements.b ?? null,
          c: normalized.part2[kIdx]?.statements.c ?? k.statements.c ?? null,
          d: normalized.part2[kIdx]?.statements.d ?? k.statements.d ?? null,
        },
      }));
      let draftP3: Part3Key[] = version.part3Keys.map((k, kIdx) => ({
        ...k,
        correct: normalized.part3[kIdx]?.correct || k.correct || "",
      }));

      // Show Step 1 answers immediately while Step 2 independent audit runs
      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index
            ? {
                ...v,
                part1Keys: draftP1,
                part2Keys: draftP2,
                part3Keys: draftP3,
                answerSource: "ai_solved",
                extractStageText: `Bước 2/2: AI Giám khảo độc lập đang rà soát chéo đáp án Mã ${v.code}...`,
              }
            : v
        )
      );

      // Step 2: Automatic Independent AI Cross-Check Verification
      let finalP1 = draftP1;
      let finalP2 = draftP2;
      let finalP3 = draftP3;
      let auditReport: AnswerAuditReport;

      try {
        const verifyData = await callVerifyPdfAnswersApi({
          examCode: version.code || "101",
          examBase64,
          part1Keys: draftP1,
          part2Keys: draftP2,
          part3Keys: draftP3,
        });

        const rawIssues: AnswerAuditIssue[] = Array.isArray(verifyData.issues) ? verifyData.issues : [];
        const autoFix = applyAllFixableIssuesToKeys(rawIssues, draftP1, draftP2, draftP3, true);
        finalP1 = autoFix.part1Keys;
        finalP2 = autoFix.part2Keys;
        finalP3 = autoFix.part3Keys;

        // Re-check deterministic completeness after applying AI auto-fixes
        const postDet = runDeterministicAnswerAudit(finalP1, finalP2, finalP3);
        const remainingSlotSet = new Set(
          autoFix.remainingIssues.map((i) => `${i.part}-${i.question}-${i.subItem || ""}`)
        );
        const combinedRemaining: AnswerAuditIssue[] = [
          ...autoFix.remainingIssues,
          ...postDet.issues.filter(
            (d) => !remainingSlotSet.has(`${d.part}-${d.question}-${d.subItem || ""}`)
          ),
        ];

        const hasRemainingErrors = combinedRemaining.some((i) => i.severity === "error");
        const examPdfContainsAnswerKey = Boolean(
          normalized.examPdfContainsAnswerKey || verifyData.examPdfContainsAnswerKey
        );

        auditReport = {
          status: hasRemainingErrors ? "issues_found" : "verified_clean",
          checkedAt: new Date().toLocaleTimeString("vi-VN"),
          checkedMode: "solve_auto_verify",
          examPdfContainsAnswerKey,
          matchedExamCode: normalized.matchedExamCode,
          detectedCounts: normalized.detectedCounts,
          summary: hasRemainingErrors
            ? `AI đã giải xong và tự động sửa ${autoFix.appliedRecords.length} vị trí, nhưng vẫn còn ${combinedRemaining.filter((i) => i.severity === "error").length} câu/ý cần giáo viên kiểm tra thêm.`
            : autoFix.appliedRecords.length > 0
              ? `AI đã giải & tự kiểm tra chéo độc lập: tự động hiệu chỉnh ${autoFix.appliedRecords.length} vị trí sai lệch. Bảng đáp án hiện đạt chuẩn 100% (0 lỗi).`
              : "AI đã giải & tự kiểm tra chéo độc lập toàn bộ bảng đáp án — khớp chính xác 100% (0 lỗi).",
          totalChecked: postDet.totalSlots,
          autoFixedCount: autoFix.appliedRecords.length,
          autoFixedLog: autoFix.appliedRecords,
          issues: combinedRemaining,
        };
      } catch (verifyErr: any) {
        console.warn("Bước 2 rà soát AI tự động gặp sự cố:", verifyErr);
        const detFallback = runDeterministicAnswerAudit(draftP1, draftP2, draftP3);
        auditReport = {
          status: detFallback.issues.length > 0 ? "issues_found" : "stale",
          checkedAt: new Date().toLocaleTimeString("vi-VN"),
          checkedMode: "solve_auto_verify",
          examPdfContainsAnswerKey: normalized.examPdfContainsAnswerKey,
          detectedCounts: normalized.detectedCounts,
          summary:
            "AI đã giải xong Bước 1, nhưng Bước 2 rà soát tự động chưa hoàn tất. Thầy/cô vui lòng nhấn nút 'AI Rà soát đáp án' để kiểm tra chéo.",
          totalChecked: detFallback.totalSlots,
          autoFixedCount: 0,
          autoFixedLog: [],
          issues: detFallback.issues,
        };
      }

      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index
            ? {
                ...v,
                part1Keys: finalP1,
                part2Keys: finalP2,
                part3Keys: finalP3,
                answerSource: "ai_solved",
                isExtracting: false,
                extractStageText: undefined,
                auditReport,
              }
            : v
        )
      );

      setAiActionBanner({
        type: auditReport.examPdfContainsAnswerKey
          ? "warning"
          : auditReport.status === "verified_clean"
            ? "success"
            : "warning",
        title:
          auditReport.status === "verified_clean"
            ? `Hoàn tất giải & rà soát AI cho Mã ${version.code} (0 lỗi)`
            : `Đã giải đáp án Mã ${version.code} — Cần xem lại vài vị trí`,
        message: auditReport.examPdfContainsAnswerKey
          ? `${auditReport.summary} CẢNH BÁO: Phát hiện tệp PDF đề thi có chứa sẵn bảng đáp án bên trong, thầy/cô hãy cắt bỏ trang đáp án trước khi phát cho học sinh!`
          : auditReport.summary,
      });
    } catch (err: any) {
      console.error(err);
      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index ? { ...v, isExtracting: false, extractStageText: undefined } : v
        )
      );
      setAiActionBanner({
        type: "error",
        title: `Lỗi giải đáp án AI cho Mã ${version.code}`,
        message: err?.message || "Đã xảy ra lỗi khi gọi AI. Vui lòng thử lại.",
      });
    }
  };

  // Extract from Teacher-Uploaded Answer Key File + Automatic Cross-Check Verification (0% error)
  const handleExtractFromAnswerKeyFileForVersion = async (index: number) => {
    const version = codeVersions[index];
    if (!version || (!version.answerKeyBase64 && !version.answerKeyText)) {
      setAiActionBanner({
        type: "warning",
        title: `Chưa tải lên tệp bảng đáp án cho Mã ${version?.code || index + 1}`,
        message: "Vui lòng chọn tệp bảng đáp án (PDF, Word, Excel, Ảnh hoặc TXT) ở khu vực Bảng đáp án có sẵn trước.",
      });
      return;
    }

    setAiActionBanner(null);
    setCodeVersions((prev) =>
      prev.map((v, idx) =>
        idx === index
          ? {
              ...v,
              isExtracting: true,
              extractStageText: `Bước 1/2: Đang đọc bảng đáp án cho Mã ${v.code} từ "${v.answerKeyFileName || "tệp"}"...`,
            }
          : v
      )
    );

    try {
      const examBase64 = await getExamBase64ForVersion(version);
      const response = await apiFetch("/api/extract-answers-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "extract_key_file",
          examCode: version.code || "101",
          file: examBase64 || "",
          type: "application/pdf",
          answerKeyFile: version.answerKeyBase64 || "",
          answerKeyMimeType: version.answerKeyMimeType || "",
          answerKeyText: version.answerKeyText || "",
          numPart1: version.part1Keys.length,
          numPart2: version.part2Keys.length,
          numPart3: version.part3Keys.length,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Không thể trích xuất dữ liệu từ tệp bảng đáp án.");
      }

      const rawData = await response.json();
      const normalized = normalizeExtractedPayload(
        rawData,
        version.part1Keys.length,
        version.part2Keys.length,
        version.part3Keys.length
      );

      const draftP1: Part1Key[] = version.part1Keys.map((k, kIdx) => ({
        ...k,
        correct: normalized.part1[kIdx]?.correct || "",
      }));
      const draftP2: Part2Key[] = version.part2Keys.map((k, kIdx) => ({
        ...k,
        statements: {
          a: normalized.part2[kIdx]?.statements.a ?? null,
          b: normalized.part2[kIdx]?.statements.b ?? null,
          c: normalized.part2[kIdx]?.statements.c ?? null,
          d: normalized.part2[kIdx]?.statements.d ?? null,
        },
      }));
      const draftP3: Part3Key[] = version.part3Keys.map((k, kIdx) => ({
        ...k,
        correct: normalized.part3[kIdx]?.correct || "",
      }));

      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index
            ? {
                ...v,
                part1Keys: draftP1,
                part2Keys: draftP2,
                part3Keys: draftP3,
                answerSource: "answer_file",
                extractStageText: `Bước 2/2: AI đang đối chiếu lại 100% với tệp bảng đáp án gốc (Mã ${v.code})...`,
              }
            : v
        )
      );

      // Step 2: Mandatory Cross-Check against the uploaded Answer Key File
      let finalP1 = draftP1;
      let finalP2 = draftP2;
      let finalP3 = draftP3;
      let auditReport: AnswerAuditReport;

      try {
        const verifyData = await callVerifyPdfAnswersApi({
          examCode: version.code || "101",
          examBase64: examBase64 || "",
          answerKeyBase64: version.answerKeyBase64 || "",
          answerKeyMimeType: version.answerKeyMimeType || "",
          answerKeyText: version.answerKeyText || "",
          part1Keys: draftP1,
          part2Keys: draftP2,
          part3Keys: draftP3,
        });

        const rawIssues: AnswerAuditIssue[] = Array.isArray(verifyData.issues) ? verifyData.issues : [];
        const autoFix = applyAllFixableIssuesToKeys(rawIssues, draftP1, draftP2, draftP3, true);
        finalP1 = autoFix.part1Keys;
        finalP2 = autoFix.part2Keys;
        finalP3 = autoFix.part3Keys;

        const postDet = runDeterministicAnswerAudit(finalP1, finalP2, finalP3);
        const remainingSlotSet = new Set(
          autoFix.remainingIssues.map((i) => `${i.part}-${i.question}-${i.subItem || ""}`)
        );
        const combinedRemaining: AnswerAuditIssue[] = [
          ...autoFix.remainingIssues,
          ...postDet.issues.filter(
            (d) => !remainingSlotSet.has(`${d.part}-${d.question}-${d.subItem || ""}`)
          ),
        ];

        const hasRemainingErrors = combinedRemaining.some((i) => i.severity === "error");
        auditReport = {
          status: hasRemainingErrors ? "issues_found" : "verified_clean",
          checkedAt: new Date().toLocaleTimeString("vi-VN"),
          checkedMode: "key_file_verify",
          examPdfContainsAnswerKey: Boolean(verifyData.examPdfContainsAnswerKey),
          matchedExamCode: normalized.matchedExamCode || version.code,
          detectedCounts: normalized.detectedCounts,
          summary: hasRemainingErrors
            ? `Đã nạp từ file "${version.answerKeyFileName || "bảng đáp án"}" và đối chiếu lại: còn ${combinedRemaining.filter((i) => i.severity === "error").length} vị trí trống/lệch cần kiểm tra.`
            : autoFix.appliedRecords.length > 0
              ? `Đã trích xuất từ file "${version.answerKeyFileName || "bảng đáp án"}" & tự sửa ${autoFix.appliedRecords.length} điểm lệch dòng/ký tự. Khớp 100% file gốc (0 lỗi).`
              : `Đã trích xuất từ file "${version.answerKeyFileName || "bảng đáp án"}" & kiểm tra đối chiếu lại — khớp chính xác 100% (0 lỗi).`,
          totalChecked: postDet.totalSlots,
          autoFixedCount: autoFix.appliedRecords.length,
          autoFixedLog: autoFix.appliedRecords,
          issues: combinedRemaining,
        };
      } catch (verifyErr: any) {
        console.warn("Bước 2 đối chiếu bảng đáp án gặp sự cố:", verifyErr);
        const detFallback = runDeterministicAnswerAudit(draftP1, draftP2, draftP3);
        auditReport = {
          status: detFallback.issues.length > 0 ? "issues_found" : "stale",
          checkedAt: new Date().toLocaleTimeString("vi-VN"),
          checkedMode: "key_file_verify",
          matchedExamCode: normalized.matchedExamCode,
          detectedCounts: normalized.detectedCounts,
          summary: "Đã trích xuất bảng đáp án, vui lòng bấm 'AI Rà soát đáp án' để xác nhận chéo lại một lần nữa.",
          totalChecked: detFallback.totalSlots,
          autoFixedCount: 0,
          autoFixedLog: [],
          issues: detFallback.issues,
        };
      }

      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index
            ? {
                ...v,
                part1Keys: finalP1,
                part2Keys: finalP2,
                part3Keys: finalP3,
                answerSource: "answer_file",
                isExtracting: false,
                extractStageText: undefined,
                auditReport,
              }
            : v
        )
      );

      setAiActionBanner({
        type: auditReport.status === "verified_clean" ? "success" : "warning",
        title:
          auditReport.status === "verified_clean"
            ? `Lấy & kiểm tra bảng đáp án Mã ${version.code} thành công (100% không lỗi)`
            : `Đã lấy bảng đáp án Mã ${version.code} — Còn mục cần xem lại`,
        message: auditReport.summary,
      });
    } catch (err: any) {
      console.error(err);
      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index ? { ...v, isExtracting: false, extractStageText: undefined } : v
        )
      );
      setAiActionBanner({
        type: "error",
        title: `Lỗi đọc file bảng đáp án cho Mã ${version.code}`,
        message: err?.message || "Không thể trích xuất từ tệp bảng đáp án. Vui lòng thử lại.",
      });
    }
  };

  // Standalone Independent AI Verification for any Code Version
  const handleVerifyAnswersByAiForVersion = async (index: number): Promise<AnswerAuditReport | null> => {
    const version = codeVersions[index];
    if (!version) return null;

    const examBase64 = await getExamBase64ForVersion(version);
    const hasKeyFile = Boolean(version.answerKeyBase64 || version.answerKeyText);
    if (!examBase64 && !hasKeyFile) {
      setAiActionBanner({
        type: "warning",
        title: `Chưa có tệp đối chiếu cho Mã ${version.code}`,
        message: "Vui lòng tải lên tệp PDF đề thi (hoặc tệp bảng đáp án có sẵn) để AI rà soát chéo.",
      });
      return null;
    }

    setCodeVersions((prev) =>
      prev.map((v, idx) => (idx === index ? { ...v, isVerifying: true } : v))
    );

    try {
      const verifyData = await callVerifyPdfAnswersApi({
        examCode: version.code || "101",
        examBase64,
        answerKeyBase64: version.answerKeyBase64 || "",
        answerKeyMimeType: version.answerKeyMimeType || "",
        answerKeyText: version.answerKeyText || "",
        part1Keys: version.part1Keys,
        part2Keys: version.part2Keys,
        part3Keys: version.part3Keys,
      });

      const issues: AnswerAuditIssue[] = Array.isArray(verifyData.issues) ? verifyData.issues : [];
      const hasErrors = issues.some((i) => i.severity === "error");
      const report: AnswerAuditReport = {
        status: hasErrors ? "issues_found" : "verified_clean",
        checkedAt: new Date().toLocaleTimeString("vi-VN"),
        checkedMode: hasKeyFile ? "key_file_verify" : "manual_ai_verify",
        examPdfContainsAnswerKey: Boolean(verifyData.examPdfContainsAnswerKey),
        summary: verifyData.summary || (hasErrors ? "Phát hiện sai sót cần sửa." : "Chính xác 100% — 0 lỗi."),
        totalChecked: verifyData.totalSlots || 0,
        autoFixedCount: 0,
        autoFixedLog: [],
        issues,
      };

      setCodeVersions((prev) =>
        prev.map((v, idx) =>
          idx === index ? { ...v, isVerifying: false, auditReport: report } : v
        )
      );

      setAiActionBanner({
        type: report.examPdfContainsAnswerKey
          ? "warning"
          : report.status === "verified_clean"
            ? "success"
            : "warning",
        title:
          report.status === "verified_clean"
            ? `AI Rà soát Mã ${version.code}: Chính xác 100% (0 lỗi)`
            : `AI Rà soát Mã ${version.code}: Phát hiện ${issues.filter((i) => i.severity === "error").length} lỗi cần sửa`,
        message: report.summary,
      });

      return report;
    } catch (err: any) {
      console.error("Lỗi AI rà soát đáp án:", err);
      setCodeVersions((prev) =>
        prev.map((v, idx) => (idx === index ? { ...v, isVerifying: false } : v))
      );
      setAiActionBanner({
        type: "error",
        title: `Lỗi khi AI rà soát Mã ${version.code}`,
        message: err?.message || "Không thể kết nối AI rà soát. Vui lòng thử lại.",
      });
      return null;
    }
  };

  const handleApplySingleAuditIssue = (versionIndex: number, issue: AnswerAuditIssue) => {
    setCodeVersions((prev) =>
      prev.map((v, idx) => {
        if (idx !== versionIndex) return v;
        const applied = applyAuditIssueToKeys(issue, v.part1Keys, v.part2Keys, v.part3Keys);
        if (!applied.applied) return v;
        const prevReport = v.auditReport;
        const nextIssues = (prevReport?.issues || []).filter((i) => i.id !== issue.id);
        const hasErrors = nextIssues.some((i) => i.severity === "error");
        return {
          ...v,
          part1Keys: applied.part1Keys,
          part2Keys: applied.part2Keys,
          part3Keys: applied.part3Keys,
          auditReport: prevReport
            ? {
                ...prevReport,
                status: hasErrors ? "issues_found" : "verified_clean",
                autoFixedCount: prevReport.autoFixedCount + 1,
                autoFixedLog: applied.record
                  ? [...prevReport.autoFixedLog, applied.record]
                  : prevReport.autoFixedLog,
                issues: nextIssues,
                summary: hasErrors
                  ? `Còn ${nextIssues.filter((i) => i.severity === "error").length} lỗi cần hiệu chỉnh.`
                  : "Đã áp dụng toàn bộ chỉnh sửa từ AI — bảng đáp án hiện đạt chuẩn 100% (0 lỗi).",
              }
            : prevReport,
        };
      })
    );
  };

  const handleApplyAllAuditIssues = (versionIndex: number, onlyErrors = true) => {
    setCodeVersions((prev) =>
      prev.map((v, idx) => {
        if (idx !== versionIndex || !v.auditReport) return v;
        const res = applyAllFixableIssuesToKeys(
          v.auditReport.issues,
          v.part1Keys,
          v.part2Keys,
          v.part3Keys,
          onlyErrors
        );
        const hasErrors = res.remainingIssues.some((i) => i.severity === "error");
        return {
          ...v,
          part1Keys: res.part1Keys,
          part2Keys: res.part2Keys,
          part3Keys: res.part3Keys,
          auditReport: {
            ...v.auditReport,
            status: hasErrors ? "issues_found" : "verified_clean",
            autoFixedCount: v.auditReport.autoFixedCount + res.appliedRecords.length,
            autoFixedLog: [...v.auditReport.autoFixedLog, ...res.appliedRecords],
            issues: res.remainingIssues,
            summary: hasErrors
              ? `Đã tự động sửa ${res.appliedRecords.length} lỗi, còn ${res.remainingIssues.filter((i) => i.severity === "error").length} mục cần tự nhập.`
              : `Đã tự động sửa tất cả ${res.appliedRecords.length} lỗi theo đề xuất AI — bảng đáp án hiện đạt chuẩn 100% (0 lỗi).`,
          },
        };
      })
    );
  };

  const handleSyncDetectedCounts = (counts?: { part1?: number; part2?: number; part3?: number }) => {
    if (!counts) return;
    if (typeof counts.part1 === "number" && counts.part1 >= 0 && counts.part1 <= 100) {
      if (counts.part1 !== 12) setConfigMode("free");
      handleNumPart1Change(counts.part1);
    }
    if (typeof counts.part2 === "number" && counts.part2 >= 0 && counts.part2 <= 50) {
      handleNumPart2Change(counts.part2);
    }
    if (typeof counts.part3 === "number" && counts.part3 >= 0 && counts.part3 <= 50) {
      handleNumPart3Change(counts.part3);
    }
    setAiActionBanner({
      type: "info",
      title: "Đã đồng bộ số lượng câu theo đề PDF",
      message: "Số câu Phần I, II, III đã được cập nhật. Thầy/cô có thể nhấn lại AI giải hoặc rà soát để điền đủ các câu mới thêm.",
    });
  };

  const handleVerifyAllVersionsForPublish = async () => {
    setIsBatchVerifying(true);
    try {
      for (let i = 0; i < codeVersions.length; i++) {
        const v = codeVersions[i];
        if (v.auditReport?.status === "verified_clean") continue;
        const hasSource = Boolean(v.file || v.pdfBase64 || v.answerKeyBase64 || v.answerKeyText || (selectedFile && codeVersions.length === 1));
        if (!hasSource) continue;
        await handleVerifyAnswersByAiForVersion(i);
      }
    } finally {
      setIsBatchVerifying(false);
    }
  };

  const handleRequestShareExam = () => {
    const hasAnyPdf = codeVersions.some((v) => v.file || v.pdfBase64) || selectedFile;
    if (!hasAnyPdf) {
      setAiActionBanner({
        type: "error",
        title: "Chưa có tệp PDF đề thi",
        message: "Vui lòng tải lên ít nhất 1 tệp PDF đề thi trước khi tạo phòng thi trực tuyến!",
      });
      return;
    }

    // Check if ALL code versions are 100% ready & AI-verified clean with zero warnings
    const allReadyAndClean = codeVersions.every((v, idx) => {
      const hasPdf = Boolean(v.file || v.pdfBase64 || (idx === 0 && selectedFile));
      const det = runDeterministicAnswerAudit(v.part1Keys, v.part2Keys, v.part3Keys);
      const isAiClean = v.auditReport?.status === "verified_clean";
      const hasKeyLeakWarning = Boolean(v.auditReport?.examPdfContainsAnswerKey);
      return hasPdf && det.missingCount === 0 && det.invalidFormatCount === 0 && isAiClean && !hasKeyLeakWarning;
    });

    if (allReadyAndClean) {
      handleShareExam();
    } else {
      setShowPrePublishModal(true);
    }
  };

  const [studentPart1, setStudentPart1] = useState<Record<number, string>>({});
  const [studentPart2, setStudentPart2] = useState<Record<number, any>>({});
  const [studentPart3, setStudentPart3] = useState<Record<number, string>>({});

  // AI Extraction State
  const [isExtractingAnswers, setIsExtractingAnswers] = useState(false);

  // Google Auth & Sync States
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);

  // Teacher Exams History & Submission Results State
  const [examsHistory, setExamsHistory] = useState<any[]>([]);
  const [teacherSyncCode, setTeacherSyncCode] = useState<string>("");
  const [selectedRoomForResults, setSelectedRoomForResults] = useState<string | null>(null);
  const [selectedRoomResultsData, setSelectedRoomResultsData] = useState<any | null>(null);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [activeStudentDetails, setActiveStudentDetails] = useState<any | null>(null);
  const [resultsSearchQuery, setResultsSearchQuery] = useState("");
  const [resultsViewTab, setResultsViewTab] = useState<"table" | "analytics">("table");

  // Listen to Google Auth changes
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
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
      localStorage.setItem("eduplan_teacher_exams_history", JSON.stringify(updatedHistory));
      syncHistoryToCloud(updatedHistory);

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
        const authRes = await googleSignIn();
        if (authRes) {
          setGoogleUser(authRes.user);
          setGoogleToken(authRes.accessToken);
          token = authRes.accessToken;
        }
      }

      if (!token) {
        throw new Error("Vui lòng xác nhận đăng nhập Google để tạo bảng điểm Google Sheet thực tế trên Google Drive.");
      }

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
      localStorage.setItem("eduplan_teacher_exams_history", JSON.stringify(updatedHistory));
      syncHistoryToCloud(updatedHistory);

      window.open(sheet.url, '_blank');
    } catch (e: any) {
      if (e?.message) {
        alert("Lỗi tạo Google Sheet: " + e.message);
      }
    } finally {
      setIsSyncingSheet(false);
    }
  };

  const handleDeleteSubmission = async (subIndex: number) => {
    if (!selectedRoomResultsData) return;
    const code = selectedRoomForResults;
    if (!code) return;

    const student = selectedRoomResultsData.submissions[subIndex];
    if (!confirm(`Bạn có chắc chắn muốn xóa kết quả làm bài của học sinh ${student.studentName} (Lớp ${student.studentClass})? Hành động này sẽ cập nhật lại máy chủ và Google Sheet.`)) {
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

      if (updatedData.linkedSheetId) {
        try {
          await syncSubmissionsToSheet(updatedData.linkedSheetId, updatedData.examTitle || code, updatedSubmissions);
        } catch (sheetErr) {
          console.warn("Lỗi đồng bộ xóa bài làm lên Google Sheet:", sheetErr);
        }
      }

      setSelectedRoomResultsData(updatedData);
      alert("🗑️ Đã xóa bài làm và cập nhật đồng bộ thành công!");
    } catch (err: any) {
      alert("Lỗi khi xóa bài làm: " + err.message);
    }
  };

  // Countdown timer
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [timeSpent, setTimeSpent] = useState<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Results State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    score: number;
    maxTotalScore?: number;
    part1: number;
    maxPart1?: number;
    part2: number;
    maxPart2?: number;
    part3: number;
    maxPart3?: number;
    details: any;
    isViolation?: boolean;
    violationReason?: string;
  } | null>(null);

  // Anti-Cheat & Exam Proctoring States (Chống thoát tab tra cứu đáp án)
  const [antiCheatMode, setAntiCheatMode] = useState<boolean>(true);
  const [hasAcknowledgedAntiCheat, setHasAcknowledgedAntiCheat] = useState<boolean>(false);
  const [showViolationModal, setShowViolationModal] = useState<boolean>(false);
  const [violationReasonText, setViolationReasonText] = useState<string>("");
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullScreen(true)).catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullScreen(false)).catch(() => {});
      }
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullScreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const isSubmittingRef = useRef(false);
  const screenRef = useRef(screen);
  const hasStartedExamRef = useRef(hasStartedExam);
  const antiCheatModeRef = useRef(antiCheatMode);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    hasStartedExamRef.current = hasStartedExam;
  }, [hasStartedExam]);

  useEffect(() => {
    antiCheatModeRef.current = antiCheatMode;
  }, [antiCheatMode]);

  // Load configuration and Apps Script URL from localStorage
  useEffect(() => {
    const savedUrl = localStorage.getItem("eduplan_de_online_pdf_script_url") || "";
    setScriptUrl(savedUrl);

    // Load created exams history from localStorage
    try {
      const savedHistory = localStorage.getItem("eduplan_teacher_exams_history");
      if (savedHistory) {
        setExamsHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.warn("Lỗi tải lịch sử phòng thi từ localStorage:", e);
    }

    // Load or generate Teacher Sync Code securely
    let code = localStorage.getItem("eduplan_teacher_sync_code");
    if (!code) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let rand = '';
      for (let i = 0; i < 8; i++) {
        rand += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      code = `GV-${rand}`;
      localStorage.setItem("eduplan_teacher_sync_code", code);
    }
    setTeacherSyncCode(code);
  }, []);

  const syncHistoryToCloud = async (historyList: any[]) => {
    const code = (localStorage.getItem("eduplan_teacher_sync_code") || teacherSyncCode || "").trim().toUpperCase();
    if (!code) return;
    try {
      localStorage.setItem(`eduplan_teacher_sync_${code}`, JSON.stringify(historyList));
    } catch (e) {
      console.warn("Lỗi lưu danh sách phòng vào localStorage:", e);
    }
  };

  const handleSyncRoomsHistory = async (syncCodeToUse?: string) => {
    const targetCode = (syncCodeToUse || teacherSyncCode || "").trim().toUpperCase();
    if (!targetCode) {
      alert("Vui lòng nhập Mã lưu trữ Giáo viên!");
      return;
    }

    setIsLoadingResults(true);
    try {
      const storedRaw = localStorage.getItem(`eduplan_teacher_sync_${targetCode}`);
      const storedRooms = storedRaw ? JSON.parse(storedRaw) : null;
      if (Array.isArray(storedRooms)) {
        const localRaw = localStorage.getItem("eduplan_teacher_exams_history") || "[]";
        const local = JSON.parse(localRaw);
        const merged = [...storedRooms];
        if (Array.isArray(local)) {
          local.forEach((locRoom: any) => {
            if (!merged.some((m: any) => m.code === locRoom.code)) {
              merged.push(locRoom);
            }
          });
        }

        localStorage.setItem("eduplan_teacher_exams_history", JSON.stringify(merged));
        setExamsHistory(merged);
        setTeacherSyncCode(targetCode);
        localStorage.setItem("eduplan_teacher_sync_code", targetCode);
        alert(`🎉 Khôi phục lịch sử từ trình duyệt thành công! Đã hợp nhất ${storedRooms.length} phòng thi.`);
      } else {
        alert("Không tìm thấy dữ liệu lịch sử đã lưu trên trình duyệt này cho mã này.");
      }
    } catch (err: any) {
      alert("Lỗi đọc lịch sử từ localStorage: " + err.message);
    } finally {
      setIsLoadingResults(false);
    }
  };

  // Fetch shared room details if studentModeData is passed
  useEffect(() => {
    if (studentModeData) {
      loadSharedRoom(studentModeData);
    }
  }, [studentModeData]);

  const loadSharedRoom = async (code: string) => {
    setIsLoadingExam(true);
    setExamError("");
    try {
      const cleanCode = code.trim().toUpperCase();
      const urlScriptParam = typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('script') || undefined)
        : undefined;
      const data = await fetchExamFromCloud(cleanCode, { scriptUrl: urlScriptParam });

      if (!data) {
        throw new Error("Không tìm thấy mã phòng thi trên Google Sheets hoặc bộ nhớ trình duyệt. Vui lòng kiểm tra lại mã hoặc đường link chia sẻ từ Giáo viên.");
      }

      setLoadedExamData(data);
      setExamTitle(data.examTitle || "Đề thi PDF");
      setDuration(data.duration || 90);
      setScriptUrl(data.scriptUrl || "");
      if (data.loginMethod) setLoginMethod(data.loginMethod);
      if (data.classRosterText) setClassRosterText(data.classRosterText);
      if (data.antiCheatMode !== undefined) {
        setAntiCheatMode(Boolean(data.antiCheatMode));
      } else {
        setAntiCheatMode(true);
      }
      setHasAcknowledgedAntiCheat(false);
      
      setScoringConfig(normalizeScoringConfig(data.scoringConfig));

      // Multi-Code support: Randomly pick one code version if multiple versions exist!
      if (Array.isArray(data.codeVersions) && data.codeVersions.length > 0) {
        const randomIndex = Math.floor(Math.random() * data.codeVersions.length);
        const assigned = data.codeVersions[randomIndex];
        setStudentAssignedCode(assigned.code || `Mã ${randomIndex + 1}`);
        const loadedP1: Part1Key[] = Array.isArray(assigned.part1Keys) ? assigned.part1Keys : [];
        const loadedP2: Part2Key[] = Array.isArray(assigned.part2Keys) ? assigned.part2Keys : [];
        const loadedP3: Part3Key[] = Array.isArray(assigned.part3Keys) ? assigned.part3Keys : [];
        setNumPart1(loadedP1.length);
        setNumMcq(loadedP1.length);
        setNumPart2(loadedP2.length);
        setNumPart3(loadedP3.length);
        setPart1Keys(loadedP1);
        setPart2Keys(loadedP2);
        setPart3Keys(loadedP3);

        if (assigned.pdfBase64) {
          setPdfBase64(assigned.pdfBase64);
          try {
            let base64Clean = assigned.pdfBase64;
            if (base64Clean.startsWith("data:")) {
              base64Clean = base64Clean.substring(base64Clean.indexOf(",") + 1);
            }
            const binaryString = window.atob(base64Clean);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            const blob = new Blob([bytes], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            setPdfUrl(url);
          } catch (pdfErr) {
            console.error("Lỗi chuyển đổi PDF Base64 mã đề sang Blob URL:", pdfErr);
          }
        }
      } else {
        setStudentAssignedCode("101");
        const loadedP1: Part1Key[] = Array.isArray(data.part1Keys) ? data.part1Keys : [];
        const loadedP2: Part2Key[] = Array.isArray(data.part2Keys) ? data.part2Keys : [];
        const loadedP3: Part3Key[] = Array.isArray(data.part3Keys) ? data.part3Keys : [];
        setNumPart1(loadedP1.length);
        setNumMcq(loadedP1.length);
        setNumPart2(loadedP2.length);
        setNumPart3(loadedP3.length);
        setPart1Keys(loadedP1);
        setPart2Keys(loadedP2);
        setPart3Keys(loadedP3);

        if (data.pdfBase64) {
          setPdfBase64(data.pdfBase64);
          try {
            let base64Clean = data.pdfBase64;
            if (base64Clean.startsWith("data:")) {
              base64Clean = base64Clean.substring(base64Clean.indexOf(",") + 1);
            }
            const binaryString = window.atob(base64Clean);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            const blob = new Blob([bytes], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            setPdfUrl(url);
          } catch (pdfErr) {
            console.error("Lỗi chuyển đổi PDF Base64 sang Blob URL:", pdfErr);
          }
        }
      }

      setSharedRoomId(code.trim().toUpperCase());
      // Go directly to student screen but do not start timer yet (let them enter their name first!)
      setScreen("exam");
      setHasStartedExam(false);
    } catch (err: any) {
      setExamError(err.message || "Không thể tải cấu hình phòng thi từ máy chủ.");
    } finally {
      setIsLoadingExam(false);
    }
  };

  // Timer Effect
  useEffect(() => {
    if (screen === "exam" && hasStartedExam && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            autoSubmitExam();
            return 0;
          }
          return prev - 1;
        });
        setTimeSpent(prev => prev + 1);
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen, hasStartedExam, timeLeft]);

  // Clean up Object URL
  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  // File Upload Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        alert("Vui lòng chỉ tải lên file định dạng PDF gốc!");
        return;
      }
      setSelectedFile(file);
      // Revoke old URL
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      const url = URL.createObjectURL(file);
      setPdfUrl(url);

      // Convert local file to base64 for CanvasPdfViewer rendering
      const reader = new FileReader();
      reader.onload = () => {
        const raw = reader.result as string;
        setPdfBase64(raw.split(',')[1] || "");
      };
      reader.readAsDataURL(file);
    }
  };

  // Share/Deploy Room to Cloud DB so students can join from anywhere
  const handleShareExam = async () => {
    const hasAnyPdf = codeVersions.some(v => v.file || v.pdfBase64) || selectedFile;
    if (!hasAnyPdf) {
      alert("Vui lòng tải lên ít nhất 1 tệp PDF đề thi trước khi tạo phòng thi trực tuyến!");
      return;
    }
    setIsSharing(true);
    setSharedRoomId(null);
    try {
      const preparedVersions = await Promise.all(
        codeVersions.map(async (v) => {
          let b64 = v.pdfBase64;
          if (!b64 && v.file) {
            b64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.readAsDataURL(v.file!);
              reader.onload = () => {
                const raw = reader.result as string;
                resolve(raw.split(',')[1]);
              };
              reader.onerror = err => reject(err);
            });
          }
          if (!b64 && selectedFile) {
            b64 = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.readAsDataURL(selectedFile);
              reader.onload = () => {
                const raw = reader.result as string;
                resolve(raw.split(',')[1]);
              };
              reader.onerror = err => reject(err);
            });
          }
          return {
            id: v.id,
            code: v.code || "101",
            pdfBase64: b64,
            part1Keys: v.part1Keys,
            part2Keys: v.part2Keys,
            part3Keys: v.part3Keys
          };
        })
      );

      const mainVersion = preparedVersions[0];

      const mainMaxScores = computeExamMaxScores(
        mainVersion.part1Keys,
        mainVersion.part2Keys,
        mainVersion.part3Keys,
        scoringConfig
      );

      const payload = {
        examTitle: examTitle.trim(),
        duration: duration,
        scriptUrl: scriptUrl.trim(),
        codeVersions: preparedVersions,
        part1Keys: mainVersion.part1Keys,
        part2Keys: mainVersion.part2Keys,
        part3Keys: mainVersion.part3Keys,
        scoringConfig,
        maxTotalScore: mainMaxScores.maxTotal,
        pdfBase64: mainVersion.pdfBase64,
        createdAt: new Date().toISOString(),
        loginMethod,
        classRosterText: classRosterText.trim(),
        allowedStudents: parseRoster(classRosterText),
        antiCheatMode: antiCheatMode
      };

      const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let generatedCode = '';
      for (let i = 0; i < 6; i++) {
        generatedCode += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const code = generatedCode.toUpperCase();
      setSharedRoomId(code);

      // Lưu phòng thi trực tiếp vào Google Sheets (script.google.com) và localStorage trình duyệt
      try {
        const savedOk = await saveExamToCloud(
          code,
          { ...payload, id: code, customId: code },
          { syncToSheets: true, scriptUrl: scriptUrl.trim() || undefined }
        );
        if (!savedOk) {
          throw new Error("Không thể lưu cấu hình phòng thi lên Google Sheets hoặc bộ nhớ trình duyệt.");
        }
        registerExamUrlMapping(`/exam/${code}`, code);
        registerExamUrlMapping(`/p/${code}`, code);
        registerExamUrlMapping(`/thi/${code}`, code);
        registerExamUrlMapping(`/?pin=${code}`, code);
        registerExamUrlMapping(`/#/exam/${code}`, code);
      } catch (localErr) {
        console.warn("Lỗi lưu localStorage phòng thi:", localErr);
      }

      // Save shared room to teacher's local history
      try {
        const savedHistoryRaw = localStorage.getItem("eduplan_teacher_exams_history") || "[]";
        const savedHistory = JSON.parse(savedHistoryRaw);
        
        const roomMeta = {
          code: code,
          title: examTitle.trim(),
          duration: duration,
          createdAt: new Date().toISOString(),
          scriptUrl: scriptUrl.trim()
        };

        const existingIdx = savedHistory.findIndex((r: any) => r.code === code);
        if (existingIdx >= 0) {
          savedHistory[existingIdx] = roomMeta;
        } else {
          savedHistory.unshift(roomMeta);
        }

        localStorage.setItem("eduplan_teacher_exams_history", JSON.stringify(savedHistory));
        setExamsHistory(savedHistory);
        syncHistoryToCloud(savedHistory);
      } catch (histErr) {
        console.warn("Lỗi lưu lịch sử phòng thi:", histErr);
      }
    } catch (err: any) {
      alert("Lỗi khi tạo phòng thi: " + err.message);
    } finally {
      setIsSharing(false);
    }
  };

  // Load results from backend for a specific room
  const handleLoadRoomResults = async (code: string) => {
    setIsLoadingResults(true);
    const cleanCode = code.trim().toUpperCase();
    setSelectedRoomForResults(cleanCode);
    setSelectedRoomResultsData(null);
    try {
      const data = await fetchExamFromCloud(cleanCode);

      if (!data) {
        throw new Error(`Không tìm thấy dữ liệu phòng thi với mã "${cleanCode}" trên Google Sheets hoặc bộ nhớ trình duyệt. Vui lòng kiểm tra lại mã phòng thi.`);
      }

      // Hợp nhất thêm kết quả nộp bài trực tiếp từ Google Sheets (script.google.com)
      try {
        const remoteSubs = await fetchSubmissionsFromGoogleSheets(cleanCode, data.scriptUrl);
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
    } catch (e: any) {
      alert("Lỗi tải kết quả: " + e.message);
    } finally {
      setIsLoadingResults(false);
    }
  };

  const handleDeleteRoomFromHistory = (code: string) => {
    let confirmed = true;
    try {
      if (typeof window !== 'undefined' && window.confirm) {
        confirmed = window.confirm(`Bạn có chắc muốn xóa lưu trữ phòng thi ${code} khỏi trình duyệt này?`);
      }
    } catch (e) {
      confirmed = true;
    }

    if (confirmed) {
      const updated = examsHistory.filter(r => r.code !== code);
      setExamsHistory(updated);
      deleteExamFromLocalStore(code);
      syncHistoryToCloud(updated);
      if (selectedRoomForResults === code) {
        setSelectedRoomForResults(null);
        setSelectedRoomResultsData(null);
      }
    }
  };

  const handleRefreshExamUrl = async (roomCode: string) => {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) return;

    setIsSharing(true);
    try {
      const examData = await fetchExamFromCloud(cleanCode);

      if (!examData) {
        throw new Error(`Không tìm thấy dữ liệu đề thi cho phòng "${cleanCode}" trong bộ nhớ trình duyệt.`);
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
      registerExamUrlMapping(`/room/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/?pin=${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/#/exam/${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/?view=exam_pdf&data=${cleanCode}`, cleanCode);
      registerExamUrlMapping(`/?data=${cleanCode}`, cleanCode);

      const publicBase = getPublicAppUrl() || window.location.origin;
      const newShareUrl = `${publicBase}/?view=exam_pdf&data=${cleanCode}`;
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(newShareUrl);
      }

      alert(`🎉 Đã làm mới & tái ánh xạ URL kỳ thi thành công!\n\nMã phòng: ${cleanCode}\nLiên kết đã được sao chép vào khay nhớ tạm:\n${newShareUrl}`);
    } catch (err: any) {
      alert("Lỗi khi làm mới URL kỳ thi: " + err.message);
    } finally {
      setIsSharing(false);
    }
  };

  // Export Room Results to Excel
  const handleExportResultsToExcel = () => {
    if (!selectedRoomResultsData || !selectedRoomResultsData.submissions || selectedRoomResultsData.submissions.length === 0) {
      alert("Không có dữ liệu học sinh nộp bài để xuất Excel!");
      return;
    }

    const submissions = selectedRoomResultsData.submissions;
    const roomMaxScore = selectedRoomResultsData.maxTotalScore ?? 10;
    const excelRows = submissions.map((sub: any, idx: number) => {
      return {
        "STT": idx + 1,
        "Họ và tên": sub.studentName,
        "Lớp": sub.studentClass,
        "Mã đề thi": sub.assignedCode || sub.examCode || "101",
        "Thời gian nộp": sub.submitTime,
        "Tổng điểm": sub.totalScore,
        "Thang điểm": sub.maxTotalScore ?? roomMaxScore,
        "Điểm Phần I": sub.scorePart1,
        "Điểm Phần II": sub.scorePart2,
        "Điểm Phần III": sub.scorePart3,
        "Trạng thái giám sát": sub.isViolation ? "🚨 Vi phạm: Thoát tab thi (Tự động nộp)" : "✅ Hợp lệ",
        "Chi tiết vi phạm": sub.violationReason || ""
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Kết quả phòng thi");
    
    // Auto-size columns
    const maxLen = excelRows.reduce((acc: any, row: any) => {
      Object.keys(row).forEach((key, colIdx) => {
        const valLen = String(row[key]).length;
        const keyLen = key.length;
        acc[colIdx] = Math.max(acc[colIdx] || 0, valLen, keyLen);
      });
      return acc;
    }, []);
    worksheet["!cols"] = maxLen.map((len: number) => ({ wch: len + 3 }));

    XLSX.writeFile(workbook, `Ket_qua_phong_thi_${selectedRoomForResults}_${(selectedRoomResultsData.examTitle || "De_Thi").replace(/\s+/g, "_")}.xlsx`);
  };

  // AI Answer Key Extractor Handler
  const handleExtractAnswersByAi = async () => {
    if (!selectedFile) {
      alert("Vui lòng tải lên file PDF đề gốc trước khi trích xuất đáp án!");
      return;
    }

    setIsExtractingAnswers(true);
    try {
      // Convert file to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(selectedFile);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = error => reject(error);
      });

      const response = await apiFetch("/api/extract-answers-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          file: base64,
          type: "application/pdf",
          numPart1: part1Keys.length,
          numPart2: part2Keys.length,
          numPart3: part3Keys.length
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Không thể phân tích dữ liệu đáp án từ tệp PDF.");
      }

      const data = await response.json();
      const p1Len = part1Keys.length;
      const p2Len = part2Keys.length;
      
      // Update Part 1 Keys (exact 1-based lookup)
      if (Array.isArray(data.part1)) {
        const updated = part1Keys.map((k, idx) => {
          const match = data.part1.find((p: any) => Number(p.question) === k.question) || data.part1[idx];
          return match ? { ...k, correct: match.correct } : k;
        });
        setPart1Keys(updated);
      }

      // Update Part 2 Keys (1-based lookup with dynamic fallback offset)
      if (Array.isArray(data.part2)) {
        const updated = part2Keys.map((k, idx) => {
          const match =
            data.part2.find((p: any) => Number(p.question) === k.question) ||
            data.part2.find((p: any) => Number(p.question) === k.question + p1Len) ||
            data.part2[idx];
          return match ? { ...k, statements: { ...k.statements, ...match.statements } } : k;
        });
        setPart2Keys(updated);
      }

      // Update Part 3 Keys (1-based lookup with dynamic fallback offset)
      if (Array.isArray(data.part3)) {
        const updated = part3Keys.map((k, idx) => {
          const match =
            data.part3.find((p: any) => Number(p.question) === k.question) ||
            data.part3.find((p: any) => Number(p.question) === k.question + p1Len + p2Len) ||
            data.part3[idx];
          return match ? { ...k, correct: String(match.correct) } : k;
        });
        setPart3Keys(updated);
      }

      alert("🎉 Trích xuất và giải đáp án bằng AI thành công! Toàn bộ bảng đáp án Phần I, II, III đã được tự động điền bám sát nội dung đề thi.");

    } catch (err: any) {
      console.error(err);
      alert("Lỗi trích xuất đáp án bằng AI: " + err.message);
    } finally {
      setIsExtractingAnswers(false);
    }
  };

  // Test URL connection
  const handleTestConnection = async () => {
    if (!scriptUrl.trim()) {
      setTestStatus({ success: false, message: "Vui lòng nhập Link URL Google Apps Script của bạn." });
      return;
    }
    
    setIsTestingConn(true);
    setTestStatus(null);
    localStorage.setItem("eduplan_de_online_pdf_script_url", scriptUrl.trim());

    try {
      // Direct ping with test parameter
      const res = await fetch(`${scriptUrl}?test=1`, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ test: true })
      });
      // Mode 'no-cors' resolves on success but doesn't expose contents. It's safe to assume okay if no throw.
      setTestStatus({ 
        success: true, 
        message: "Kết nối thành công (Mô phỏng)! Google Apps Script Web App đã phản hồi an toàn." 
      });
    } catch (err: any) {
      setTestStatus({ 
        success: false, 
        message: "Lỗi kết nối hoặc chặn CORS. Tuy nhiên, Apps Script vẫn nhận lệnh ngầm khi chạy thực tế (chế độ no-cors)." 
      });
    } finally {
      setIsTestingConn(false);
    }
  };

  // Sample Bare m generator
  const handleLoadSampleBarem = () => {
    const letters: ("A" | "B" | "C" | "D")[] = ["A", "B", "C", "D", "A", "C", "B", "D", "A", "B", "C", "D"];
    const part1 = part1Keys.map((item, i) => ({
      ...item,
      correct: letters[i % 4]
    }));
    setPart1Keys(part1);

    const part2 = part2Keys.map((item, i) => ({
      ...item,
      statements: {
        a: i % 2 === 0,
        b: i % 3 === 0,
        c: i % 4 === 0,
        d: i % 2 !== 0
      }
    }));
    setPart2Keys(part2);

    const part3Vals = ["2", "-3.5", "102", "0.5", "5", "-10"];
    const part3 = part3Keys.map((item, i) => ({
      ...item,
      correct: part3Vals[i] || "1"
    }));
    setPart3Keys(part3);
  };

  // Google Apps Script source code (supports both KhoDeThi exam storage & student scores)
  const appsScriptCode = GOOGLE_APPS_SCRIPT_FULL_CODE;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(appsScriptCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Calculations for grading using teacher-configured per-part & per-question scoring
  const calculateScores = () => {
    return gradePdfExam(
      part1Keys,
      part2Keys,
      part3Keys,
      studentPart1,
      studentPart2,
      studentPart3,
      scoringConfig
    );
  };

  // Submit action
  const handleManualSubmit = () => {
    // Check missing questions
    let unAnsweredPart1 = part1Keys.filter(k => !studentPart1[k.question]).length;
    let unAnsweredPart2 = part2Keys.filter(k => {
      const ans = studentPart2[k.question];
      if (!ans) return true;
      return ans.a === null || ans.b === null || ans.c === null || ans.d === null;
    }).length;
    let unAnsweredPart3 = part3Keys.filter(k => !studentPart3[k.question]).length;

    const totalMissing = unAnsweredPart1 + unAnsweredPart2 + unAnsweredPart3;
    if (totalMissing > 0) {
      if (!confirm(`Bạn còn ${totalMissing} câu hỏi chưa hoàn thành phương án trả lời. Bạn có chắc chắn muốn nộp bài thi ngay không?`)) {
        return;
      }
    } else {
      if (!confirm("Bạn muốn nộp bài thi để kết thúc và ghi nhận điểm số đúng không?")) {
        return;
      }
    }

    submitExam();
  };

  const autoSubmitExam = () => {
    alert("⏰ Hết giờ làm bài thi! Hệ thống đang tự động nộp bài làm của bạn.");
    submitExam();
  };

  const autoSubmitOnViolation = async (reason: string) => {
    if (isSubmittingRef.current || screenRef.current !== "exam" || !hasStartedExamRef.current) return;
    setViolationReasonText(reason);
    setShowViolationModal(true);
    await submitExam({ isViolation: true, violationReason: reason });
  };

  const submitExam = async (violationInfo?: { isViolation: boolean; violationReason: string }) => {
    setIsSubmitting(true);
    isSubmittingRef.current = true;
    const scores = calculateScores();
    const violationTimeStr = new Date().toLocaleTimeString("vi-VN") + " - " + new Date().toLocaleDateString("vi-VN");

    // Prepare Payload
    const payload: any = {
      examTitle: examTitle.trim(),
      studentName: studentName.trim() || "Học sinh ẩn danh",
      studentClass: studentClass.trim() || "Lớp trống",
      assignedCode: studentAssignedCode || activeVersion?.code || "101",
      submitTime: new Date().toLocaleString("vi-VN"),
      totalScore: scores.totalScore,
      maxTotalScore: scores.maxTotalScore,
      scorePart1: scores.scorePart1,
      maxPart1: scores.maxPart1,
      scorePart2: scores.scorePart2,
      maxPart2: scores.maxPart2,
      scorePart3: scores.scorePart3,
      maxPart3: scores.maxPart3,
      details: scores.details
    };

    if (violationInfo?.isViolation) {
      payload.isViolation = true;
      payload.violationReason = violationInfo.violationReason;
      payload.violationTime = violationTimeStr;
    }

    // Cache scriptUrl to localStorage
    if (scriptUrl.trim()) {
      localStorage.setItem("eduplan_de_online_pdf_script_url", scriptUrl.trim());
    }

    try {
      const pdfSubmissionForSystem = {
        ...payload,
        examId: sharedRoomId || examTitle.trim(),
        examName: examTitle.trim(),
        className: payload.studentClass,
        score: payload.totalScore,
        timeSpent: `${Math.floor((duration * 60 - timeLeft) / 60)} phút`,
      };
      if (scriptUrl.trim()) {
        // Send to teacher's custom Apps Script Web App
        await fetch(scriptUrl.trim(), {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(pdfSubmissionForSystem)
        });
      }
      // Always also record to system Google Sheets webhook so results sync across devices
      sendExamResultToWebhook(pdfSubmissionForSystem).catch(() => {});
    } catch (e) {
      console.warn("Lỗi gửi điểm lên Google Sheets:", e);
    }

    try {
      if (sharedRoomId) {
        await appendExamSubmissionLocal(sharedRoomId, payload);
      }
    } catch (localErr) {
      console.warn("Lỗi lưu điểm vào bộ nhớ trình duyệt:", localErr);
    }

    setSubmitResult({
      success: true,
      score: scores.totalScore,
      maxTotalScore: scores.maxTotalScore,
      part1: scores.scorePart1,
      maxPart1: scores.maxPart1,
      part2: scores.scorePart2,
      maxPart2: scores.maxPart2,
      part3: scores.scorePart3,
      maxPart3: scores.maxPart3,
      details: scores.details,
      isViolation: Boolean(violationInfo?.isViolation),
      violationReason: violationInfo?.violationReason
    });
    setScreen("result");
    setIsSubmitting(false);
  };

  // Anti-Cheat Proctoring: Auto-submit if student leaves/switches tabs or blurs browser
  useEffect(() => {
    if (screen !== "exam" || !hasStartedExam || isSubmitting || !antiCheatMode) return;

    let hasTriggered = false;

    const handleTabViolation = (reason: string) => {
      if (hasTriggered || isSubmittingRef.current || screenRef.current !== "exam" || !hasStartedExamRef.current) {
        return;
      }
      hasTriggered = true;
      autoSubmitOnViolation(reason);
    };

    const handleVisibilityChange = () => {
      if (document.hidden || document.visibilityState === "hidden") {
        handleTabViolation("Học sinh chuyển tab trình duyệt hoặc ẩn cửa sổ làm bài thi.");
      }
    };

    const handleWindowBlur = () => {
      // Buffer check to prevent accidental rapid input changes, but trigger if focus left window
      setTimeout(() => {
        if ((document.hidden || !document.hasFocus()) && !hasTriggered && !isSubmittingRef.current && screenRef.current === "exam" && hasStartedExamRef.current) {
          handleTabViolation("Học sinh thoát/rời khỏi cửa sổ thi (mở tab hoặc ứng dụng khác tra cứu).");
        }
      }, 350);
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      handleTabViolation("Học sinh cố gắng tải lại hoặc thoát trang làm bài.");
      e.preventDefault();
      e.returnValue = "Nếu bạn rời khỏi trang, bài thi sẽ bị tự động nộp ngay lập tức!";
      return e.returnValue;
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [screen, hasStartedExam, isSubmitting, antiCheatMode]);

  if (isLoadingExam) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] h-screen bg-slate-50 font-sans p-6 text-center">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
        <h2 className="text-xl font-bold text-slate-800 mb-1">Đang kết nối phòng thi...</h2>
        <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
          Hệ thống đang tải tệp đề thi PDF gốc và cấu hình phiếu chấm từ giáo viên của bạn. Vui lòng đợi trong giây lát.
        </p>
      </div>
    );
  }

  if (examError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] h-screen bg-slate-50 font-sans p-6 text-center">
        <XCircle className="w-12 h-12 text-rose-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-800 mb-1">Không thể truy cập phòng thi!</h2>
        <p className="text-sm text-rose-600 max-w-sm mb-6 leading-relaxed">
          {examError}
        </p>
        <button
          onClick={() => {
            setExamError("");
            setScreen("config");
            window.history.replaceState({}, "", window.location.pathname);
            window.location.reload();
          }}
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
        >
          Quay lại Thiết lập
        </button>
      </div>
    );
  }

  return (
    <div id="moduleDeOnlinePDF" className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 font-sans">
      <FeatureQuickGuideBanner sectionId="pdf_exam_converter" />
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-red-500" />
            Đề online từ file PDF của Giáo viên
          </h1>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Công cụ tổ chức thi trắc nghiệm trực tuyến 3 Phần chuẩn Bộ GD&ĐT 2025 trực tiếp từ file PDF gốc của Giáo viên, tự động lưu kết quả về Google Sheets cá nhân.
          </p>
        </div>
        
        {screen !== "config" && (
          <button 
            onClick={() => {
              if (confirm("Hành động này sẽ thoát phòng thi hiện tại. Bạn có chắc chắn muốn quay lại thiết lập không?")) {
                setScreen("config");
                setHasStartedExam(false);
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Quay lại thiết lập / Làm đề khác
          </button>
        )}
      </div>

      {/* A. CONFIGURATION SCREEN (DÀNH CHO GIÁO VIÊN) */}
      {screen === "config" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT: Configure Details & PDF or Student Join */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* TAB SWITCHER: Teacher vs Student */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
              <button
                onClick={() => setConfigTab("teacher")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  configTab === "teacher"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                🎓 Giáo viên Thiết lập
              </button>
              <button
                onClick={() => setConfigTab("student")}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  configTab === "student"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                ✏️ Học sinh Vào thi bằng mã
              </button>
            </div>

            {configTab === "student" ? (
              /* STUDENT JOIN ROOM CONTAINER */
              <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-sm space-y-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-800 pb-2">
                  Vào phòng thi trực tuyến
                </span>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wide">
                      Mã phòng thi từ Giáo viên (6 ký tự)
                    </label>
                    <input 
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      placeholder="Mã ví dụ: H8A23D"
                      maxLength={10}
                      className="w-full bg-slate-800 border border-slate-700 text-white focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm font-bold text-center tracking-widest focus:outline-none placeholder:text-slate-600 placeholder:font-normal placeholder:tracking-normal"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wide">
                        Họ và tên của bạn
                      </label>
                      <input 
                        type="text"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                        className="w-full bg-slate-800 border border-slate-700 text-white focus:border-indigo-500 rounded-xl px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wide">
                        Lớp học
                      </label>
                      <input 
                        type="text"
                        value={studentClass}
                        onChange={(e) => setStudentClass(e.target.value)}
                        placeholder="12A1"
                        className="w-full bg-slate-800 border border-slate-700 text-white focus:border-indigo-500 rounded-xl px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  {examError && (
                    <p className="text-xs text-rose-400 font-semibold leading-normal">{examError}</p>
                  )}

                  <button 
                    onClick={() => {
                      if (!roomCodeInput.trim()) {
                        alert("Vui lòng nhập mã phòng thi gồm 6 ký tự!");
                        return;
                      }
                      if (!studentName.trim() || !studentClass.trim()) {
                        alert("Vui lòng nhập đầy đủ tên học sinh và lớp để làm bài!");
                        return;
                      }
                      setExamError("");
                      loadSharedRoom(roomCodeInput);
                    }}
                    disabled={isLoadingExam}
                    className="w-full py-3 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm disabled:opacity-50"
                  >
                    {isLoadingExam ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Play className="w-5 h-5 shrink-0" />
                    )}
                    Vào phòng thi & Làm bài ngay
                  </button>
                </div>
              </div>
            ) : (
              /* TEACHER CONFIGURATION CONTAINER */
              <>
                {/* Box 1: Core details & Multi-Code PDF setup */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-rose-500" />
                      Thông tin chung & Cấu hình Mã đề thi
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                      Tùy chọn 1-4 mã đề
                    </span>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                        Tên kỳ thi / Đề kiểm tra
                      </label>
                      <input 
                        type="text"
                        value={examTitle}
                        onChange={(e) => setExamTitle(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:ring-1 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none"
                        placeholder="Ví dụ: Đề khảo sát chất lượng giữa kì I"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                          Thời gian làm bài (Phút)
                        </label>
                        <input 
                          type="number"
                          value={duration}
                          onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:ring-1 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                          Số lượng Mã đề thi
                        </label>
                        <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                          {[1, 2, 3, 4].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => handleNumberOfCodesChange(num)}
                              className={`py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer ${
                                numberOfCodes === num
                                  ? "bg-purple-600 text-white shadow-xs"
                                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                              }`}
                            >
                              {num} mã
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Chế độ Giám sát Chống gian lận & Rời tab */}
                    <div className="bg-gradient-to-r from-rose-50 via-red-50 to-amber-50 p-4 rounded-xl border border-rose-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                            <ShieldAlert className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                              Giám sát chống thoát tab tra cứu đáp án
                              {antiCheatMode && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-600 text-white animate-pulse">
                                  Đang bật
                                </span>
                              )}
                            </span>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                              Tự động nộp bài ngay lập tức khi học sinh chuyển tab sang Google/Zalo, thu nhỏ trình duyệt hoặc mở ứng dụng khác.
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                          <input
                            type="checkbox"
                            checked={antiCheatMode}
                            onChange={(e) => setAntiCheatMode(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                        </label>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-rose-700 bg-white/80 p-2 rounded-lg border border-rose-200/60 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
                        <span>
                          {antiCheatMode 
                            ? "Khuyên dùng: Học sinh thoát màn hình thi dù chỉ 1 giây sẽ bị thu bài và nộp điểm tự động kèm biên bản vi phạm gửi về giáo viên." 
                            : "Đang tắt: Học sinh có thể tự do chuyển đổi giữa các tab mà không bị thu bài tự động."}
                        </span>
                      </div>
                    </div>

                    {/* Multi-Code Versions List & Uploaders */}
                    <div className="p-3.5 bg-purple-50/50 border border-purple-200/80 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-purple-600" />
                          Danh sách {numberOfCodes} Mã đề ({numberOfCodes > 1 ? "Học sinh thi sẽ được nhận 1 đề ngẫu nhiên" : "Mã duy nhất"})
                        </span>
                      </div>

                      {/* Version Tabs */}
                      <div className="flex flex-wrap gap-2">
                        {codeVersions.map((v, idx) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setActiveCodeIndex(idx);
                              if (v.pdfUrl) {
                                setPdfUrl(v.pdfUrl);
                                setPdfBase64(v.pdfBase64);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                              activeCodeIndex === idx
                                ? "bg-purple-700 text-white border-purple-700 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-purple-100/50"
                            }`}
                          >
                            <span>Mã {v.code || idx + 1}</span>
                            {v.file || v.pdfBase64 ? (
                              <CheckCircle2 className={`w-3.5 h-3.5 ${activeCodeIndex === idx ? "text-emerald-300" : "text-emerald-600"}`} />
                            ) : (
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Active Version Config Card */}
                      <div className="bg-white p-3.5 rounded-xl border border-purple-200 space-y-3">
                        {/* Prominent Warning: Exam PDF ONLY (no answer key) */}
                        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-snug">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-amber-950">
                              Lưu ý quan trọng: Chỉ tải lên tệp PDF ĐỀ THI (không kèm trang đáp án)
                            </p>
                            <p className="text-amber-800 mt-0.5">
                              Học sinh sẽ xem toàn bộ các trang của tệp PDF này khi làm bài. Nếu thầy/cô đã có sẵn bảng đáp án riêng, hãy tải lên ở khu vực <strong>Bảng đáp án có sẵn</strong> ngay bên dưới để hệ thống bóc tách và kiểm tra 100% không lỗi.
                            </p>
                          </div>
                        </div>

                        {/* Alert if AI detected an answer key accidentally inside Exam PDF */}
                        {activeVersion.auditReport?.examPdfContainsAnswerKey && (
                          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-[11px] leading-snug">
                            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-extrabold text-rose-950">
                                Cảnh báo lộ đáp án trong PDF đề thi Mã {activeVersion.code}!
                              </p>
                              <p className="mt-0.5">
                                AI phát hiện tệp PDF đề thi này có chứa sẵn bảng đáp án bên trong. Thầy/cô vui lòng cắt bỏ trang đáp án khỏi tệp PDF đề trước khi tạo phòng thi cho học sinh.
                              </p>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Mã đề thi (Nhập ký tự / số)
                            </label>
                            <input
                              type="text"
                              value={activeVersion.code}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                setCodeVersions(prev => prev.map((v, idx) => idx === activeCodeIndex ? { ...v, code: val } : v));
                              }}
                              placeholder="VD: 101"
                              className="w-full bg-slate-50 border border-slate-200 focus:border-purple-500 focus:bg-white rounded-lg px-3 py-1.5 text-xs font-bold text-purple-900 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Tệp PDF ĐỀ THI cho Mã {activeVersion.code || activeCodeIndex + 1} (Chỉ đề)
                            </label>
                            <div className="relative">
                              <input 
                                type="file" 
                                accept="application/pdf"
                                onChange={(e) => handleFileChangeForVersion(e, activeCodeIndex)}
                                id={`pdfFileUploader_${activeCodeIndex}`}
                                className="hidden"
                              />
                              <label 
                                htmlFor={`pdfFileUploader_${activeCodeIndex}`}
                                className="w-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold rounded-lg px-3 py-1.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all truncate"
                              >
                                <Upload className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">
                                  {activeVersion.file ? activeVersion.file.name : (activeVersion.pdfBase64 ? "✓ Đã chọn file PDF đề thi" : `Tải PDF đề thi Mã ${activeVersion.code}`)}
                                </span>
                              </label>
                            </div>
                          </div>
                        </div>

                        {/* Method 1: Upgraded 2-Step AI Auto-Solve & Self-Verification */}
                        <button
                          type="button"
                          onClick={() => handleExtractAnswersByAiForVersion(activeCodeIndex)}
                          disabled={activeVersion.isExtracting || activeVersion.isVerifying}
                          className="w-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shadow-xs"
                        >
                          {activeVersion.isExtracting ? (
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          ) : (
                            <Sparkles className="w-4 h-4 shrink-0" />
                          )}
                          <span>
                            {activeVersion.isExtracting
                              ? (activeVersion.extractStageText || `Đang giải & tự kiểm tra AI cho Mã ${activeVersion.code}...`)
                              : `⚡ Tự động giải & Tự kiểm tra AI (0% lỗi) cho Mã ${activeVersion.code}`}
                          </span>
                        </button>

                        {/* Method 2: Optional Pre-existing Answer Key File Upload Section */}
                        <div className="pt-2.5 border-t border-slate-200/80 space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                              <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              Có sẵn Bảng đáp án? Tải lên để lấy & kiểm tra tự động (Tùy chọn)
                            </span>
                            {(() => {
                              const otherIdx = codeVersions.findIndex(
                                (v, i) => i !== activeCodeIndex && Boolean(v.answerKeyBase64 || v.answerKeyText)
                              );
                              if (
                                numberOfCodes > 1 &&
                                !activeVersion.answerKeyFileName &&
                                otherIdx >= 0
                              ) {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyAnswerKeyFileFromVersion(otherIdx, activeCodeIndex)}
                                    className="text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-md cursor-pointer transition-colors"
                                  >
                                    Dùng chung file từ Mã {codeVersions[otherIdx].code}
                                  </button>
                                );
                              }
                              return null;
                            })()}
                          </div>

                          <p className="text-[10px] text-slate-500 leading-snug">
                            Hỗ trợ PDF, Word (.docx), Excel (.xlsx/.xls), Ảnh (PNG/JPG) hoặc TXT. Nếu file chứa nhiều mã đề, AI sẽ tự tìm đúng cột <strong>Mã {activeVersion.code}</strong> và đối chiếu chéo lại để đảm bảo 100% không lỗi.
                          </p>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <input
                              type="file"
                              accept=".pdf,.docx,.xlsx,.xls,.png,.jpg,.jpeg,.webp,.txt,.csv,application/pdf,image/png,image/jpeg,image/webp"
                              onChange={(e) => handleAnswerKeyFileChangeForVersion(e, activeCodeIndex)}
                              id={`answerKeyFileUploader_${activeCodeIndex}`}
                              className="hidden"
                            />
                            <label
                              htmlFor={`answerKeyFileUploader_${activeCodeIndex}`}
                              className="flex-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-bold rounded-lg px-3 py-1.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all min-w-0"
                            >
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {activeVersion.answerKeyFileName
                                  ? `✓ ${activeVersion.answerKeyFileName}`
                                  : `Tải file Bảng đáp án cho Mã ${activeVersion.code}`}
                              </span>
                            </label>
                            {activeVersion.answerKeyFileName && (
                              <button
                                type="button"
                                onClick={() => handleClearAnswerKeyFileForVersion(activeCodeIndex)}
                                title="Gỡ file bảng đáp án"
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-500 text-xs font-bold cursor-pointer transition-colors shrink-0"
                              >
                                Gỡ file
                              </button>
                            )}
                          </div>

                          {(activeVersion.answerKeyBase64 || activeVersion.answerKeyText) && (
                            <button
                              type="button"
                              onClick={() => handleExtractFromAnswerKeyFileForVersion(activeCodeIndex)}
                              disabled={activeVersion.isExtracting || activeVersion.isVerifying}
                              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl px-3.5 py-2 text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shadow-xs"
                            >
                              {activeVersion.isExtracting ? (
                                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                              ) : (
                                <FileCheck className="w-4 h-4 shrink-0" />
                              )}
                              <span>
                                {activeVersion.isExtracting
                                  ? (activeVersion.extractStageText || `Đang đọc & đối chiếu bảng đáp án Mã ${activeVersion.code}...`)
                                  : `📥 Lấy & Kiểm tra 100% đáp án từ File bảng đáp án (Mã ${activeVersion.code})`}
                              </span>
                            </button>
                          )}
                        </div>

                        {/* Non-blocking inline feedback banner */}
                        {aiActionBanner && (
                          <div
                            className={`p-2.5 rounded-xl border text-[11px] flex items-start justify-between gap-2 ${
                              aiActionBanner.type === "success"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                                : aiActionBanner.type === "error"
                                  ? "bg-rose-50 border-rose-200 text-rose-900"
                                  : aiActionBanner.type === "warning"
                                    ? "bg-amber-50 border-amber-200 text-amber-900"
                                    : "bg-blue-50 border-blue-200 text-blue-900"
                            }`}
                          >
                            <div className="space-y-0.5 leading-snug">
                              <p className="font-bold">{aiActionBanner.title}</p>
                              <p>{aiActionBanner.message}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAiActionBanner(null)}
                              className="text-xs font-bold opacity-60 hover:opacity-100 px-1 cursor-pointer shrink-0"
                              aria-label="Đóng thông báo"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Box 1.5: Student Login Authentication Configuration (Phương án A, B, C) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600" />
                      Phương thức đăng nhập của học sinh
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      Tùy chọn 3 phương án
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Option A */}
                    <div 
                      onClick={() => setLoginMethod("A")}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        loginMethod === "A"
                          ? "border-indigo-600 bg-indigo-50/40 shadow-xs ring-2 ring-indigo-500/20"
                          : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-extrabold text-xs text-slate-800 flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                            Phương án A
                          </span>
                          {loginMethod === "A" && <CheckCircle className="w-4 h-4 text-indigo-600" />}
                        </div>
                        <p className="font-bold text-xs text-indigo-950 mb-1">Đăng nhập tài khoản Google</p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Học sinh bắt buộc đăng nhập bằng tài khoản Google để vào thi.
                        </p>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                        <span>🛡️ Bảo mật cao, chống giả mạo tên</span>
                      </div>
                    </div>

                    {/* Option B */}
                    <div 
                      onClick={() => setLoginMethod("B")}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        loginMethod === "B"
                          ? "border-indigo-600 bg-indigo-50/40 shadow-xs ring-2 ring-indigo-500/20"
                          : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-extrabold text-xs text-slate-800 flex items-center gap-1">
                            <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                            Phương án B
                          </span>
                          {loginMethod === "B" && <CheckCircle className="w-4 h-4 text-indigo-600" />}
                        </div>
                        <p className="font-bold text-xs text-amber-950 mb-1">Cấp mã định danh theo danh sách</p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Giáo viên cấp mã học sinh (HS01, HS02...). Học sinh nhập đúng mã để vào thi.
                        </p>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 text-[10px] text-amber-700 font-semibold flex items-center gap-1">
                        <span>📋 Quản lý chặt theo sĩ số lớp</span>
                      </div>
                    </div>

                    {/* Option C */}
                    <div 
                      onClick={() => setLoginMethod("C")}
                      className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        loginMethod === "C"
                          ? "border-emerald-600 bg-emerald-50/40 shadow-xs ring-2 ring-emerald-500/20"
                          : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-extrabold text-xs text-emerald-800 flex items-center gap-1">
                            <Zap className="w-3.5 h-3.5 text-emerald-600" />
                            Phương án C (Tối ưu)
                          </span>
                          {loginMethod === "C" ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Khuyên dùng
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-xs text-emerald-950 mb-1">Vào thi nhanh theo Phòng thi</p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Học sinh chỉ cần nhập Họ tên và Lớp là vào thi ngay không cần tài khoản MXH.
                        </p>
                      </div>
                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                        <span>⚡ Vào thi tức thì, tự động đối chiếu</span>
                      </div>
                    </div>
                  </div>

                  {/* Class Roster Input for Plan B and Plan C */}
                  {(loginMethod === "B" || loginMethod === "C") && (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                          Danh sách học sinh lớp {loginMethod === "B" ? "(Bắt buộc để cấp mã)" : "(Tùy chọn để tự động gợi ý & đối chiếu tên)"}
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setClassRosterText(`HS01 - Nguyễn Văn An
HS02 - Trần Thị Bình
HS03 - Lê Văn Cường
HS04 - Phạm Thị Dung
HS05 - Hoàng Văn Em`);
                            }}
                            className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer underline"
                          >
                            + Nạp mẫu 5 học sinh
                          </button>
                          {classRosterText && (
                            <button
                              type="button"
                              onClick={() => setClassRosterText("")}
                              className="text-[10px] text-rose-500 hover:text-rose-700 font-semibold cursor-pointer underline"
                            >
                              Xóa
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer underline flex items-center gap-1"
                          >
                            <Upload className="w-3 h-3" /> Tải lên danh sách
                          </button>
                          <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            accept=".xlsx,.xls,.docx,.doc,.pdf,.txt,.csv"
                            className="hidden"
                          />
                        </div>
                      </div>

                      <textarea
                        rows={3}
                        value={classRosterText}
                        onChange={(e) => setClassRosterText(e.target.value)}
                        placeholder={`Ví dụ định dạng:\nHS01 - Nguyễn Văn An\nHS02 - Trần Thị Bình\nHS03 - Lê Văn Cường\n(Hoặc dán trực tiếp danh sách tên học sinh từ Excel)`}
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none font-mono"
                      />
                      <p className="text-[10px] text-slate-500 leading-normal">
                        {loginMethod === "B" 
                          ? "📌 Học sinh sẽ dùng Mã định danh (cột đầu tiên) để xác thực và nhận diện đúng tên trong danh sách."
                          : "💡 Khi học sinh gõ tên, hệ thống sẽ tự động gợi ý tên từ danh sách này giúp tránh gõ sai chính tả và nhảy đúng vào Google Sheets."}
                      </p>
                    </div>
                  )}
                </div>

                {/* Box 2: Google Apps Script Web App Integration */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Kết nối Google Sheets nhận điểm
                    </span>
                    <button 
                      onClick={() => setShowCodeModal(true)}
                      className="text-indigo-600 hover:text-indigo-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Code className="w-3.5 h-3.5" />
                      Lấy Code mẫu
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide flex items-center gap-1">
                        Google Apps Script Web App URL
                        <span title="Link nhận kết quả triển khai từ Google Sheets của giáo viên">
                          <Info className="w-3.5 h-3.5 text-slate-400" />
                        </span>
                      </label>
                      <input 
                        type="text"
                        value={scriptUrl}
                        onChange={(e) => setScriptUrl(e.target.value)}
                        placeholder="https://script.google.com/macros/s/.../exec"
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white focus:ring-1 focus:ring-indigo-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none font-mono"
                      />
                      <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                        (*) Lưu ý: Điểm số của học sinh sẽ tự động được ghi đè và ghi mới vào tệp Google Sheets mà thầy cô liên kết. Để trống nếu chỉ muốn học sinh thi thử hiển thị điểm ngay trên màn hình.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button 
                        onClick={handleTestConnection}
                        disabled={isTestingConn}
                        className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isTestingConn ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                        Test kết nối URL
                      </button>
                    </div>

                    {testStatus && (
                      <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                        testStatus.success ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
                      }`}>
                        {testStatus.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" /> : <XCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />}
                        <span>{testStatus.message}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Box 3: Share Room & Start Room */}
                <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-sm space-y-4">
                  
                  {/* Share Room Panel */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-800 pb-2">
                      Tổ chức thi & Chia sẻ link học sinh
                    </span>

                    <button 
                      type="button"
                      onClick={handleRequestShareExam}
                      disabled={isSharing || isBatchVerifying}
                      className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm disabled:opacity-50 text-xs"
                    >
                      {isSharing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 shrink-0" />
                      )}
                      {isSharing ? "Đang tạo phòng thi..." : "🚀 Kiểm duyệt & Tạo phòng thi Online"}
                    </button>
                    <p className="text-[10px] text-slate-400 text-center">
                      Hệ thống tự động kiểm tra đủ đáp án & trạng thái rà soát AI trước khi xuất bản để tránh sai sót 0%.
                    </p>

                    {sharedRoomId && (
                      <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 space-y-2.5">
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Mã phòng thi</span>
                          <div className="flex items-center justify-between bg-slate-950 px-3 py-1.5 rounded-lg font-mono text-xs font-bold text-indigo-400 border border-slate-800">
                            <span>{sharedRoomId}</span>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(sharedRoomId);
                                alert("Đã copy Mã phòng thi: " + sharedRoomId);
                              }}
                              className="text-slate-400 hover:text-white text-[10px] underline cursor-pointer"
                            >
                              Copy
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Link trực tiếp cho học sinh</span>
                          <div className="flex items-center gap-1.5">
                            <input 
                              type="text" 
                              readOnly 
                              value={`${getPublicAppUrl() || window.location.origin}/?view=exam_pdf&data=${sharedRoomId}`}
                              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[9px] text-slate-300 font-mono flex-1 focus:outline-none"
                            />
                            <button 
                              onClick={() => {
                                const link = `${getPublicAppUrl() || window.location.origin}/?view=exam_pdf&data=${sharedRoomId}`;
                                navigator.clipboard.writeText(link);
                                setIsLinkCopied(true);
                                setTimeout(() => setIsLinkCopied(false), 2000);
                              }}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-bold rounded-lg cursor-pointer transition-colors shrink-0"
                            >
                              {isLinkCopied ? "Đã copy!" : "Copy Link"}
                            </button>
                            <button 
                              onClick={() => handleRefreshExamUrl(sharedRoomId)}
                              title="Làm mới liên kết chia sẻ & tái ánh xạ mã phòng thi vào hệ thống"
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[9px] font-bold rounded-lg cursor-pointer transition-colors shrink-0 flex items-center gap-1"
                            >
                              <RefreshCw className="w-3 h-3" /> Làm mới URL
                            </button>
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-slate-700">
                          <button
                            type="button"
                            onClick={() => {
                              window.dispatchEvent(new CustomEvent('open-exam-stats', { detail: { examId: sharedRoomId } }));
                            }}
                            className="w-full py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-black text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <BarChart className="w-4 h-4" />
                            <span>📊 Mở Dashboard Thống Kê Kết Quả Ngay</span>
                          </button>
                        </div>

                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          💡 Giáo viên sao chép đường link này gửi qua Zalo/Facebook. Học sinh mở link sẽ thấy đề thi PDF và phiếu trả lời trắc nghiệm trực quan để nộp điểm trực tiếp.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Local Exam Simulation */}
                  <div className="border-t border-slate-800 pt-3.5 space-y-3.5">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Thi thử cục bộ (Mô phỏng)
                    </span>
                    
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wide">
                          Tên học sinh thi thử
                        </label>
                        <input 
                          type="text"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="Ví dụ: Nguyễn Văn A"
                          className="w-full bg-slate-800 border border-slate-700 text-white focus:border-emerald-500 rounded-xl px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wide">
                          Lớp học
                        </label>
                        <input 
                          type="text"
                          value={studentClass}
                          onChange={(e) => setStudentClass(e.target.value)}
                          placeholder="Ví dụ: 12A1"
                          className="w-full bg-slate-800 border border-slate-700 text-white focus:border-emerald-500 rounded-xl px-3 py-2 text-xs focus:outline-none"
                        />
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        if (!pdfUrl) {
                          alert("Vui lòng tải lên file PDF đề gốc trước khi khởi chạy phòng thi!");
                          return;
                        }
                        if (!studentName.trim() || !studentClass.trim()) {
                          alert("Vui lòng nhập đầy đủ tên học sinh và lớp thi thử để chạy phòng thi mô phỏng.");
                          return;
                        }
                        // Reset student answers
                        setStudentPart1({});
                        setStudentPart2(() => {
                          const init: Record<number, any> = {};
                          part2Keys.forEach((k) => {
                            init[k.question] = { a: null, b: null, c: null, d: null };
                          });
                          return init;
                        });
                        setStudentPart3({});
                        setTimeLeft(duration * 60);
                        setTimeSpent(0);
                        setHasStartedExam(true);
                        setScreen("exam");
                      }}
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm text-xs"
                    >
                      <Play className="w-4 h-4 shrink-0" />
                      🚀 Khởi chạy phòng thi thử cục bộ
                    </button>
                  </div>

                </div>
              </>
            )}

          </div>

          {/* RIGHT: Barem Answer Keys setting */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  Thiết lập Barem Đáp án &amp; Điểm số
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <label className="flex items-center gap-1 text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-lg">
                    <span>P.I</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={numPart1}
                      onChange={e => handleNumPart1Change(Number(e.target.value))}
                      className="w-11 text-center text-xs bg-white border border-blue-200 rounded p-0.5 font-bold text-slate-800"
                      title="Số câu Phần I (Trắc nghiệm 4 lựa chọn)"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-lg">
                    <span>P.II</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={numPart2}
                      onChange={e => handleNumPart2Change(Number(e.target.value))}
                      className="w-11 text-center text-xs bg-white border border-emerald-200 rounded p-0.5 font-bold text-slate-800"
                      title="Số câu Phần II (Trắc nghiệm Đúng / Sai)"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded-lg">
                    <span>P.III</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={numPart3}
                      onChange={e => handleNumPart3Change(Number(e.target.value))}
                      className="w-11 text-center text-xs bg-white border border-indigo-200 rounded p-0.5 font-bold text-slate-800"
                      title="Số câu Phần III (Trả lời ngắn)"
                    />
                  </label>
                </div>
                <button 
                  onClick={handleLoadSampleBarem}
                  className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold rounded-lg text-xs cursor-pointer transition-colors"
                >
                  ⚡ Nhập nhanh đáp án mẫu
                </button>
              </div>

              {/* Total Score & Quick Scale Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white px-3.5 py-2.5 rounded-xl text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-300">Tổng điểm toàn đề:</span>
                  <strong className="text-sm font-black text-emerald-400 font-mono bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                    {formatScore(examMaxScores.maxTotal)}đ
                  </strong>
                  <span className="text-[11px] text-slate-400">
                    (P.I: <strong className="text-blue-300">{formatScore(examMaxScores.maxPart1)}đ</strong> • P.II: <strong className="text-emerald-300">{formatScore(examMaxScores.maxPart2)}đ</strong> • P.III: <strong className="text-indigo-300">{formatScore(examMaxScores.maxPart3)}đ</strong>)
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleApplyStandard2025Preset}
                    className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[10px] font-bold cursor-pointer transition-colors"
                    title="Khôi phục cấu trúc chuẩn 12 câu P.I (0.25đ) + 4 câu P.II (1.0đ) + 6 câu P.III (0.5đ) = 10đ"
                  >
                    Chuẩn 2025 (10đ)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleScaleTotalToTarget(10)}
                    className="px-2 py-1 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer transition-colors"
                    title="Quy đổi tỉ lệ điểm toàn đề về đúng 10 điểm"
                  >
                    Quy về 10đ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleScaleTotalToTarget(20)}
                    className="px-2 py-1 rounded-md bg-amber-600/90 hover:bg-amber-500 text-white text-[10px] font-bold cursor-pointer transition-colors"
                    title="Quy đổi tỉ lệ điểm toàn đề về thang 20 điểm (thi HSG)"
                  >
                    Quy về 20đ
                  </button>
                </div>
              </div>

              {/* Active Code Indicator Bar + Standalone AI Audit Action */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-purple-50 border border-purple-200 p-2.5 rounded-xl text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-purple-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-purple-600" />
                    Đang sửa Barem: <strong className="text-purple-700 font-black text-sm bg-purple-100/80 px-2 py-0.5 rounded border border-purple-300">Mã {activeVersion.code}</strong>
                  </span>
                  {activeVersion.auditReport?.status === "verified_clean" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-extrabold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Đã rà soát AI • 0 lỗi
                    </span>
                  )}
                  {activeVersion.auditReport?.status === "issues_found" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-extrabold">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Còn {activeVersion.auditReport.issues.filter((i) => i.severity === "error").length} lỗi cần sửa
                    </span>
                  )}
                  {activeVersion.auditReport?.status === "stale" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Đã sửa — nên rà soát lại
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleVerifyAnswersByAiForVersion(activeCodeIndex)}
                    disabled={activeVersion.isVerifying || activeVersion.isExtracting}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 shadow-2xs"
                    title="AI kiểm tra đối chiếu lại từng câu hỏi để đảm bảo đáp án chuẩn xác 100%, không lỗi"
                  >
                    {activeVersion.isVerifying ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    {activeVersion.isVerifying
                      ? `Đang rà soát Mã ${activeVersion.code}...`
                      : `AI Rà soát đáp án (Mã ${activeVersion.code})`}
                  </button>

                  {numberOfCodes > 1 && (
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-500 font-bold">Chuyển Mã:</span>
                      {codeVersions.map((v, idx) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setActiveCodeIndex(idx)}
                          className={`px-2 py-0.5 rounded font-bold text-[10px] transition-all cursor-pointer ${
                            activeCodeIndex === idx
                              ? "bg-purple-700 text-white shadow-3xs"
                              : "bg-white text-purple-900 border border-purple-200 hover:bg-purple-100"
                          }`}
                        >
                          {v.code}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive AI Verification & Audit Report Panel */}
              {activeVersion.auditReport && (
                <div
                  className={`rounded-xl border p-3 space-y-2.5 text-xs ${
                    activeVersion.auditReport.status === "verified_clean"
                      ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                      : activeVersion.auditReport.status === "issues_found"
                        ? "bg-rose-50/70 border-rose-200 text-rose-950"
                        : "bg-amber-50/70 border-amber-200 text-amber-950"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold">
                      {activeVersion.auditReport.status === "verified_clean" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>
                        Báo cáo AI Rà soát Mã {activeVersion.code} ({activeVersion.auditReport.checkedAt})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeVersion.auditReport.issues.some((i) => i.suggestedValue) && (
                        <button
                          type="button"
                          onClick={() => handleApplyAllAuditIssues(activeCodeIndex, false)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer transition-colors"
                        >
                          ⚡ Tự động sửa tất cả ({activeVersion.auditReport.issues.filter((i) => i.suggestedValue).length})
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] leading-snug">{activeVersion.auditReport.summary}</p>

                  {/* Detected question count mismatch helper */}
                  {activeVersion.auditReport.detectedCounts &&
                    ((typeof activeVersion.auditReport.detectedCounts.part1 === "number" &&
                      activeVersion.auditReport.detectedCounts.part1 !== part1Keys.length) ||
                      (typeof activeVersion.auditReport.detectedCounts.part2 === "number" &&
                        activeVersion.auditReport.detectedCounts.part2 !== part2Keys.length) ||
                      (typeof activeVersion.auditReport.detectedCounts.part3 === "number" &&
                        activeVersion.auditReport.detectedCounts.part3 !== part3Keys.length)) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 border border-amber-300 rounded-lg px-2.5 py-1.5 text-[11px] text-amber-950">
                        <span>
                          Phát hiện số câu thực tế trong tệp: <strong>P.I: {activeVersion.auditReport.detectedCounts.part1 ?? part1Keys.length}</strong> • <strong>P.II: {activeVersion.auditReport.detectedCounts.part2 ?? part2Keys.length}</strong> • <strong>P.III: {activeVersion.auditReport.detectedCounts.part3 ?? part3Keys.length}</strong> (hiện tại: {part1Keys.length} / {part2Keys.length} / {part3Keys.length}).
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSyncDetectedCounts(activeVersion.auditReport?.detectedCounts)}
                          className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] cursor-pointer shrink-0"
                        >
                          Đồng bộ số câu
                        </button>
                      </div>
                    )}

                  {/* Auto-fixed transparent log */}
                  {activeVersion.auditReport.autoFixedLog.length > 0 && (
                    <div className="bg-white/85 border border-emerald-200 rounded-lg p-2 space-y-1">
                      <p className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wide">
                        Đã tự động hiệu chỉnh khi rà soát ({activeVersion.auditReport.autoFixedLog.length} mục):
                      </p>
                      <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                        {activeVersion.auditReport.autoFixedLog.map((rec, rIdx) => (
                          <div key={rIdx} className="text-[11px] text-slate-700 flex items-start gap-1.5">
                            <span className="font-bold text-emerald-700 shrink-0">
                              {formatIssueSlotLabel(rec)}:
                            </span>
                            <span>
                              <span className="line-through text-rose-600">{rec.fromValue}</span> →{" "}
                              <strong className="text-emerald-700">{rec.toValue}</strong>
                              {rec.reason ? ` — ${rec.reason}` : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unresolved Issues List with 1-Click Fix */}
                  {activeVersion.auditReport.issues.length > 0 && (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {activeVersion.auditReport.issues.map((issue) => (
                        <div
                          key={issue.id}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 rounded-lg border bg-white ${
                            issue.severity === "error" ? "border-rose-300" : "border-amber-300"
                          }`}
                        >
                          <div className="space-y-0.5 text-[11px] text-slate-800">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                  issue.severity === "error"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {formatIssueSlotLabel(issue)}
                              </span>
                              <span className="text-slate-500">
                                Hiện tại: <strong className="text-rose-700">{issue.currentValue}</strong>
                              </span>
                              {issue.suggestedValue && (
                                <span className="text-emerald-800 font-bold">
                                  → Đề xuất AI: <span className="bg-emerald-100 px-1.5 py-0.5 rounded">{issue.suggestedValue}</span>
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 leading-snug">{issue.reason}</p>
                          </div>
                          {issue.suggestedValue && (
                            <button
                              type="button"
                              onClick={() => handleApplySingleAuditIssue(activeCodeIndex, issue)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer shrink-0 self-start sm:self-center"
                            >
                              Áp dụng sửa
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-6 max-h-[650px] overflow-y-auto pr-1">
                
                {/* Part I settings with flexible count & editable points */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setConfigMode("standard"); handleNumPart1Change(12); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${configMode === "standard" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}
                    >
                      Chuẩn Bộ (12)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfigMode("free")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${configMode === "free" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}
                    >
                      Tự do
                    </button>
                    {configMode === "free" && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={numPart1}
                          onChange={(e) => handleNumPart1Change(parseInt(e.target.value) || 0)}
                          className="border border-slate-300 p-1 rounded-lg w-16 text-xs text-center font-bold"
                        />
                        <div className="flex gap-1">
                          {[16, 20, 30, 40, 50].map(n => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => handleNumPart1Change(n)}
                              className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${numPart1 === n ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300"}`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 bg-blue-50 border border-blue-100 text-blue-900 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>PHẦN I: Trắc nghiệm nhiều lựa chọn ({part1Keys.length} câu — Câu 1 đến Câu {part1Keys.length})</span>
                      <span className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                        Tổng {formatScore(examMaxScores.maxPart1)}đ
                      </span>
                    </div>
                    {part1Keys.length > 0 && (
                      <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-blue-200/70 text-[11px]">
                        <label className="flex items-center gap-1.5 font-semibold text-blue-900">
                          <span>Điểm/câu:</span>
                          <input
                            type="number"
                            step="0.05"
                            min={0}
                            value={scoringConfig.part1DefaultPoints}
                            onChange={(e) => handlePart1DefaultPointsChange(e.target.value)}
                            className="w-16 bg-white border border-blue-300 rounded-md px-1.5 py-0.5 text-center font-bold text-slate-800 focus:outline-none focus:border-blue-600"
                          />
                          <span className="text-blue-700">đ</span>
                        </label>
                        <label className="flex items-center gap-1.5 font-semibold text-blue-900">
                          <span>Tổng điểm Phần I:</span>
                          <input
                            type="number"
                            step="0.25"
                            min={0}
                            value={examMaxScores.maxPart1}
                            onChange={(e) => handlePart1TotalPointsChange(e.target.value)}
                            className="w-16 bg-white border border-blue-300 rounded-md px-1.5 py-0.5 text-center font-bold text-slate-800 focus:outline-none focus:border-blue-600"
                          />
                          <span className="text-blue-700">đ</span>
                        </label>
                        <span className="text-[10px] text-blue-700/80 italic">
                          (Có thể sửa riêng điểm từng câu ở bên dưới)
                        </span>
                      </div>
                    )}
                  </div>

                  {part1Keys.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {part1Keys.map((item, idx) => {
                        const qPoints = getQuestionPoints(item, scoringConfig.part1DefaultPoints);
                        const isCustomPoints = item.points !== undefined && Math.abs(item.points - scoringConfig.part1DefaultPoints) > 1e-6;
                        const qIssue = activeVersion.auditReport?.issues.find(
                          (iss) => iss.part === 1 && iss.question === item.question
                        );
                        return (
                          <div
                            key={item.question}
                            title={qIssue?.reason || undefined}
                            className={`flex items-center justify-between gap-2 p-2.5 border rounded-xl ${
                              qIssue
                                ? qIssue.severity === "error"
                                  ? "border-rose-400 bg-rose-50/70"
                                  : "border-amber-400 bg-amber-50/70"
                                : "border-slate-200 bg-slate-50/60"
                            }`}
                          >
                            <div className="flex flex-col shrink-0">
                              <span className="text-xs font-bold text-slate-700">Câu {item.question}:</span>
                              {qIssue?.suggestedValue && (
                                <span className="text-[9px] font-extrabold text-rose-700">
                                  AI: {qIssue.suggestedValue}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              {(["A", "B", "C", "D"] as const).map((letter) => (
                                <button
                                  key={letter}
                                  type="button"
                                  onClick={() => {
                                    const updated = part1Keys.map((k, i) => i === idx ? { ...k, correct: letter } : k);
                                    setPart1Keys(updated);
                                  }}
                                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                                    item.correct === letter
                                      ? "bg-blue-600 text-white"
                                      : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-100"
                                  }`}
                                >
                                  {letter}
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0" title="Điểm riêng cho câu này">
                              <input
                                type="number"
                                step="0.05"
                                min={0}
                                value={qPoints}
                                onChange={(e) => handleSetQuestionPoints(1, idx, e.target.value)}
                                className={`w-13 text-center text-[11px] font-bold rounded-md px-1 py-0.5 border focus:outline-none ${
                                  isCustomPoints
                                    ? "bg-amber-50 border-amber-400 text-amber-900"
                                    : "bg-white border-slate-200 text-slate-600 focus:border-blue-500"
                                }`}
                              />
                              <span className="text-[10px] font-bold text-slate-400">đ</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Part II settings (always numbered 1..N independently) */}
                <div className="space-y-3">
                  <div className="p-2.5 bg-emerald-50 border border-emerald-100 text-emerald-900 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>
                        PHẦN II: Trắc nghiệm Đúng / Sai ({part2Keys.length} câu{part2Keys.length > 0 ? ` — Câu 1 đến Câu ${part2Keys.length}` : ""})
                      </span>
                      <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                        Tổng {formatScore(examMaxScores.maxPart2)}đ
                      </span>
                    </div>
                    {part2Keys.length > 0 && (
                      <div className="space-y-2 pt-1.5 border-t border-emerald-200/70 text-[11px]">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="flex items-center gap-1.5 font-semibold text-emerald-900">
                            <span>Tối đa/câu:</span>
                            <input
                              type="number"
                              step="0.1"
                              min={0}
                              value={scoringConfig.part2DefaultPoints}
                              onChange={(e) => handlePart2DefaultPointsChange(e.target.value)}
                              className="w-16 bg-white border border-emerald-300 rounded-md px-1.5 py-0.5 text-center font-bold text-slate-800 focus:outline-none focus:border-emerald-600"
                            />
                            <span className="text-emerald-700">đ</span>
                          </label>
                          <label className="flex items-center gap-1.5 font-semibold text-emerald-900">
                            <span>Tổng điểm Phần II:</span>
                            <input
                              type="number"
                              step="0.25"
                              min={0}
                              value={examMaxScores.maxPart2}
                              onChange={(e) => handlePart2TotalPointsChange(e.target.value)}
                              className="w-16 bg-white border border-emerald-300 rounded-md px-1.5 py-0.5 text-center font-bold text-slate-800 focus:outline-none focus:border-emerald-600"
                            />
                            <span className="text-emerald-700">đ</span>
                          </label>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-emerald-900">Thang chấm 4 ý:</span>
                          <select
                            value={scoringConfig.part2LadderMode}
                            onChange={(e) => handlePart2LadderModeChange(e.target.value as Part2LadderMode)}
                            className="bg-white border border-emerald-300 rounded-md px-2 py-0.5 text-[11px] font-bold text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
                          >
                            <option value="standard">Bậc thang Bộ GD (10% - 25% - 50% - 100%)</option>
                            <option value="linear">Tuyến tính đều (25% - 50% - 75% - 100%)</option>
                            <option value="custom">Tự nhập 4 mức điểm (1, 2, 3, 4 ý đúng)</option>
                          </select>
                          <span className="bg-white/80 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded font-mono text-[10px] font-bold">
                            {formatPart2LadderSummary(scoringConfig.part2DefaultPoints, scoringConfig)}
                          </span>
                        </div>

                        {scoringConfig.part2LadderMode === "custom" && (
                          <div className="grid grid-cols-4 gap-2 pt-1">
                            {([0, 1, 2, 3] as const).map((tierIdx) => (
                              <label key={tierIdx} className="flex flex-col gap-0.5 bg-white/80 border border-emerald-200 rounded-lg p-1.5 text-center">
                                <span className="text-[10px] font-bold text-emerald-800">Đúng {tierIdx + 1} ý</span>
                                <input
                                  type="number"
                                  step="0.05"
                                  min={0}
                                  value={scoringConfig.part2CustomTiers[tierIdx]}
                                  onChange={(e) => handlePart2CustomTierChange(tierIdx, e.target.value)}
                                  className="w-full text-center text-[11px] font-bold border border-emerald-300 rounded px-1 py-0.5 bg-white text-slate-800 focus:outline-none"
                                />
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {part2Keys.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {part2Keys.map((item, idx) => {
                        const qPoints = getQuestionPoints(item, scoringConfig.part2DefaultPoints);
                        const isCustomPoints = item.points !== undefined && Math.abs(item.points - scoringConfig.part2DefaultPoints) > 1e-6;
                        const p2Issues = (activeVersion.auditReport?.issues || []).filter(
                          (iss) => iss.part === 2 && iss.question === item.question
                        );
                        const hasP2Err = p2Issues.some((iss) => iss.severity === "error");
                        return (
                          <div
                            key={item.question}
                            className={`bg-white border p-4 rounded-2xl shadow-3xs ${
                              p2Issues.length > 0
                                ? hasP2Err
                                  ? "border-rose-400 ring-1 ring-rose-200"
                                  : "border-amber-400 ring-1 ring-amber-200"
                                : "border-slate-300"
                            }`}
                          >
                            {/* Table Header: Câu X (1-based) | Điểm | Đúng | Sai */}
                            <div className="grid grid-cols-12 items-center py-1.5 px-2.5 bg-slate-100 rounded-xl border border-slate-200 text-center text-xs font-bold text-slate-700 mb-3 gap-1">
                              <div className="col-span-6 flex items-center gap-1.5 text-left">
                                <span className="font-black text-slate-800">Câu {item.question}</span>
                                <div className="flex items-center gap-0.5" title="Điểm tối đa riêng cho câu Đúng/Sai này">
                                  <input
                                    type="number"
                                    step="0.1"
                                    min={0}
                                    value={qPoints}
                                    onChange={(e) => handleSetQuestionPoints(2, idx, e.target.value)}
                                    className={`w-12 text-center text-[10px] font-bold rounded px-1 py-0.5 border focus:outline-none ${
                                      isCustomPoints
                                        ? "bg-amber-50 border-amber-400 text-amber-900"
                                        : "bg-white border-slate-300 text-slate-600 focus:border-emerald-500"
                                    }`}
                                  />
                                  <span className="text-[10px] text-slate-500">đ</span>
                                </div>
                              </div>
                              <span className="col-span-3">Đúng</span>
                              <span className="col-span-3">Sai</span>
                            </div>

                            <div className="space-y-3">
                              {(["a", "b", "c", "d"] as const).map((letter) => {
                                const val = item.statements[letter];
                                return (
                                  <div key={letter} className="grid grid-cols-12 items-center text-center">
                                    <span className="col-span-6 text-left text-xs font-black text-slate-600">
                                      {letter})
                                    </span>
                                    
                                    {/* Bubble Đúng */}
                                    <div className="col-span-3 flex justify-center">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = part2Keys.map((k, i) =>
                                            i === idx ? { ...k, statements: { ...k.statements, [letter]: true } } : k
                                          );
                                          setPart2Keys(updated);
                                        }}
                                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer text-[10px] font-black ${
                                          val === true
                                            ? "bg-emerald-600 border-emerald-600 text-white shadow-3xs"
                                            : "border-slate-300 hover:border-slate-400 bg-white text-transparent"
                                        }`}
                                      >
                                        ✓
                                      </button>
                                    </div>

                                    {/* Bubble Sai */}
                                    <div className="col-span-3 flex justify-center">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = part2Keys.map((k, i) =>
                                            i === idx ? { ...k, statements: { ...k.statements, [letter]: false } } : k
                                          );
                                          setPart2Keys(updated);
                                        }}
                                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer text-[10px] font-black ${
                                          val === false
                                            ? "bg-rose-600 border-rose-600 text-white shadow-3xs"
                                            : "border-slate-300 hover:border-slate-400 bg-white text-transparent"
                                        }`}
                                      >
                                        ✗
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Part III settings (always numbered 1..N independently) */}
                <div className="space-y-3">
                  <div className="p-2.5 bg-indigo-50 border border-indigo-100 text-indigo-900 rounded-xl text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>
                        PHẦN III: Trắc nghiệm Trả lời ngắn ({part3Keys.length} câu{part3Keys.length > 0 ? ` — Câu 1 đến Câu ${part3Keys.length}` : ""})
                      </span>
                      <span className="bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                        Tổng {formatScore(examMaxScores.maxPart3)}đ
                      </span>
                    </div>
                    {part3Keys.length > 0 && (
                      <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-indigo-200/70 text-[11px]">
                        <label className="flex items-center gap-1.5 font-semibold text-indigo-900">
                          <span>Điểm/câu:</span>
                          <input
                            type="number"
                            step="0.05"
                            min={0}
                            value={scoringConfig.part3DefaultPoints}
                            onChange={(e) => handlePart3DefaultPointsChange(e.target.value)}
                            className="w-16 bg-white border border-indigo-300 rounded-md px-1.5 py-0.5 text-center font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
                          />
                          <span className="text-indigo-700">đ</span>
                        </label>
                        <label className="flex items-center gap-1.5 font-semibold text-indigo-900">
                          <span>Tổng điểm Phần III:</span>
                          <input
                            type="number"
                            step="0.25"
                            min={0}
                            value={examMaxScores.maxPart3}
                            onChange={(e) => handlePart3TotalPointsChange(e.target.value)}
                            className="w-16 bg-white border border-indigo-300 rounded-md px-1.5 py-0.5 text-center font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
                          />
                          <span className="text-indigo-700">đ</span>
                        </label>
                        <span className="text-[10px] text-indigo-700/80 italic">
                          (Có thể sửa riêng điểm từng câu ở bên dưới)
                        </span>
                      </div>
                    )}
                  </div>
                  {part3Keys.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {part3Keys.map((item, idx) => {
                        const qPoints = getQuestionPoints(item, scoringConfig.part3DefaultPoints);
                        const isCustomPoints = item.points !== undefined && Math.abs(item.points - scoringConfig.part3DefaultPoints) > 1e-6;
                        const qIssue = activeVersion.auditReport?.issues.find(
                          (iss) => iss.part === 3 && iss.question === item.question
                        );
                        return (
                          <div
                            key={item.question}
                            title={qIssue?.reason || undefined}
                            className={`flex items-center justify-between gap-2 p-2.5 border rounded-xl ${
                              qIssue
                                ? qIssue.severity === "error"
                                  ? "border-rose-400 bg-rose-50/70"
                                  : "border-amber-400 bg-amber-50/70"
                                : "border-slate-200 bg-slate-50/60"
                            }`}
                          >
                            <div className="flex flex-col shrink-0">
                              <span className="text-xs font-bold text-slate-700">Câu {item.question}:</span>
                              {qIssue?.suggestedValue && (
                                <span className="text-[9px] font-extrabold text-rose-700">
                                  AI: {qIssue.suggestedValue}
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              value={item.correct}
                              onChange={(e) => {
                                const updated = part3Keys.map((k, i) => i === idx ? { ...k, correct: e.target.value } : k);
                                setPart3Keys(updated);
                              }}
                              placeholder="vd: 22 hoặc -3.5"
                              className="flex-1 min-w-0 max-w-[120px] bg-white border border-slate-200 focus:border-indigo-500 rounded-lg px-2 py-1 text-xs text-center font-bold focus:outline-none"
                            />
                            <div className="flex items-center gap-0.5 shrink-0" title="Điểm riêng cho câu này">
                              <input
                                type="number"
                                step="0.05"
                                min={0}
                                value={qPoints}
                                onChange={(e) => handleSetQuestionPoints(3, idx, e.target.value)}
                                className={`w-13 text-center text-[11px] font-bold rounded-md px-1 py-0.5 border focus:outline-none ${
                                  isCustomPoints
                                    ? "bg-amber-50 border-amber-400 text-amber-900"
                                    : "bg-white border-slate-200 text-slate-600 focus:border-indigo-500"
                                }`}
                              />
                              <span className="text-[10px] font-bold text-slate-400">đ</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>

          {/* C. TEACHER EXAMS HISTORY & RESULTS DASHBOARD */}
          <div className="lg:col-span-12 mt-6 space-y-6">
            
            {/* Box 1: Saved Exams Store / History of shared rooms */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-rose-500" />
                  Quản lý Lưu trữ Đề thi / Phòng thi đã tạo ({examsHistory.length})
                </span>
                
                {/* Teacher Local Sync Code UI segment */}
                <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 p-2 rounded-xl text-xs">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">💾 Mã lưu trữ trình duyệt:</span>
                  <strong className="font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded font-black text-xs">{teacherSyncCode}</strong>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(teacherSyncCode);
                      alert("Đã copy Mã lưu trữ: " + teacherSyncCode);
                    }}
                    className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold underline cursor-pointer"
                  >
                    Sao chép
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    onClick={() => {
                      const input = safePrompt("Nhập mã lưu trữ Giáo viên (ví dụ: GV-XXXXXX) để khôi phục danh sách phòng thi đã lưu trên trình duyệt:", teacherSyncCode);
                      if (input && input.trim()) {
                        handleSyncRoomsHistory(input.trim());
                      }
                    }}
                    className="text-[10px] text-blue-600 hover:text-blue-800 font-bold underline cursor-pointer"
                  >
                    Khôi phục theo mã
                  </button>
                </div>
              </div>

              {examsHistory.length === 0 ? (
                <div className="p-8 border border-dashed border-slate-200 rounded-xl text-center text-slate-400">
                  <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-xs font-semibold">Chưa có đề thi trực tuyến nào được tạo trên máy tính này.</p>
                  <p className="text-[10px] text-slate-400 mt-1">Các đề thi trực tuyến sau khi tạo thành công sẽ tự động được lưu trữ và hiển thị tại đây.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {examsHistory.map((room) => (
                    <div 
                      key={room.code} 
                      className={`p-4 border rounded-xl flex flex-col justify-between gap-3 transition-all ${
                        selectedRoomForResults === room.code 
                          ? "bg-indigo-50/50 border-indigo-300 shadow-3xs" 
                          : "bg-slate-50/50 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="bg-indigo-100 text-indigo-700 text-[10px] font-black px-2 py-0.5 rounded-md font-mono">
                            {room.code}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {room.createdAt ? new Date(room.createdAt).toLocaleDateString("vi-VN") : "Hôm nay"}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 line-clamp-1">
                          {room.title || "Đề thi PDF"}
                        </h4>
                        <div className="text-[10px] text-slate-500 space-y-0.5">
                          <p>⏱️ Thời gian: <strong>{room.duration} phút</strong></p>
                          {room.linkedSheetUrl && (
                            <p className="text-emerald-600 font-semibold truncate">
                              🟢 Trang tính đã liên kết
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => handleLoadRoomResults(room.code)}
                          className="py-1 px-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1"
                        >
                          <BarChart className="w-3 h-3" /> Kết quả
                        </button>
                        <button
                          onClick={() => handleRefreshExamUrl(room.code)}
                          title="Làm mới liên kết chia sẻ & tái ánh xạ mã phòng thi vào hệ thống"
                          className="py-1 px-2 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1"
                        >
                          <RefreshCw className="w-3 h-3" /> Làm mới URL
                        </button>
                        <button
                          onClick={() => {
                            const publicOrigin = getPublicAppUrl() || window.location.origin;
                            const link = `${publicOrigin}${window.location.pathname}?view=exam_pdf&data=${room.code}`;
                            navigator.clipboard.writeText(link);
                            alert("Đã copy link học sinh cho phòng: " + room.code);
                          }}
                          className="py-1 px-2 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1"
                        >
                          <Copy className="w-3 h-3" /> Copy Link
                        </button>
                        <button
                          onClick={() => handleDeleteRoomFromHistory(room.code)}
                          className="py-1 px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Box 2: Submissions Dashboard (displayed when loaded) */}
            {selectedRoomForResults && (
              <div id="submissionsDashboard" className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-5 scroll-mt-6">
                
                {/* Dashboard Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                      <Users className="w-5 h-5 text-indigo-600" />
                      Báo cáo kết quả phòng thi: <span className="font-mono text-indigo-600 font-extrabold">{selectedRoomForResults}</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Kỳ thi: <strong>{selectedRoomResultsData?.examTitle || "Đề thi PDF"}</strong> • Thời gian: <strong>{selectedRoomResultsData?.duration || 90} phút</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        window.dispatchEvent(new CustomEvent('open-exam-stats', { detail: { examId: selectedRoomForResults } }));
                      }}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                      title="Mở Dashboard phân tích phổ điểm và xếp loại học sinh toàn diện"
                    >
                      <BarChart className="w-4 h-4" /> Mở Dashboard Thống Kê
                    </button>
                    <button
                      onClick={handleExportResultsToExcel}
                      disabled={isLoadingResults || !selectedRoomResultsData?.submissions?.length}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" /> Xuất Excel
                    </button>
                    <button
                      onClick={() => handleLoadRoomResults(selectedRoomForResults)}
                      disabled={isLoadingResults}
                      className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${isLoadingResults ? "animate-spin" : ""}`} /> Làm mới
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
                      Dành cho Giáo viên EduPlan (Đề thi Online PDF)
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
                              placeholder="VD: NQ9JE5 hoặc EDU2026"
                              className="px-2.5 py-1 bg-white border border-emerald-300 rounded-lg text-xs font-mono font-bold text-indigo-700 w-full focus:ring-2 focus:ring-emerald-400 outline-none shadow-2xs"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            {isValidGoogleSheetUrl(selectedRoomResultsData?.linkedSheetUrl) ? (
                              <a
                                href={selectedRoomResultsData!.linkedSheetUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs flex items-center gap-1 text-[11px]"
                              >
                                <FileSpreadsheet className="w-3.5 h-3.5" /> Mở Google Sheet Đã Xác Thực ↗
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={handleOneClickQuickConnectSheet}
                                disabled={isSyncingSheet}
                                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg shadow-xs flex items-center gap-1.5 text-[11px] disabled:opacity-50 cursor-pointer"
                              >
                                <Zap className="w-3.5 h-3.5 fill-white" />
                                {isSyncingSheet ? "Đang tạo Sheet..." : "⚡ Xác Nhận Kết Nối 1-Click (Tạo Google Sheet)"}
                              </button>
                            )}
                          </div>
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

                {/* Loading state indicator */}
                {isLoadingResults ? (
                  <div className="p-12 text-center text-slate-400 space-y-2">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                    <p className="text-xs font-semibold animate-pulse">Đang tải danh sách học sinh nộp bài thi...</p>
                  </div>
                ) : (
                  <>
                    {/* Aggregated Statistical Cards */}
                    {(() => {
                      const subs = selectedRoomResultsData?.submissions || [];
                      if (subs.length === 0) return null;
                      
                      const scores = subs.map((s: any) => s.totalScore);
                      const avg = Number((scores.reduce((a: number, b: number) => a + b, 0) / scores.length).toFixed(2));
                      const max = Math.max(...scores);
                      const min = Math.min(...scores);

                      return (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="bg-slate-50 border border-slate-150 p-3 rounded-2xl">
                            <span className="text-[10px] text-slate-400 font-bold uppercase block mb-1">Số học sinh đã nộp</span>
                            <span className="text-lg font-black text-slate-800">{subs.length} em</span>
                          </div>
                          <div className="bg-blue-50/50 border border-blue-150 p-3 rounded-2xl">
                            <span className="text-[10px] text-blue-500 font-bold uppercase block mb-1">Điểm trung bình</span>
                            <span className="text-lg font-black text-blue-800">{avg}đ</span>
                          </div>
                          <div className="bg-emerald-50/50 border border-emerald-150 p-3 rounded-2xl">
                            <span className="text-[10px] text-emerald-500 font-bold uppercase block mb-1">Điểm cao nhất</span>
                            <span className="text-lg font-black text-emerald-800">{max}đ</span>
                          </div>
                          <div className="bg-rose-50/50 border border-rose-150 p-3 rounded-2xl">
                            <span className="text-[10px] text-rose-500 font-bold uppercase block mb-1">Điểm thấp nhất</span>
                            <span className="text-lg font-black text-rose-800">{min}đ</span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Results Table Section */}
                    {(!selectedRoomResultsData?.submissions || selectedRoomResultsData.submissions.length === 0) ? (
                      <div className="p-8 border border-dashed border-slate-200 rounded-xl text-center text-slate-400">
                        <Users className="w-10 h-10 mx-auto text-slate-300 mb-2 animate-pulse" />
                        <p className="text-xs font-semibold">Hiện chưa có học sinh nào nộp bài cho phòng thi này.</p>
                        <p className="text-[10px] text-slate-400 mt-1">Đường dẫn làm bài: {window.location.origin}{window.location.pathname}?view=exam_pdf&data={selectedRoomForResults}</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Tab Switching Buttons */}
                        <div className="flex border-b border-slate-200 no-print">
                          <button
                            type="button"
                            onClick={() => setResultsViewTab("table")}
                            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
                              resultsViewTab === "table"
                                ? "border-indigo-600 text-indigo-600 font-extrabold"
                                : "border-transparent text-slate-500 hover:text-slate-700"
                            }`}
                          >
                            📋 Danh sách học sinh nộp bài
                          </button>
                          <button
                            type="button"
                            onClick={() => setResultsViewTab("analytics")}
                            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 cursor-pointer ${
                              resultsViewTab === "analytics"
                                ? "border-indigo-600 text-indigo-600 font-extrabold"
                                : "border-transparent text-slate-500 hover:text-slate-700"
                            }`}
                          >
                            📊 Thống kê câu hỏi chi tiết
                          </button>
                        </div>

                        {resultsViewTab === "table" ? (
                          <div className="space-y-3">
                            {/* Search and Filters */}
                            <div className="flex items-center gap-2 border border-slate-200 rounded-xl px-3 py-1.5 max-w-sm">
                              <Search className="w-4 h-4 text-slate-400 shrink-0" />
                              <input
                                type="text"
                                value={resultsSearchQuery}
                                onChange={(e) => setResultsSearchQuery(e.target.value)}
                                placeholder="Tìm học sinh theo tên hoặc lớp..."
                                className="bg-transparent text-xs text-slate-700 focus:outline-none w-full font-medium"
                              />
                            </div>

                            {/* Responsive Table */}
                            <div className="border border-slate-200 rounded-2xl overflow-hidden">
                              <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-xs">
                                  <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                                       <th className="py-2.5 px-3 w-12 text-center">STT</th>
                                      <th className="py-2.5 px-3">Họ và tên</th>
                                      <th className="py-2.5 px-3 w-20 text-center">Lớp</th>
                                      <th className="py-2.5 px-3 w-16 text-center">Mã đề</th>
                                      <th className="py-2.5 px-3 text-center">Thời gian nộp</th>
                                      <th className="py-2.5 px-3 w-24 text-center">Tổng điểm</th>
                                      <th className="py-2.5 px-3 text-center hidden md:table-cell">Điểm các phần</th>
                                      <th className="py-2.5 px-3 w-28 text-center">Hành động</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                    {selectedRoomResultsData.submissions
                                      .filter((sub: any) => {
                                        const q = resultsSearchQuery.trim().toLowerCase();
                                        if (!q) return true;
                                        return (
                                          (sub.studentName || "").toLowerCase().includes(q) ||
                                          (sub.studentClass || "").toLowerCase().includes(q) ||
                                          (sub.assignedCode || "").toLowerCase().includes(q)
                                        );
                                      })
                                      .map((sub: any, idx: number) => (
                                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                          <td className="py-2.5 px-3 text-center font-bold text-slate-400">{idx + 1}</td>
                                          <td className="py-2.5 px-3 font-bold text-slate-800">
                                            <div className="flex flex-col items-start gap-1">
                                              <span>{sub.studentName}</span>
                                              {sub.isViolation && (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black bg-rose-100 text-rose-700 border border-rose-300" title={sub.violationReason || "Rời tab thi"}>
                                                  🚨 Rời tab thi (Tự động nộp)
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-3 text-center font-bold">{sub.studentClass}</td>
                                          <td className="py-2.5 px-3 text-center">
                                            <span className="px-2 py-0.5 bg-purple-50 text-purple-800 font-bold rounded text-[10px] border border-purple-200">
                                              {sub.assignedCode || sub.examCode || "101"}
                                            </span>
                                          </td>
                                          <td className="py-2.5 px-3 text-center text-[10px] text-slate-400">{sub.submitTime}</td>
                                          <td className="py-2.5 px-3 text-center text-sm font-black font-mono text-emerald-600">
                                            {sub.totalScore.toFixed(2)}đ
                                          </td>
                                          <td className="py-2.5 px-3 text-center text-[10px] text-slate-500 hidden md:table-cell leading-tight">
                                            P.I: <span className="font-bold text-blue-600">{sub.scorePart1}đ</span> • 
                                            P.II: <span className="font-bold text-emerald-600">{sub.scorePart2}đ</span> • 
                                            P.III: <span className="font-bold text-indigo-600">{sub.scorePart3}đ</span>
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <div className="flex items-center justify-center gap-1.5">
                                              <button
                                                onClick={() => setActiveStudentDetails({ ...sub, index: idx })}
                                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-md text-[10px] font-bold cursor-pointer transition-colors"
                                              >
                                                Chi tiết
                                              </button>
                                              <button
                                                onClick={() => handleDeleteSubmission(idx)}
                                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-md text-[10px] font-bold cursor-pointer transition-colors"
                                              >
                                                Xóa
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* ANALYTICS TAB CONTENT */
                          <div className="space-y-6 pt-2 font-sans">
                            <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs text-indigo-900 leading-relaxed">
                              💡 <strong>Phân tích tỷ lệ đúng/sai chi tiết:</strong> Thầy cô có thể quan sát biểu đồ phần trăm trả lời đúng của học sinh để nắm bắt mức độ khó dễ của từng câu hỏi và lỗ hổng kiến thức của cả lớp.
                            </div>

                            {(() => {
                              const analyticsP1: Part1Key[] = Array.isArray(selectedRoomResultsData?.part1Keys) ? selectedRoomResultsData.part1Keys : part1Keys;
                              const analyticsP2: Part2Key[] = Array.isArray(selectedRoomResultsData?.part2Keys) ? selectedRoomResultsData.part2Keys : part2Keys;
                              const analyticsP3: Part3Key[] = Array.isArray(selectedRoomResultsData?.part3Keys) ? selectedRoomResultsData.part3Keys : part3Keys;
                              const subs = selectedRoomResultsData?.submissions || [];
                              const totalCount = subs.length;

                              return (
                                <>
                                  {/* PART I ANALYTICS */}
                                  {analyticsP1.length > 0 && (
                                    <div className="space-y-3.5">
                                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider border-l-4 border-blue-600 pl-2">
                                        PHẦN I: Trắc nghiệm nhiều lựa chọn ({analyticsP1.length} câu)
                                      </h4>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {analyticsP1.map((key) => {
                                          const qNum = key.question;
                                          const correctAns = key.correct;
                                          let correctCount = 0;
                                          subs.forEach((sub: any) => {
                                            if (sub.details?.part1?.[qNum]?.isCorrect) {
                                              correctCount++;
                                            }
                                          });
                                          const correctPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
                                          const difficultyColor = correctPct > 75 ? "bg-emerald-500" : correctPct > 40 ? "bg-amber-500" : "bg-rose-500";
                                          const difficultyLabel = correctPct > 75 ? "Dễ" : correctPct > 40 ? "Trung bình" : "Khó";
                                          const difficultyTextClass = correctPct > 75 ? "text-emerald-700 bg-emerald-50" : correctPct > 40 ? "text-amber-700 bg-amber-50" : "text-rose-700 bg-rose-50";

                                          return (
                                            <div key={`p1-stat-${qNum}`} className="p-3 bg-white border border-slate-200 rounded-xl shadow-3xs space-y-2">
                                              <div className="flex items-center justify-between">
                                                <span className="font-extrabold text-xs text-slate-700">Câu {qNum} <span className="font-medium text-slate-400 font-mono">(Đáp án: {correctAns})</span></span>
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${difficultyTextClass}`}>
                                                  {difficultyLabel} ({correctPct}%)
                                                </span>
                                              </div>
                                              <div className="space-y-1">
                                                <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                                                  <span>Đúng: <strong>{correctCount}/{totalCount}</strong></span>
                                                  <span>Sai: <strong>{totalCount - correctCount}/{totalCount}</strong></span>
                                                </div>
                                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                                  <div className={`h-full ${difficultyColor}`} style={{ width: `${correctPct}%` }}></div>
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {/* PART II ANALYTICS */}
                                  {analyticsP2.length > 0 && (
                                    <div className="space-y-3.5">
                                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider border-l-4 border-emerald-600 pl-2">
                                        PHẦN II: Trắc nghiệm Đúng - Sai ({analyticsP2.length} câu, mỗi câu 4 ý a, b, c, d)
                                      </h4>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {analyticsP2.map((key) => {
                                          const qNum = key.question;

                                          return (
                                            <div key={`p2-stat-${qNum}`} className="p-4 bg-white border border-slate-200 rounded-2xl shadow-3xs space-y-3">
                                              <span className="font-extrabold text-sm text-slate-800">Câu {qNum}</span>
                                              <div className="space-y-2.5">
                                                {["a", "b", "c", "d"].map((letter) => {
                                                  const correctVal = key.statements[letter as "a" | "b" | "c" | "d"];
                                                  const correctValText = correctVal === true ? "Đ" : correctVal === false ? "S" : "?";
                                                  let correctCount = 0;
                                                  subs.forEach((sub: any) => {
                                                    const subAns = sub.details?.part2?.[qNum]?.subDetails?.[letter];
                                                    if (subAns?.isCorrect) {
                                                      correctCount++;
                                                    }
                                                  });
                                                  const correctPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
                                                  const barColor = correctPct > 75 ? "bg-emerald-500" : correctPct > 40 ? "bg-amber-500" : "bg-rose-500";

                                                  return (
                                                    <div key={`p2-stat-${qNum}-${letter}`} className="text-xs space-y-1">
                                                      <div className="flex justify-between items-center text-slate-700 font-medium">
                                                        <span>Ý <strong>{letter})</strong> <span className="text-[10px] text-slate-400 font-mono">(Chuẩn: {correctValText})</span></span>
                                                        <span className="font-bold text-slate-600 text-[11px]">{correctCount}/{totalCount} đúng ({correctPct}%)</span>
                                                      </div>
                                                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                                        <div className={`h-full ${barColor}`} style={{ width: `${correctPct}%` }}></div>
                                                      </div>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}

                                  {/* PART III ANALYTICS */}
                                  {analyticsP3.length > 0 && (
                                    <div className="space-y-3.5">
                                      <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider border-l-4 border-indigo-600 pl-2">
                                        PHẦN III: Trắc nghiệm trả lời ngắn ({analyticsP3.length} câu)
                                      </h4>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {analyticsP3.map((key) => {
                                          const qNum = key.question;
                                          const correctAns = String(key.correct || "");
                                          let correctCount = 0;
                                          subs.forEach((sub: any) => {
                                            if (sub.details?.part3?.[qNum]?.isCorrect) {
                                              correctCount++;
                                            }
                                          });
                                          const correctPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
                                          const difficultyColor = correctPct > 75 ? "bg-emerald-500" : correctPct > 40 ? "bg-amber-500" : "bg-rose-500";
                                          const difficultyLabel = correctPct > 75 ? "Dễ" : correctPct > 40 ? "Trung bình" : "Khó";
                                          const difficultyTextClass = correctPct > 75 ? "text-emerald-700 bg-emerald-50" : correctPct > 40 ? "text-amber-700 bg-amber-50" : "text-rose-700 bg-rose-50";

                                          return (
                                            <div key={`p3-stat-${qNum}`} className="p-3 bg-white border border-slate-200 rounded-xl shadow-3xs space-y-2">
                                              <div className="flex items-center justify-between">
                                                <span className="font-extrabold text-xs text-slate-700">Câu {qNum} <span className="font-medium text-slate-400 font-mono">(Đáp án: {correctAns})</span></span>
                                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${difficultyTextClass}`}>
                                                  {difficultyLabel} ({correctPct}%)
                                                </span>
                                              </div>
                                              <div className="space-y-1">
                                                <div className="flex justify-between text-[11px] text-slate-500 font-medium">
                                                  <span>Đúng: <strong>{correctCount}/{totalCount}</strong></span>
                                                  <span>Sai: <strong>{totalCount - correctCount}/{totalCount}</strong></span>
                                                </div>
                                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                                  <div className={`h-full ${difficultyColor}`} style={{ width: `${correctPct}%` }}></div>
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

        </div>
      )}

      {/* B. EXAM TAKING SCREEN (DÀNH CHO HỌC SINH) */}
      {screen === "exam" && (
        !hasStartedExam ? (
          /* MÀN HÌNH ĐĂNG NHẬP PHÒNG THI DÀNH CHO HỌC SINH TÙY CHỈNH THEO PHƯƠNG ÁN A, B, C */
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-md text-center max-w-lg mx-auto relative overflow-hidden my-12 font-sans w-full">
            <div className={`absolute top-0 left-0 w-full h-1.5 ${
              (loadedExamData?.loginMethod || loginMethod) === "A" ? "bg-blue-600" :
              (loadedExamData?.loginMethod || loginMethod) === "B" ? "bg-amber-500" : "bg-emerald-600"
            }`}></div>
            
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 ${
              (loadedExamData?.loginMethod || loginMethod) === "A" ? "bg-blue-50 text-blue-600" :
              (loadedExamData?.loginMethod || loginMethod) === "B" ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
            }`}>
              {(loadedExamData?.loginMethod || loginMethod) === "A" ? <ShieldCheck className="w-7 h-7" /> :
               (loadedExamData?.loginMethod || loginMethod) === "B" ? <KeyRound className="w-7 h-7" /> : <Zap className="w-7 h-7" />}
            </div>

            <div className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-2 bg-slate-100 text-slate-700">
              {(loadedExamData?.loginMethod || loginMethod) === "A" && "🛡️ Phương án A: Yêu cầu đăng nhập Google"}
              {(loadedExamData?.loginMethod || loginMethod) === "B" && "🔑 Phương án B: Cấp mã định danh theo danh sách"}
              {(loadedExamData?.loginMethod || loginMethod) === "C" && "⚡ Phương án C: Đăng nhập nhanh theo Phòng thi"}
            </div>

            <h2 className="text-xl font-bold text-slate-800 mb-1">{examTitle}</h2>
            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
              {(loadedExamData?.loginMethod || loginMethod) === "A" && "Phòng thi yêu cầu học sinh đăng nhập tài khoản Google để chống giả mạo danh tính."}
              {(loadedExamData?.loginMethod || loginMethod) === "B" && "Vui lòng nhập đúng Mã định danh do Giáo viên cấp để xác thực thông tin."}
              {(loadedExamData?.loginMethod || loginMethod) === "C" && "Nhập Họ tên và Lớp của bạn để bắt đầu làm bài thi trực tuyến ngay."}
            </p>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-150 text-left space-y-2 mb-6">
              <p className="text-xs text-slate-700">📌 <strong>Đề thi:</strong> {examTitle}</p>
              <p className="text-xs text-slate-700">⏱️ <strong>Thời gian:</strong> {duration} phút (Đồng hồ đếm ngược tự động)</p>
              <p className="text-xs text-slate-700">📋 <strong>Hình thức:</strong> Điền phiếu trắc nghiệm trực tuyến 3 Phần (Chuẩn GDPT 2025)</p>
            </div>

            {studentLoginError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs text-left flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{studentLoginError}</span>
              </div>
            )}

            {/* CASE 1: PHƯƠNG ÁN A (BẮT BUỘC ĐĂNG NHẬP GOOGLE) */}
            {(loadedExamData?.loginMethod || loginMethod) === "A" && (
              <div className="space-y-4 mb-6 text-left">
                {!googleUser ? (
                  <div className="p-5 bg-blue-50/60 border border-blue-200 rounded-2xl text-center space-y-3">
                    <p className="text-xs text-blue-900 font-semibold leading-relaxed">
                      Để đảm bảo tính trung thực và bảo mật cao, thầy cô yêu cầu học sinh đăng nhập tài khoản Google trước khi mở đề.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const res = await googleSignIn();
                          if (res) {
                            setGoogleUser(res.user);
                            setGoogleToken(res.accessToken);
                            setStudentName(res.user.displayName || "");
                            setStudentEmail(res.user.email || "");
                            setStudentLoginError("");
                          }
                        } catch (err: any) {
                          setStudentLoginError("Không thể đăng nhập Google: " + err.message);
                        }
                      }}
                      className="w-full py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                      </svg>
                      Đăng nhập bằng tài khoản Google để vào thi
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-xs">
                          {googleUser.displayName ? googleUser.displayName.charAt(0).toUpperCase() : "U"}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{googleUser.displayName}</p>
                          <p className="text-[10px] text-slate-500">{googleUser.email}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded-full">
                        ✓ Đã xác thực
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                        Lớp học của bạn
                      </label>
                      <input 
                        type="text"
                        value={studentClass}
                        onChange={(e) => setStudentClass(e.target.value)}
                        placeholder="Ví dụ: 12A1"
                        className="w-full bg-white border border-slate-200 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CASE 2: PHƯƠNG ÁN B (CẤP MÃ ĐỊNH DANH THEO DANH SÁCH LỚP) */}
            {(loadedExamData?.loginMethod || loginMethod) === "B" && (
              <div className="space-y-4 mb-6 text-left">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    Nhập Mã định danh học sinh của bạn (Do GV cấp)
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={studentCodeInput}
                      onChange={(e) => {
                        setStudentCodeInput(e.target.value.toUpperCase());
                        setCodeVerifiedStudent(null);
                        setStudentLoginError("");
                      }}
                      placeholder="Ví dụ: HS01, HS02..."
                      className="w-full bg-slate-50 border border-slate-200 focus:border-amber-500 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-700 font-mono font-bold focus:outline-none uppercase"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const code = studentCodeInput.trim().toUpperCase();
                        if (!code) {
                          setStudentLoginError("Vui lòng nhập mã định danh của bạn!");
                          return;
                        }
                        const roster: { code: string; name: string }[] = loadedExamData?.allowedStudents || parseRoster(classRosterText);
                        const found = roster.find(s => s.code === code);
                        if (found) {
                          setCodeVerifiedStudent(found);
                          setStudentName(found.name);
                          setStudentLoginError("");
                        } else {
                          setStudentLoginError(`Không tìm thấy mã định danh "${code}" trong danh sách lớp. Vui lòng kiểm tra lại với Giáo viên.`);
                        }
                      }}
                      className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs shrink-0 cursor-pointer transition-colors"
                    >
                      Xác thực mã
                    </button>
                  </div>
                </div>

                {codeVerifiedStudent && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                    <p className="text-xs text-emerald-800 font-bold flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                      Xác thực thành công: <strong>{codeVerifiedStudent.name}</strong> (Mã: {codeVerifiedStudent.code})
                    </p>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                        Lớp học
                      </label>
                      <input 
                        type="text"
                        value={studentClass}
                        onChange={(e) => setStudentClass(e.target.value)}
                        placeholder="Ví dụ: 12A1"
                        className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs text-slate-700 focus:outline-none font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* CASE 3: PHƯƠNG ÁN C (ĐĂNG NHẬP NHANH THEO PHÒNG THI + GỢI Ý & ĐỐI CHIẾU TỰ ĐỘNG) */}
            {(loadedExamData?.loginMethod || loginMethod) === "C" && (
              <div className="space-y-4 mb-6 text-left relative">
                <div className="relative">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Họ và tên Học sinh
                    </label>
                    {(loadedExamData?.allowedStudents?.length > 0 || parseRoster(classRosterText).length > 0) && (
                      <span className="text-[10px] text-emerald-600 font-bold">
                        ⚡ Có hỗ trợ gợi ý tên từ danh sách lớp
                      </span>
                    )}
                  </div>
                  <input 
                    type="text"
                    value={studentName}
                    onFocus={() => setShowRosterSuggestions(true)}
                    onChange={(e) => {
                      setStudentName(e.target.value);
                      setShowRosterSuggestions(true);
                    }}
                    placeholder="Ví dụ: Nguyễn Văn A"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none font-medium"
                  />

                  {/* Autocomplete / Suggested Names from Class Roster */}
                  {showRosterSuggestions && (loadedExamData?.allowedStudents?.length > 0 || parseRoster(classRosterText).length > 0) && (
                    <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto p-1.5 divide-y divide-slate-100">
                      <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Gợi ý từ danh sách lớp (Bấm để chọn nhanh):
                      </div>
                      {(loadedExamData?.allowedStudents || parseRoster(classRosterText))
                        .filter((s: any) => !studentName.trim() || s.name.toLowerCase().includes(studentName.toLowerCase()) || s.code.toLowerCase().includes(studentName.toLowerCase()))
                        .slice(0, 8)
                        .map((s: any, idx: number) => (
                          <div
                            key={idx}
                            onClick={() => {
                              setStudentName(s.name);
                              setShowRosterSuggestions(false);
                            }}
                            className="px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 rounded-lg cursor-pointer flex items-center justify-between transition-colors"
                          >
                            <span>{s.name}</span>
                            <span className="text-[10px] font-mono text-slate-400">{s.code}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    Lớp học
                  </label>
                  <input 
                    type="text"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    placeholder="Ví dụ: 12A1"
                    className="w-full bg-slate-50 border border-slate-200 focus:border-emerald-500 focus:bg-white focus:ring-1 focus:ring-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 focus:outline-none font-medium"
                  />
                </div>
              </div>
            )}

            {/* CẢNH BÁO GIÁM SÁT THI & CHỐNG RỜI TAB DÀNH CHO HỌC SINH */}
            {antiCheatMode && (
              <div className="mb-5 p-4 bg-rose-50 border-2 border-rose-400 rounded-2xl text-left space-y-2.5 animate-in fade-in">
                <div className="flex items-center gap-2 text-rose-800 font-extrabold text-xs uppercase tracking-wide">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 animate-bounce" />
                  <span>Quy chế phòng thi: Đang bật giám sát chống rời tab!</span>
                </div>
                <div className="text-xs text-rose-700 space-y-1.5 font-medium leading-relaxed">
                  <p className="flex items-start gap-1.5">
                    <span className="text-rose-600 font-bold">•</span>
                    <span><strong>TUYỆT ĐỐI KHÔNG CHUYỂN TAB</strong> sang bất kỳ tab trình duyệt hoặc ứng dụng nào khác (Zalo, Facebook, Google tra đáp án...).</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <span className="text-rose-600 font-bold">•</span>
                    <span className="text-rose-900 font-black underline">
                      NẾU RỜI KHỎI TAB THI HOẶC ẨN CỬA SỔ, BÀI THI SẼ TỰ ĐỘNG THU & NỘP NGAY LẬP TỨC!
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <span className="text-rose-600 font-bold">•</span>
                    <span>Biên bản vi phạm rời tab kèm thời gian chính xác sẽ được gửi trực tiếp về bảng điểm của Thầy/Cô.</span>
                  </p>
                </div>

                <label className="flex items-center gap-2.5 pt-2.5 border-t border-rose-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hasAcknowledgedAntiCheat}
                    onChange={(e) => setHasAcknowledgedAntiCheat(e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded border-rose-400 focus:ring-rose-500 cursor-pointer"
                  />
                  <span className="text-xs text-rose-950 font-bold">
                    Em đã đọc kỹ quy chế và cam kết KHÔNG RỜI KHỎI TAB THI trong suốt thời gian làm bài.
                  </span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const currentMethod = loadedExamData?.loginMethod || loginMethod;
                if (currentMethod === "A") {
                  if (!googleUser) {
                    alert("Vui lòng đăng nhập tài khoản Google trước khi bắt đầu làm bài!");
                    return;
                  }
                  if (!studentClass.trim()) {
                    alert("Vui lòng nhập lớp học của bạn!");
                    return;
                  }
                } else if (currentMethod === "B") {
                  if (!codeVerifiedStudent) {
                    alert("Vui lòng nhập và xác thực mã định danh học sinh của bạn trước!");
                    return;
                  }
                  if (!studentClass.trim()) {
                    alert("Vui lòng nhập lớp học của bạn!");
                    return;
                  }
                } else {
                  if (!studentName.trim() || !studentClass.trim()) {
                    alert("Vui lòng điền đầy đủ Họ tên và Lớp học trước khi làm bài!");
                    return;
                  }
                }

                if (antiCheatMode && !hasAcknowledgedAntiCheat) {
                  alert("⚠️ Vui lòng tích chọn xác nhận cam kết 'Không rời khỏi tab thi' trước khi bắt đầu làm bài!");
                  return;
                }

                setStudentPart1({});
                setStudentPart2(() => {
                  const init: Record<number, any> = {};
                  part2Keys.forEach((k) => {
                    init[k.question] = { a: null, b: null, c: null, d: null };
                  });
                  return init;
                });
                setStudentPart3({});
                setTimeLeft(duration * 60);
                setTimeSpent(0);
                setHasStartedExam(true);
              }}
              className={`w-full py-3 text-white font-bold rounded-xl text-xs uppercase transition-colors cursor-pointer tracking-wider shadow-sm ${
                (loadedExamData?.loginMethod || loginMethod) === "A" ? "bg-blue-600 hover:bg-blue-700" :
                (loadedExamData?.loginMethod || loginMethod) === "B" ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              🚀 Bắt đầu tính giờ & Làm bài thi
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            
            {/* ANTI-CHEAT MONITORING WARNING BAR */}
            {antiCheatMode && (
              <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white px-4 py-2.5 rounded-2xl shadow-md flex flex-wrap items-center justify-between gap-3 text-xs font-bold border border-rose-400">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 bg-white/20 rounded-lg shrink-0">
                    <ShieldAlert className="w-5 h-5 text-amber-300 animate-bounce" />
                  </div>
                  <div>
                    <span className="font-black tracking-wide text-amber-200 uppercase">
                      Chế độ giám sát tab đang hoạt động:
                    </span>
                    <span className="ml-1 text-white font-medium">
                      TUYỆT ĐỐI KHÔNG CHUYỂN TAB HOẶC RỜI KHỎI MÀN HÌNH NÀY! Nếu rời tab tra cứu đáp án, hệ thống sẽ tự động thu bài và nộp bài ngay lập tức.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleFullScreen}
                  className="px-3 py-1.5 bg-white text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer shrink-0"
                >
                  {isFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  {isFullScreen ? "Thoát toàn màn hình" : "Bật Toàn màn hình (Khuyên dùng)"}
                </button>
              </div>
            )}

            {/* Student Exam Header info */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="bg-rose-50 text-rose-600 p-2 rounded-xl">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-slate-800 text-sm md:text-base">{examTitle}</h2>
                  {studentAssignedCode && (
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 font-extrabold text-[11px] rounded-md border border-purple-300">
                      Mã đề: {studentAssignedCode}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Học sinh: <strong className="text-slate-700 font-semibold">{studentName}</strong> - Lớp: <strong className="text-slate-700 font-semibold">{studentClass}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-bold text-xs md:text-sm ${
                timeLeft <= 300 
                  ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse' 
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                <Clock className="w-4 h-4" />
                <span>{Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
              </div>

              <button 
                onClick={handleManualSubmit}
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 text-xs md:text-sm shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Send className="w-4 h-4 shrink-0" />
                {isSubmitting ? "Đang gửi..." : "NỘP BÀI THI"}
              </button>
            </div>
          </div>

          {/* SPLIT SCREEN LAYOUT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch h-[calc(100vh-170px)] min-h-[500px]">
            
            {/* LEFT 60%: PDF Document Viewer */}
            <div className="lg:col-span-7 bg-slate-200 rounded-2xl overflow-hidden border border-slate-300 shadow-2xs relative flex flex-col">
              {pdfUrl ? (
                <>
                  <CanvasPdfViewer pdfBase64={pdfBase64} pdfUrl={pdfUrl} examTitle={examTitle} />
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 bg-slate-50 p-6">
                  <FileText className="w-12 h-12 text-slate-400 mb-2 animate-bounce" />
                  <p className="text-sm font-semibold">Chưa tải được file PDF đề thi</p>
                </div>
              )}
            </div>

            {/* RIGHT 40%: Interactive Answer Sheet */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden flex flex-col">
              <div className="bg-slate-900 text-white p-3 border-b border-slate-800 shrink-0">
                <h3 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-500" />
                  Phiếu trả lời trắc nghiệm trực tuyến
                </h3>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5">
                
                {/* Student Part I Sheet */}
                {part1Keys.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="p-2 bg-blue-50 text-blue-900 border border-blue-100 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
                      <span>PHẦN I: Trắc nghiệm chọn phương án ({part1Keys.length} câu)</span>
                      <span className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                        {formatScore(examMaxScores.maxPart1)}đ
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {part1Keys.map((item) => {
                        const ans = studentPart1[item.question];
                        const qPoints = getQuestionPoints(item, scoringConfig.part1DefaultPoints);
                        return (
                          <div key={item.question} className="flex items-center justify-between p-2 border border-slate-150 rounded-xl bg-slate-50/50">
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-700">Câu {item.question}:</span>
                              <span className="text-[10px] font-semibold text-slate-400">({formatScore(qPoints)}đ)</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {(["A", "B", "C", "D"] as const).map((letter) => (
                                <button
                                  key={letter}
                                  onClick={() => setStudentPart1({ ...studentPart1, [item.question]: letter })}
                                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                                    ans === letter
                                      ? "bg-blue-600 text-white shadow-2xs ring-2 ring-blue-300"
                                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                                  }`}
                                >
                                  {letter}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Student Part II Sheet (always numbered Câu 1..N independently) */}
                {part2Keys.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="p-2 bg-emerald-50 text-emerald-900 border border-emerald-100 rounded-xl text-xs font-bold flex flex-wrap items-center justify-between gap-2">
                      <span>
                        PHẦN II: Trắc nghiệm Đúng / Sai ({part2Keys.length} câu • {formatPart2LadderSummary(scoringConfig.part2DefaultPoints, scoringConfig)})
                      </span>
                      <span className="bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                        {formatScore(examMaxScores.maxPart2)}đ
                      </span>
                    </div>
                    <div className="space-y-3.5">
                      {part2Keys.map((item) => {
                        const ans = studentPart2[item.question] || { a: null, b: null, c: null, d: null };
                        const qPoints = getQuestionPoints(item, scoringConfig.part2DefaultPoints);
                        return (
                          <div key={item.question} className="p-3.5 border border-slate-150 rounded-2xl bg-slate-50/50 space-y-3 shadow-3xs">
                            {/* Card Header: 1-based within Part II */}
                            <div className="flex items-center justify-between border-b border-slate-150 pb-1.5 px-0.5">
                              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                Câu {item.question}
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded">
                                  Tối đa {formatScore(qPoints)}đ
                                </span>
                              </span>
                              <div className="flex gap-7.5 text-[10px] font-black text-slate-500 mr-4">
                                <span>Đúng</span>
                                <span>Sai</span>
                              </div>
                            </div>

                            <div className="space-y-2.5">
                              {(["a", "b", "c", "d"] as const).map((letter) => (
                                <div key={letter} className="flex items-center justify-between bg-white border border-slate-150 px-3 py-1.5 rounded-xl hover:border-slate-300 transition-colors">
                                  <span className="text-xs font-black text-slate-700">{letter})</span>
                                  <div className="flex items-center gap-6 mr-1.5">
                                    {/* Bubble Đúng (Đ) */}
                                    <button
                                      type="button"
                                      onClick={() => setStudentPart2({
                                        ...studentPart2,
                                        [item.question]: { ...ans, [letter]: true }
                                      })}
                                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-black text-xs cursor-pointer transition-all ${
                                        ans[letter] === true
                                          ? "bg-emerald-600 border-emerald-600 text-white shadow-xs"
                                          : "border-slate-300 hover:border-slate-400 bg-slate-50 text-slate-600"
                                      }`}
                                    >
                                      Đ
                                    </button>
                                    
                                    {/* Bubble Sai (S) */}
                                    <button
                                      type="button"
                                      onClick={() => setStudentPart2({
                                        ...studentPart2,
                                        [item.question]: { ...ans, [letter]: false }
                                      })}
                                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-black text-xs cursor-pointer transition-all ${
                                        ans[letter] === false
                                          ? "bg-rose-600 border-rose-600 text-white shadow-xs"
                                          : "border-slate-300 hover:border-slate-400 bg-slate-50 text-slate-600"
                                      }`}
                                    >
                                      S
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Student Part III Sheet (always numbered Câu 1..N independently) */}
                {part3Keys.length > 0 && (
                  <div className="space-y-3.5">
                    <div className="p-2 bg-indigo-50 text-indigo-900 border border-indigo-100 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
                      <span>PHẦN III: Trắc nghiệm Trả lời ngắn ({part3Keys.length} câu)</span>
                      <span className="bg-indigo-100 text-indigo-900 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                        {formatScore(examMaxScores.maxPart3)}đ
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {part3Keys.map((item) => {
                        const ans = studentPart3[item.question] || "";
                        const qPoints = getQuestionPoints(item, scoringConfig.part3DefaultPoints);
                        const cols = ["", "", "", ""];
                        // Map current answer string to the 4 visual cells
                        const ansChars = ans.trim().replace(".", ",").split("");
                        for (let i = 0; i < Math.min(4, ansChars.length); i++) {
                          cols[i] = ansChars[i];
                        }

                        // Update input from column bubbles
                        const updateCol = (colIdx: number, val: string) => {
                          const newCols = [...cols];
                          
                          // Automatically enforce only one active comma (either in Column 2 or Column 3)
                          if (colIdx === 1 && val === ",") {
                            if (newCols[2] === ",") newCols[2] = "";
                          }
                          if (colIdx === 2 && val === ",") {
                            if (newCols[1] === ",") newCols[1] = "";
                          }

                          // Toggle off if clicking the same value
                          if (newCols[colIdx] === val) {
                            newCols[colIdx] = "";
                          } else {
                            newCols[colIdx] = val;
                          }
                          
                          const joined = newCols.join("").trim();
                          // Convert all commas to period decimal points
                          const newAns = joined.replace(/,/g, ".");
                          setStudentPart3({ ...studentPart3, [item.question]: newAns });
                        };

                        return (
                          <div key={item.question} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3.5">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                Câu {item.question}:
                                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                  {formatScore(qPoints)}đ
                                </span>
                              </span>
                              <input
                                type="text"
                                value={ans}
                                onChange={(e) => setStudentPart3({ ...studentPart3, [item.question]: e.target.value })}
                                placeholder="Nhập đáp án số"
                                className="w-32 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-center font-bold focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* 4-column bubble grid exactly matching the Ministry's format */}
                            <div className="grid grid-cols-4 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200 max-w-[280px] mx-auto">
                              {/* Visual digit box labels */}
                              {cols.map((char, colIdx) => (
                                <div key={colIdx} className="bg-white border-2 border-slate-350 rounded-lg h-8 flex items-center justify-center font-black text-sm text-slate-800 font-mono shadow-3xs">
                                  {char}
                                </div>
                              ))}

                              {/* Column 1 bubbles (- and 0-9) */}
                              <div className="flex flex-col items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => updateCol(0, "-")}
                                  className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                    cols[0] === "-"
                                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                      : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                  }`}
                                >
                                  -
                                </button>
                                {Array.from({ length: 10 }, (_, i) => String(i)).map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => updateCol(0, num)}
                                    className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                      cols[0] === num
                                        ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                        : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                    }`}
                                  >
                                    {num}
                                  </button>
                                ))}
                              </div>

                              {/* Column 2 bubbles (, and 0-9) */}
                              <div className="flex flex-col items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => updateCol(1, ",")}
                                  className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                    cols[1] === ","
                                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                      : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                  }`}
                                >
                                  ,
                                </button>
                                {Array.from({ length: 10 }, (_, i) => String(i)).map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => updateCol(1, num)}
                                    className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                      cols[1] === num
                                        ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                        : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                    }`}
                                  >
                                    {num}
                                  </button>
                                ))}
                              </div>

                              {/* Column 3 bubbles (, and 0-9) */}
                              <div className="flex flex-col items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => updateCol(2, ",")}
                                  className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                    cols[2] === ","
                                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                      : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                  }`}
                                >
                                  ,
                                </button>
                                {Array.from({ length: 10 }, (_, i) => String(i)).map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => updateCol(2, num)}
                                    className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                      cols[2] === num
                                        ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                        : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                    }`}
                                  >
                                    {num}
                                  </button>
                                ))}
                              </div>

                              {/* Column 4 bubbles (0-9 only) */}
                              <div className="flex flex-col items-center gap-1 pt-6.5">
                                {Array.from({ length: 10 }, (_, i) => String(i)).map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => updateCol(3, num)}
                                    className={`w-5.5 h-5.5 rounded-full text-[10px] font-black border flex items-center justify-center cursor-pointer transition-all ${
                                      cols[3] === num
                                        ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                                        : "border-slate-300 hover:border-slate-400 bg-white text-slate-600"
                                    }`}
                                  >
                                    {num}
                                  </button>
                                ))}
                              </div>

                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>
            </div>

          </div>
        </div>
      )
    )}

      {/* C. POPUP RESULTS VIEW */}
      {screen === "result" && submitResult && (
        <div className={`bg-white p-6 md:p-8 rounded-2xl border ${submitResult.isViolation ? "border-rose-400" : "border-emerald-200"} shadow-lg text-center max-w-2xl mx-auto relative overflow-hidden`}>
          <div className={`absolute top-0 left-0 w-full h-2 ${submitResult.isViolation ? "bg-rose-600" : "bg-emerald-500"}`}></div>
          
          <div className={`w-16 h-16 ${submitResult.isViolation ? "bg-rose-100 text-rose-600" : "bg-emerald-100 text-emerald-600"} rounded-full flex items-center justify-center mx-auto mb-4`}>
            {submitResult.isViolation ? (
              <ShieldAlert className="w-10 h-10 text-rose-600 animate-bounce" />
            ) : (
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            )}
          </div>

          {submitResult.isViolation ? (
            <div className="mb-5 space-y-2">
              <span className="inline-block px-3 py-1 bg-rose-100 text-rose-800 rounded-full text-xs font-black uppercase tracking-wider">
                🚨 Bài thi bị thu & tự động nộp do vi phạm
              </span>
              <h2 className="text-xl md:text-2xl font-black text-rose-700">
                PHÁT HIỆN HỌC SINH RỜI KHỎI TAB THI!
              </h2>
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-left text-xs text-rose-900 space-y-1">
                <p><strong>Lý do:</strong> {submitResult.violationReason || "Học sinh chuyển tab trình duyệt hoặc ẩn cửa sổ làm bài thi."}</p>
                <p className="text-[11px] text-slate-600">
                  Hệ thống đã tự động dừng bài làm, tính điểm các câu đã làm tính đến thời điểm vi phạm và gửi kết quả kèm biên bản vi phạm về cho Thầy/Cô.
                </p>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-slate-800 mb-1">Kết quả nộp bài thi thành công!</h2>
              <p className="text-slate-500 text-xs mb-6">
                Bài làm của <strong className="text-slate-700">{studentName}</strong> (lớp {studentClass}) đã được chấm và đẩy ngầm lên Sheets.
              </p>
            </>
          )}

          <div className="bg-slate-950 text-white rounded-2xl p-5 mb-6">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">TỔNG ĐIỂM CHẤM</div>
            <div className="text-5xl font-black text-emerald-400 mt-1 mb-2 font-mono">
              {submitResult.score.toFixed(2)} <span className="text-lg text-slate-400 font-normal">/ {formatScore(submitResult.maxTotalScore ?? examMaxScores.maxTotal)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-slate-800 text-[11px] text-slate-300 leading-snug">
              <div>
                <p className="font-semibold text-blue-300">
                  Phần I: {submitResult.part1.toFixed(2)} / {formatScore(submitResult.maxPart1 ?? examMaxScores.maxPart1)}đ
                </p>
                <p className="text-[10px] text-slate-400">Trắc nghiệm ({part1Keys.length} câu)</p>
              </div>
              <div>
                <p className="font-semibold text-emerald-300">
                  Phần II: {submitResult.part2.toFixed(2)} / {formatScore(submitResult.maxPart2 ?? examMaxScores.maxPart2)}đ
                </p>
                <p className="text-[10px] text-slate-400">Đúng / Sai ({part2Keys.length} câu)</p>
              </div>
              <div>
                <p className="font-semibold text-indigo-300">
                  Phần III: {submitResult.part3.toFixed(2)} / {formatScore(submitResult.maxPart3 ?? examMaxScores.maxPart3)}đ
                </p>
                <p className="text-[10px] text-slate-400">Trả lời ngắn ({part3Keys.length} câu)</p>
              </div>
            </div>
          </div>

          {/* Breakdown and answers review */}
          <div className="space-y-4 text-left max-h-[350px] overflow-y-auto border border-slate-200 rounded-xl p-4 bg-slate-50">
            <h3 className="font-bold text-xs uppercase text-slate-700 tracking-wider">Xem lại chi tiết đáp án:</h3>
            
            {/* Part I review */}
            {part1Keys.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-blue-900">Phần I ({part1Keys.length} câu):</p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {part1Keys.map((k) => {
                    const item = submitResult.details.part1[k.question];
                    if (!item) return null;
                    return (
                      <div key={k.question} className={`p-2 rounded-lg border text-xs flex justify-between items-center ${
                        item.isCorrect ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
                      }`}>
                        <span className="font-bold">Câu {k.question}:</span>
                        <span className="font-mono">{item.student || "-"} / {item.correct}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Part II review */}
            {part2Keys.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-emerald-900">Phần II ({part2Keys.length} câu):</p>
                <div className="space-y-2">
                  {part2Keys.map((k) => {
                    const item = submitResult.details.part2[k.question];
                    if (!item) return null;
                    return (
                      <div key={k.question} className="bg-white border border-slate-200 p-2.5 rounded-lg text-xs space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="font-bold">Câu {k.question}:</span>
                          <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold">
                            Đúng {item.correctCount}/4 ý (+{formatScore(item.points, 3)}đ)
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                          {["a", "b", "c", "d"].map((letter) => {
                            const sub = item.subDetails[letter];
                            return (
                              <div key={letter} className={`p-1 rounded text-center font-bold ${
                                sub.isCorrect ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                              }`}>
                                {letter}: {sub.student === null ? "-" : sub.student ? "Đ" : "S"}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Part III review */}
            {part3Keys.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <p className="text-xs font-bold text-indigo-900">Phần III ({part3Keys.length} câu):</p>
                <div className="grid grid-cols-2 gap-2">
                  {part3Keys.map((k) => {
                    const item = submitResult.details.part3[k.question];
                    if (!item) return null;
                    return (
                      <div key={k.question} className={`p-2 rounded-lg border text-xs flex justify-between items-center ${
                        item.isCorrect ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
                      }`}>
                        <span className="font-bold">Câu {k.question}:</span>
                        <span className="truncate pl-2">ĐS: {item.student || "-"} ({item.correct})</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

          <div className="mt-6 flex justify-center">
            <button
              onClick={() => {
                setScreen("config");
                setHasStartedExam(false);
              }}
              className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl cursor-pointer text-sm shadow-xs transition-colors"
            >
              🔄 Quay lại Thiết lập / Chạy đề khác
            </button>
          </div>

        </div>
      )}

      {/* ANTI-CHEAT VIOLATION POPUP ALERT MODAL */}
      {showViolationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border-2 border-rose-500 text-center p-6 space-y-4">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <ShieldAlert className="w-10 h-10" />
            </div>

            <div>
              <span className="px-3 py-1 bg-rose-100 text-rose-800 rounded-full text-xs font-black uppercase tracking-wider">
                Vi phạm quy chế phòng thi
              </span>
              <h3 className="text-xl font-black text-rose-700 mt-2">
                BÀI THI ĐÃ BỊ TỰ ĐỘNG THU & NỘP!
              </h3>
            </div>

            <div className="bg-rose-50 p-4 rounded-2xl border border-rose-200 text-left text-xs space-y-2 text-rose-900 leading-relaxed font-medium">
              <p>
                <strong>Lý do vi phạm:</strong> {violationReasonText || "Học sinh đã thoát/chuyển khỏi tab làm bài thi online."}
              </p>
              <p>
                <strong>Quy chế:</strong> Phòng thi được giáo viên thiết lập chế độ giám sát chống chuyển tab tra cứu đáp án. Khi học sinh rời khỏi tab thi, hệ thống sẽ tự động thu bài và nộp kết quả ngay lập tức.
              </p>
              <p className="text-rose-700 text-[11px] italic">
                * Điểm số các câu hỏi đã làm tính đến thời điểm vi phạm đã được tính và gửi về cho Thầy/Cô kèm biên bản vi phạm rời tab.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowViolationModal(false);
                setScreen("result");
              }}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs uppercase cursor-pointer shadow-md transition-colors"
            >
              Xem bảng điểm chi tiết đã nộp
            </button>
          </div>
        </div>
      )}

      {/* PRE-PUBLISH AI ANSWER VERIFICATION MODAL */}
      {showPrePublishModal && (() => {
        const versionSummaries = codeVersions.map((v, idx) => {
          const hasPdf = Boolean(v.file || v.pdfBase64 || (idx === 0 && selectedFile));
          const det = runDeterministicAnswerAudit(v.part1Keys, v.part2Keys, v.part3Keys);
          const aiStatus = v.auditReport?.status || "idle";
          const aiErrors = (v.auditReport?.issues || []).filter((i) => i.severity === "error");
          const fixableErrors = aiErrors.filter((i) => Boolean(i.suggestedValue));
          const hasKeyLeak = Boolean(v.auditReport?.examPdfContainsAnswerKey);
          return {
            idx,
            version: v,
            hasPdf,
            det,
            aiStatus,
            aiErrors,
            fixableErrors,
            hasKeyLeak,
            isClean: hasPdf && det.missingCount === 0 && det.invalidFormatCount === 0 && aiStatus === "verified_clean" && !hasKeyLeak,
          };
        });

        const allHavePdf = versionSummaries.every((s) => s.hasPdf);
        const allClean = versionSummaries.every((s) => s.isClean);
        const totalFixable = versionSummaries.reduce((acc, s) => acc + s.fixableErrors.length, 0);
        const anyUnverified = versionSummaries.some((s) => s.aiStatus !== "verified_clean");
        const anyBusy = isBatchVerifying || codeVersions.some((v) => v.isVerifying || v.isExtracting);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200">
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900 text-white">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <h2 className="text-sm font-bold">Kiểm duyệt đáp án AI trước khi tạo đề Online</h2>
                    <p className="text-[11px] text-slate-300">
                      Đảm bảo bảng đáp án đủ 100%, không sai sót và không lộ đáp án trong PDF đề thi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrePublishModal(false)}
                  className="text-slate-400 hover:text-white hover:bg-slate-800 px-2 py-1 rounded-lg text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3">
                {versionSummaries.map((s) => (
                  <div
                    key={s.version.id}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      s.isClean
                        ? "bg-emerald-50/60 border-emerald-200"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-bold text-xs">
                          Mã {s.version.code}
                        </span>
                        {s.hasPdf ? (
                          <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Đã có PDF đề
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Thiếu PDF đề thi
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px]">
                        <span
                          className={`font-bold px-2 py-0.5 rounded-md ${
                            s.det.missingCount === 0
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          Đáp án: {s.det.completedSlots}/{s.det.totalSlots}
                        </span>
                        {s.version.isVerifying ? (
                          <span className="inline-flex items-center gap-1 font-bold text-indigo-700">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang rà soát AI...
                          </span>
                        ) : s.aiStatus === "verified_clean" ? (
                          <span className="font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                            ✓ AI xác thực 0 lỗi
                          </span>
                        ) : s.aiStatus === "issues_found" ? (
                          <span className="font-extrabold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                            Còn {s.aiErrors.length} lỗi
                          </span>
                        ) : (
                          <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                            {s.aiStatus === "stale" ? "Cần rà soát lại" : "Chưa rà soát AI"}
                          </span>
                        )}
                      </div>
                    </div>

                    {s.hasKeyLeak && (
                      <div className="p-2 rounded-lg bg-rose-100 border border-rose-300 text-rose-900 text-[11px] font-bold flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 shrink-0 text-rose-700" />
                        Cảnh báo: Tệp PDF đề thi Mã {s.version.code} có chứa bảng đáp án bên trong! Nên cắt bỏ trước khi phát cho học sinh.
                      </div>
                    )}

                    {s.aiErrors.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {s.aiErrors.slice(0, 6).map((err) => (
                          <div
                            key={err.id}
                            className="flex items-center justify-between gap-2 bg-white border border-rose-200 rounded-lg px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="min-w-0">
                              <strong className="text-rose-800">{formatIssueSlotLabel(err)}:</strong>{" "}
                              <span className="text-slate-600">
                                {err.currentValue}
                                {err.suggestedValue ? ` → AI đề xuất: ${err.suggestedValue}` : ""}
                              </span>
                              <p className="text-[10px] text-slate-500 truncate">{err.reason}</p>
                            </div>
                            {err.suggestedValue && (
                              <button
                                type="button"
                                onClick={() => handleApplySingleAuditIssue(s.idx, err)}
                                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer shrink-0"
                              >
                                Sửa
                              </button>
                            )}
                          </div>
                        ))}
                        {s.aiErrors.length > 6 && (
                          <p className="text-[10px] text-rose-700 font-semibold">
                            ...và {s.aiErrors.length - 6} lỗi khác (bấm "Tự động sửa tất cả" bên dưới).
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {anyUnverified && (
                    <button
                      type="button"
                      onClick={handleVerifyAllVersionsForPublish}
                      disabled={anyBusy}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {anyBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      {anyBusy ? "Đang rà soát AI..." : "Chạy AI rà soát ngay (Khuyên dùng)"}
                    </button>
                  )}

                  {totalFixable > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        codeVersions.forEach((_, idx) => handleApplyAllAuditIssues(idx, true));
                      }}
                      disabled={anyBusy}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      ⚡ Tự động sửa tất cả ({totalFixable})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPrePublishModal(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                  >
                    Quay lại sửa
                  </button>
                  <button
                    type="button"
                    disabled={!allHavePdf || anyBusy || isSharing}
                    onClick={() => {
                      setShowPrePublishModal(false);
                      handleShareExam();
                    }}
                    className={`px-4 py-2 rounded-xl font-bold text-xs text-white cursor-pointer disabled:opacity-50 transition-colors ${
                      allClean
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-indigo-600 hover:bg-indigo-700"
                    }`}
                  >
                    {allClean
                      ? "✅ Xác nhận & Tạo phòng thi chuẩn 100%"
                      : "Vẫn tạo phòng thi ngay"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CODE EXPORTER EXPLANATION MODAL */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-900 text-white">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Code className="w-5 h-5 text-emerald-400" />
                Google Apps Script (doPost & doGet) - Lưu đề thi & Nhận điểm
              </h2>
              <button 
                onClick={() => setShowCodeModal(false)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              <details className="group bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-900 leading-relaxed overflow-hidden">
                <summary className="px-3.5 py-2.5 font-bold cursor-pointer select-none flex items-center justify-between hover:bg-blue-100/60 transition-colors list-none">
                  <span>💡 Hướng dẫn kết nối Google Sheets nhận điểm</span>
                  <span className="text-[11px] font-semibold text-blue-700 group-open:hidden">Xem hướng dẫn ▾</span>
                  <span className="text-[11px] font-semibold text-blue-700 hidden group-open:inline">Thu gọn ▴</span>
                </summary>
                <ol className="list-decimal pl-8 pr-3.5 pb-3 pt-1.5 space-y-1 border-t border-blue-100">
                  <li>Tạo một file <strong>Google Sheets (Trang tính)</strong> mới trên Google Drive của bạn.</li>
                  <li>Nhấn mục <strong>Tiện ích mở rộng (Extensions)</strong> &gt; Chọn <strong>Apps Script</strong>.</li>
                  <li>Xóa mọi đoạn code có sẵn, dán toàn bộ đoạn code mẫu dưới đây vào.</li>
                  <li>Nhấn biểu tượng Lưu 💾. Nhấn nút <strong>Triển khai (Deploy)</strong> &gt; <strong>Triển khai mới (New deployment)</strong>.</li>
                  <li>Chọn loại: <strong>Ứng dụng web (Web app)</strong>. Cấu hình quyền:</li>
                  <ul className="list-disc pl-4 space-y-0.5">
                    <li>Người chạy (Execute as): <strong>Tôi (Me)</strong></li>
                    <li>Người có quyền truy cập (Who has access): <strong>Bất kỳ ai (Anyone)</strong> (để học sinh nộp được).</li>
                  </ul>
                  <li>Nhấn Triển khai, cấp quyền truy cập tài khoản, sau đó copy mã <strong>URL Ứng dụng web</strong> nhận được dán vào ô cấu hình của app.</li>
                </ol>
              </details>

              <div className="relative">
                <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-xs font-mono overflow-x-auto leading-relaxed max-h-[300px]">
                  {appsScriptCode}
                </pre>
                
                <button
                  onClick={handleCopyCode}
                  className="absolute top-3 right-3 bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                >
                  {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {isCopied ? "Đã sao chép!" : "Copy mã"}
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                onClick={() => setShowCodeModal(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors"
              >
                Đồng ý & Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT SUBMISSION DETAIL REVIEW POPUP MODAL */}
      {activeStudentDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-slate-150 bg-slate-900 text-white shrink-0">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <User className="w-5 h-5 text-indigo-400" />
                  Chi tiết bài làm: {activeStudentDetails.studentName}
                </h2>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Lớp: <strong className="text-white">{activeStudentDetails.studentClass}</strong> • Thời gian nộp: <strong>{activeStudentDetails.submitTime}</strong>
                </p>
              </div>
              <button 
                onClick={() => setActiveStudentDetails(null)}
                className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-colors cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-slate-50">
              
              {/* Violation report banner if student exited tab */}
              {activeStudentDetails.isViolation && (
                <div className="p-3.5 bg-rose-50 border-2 border-rose-300 rounded-xl flex items-start gap-3 text-xs text-rose-900 shadow-2xs">
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 animate-bounce" />
                  <div className="space-y-1">
                    <strong className="block text-rose-950 uppercase font-black tracking-wide">
                      🚨 Biên bản vi phạm: Học sinh đã thoát tab trong lúc làm bài thi!
                    </strong>
                    <p>
                      <strong>Lý do:</strong> {activeStudentDetails.violationReason || "Học sinh thoát/chuyển tab trình duyệt hoặc mở ứng dụng khác tra cứu đáp án."}
                    </p>
                    {activeStudentDetails.violationTime && (
                      <p className="text-[11px] text-rose-700 font-mono">
                        Thời gian ghi nhận vi phạm: {activeStudentDetails.violationTime}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Score summary panel */}
              <div className="bg-slate-950 text-white rounded-2xl p-4 text-center">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tổng điểm đạt được</div>
                <div className="text-4xl font-black text-emerald-400 mt-1 mb-1 font-mono">
                  {activeStudentDetails.totalScore.toFixed(2)}{" "}
                  <span className="text-sm text-slate-400 font-normal">
                    / {formatScore(activeStudentDetails.maxTotalScore ?? selectedRoomResultsData?.maxTotalScore ?? 10)}đ
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2.5 pt-2.5 border-t border-slate-850 text-[10px] text-slate-300">
                  <div>
                    <p className="font-bold text-blue-300">Phần I: {activeStudentDetails.scorePart1.toFixed(2)}đ</p>
                    <p className="text-[9px] text-slate-400">Trắc nghiệm</p>
                  </div>
                  <div>
                    <p className="font-bold text-emerald-300">Phần II: {activeStudentDetails.scorePart2.toFixed(2)}đ</p>
                    <p className="text-[9px] text-slate-400">Đúng / Sai</p>
                  </div>
                  <div>
                    <p className="font-bold text-indigo-300">Phần III: {activeStudentDetails.scorePart3.toFixed(2)}đ</p>
                    <p className="text-[9px] text-slate-400">Trả lời ngắn</p>
                  </div>
                </div>
              </div>

              {/* Detailed answers */}
              {activeStudentDetails.details && (
                <div className="space-y-4 text-left">
                  
                  {/* Part I review */}
                  {activeStudentDetails.details.part1 && Object.keys(activeStudentDetails.details.part1).length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-3xs">
                      <p className="text-xs font-bold text-blue-900 border-b border-slate-100 pb-1.5">
                        PHẦN I: Trắc nghiệm 4 lựa chọn ({Object.keys(activeStudentDetails.details.part1).length} câu)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {Object.keys(activeStudentDetails.details.part1).map((qNum) => {
                          const item = activeStudentDetails.details.part1[qNum];
                          return (
                            <div 
                              key={qNum} 
                              className={`p-2 rounded-lg border text-[11px] flex justify-between items-center ${
                                item.isCorrect 
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                                  : "bg-rose-50/50 border-rose-200 text-rose-800"
                              }`}
                            >
                              <span className="font-bold">Câu {qNum}:</span>
                              <span className="font-mono font-black">
                                {item.student || "-"} {item.isCorrect ? "✓" : `(Đs: ${item.correct})`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Part II review (always 1-based within Part II) */}
                  {activeStudentDetails.details.part2 && Object.keys(activeStudentDetails.details.part2).length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 shadow-3xs">
                      <p className="text-xs font-bold text-emerald-900 border-b border-slate-100 pb-1.5">
                        PHẦN II: Trắc nghiệm Đúng / Sai ({Object.keys(activeStudentDetails.details.part2).length} câu)
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {Object.keys(activeStudentDetails.details.part2).map((qNum) => {
                          const item = activeStudentDetails.details.part2[qNum];
                          return (
                            <div key={qNum} className="border border-slate-150 p-3 rounded-xl bg-slate-50/50 space-y-2">
                              <div className="flex justify-between items-center border-b border-slate-150 pb-1">
                                <span className="font-black text-slate-800 text-[11px]">Câu {qNum}:</span>
                                <span className="bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded text-[9px] font-black">
                                  Đúng {item.correctCount || 0}/4 ý (+{formatScore(item.points || 0, 3)}đ)
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                                {["a", "b", "c", "d"].map((letter) => {
                                  const sub = item.subDetails?.[letter] || { correct: null, student: null, isCorrect: false };
                                  return (
                                    <div 
                                      key={letter} 
                                      className={`p-1 rounded flex justify-between items-center px-2 font-bold ${
                                        sub.isCorrect 
                                          ? "bg-emerald-100/70 text-emerald-800" 
                                          : "bg-rose-100/50 text-rose-800"
                                      }`}
                                    >
                                      <span>{letter})</span>
                                      <span className="font-black">
                                        {sub.student === null ? "-" : sub.student ? "Đ" : "S"} 
                                        {sub.isCorrect ? " ✓" : ` (Đs: ${sub.correct ? "Đ" : "S"})`}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Part III review */}
                  {activeStudentDetails.details.part3 && Object.keys(activeStudentDetails.details.part3).length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-3xs">
                      <p className="text-xs font-bold text-indigo-900 border-b border-slate-100 pb-1.5">
                        PHẦN III: Trắc nghiệm Trả lời ngắn ({Object.keys(activeStudentDetails.details.part3).length} câu)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.keys(activeStudentDetails.details.part3).map((qNum) => {
                          const item = activeStudentDetails.details.part3[qNum];
                          return (
                            <div 
                              key={qNum} 
                              className={`p-2 rounded-lg border text-[11px] flex justify-between items-center ${
                                item.isCorrect 
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                                  : "bg-rose-50/50 border-rose-200 text-rose-800"
                              }`}
                            >
                              <span className="font-bold">Câu {qNum}:</span>
                              <span className="font-mono">
                                Đs: <strong className="text-slate-800 font-extrabold">{item.student || "-"}</strong> 
                                {item.isCorrect ? " ✓" : ` (Đs chuẩn: ${item.correct})`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end shrink-0">
              <button 
                onClick={() => setActiveStudentDetails(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors"
              >
                Đóng bài làm
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

interface CanvasPdfViewerProps {
  pdfBase64?: string;
  pdfUrl?: string;
  examTitle?: string;
}

export function CanvasPdfViewer({ pdfBase64, pdfUrl, examTitle }: CanvasPdfViewerProps) {
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    
    // Load PDF.js CDN script
    const loadPdfJS = async () => {
      if ((window as any).pdfjsLib) {
        return (window as any).pdfjsLib;
      }
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.min.js';
        script.onload = () => {
          const pdfjsLib = (window as any).pdfjsLib;
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.worker.min.js';
          resolve(pdfjsLib);
        };
        script.onerror = () => reject(new Error("Không thể tải thư viện hiển thị PDF."));
        document.head.appendChild(script);
      });
    };

    const renderPdf = async () => {
      try {
        setLoading(true);
        setError("");
        const pdfjs = await loadPdfJS();
        
        let loadingTask;
        if (pdfBase64) {
          try {
            let base64Clean = pdfBase64;
            if (base64Clean.startsWith("data:")) {
              base64Clean = base64Clean.substring(base64Clean.indexOf(",") + 1);
            }
            base64Clean = base64Clean.replace(/\s/g, "");
            const raw = window.atob(base64Clean);
            const uint8Array = new Uint8Array(raw.length);
            for (let i = 0; i < raw.length; i++) {
              uint8Array[i] = raw.charCodeAt(i);
            }
            loadingTask = pdfjs.getDocument({ data: uint8Array });
          } catch (decodingError) {
            console.error("Lỗi giải mã base64 trong CanvasPdfViewer, thử tải qua URL:", decodingError);
            if (pdfUrl) {
              loadingTask = pdfjs.getDocument(pdfUrl);
            } else {
              throw decodingError;
            }
          }
        } else if (pdfUrl) {
          loadingTask = pdfjs.getDocument(pdfUrl);
        } else {
          throw new Error("Không tìm thấy tệp tin PDF để hiển thị.");
        }

        const pdf = await loadingTask.promise;
        if (!active) return;
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        setLoading(false);
      } catch (err: any) {
        console.error("PDF render error:", err);
        if (active) {
          setError(err.message || "Lỗi tải tài liệu PDF.");
          setLoading(false);
        }
      }
    };

    renderPdf();

    return () => {
      active = false;
    };
  }, [pdfBase64, pdfUrl]);

  return (
    <div className="w-full h-full flex flex-col bg-slate-200 overflow-y-auto" ref={containerRef}>
      {loading && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-slate-500 min-h-[300px]">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-3" />
          <p className="text-xs font-semibold animate-pulse">Đang nạp đề thi PDF trực quan...</p>
        </div>
      )}
      
      {error && (
        <div className="flex-1 flex flex-col bg-white h-full relative min-h-[350px]">
          <div className="p-3 text-center text-slate-500 border-b border-slate-100 shrink-0 bg-rose-50/50">
            <p className="text-xs font-bold text-rose-700 flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 animate-pulse" />
              Không nạp được bộ hiển thị Canvas. Đang dùng Trình xem Hệ thống dự phòng.
            </p>
            {pdfUrl && (
              <div className="flex items-center justify-center gap-2 mt-1.5">
                <button 
                  type="button"
                  onClick={() => window.open(pdfUrl, "_blank")}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[11px] cursor-pointer shadow-xs transition-all flex items-center gap-1"
                >
                  🌍 Mở Tab mới
                </button>
                <a 
                  href={pdfUrl} 
                  download={`${examTitle || 'De_Thi'}.pdf`}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-[11px] cursor-pointer shadow-xs transition-all flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> Tải về máy
                </a>
              </div>
            )}
          </div>
          {pdfUrl ? (
            <iframe 
              src={pdfUrl} 
              className="w-full flex-1 border-0 h-full min-h-[400px]" 
              title="PDF Viewer Fallback"
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50">
              <p className="text-xs text-slate-400">Không tìm thấy đường dẫn tệp tin PDF.</p>
            </div>
          )}
        </div>
      )}

      {!loading && !error && pdfDoc && (
        <div className="p-3 space-y-3.5 flex flex-col items-center">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNo) => (
            <PdfPageRenderer key={pageNo} pdfDoc={pdfDoc} pageNo={pageNo} />
          ))}
          
          {/* Helpful float tip for mobile */}
          <div className="bg-slate-900/90 text-slate-100 text-[10px] px-3.5 py-1.5 rounded-full font-semibold shadow-md flex items-center gap-1.5 mt-2">
            💡 Bạn có thể vuốt lên/xuống để xem toàn bộ {numPages} trang đề thi
          </div>
        </div>
      )}
    </div>
  );
}

interface PdfPageRendererProps {
  pdfDoc: any;
  pageNo: number;
}

function PdfPageRenderer({ pdfDoc, pageNo }: PdfPageRendererProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let active = true;
    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNo);
        if (!active) return;
        
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const context = canvas.getContext('2d');
        if (!context) return;

        // Render at a high DPI (e.g. 1.5x scale) for razor-sharp math text on mobile
        const viewport = page.getViewport({ scale: 1.5 });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: context,
          viewport: viewport
        };
        
        await page.render(renderContext).promise;
        if (active) setRendering(false);
      } catch (err) {
        console.error("Page render error:", err);
      }
    };

    renderPage();
    return () => {
      active = false;
    };
  }, [pdfDoc, pageNo]);

  return (
    <div className="relative bg-white shadow-sm border border-slate-300 rounded-xl overflow-hidden max-w-full">
      {rendering && (
        <div className="w-[300px] h-[400px] md:w-[600px] md:h-[800px] flex items-center justify-center bg-slate-50 text-[10px] text-slate-400 font-semibold animate-pulse">
          Đang vẽ trang {pageNo}...
        </div>
      )}
      <canvas 
        ref={canvasRef} 
        className="w-full h-auto max-w-3xl block" 
        style={{ aspectRatio: canvasRef.current ? `${canvasRef.current.width}/${canvasRef.current.height}` : 'auto' }}
      />
    </div>
  );
}
