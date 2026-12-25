import { apiFetch } from '../lib/apiFetch';
import { useSubjects } from '../lib/subjects';
import { exportHtmlToWord, generateDocxBlobFromElement } from '../lib/exportUtils';
import { SplitWordExportButton } from '../components/SplitWordExportButton';
import { useState, useEffect, useMemo, useRef } from "react";
import { Sparkles, Save, BookOpen, Download, FileText, AlertCircle, Upload, Edit3, Eye, Presentation, TrendingUp, BarChart2, X, Box, BarChart3, Wand2, Cloud, LayoutTemplate, Layers, Cpu, ArrowRight, ShieldCheck, Flag } from "lucide-react";
import { GoogleDriveSaveModal } from "../components/GoogleDriveSaveModal";
import { fullPlan, createPeriodicReviewLessons } from "../data/mockData";
import { MarkdownRenderer, fixMath } from "../components/MarkdownRenderer";
import { MathView } from "../components/MathView";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { QuestionVisualizerPanel } from "../components/math-tools/QuestionVisualizerPanel";
import { run1ClickMathFix } from "../components/math-tools/MathFormulaFixer";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeRaw from "rehype-raw";
import { saveToHistory } from '../lib/history';
import { TextbookManager } from '../components/TextbookManager';
import { Textbook } from '../lib/textbooks';
import { printElement } from '../lib/print';
import { parseApiResponse, rescueCodeAndNestedText } from '../lib/utils';
import { FeatureQuickGuideBanner } from '../components/FeatureQuickGuideBanner';
import {
  LESSON_PLAN_TEMPLATES,
  LessonPlanTemplate,
  getLessonPlanTemplateById,
  buildLessonPlanTemplateSkeleton,
} from '../data/lessonPlanTemplates';
import { LessonPlanTemplateLibrary } from '../components/LessonPlanTemplateLibrary';
import { IntegrityHoChiMinhOption } from '../components/IntegrityHoChiMinhOption';
import {
  IntegrityHoChiMinhMode,
  getIntegrityHoChiMinhBoldTag,
  getIntegrityHoChiMinhFrameCode,
  getIntegrityHoChiMinhModeLabel,
} from '../lib/integrityHoChiMinhIntegration';


