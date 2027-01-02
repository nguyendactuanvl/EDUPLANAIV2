import React, { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Upload,
  FileText,
  FileCheck,
  Award,
  GraduationCap,
  Layers,
  Shuffle,
  Download,
  Printer,
  Copy,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Eye,
  Code2,
  ArrowRight,
  Trash2,
  Wand2,
  Table,
  BookOpen,
  Sliders,
  Check,
  ShieldCheck,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  CheckCheck,
  CopyPlus
} from "lucide-react";
import mammoth from "mammoth";
import { apiFetch } from "../../lib/apiFetch";
import { MarkdownRenderer, typesetMathJax } from "../../components/MarkdownRenderer";
import { FeatureQuickGuideBanner } from "../../components/FeatureQuickGuideBanner";
import { exportHtmlToWord } from "../../lib/exportUtils";
import { SplitWordExportButton } from "../../components/SplitWordExportButton";
import { printElement } from "../../lib/print";
import { unflattenMarkdownTables } from "../../lib/bbtRenderer";
import { wrapNakedLatexExpressions, fixDisplayMathTrailingPunctuation } from "../../lib/utils";
import {
  ISOMORPHIC_PRESETS,
  ISOMORPHIC_DIFFICULTY_OPTIONS,
  IsomorphicPresetId,
  IsomorphicDifficultyMode,
  ExamBlueprint,
  DEFAULT_ISOMORPHIC_BLUEPRINT,
  DEFAULT_ISOMORPHIC_MATRIX_MARKDOWN,
  DEFAULT_ISOMORPHIC_EXAM_MARKDOWN,
  DEFAULT_ISOMORPHIC_GRADING_MARKDOWN,
  buildMatrixMarkdownFromBlueprint
} from "./isomorphicPresetsAndSamples";
import { sanitizeAndDeduplicateExamFigures } from "./isomorphicQualityHelpers";
import type { IsomorphicAuditResult } from "./isomorphicExamAudit";
import { NumericVariantBatchModal } from "./NumericVariantBatchModal";
import type { NumericExamVariant } from "./numericVariantEngine";

interface UploadedSourceFile {
  name: string;
  type: string;
  size: number;
  data: string; // base64 Data URL
}

/**
 * Clean Markdown & LaTeX output before rendering or exporting to Word (.docx):
 * - Removes raw ** bold markers by converting them to <strong>...</strong>
 * - Ensures Vietnamese words with diacritics are never trapped inside $...$
 * - Preserves embedded <svg>...</svg> blocks intact
 */
export function cleanIsomorphicMarkdown(raw: string): string {
  if (!raw) return "";
  let s = raw.replace(/\r\n/g, "\n");

  if (/\[REALWORLD_FIG:/i.test(s)) {
    s = sanitizeAndDeduplicateExamFigures(s).markdown;
  }

  // Protect <svg-wrapper>...</svg-wrapper> and <svg>...</svg> blocks from text/LaTeX regex mutations
  const svgVault: string[] = [];
  s = s.replace(/<svg-wrapper\b[\s\S]*?<\/svg-wrapper>/gi, (match) => {
    const idx = svgVault.length;
    svgVault.push(match);
    return `@@ISO_SVG_BLOCK_${idx}@@`;
  });
  s = s.replace(/<svg\b[\s\S]*?<\/svg>/gi, (match) => {
    const idx = svgVault.length;
    svgVault.push(match);
    return `@@ISO_SVG_BLOCK_${idx}@@`;
  });

  // Remove code fences around SVG or markdown if AI accidentally wrapped them
  s = s.replace(/```(?:xml|svg|html|markdown)?\s*(@@ISO_SVG_BLOCK_\d+@@)\s*```/gi, "$1");

  // Unflatten any Markdown tables (BBT or statistical/frequency tables jammed on one line or glued after ':')
  s = unflattenMarkdownTables(s);

  // Wrap any naked LaTeX equations outside $...$/$$...$$ (e.g. \log_b^2 a + 5\log_b^2 c - ... = 0) before inner normalization
  s = wrapNakedLatexExpressions(s);

  // Normalize LaTeX inside $...$ and $$...$$: \dfrac -> \frac, naked log/ln/trig -> \log/\ln/\sin..., rescue trapped Vietnamese
  const fixMathBody = (inner: string): string => {
    let fixed = inner.replace(/\\dfrac\b/g, "\\frac");
    // Protect \text{...} / \mathrm{...} before fixing unescaped math functions
    const textVault: string[] = [];
    fixed = fixed.replace(/\\(?:text|mathrm|textbf|textit)\s*\{[^{}]*\}/g, (m) => {
      const idx = textVault.length;
      textVault.push(m);
      return `@@TX_${idx}@@`;
    });
    fixed = fixed.replace(
      /(?<![\\a-zA-Z])(arcsin|arccos|arctan|sin|cos|tan|cot|log|ln|lim)(?!h\b)(?=\s*[\(\[_^0-9a-zA-Z\\])/g,
      "\\$1"
    );
    fixed = fixed.replace(/@@TX_(\d+)@@/g, (_m, idx) => textVault[Number(idx)] || "");
    return fixed;
  };

  s = s.replace(/\$\$([\s\S]*?)\$\$/g, (_full, inner: string) => {
    return `$$${fixMathBody(inner)}$$`;
  });

  s = s.replace(/(?<!\$)\$(?!\$)([^$\n]+?)(?<!\$)\$(?!\$)/g, (_full, inner: string) => {
    let fixed = fixMathBody(inner);
    fixed = fixed.replace(/<br\s*\/?>/gi, "$ <br/> $");
    fixed = fixed.replace(
      /\(\s*(hoặc|với|và|hay|thỏa mãn|điều kiện|loại|nhận)\s+([^()]+)\)/gi,
      "$$ ($1 $$$2$$) $$"
    );
    fixed = fixed.replace(
      /\s+(trên\s+khoảng|trên\s+đoạn|trên\s+nửa\s+khoảng|với\s+mọi|khi\s+và\s+chỉ\s+khi)\s+/gi,
      "$$ $1 $$"
    );
    return `$${fixed}$`;
  });
  s = s.replace(/\$\s*\$/g, "");

  // Normalize bold **...** into <strong>...</strong> outside math so zero raw ** remains
  const mathVault: string[] = [];
  s = s.replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g, (m) => {
    const idx = mathVault.length;
    mathVault.push(m);
    return `@@ISO_MATH_${idx}@@`;
  });

  // Strip orphan bullet markers before headings, questions, sections, or choice items
  s = s.replace(/^[ \t]*[-*+•●][ \t]+(?=#{1,6}\s)/gm, "");
  s = s.replace(
    /^[ \t]*[-*+•●][ \t]+(?=(?:\*\*)?(?:Câu|Bài|PHẦN|Mục|Phần|[A-D]\.|[a-d]\))\b)/gm,
    ""
  );
  s = s.replace(/^[ \t]*---+[ \t]*$/gm, "");

  // Ensure exam header lines (not inside tables) are separated by blank lines so Word/PDF never glue them together
  const headerLineRegex =
    /^\s*(?:\*\*|\*)?(?:SỞ\s+GIÁO\s+DỤC|PHÒNG\s+GIÁO\s+DỤC|BỘ\s+GIÁO\s+DỤC|UBND|TRƯỜNG\s+(?:THPT|THCS)|KỲ\s+THI|ĐỀ\s+(?:THI|KIỂM\s+TRA|CHÍNH\s+THỨC|ĐẲNG\s+CẤU)|MÔN\s*[:]|MÃ\s+ĐỀ|Thời\s+gian\s+làm\s+bài|Họ\s+và\s+tên)/i;
  const rawLines = s.split("\n");
  const separatedLines: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const cur = rawLines[i];
    const prev = separatedLines.length > 0 ? separatedLines[separatedLines.length - 1] : "";
    const curIsTable = /^\s*\|.*\|\s*$/.test(cur);
    const prevIsTable = /^\s*\|.*\|\s*$/.test(prev);
    if (
      !curIsTable &&
      !prevIsTable &&
      prev.trim() !== "" &&
      cur.trim() !== "" &&
      (headerLineRegex.test(cur) || headerLineRegex.test(prev))
    ) {
      separatedLines.push("");
    }
    separatedLines.push(cur);
  }
  s = separatedLines.join("\n");

  // Ensure clean space after **...** if glued to following word
  s = s.replace(/\*\*([^*\n]+?)\*\*(?=[A-Za-zÀ-ỹ0-9])/g, "**$1** ");
  s = s.replace(/\*\*\s*([^*\n]+?)\s*\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*\*/g, "");

  // Restore math
  s = s.replace(/@@ISO_MATH_(\d+)@@/g, (_m, idx) => mathVault[Number(idx)] || "");
  // Restore SVG blocks
  s = s.replace(/@@ISO_SVG_BLOCK_(\d+)@@/g, (_m, idx) => svgVault[Number(idx)] || "");

  s = fixDisplayMathTrailingPunctuation(s);
  return s.replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Deterministically shuffle multiple-choice options and question order in an exam Markdown
 * to create a new Exam Code (e.g., 102, 103, 104) while updating the quick answer key.
 */
function shuffleExamMarkdownForNewCode(
  examMd: string,
  gradingMd: string,
  newCode: string
): { shuffledExam: string; shuffledGrading: string } {
  const updatedExamHeader = examMd.replace(/Mã đề:\s*\d+/gi, `Mã đề: ${newCode}`);
  const updatedGradingHeader = gradingMd.replace(/MÃ ĐỀ\s*\d+/gi, `MÃ ĐỀ ${newCode}`);

  // Permute A/B/C/D options inside each multiple-choice question block (supports both newline and same-line spacing)
  const answerSwaps: Record<number, { oldAns: string; newAns: string }> = {};
  let mcCounter = 0;

  const shuffledExam = updatedExamHeader.replace(
    /((?:<strong>|\*\*)?Câu\s+(\d+)[\.:](?:<\/strong>|\*\*)?[\s\S]*?)(?:\n|[ \t]{2,})A\.\s*([^\n]+?)(?:\n|[ \t]{2,})B\.\s*([^\n]+?)(?:\n|[ \t]{2,})C\.\s*([^\n]+?)(?:\n|[ \t]{2,})D\.\s*([^\n]+)/g,
    (_full, stem: string, qNumStr: string, optA: string, optB: string, optC: string, optD: string) => {
      mcCounter++;
      const qNum = Number(qNumStr) || mcCounter;
      const originalOpts = [
        { letter: "A", text: optA.trim() },
        { letter: "B", text: optB.trim() },
        { letter: "C", text: optC.trim() },
        { letter: "D", text: optD.trim() }
      ];
      // Deterministic cyclic permutation based on newCode and qNum
      const shift = (Number(newCode) + qNum) % 4;
      const rotated = [
        originalOpts[shift],
        originalOpts[(shift + 1) % 4],
        originalOpts[(shift + 2) % 4],
        originalOpts[(shift + 3) % 4]
      ];
      const letters = ["A", "B", "C", "D"];
      // Record mapping for answer key update
      rotated.forEach((item, newIdx) => {
        if (!answerSwaps[qNum]) answerSwaps[qNum] = { oldAns: "", newAns: "" };
        (answerSwaps[qNum] as any)[item.letter] = letters[newIdx];
      });
      return `${stem}\nA. ${rotated[0].text}\nB. ${rotated[1].text}\nC. ${rotated[2].text}\nD. ${rotated[3].text}`;
    }
  );

  // Update answer key references for Phần I
  let shuffledGrading = updatedGradingHeader;
  Object.entries(answerSwaps).forEach(([qNumStr, mapObj]) => {
    const qNum = Number(qNumStr);
    const mapAny = mapObj as Record<string, string>;
    shuffledGrading = shuffledGrading.replace(
      new RegExp(`(Câu\\s*${qNum}\\s*(?:<\\/strong>|\\*\\*)?\\s*[:\\(]\\s*(?:Chọn\\s+)?)([ABCD])\\b`, "g"),
      (_m, prefix: string, oldLetter: string) => `${prefix}${mapAny[oldLetter] || oldLetter}`
    );
  });

  return { shuffledExam, shuffledGrading };
}

const EMPTY_CUSTOM_BLUEPRINT: ExamBlueprint = {
  metadata: {
    exam_title: "Chưa có đề gốc (Đang chờ tải file hoặc dán nội dung)",
    grade: "—",
    subject: "—",
    duration: "—",
    total_points: 10,
    exam_format: "Tùy theo đề gốc giáo viên tải lên",
  },
  sections: [],
  cognitive_ratio: {
    nhan_biet_percent: 0,
    thong_hieu_percent: 0,
    van_dung_percent: 0,
    van_dung_cao_percent: 0,
    nhan_biet_points: 0,
    thong_hieu_points: 0,
    van_dung_points: 0,
    van_dung_cao_points: 0,
  },
  items: [],
};

const EMPTY_MATRIX_MARKDOWN =
  "### CHƯA CÓ MA TRẬN & ĐẶC TẢ ĐỀ GỐC\n\n" +
  "- Hệ thống đang ở trạng thái **xóa trắng mặc định** để thầy/cô chủ động đưa đề gốc của mình lên.\n" +
  "- Hãy **tải lên tệp đề gốc (PDF / Word / Ảnh)** hoặc **dán văn bản đề gốc** ở khung bên trái, sau đó bấm **\"Chạy Trọn Bộ 2 Giai Đoạn\"**.\n" +
  "- Nếu muốn xem thử mẫu có sẵn, bấm nút **\"Dùng đề mẫu có sẵn\"** ngay bên cạnh nút chọn nguồn đề gốc.";

const EMPTY_EXAM_MARKDOWN =
  "### SẴN SÀNG TẠO ĐỀ TƯƠNG TỰ TỪ ĐỀ GỐC CỦA BẠN\n\n" +
  "- **Bước 1:** Tải file đề gốc (`.pdf`, `.docx`, ảnh chụp đề thi) hoặc dán trực tiếp nội dung đề gốc vào khung bên trái.\n" +
  "- **Bước 2:** Bấm **\"Chạy Trọn Bộ 2 Giai Đoạn: Trích Xuất Blueprint → Sinh Đề Đẳng Cấu\"** để AI tạo đề tương tự chuẩn cấu trúc 100%.\n" +
  "- **Hoặc:** Bấm nút **\"Dùng đề mẫu có sẵn\"** bên trái nếu thầy/cô muốn nạp nhanh đề mẫu của chế độ đang chọn.";

const EMPTY_GRADING_MARKDOWN =
  "### HƯỚNG DẪN CHẤM & ĐÁP ÁN CHI TIẾT\n\n" +
  "- Đáp án và hướng dẫn chấm chi tiết sẽ tự động hiển thị tại đây sau khi thầy/cô tải đề gốc lên (hoặc chọn **\"Dùng đề mẫu có sẵn\"**) và bấm sinh đề.";

export function IsomorphicExamGenerator() {
  // 1. Selected Preset (5 Core Modes: 15p Thường xuyên, Định kỳ GK/CK, TS10, TN THPT, HSG)
  const initialPreset =
    ISOMORPHIC_PRESETS.find((p) => p.id === "periodic_7991") || ISOMORPHIC_PRESETS[0];
  const [selectedPreset, setSelectedPreset] = useState<IsomorphicPresetId>(initialPreset.id);

  // 2. Source Input — Mặc định ở trạng thái xóa trắng để GV đưa đề gốc của mình lên
  const [sourceOrigin, setSourceOrigin] = useState<"sample" | "custom">("custom");
  const [sourceText, setSourceText] = useState<string>("");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSourceFile[]>([]);
  const [isReadingFile, setIsReadingFile] = useState<boolean>(false);

  // 3. School / Header customization
  const [schoolName, setSchoolName] = useState<string>(initialPreset.defaultSchoolName);
  const [schoolSubName, setSchoolSubName] = useState<string>(initialPreset.defaultSchoolSubName);
  const [examCode, setExamCode] = useState<string>(initialPreset.defaultExamCode);
  const [difficultyMode, setDifficultyMode] = useState<IsomorphicDifficultyMode>("same_as_original");
  const [customNotes, setCustomNotes] = useState<string>("");

  // 4. 2-Step Pipeline States (khởi tạo sạch theo trạng thái xóa trắng mặc định)
  const [blueprint, setBlueprint] = useState<ExamBlueprint>(EMPTY_CUSTOM_BLUEPRINT);
  const [showRawBlueprintJson, setShowRawBlueprintJson] = useState<boolean>(false);
  const [matrixMarkdown, setMatrixMarkdown] = useState<string>(EMPTY_MATRIX_MARKDOWN);
  const [examMarkdown, setExamMarkdown] = useState<string>(EMPTY_EXAM_MARKDOWN);
  const [gradingMarkdown, setGradingMarkdown] = useState<string>(EMPTY_GRADING_MARKDOWN);

  // 5. Loading & Pipeline Progress
  const [pipelineStage, setPipelineStage] = useState<
    "idle" | "stage1_extracting" | "stage2_generating" | "stage3_auditing"
  >("idle");
  const [pipelineProgress, setPipelineProgress] = useState<number>(0);
  const [pipelineStatusText, setPipelineStatusText] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // 5b. AI Self-Check & Audit State (100% Answer & Solution Verification)
  const [auditReport, setAuditReport] = useState<IsomorphicAuditResult | null>(null);
  const [showAuditDetails, setShowAuditDetails] = useState<boolean>(false);
  const [preAuditSnapshot, setPreAuditSnapshot] = useState<{
    examMarkdown: string;
    gradingMarkdown: string;
  } | null>(null);

  // 6. Active Result Tab (3 Required Tabs)
  const [activeResultTab, setActiveResultTab] = useState<"tab1_matrix" | "tab2_exam" | "tab3_grading">(
    "tab2_exam"
  );
  const [completenessReport, setCompletenessReport] = useState<{
    expectedTotal: number;
    generatedTotal: number;
    isExact100Percent: boolean;
    sectionSummary: Array<{
      sectionId: string;
      title: string;
      formatType: string;
      expectedCount: number;
      detectedCount: number;
      ok: boolean;
    }>;
  } | null>(null);
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);
  const [isNumericBatchOpen, setIsNumericBatchOpen] = useState<boolean>(false);
  const [numericVariants, setNumericVariants] = useState<NumericExamVariant[]>([]);

  // Refs for MathJax typesetting & Word/PDF export
  const tabContentRef = useRef<HTMLDivElement>(null);
  const fullBundleExportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentPresetConfig =
    ISOMORPHIC_PRESETS.find((p) => p.id === selectedPreset) || ISOMORPHIC_PRESETS[0];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // Trigger MathJax typesetting whenever tab or content changes
  useEffect(() => {
    if (tabContentRef.current) {
      typesetMathJax(tabContentRef.current);
      const t1 = setTimeout(() => {
        if (tabContentRef.current) typesetMathJax(tabContentRef.current);
      }, 150);
      return () => clearTimeout(t1);
    }
  }, [activeResultTab, matrixMarkdown, examMarkdown, gradingMarkdown, blueprint]);

  // Load built-in sample source exam + blueprint for a given preset
  const handleLoadSamplePreset = (presetId: IsomorphicPresetId = selectedPreset) => {
    setSelectedPreset(presetId);
    const found = ISOMORPHIC_PRESETS.find((p) => p.id === presetId);
    if (!found) return;

    setSourceOrigin("sample");
    setSourceText(found.sampleSourceExamText);
    setUploadedFiles([]);
    setBlueprint(found.sampleBlueprint);
    setMatrixMarkdown(cleanIsomorphicMarkdown(found.sampleMatrixMarkdown));
    setSchoolName(found.defaultSchoolName);
    setSchoolSubName(found.defaultSchoolSubName);
    setExamCode(found.defaultExamCode);
    setCompletenessReport(null);
    setAuditReport(null);
    setPreAuditSnapshot(null);
    setErrorMsg(null);

    if (presetId === "periodic_7991") {
      setExamMarkdown(cleanIsomorphicMarkdown(DEFAULT_ISOMORPHIC_EXAM_MARKDOWN));
      setGradingMarkdown(cleanIsomorphicMarkdown(DEFAULT_ISOMORPHIC_GRADING_MARKDOWN));
    } else {
      setExamMarkdown(
        cleanIsomorphicMarkdown(
          `### ĐÃ NẠP SẴN CẤU TRÚC & ĐỀ GỐC MẪU: ${found.fullTitle.toUpperCase()}\n\n` +
            `- **Ma trận & Bản đặc tả JSON Blueprint (${found.sampleBlueprint.items.length} mục/câu)** đã được phân tích và nạp sẵn ở **Tab 1: Ma trận & Đặc tả đối chiếu**.\n` +
            `- Bấm **"Chạy GĐ 2 từ Blueprint hiện tại"** (hoặc **"Chạy Trọn Bộ 2 Giai Đoạn"**) để AI sinh bộ **Đề đẳng cấu mới 100%** và **Đáp án - Hướng dẫn chấm chi tiết** theo đúng cấu trúc chuẩn của chế độ này.\n` +
            `- Nếu bạn tải lên đề thi gốc riêng (PDF / Word / Ảnh / Văn bản), hệ thống sẽ tự động thay thế đề mẫu và bám sát **100% đề gốc & yêu cầu của bạn**.`
        )
      );
      setGradingMarkdown(
        cleanIsomorphicMarkdown(
          `### HƯỚNG DẪN CHẤM SẼ ĐƯỢC SINH TỰ ĐỘNG CHO CHẾ ĐỘ: ${found.fullTitle.toUpperCase()}\n\n` +
            `Hãy bấm **"Chạy GĐ 2 từ Blueprint hiện tại"** hoặc **"Chạy Trọn Bộ 2 Giai Đoạn"** ở bảng điều khiển bên trái để tạo **Đề đẳng cấu** và **Đáp án – Hướng dẫn chấm chi tiết**.`
        )
      );
      setActiveResultTab("tab1_matrix");
    }

    showToast(`Đã nạp đề mẫu có sẵn: ${found.shortTitle}`);
  };

  // Switch Preset Mode (giữ nguyên trạng thái xóa trắng/đề gốc của GV khi đang ở chế độ custom)
  const handleSelectPreset = (presetId: IsomorphicPresetId) => {
    setSelectedPreset(presetId);
    const found = ISOMORPHIC_PRESETS.find((p) => p.id === presetId);
    if (!found) return;

    if (sourceOrigin === "sample") {
      handleLoadSamplePreset(presetId);
    } else {
      setSchoolName(found.defaultSchoolName);
      setSchoolSubName(found.defaultSchoolSubName);
      setExamCode(found.defaultExamCode);
      showToast(
        `Đã chọn chế độ chuẩn: ${found.shortTitle} (đang giữ chế độ đề gốc của bạn; bấm "Dùng đề mẫu có sẵn" nếu muốn nạp mẫu)`
      );
    }
  };

  // Clear to blank custom source mode (default)
  const handleClearToCustomSource = () => {
    setSourceOrigin("custom");
    setSourceText("");
    setUploadedFiles([]);
    setBlueprint(EMPTY_CUSTOM_BLUEPRINT);
    setMatrixMarkdown(EMPTY_MATRIX_MARKDOWN);
    setExamMarkdown(EMPTY_EXAM_MARKDOWN);
    setGradingMarkdown(EMPTY_GRADING_MARKDOWN);
    setCompletenessReport(null);
    setAuditReport(null);
    setPreAuditSnapshot(null);
    setErrorMsg(null);
    showToast("Đã chuyển về chế độ xóa trắng. Hãy tải file hoặc dán đề gốc của bạn!");
  };

  // Handle Multi-file Upload (PDF, Word .docx, Images, Text)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsReadingFile(true);
    setErrorMsg(null);
    const newFiles: UploadedSourceFile[] = [];
    let appendedText = "";

    const isCurrentlySample =
      sourceOrigin === "sample" ||
      ISOMORPHIC_PRESETS.some((p) => p.sampleSourceExamText.trim() === sourceText.trim());

    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const lowerName = file.name.toLowerCase();

        if (lowerName.endsWith(".docx")) {
          const ab = await file.arrayBuffer();
          const res = await mammoth.extractRawText({ arrayBuffer: ab });
          if (res.value && res.value.trim()) {
            appendedText += `\n\n--- NỘI DUNG TỪ FILE WORD (${file.name}) ---\n` + res.value.trim();
          }
        } else if (lowerName.endsWith(".txt") || file.type.startsWith("text/")) {
          const txt = await file.text();
          if (txt.trim()) {
            appendedText += `\n\n--- NỘI DUNG TỪ FILE (${file.name}) ---\n` + txt.trim();
          }
        } else {
          // PDF or Image -> Read as base64 Data URL for Gemini multimodal inspection
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error(`Không thể đọc tệp ${file.name}`));
            reader.readAsDataURL(file);
          });
          newFiles.push({
            name: file.name,
            type: file.type || (lowerName.endsWith(".pdf") ? "application/pdf" : "image/png"),
            size: file.size,
            data: dataUrl
          });
        }
      }

      setSourceOrigin("custom");

      if (isCurrentlySample) {
        // Isolate user's uploaded exam: wipe built-in sample text so sample never mixes with user files
        setUploadedFiles(newFiles);
        setSourceText(appendedText.trim());
      } else {
        if (newFiles.length > 0) {
          setUploadedFiles((prev) => [...prev, ...newFiles]);
        }
        if (appendedText.trim()) {
          setSourceText((prev) => (prev.trim() ? prev + appendedText : appendedText.trim()));
        }
      }

      showToast(
        `Đã nạp ${fileList.length} tệp đề gốc của bạn thành công! AI sẽ bám sát 100% đề gốc & yêu cầu.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "Lỗi khi đọc tệp tải lên.");
    } finally {
      setIsReadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ============================================================================
  // GIAI ĐOẠN 1: TRÍCH XUẤT MA TRẬN & ĐẶC TẢ ĐỀ GỐC (BLUEPRINT EXTRACTION)
  // ============================================================================
  const runStage1ExtractBlueprint = async (standalone = true): Promise<ExamBlueprint | null> => {
    if (!sourceText.trim() && uploadedFiles.length === 0) {
      setErrorMsg("Vui lòng tải lên tệp PDF/Word/Ảnh đề gốc hoặc dán văn bản đề gốc vào ô bên dưới.");
      return null;
    }

    setErrorMsg(null);
    setPipelineStage("stage1_extracting");
    setPipelineProgress(20);
    setPipelineStatusText(
      sourceOrigin === "custom"
        ? "Giai đoạn 1/2: Đang bám sát 100% đề gốc của bạn để trích xuất Ma trận & JSON Blueprint..."
        : "Giai đoạn 1/2: Đang quét đề gốc và trích xuất Ma trận & Bản đặc tả JSON Blueprint..."
    );

    try {
      const response = await apiFetch("/api/isomorphic-exam/extract-blueprint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: sourceText,
          files: uploadedFiles,
          presetId: selectedPreset,
          difficultyMode,
          customNotes,
          isCustomSource: sourceOrigin === "custom"
        })
      });

      const data = await response.json();
      if (!response.ok || !data?.blueprint) {
        throw new Error(
          data?.error || "Không thể trích xuất Ma trận Blueprint từ đề gốc. Vui lòng thử lại."
        );
      }

      setBlueprint(data.blueprint);
      setMatrixMarkdown(cleanIsomorphicMarkdown(buildMatrixMarkdownFromBlueprint(data.blueprint)));
      if (standalone) {
        setActiveResultTab("tab1_matrix");
        setPipelineStage("idle");
        setPipelineProgress(0);
      } else {
        setPipelineProgress(50);
      }
      showToast(
        `Giai đoạn 1 hoàn tất: Đã trích xuất ${data.blueprint.items?.length || 0} câu/ý từ đề gốc!`
      );
      return data.blueprint;
    } catch (err: any) {
      setErrorMsg(err?.message || "Lỗi ở Giai đoạn 1 (Trích xuất Ma trận đề gốc).");
      setPipelineStage("idle");
      setPipelineProgress(0);
      return null;
    }
  };

  // ============================================================================
  // GIAI ĐOẠN 2: SINH ĐỀ ĐẲNG CẤU & HƯỚNG DẪN CHẤM CHI TIẾT (ISOMORPHIC GENERATION)
  // ============================================================================
  const runStage2GenerateIsomorphicExam = async (
    blueprintToUse?: ExamBlueprint,
    codeToUse?: string
  ) => {
    const activeBp = blueprintToUse || blueprint;
    const activeCode = codeToUse || examCode;

    if (!activeBp || !Array.isArray(activeBp.items) || activeBp.items.length === 0) {
      setErrorMsg("Chưa có dữ liệu Blueprint từ Giai đoạn 1. Vui lòng chạy Giai đoạn 1 trước.");
      return;
    }

    setErrorMsg(null);
    setPipelineStage("stage2_generating");
    setPipelineProgress(65);
    const activeDifficultyMeta =
      ISOMORPHIC_DIFFICULTY_OPTIONS.find((opt) => opt.id === difficultyMode) ||
      ISOMORPHIC_DIFFICULTY_OPTIONS[0];
    setPipelineStatusText(
      `Giai đoạn 2/2: Đang sinh Đề đẳng cấu (Mã đề ${activeCode} • ${activeDifficultyMeta.guaranteeTag}), hoàn thiện hình SVG & lập Hướng dẫn chấm...`
    );

    try {
      const response = await apiFetch("/api/isomorphic-exam/generate-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprint: activeBp,
          presetId: selectedPreset,
          difficultyMode,
          sourceReferenceText: sourceText ? sourceText.slice(0, 45000) : "",
          examCode: activeCode,
          schoolName,
          schoolSubName,
          customNotes,
          isCustomSource: sourceOrigin === "custom"
        })
      });

      const data = await response.json();
      if (!response.ok || !data?.examMarkdown) {
        throw new Error(data?.error || "Không thể sinh Đề đẳng cấu ở Giai đoạn 2. Vui lòng thử lại.");
      }

      if (data.matrixMarkdown) {
        setMatrixMarkdown(cleanIsomorphicMarkdown(data.matrixMarkdown));
      }
      setExamMarkdown(cleanIsomorphicMarkdown(data.examMarkdown));
      if (data.gradingGuideMarkdown) {
        setGradingMarkdown(cleanIsomorphicMarkdown(data.gradingGuideMarkdown));
      }
      setCompletenessReport(data.completenessReport || null);
      setAuditReport(null);
      setPreAuditSnapshot(null);
      setNumericVariants([]);

      setPipelineProgress(100);
      setActiveResultTab("tab2_exam");
      const countSummary = data.completenessReport
        ? ` (${data.completenessReport.generatedTotal}/${data.completenessReport.expectedTotal} câu khớp 100%)`
        : "";
      showToast(`Đã sinh thành công Đề đẳng cấu Mã đề ${activeCode}${countSummary} và Hướng dẫn chấm!`);
    } catch (err: any) {
      setErrorMsg(err?.message || "Lỗi ở Giai đoạn 2 (Sinh Đề đẳng cấu).");
    } finally {
      setPipelineStage("idle");
      setTimeout(() => setPipelineProgress(0), 600);
    }
  };

  // Run Full 2-Step Pipeline sequentially in 1 click
  const handleRunFull2StepPipeline = async () => {
    const extractedBp = await runStage1ExtractBlueprint(false);
    if (extractedBp) {
      await runStage2GenerateIsomorphicExam(extractedBp, examCode);
    }
  };

  // Instantaneous Exam Code Shuffler in Tab 2
  const handleShuffleExamCode = () => {
    const nextCodeNum = (Number(examCode) || 101) + 1;
    const nextCode = String(nextCodeNum);
    setExamCode(nextCode);
    const { shuffledExam, shuffledGrading } = shuffleExamMarkdownForNewCode(
      examMarkdown,
      gradingMarkdown,
      nextCode
    );
    setExamMarkdown(shuffledExam);
    setGradingMarkdown(shuffledGrading);
    setAuditReport(null);
    setPreAuditSnapshot(null);
    showToast(`Đã trộn sang Mã đề ${nextCode} và cập nhật Bảng đáp án tương ứng!`);
  };

  // ============================================================================
  // GIAI ĐOẠN 3: AI TỰ KIỂM TRA & RÀ SOÁT 100% ĐÁP ÁN, LỜI GIẢI ĐỀ TƯƠNG TỰ
  // ============================================================================
  const handleAiAuditExam = async () => {
    if (!examMarkdown || examMarkdown.trim().length < 60) {
      setErrorMsg("Chưa có đề thi tương tự để AI kiểm tra. Vui lòng sinh đề ở Giai đoạn 2 trước.");
      return;
    }

    setErrorMsg(null);
    setPipelineStage("stage3_auditing");
    setPipelineProgress(35);
    setPipelineStatusText(
      `AI đang tự giải độc lập từng câu (Mã ${examCode}) & rà soát 100% đáp án trắc nghiệm, lời giải chi tiết...`
    );

    const backupSnapshot = {
      examMarkdown,
      gradingMarkdown,
    };

    try {
      const response = await apiFetch("/api/isomorphic-exam/audit-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examMarkdown,
          gradingGuideMarkdown: gradingMarkdown,
          examCode,
          subjectHint: blueprint?.metadata?.subject || "Toán học",
          gradeHint: blueprint?.metadata?.grade || "",
        }),
      });

      setPipelineProgress(85);
      const data = (await response.json()) as IsomorphicAuditResult & { error?: string };
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Không thể hoàn tất quá trình AI rà soát đề. Vui lòng thử lại.");
      }

      if (data.examWasModified && data.correctedExamMarkdown) {
        setExamMarkdown(cleanIsomorphicMarkdown(data.correctedExamMarkdown));
      }
      if (data.gradingWasModified && data.correctedGradingMarkdown) {
        setGradingMarkdown(cleanIsomorphicMarkdown(data.correctedGradingMarkdown));
      }
      if (data.examWasModified || data.gradingWasModified) {
        setPreAuditSnapshot(backupSnapshot);
      } else {
        setPreAuditSnapshot(null);
      }

      setAuditReport(data);
      setShowAuditDetails(data.errorCount > 0);
      setPipelineProgress(100);
      if (activeResultTab === "tab1_matrix") {
        setActiveResultTab("tab2_exam");
      }

      showToast(
        data.allCorrectInitially
          ? `AI đã thẩm định 100% (${data.totalQuestionsChecked} câu): Đáp án & lời giải hoàn toàn chính xác!`
          : `AI đã rà soát ${data.totalQuestionsChecked} câu, tự động sửa ${data.fixedCount} lỗi đáp án/lời giải. Đề đã chuẩn 100%!`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "Lỗi khi AI tự kiểm tra & rà soát đề.");
    } finally {
      setPipelineStage("idle");
      setTimeout(() => setPipelineProgress(0), 600);
    }
  };

  const handleUndoAuditChanges = () => {
    if (!preAuditSnapshot) return;
    setExamMarkdown(preAuditSnapshot.examMarkdown);
    setGradingMarkdown(preAuditSnapshot.gradingMarkdown);
    setPreAuditSnapshot(null);
    setAuditReport(null);
    showToast("Đã hoàn tác đề thi & đáp án về phiên bản trước khi AI rà soát.");
  };

  // Export Active Tab to Word (.docx)
  const handleExportActiveTabWord = async (mode: "omml" | "mathtype" = "omml", hideTableBorders: boolean = false, extraLayout?: "no-tables" | "two-column") => {
    if (!tabContentRef.current) return;
    setIsExportingWord(true);
    try {
      const tabSuffix =
        activeResultTab === "tab1_matrix"
          ? "MaTran_DacTa_CV7991"
          : activeResultTab === "tab2_exam"
          ? `DeDangCau_Ma${examCode}`
          : `DapAn_HDC_Ma${examCode}`;
      const fmtSuffix = extraLayout === "no-tables"
        ? "_KhongDangBang"
        : extraLayout === "two-column"
        ? "_2Cot_TietKiemGiay"
        : `${mode === "mathtype" ? "_MathType" : ""}${hideTableBorders ? "_KhongKeBang" : ""}`;
      const layoutOpts = extraLayout === "no-tables"
        ? { noTables: true }
        : extraLayout === "two-column"
        ? { layout: "two-column" as const, showPageNumbers: true }
        : hideTableBorders
        ? { hideTableBorders: true }
        : undefined;
      await exportHtmlToWord(
        tabContentRef.current,
        `${tabSuffix}${fmtSuffix}.docx`,
        mode,
        false,
        layoutOpts
      );
      showToast(
        extraLayout === "no-tables"
          ? `Đã xuất tệp Word (${tabSuffix}${fmtSuffix}.docx) không dạng bảng!`
          : extraLayout === "two-column"
          ? `Đã xuất tệp Word (${tabSuffix}${fmtSuffix}.docx) 2 cột tiết kiệm giấy!`
          : hideTableBorders
          ? `Đã xuất tệp Word (${tabSuffix}${fmtSuffix}.docx) không đường kẻ bảng!`
          : mode === "mathtype"
          ? `Đã xuất tệp Word (${tabSuffix}_MathType.docx) chuẩn MathType!`
          : `Đã xuất tệp Word (${tabSuffix}.docx) chuẩn Equation OMML!`
      );
    } catch (err: any) {
      showToast("Lỗi khi xuất file Word: " + (err?.message || "Vui lòng thử lại."));
    } finally {
      setIsExportingWord(false);
    }
  };

  // Export Full 3-in-1 Package (Ma trận + Đề thi + Đáp án & HDC) to Word (.docx)
  const handleExportFullBundleWord = async (mode: "omml" | "mathtype" = "omml", hideTableBorders: boolean = false, extraLayout?: "no-tables" | "two-column") => {
    if (!fullBundleExportRef.current) return;
    setIsExportingWord(true);
    try {
      typesetMathJax(fullBundleExportRef.current);
      await new Promise((r) => setTimeout(r, 250));
      const fmtSuffix = extraLayout === "no-tables"
        ? "_KhongDangBang"
        : extraLayout === "two-column"
        ? "_2Cot_TietKiemGiay"
        : `${mode === "mathtype" ? "_MathType" : ""}${hideTableBorders ? "_KhongKeBang" : ""}`;
      const layoutOpts = extraLayout === "no-tables"
        ? { noTables: true }
        : extraLayout === "two-column"
        ? { layout: "two-column" as const, showPageNumbers: true }
        : hideTableBorders
        ? { hideTableBorders: true }
        : undefined;
      await exportHtmlToWord(
        fullBundleExportRef.current,
        `HoSo_DeDangCau_Ma${examCode}_Full_3in1${fmtSuffix}.docx`,
        mode,
        false,
        layoutOpts
      );
      showToast(
        extraLayout === "no-tables"
          ? "Đã xuất trọn bộ Hồ sơ Đề đẳng cấu ra file Word (không dạng bảng)!"
          : extraLayout === "two-column"
          ? "Đã xuất trọn bộ Hồ sơ Đề đẳng cấu ra file Word 2 cột tiết kiệm giấy!"
          : hideTableBorders
          ? "Đã xuất trọn bộ Hồ sơ Đề đẳng cấu ra file Word (không đường kẻ bảng)!"
          : "Đã xuất trọn bộ Hồ sơ Đề đẳng cấu (Ma trận + Đề thi + HDC) ra file Word (.docx)!"
      );
    } catch (err: any) {
      showToast("Lỗi khi xuất trọn bộ Word: " + (err?.message || "Vui lòng thử lại."));
    } finally {
      setIsExportingWord(false);
    }
  };

  // Print / Save PDF
  const handlePrintPdf = async () => {
    if (!tabContentRef.current) return;
    try {
      await printElement(tabContentRef.current, `DeDangCau_Ma${examCode}`);
    } catch (_) {
      showToast("Không thể mở cửa sổ In/PDF.");
    }
  };

  const handleCopyActiveMarkdown = () => {
    const contentToCopy =
      activeResultTab === "tab1_matrix"
        ? matrixMarkdown
        : activeResultTab === "tab2_exam"
        ? examMarkdown
        : gradingMarkdown;
    navigator.clipboard.writeText(contentToCopy);
    showToast("Đã sao chép nội dung vào bộ nhớ tạm!");
  };

  const isBusy = pipelineStage !== "idle";

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-6 space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* Hướng dẫn sử dụng nhanh ngay trên cùng - dễ quan sát và thao tác */}
      <FeatureQuickGuideBanner
        sectionId="isomorphic_exam"
        titleOverride="Hướng dẫn sử dụng Mục 5b: Tạo Đề Tương Tự (Đề Đẳng Cấu)"
        className="!mb-0"
      />

      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-emerald-950 border border-indigo-700/50 p-6 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-md text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                2-Step AI Pipeline (Blueprint JSON → Isomorphic Exam)
              </span>
              <span className="px-3 py-1 rounded-md text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Chuẩn CV 7991/BGDĐT & GDPT 2018
              </span>
              <span className="px-3 py-1 rounded-md text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                Tự động vẽ Hình SVG & Bảng biểu
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-3">
              <Wand2 className="w-8 h-8 text-emerald-400 shrink-0" />
              Tạo Đề Tương Tự Từ Đề Gốc Bất Kỳ (Đề Đẳng Cấu)
            </h1>
            <p className="text-sm text-slate-300 max-w-4xl leading-relaxed">
              Phân tích sâu đề gốc bằng quy trình 2 giai đoạn: Trích xuất Ma trận &amp; Bản đặc tả (Blueprint JSON) giữ nguyên 100% cấu trúc, tỷ lệ nhận thức và kỹ thuật giải cốt lõi → Sinh đề mới đẳng cấu hoàn toàn về số liệu, hàm số, hình học SVG kèm Hướng dẫn chấm chia nhỏ đến 0,25 điểm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleExportFullBundleWord("omml")}
              disabled={isExportingWord}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer transition-all"
              title="Xuất trọn bộ hồ sơ 3-in-1 công thức chuẩn Word Equation (OMML)"
            >
              {isExportingWord ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Xuất Word (Equation) 3-in-1</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportFullBundleWord("mathtype")}
              disabled={isExportingWord}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 cursor-pointer transition-all"
              title="Xuất trọn bộ hồ sơ 3-in-1 công thức chuẩn Word MathType"
            >
              {isExportingWord ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Xuất Word (MathType) 3-in-1</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportFullBundleWord("omml", true)}
              disabled={isExportingWord}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-amber-600/30 cursor-pointer transition-all"
              title="Tải file Word (.docx) trọn bộ 3-in-1 không có đường kẻ bảng"
            >
              {isExportingWord ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Word (Không kẻ bảng) 3-in-1</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportFullBundleWord("omml", false, "no-tables")}
              disabled={isExportingWord}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-teal-600/30 cursor-pointer transition-all"
              title="Tải file Word (.docx) trọn bộ 3-in-1 dạng văn bản thuần, không dùng khung bảng"
            >
              {isExportingWord ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Word (Không dạng bảng) 3-in-1</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportFullBundleWord("omml", false, "two-column")}
              disabled={isExportingWord}
              className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-cyan-600/30 cursor-pointer transition-all"
              title="Tải file Word (.docx) trọn bộ 3-in-1 bố cục 2 cột tiết kiệm giấy in ấn"
            >
              {isExportingWord ? (
                <RotateCw className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Word 2 cột (Tiết kiệm giấy)</span>
            </button>
          </div>
        </div>

        {/* QUICK-SELECT 5 PRESETS BAR */}
        <div className="mt-6 pt-5 border-t border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-400" />
              Chọn nhanh 5 Chế độ Ra đề Đẳng cấu (Preset chuẩn Bộ/Sở GD&ĐT):
            </span>
            <span className="text-xs text-slate-400">
              Đang chọn: <strong className="text-emerald-400">{currentPresetConfig.fullTitle}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {ISOMORPHIC_PRESETS.map((preset) => {
              const isSelected = selectedPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-indigo-600/25 border-emerald-400 shadow-lg shadow-indigo-950/60 ring-1 ring-emerald-400/60"
                      : "bg-slate-900/80 border-slate-700/80 hover:bg-slate-800/80 hover:border-slate-600"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          isSelected
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-slate-800 text-indigo-300"
                        }`}
                      >
                        {preset.badge}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {preset.defaultDuration} • Thang {preset.defaultTotalPoints}đ
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug">
                      {preset.shortTitle}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {preset.description}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-800/80 text-[11px] text-emerald-400 font-medium flex items-center justify-between">
                    <span className="truncate">{preset.standardsNote}</span>
                    {isSelected && <Check className="w-4 h-4 shrink-0 text-emerald-400" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MAIN WORKSPACE: LEFT INPUT & PIPELINE CONTROLS (5 COLS) | RIGHT 3-TAB PREVIEW (7 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT PANEL */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-5 shadow-xl space-y-5">
            <div className="space-y-3 border-b border-slate-700 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Upload className="w-5 h-5 text-emerald-400" />
                  Nguồn Đề Gốc (PDF / Word / Ảnh / Văn bản)
                </h2>
                {sourceOrigin === "custom" && (sourceText.trim().length > 0 || uploadedFiles.length > 0) && (
                  <button
                    type="button"
                    onClick={handleClearToCustomSource}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                  >
                    Xóa trắng nội dung
                  </button>
                )}
              </div>

              {/* Hai nút lựa chọn nguồn đề gốc rõ ràng: Đề gốc của GV (Mặc định) | Dùng mẫu có sẵn */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (sourceOrigin !== "custom") {
                      handleClearToCustomSource();
                    }
                  }}
                  className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    sourceOrigin === "custom"
                      ? "bg-emerald-600/25 border-emerald-400 text-emerald-200 ring-1 ring-emerald-400/50 shadow-md"
                      : "bg-slate-900/75 border-slate-700 text-slate-300 hover:bg-slate-900 hover:border-slate-500"
                  }`}
                >
                  <Upload className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>Đưa đề gốc của tôi lên (Mặc định)</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleLoadSamplePreset(selectedPreset)}
                  className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    sourceOrigin === "sample"
                      ? "bg-indigo-600/30 border-indigo-400 text-indigo-100 ring-1 ring-indigo-400/50 shadow-md"
                      : "bg-slate-900/75 border-slate-700 text-slate-300 hover:bg-slate-900 hover:border-indigo-500/70 hover:text-indigo-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4 shrink-0 text-indigo-400" />
                  <span>Dùng đề mẫu có sẵn ({currentPresetConfig.badge})</span>
                </button>
              </div>
            </div>

            {/* Source Origin Status Banner */}
            <div
              className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                sourceOrigin === "custom"
                  ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-200"
                  : "bg-indigo-950/50 border-indigo-500/40 text-indigo-200"
              }`}
            >
              <span className="font-semibold">
                {sourceOrigin === "custom"
                  ? sourceText.trim() || uploadedFiles.length > 0
                    ? "Đang dùng: Đề gốc của bạn — AI sẽ bám sát 100% cấu trúc, câu hỏi & yêu cầu bổ sung"
                    : "Đang ở trạng thái xóa trắng (Mặc định) — Hãy tải file đề gốc hoặc dán nội dung bên dưới"
                  : `Đang dùng: Đề gốc mẫu có sẵn (${currentPresetConfig.badge})`}
              </span>
            </div>

            {/* File Dropzone */}
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReadingFile || isBusy}
                className="w-full py-3.5 px-4 rounded-xl border-2 border-dashed border-indigo-500/50 hover:border-emerald-400 bg-slate-900/70 hover:bg-slate-900 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              >
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <Upload className="w-4 h-4" />
                  <span>
                    {isReadingFile
                      ? "Đang đọc tệp đề gốc..."
                      : "Tải lên tệp Đề gốc (.PDF, .DOCX, Ảnh chụp đề thi)"}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Hỗ trợ đọc trực tiếp công thức Toán, bảng biến thiên và hình vẽ từ PDF / Ảnh bằng Gemini Multimodal
                </span>
              </button>

              {/* Uploaded Files List */}
              {uploadedFiles.length > 0 && (
                <div className="space-y-1.5">
                  {uploadedFiles.map((f, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                        <span className="truncate font-medium text-slate-200">{f.name}</span>
                        <span className="text-[10px] text-slate-500">
                          ({Math.round(f.size / 1024)} KB)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadedFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                        title="Xóa tệp"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Source Exam Textarea */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">
                  Nội dung văn bản Đề gốc (có thể dán trực tiếp hoặc chỉnh sửa):
                </label>
                <span className="text-[11px] text-slate-400">
                  {sourceText.length} ký tự
                </span>
              </div>
              <textarea
                rows={9}
                value={sourceText}
                onChange={(e) => {
                  const val = e.target.value;
                  setSourceText(val);
                  if (val.trim() !== currentPresetConfig.sampleSourceExamText.trim()) {
                    setSourceOrigin("custom");
                  }
                }}
                placeholder="Dán nội dung đề thi gốc vào đây hoặc tải lên file PDF / Word / Ảnh ở trên..."
                className="w-full rounded-xl bg-slate-950/90 border border-slate-700 p-3 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Header & Custom Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-700/80">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Cơ quan chủ quản
                </label>
                <input
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Tên Trường / Đơn vị
                </label>
                <input
                  type="text"
                  value={schoolSubName}
                  onChange={(e) => setSchoolSubName(e.target.value)}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Mã đề khởi tạo
                </label>
                <input
                  type="text"
                  value={examCode}
                  onChange={(e) => setExamCode(e.target.value)}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-emerald-400 font-bold"
                />
              </div>
            </div>

            {/* Difficulty Level Selector (Strict Non-Downgrade Guarantee) */}
            <div className="space-y-2.5 pt-2 border-t border-slate-700/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Tùy chọn Mức độ Đề tương tự</span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Không bao giờ giảm độ khó</span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {ISOMORPHIC_DIFFICULTY_OPTIONS.map((opt) => {
                  const isActive = difficultyMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDifficultyMode(opt.id)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? opt.id === "same_as_original"
                            ? "bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-400/50 shadow-md"
                            : opt.id === "harder"
                            ? "bg-amber-950/60 border-amber-400 ring-1 ring-amber-400/50 shadow-md"
                            : "bg-rose-950/60 border-rose-400 ring-1 ring-rose-400/50 shadow-md"
                          : "bg-slate-900/75 border-slate-700/80 hover:bg-slate-900 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <span
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                              isActive
                                ? "border-emerald-400 bg-emerald-500 text-slate-950"
                                : "border-slate-500"
                            }`}
                          >
                            {isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span>{opt.label}</span>
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                            isActive
                              ? opt.id === "same_as_original"
                                ? "bg-emerald-500 text-slate-950"
                                : opt.id === "harder"
                                ? "bg-amber-400 text-slate-950"
                                : "bg-rose-400 text-slate-950"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <p className="mt-1 pl-5 text-[11px] text-slate-300 leading-relaxed">
                        {opt.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-400 bg-slate-900/70 border border-slate-700/70 rounded-lg px-2.5 py-1.5 leading-relaxed">
                <strong className="text-emerald-300">Cam kết chuẩn độ khó:</strong> Kể cả khi thầy/cô không chọn tùy chọn nào, hệ thống luôn mặc định giữ nguyên <strong>100% mức độ khó và dạng câu hỏi</strong> như đề gốc (tuyệt đối không làm dễ đi), đồng thời kiểm tra và vẽ đầy đủ chi tiết từng hình minh họa SVG.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Yêu cầu bổ sung cho AI (Tùy chọn - VD: Giới hạn đến Chương II, đổi bối cảnh thực tế sang kinh tế...):
              </label>
              <input
                type="text"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Nhập ghi chú giới hạn kiến thức hoặc bối cảnh thực tế nếu muốn..."
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-200"
              />
            </div>

            {/* Error Alert */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-700 text-rose-200 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* 2-STEP PIPELINE EXECUTION BUTTONS */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleRunFull2StepPipeline}
                disabled={isBusy}
                className={`w-full py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-xl transition-all cursor-pointer ${
                  isBusy
                    ? "bg-indigo-800/60 text-indigo-200 cursor-not-allowed"
                    : "bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white shadow-emerald-900/40"
                }`}
              >
                {isBusy ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>{pipelineStatusText}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <span>Chạy Trọn Bộ 2 Giai Đoạn: Trích Xuất Blueprint → Sinh Đề Đẳng Cấu</span>
                  </>
                )}
              </button>

              {/* Individual Stage Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => runStage1ExtractBlueprint()}
                  disabled={isBusy}
                  className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-indigo-300 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Table className="w-3.5 h-3.5" />
                  <span>Chỉ chạy GĐ 1 (Trích xuất Ma trận)</span>
                </button>
                <button
                  type="button"
                  onClick={() => runStage2GenerateIsomorphicExam()}
                  disabled={isBusy}
                  className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Chạy GĐ 2 từ Blueprint hiện tại</span>
                </button>
              </div>

              {/* Step 3: Dedicated AI Audit & 100% Answer/Solution Verification Button */}
              <button
                type="button"
                onClick={handleAiAuditExam}
                disabled={isBusy}
                className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer shadow-md ${
                  pipelineStage === "stage3_auditing"
                    ? "bg-emerald-900/70 border-emerald-500 text-emerald-200 cursor-not-allowed"
                    : "bg-gradient-to-r from-amber-500/20 via-emerald-600/25 to-cyan-600/25 hover:from-amber-500/30 hover:to-cyan-500/35 border-emerald-400/60 text-emerald-200"
                }`}
                title="AI tự giải lại độc lập từng câu hỏi, đối chiếu đáp án trắc nghiệm & lời giải chi tiết, tự động sửa mọi sai sót về 0%"
              >
                {pipelineStage === "stage3_auditing" ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-emerald-300" />
                    <span>AI đang tự giải kiểm chứng 100% đáp án & lời giải...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>AI Tự Kiểm Tra & Rà Soát Đề (Chuẩn 100% Đáp Án & Lời Giải)</span>
                  </>
                )}
              </button>

              {/* Pipeline Progress Bar */}
              {isBusy && (
                <div className="space-y-1 pt-1">
                  <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-700">
                    <div
                      className="bg-gradient-to-r from-emerald-400 to-indigo-500 h-full transition-all duration-300"
                      style={{ width: `${pipelineProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* EXTRACTED BLUEPRINT QUICK SUMMARY CARD */}
          <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                Tóm tắt JSON Blueprint Đề gốc (Giai đoạn 1)
              </h3>
              <button
                type="button"
                onClick={() => setShowRawBlueprintJson((v) => !v)}
                className="text-[11px] font-semibold text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showRawBlueprintJson ? "Ẩn JSON thô" : "Xem/Sửa JSON"}</span>
              </button>
            </div>

            {/* Cognitive Level Ratio Bars */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80">
                <div className="text-[11px] text-slate-400">Nhận biết</div>
                <div className="text-base font-extrabold text-emerald-400">
                  {blueprint.cognitive_ratio?.nhan_biet_percent ?? 40}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {blueprint.cognitive_ratio?.nhan_biet_points ?? 4.0} điểm
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80">
                <div className="text-[11px] text-slate-400">Thông hiểu</div>
                <div className="text-base font-extrabold text-blue-400">
                  {blueprint.cognitive_ratio?.thong_hieu_percent ?? 30}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {blueprint.cognitive_ratio?.thong_hieu_points ?? 3.0} điểm
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80">
                <div className="text-[11px] text-slate-400">Vận dụng</div>
                <div className="text-base font-extrabold text-amber-400">
                  {blueprint.cognitive_ratio?.van_dung_percent ?? 20}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {blueprint.cognitive_ratio?.van_dung_points ?? 2.0} điểm
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80">
                <div className="text-[11px] text-slate-400">Vận dụng cao</div>
                <div className="text-base font-extrabold text-rose-400">
                  {blueprint.cognitive_ratio?.van_dung_cao_percent ?? 10}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {blueprint.cognitive_ratio?.van_dung_cao_points ?? 1.0} điểm
                </div>
              </div>
            </div>

            {showRawBlueprintJson ? (
              <textarea
                rows={10}
                value={JSON.stringify(blueprint, null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    if (parsed && Array.isArray(parsed.items)) {
                      setBlueprint(parsed);
                    }
                  } catch (_) {}
                }}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-[11px] font-mono text-emerald-300"
              />
            ) : (
              <div className="text-xs text-slate-300 space-y-1.5 bg-slate-900/70 p-3 rounded-xl border border-slate-800">
                <div>
                  <span className="text-slate-400">Đề gốc:</span>{" "}
                  <strong className="text-white">{blueprint.metadata?.exam_title}</strong>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    <span className="text-slate-400">Môn/Khối:</span>{" "}
                    <strong>
                      {blueprint.metadata?.subject} - {blueprint.metadata?.grade}
                    </strong>
                  </span>
                  <span>
                    <span className="text-slate-400">Thời gian:</span>{" "}
                    <strong>{blueprint.metadata?.duration}</strong>
                  </span>
                  <span>
                    <span className="text-slate-400">Số mục/ý:</span>{" "}
                    <strong className="text-emerald-400">{blueprint.items?.length || 0} mục</strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: 3 VISUAL TABS & WORD EXPORT */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="bg-slate-800/90 border border-slate-700 rounded-2xl p-5 shadow-xl flex flex-col flex-1 min-h-[720px]">
            {/* 3 TABS NAVIGATION HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-700">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveResultTab("tab1_matrix")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeResultTab === "tab1_matrix"
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                      : "bg-slate-900/80 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <Table className="w-4 h-4 text-amber-300" />
                  <span>Tab 1: Ma trận & Đặc tả đối chiếu</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveResultTab("tab2_exam")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeResultTab === "tab2_exam"
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                      : "bg-slate-900/80 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <FileText className="w-4 h-4 text-emerald-300" />
                  <span>Tab 2: Đề thi tương tự (Mã {examCode})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveResultTab("tab3_grading")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    activeResultTab === "tab3_grading"
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                      : "bg-slate-900/80 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <FileCheck className="w-4 h-4 text-cyan-300" />
                  <span>Tab 3: Đáp án & Thang điểm chi tiết</span>
                </button>
              </div>

              {/* Action Toolbar for Current Tab */}
              <div className="flex flex-wrap items-center gap-2">
                {(activeResultTab === "tab2_exam" || activeResultTab === "tab3_grading") && (
                  <button
                    type="button"
                    onClick={handleAiAuditExam}
                    disabled={isBusy}
                    title="AI tự giải lại độc lập từng câu và tự động sửa mọi sai sót về đáp án trắc nghiệm, Đúng/Sai, Trả lời ngắn và lời giải chi tiết"
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                      pipelineStage === "stage3_auditing"
                        ? "bg-emerald-800/70 border-emerald-400 text-emerald-100 cursor-not-allowed"
                        : auditReport?.readyToUse100Percent
                        ? "bg-emerald-600/25 hover:bg-emerald-600/35 border-emerald-400 text-emerald-200"
                        : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border-emerald-400/50 text-white"
                    }`}
                  >
                    {pipelineStage === "stage3_auditing" ? (
                      <RotateCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {pipelineStage === "stage3_auditing"
                        ? "Đang rà soát 100%..."
                        : auditReport
                        ? "AI Rà soát lại (100%)"
                        : "AI Tự kiểm tra & Rà soát đề"}
                    </span>
                  </button>
                )}

                {activeResultTab === "tab2_exam" && (
                  <button
                    type="button"
                    onClick={handleShuffleExamCode}
                    title="Trộn thứ tự phương án A, B, C, D sang mã đề mới và tự động cập nhật bảng đáp án"
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Trộn mã đề ({Number(examCode) + 1})</span>
                  </button>
                )}

                {(activeResultTab === "tab2_exam" || activeResultTab === "tab3_grading") && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      if (!examMarkdown || examMarkdown === EMPTY_EXAM_MARKDOWN || examMarkdown.trim().length < 80) {
                        showToast(
                          "Vui lòng sinh đề tương tự ở Bước 2 (hoặc chọn Dùng đề mẫu có sẵn) trước khi sinh 2–24 mã đề đổi số."
                        );
                        return;
                      }
                      setIsNumericBatchOpen(true);
                    }}
                    title="Sinh đồng thời 2 đến 24 mã đề tương tự chỉ đổi số so với đề gốc bước trước, tự động tính lại đáp án & xuất trọn bộ Word/ZIP"
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 border border-cyan-400/50 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all disabled:opacity-50"
                  >
                    <CopyPlus className="w-3.5 h-3.5" />
                    <span>Sinh 2–24 mã đề đổi số</span>
                    {numericVariants.filter((v) => v.status === "done").length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-extrabold tabular-nums">
                        {numericVariants.filter((v) => v.status === "done").length} mã
                      </span>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyActiveMarkdown}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                  title="Sao chép Markdown của Tab hiện tại"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sao chép</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportActiveTabWord("omml")}
                  disabled={isExportingWord}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  title="Xuất tab hiện tại sang tệp Word (.docx) công thức chuẩn Word Equation (OMML)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất Word (Equation)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportActiveTabWord("mathtype")}
                  disabled={isExportingWord}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  title="Xuất tab hiện tại sang tệp Word (.docx) công thức chuẩn Word MathType"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất Word (MathType)</span>
                </button>

                <SplitWordExportButton
                  targetRef={tabContentRef}
                  documentTitle={
                    activeResultTab === "tab1_matrix"
                      ? "Ma trận & Đặc tả đề đẳng cấu"
                      : activeResultTab === "tab2_exam"
                      ? `Đề đẳng cấu - Mã đề ${examCode}`
                      : `Đáp án & Hướng dẫn chấm - Mã đề ${examCode}`
                  }
                  disabled={isExportingWord}
                  label="Tải Word từng phần"
                  onBeforeScan={async () => {
                    if (tabContentRef.current) {
                      await typesetMathJax(tabContentRef.current);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                />

                <button
                  type="button"
                  onClick={() => handleExportActiveTabWord("omml", true)}
                  disabled={isExportingWord}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  title="Tải file Word (.docx) tab hiện tại công thức chuẩn Equation (OMML) và ẩn toàn bộ đường kẻ bảng"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word (Không kẻ bảng)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportActiveTabWord("omml", false, "no-tables")}
                  disabled={isExportingWord}
                  className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  title="Tải file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word (Không dạng bảng)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportActiveTabWord("omml", false, "two-column")}
                  disabled={isExportingWord}
                  className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  title="Tải file Word (.docx) bố cục 2 cột tiết kiệm giấy in ấn"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word 2 cột (Tiết kiệm giấy)</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                  title="In hoặc xuất PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">In / PDF</span>
                </button>
              </div>
            </div>

            {/* COMPLETENESS VERIFICATION BAR FOR TAB 2 */}
            {activeResultTab === "tab2_exam" && completenessReport && (
              <div
                className={`mt-3 px-3.5 py-2 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                  completenessReport.isExact100Percent
                    ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-200"
                    : "bg-amber-950/60 border-amber-500/40 text-amber-200"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {completenessReport.isExact100Percent
                      ? `Kiểm duyệt 100%: Đủ chính xác ${completenessReport.generatedTotal}/${completenessReport.expectedTotal} câu, khớp 1-đổi-1 dạng toán đề gốc`
                      : `Kiểm đếm đề sinh ra: ${completenessReport.generatedTotal}/${completenessReport.expectedTotal} câu`}
                  </span>
                </div>
                {completenessReport.sectionSummary?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {completenessReport.sectionSummary.map((s, idx) => (
                      <span
                        key={`${s.sectionId}_${idx}`}
                        className={`px-2 py-0.5 rounded-md font-medium ${
                          s.ok
                            ? "bg-emerald-500/20 text-emerald-200 border border-emerald-500/30"
                            : "bg-amber-500/20 text-amber-200 border border-amber-500/30"
                        }`}
                      >
                        {s.sectionId}: {s.detectedCount}/{s.expectedCount} câu
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* AI SELF-CHECK & 100% AUDIT VERIFICATION REPORT BANNER */}
            {(activeResultTab === "tab2_exam" || activeResultTab === "tab3_grading") && auditReport && (
              <div
                className={`mt-3 rounded-xl border text-xs overflow-hidden transition-all ${
                  auditReport.readyToUse100Percent
                    ? "bg-emerald-950/65 border-emerald-500/50 text-emerald-100"
                    : "bg-amber-950/65 border-amber-500/50 text-amber-100"
                }`}
              >
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
                    <CheckCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-extrabold text-sm flex flex-wrap items-center gap-2">
                        <span>
                          {auditReport.allCorrectInitially
                            ? "AI Đã Thẩm Định 100% Chính Xác — Sẵn Sàng Sử Dụng Ngay"
                            : `AI Đã Rà Soát & Tự Động Sửa ${auditReport.fixedCount} Lỗi — Hiện Đạt Chuẩn 100%`}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
                          Đã kiểm chứng {auditReport.totalQuestionsChecked} câu
                        </span>
                        {auditReport.fixedCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-bold">
                            Đã sửa {auditReport.fixedCount} lỗi
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-200 leading-relaxed">
                        {auditReport.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {preAuditSnapshot && (
                      <button
                        type="button"
                        onClick={handleUndoAuditChanges}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-600 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        title="Khôi phục đề & đáp án trước khi AI chỉnh sửa"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Hoàn tác</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowAuditDetails((v) => !v)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {showAuditDetails ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Thu gọn báo cáo</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Xem chi tiết {auditReport.findings.length} câu</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {showAuditDetails && auditReport.findings.length > 0 && (
                  <div className="border-t border-emerald-500/30 bg-slate-950/70 max-h-[260px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-900/90 text-slate-300 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 border-b border-slate-800 w-36">Câu / Phần</th>
                          <th className="px-3 py-2 border-b border-slate-800 w-24 text-center">Kết quả</th>
                          <th className="px-3 py-2 border-b border-slate-800 w-44">Đáp án chuẩn</th>
                          <th className="px-3 py-2 border-b border-slate-800">Chi tiết rà soát / Chỉnh sửa</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditReport.findings.map((item, idx) => (
                          <tr
                            key={`${item.questionLabel}_${idx}`}
                            className={`border-b border-slate-800/80 ${
                              item.status === "fixed"
                                ? "bg-amber-950/35"
                                : item.status === "warning"
                                ? "bg-rose-950/35"
                                : "hover:bg-slate-900/50"
                            }`}
                          >
                            <td className="px-3 py-2 font-bold text-slate-100">
                              <div>{item.questionLabel}</div>
                              <div className="text-[10px] font-normal text-slate-400">{item.section}</div>
                            </td>
                            <td className="px-3 py-2 text-center">
                              {item.status === "ok" ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                                  Chuẩn 100%
                                </span>
                              ) : item.status === "fixed" ? (
                                <span className="px-2 py-0.5 rounded bg-amber-500/25 text-amber-200 font-bold">
                                  Đã tự sửa
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-rose-500/25 text-rose-200 font-bold">
                                  Lưu ý
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 font-mono text-cyan-300">
                              {item.status === "fixed" && item.originalAnswer && item.verifiedAnswer && item.originalAnswer !== item.verifiedAnswer ? (
                                <span>
                                  <span className="line-through text-rose-400 mr-1.5">{item.originalAnswer}</span>
                                  <span>→ </span>
                                  <strong className="text-emerald-300">{item.verifiedAnswer}</strong>
                                </span>
                              ) : (
                                <span>{item.verifiedAnswer || item.originalAnswer || "Đã khớp"}</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-slate-300 leading-relaxed">
                              {item.status === "ok" ? (
                                <span className="text-slate-400">
                                  Đề bài, phép tính, đáp án và lời giải đã đối chiếu khớp chính xác.
                                </span>
                              ) : (
                                <div className="space-y-0.5">
                                  {item.issueDescription && (
                                    <div className="text-amber-200">
                                      <strong>Phát hiện:</strong> {item.issueDescription}
                                    </div>
                                  )}
                                  {item.fixApplied && (
                                    <div className="text-emerald-300">
                                      <strong>Đã sửa:</strong> {item.fixApplied}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* DOCUMENT RENDERING AREA (WHITE PAPER A4 PREVIEW) */}
            <div className="flex-1 mt-4 overflow-y-auto max-h-[800px] pr-1 custom-scrollbar">
              <div
                ref={tabContentRef}
                className="bg-white text-slate-900 p-6 md:p-8 rounded-xl shadow-inner border border-slate-200 tex2jax_process"
                style={{ fontFamily: "'Times New Roman', serif", lineHeight: 1.65 }}
              >
                {activeResultTab === "tab1_matrix" && (
                  <div className="space-y-6">
                    {/* Rendered Markdown Matrix & Specification Table */}
                    <MarkdownRenderer
                      key={`iso_matrix_${matrixMarkdown.length}`}
                      content={matrixMarkdown}
                      skipWorksheetFormatting
                    />

                    {/* Detailed Blueprint Items Table from Stage 1 */}
                    <div className="pt-4 border-t border-slate-300">
                      <h3 className="text-base font-bold text-slate-900 mb-3">
                        PHỤ LỤC: BẢNG ĐẶC TẢ CHI TIẾT KỸ THUẬT GIẢI & BẪY TƯ DUY TRÍCH XUẤT TỪ ĐỀ GỐC (GIAI ĐOẠN 1)
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse border border-slate-400 text-xs">
                          <thead>
                            <tr className="bg-slate-100 text-slate-900 font-bold">
                              <th className="border border-slate-400 px-2.5 py-2 text-center w-24">
                                Câu / Ý
                              </th>
                              <th className="border border-slate-400 px-2.5 py-2 text-center w-16">
                                Điểm
                              </th>
                              <th className="border border-slate-400 px-2.5 py-2 text-left">
                                Chuyên đề / Mạch kiến thức
                              </th>
                              <th className="border border-slate-400 px-2.5 py-2 text-center w-24">
                                Mức độ
                              </th>
                              <th className="border border-slate-400 px-2.5 py-2 text-left">
                                Kỹ thuật giải cốt lõi & Bẫy tư duy
                              </th>
                              <th className="border border-slate-400 px-2.5 py-2 text-left">
                                Bối cảnh thực tế / Hình vẽ & Bảng
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {(blueprint.items || []).map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-50">
                                <td className="border border-slate-400 px-2.5 py-2 font-bold text-center">
                                  {item.id}
                                </td>
                                <td className="border border-slate-400 px-2.5 py-2 text-center font-semibold">
                                  {item.points}đ
                                </td>
                                <td className="border border-slate-400 px-2.5 py-2">
                                  <div className="font-bold">{item.topic}</div>
                                  {item.subtopic && (
                                    <div className="text-slate-600 italic">{item.subtopic}</div>
                                  )}
                                </td>
                                <td className="border border-slate-400 px-2.5 py-2 text-center font-semibold">
                                  {item.cognitive_level}
                                </td>
                                <td className="border border-slate-400 px-2.5 py-2">
                                  <MarkdownRenderer
                                    content={item.core_technique || ""}
                                    skipWorksheetFormatting
                                  />
                                </td>
                                <td className="border border-slate-400 px-2.5 py-2">
                                  {item.real_world_context && (
                                    <div>
                                      <strong>Thực tế:</strong> {item.real_world_context}
                                    </div>
                                  )}
                                  {item.visual_description && (
                                    <div>
                                      <strong>Trực quan:</strong> {item.visual_description}
                                    </div>
                                  )}
                                  {!item.real_world_context && !item.visual_description && (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {activeResultTab === "tab2_exam" && (
                  <MarkdownRenderer
                    key={`iso_exam_${examCode}_${examMarkdown.length}`}
                    content={examMarkdown}
                    skipWorksheetFormatting
                  />
                )}

                {activeResultTab === "tab3_grading" && (
                  <MarkdownRenderer
                    key={`iso_grading_${examCode}_${gradingMarkdown.length}`}
                    content={gradingMarkdown}
                    skipWorksheetFormatting
                  />
                )}
              </div>
            </div>

            {/* Hidden Full Bundle Container for 3-in-1 Word Export */}
            <div
              ref={fullBundleExportRef}
              className="hidden tex2jax_process"
              style={{ fontFamily: "'Times New Roman', serif" }}
            >
              <h1>PHẦN 1: MA TRẬN & BẢN ĐẶC TẢ ĐỐI CHIẾU (CHUẨN CÔNG VĂN 7991/BGDĐT)</h1>
              <MarkdownRenderer content={matrixMarkdown} skipWorksheetFormatting />
              <hr />
              <h1>PHẦN 2: ĐỀ THI ĐẲNG CẤU (MÃ ĐỀ {examCode})</h1>
              <MarkdownRenderer content={examMarkdown} skipWorksheetFormatting />
              <hr />
              <h1>PHẦN 3: ĐÁP ÁN – HƯỚNG DẪN CHẤM – THANG ĐIỂM CHI TIẾT</h1>
              <MarkdownRenderer content={gradingMarkdown} skipWorksheetFormatting />
            </div>
          </div>
        </div>
      </div>

      {/* Modal sinh hàng loạt 2–24 mã đề tương tự chỉ đổi số từ đề gốc bước trước */}
      <NumericVariantBatchModal
        isOpen={isNumericBatchOpen}
        onClose={() => setIsNumericBatchOpen(false)}
        baseExamCode={examCode}
        baseExamMarkdown={examMarkdown}
        baseGradingMarkdown={gradingMarkdown}
        subjectHint={blueprint?.metadata?.subject || "Toán học"}
        gradeHint={blueprint?.metadata?.grade || ""}
        cleanMarkdown={cleanIsomorphicMarkdown}
        variants={numericVariants}
        onVariantsChange={setNumericVariants}
        onLoadVariantToMain={(variant) => {
          setExamCode(variant.code);
          setExamMarkdown(variant.examMarkdown);
          setGradingMarkdown(variant.gradingMarkdown);
          setAuditReport(null);
          setPreAuditSnapshot(null);
          setActiveResultTab("tab2_exam");
          showToast(`Đã nạp Mã đề đổi số ${variant.code} vào Tab chính!`);
        }}
        onNotify={showToast}
      />
    </div>
  );
}

export default IsomorphicExamGenerator;