export function LessonPlan() {
  const [activeTab, setActiveTab] = useState<"system" | "upload" | "upgrade" | "inclusive">("system");
  const [selectedGrade, setSelectedGrade] = useState<number>(10);
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const { subjects } = useSubjects();
  
  const [customLessonName, setCustomLessonName] = useState("");
  const [customPeriods, setCustomPeriods] = useState<number>(2);
  const [subject, setSubject] = useState("Toán");
  const [includeInclusiveEducation, setIncludeInclusiveEducation] = useState(false);
  const [integrateCyberSafetyNLS, setIntegrateCyberSafetyNLS] = useState(false);
  const [integratePatriotism, setIntegratePatriotism] = useState(false);
  const [patriotismLevel, setPatriotismLevel] = useState<"auto" | "lien_he" | "bo_phan" | "toan_phan">("auto");
  const [patriotismTopic, setPatriotismTopic] = useState<"auto" | "di_san_dia_phuong" | "chu_quyen_thien_nhien" | "thanh_tuu_viet_nam" | "tu_tuong_hcm">("auto");
  const [integrateIntegrityHCM, setIntegrateIntegrityHCM] = useState(false);
  const [integrityHCMMode, setIntegrityHCMMode] = useState<IntegrityHoChiMinhMode>("auto");
  const [disabilityType, setDisabilityType] = useState("Khuyết tật trí tuệ nhẹ / Chậm phát triển / Vận động / Tăng động / Ngôn ngữ / Khiếm thị / Khiếm thính");
  const [uploadedFiles, setUploadedFiles] = useState<{data: string, type: string, name: string}[]>([]);
  
  const [upgradeTemplateMode, setUpgradeTemplateMode] = useState<"system" | "uploaded" | "custom">("uploaded");
  const [customTemplateInstructions, setCustomTemplateInstructions] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTextbook, setSelectedTextbook] = useState<Textbook | null>(null);
  const [showVisualizerModal, setShowVisualizerModal] = useState<boolean>(false);
  const [visualizerTab, setVisualizerTab] = useState<"bbt" | "graph" | "geometry3d" | "statistics">("bbt");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("standard-cv5512-core");
  const [showTemplateLibrary, setShowTemplateLibrary] = useState<boolean>(false);

  const activeTemplate = useMemo<LessonPlanTemplate>(() => {
    return (
      getLessonPlanTemplateById(selectedTemplateId) ||
      getLessonPlanTemplateById("standard-cv5512-core") ||
      LESSON_PLAN_TEMPLATES[0]
    );
  }, [selectedTemplateId]);

  const quickPresetTemplates = useMemo<LessonPlanTemplate[]>(() => {
    const ids = [
      "stem-cv3089-5step",
      "steam-5e-creative",
      "digital-tt02-2025",
      "standard-cv5512-core",
    ];
    return ids
      .map((id) => getLessonPlanTemplateById(id))
      .filter((t): t is LessonPlanTemplate => Boolean(t));
  }, []);

  const featuredEmptyTemplates = useMemo<LessonPlanTemplate[]>(() => {
    const ids = [
      "stem-cv3089-5step",
      "steam-5e-creative",
      "digital-tt02-2025",
      "digital-ai-critical-2422",
    ];
    return ids
      .map((id) => getLessonPlanTemplateById(id))
      .filter((t): t is LessonPlanTemplate => Boolean(t));
  }, []);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  // Filter lessons by selected grade & subject, and always include the 5 periodic review lessons (1 tiết)
  const { availableLessons, hasBaseSyllabusLessons } = useMemo(() => {
    const isMathSubject = subject === "Toán" || subject === "Toán học";
    const baseLessons = fullPlan.filter(
      plan =>
        plan.grade === selectedGrade &&
        (plan.subject === subject ||
          ((!plan.subject || plan.subject === "Toán") && isMathSubject))
    );
    const existingNames = new Set(baseLessons.map(l => l.lesson.trim().toLowerCase()));
    const maxStt = baseLessons.reduce((acc, l) => Math.max(acc, l.stt || 0), 0);
    const missingReviews = createPeriodicReviewLessons(
      selectedGrade,
      subject,
      maxStt + 1
    ).filter(r => !existingNames.has(r.lesson.trim().toLowerCase()));

    const regularBaseCount = baseLessons.filter(
      l => !l.note?.includes("Ôn tập định kỳ")
    ).length;

    return {
      availableLessons: [...baseLessons, ...missingReviews],
      hasBaseSyllabusLessons: regularBaseCount > 0,
    };
  }, [selectedGrade, subject]);

  // Find the fully selected lesson object with fallback to first available lesson
  const selectedLesson = useMemo(() => {
    if (selectedLessonId === "__custom__") {
      return null;
    }
    if (!selectedLessonId) {
      return availableLessons.length > 0 ? availableLessons[0] : null;
    }
    return availableLessons.find(p => p.id === selectedLessonId) || (availableLessons.length > 0 ? availableLessons[0] : null);
  }, [selectedLessonId, availableLessons]);

  // Set the first lesson as default when changing grades or subjects
  useEffect(() => {
    if (selectedLessonId === "__custom__") return;
    if (availableLessons.length > 0) {
      if (!selectedLessonId || !availableLessons.some(l => l.id === selectedLessonId)) {
        setSelectedLessonId(availableLessons[0].id);
      }
    } else {
      setSelectedLessonId("");
    }
  }, [availableLessons, selectedLessonId]);

  // Auto-sync customPeriods to selected lesson's default periods (e.g. 1 tiết for periodic review lessons)
  useEffect(() => {
    if (selectedLesson && selectedLesson.periods) {
      setCustomPeriods(selectedLesson.periods);
    }
  }, [selectedLesson?.id, selectedLesson?.periods]);
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setError(null);
      const filesArray = Array.from(e.target.files);
      filesArray.forEach(file => {
        const fileType = file.type || '';
        const validTypes = ['application/pdf', 'text/plain', 'text/csv', 'text/html', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!validTypes.includes(fileType) && !file.name.match(/\.(pdf|txt|csv|html|doc|docx)$/i)) {
          setError(`File "${file.name}" không được hỗ trợ. Trí tuệ nhân tạo (AI) hiện tại chỉ đọc được định dạng PDF, TXT, CSV, HTML, DOC, DOCX.`);
          return;
        }
        let mimeType = fileType;
        if (!mimeType) {
          if (file.name.toLowerCase().endsWith('.pdf')) mimeType = 'application/pdf';
          else mimeType = 'text/plain';
        }
        
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result?.toString().split(',')[1];
          if (base64) {
            setUploadedFiles(prev => [...prev, {
              data: base64,
              type: mimeType,
              name: file.name
            }]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const executePlanGeneration = async (payload: any, endpoint = '/api/generate-lesson-plan', lessonDisplayName = "") => {
    setIsLoading(true);
    setError(null);
    setSuggestion("");
    
    try {
      const response = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        let errorMsg = "Lỗi khi kết nối với AI (API trả về lỗi).";
        try {
          const text = await response.text();
          try {
             const errorData = JSON.parse(text);
             errorMsg = errorData.error || errorMsg;
          } catch(e) {
             if (response.status === 503 || response.status === 504 || response.status === 502) {
                errorMsg = "Hệ thống đang quá tải hoặc hết thời gian chờ. Vui lòng thử lại sau.";
             } else {
                errorMsg = `Lỗi hệ thống (${response.status}): Không thể kết nối với máy chủ.`;
             }
          }
        } catch (e) {}
        throw new Error(errorMsg);
      }

      const text = await response.text();
      const data = parseApiResponse<{ result: string }>(text);
      const cleanResult = rescueCodeAndNestedText(data.result || "");
      setSuggestion(cleanResult);
      
      // Save to history
      try {
        saveToHistory({
          type: "KHBD",
          grade: payload.grade || selectedGrade,
          subject: payload.subject || subject,
          lessonName: lessonDisplayName || payload.lesson || "Kế hoạch bài dạy",
          content: cleanResult
        });
      } catch (saveErr) {
        console.warn("Could not save to history:", saveErr);
      }
    } catch (err: any) {
      console.error(err);
      let errorMsg = err.message || "";
      if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED")) {
        errorMsg = "Hệ thống đang quá tải hoặc tạm thời không khả dụng do nhu cầu cao. Vui lòng thử lại sau ít phút hoặc sử dụng API Key cá nhân.";
      } else if (errorMsg.includes('{"error":')) {
        try {
          const parsed = JSON.parse(errorMsg);
          errorMsg = parsed.error?.message || "Có lỗi xảy ra khi xử lý file";
        } catch {
          errorMsg = "Có lỗi xảy ra trong quá trình tạo tài liệu. Vui lòng thử lại.";
        }
      }
      setError(errorMsg || "Không thể soạn giáo án lúc này. Vui lòng thử lại sau.");
    } finally {
      setIsLoading(false);
    }
  };

  const resolveActiveLessonLabel = () => {
    if (activeTab === "system" && selectedLesson) {
      return selectedLesson.lesson;
    }
    return customLessonName.trim() || selectedLesson?.lesson || "";
  };

  const handleSelectTemplate = (tpl: LessonPlanTemplate) => {
    setSelectedTemplateId(tpl.id);
    setError(null);
  };

  const handleInsertTemplateSkeleton = (tpl: LessonPlanTemplate) => {
    setSelectedTemplateId(tpl.id);
    setError(null);
    const lessonTitle = resolveActiveLessonLabel() || `Bài học mẫu ${subject} ${selectedGrade}`;
    const periods =
      customPeriods ||
      (activeTab === "system" && selectedLesson?.periods) ||
      tpl.recommendedPeriods ||
      2;
    let skeleton = buildLessonPlanTemplateSkeleton(tpl, {
      lesson: lessonTitle,
      subject,
      grade: selectedGrade,
      periods,
      textbook: selectedTextbook?.name || "Kết nối tri thức với cuộc sống",
      requirement: activeTab === "system" ? selectedLesson?.requirement : undefined,
    });
    if (integrateCyberSafetyNLS) {
      if (!/Năng lực số\s*&\s*An toàn mạng/i.test(skeleton)) {
        skeleton = skeleton.replace(
          /(##\s*I\.\s*MỤC TIÊU[\s\S]*?(?:Năng lực số[^\n]*\n?))/i,
          `$1   - **Năng lực số & An toàn mạng:** Nhận diện rủi ro số, bảo mật dữ liệu cá nhân/học tập, kiểm chứng nguồn tin và tuân thủ bản quyền/đạo đức số khi sử dụng công cụ số trong môn ${subject}.\n`
        );
      }
      skeleton += `\n\n> **Gợi ý nhiệm vụ tích hợp An toàn mạng (NLS) ở Hoạt động Luyện tập / Vận dụng:** Yêu cầu học sinh kiểm chứng nguồn dữ liệu/kết quả AI, loại bỏ thông tin cá nhân nhạy cảm trước khi chia sẻ sản phẩm học tập trực tuyến và ghi rõ nguồn trích dẫn, bản quyền học liệu phù hợp đặc thù môn ${subject} (Lớp ${selectedGrade}).`;
    }
    if (integratePatriotism) {
      const levelLabels: Record<typeof patriotismLevel, string> = {
        auto: "Tự động đề xuất",
        lien_he: "Liên hệ",
        bo_phan: "Bộ phận",
        toan_phan: "Toàn phần",
      };
      const topicLabels: Record<typeof patriotismTopic, string> = {
        auto: "Tự động theo bài",
        di_san_dia_phuong: "Di sản & Văn hóa địa phương",
        chu_quyen_thien_nhien: "Chủ quyền biển đảo & Thiên nhiên",
        thanh_tuu_viet_nam: "Thành tựu Việt Nam & Khát vọng cống hiến",
        tu_tuong_hcm: "Tư tưởng, đạo đức Hồ Chí Minh",
      };
      skeleton += `\n\n> **[Tích hợp giáo dục lòng yêu nước]** *(TT 32, QĐ 2546/QĐ-BGDĐT & CV 5208/BGDĐT-GDPT — Mức độ: ${levelLabels[patriotismLevel]}; Chủ đề ưu tiên: ${topicLabels[patriotismTopic]})*: Cụ thể hóa biểu hiện phẩm chất **Yêu nước** ở mục I.3 và lồng ghép tự nhiên ngữ liệu/nhiệm vụ gắn với quê hương, đất nước Việt Nam trong Tiến trình dạy học môn ${subject} (Lớp ${selectedGrade}).`;
    }
    if (integrateIntegrityHCM) {
      skeleton += `\n\n> ${getIntegrityHoChiMinhBoldTag(integrityHCMMode)} *(QĐ 2907/QĐ-BGDĐT & QĐ 2995/QĐ-BGDĐT — Chế độ: ${getIntegrityHoChiMinhModeLabel(integrityHCMMode)}; Mã khung mục I.3: ${getIntegrityHoChiMinhFrameCode(integrityHCMMode)})*: Cụ thể hóa biểu hiện phẩm chất gắn với giá trị giao thoa (cần, kiệm, liêm, chính; trung thực, công bằng, trách nhiệm; kỷ luật; bảo vệ lợi ích chung; tự giác học tập và rèn luyện) ở mục I.3 và lồng ghép tự nhiên vào hoạt động Luyện tập / Vận dụng, quy tắc làm việc nhóm, tự đánh giá trung thực trong Tiến trình dạy học môn ${subject} (Lớp ${selectedGrade}).`;
    }
    setSuggestion(skeleton);
    setIsEditing(false);
    try {
      saveToHistory({
        type: "KHBD",
        grade: selectedGrade,
        subject,
        lessonName: `${lessonTitle} (${tpl.shortName})`,
        content: skeleton,
      });
    } catch (saveErr) {
      console.warn("Could not save skeleton to history:", saveErr);
    }
  };

  const generateLessonPlan = async (overrideTemplate?: LessonPlanTemplate) => {
    const tpl = overrideTemplate || activeTemplate;
    let endpoint = '/api/generate-lesson-plan';
    let payload: any = {};
    let displayName = "";

    const mergeFocus = (lessonValue: string | undefined, templateDefault: string) => {
      const cleanLesson = (lessonValue || "").trim();
      if (!cleanLesson) return templateDefault;
      if (tpl.id === "standard-cv5512-core") return cleanLesson;
      return `${cleanLesson}. Trọng tâm khung mẫu (${tpl.shortName}): ${templateDefault}`;
    };

    const templatePayloadFields = {
      templateId: tpl.id,
      templateName: tpl.name,
      templateStandardRef: tpl.standardRef,
      templatePromptDirective: tpl.promptDirective,
    };

    if (activeTab === "system") {
      if (selectedLesson) {
        displayName = selectedLesson.lesson;
        payload = {
          lesson: selectedLesson.lesson,
          requirement: selectedLesson.requirement,
          digitalComp: mergeFocus(selectedLesson.digitalComp, tpl.defaultDigitalComp),
          aiComp: mergeFocus(selectedLesson.aiComp, tpl.defaultAiComp),
          stem: mergeFocus(selectedLesson.stem, tpl.defaultStem),
          grade: selectedLesson.grade || selectedGrade,
          periods: customPeriods || selectedLesson.periods || tpl.recommendedPeriods || 2,
          subject: subject,
          textbook: selectedTextbook?.name || "Kết nối tri thức với cuộc sống",
          includeInclusiveEducation,
          integrateCyberSafetyNLS,
          integratePatriotism,
          patriotismLevel,
          patriotismTopic,
          integrateIntegrityHCM,
          integrityHCMMode,
          ...templatePayloadFields,
        };
      } else if (customLessonName.trim()) {
        displayName = customLessonName.trim();
        payload = {
          lesson: customLessonName.trim(),
          requirement: "",
          digitalComp: tpl.defaultDigitalComp,
          aiComp: tpl.defaultAiComp,
          stem: tpl.defaultStem,
          grade: selectedGrade,
          periods: customPeriods || tpl.recommendedPeriods || 2,
          subject: subject,
          textbook: selectedTextbook?.name || "Kết nối tri thức với cuộc sống",
          includeInclusiveEducation,
          integrateCyberSafetyNLS,
          integratePatriotism,
          patriotismLevel,
          patriotismTopic,
          integrateIntegrityHCM,
          integrityHCMMode,
          ...templatePayloadFields,
        };
      } else {
        setError("Vui lòng chọn bài học từ danh sách hoặc nhập tên bài học cần soạn.");
        return;
      }
    } else if (activeTab === "upload") {
      if (!customLessonName.trim() && uploadedFiles.length === 0) {
        setError("Vui lòng nhập tên bài học hoặc tải lên tệp Kế hoạch giáo dục để AI soạn bài.");
        return;
      }
      endpoint = '/api/generate-lesson-plan-file';
      displayName = customLessonName.trim() || (uploadedFiles[0]?.name?.replace(/\.[^/.]+$/, "") || "Bài học");
      payload = {
        lesson: displayName,
        subject: subject,
        grade: selectedGrade,
        periods: customPeriods || tpl.recommendedPeriods || 2,
        textbook: selectedTextbook?.name || "Kết nối tri thức với cuộc sống",
        digitalComp: tpl.defaultDigitalComp,
        aiComp: tpl.defaultAiComp,
        stem: tpl.defaultStem,
        files: uploadedFiles,
        includeInclusiveEducation,
        integrateCyberSafetyNLS,
        integratePatriotism,
        patriotismLevel,
        patriotismTopic,
        integrateIntegrityHCM,
        integrityHCMMode,
        ...templatePayloadFields,
      };
    } else if (activeTab === "upgrade") {
      if (!customLessonName.trim() && uploadedFiles.length === 0) {
        setError("Vui lòng nhập tên bài học hoặc tải lên file Giáo án cũ cần nâng cấp.");
        return;
      }
      endpoint = '/api/upgrade-lesson-plan';
      displayName = customLessonName.trim() || (uploadedFiles[0]?.name?.replace(/\.[^/.]+$/, "") || "Bài học");
      payload = {
        lesson: displayName,
        subject: subject,
        grade: selectedGrade,
        periods: customPeriods || 2,
        files: uploadedFiles,
        templateMode: upgradeTemplateMode,
        customTemplateInstructions:
          upgradeTemplateMode === "system" && tpl.id !== "standard-cv5512-core"
            ? `${tpl.name} (${tpl.standardRef}): ${tpl.promptDirective}`
            : customTemplateInstructions,
        includeInclusiveEducation,
        integrateCyberSafetyNLS,
        integratePatriotism,
        patriotismLevel,
        patriotismTopic,
        integrateIntegrityHCM,
        integrityHCMMode
      };
    } else if (activeTab === "inclusive") {
      const activeLesson = selectedLesson?.lesson || customLessonName.trim();
      if (!activeLesson) {
        setError("Vui lòng chọn bài học từ danh sách hoặc nhập tên bài học cần soạn kế hoạch hòa nhập.");
        return;
      }
      endpoint = '/api/generate-inclusive-plan';
      displayName = `KHDH Hòa nhập: ${activeLesson}`;
      payload = {
        lesson: activeLesson,
        subject: subject,
        grade: selectedGrade,
        periods: customPeriods || selectedLesson?.periods || 2,
        disabilityType: disabilityType,
        textbook: selectedTextbook?.name || "Kết nối tri thức với cuộc sống",
        requirement: selectedLesson?.requirement || "",
        files: uploadedFiles
      };
    }

    await executePlanGeneration(payload, endpoint, displayName);
  };

  const handleApplyTemplateAndGenerate = async (tpl: LessonPlanTemplate) => {
    setSelectedTemplateId(tpl.id);
    if (activeTab === "inclusive") {
      setActiveTab("system");
    }
    await generateLessonPlan(tpl);
  };

  const continuePlanGeneration = async () => {
    if (!suggestion || isContinuing || isLoading) return;
    setIsContinuing(true);
    setError(null);

    const activeLessonName = (activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName) || "Bài học";
    const currentPeriods = (activeTab === 'system' && selectedLesson ? (customPeriods || selectedLesson.periods || 4) : (customPeriods || 4));

    try {
      const response = await apiFetch('/api/continue-lesson-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          existingContent: suggestion,
          lesson: activeLessonName,
          periods: currentPeriods,
          subject: subject,
          grade: selectedGrade,
          integrateCyberSafetyNLS,
          integratePatriotism,
          patriotismLevel,
          patriotismTopic,
          integrateIntegrityHCM,
          integrityHCMMode
        })
      });

      if (!response.ok) {
        throw new Error("Không thể kết nối dịch vụ viết tiếp giáo án.");
      }

      const text = await response.text();
      const data = parseApiResponse<{ result: string }>(text);
      const cleanAddition = rescueCodeAndNestedText(data.result || "");
      if (cleanAddition) {
        const updated = suggestion.trim() + "\n\n" + cleanAddition.trim();
        setSuggestion(updated);
        try {
          saveToHistory({
            type: "KHBD",
            grade: selectedGrade,
            subject: subject,
            lessonName: activeLessonName,
            content: updated
          });
        } catch (e) {}
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Không thể tiếp tục viết giáo án lúc này.");
    } finally {
      setIsContinuing(false);
    }
  };

  const handleDemoClick = () => {
    setSubject("Toán");
    setSelectedGrade(10);
    setActiveTab("system");
    executePlanGeneration({
      lesson: "Hệ bất phương trình bậc nhất hai ẩn",
      grade: 10,
      periods: 2,
      subject: "Toán",
      requirement: "Nhận biết bất phương trình và hệ bất phương trình bậc nhất hai ẩn; Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn trên mặt phẳng toạ độ; Vận dụng giải quyết một số bài toán thực tế.",
      digitalComp: "Sử dụng GeoGebra biểu diễn miền nghiệm của hệ bất phương trình",
      aiComp: "Sử dụng AI (ChatGPT/Gemini) gợi ý các tình huống thực tế tối ưu hóa kinh tế",
      stem: "Bài toán thực tiễn lập kế hoạch sản xuất kinh doanh đạt lợi nhuận cao nhất",
      textbook: selectedTextbook?.name || "Kết nối tri thức với cuộc sống",
      includeInclusiveEducation,
      integrateCyberSafetyNLS,
      integratePatriotism,
      patriotismLevel,
      patriotismTopic,
      integrateIntegrityHCM,
      integrityHCMMode
    }, '/api/generate-lesson-plan', "Hệ bất phương trình bậc nhất hai ẩn");
  };

  
  

  
  const handleExportPDF = () => {
    printElement(exportRef.current, "Tai_lieu");
  };

  const handleExportWord = () => {
    if (!suggestion || !exportRef.current) {
      if (isEditing) {
        setError("Vui lòng tắt chế độ chỉnh sửa (ấn biểu tượng Con mắt) để lưu tệp Word có định dạng đầy đủ.");
      }
      return;
    }
    exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}.docx`, 'omml');
  };

  const handleExportWordLatex = () => {
    if (!suggestion || !exportRef.current) {
      if (isEditing) {
        setError("Vui lòng tắt chế độ chỉnh sửa (ấn biểu tượng Con mắt) để lưu tệp Word có định dạng đầy đủ.");
      }
      return;
    }
    exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}_MathType.docx`, 'mathtype');
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen p-4 lg:p-8 flex flex-col lg:flex-row gap-4 lg:gap-8 overflow-y-auto">
      <div className="w-full lg:w-1/3 bg-white p-4 lg:p-6 rounded-xl border border-slate-200 shadow-sm self-start flex flex-col gap-6 shrink-0">
        <FeatureQuickGuideBanner sectionId="khdh" />
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-emerald-600" />
          Soạn Kế hoạch Bài dạy
        </h2>
        
        <TextbookManager onSelect={setSelectedTextbook} selectedId={selectedTextbook?.id || ""} />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Môn học</label>
          <select 
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none mb-4 bg-white"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            {subjects.map(sub => (<option key={sub} value={sub}>{sub}</option>))}
          </select>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg">
          <button 
            className={`py-2 text-xs font-medium rounded-md transition-colors ${activeTab === 'system' ? 'bg-white shadow-sm text-slate-800 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('system')}
          >
            Hệ thống
          </button>
          <button 
            className={`py-2 text-xs font-medium rounded-md transition-colors ${activeTab === 'upload' ? 'bg-white shadow-sm text-slate-800 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('upload')}
          >
            Tải Kế hoạch
          </button>
          <button 
            className={`py-2 text-xs font-medium rounded-md transition-colors ${activeTab === 'upgrade' ? 'bg-white shadow-sm text-slate-800 font-bold' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('upgrade')}
          >
            Nâng cấp
          </button>
          <button 
            className={`py-2 text-xs font-medium rounded-md transition-colors ${activeTab === 'inclusive' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('inclusive')}
            title="Soạn riêng Kế hoạch bài dạy / Phụ lục điều chỉnh cho Học sinh khuyết tật hòa nhập (TT 03/2018)"
          >
            ♿ KHDH Hòa nhập
          </button>
        </div>

        {activeTab === 'system' ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cấp học</label>
              <select 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(Number(e.target.value))}
              >
                <option value={1}>Lớp 1</option>
                <option value={2}>Lớp 2</option>
                <option value={3}>Lớp 3</option>
                <option value={4}>Lớp 4</option>
                <option value={5}>Lớp 5</option>
                <option value={6}>Lớp 6</option>
                <option value={7}>Lớp 7</option>
                <option value={8}>Lớp 8</option>
                <option value={9}>Lớp 9</option>
                <option value={10}>Lớp 10</option>
                <option value={11}>Lớp 11</option>
                <option value={12}>Lớp 12</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {availableLessons.length > 0 ? "Chọn Bài học từ Kế hoạch" : "Nhập tên Bài học cần soạn"}
              </label>
              {availableLessons.length > 0 ? (
                <div className="space-y-3">
                  <select 
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                    value={selectedLessonId || availableLessons[0]?.id || ""}
                    onChange={(e) => setSelectedLessonId(e.target.value)}
                  >
                    {availableLessons.map(lesson => {
                      const isReview = lesson.note?.includes("Ôn tập định kỳ");
                      const shortTitle = lesson.lesson.length > 50 ? lesson.lesson.substring(0, 50) + '...' : lesson.lesson;
                      return (
                        <option key={lesson.id} value={lesson.id}>
                          {isReview
                            ? `★ ${shortTitle} (${lesson.periods} tiết)`
                            : `Bài ${lesson.stt}: ${shortTitle} (${lesson.periods} tiết)`}
                        </option>
                      );
                    })}
                    <option value="__custom__">✏️ Nhập tên bài học khác ngoài kế hoạch...</option>
                  </select>

                  {(!hasBaseSyllabusLessons || selectedLessonId === "__custom__") && (
                    <div className="space-y-3">
                      {!hasBaseSyllabusLessons && selectedLessonId !== "__custom__" && (
                        <div className="p-2.5 bg-emerald-50/80 border border-emerald-200 text-emerald-800 text-xs rounded-lg">
                          Đã có sẵn 5 bài ôn tập định kỳ (1 tiết/bài) cho môn <b>{subject}</b> (Lớp {selectedGrade}). Chọn <b>"Nhập tên bài học khác ngoài kế hoạch..."</b> ở danh sách trên nếu muốn soạn bài học tùy chỉnh.
                        </div>
                      )}
                      {selectedLessonId === "__custom__" && (
                        <>
                          <input 
                            type="text" 
                            placeholder="VD: Bài 1: Mệnh đề / Khái niệm về hàm số..."
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-sm"
                            value={customLessonName}
                            onChange={(e) => setCustomLessonName(e.target.value)}
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Số tiết</label>
                              <input 
                                type="number" 
                                min={1}
                                max={10}
                                value={customPeriods}
                                onChange={(e) => setCustomPeriods(Number(e.target.value) || 2)}
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-700 mb-1">Tích hợp STEM</label>
                              <select 
                                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-sm"
                                defaultValue="Tích hợp STEM thực tiễn"
                              >
                                <option value="Tích hợp STEM thực tiễn">Có STEM</option>
                                <option value="Không">Không</option>
                              </select>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg">
                    Chương trình mẫu chưa có sẵn bài học cho môn <b>{subject}</b> (Lớp {selectedGrade}). Thầy/Cô hãy nhập tên bài học bên dưới để AI tự động soạn giáo án chi tiết chuẩn CV 5512:
                  </div>
                  <input 
                    type="text" 
                    placeholder="VD: Bài 1: Mệnh đề / Khái niệm về hàm số..."
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-sm"
                    value={customLessonName}
                    onChange={(e) => setCustomLessonName(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Số tiết</label>
                      <input 
                        type="number" 
                        min={1}
                        max={10}
                        value={customPeriods}
                        onChange={(e) => setCustomPeriods(Number(e.target.value) || 2)}
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Tích hợp STEM</label>
                      <select 
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white text-sm"
                        defaultValue="Tích hợp STEM thực tiễn"
                      >
                        <option value="Tích hợp STEM thực tiễn">Có STEM</option>
                        <option value="Không">Không</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {selectedLesson && availableLessons.length > 0 && (
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 text-sm space-y-3">
                <h3 className="font-semibold text-slate-800 border-b border-slate-200 pb-2">Thông tin bài học:</h3>
                <p><span className="font-medium text-slate-700">Tên bài:</span> <span className="text-slate-800">{selectedLesson.lesson}</span></p>
                <div className="flex items-center gap-2 py-0.5">
                  <span className="font-medium text-slate-700">Số tiết soạn:</span>
                  <input 
                    type="number"
                    min={1}
                    max={10}
                    value={customPeriods || selectedLesson.periods || 2}
                    onChange={(e) => setCustomPeriods(Number(e.target.value) || 1)}
                    className="w-16 px-2 py-1 border border-emerald-400 rounded-md text-center text-sm font-bold bg-white text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
                  />
                  <span className="text-xs text-slate-500">(Mặc định SGK: {selectedLesson.periods} tiết)</span>
                </div>
                <p><span className="font-medium text-slate-700">Yêu cầu cần đạt:</span> <span className="text-slate-600">{selectedLesson.requirement}</span></p>
                
                <div className="pt-2">
                  <span className="font-medium text-blue-700 block mb-1">Năng lực số:</span> 
                  <span className="text-slate-600">{selectedLesson.digitalComp || "Không có"}</span>
                </div>
                
                <div>
                  <span className="font-medium text-purple-700 block mb-1">Năng lực AI:</span> 
                  <span className="text-slate-600">{selectedLesson.aiComp || "Không có"}</span>
                </div>
                
                <div>
                  <span className="font-medium text-emerald-700 block mb-1">Tích hợp STEM/STEAM:</span> 
                  <span className="text-slate-600">{selectedLesson.stem || "Không có"}</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Môn học</label>
              <select 
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none mb-4 bg-white"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {subjects.map(sub => (<option key={sub} value={sub}>{sub}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{activeTab === 'upgrade' ? 'Tên bài học cần nâng cấp' : 'Tên bài học cần soạn'}</label>
              <input 
                type="text" 
                placeholder="VD: Bài 1: Mệnh đề..."
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                value={customLessonName}
                onChange={(e) => setCustomLessonName(e.target.value)}
              />
            </div>
            
            {activeTab === 'upgrade' && (
              <div className="space-y-2 p-3 bg-emerald-50/60 border border-emerald-200/80 rounded-xl">
                <label className="block text-xs font-bold text-emerald-950">
                  Tùy chọn mẫu định dạng Giáo án nâng cấp:
                </label>
                <div className="space-y-2 text-xs font-medium text-slate-700">
                  <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer ${upgradeTemplateMode === 'uploaded' ? 'bg-white border-emerald-500 text-emerald-950 shadow-2xs font-bold' : 'bg-white/70 border-slate-200 hover:bg-white'}`}>
                    <input 
                      type="radio" 
                      name="upgradeTemplateMode" 
                      value="uploaded"
                      checked={upgradeTemplateMode === 'uploaded'}
                      onChange={() => setUpgradeTemplateMode('uploaded')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Theo mẫu giáo án đã đưa lên để nâng cấp (Giữ bố cục gốc)</p>
                      <p className="font-normal text-slate-500 text-[11px] mt-0.5">Bảo toàn 100% bố cục, các mục và bảng biểu của file giáo án cũ, chỉ bổ sung NLS & AI vào đúng các mục đó.</p>
                    </div>
                  </label>

                  <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer ${upgradeTemplateMode === 'system' ? 'bg-white border-emerald-500 text-emerald-950 shadow-2xs font-bold' : 'bg-white/70 border-slate-200 hover:bg-white'}`}>
                    <input 
                      type="radio" 
                      name="upgradeTemplateMode" 
                      value="system"
                      checked={upgradeTemplateMode === 'system'}
                      onChange={() => setUpgradeTemplateMode('system')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <p className="font-bold text-slate-800">Theo mẫu hệ thống (CV 5512 chuẩn GDPT 2018)</p>
                      <p className="font-normal text-slate-500 text-[11px] mt-0.5">Tự động cấu trúc lại toàn bộ giáo án cũ theo chuẩn 4 phần Công văn 5512 mẫu mực.</p>
                    </div>
                  </label>

                  <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-all cursor-pointer ${upgradeTemplateMode === 'custom' ? 'bg-white border-emerald-500 text-emerald-950 shadow-2xs font-bold' : 'bg-white/70 border-slate-200 hover:bg-white'}`}>
                    <input 
                      type="radio" 
                      name="upgradeTemplateMode" 
                      value="custom"
                      checked={upgradeTemplateMode === 'custom'}
                      onChange={() => setUpgradeTemplateMode('custom')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="flex-1">
                      <p className="font-bold text-slate-800">Yêu cầu chi tiết mẫu khác của GV (Mẫu tùy chỉnh)</p>
                      <p className="font-normal text-slate-500 text-[11px] mt-0.5">Thầy/Cô tự ghi chú rõ mẫu bố cục hoặc quy chuẩn riêng cần AI tuân thủ.</p>
                    </div>
                  </label>

                  {upgradeTemplateMode === 'custom' && (
                    <div className="pt-2">
                      <textarea
                        rows={3}
                        placeholder="VD: Soạn theo mẫu 3 cột: Hoạt động của GV - Hoạt động của HS - Sản phẩm dự kiến..."
                        className="w-full p-2.5 border border-emerald-300 rounded-lg text-xs font-normal text-slate-800 bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                        value={customTemplateInstructions}
                        onChange={(e) => setCustomTemplateInstructions(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{activeTab === 'upgrade' ? 'Tải lên giáo án cũ cần nâng cấp' : 'Tải lên tệp Kế hoạch giáo dục'}</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-emerald-400 hover:text-emerald-600 transition-colors cursor-pointer"
              >
                <Upload className="w-8 h-8 mb-2" />
                <span className="text-sm font-medium text-center">
                  Nhấn để tải lên tài liệu {activeTab === 'upgrade' ? 'Giáo án cũ' : 'tham khảo (Sách, Văn bản...)'} <br/> ({uploadedFiles.length} tệp đã chọn)
                </span>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  onChange={handleFileUpload}
                  accept=".pdf,.txt,.csv,.html,.doc,.docx"
                  multiple
                />
              </div>
              <p className="text-xs text-slate-500 mt-2">
                {activeTab === 'upgrade' 
                  ? 'Hệ thống AI sẽ tự động đọc giáo án cũ của bạn và viết lại, bổ sung chi tiết việc ứng dụng công nghệ, năng lực số, và AI vào các hoạt động.'
                  : 'Hệ thống AI sẽ tự động đọc tệp để tìm kiếm các yêu cầu cần đạt, năng lực số, năng lực AI và STEM của bài học bạn yêu cầu.'}
              </p>
              {uploadedFiles.length > 0 && (
                <div className="flex gap-2 mt-2 flex-wrap">
                  {uploadedFiles.map((f, i) => (
                    <span key={i} className="text-xs bg-slate-200 text-slate-700 px-2 py-1 rounded-full flex items-center gap-1">
                      {f.name}
                      <button onClick={(e) => { e.stopPropagation(); setUploadedFiles(prev => prev.filter((_, idx) => idx !== i)); }} className="text-red-500 font-bold ml-1 hover:text-red-700">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'inclusive' && (
          <div className="space-y-4 p-3.5 bg-indigo-50/70 border border-indigo-200/90 rounded-xl">
            <div className="flex items-center gap-2 text-indigo-950 font-bold text-sm">
              <BookOpen className="w-4.5 h-4.5 text-indigo-600" />
              <span>Soạn Hồ sơ / KHDH Hòa nhập riêng</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tạo riêng Kế hoạch Dạy học Điều chỉnh cho Học sinh Khuyết tật Hòa nhập (mục tiêu cốt lõi, tiến trình 4 cột, công cụ hỗ trợ và đề kiểm tra mẫu theo Thông tư 03/2018/TT-BGDĐT).
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cấp học</label>
              <select 
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500"
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(Number(e.target.value))}
              >
                {[1,2,3,4,5,6,7,8,9,10,11,12].map(g => (
                  <option key={g} value={g}>Lớp {g}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Bài học cần hòa nhập</label>
              {availableLessons.length > 0 ? (
                <select 
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white mb-2 focus:ring-2 focus:ring-indigo-500"
                  value={selectedLessonId}
                  onChange={(e) => setSelectedLessonId(e.target.value)}
                >
                  {availableLessons.map(lesson => (
                    <option key={lesson.id} value={lesson.id}>
                      Bài {lesson.stt}: {lesson.lesson}
                    </option>
                  ))}
                </select>
              ) : null}
              <input 
                type="text" 
                placeholder="Hoặc nhập tên bài học (VD: Bài 1: Mệnh đề, Hàm số...)"
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500"
                value={customLessonName}
                onChange={(e) => setCustomLessonName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Dạng khuyết tật / Nhu cầu hỗ trợ hòa nhập</label>
              <textarea 
                rows={2}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-800 focus:ring-2 focus:ring-indigo-500 font-medium"
                value={disabilityType}
                onChange={(e) => setDisabilityType(e.target.value)}
                placeholder="VD: Khuyết tật trí tuệ nhẹ, chậm phát triển, tăng động, giảm chú ý, khiếm thị, khiếm thính..."
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Số tiết</label>
                <input 
                  type="number" 
                  min={1} 
                  max={10} 
                  value={customPeriods || selectedLesson?.periods || 2}
                  onChange={(e) => setCustomPeriods(Number(e.target.value) || 1)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-sm bg-white text-center font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Bộ sách</label>
                <span className="block px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 truncate">
                  {selectedTextbook?.name || "Kết nối tri thức"}
                </span>
              </div>
            </div>
          </div>
        )}
        
        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {activeTab !== 'inclusive' && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <LayoutTemplate className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-xs font-bold text-slate-800 truncate">
                  Khung mẫu Giáo án GDPT 2018
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateLibrary(true)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Thư viện ({LESSON_PLAN_TEMPLATES.length})
              </button>
            </div>

            <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
              <p className="text-xs font-bold text-slate-900 leading-snug">
                {activeTemplate.name}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {activeTemplate.categoryLabel} · {activeTemplate.periodsLabel} · {activeTemplate.standardRef}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {quickPresetTemplates.map((tpl) => {
                const isSelected = tpl.id === activeTemplate.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl)}
                    className={`px-2.5 py-1.5 text-left text-[11px] font-semibold rounded-lg border transition-colors truncate cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400 hover:text-emerald-800'
                    }`}
                    title={tpl.name}
                  >
                    {tpl.shortName}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setShowTemplateLibrary(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                <span>Xem tất cả mẫu</span>
              </button>
              <button
                type="button"
                onClick={() => handleInsertTemplateSkeleton(activeTemplate)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                title="Mở ngay khung sườn chuẩn GDPT 2018 để tự chỉnh sửa"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>Mở khung sườn</span>
              </button>
            </div>
          </div>
        )}

        {activeTab !== 'inclusive' && (
          <div className="space-y-2.5">
            {/* Optional Toggle: Tích hợp Năng lực an toàn mạng (NLS) — bên cạnh cấu trúc Công văn 5512 */}
            <div
              className={`p-3 rounded-xl border transition-all ${
                integrateCyberSafetyNLS
                  ? 'bg-teal-50/90 border-teal-400 shadow-2xs'
                  : 'bg-slate-50 border-slate-200 hover:border-teal-300'
              }`}
            >
              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                      integrateCyberSafetyNLS
                        ? 'bg-teal-600 text-white'
                        : 'bg-teal-100 text-teal-700'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 leading-snug">
                      Tích hợp Năng lực an toàn mạng (NLS)
                    </span>
                    <span className="block text-[11px] text-slate-600 leading-relaxed mt-0.5">
                      Tự động bổ sung tiểu mục <b>Năng lực số &amp; An toàn mạng</b> ở Mục tiêu và thiết kế tối thiểu 01 nhiệm vụ thực hành an toàn thông tin (bảo mật dữ liệu, nhận diện rủi ro số, bản quyền/đạo đức số) ở phần Luyện tập hoặc Vận dụng.
                    </span>
                  </div>
                </div>
                <div className="relative inline-flex items-center shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    checked={integrateCyberSafetyNLS}
                    onChange={(e) => setIntegrateCyberSafetyNLS(e.target.checked)}
                    className="sr-only peer"
                    aria-label="Tích hợp Năng lực an toàn mạng (NLS)"
                  />
                  <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:bg-teal-600 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]" />
                </div>
              </label>
            </div>

            {/* Optional Toggle: Tích hợp giáo dục lòng yêu nước (QĐ 2546 & CV 5208) */}
            <div
              className={`p-3 rounded-xl border transition-all ${
                integratePatriotism
                  ? 'bg-rose-50/90 border-rose-400 shadow-2xs'
                  : 'bg-slate-50 border-slate-200 hover:border-rose-300'
              }`}
            >
              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                      integratePatriotism
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    <Flag className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-slate-900 leading-snug">
                      Tích hợp giáo dục lòng yêu nước (QĐ 2546 &amp; CV 5208)
                    </span>
                    <span className="block text-[11px] text-slate-600 leading-relaxed mt-0.5">
                      Chuẩn Thông tư 32, QĐ 2546 &amp; CV 5208. Tự động lồng ghép ngữ liệu phù hợp vào Mục tiêu &amp; Tiến trình dạy học, đánh dấu rõ nhãn <b>[Tích hợp giáo dục lòng yêu nước]</b>.
                    </span>
                  </div>
                </div>
                <div className="relative inline-flex items-center shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    checked={integratePatriotism}
                    onChange={(e) => setIntegratePatriotism(e.target.checked)}
                    className="sr-only peer"
                    aria-label="Tích hợp giáo dục lòng yêu nước (QĐ 2546 & CV 5208)"
                  />
                  <div className="w-10 h-5.5 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-rose-500 rounded-full peer peer-checked:bg-rose-600 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]" />
                </div>
              </label>

              {integratePatriotism && (
                <div className="mt-2.5 pt-2.5 border-t border-rose-200/80 space-y-2.5">
                  <div>
                    <span className="block text-[11px] font-semibold text-rose-950 mb-1.5">
                      Mức độ tích hợp
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "auto", label: "Tự động đề xuất (Mặc định)" },
                          { id: "lien_he", label: "Liên hệ" },
                          { id: "bo_phan", label: "Bộ phận" },
                          { id: "toan_phan", label: "Toàn phần" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPatriotismLevel(opt.id)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                            patriotismLevel === opt.id
                              ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-rose-200 hover:border-rose-400 hover:bg-rose-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="patriotism-topic-select"
                      className="block text-[11px] font-semibold text-rose-950 mb-1"
                    >
                      Chủ đề ngữ liệu ưu tiên <span className="font-normal text-slate-500">(không bắt buộc)</span>
                    </label>
                    <select
                      id="patriotism-topic-select"
                      value={patriotismTopic}
                      onChange={(e) => setPatriotismTopic(e.target.value as typeof patriotismTopic)}
                      className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none"
                    >
                      <option value="auto">Tự động theo bài</option>
                      <option value="di_san_dia_phuong">Di sản &amp; Văn hóa địa phương</option>
                      <option value="chu_quyen_thien_nhien">Chủ quyền biển đảo &amp; Thiên nhiên</option>
                      <option value="thanh_tuu_viet_nam">Thành tựu Việt Nam &amp; Khát vọng cống hiến</option>
                      <option value="tu_tuong_hcm">Tư tưởng, đạo đức Hồ Chí Minh</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Optional Toggle: Tích hợp GD Liêm chính (2907) & Học tập theo Bác (2995) */}
            <IntegrityHoChiMinhOption
              enabled={integrateIntegrityHCM}
              onEnabledChange={setIntegrateIntegrityHCM}
              mode={integrityHCMMode}
              onModeChange={setIntegrityHCMMode}
              idPrefix="lesson-plan-integrity-hcm"
            />

            <div className="p-3 bg-indigo-50/80 border border-indigo-200 rounded-xl space-y-1.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={includeInclusiveEducation} 
                  onChange={(e) => setIncludeInclusiveEducation(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-indigo-950 leading-tight">
                  Kèm thêm mục "Điều chỉnh KHDH cho HS khuyết tật hòa nhập" vào cuối giáo án đầy đủ
                </span>
              </label>
            </div>
          </div>
        )}

        {activeTab !== 'inclusive' && (
          <button 
            onClick={handleDemoClick}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors mt-2 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Sparkles className="h-5 w-5" />
            Demo Soạn Giáo án BPT/HPT
          </button>
        )}
        <button 
          onClick={() => generateLessonPlan()}
          disabled={isLoading}
          className={`w-full flex items-center justify-center gap-2 px-4 py-3 text-white font-medium rounded-lg transition-colors disabled:opacity-70 disabled:cursor-not-allowed mt-2 shadow-sm cursor-pointer ${
            activeTab === 'inclusive' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <Sparkles className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading 
            ? (activeTab === 'inclusive' ? "AI đang soạn KHDH hòa nhập..." : activeTab === 'upgrade' ? "Đang nâng cấp..." : "AI đang soạn bài...") 
            : (activeTab === 'inclusive'
                ? "Soạn KHDH Hòa nhập riêng (TT 03/2018)"
                : activeTab === 'upgrade'
                  ? "Nâng cấp Giáo án (Thêm NLS & AI)"
                  : activeTemplate.id === "standard-cv5512-core"
                    ? "Soạn Giáo án chuẩn công văn 5512"
                    : `Soạn Giáo án (${activeTemplate.shortName})`)}
        </button>
      </div>

      <div className="flex-1 bg-white p-8 rounded-xl border border-slate-200 shadow-sm relative flex flex-col h-[calc(100vh-4rem)]">
        <div className="absolute top-4 right-4 flex flex-wrap items-center gap-2 z-10 bg-white shadow-sm border border-slate-100 rounded-lg p-1">
          <button
            type="button"
            className="px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 rounded-md transition-colors flex items-center gap-1 cursor-pointer shadow-2xs whitespace-nowrap shrink-0"
            title="Mở Thư viện Mẫu Kế hoạch Bài dạy chuẩn GDPT 2018 (STEM/STEAM, Năng lực số, AI, CV 5512)"
            onClick={() => setShowTemplateLibrary(true)}
          >
            <LayoutTemplate className="h-4 w-4" />
            <span>Thư viện mẫu</span>
          </button>
          <button 
            type="button"
            className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-300 rounded-md transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Tích hợp Module Bảng biến thiên (BBT Chuẩn SGK): Chọn mẫu hoặc tinh chỉnh và chèn trực tiếp vào Kế hoạch bài dạy"
            onClick={() => { setVisualizerTab("bbt"); setShowVisualizerModal(true); }}
          >
            <TrendingUp className="h-4 w-4" />
            <span>+ BBT SGK</span>
          </button>
          <button 
            type="button"
            className="px-2.5 py-1 text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-300 rounded-md transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Tích hợp Module Đồ thị hàm số & BPT: Chọn dạng hàm, tinh chỉnh và chèn trực tiếp vào Kế hoạch bài dạy"
            onClick={() => { setVisualizerTab("graph"); setShowVisualizerModal(true); }}
          >
            <BarChart2 className="h-4 w-4" />
            <span>+ Đồ thị & BPT</span>
          </button>
          <button 
            type="button"
            className="px-2.5 py-1 text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-300 rounded-md transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Tích hợp Module Hình học không gian 3D: Chóp, Lăng trụ, Hộp, Nón, Trụ, Cầu"
            onClick={() => { setVisualizerTab("geometry3d"); setShowVisualizerModal(true); }}
          >
            <Box className="h-4 w-4" />
            <span>+ Hình 3D</span>
          </button>
          <button 
            type="button"
            className="px-2.5 py-1 text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-300 rounded-md transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
            title="Tích hợp Module Biểu đồ & Thống kê: Ghép nhóm & Rời rạc"
            onClick={() => { setVisualizerTab("statistics"); setShowVisualizerModal(true); }}
          >
            <BarChart3 className="h-4 w-4" />
            <span>+ Thống kê</span>
          </button>
          {suggestion && (
            <button 
              type="button"
              disabled={isContinuing || isLoading}
              onClick={continuePlanGeneration}
              className="px-2.5 py-1 text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 rounded-md shadow-xs flex items-center gap-1 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
              title="Nhấn để AI tiếp tục viết các tiết tiếp theo nếu bài nhiều tiết bị ngắt quãng giữa chừng"
            >
              <Sparkles className={`h-4 w-4 text-blue-200 ${isContinuing ? 'animate-spin' : ''}`} />
              <span>{isContinuing ? "Đang viết tiếp..." : "⚡ Soạn tiếp tiết còn lại"}</span>
            </button>
          )}
          {suggestion && (
            <button 
              type="button"
              onClick={() => {
                setSuggestion(prev => run1ClickMathFix(prev));
              }}
              className="px-2.5 py-1 text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 rounded-md shadow-xs flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
              title="Tự động sửa lỗi rách dấu $, lỗi dính chữ và lỗi MathJax trong giáo án"
            >
              <Wand2 className="h-4 w-4 text-emerald-200 animate-pulse" />
              <span>⚡ Sửa lỗi Toán 1-Click</span>
            </button>
          )}
          {suggestion && (
            <button 
              className={`p-2 rounded-md transition-colors ${isEditing ? 'text-blue-600 bg-blue-50' : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'}`}
              title={isEditing ? "Xem trước" : "Chỉnh sửa"}
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? <Eye className="h-5 w-5" /> : <Edit3 className="h-5 w-5" />}
            </button>
          )}
          <button 
            className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
            title="Lưu trữ"
          >
            <Save className="h-5 w-5" />
          </button>
          <button 
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md transition-all flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer active:scale-95"
            title="Xuất kế hoạch bài dạy sang tệp Word (.docx) chuẩn Word Equation (OMML)"
            onClick={() => { if(exportRef.current) exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}_A4.docx`, 'omml'); }}
            disabled={!suggestion}
          >
            <FileText className="h-4 w-4" />
            <span>Xuất Word (Equation)</span>
          </button>
          <button 
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-all flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer active:scale-95"
            title="Xuất kế hoạch bài dạy sang tệp Word (.docx) chuẩn Word MathType"
            onClick={() => { if(exportRef.current) exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}_MathType.docx`, 'mathtype'); }}
            disabled={!suggestion}
          >
            <Download className="h-4 w-4" />
            <span>Xuất Word (MathType)</span>
          </button>
          <SplitWordExportButton
            targetRef={exportRef}
            documentTitle={(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName) || 'Kế hoạch bài dạy'}
            disabled={!suggestion}
            label="Tải Word từng phần"
            className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-md transition-all flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer active:scale-95"
          />
          <button 
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-all flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer active:scale-95"
            title="Tải file Word (.docx) công thức chuẩn Equation (OMML) và ẩn toàn bộ đường kẻ bảng"
            onClick={() => { if(exportRef.current) exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}_KhongKeBang.docx`, 'omml', false, { hideTableBorders: true }); }}
            disabled={!suggestion}
          >
            <FileText className="h-4 w-4" />
            <span>Word (Không kẻ bảng)</span>
          </button>
          <button 
            className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-md transition-all flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer active:scale-95"
            title="Tải file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
            onClick={() => { if(exportRef.current) exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}_KhongDangBang.docx`, 'omml', false, { noTables: true }); }}
            disabled={!suggestion}
          >
            <FileText className="h-4 w-4" />
            <span>Word (Không dạng bảng)</span>
          </button>
          <button 
            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-md transition-all flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer active:scale-95"
            title="Tải file Word (.docx) bố cục 2 cột tiết kiệm giấy in ấn"
            onClick={() => { if(exportRef.current) exportHtmlToWord(exportRef.current, `GiaoAn_${(activeTab === 'system' && selectedLesson ? selectedLesson.lesson : customLessonName).replace(/\s+/g, '_')}_2Cot_TietKiemGiay.docx`, 'omml', false, { layout: 'two-column', showPageNumbers: true }); }}
            disabled={!suggestion}
          >
            <FileText className="h-4 w-4" />
            <span>Word 2 cột (Tiết kiệm giấy)</span>
          </button>
          <button 
            className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
            title="Xuất PDF"
            onClick={() => handleExportPDF()}
            disabled={!suggestion}
          >
            <span className="text-sm font-bold border-2 border-current px-1 rounded">PDF</span>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar mt-8">
          {suggestion ? (
            isEditing ? (
              <textarea
                className="w-full h-full min-h-[500px] p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none resize-none font-mono text-sm"
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
              />
            ) : (
              <div ref={exportRef} className="markdown-body prose prose-slate max-w-none pb-12 pt-4 prose-headings:text-slate-800 prose-h2:text-2xl prose-h2:border-b prose-h2:pb-2 prose-h3:text-xl prose-a:text-emerald-600 prose-table:border-collapse prose-th:border prose-th:bg-slate-50 prose-td:border prose-td:p-2">
                <ErrorBoundary><MathView content={suggestion} /></ErrorBoundary>
              </div>
            )
          ) : (
            <div className="h-full flex flex-col justify-center py-6">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent mb-4"></div>
                  <p className="text-emerald-600 font-medium">
                    Hệ thống AI đang soạn bài theo khung "{activeTemplate.shortName}"...
                  </p>
                  <p className="text-sm mt-2 text-slate-400">Quá trình này có thể mất 15–20 giây.</p>
                </div>
              ) : (
                <div className="max-w-3xl mx-auto w-full space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700">
                        Thư viện mẫu Kế hoạch bài dạy · Chương trình GDPT 2018
                      </p>
                      <h3 className="text-xl font-bold text-slate-900 mt-1">
                        Chọn nhanh khung mẫu STEM/STEAM &amp; Năng lực số
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Chọn một khung mẫu bên dưới để mở khung sườn chuẩn ngay hoặc để AI triển khai chi tiết theo bài học đã chọn bên trái.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTemplateLibrary(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                    >
                      <LayoutTemplate className="w-4 h-4 shrink-0" />
                      <span>Xem tất cả {LESSON_PLAN_TEMPLATES.length} mẫu</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {featuredEmptyTemplates.map((tpl) => {
                      const isSelected = tpl.id === activeTemplate.id;
                      const isStem = tpl.category === "stem";
                      return (
                        <div
                          key={tpl.id}
                          className={`p-4 rounded-xl border bg-white flex flex-col justify-between gap-3 transition-all ${
                            isSelected
                              ? 'border-emerald-500 ring-1 ring-emerald-500/25 shadow-xs'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 truncate">
                                {isStem ? (
                                  <Layers className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                ) : (
                                  <Cpu className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                                )}
                                <span className="truncate">
                                  {tpl.categoryLabel} · {tpl.periodsLabel}
                                </span>
                              </span>
                              <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                                {tpl.stages.length} bước
                              </span>
                            </div>

                            <h4 className="text-sm font-bold text-slate-900 mt-2 leading-snug">
                              {tpl.name}
                            </h4>
                            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
                              {tpl.summary}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-2 truncate">
                              Căn cứ: {tpl.standardRef}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleInsertTemplateSkeleton(tpl)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span>Mở khung sườn</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyTemplateAndGenerate(tpl)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 shrink-0" />
                              <span>Soạn bằng AI</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Thư viện Mẫu Kế hoạch Bài dạy chuẩn GDPT 2018 */}
      <LessonPlanTemplateLibrary
        isOpen={showTemplateLibrary}
        selectedTemplateId={activeTemplate.id}
        onClose={() => setShowTemplateLibrary(false)}
        onSelectTemplate={handleSelectTemplate}
        onApplyAndGenerate={handleApplyTemplateAndGenerate}
        onInsertSkeleton={handleInsertTemplateSkeleton}
        subject={subject}
        grade={selectedGrade}
        lessonName={resolveActiveLessonLabel()}
      />

      {/* Modal Tích hợp Bảng biến thiên (BBT) & Đồ thị Chuẩn SGK */}
      {showVisualizerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-4 border border-slate-200 relative animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-2xs">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Công cụ Vẽ hình & Đồ thị Toán học Chuẩn SGK (Kế hoạch bài dạy)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bảng biến thiên AI, Đồ thị 2D & BPT, Hình không gian 3D, Biểu đồ Thống kê chèn trực tiếp vào Giáo án
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVisualizerModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <QuestionVisualizerPanel
              defaultTab={visualizerTab}
              defaultTarget="content"
              onInsertSnippet={(_target, snippet) => {
                setSuggestion(prev => (prev ? prev + "\n\n" + snippet : snippet));
                setShowVisualizerModal(false);
              }}
              onClose={() => setShowVisualizerModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
