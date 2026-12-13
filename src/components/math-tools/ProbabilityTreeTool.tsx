import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  GitFork,
  Plus,
  Trash2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Download,
  FileCode2,
  Image as ImageIcon,
  Copy,
  Check,
  Sparkles,
  Loader2,
  Eye,
  EyeOff,
  Presentation,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  Layers,
  X,
  FileText,
  Printer,
} from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { exportHtmlToWord } from "../../lib/exportUtils";
import { MarkdownRenderer } from "../MarkdownRenderer";
import {
  GradeMode,
  NumberDisplayMode,
  ProbNode,
  ProbPreset,
  PROBABILITY_PRESETS,
  getDefaultPresetForGrade,
  cloneTree,
  getTreeDepth,
  getAllLeaves,
  updateNodeLabel,
  updateNodeProbability,
  addChildNode,
  deleteChildNode,
  validateTreeProbabilities,
  computeLeafPaths,
  computeTreeLayout,
  formatFractionPlain,
  generateSolutionMarkdown,
  buildStandaloneTreeSvg,
  generateTikzCode,
  sanitizeAiTreePayload,
  isValidProbFrac,
} from "./probabilityTreeEngine";

const MAX_TREE_DEPTH = 4;

export function ProbabilityTreeTool() {
  const initialPreset = getDefaultPresetForGrade("12");

  const [gradeMode, setGradeMode] = useState<GradeMode>("12");
  const [root, setRoot] = useState<ProbNode>(() => cloneTree(initialPreset.root));
  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.id);
  const [presetSourceFilter, setPresetSourceFilter] = useState<"all" | "exam" | "sgk">("all");
  const [activeProblemStatement, setActiveProblemStatement] = useState<string>(initialPreset.problemStatement);
  const [activeProblemSourceBadge, setActiveProblemSourceBadge] = useState<string>(initialPreset.sourceBadge);
  const [displayMode, setDisplayMode] = useState<NumberDisplayMode>("fraction");

  // Selection states
  const [selectedLeafIds, setSelectedLeafIds] = useState<string[]>(
    initialPreset.defaultSelectedLeafIds || []
  );
  const [bayesOutcomeLabel, setBayesOutcomeLabel] = useState<string>(
    initialPreset.defaultBayesOutcomeLabel || ""
  );
  const [bayesFocusedLeafId, setBayesFocusedLeafId] = useState<string | null>(null);

  // Teaching Mode (Chế độ trình chiếu dạy học)
  const [teachingMode, setTeachingMode] = useState<boolean>(false);
  const [hideTiers, setHideTiers] = useState<boolean>(true);
  const [hideProbs, setHideProbs] = useState<boolean>(true);
  const [revealedNodeIds, setRevealedNodeIds] = useState<Set<string>>(() => new Set([initialPreset.root.id]));
  const [revealedEdgeIds, setRevealedEdgeIds] = useState<Set<string>>(() => new Set());

  // Zoom & Export states
  const [zoom, setZoom] = useState<number>(1);
  const [pngTransparent, setPngTransparent] = useState<boolean>(false);
  const [printBwMode, setPrintBwMode] = useState<boolean>(false);
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [tikzModalCode, setTikzModalCode] = useState<string | null>(null);
  const [copiedSolution, setCopiedSolution] = useState<boolean>(false);
  const [copiedTikz, setCopiedTikz] = useState<boolean>(false);

  // AI Problem-to-Tree state
  const [aiProblemText, setAiProblemText] = useState<string>("");
  const [isAiBuilding, setIsAiBuilding] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Editor collapse state
  const [collapsedEditorIds, setCollapsedEditorIds] = useState<Set<string>>(() => new Set());

  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const problemContainerRef = useRef<HTMLDivElement | null>(null);
  const solutionContainerRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Load a preset cleanly
  const applyPreset = (preset: ProbPreset) => {
    const cloned = cloneTree(preset.root);
    setGradeMode(preset.grade);
    setRoot(cloned);
    setActivePresetId(preset.id);
    setActiveProblemStatement(preset.problemStatement);
    setActiveProblemSourceBadge(preset.sourceBadge);
    setSelectedLeafIds(preset.defaultSelectedLeafIds || []);
    setBayesOutcomeLabel(preset.defaultBayesOutcomeLabel || "");
    setBayesFocusedLeafId(null);
    setRevealedNodeIds(new Set([cloned.id]));
    setRevealedEdgeIds(new Set());
    setCollapsedEditorIds(new Set());
    setAiError(null);
    setAiNotice(null);
    setZoom(1);
  };

  // Switch grade tab -> load default preset for that grade
  const handleSwitchGradeMode = (nextGrade: GradeMode) => {
    if (nextGrade === gradeMode) return;
    setPresetSourceFilter("all");
    const preset = getDefaultPresetForGrade(nextGrade);
    applyPreset(preset);
  };

  // Reset to current active preset (or default for grade)
  const handleReset = () => {
    const preset =
      PROBABILITY_PRESETS.find((p) => p.id === activePresetId) ||
      getDefaultPresetForGrade(gradeMode);
    applyPreset(preset);
    showToast("Đã khôi phục sơ đồ về trạng thái mẫu ban đầu.");
  };

  // Derived computations
  const treeDepth = useMemo(() => getTreeDepth(root), [root]);
  const leafPaths = useMemo(() => computeLeafPaths(root), [root]);
  const validationIssues = useMemo(
    () => validateTreeProbabilities(root, gradeMode),
    [root, gradeMode]
  );
  const layout = useMemo(() => computeTreeLayout(root, gradeMode), [root, gradeMode]);

  // Unique leaf labels for Grade 12 Bayes quick chips
  const uniqueLeafLabels = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const p of leafPaths) {
      if (p.leafLabel && !seen.has(p.leafLabel)) {
        seen.add(p.leafLabel);
        list.push(p.leafLabel);
      }
    }
    return list;
  }, [leafPaths]);

  // Keep bayesOutcomeLabel valid when tree changes in Grade 12
  useEffect(() => {
    if (gradeMode === "12" && uniqueLeafLabels.length > 0) {
      if (!bayesOutcomeLabel || !uniqueLeafLabels.includes(bayesOutcomeLabel)) {
        setBayesOutcomeLabel(uniqueLeafLabels[0]);
      }
    }
  }, [gradeMode, uniqueLeafLabels, bayesOutcomeLabel]);

  // Compute highlighted node IDs & edge IDs based on grade mode
  const { highlightedNodeIds, highlightedEdgeIds, highlightedLeafIds } = useMemo(() => {
    const nSet = new Set<string>();
    const eSet = new Set<string>();
    const lSet = new Set<string>();

    if (gradeMode === "10" || gradeMode === "11") {
      const sel = new Set(selectedLeafIds);
      for (const ln of layout.nodes) {
        if (ln.isLeaf && sel.has(ln.id)) {
          lSet.add(ln.id);
          nSet.add(ln.id);
          let cur: string | null = ln.id;
          while (cur) {
            const nodeObj = layout.nodeMap.get(cur);
            if (!nodeObj || !nodeObj.parentId) break;
            nSet.add(nodeObj.parentId);
            eSet.add(`${nodeObj.parentId}__${cur}`);
            cur = nodeObj.parentId;
          }
        }
      }
    } else if (gradeMode === "12" && bayesOutcomeLabel) {
      for (const ln of layout.nodes) {
        if (ln.isLeaf && ln.node.label.trim() === bayesOutcomeLabel.trim()) {
          lSet.add(ln.id);
          nSet.add(ln.id);
          let cur: string | null = ln.id;
          while (cur) {
            const nodeObj = layout.nodeMap.get(cur);
            if (!nodeObj || !nodeObj.parentId) break;
            nSet.add(nodeObj.parentId);
            eSet.add(`${nodeObj.parentId}__${cur}`);
            cur = nodeObj.parentId;
          }
        }
      }
    }

    return { highlightedNodeIds: nSet, highlightedEdgeIds: eSet, highlightedLeafIds: lSet };
  }, [gradeMode, selectedLeafIds, bayesOutcomeLabel, layout]);

  // Solution Markdown
  const solutionMarkdown = useMemo(
    () =>
      generateSolutionMarkdown({
        gradeMode,
        root,
        selectedLeafIds,
        bayesOutcomeLabel,
        bayesFocusedLeafId,
        displayMode,
        validationIssues,
      }),
    [gradeMode, root, selectedLeafIds, bayesOutcomeLabel, bayesFocusedLeafId, displayMode, validationIssues]
  );

  // Teaching mode visibility helpers
  const isNodeVisibleInTeaching = (nodeId: string, parentId: string | null): boolean => {
    if (!teachingMode || !hideTiers) return true;
    if (!parentId) return true; // Root is always visible
    return revealedNodeIds.has(parentId);
  };

  const isEdgeProbVisibleInTeaching = (edgeId: string): boolean => {
    if (!teachingMode || !hideProbs) return true;
    return revealedEdgeIds.has(edgeId);
  };

  const handleTeachingRevealNextTier = () => {
    const nextRevealed = new Set(revealedNodeIds);
    for (const ln of layout.nodes) {
      if (isNodeVisibleInTeaching(ln.id, ln.parentId) && !ln.isLeaf) {
        nextRevealed.add(ln.id);
      }
    }
    setRevealedNodeIds(nextRevealed);
  };

  const handleTeachingRevealAll = () => {
    setRevealedNodeIds(new Set(layout.nodes.map((n) => n.id)));
    setRevealedEdgeIds(new Set(layout.edges.map((e) => e.id)));
  };

  const handleTeachingHideAll = () => {
    setRevealedNodeIds(new Set([root.id]));
    setRevealedEdgeIds(new Set());
  };

  // Click on SVG Node
  const handleNodeClick = (nodeId: string, isLeaf: boolean, nodeLabel: string, hasChildren: boolean) => {
    // In teaching mode with hidden tiers, clicking an unexpanded parent reveals its direct children
    if (teachingMode && hideTiers && hasChildren && !revealedNodeIds.has(nodeId)) {
      setRevealedNodeIds((prev) => {
        const next = new Set(prev);
        next.add(nodeId);
        return next;
      });
      return;
    }

    if (!isLeaf) return;

    if (gradeMode === "10" || gradeMode === "11") {
      setSelectedLeafIds((prev) =>
        prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId]
      );
    } else if (gradeMode === "12") {
      setBayesOutcomeLabel(nodeLabel.trim());
      setBayesFocusedLeafId(nodeId);
    }
  };

  // Click on SVG Edge probability badge in Teaching Mode
  const handleEdgeBadgeClick = (edgeId: string) => {
    if (!teachingMode || !hideProbs) return;
    setRevealedEdgeIds((prev) => {
      const next = new Set(prev);
      if (next.has(edgeId)) next.delete(edgeId);
      else next.add(edgeId);
      return next;
    });
  };

  // Fit SVG to container
  const handleFitCanvas = () => {
    if (!canvasContainerRef.current) {
      setZoom(1);
      return;
    }
    const containerW = Math.max(320, canvasContainerRef.current.clientWidth - 32);
    const fitScale = Math.min(1.15, Math.max(0.45, containerW / layout.width));
    setZoom(Number(fitScale.toFixed(2)));
  };

  // ============================================================
  // EXPORT FUNCTIONS: SVG, PNG (2x/3x), WORD EQUATION (OMML), TIKZ
  // ============================================================

  const generateCleanSvgMarkup = (bwMode: boolean, transparentBg: boolean): string =>
    buildStandaloneTreeSvg({
      layout,
      gradeMode,
      displayMode,
      highlightedNodeIds,
      highlightedEdgeIds,
      highlightedLeafIds,
      bayesFocusedLeafId,
      validationIssues,
      bwMode,
      transparentBg,
    });

  const rasterizeSvgToPngDataUrl = (
    svgStr: string,
    scale: number,
    transparentBg: boolean
  ): Promise<string> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(layout.width * scale);
          canvas.height = Math.round(layout.height * scale);
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(url);
            reject(new Error("Canvas context unavailable"));
            return;
          }
          if (!transparentBg) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0);
          const pngUrl = canvas.toDataURL("image/png");
          URL.revokeObjectURL(url);
          resolve(pngUrl);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("SVG rasterization failed"));
      };
      img.src = url;
    });

  const handleDownloadSvg = () => {
    const svgStr = generateCleanSvgMarkup(printBwMode, pngTransparent);
    const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `so-do-cay-xac-suat-lop-${gradeMode}${printBwMode ? "-den-trang" : ""}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(
      `Đã tải ảnh vector SVG (${printBwMode ? "đen trắng chuẩn in" : "bản màu"}) thành công!`
    );
  };

  const handleDownloadPng2x = async () => {
    try {
      const svgStr = generateCleanSvgMarkup(printBwMode, pngTransparent);
      const scale = printBwMode ? 3 : 2;
      const pngUrl = await rasterizeSvgToPngDataUrl(svgStr, scale, pngTransparent);
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `so-do-cay-xac-suat-lop-${gradeMode}${printBwMode ? "-in-den-trang-3x" : "-2x"}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(
        `Đã tải ảnh PNG (${scale}x, ${printBwMode ? "đen trắng chuẩn in" : pngTransparent ? "nền trong suốt" : "nền trắng"})!`
      );
    } catch {
      showToast("Không thể xuất ảnh PNG, vui lòng thử tải SVG.");
    }
  };

  const handleExportWordOmml = async (bwOverride?: boolean) => {
    if (isExportingWord) return;
    const useBw = typeof bwOverride === "boolean" ? bwOverride : printBwMode;
    setIsExportingWord(true);
    let tempHost: HTMLDivElement | null = null;

    try {
      // 1. Render ultra-crisp 3x PNG (white background, complete tree without Teaching Mode masks)
      const svgStr = generateCleanSvgMarkup(useBw, false);
      const png3xUrl = await rasterizeSvgToPngDataUrl(svgStr, 3, false);

      // 2. Build clean structured document container for exportHtmlToWord(..., 'omml')
      tempHost = document.createElement("div");
      tempHost.style.position = "fixed";
      tempHost.style.left = "-99999px";
      tempHost.style.top = "0";
      tempHost.style.width = "800px";
      tempHost.style.fontFamily = "'Times New Roman', serif";
      document.body.appendChild(tempHost);

      const activePresetObj = PROBABILITY_PRESETS.find((p) => p.id === activePresetId);
      const docTitle = activePresetObj?.title
        ? `SƠ ĐỒ CÂY XÁC SUẤT (LỚP ${gradeMode}) — ${activePresetObj.title.toUpperCase()}`
        : `SƠ ĐỒ CÂY XÁC SUẤT — TOÁN LỚP ${gradeMode} (GDPT 2018)`;

      const h1 = document.createElement("h2");
      h1.textContent = docTitle;
      tempHost.appendChild(h1);

      if (activeProblemSourceBadge) {
        const metaP = document.createElement("p");
        const metaEm = document.createElement("em");
        metaEm.textContent = `Nguồn tham khảo: ${activeProblemSourceBadge} · Chế độ in: ${useBw ? "Đen trắng sắc nét (Chuẩn in ấn)" : "Bản màu"}`;
        metaP.appendChild(metaEm);
        tempHost.appendChild(metaP);
      }

      // Section 1: Problem Statement
      if (activeProblemStatement) {
        const hProb = document.createElement("h3");
        hProb.textContent = "1. Đề bài";
        tempHost.appendChild(hProb);

        if (problemContainerRef.current) {
          const probClone = problemContainerRef.current.cloneNode(true) as HTMLElement;
          tempHost.appendChild(probClone);
        } else {
          const pProb = document.createElement("p");
          pProb.textContent = activeProblemStatement;
          tempHost.appendChild(pProb);
        }
      }

      // Section 2: Probability Tree Diagram (3x Crisp PNG)
      const hDiagram = document.createElement("h3");
      hDiagram.textContent = activeProblemStatement
        ? "2. Sơ đồ cây xác suất"
        : "1. Sơ đồ cây xác suất";
      tempHost.appendChild(hDiagram);

      const imgWrap = document.createElement("p");
      imgWrap.style.textAlign = "center";
      const imgEl = document.createElement("img");
      imgEl.src = png3xUrl;
      imgEl.setAttribute("data-width", String(Math.min(620, Math.round(layout.width))));
      imgEl.setAttribute(
        "data-height",
        String(Math.round((layout.height * Math.min(620, Math.round(layout.width))) / Math.max(1, layout.width)))
      );
      imgWrap.appendChild(imgEl);
      tempHost.appendChild(imgWrap);

      const capP = document.createElement("p");
      capP.style.textAlign = "center";
      const capEm = document.createElement("em");
      capEm.textContent = useBw
        ? "Hình minh họa: Sơ đồ cây xác suất (Chế độ đen trắng chuẩn in ấn — nét liền đậm là nhánh thuận lợi/được chọn)."
        : "Hình minh họa: Sơ đồ cây xác suất (Bản màu — nhánh tô màu đậm là nhánh thuận lợi/được chọn).";
      capP.appendChild(capEm);
      tempHost.appendChild(capP);

      // Section 3: Detailed Solution (clones rendered MathJax DOM -> native Word OMML Equations)
      const hSol = document.createElement("h3");
      hSol.textContent = activeProblemStatement
        ? "3. Lời giải chi tiết"
        : "2. Lời giải chi tiết";
      tempHost.appendChild(hSol);

      if (solutionContainerRef.current) {
        const solClone = solutionContainerRef.current.cloneNode(true) as HTMLElement;
        // Remove duplicate top h3 inside solutionMarkdown if present to keep numbering crisp
        const firstH3 = solClone.querySelector("h3");
        if (firstH3 && /Lời giải tự động/i.test(firstH3.textContent || "")) {
          firstH3.remove();
        }
        tempHost.appendChild(solClone);
      } else {
        const pSol = document.createElement("p");
        pSol.textContent = solutionMarkdown;
        tempHost.appendChild(pSol);
      }

      const safeFileName = `So_Do_Cay_Xac_Suat_Lop_${gradeMode}${useBw ? "_In_Den_Trang" : "_Ban_Mau"}_OMML`;
      await exportHtmlToWord(tempHost, safeFileName, "omml");
      showToast(
        `Đã tải file Word Equation OMML (${useBw ? "Đen trắng chuẩn in ấn" : "Bản màu"}) thành công!`
      );
    } catch (err) {
      console.error("Word OMML export error:", err);
      showToast("Có lỗi khi xuất file Word OMML, vui lòng thử lại.");
    } finally {
      if (tempHost && tempHost.parentNode) {
        tempHost.parentNode.removeChild(tempHost);
      }
      setIsExportingWord(false);
    }
  };

  const handleCopyTikz = async () => {
    const code = generateTikzCode({
      root,
      gradeMode,
      displayMode,
      highlightedNodeIds,
    });
    setTikzModalCode(code);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedTikz(true);
      showToast("Đã sao chép mã LaTeX (TikZ) chuẩn vào bộ nhớ tạm!");
      setTimeout(() => setCopiedTikz(false), 2500);
    } catch {
      showToast("Đã tạo mã LaTeX (TikZ), hãy sao chép từ hộp thoại.");
    }
  };

  const handleCopySolution = async () => {
    try {
      await navigator.clipboard.writeText(solutionMarkdown);
      setCopiedSolution(true);
      showToast("Đã sao chép lời giải chuẩn LaTeX!");
      setTimeout(() => setCopiedSolution(false), 2500);
    } catch {
      showToast("Không thể sao chép tự động, vui lòng bôi đen văn bản.");
    }
  };

  // ============================================================
  // AI PROBLEM-TO-TREE PARSER (USES EXISTING /api/generate)
  // ============================================================

  const handleAiBuildTree = async () => {
    const trimmed = aiProblemText.trim();
    if (!trimmed) {
      setAiError("Vui lòng nhập đề bài toán xác suất cần dựng sơ đồ cây.");
      return;
    }
    setIsAiBuilding(true);
    setAiError(null);
    setAiNotice(null);

    try {
      const systemInstruction = `Bạn là chuyên gia Toán học THPT Việt Nam (GDPT 2018). Nhiệm vụ của bạn là đọc đề bài toán xác suất và trích xuất cấu trúc Sơ đồ cây Xác suất chính xác dưới dạng JSON thuần (KHÔNG giải thích ngoài JSON, KHÔNG markdown code fence).
Quy tắc JSON bắt buộc:
{
  "grade": "10" | "11" | "12",
  "summary": "Tóm tắt ngắn gọn cấu trúc sơ đồ",
  "targetOutcome": "Nhãn chính xác của nút lá B cần tính Bayes/Toàn phần (nếu grade là 12)",
  "selectedLeaves": ["Danh sách nhãn hoặc chuỗi kết quả cần chọn (nếu grade là 10 hoặc 11)"],
  "tree": {
    "label": "Tên nút gốc ngắn gọn (VD: Bắt đầu / Nhà máy / Hộp bi)",
    "children": [
      {
        "label": "Nhãn nhánh tầng 1 (ngắn gọn, <= 18 ký tự)",
        "prob": "Xác suất dạng phân số tối giản như 3/5 hoặc số thập phân như 0.6 (tổng nhánh cùng cha BẮT BUỘC bằng 1)",
        "children": [
          { "label": "Nhãn tầng 2", "prob": "2/100", "children": [] }
        ]
      }
    ]
  }
}
Lưu ý quan trọng:
- Độ sâu tối đa 4 tầng (không tính gốc).
- Mọi xác suất "prob" PHẢI viết dạng phân số chuẩn (vd "3/5", "95/100", "4/7") hoặc thập phân (vd "0.6"). Tổng các nhánh con của mỗi nút phải bằng đúng 1.
- Nếu bài toán là Bayes / Xác suất toàn phần (Lớp 12): các nút lá biểu thị cùng biến cố kết quả B PHẢI đặt tên "label" GIỐNG HỆT NHAU (ví dụ cùng là "Dương tính (+)" hoặc "Phế phẩm (B)") để phần mềm tự động tô sáng và lập công thức Bayes.`;

      const res = await apiFetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `Hãy trích xuất sơ đồ cây xác suất chuẩn cho bài toán sau:\n\n"${trimmed}"`,
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.15,
          maxOutputTokens: 4096,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || errData?.message || "Không thể gọi AI dựng sơ đồ cây lúc này.");
      }

      const data = await res.json();
      const rawText = String(data?.result || data?.text || "").trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("AI không trả về cấu trúc JSON sơ đồ cây hợp lệ. Thầy/cô vui lòng thử lại.");
      }

      const parsed = JSON.parse(jsonMatch[0]);
      const sanitized = sanitizeAiTreePayload(parsed);
      if (!sanitized) {
        throw new Error("Cấu trúc sơ đồ cây từ AI chưa đầy đủ nhánh. Hãy mô tả rõ hơn các bước hoặc tỷ lệ xác suất.");
      }

      setGradeMode(sanitized.grade);
      setRoot(sanitized.root);
      setActivePresetId("");
      setActiveProblemStatement(trimmed);
      setActiveProblemSourceBadge(`Đề bài do giáo viên nhập (AI dựng · Lớp ${sanitized.grade})`);
      setRevealedNodeIds(new Set([sanitized.root.id]));
      setRevealedEdgeIds(new Set());
      setCollapsedEditorIds(new Set());
      setBayesFocusedLeafId(null);

      const newLeaves = computeLeafPaths(sanitized.root);
      if (sanitized.grade === "12") {
        const matchedOutcome =
          sanitized.selectedOutcomeLabel &&
          newLeaves.some((l) => l.leafLabel === sanitized.selectedOutcomeLabel)
            ? sanitized.selectedOutcomeLabel
            : newLeaves[0]?.leafLabel || "";
        setBayesOutcomeLabel(matchedOutcome);
        setSelectedLeafIds([]);
      } else {
        setBayesOutcomeLabel("");
        if (sanitized.selectedLeafLabels && sanitized.selectedLeafLabels.length > 0) {
          const want = new Set(sanitized.selectedLeafLabels.map((s) => s.toLowerCase()));
          const matchedIds = newLeaves
            .filter((l) => want.has(l.outcomeCode.toLowerCase()) || want.has(l.leafLabel.toLowerCase()))
            .map((l) => l.leafId);
          setSelectedLeafIds(matchedIds.length > 0 ? matchedIds : newLeaves.slice(0, 1).map((l) => l.leafId));
        } else {
          setSelectedLeafIds(newLeaves.slice(0, 1).map((l) => l.leafId));
        }
      }

      setAiNotice(
        sanitized.summary ||
          `Đã dựng xong sơ đồ cây chế độ Lớp ${sanitized.grade} (${newLeaves.length} nhánh kết quả).`
      );
      showToast("AI đã dựng sơ đồ cây thành công!");
    } catch (err: any) {
      setAiError(err?.message || "Lỗi khi phân tích đề bài bằng AI.");
    } finally {
      setIsAiBuilding(false);
    }
  };

  // ============================================================
  // RECURSIVE TREE EDITOR RENDERER (LEFT COLUMN)
  // ============================================================

  const renderEditorNode = (node: ProbNode, depth: number, parentChildrenCount: number) => {
    const issue = validationIssues.get(node.id);
    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsedEditorIds.has(node.id);
    const canAddChild = depth < MAX_TREE_DEPTH;

    const toggleCollapse = () => {
      setCollapsedEditorIds((prev) => {
        const next = new Set(prev);
        if (next.has(node.id)) next.delete(node.id);
        else next.add(node.id);
        return next;
      });
    };

    return (
      <div
        key={node.id}
        className={`${depth > 0 ? "ml-3 pl-2.5 border-l-2 border-slate-200" : ""} mt-1.5`}
      >
        <div
          className={`rounded-lg border p-2 transition-colors ${
            issue
              ? "bg-red-50/90 border-red-300"
              : depth === 0
                ? "bg-indigo-50/70 border-indigo-200"
                : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center gap-1.5">
            {hasChildren ? (
              <button
                type="button"
                onClick={toggleCollapse}
                className="p-0.5 text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
                title={isCollapsed ? "Mở rộng nhánh con" : "Thu gọn nhánh con"}
              >
                {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <span className="w-4 shrink-0 text-center text-[10px] text-slate-400">•</span>
            )}

            <input
              type="text"
              value={node.label}
              onChange={(e) => setRoot((prev) => updateNodeLabel(prev, node.id, e.target.value))}
              placeholder={depth === 0 ? "Nút gốc" : "Nhãn biến cố"}
              className="min-w-0 flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
            />

            {depth > 0 && gradeMode !== "10" && (
              <input
                type="text"
                value={node.probInput}
                onChange={(e) =>
                  setRoot((prev) => updateNodeProbability(prev, node.id, e.target.value, true))
                }
                placeholder="VD: 2/5"
                title={
                  parentChildrenCount === 2
                    ? "Nhập xác suất (vd: 2/5, 0.4, 0,4, 40%) — nhánh bù tự động tính 1 - p"
                    : "Nhập xác suất (vd: 1/3, 0.25) — tổng các nhánh con phải bằng 1"
                }
                className={`w-16 shrink-0 rounded border px-1.5 py-1 text-xs font-mono text-center focus:outline-none ${
                  issue?.type === "invalid_prob"
                    ? "border-red-500 bg-red-50 text-red-700"
                    : "border-slate-200 bg-slate-50 text-indigo-700 focus:border-indigo-500 focus:bg-white"
                }`}
              />
            )}

            {canAddChild && (
              <button
                type="button"
                onClick={() => setRoot((prev) => addChildNode(prev, node.id, MAX_TREE_DEPTH))}
                className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer shrink-0"
                title="Thêm nhánh con"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}

            {depth > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRoot((prev) => deleteChildNode(prev, node.id));
                  setSelectedLeafIds((prev) => prev.filter((id) => id !== node.id));
                }}
                className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer shrink-0"
                title="Xóa nhánh này"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {issue && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-red-700">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{issue.message}</span>
            </div>
          )}
        </div>

        {hasChildren && !isCollapsed && (
          <div>
            {node.children.map((ch) => renderEditorNode(ch, depth + 1, node.children.length))}
          </div>
        )}
      </div>
    );
  };

  // Tier headers for Grade 12 & general tree clarity
  const tierHeaders = useMemo(() => {
    const headers: { depth: number; x: number; label: string }[] = [];
    for (let d = 0; d <= layout.maxDepth; d++) {
      const sampleNode = layout.nodes.find((n) => n.depth === d);
      if (!sampleNode) continue;
      let label = `Tầng ${d}`;
      if (d === 0) label = "Gốc";
      else if (gradeMode === "10") label = `Bước ${d}`;
      else if (gradeMode === "11") label = d === 1 ? "Lần 1 / Biến cố 1" : `Lần ${d} / Biến cố ${d}`;
      else if (gradeMode === "12") {
        if (d === 1) label = "Tiên nghiệm P(Aᵢ)";
        else if (d === layout.maxDepth) label = "Có điều kiện P(B|Aᵢ)";
        else label = `Trung gian (Tầng ${d})`;
      }
      headers.push({ depth: d, x: sampleNode.x, label });
    }
    return headers;
  }, [layout, gradeMode]);

  const presetsForCurrentGrade = PROBABILITY_PRESETS.filter((p) => p.grade === gradeMode);
  const examPresetCount = presetsForCurrentGrade.filter((p) => p.sourceCategory === "exam").length;
  const sgkPresetCount = presetsForCurrentGrade.filter((p) => p.sourceCategory === "sgk").length;
  const visiblePresets = presetsForCurrentGrade.filter((p) =>
    presetSourceFilter === "all" ? true : p.sourceCategory === presetSourceFilter
  );
  const allLeavesCount = getAllLeaves(root).length;

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header + 3 Grade Mode Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shrink-0">
              <GitFork className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                Sơ đồ cây Xác suất (Toán 10 – 11 – 12)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Chuẩn GDPT 2018 · Tính phân số chính xác tuyệt đối · Hỗ trợ trình chiếu dạy học, xuất PNG 2x / SVG / TikZ và dựng cây tự động từ đề bài bằng AI.
              </p>
            </div>
          </div>

          {/* 3-Grade Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {(
              [
                { id: "10", label: "Lớp 10 · Đếm & Cổ điển", accent: "text-emerald-700" },
                { id: "11", label: "Lớp 11 · Cộng, Nhân & Độc lập", accent: "text-blue-700" },
                { id: "12", label: "Lớp 12 · Toàn phần & Bayes", accent: "text-rose-700" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSwitchGradeMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  gradeMode === tab.id
                    ? `bg-white ${tab.accent} shadow-xs ring-1 ring-slate-200`
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Responsive Split: Left 30% (4/12 cols) | Right 70% (8/12 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ================= LEFT COLUMN (~30%) ================= */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. AI Problem-to-Tree Box */}
          <div className="bg-white rounded-2xl border border-indigo-200 shadow-xs p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-extrabold text-slate-900">
                  Tạo sơ đồ cây từ đề bài (AI)
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setAiProblemText(
                    "Một hộp có 6 bi đỏ và 4 bi xanh. Lấy ngẫu nhiên lần lượt 2 viên bi không hoàn lại. Tính xác suất lấy được 2 viên bi cùng màu."
                  )
                }
                className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Điền mẫu
              </button>
            </div>

            <textarea
              value={aiProblemText}
              onChange={(e) => setAiProblemText(e.target.value)}
              rows={3}
              placeholder="Dán đề bài toán xác suất Lớp 10/11/12 vào đây (VD: Hai máy sản xuất 60% và 40%, tỷ lệ phế phẩm lần lượt 2% và 3%...)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none resize-y"
            />

            {aiError && (
              <div className="flex items-start gap-1.5 rounded-lg bg-red-50 border border-red-200 px-2.5 py-2 text-[11px] text-red-700">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}
            {aiNotice && (
              <div className="flex items-start gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-2 text-[11px] text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{aiNotice}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleAiBuildTree}
              disabled={isAiBuilding}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-3.5 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isAiBuilding ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI đang phân tích &amp; dựng sơ đồ...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Phân tích đề &amp; Dựng sơ đồ cây</span>
                </>
              )}
            </button>
          </div>

          {/* 2. Presets chuẩn SGK & Đề thi TN THPT 2024–2026 */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-xs font-extrabold text-slate-900">
                  Kho bài toán mẫu (Lớp {gradeMode})
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                {presetsForCurrentGrade.length} bài
              </span>
            </div>

            {/* Category Filter Chips: All / TN THPT 2024–2026 / SGK */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `Tất cả (${presetsForCurrentGrade.length})` },
                  { id: "exam", label: `Đề TN THPT 2024–2026 (${examPresetCount})` },
                  { id: "sgk", label: `SGK (${sgkPresetCount})` },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPresetSourceFilter(cat.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    presetSourceFilter === cat.id
                      ? cat.id === "exam"
                        ? "bg-rose-600 text-white border-rose-600"
                        : cat.id === "sgk"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-800 text-white border-slate-800"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {visiblePresets.map((preset) => {
                const isSelected = activePresetId === preset.id;
                const isExam = preset.sourceCategory === "exam";
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`w-full text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                      isSelected
                        ? isExam
                          ? "bg-rose-50/80 border-rose-400 shadow-2xs"
                          : "bg-emerald-50/90 border-emerald-400 shadow-2xs"
                        : "bg-slate-50 border-slate-200 hover:border-indigo-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isExam
                            ? "bg-rose-100 text-rose-800 border border-rose-200"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {preset.sourceBadge}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 leading-snug">{preset.title}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{preset.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Teaching Mode (Chế độ trình chiếu dạy học) */}
          <div
            className={`rounded-2xl border p-3.5 transition-all shadow-xs ${
              teachingMode
                ? "bg-amber-50/90 border-amber-400"
                : "bg-white border-slate-200"
            }`}
          >
            <label className="flex items-center justify-between gap-2 cursor-pointer">
              <div className="flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg ${
                    teachingMode ? "bg-amber-500 text-white" : "bg-amber-100 text-amber-700"
                  }`}
                >
                  <Presentation className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-extrabold text-slate-900">
                    Chế độ trình chiếu dạy học
                  </span>
                  <span className="block text-[11px] text-slate-600">
                    Ẩn dần nhánh/xác suất, bấm vào đâu hiện đến đó
                  </span>
                </div>
              </div>
              <div className="relative inline-flex items-center shrink-0">
                <input
                  type="checkbox"
                  checked={teachingMode}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setTeachingMode(next);
                    if (next) {
                      setRevealedNodeIds(new Set([root.id]));
                      setRevealedEdgeIds(new Set());
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-10 h-5.5 bg-slate-300 rounded-full peer peer-checked:bg-amber-500 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px]" />
              </div>
            </label>

            {teachingMode && (
              <div className="mt-3 pt-2.5 border-t border-amber-200 space-y-2.5">
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hideTiers}
                      onChange={(e) => setHideTiers(e.target.checked)}
                      className="rounded border-slate-300 text-amber-600"
                    />
                    <span>Ẩn từng tầng nhánh</span>
                  </label>
                  {gradeMode !== "10" && (
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hideProbs}
                        onChange={(e) => setHideProbs(e.target.checked)}
                        className="rounded border-slate-300 text-amber-600"
                      />
                      <span>Ẩn xác suất trên nhánh</span>
                    </label>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={handleTeachingRevealNextTier}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Mở tầng tiếp
                  </button>
                  <button
                    type="button"
                    onClick={handleTeachingRevealAll}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-[11px] font-bold cursor-pointer"
                  >
                    Hiện hết
                  </button>
                  <button
                    type="button"
                    onClick={handleTeachingHideAll}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Ẩn hết
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. Direct Tree Editor */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-extrabold text-slate-900">
                  Chỉnh sửa nhánh trực tiếp
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700 border border-slate-200">
                  {treeDepth}/{MAX_TREE_DEPTH} tầng · {allLeavesCount} lá
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                  title="Khôi phục sơ đồ mẫu"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            {gradeMode !== "10" && (
              <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl p-2 border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-700">Hiển thị số:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDisplayMode("fraction")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      displayMode === "fraction"
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Phân số
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode("decimal")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      displayMode === "decimal"
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Thập phân
                  </button>
                </div>
              </div>
            )}

            {gradeMode !== "10" && (
              <p className="text-[11px] text-slate-500 leading-snug">
                Hỗ trợ nhập <code className="bg-slate-100 px-1 rounded">2/5</code>, <code className="bg-slate-100 px-1 rounded">0.4</code>, <code className="bg-slate-100 px-1 rounded">0,4</code>, <code className="bg-slate-100 px-1 rounded">40%</code>. Nút 2 nhánh tự động điền bù <span className="font-semibold">1 − p</span>.
              </p>
            )}

            <div className="max-h-[420px] overflow-y-auto pr-1">
              {renderEditorNode(root, 0, 1)}
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN (~70%) ================= */}
        <div className="lg:col-span-8 space-y-4">
          {/* Active Problem Statement Banner */}
          {activeProblemStatement && (
            <div className="bg-white rounded-2xl border border-indigo-200/80 shadow-xs px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-indigo-900">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  Đề bài đang minh họa
                </span>
                {activeProblemSourceBadge && (
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                    {activeProblemSourceBadge}
                  </span>
                )}
              </div>
              <div ref={problemContainerRef} className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                <MarkdownRenderer
                  content={activeProblemStatement}
                  skipWorksheetFormatting={true}
                  disableAutoBbtSvg={true}
                />
              </div>
            </div>
          )}

          {/* Interactive SVG Canvas Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
              {/* Zoom Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Thu nhỏ"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="min-w-[46px] text-center text-xs font-bold text-slate-700">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  title="Phóng to"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleFitCanvas}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
                  title="Vừa khung hình"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Vừa khung</span>
                </button>
              </div>

              {/* Export & Print Mode Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrintBwMode((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    printBwMode
                      ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                  }`}
                  title="Chuyển sơ đồ sang chế độ đen trắng tương phản cao (chuẩn in ấn / photo đề thi)"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{printBwMode ? "Đen trắng: BẬT" : "In đen trắng"}</span>
                </button>

                <label
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-600 cursor-pointer select-none"
                  title="Bật để tải PNG/SVG nền trong suốt, tắt để dùng nền trắng"
                >
                  <input
                    type="checkbox"
                    checked={pngTransparent}
                    onChange={(e) => setPngTransparent(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Nền trong suốt</span>
                </label>

                <button
                  type="button"
                  onClick={handleDownloadPng2x}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
                  title="Tải ảnh PNG độ phân giải cao chèn Word/PowerPoint"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{printBwMode ? "PNG (3x)" : "PNG (2x)"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
                  title="Tải ảnh SVG vector sắc nét"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyTikz}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
                  title="Sao chép mã LaTeX (TikZ) dán trực tiếp vào đề thi"
                >
                  {copiedTikz ? <Check className="w-3.5 h-3.5" /> : <FileCode2 className="w-3.5 h-3.5" />}
                  <span>LaTeX (TikZ)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportWordOmml()}
                  disabled={isExportingWord}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-2xs cursor-pointer disabled:opacity-60"
                  title="Tải file Word (.docx) chuẩn Equation OMML gồm Đề bài + Sơ đồ cây 3x sắc nét + Lời giải chi tiết"
                >
                  {isExportingWord ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>Word OMML</span>
                </button>
              </div>
            </div>

            {/* Mode-Specific Quick Selector / Instruction Strip */}
            <div className="px-3.5 py-2 bg-indigo-50/60 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              {gradeMode === "12" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-rose-900">
                    Chọn biến cố kết quả B (tô sáng nhánh Bayes):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {uniqueLeafLabels.map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => {
                          setBayesOutcomeLabel(lbl);
                          setBayesFocusedLeafId(null);
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          bayesOutcomeLabel === lbl
                            ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                            : "bg-white text-slate-700 border-rose-200 hover:border-rose-400"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 w-full">
                  <span className="text-slate-700">
                    {gradeMode === "10" ? (
                      <>
                        Bấm trực tiếp vào các <b>nút lá</b> bên phải để tích chọn các kết quả thuộc biến cố <b>A</b> (đã chọn <b>{selectedLeafIds.length}/{allLeavesCount}</b>).
                      </>
                    ) : (
                      <>
                        Bấm chọn một hoặc nhiều <b>nút lá</b> để tự động tính xác suất giao &amp; cộng các nhánh xung khắc (đã chọn <b>{selectedLeafIds.length}</b> nhánh).
                      </>
                    )}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedLeafIds(leafPaths.map((p) => p.leafId))}
                      className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Chọn hết
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedLeafIds([])}
                      className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic SVG Viewport */}
            <div
              ref={canvasContainerRef}
              className={`overflow-auto p-4 min-h-[360px] max-h-[600px] ${
                printBwMode
                  ? "bg-white"
                  : "bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:18px_18px]"
              }`}
            >
              <div
                style={{
                  width: `${Math.round(layout.width * zoom)}px`,
                  height: `${Math.round(layout.height * zoom)}px`,
                }}
                className="mx-auto transition-all duration-150"
              >
                <svg
                  ref={svgRef}
                  width={layout.width}
                  height={layout.height}
                  viewBox={`0 0 ${layout.width} ${layout.height}`}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "top left",
                    fontFamily: printBwMode
                      ? "'Times New Roman', 'DejaVu Serif', Georgia, serif"
                      : "'Inter', 'Be Vietnam Pro', sans-serif",
                  }}
                  className="select-none overflow-visible"
                >
                  <defs>
                    <filter id="ptree-shadow" x="-15%" y="-15%" width="130%" height="130%">
                      <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#0f172a" floodOpacity="0.08" />
                    </filter>
                  </defs>

                  {/* Tier Header Labels */}
                  {tierHeaders.map((th) => (
                    <g key={`tier_${th.depth}`}>
                      <line
                        x1={th.x}
                        y1={28}
                        x2={th.x}
                        y2={layout.height - 16}
                        stroke={printBwMode ? "#94a3b8" : "#e2e8f0"}
                        strokeDasharray={printBwMode ? "3 3" : "4 4"}
                        strokeWidth={1}
                      />
                      <text
                        x={th.x}
                        y={18}
                        textAnchor="middle"
                        fontSize={printBwMode ? 11.5 : 11}
                        fontWeight={700}
                        fill={
                          printBwMode
                            ? "#000000"
                            : gradeMode === "12" && th.depth === 1
                              ? "#4338ca"
                              : gradeMode === "12" && th.depth === layout.maxDepth
                                ? "#be123c"
                                : "#64748b"
                        }
                      >
                        {th.label}
                      </text>
                    </g>
                  ))}

                  {/* Edges & Probability Labels */}
                  {layout.edges.map((edge) => {
                    const visible = isNodeVisibleInTeaching(edge.to.id, edge.from.id);
                    if (!visible) return null;

                    const isHi = highlightedEdgeIds.has(edge.id);
                    const startX = edge.from.x + 42;
                    const endX = edge.to.x - 42;
                    const cp1x = startX + (endX - startX) * 0.45;
                    const cp2x = startX + (endX - startX) * 0.55;
                    const pathD = `M ${startX} ${edge.from.y} C ${cp1x} ${edge.from.y}, ${cp2x} ${edge.to.y}, ${endX} ${edge.to.y}`;

                    const edgeHasErr =
                      gradeMode !== "10" && !isValidProbFrac(edge.prob);
                    const strokeColor = printBwMode
                      ? isHi
                        ? "#000000"
                        : "#475569"
                      : edgeHasErr
                        ? "#dc2626"
                        : isHi
                          ? gradeMode === "12"
                            ? "#e11d48"
                            : "#059669"
                          : "#94a3b8";

                    const probVisible = isEdgeProbVisibleInTeaching(edge.id);
                    const probText =
                      gradeMode === "10"
                        ? ""
                        : !probVisible
                          ? "?"
                          : isValidProbFrac(edge.prob)
                            ? formatFractionPlain(edge.prob, displayMode)
                            : edge.rawProb || "!";

                    const pillWidth = Math.max(36, probText.length * 7.5 + 14);

                    return (
                      <g key={edge.id}>
                        <path
                          d={pathD}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={printBwMode ? (isHi ? 3 : 1.4) : isHi ? 3 : 1.8}
                          strokeDasharray={printBwMode && !isHi ? "5 3" : undefined}
                          strokeLinecap="round"
                        />

                        {gradeMode !== "10" && (
                          <g
                            onClick={() => handleEdgeBadgeClick(edge.id)}
                            className={teachingMode && hideProbs ? "cursor-pointer" : undefined}
                          >
                            <rect
                              x={edge.labelX - pillWidth / 2}
                              y={edge.labelY - 11}
                              width={pillWidth}
                              height={22}
                              rx={11}
                              fill={
                                printBwMode
                                  ? "#ffffff"
                                  : !probVisible
                                    ? "#fef3c7"
                                    : edgeHasErr
                                      ? "#fef2f2"
                                      : isHi
                                        ? gradeMode === "12"
                                          ? "#fff1f2"
                                          : "#ecfdf5"
                                        : "#ffffff"
                              }
                              stroke={
                                printBwMode
                                  ? isHi
                                    ? "#000000"
                                    : "#475569"
                                  : !probVisible
                                    ? "#f59e0b"
                                    : edgeHasErr
                                      ? "#ef4444"
                                      : isHi
                                        ? strokeColor
                                        : "#cbd5e1"
                              }
                              strokeWidth={printBwMode ? (isHi ? 1.6 : 1) : isHi ? 1.5 : 1}
                            />
                            <text
                              x={edge.labelX}
                              y={edge.labelY + 4}
                              textAnchor="middle"
                              fontSize={11.5}
                              fontWeight={700}
                              fill={
                                printBwMode
                                  ? "#000000"
                                  : !probVisible
                                    ? "#b45309"
                                    : edgeHasErr
                                      ? "#b91c1c"
                                      : isHi
                                        ? strokeColor
                                        : "#334155"
                              }
                            >
                              {probText}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Nodes & Leaf Summaries */}
                  {layout.nodes.map((ln) => {
                    const visible = isNodeVisibleInTeaching(ln.id, ln.parentId);
                    if (!visible) return null;

                    const hasChildren = ln.node.children.length > 0;
                    const isHiddenBranchTrigger =
                      teachingMode && hideTiers && hasChildren && !revealedNodeIds.has(ln.id);
                    const isHi = highlightedNodeIds.has(ln.id);
                    const isSelectedLeaf = highlightedLeafIds.has(ln.id);
                    const isFocusedBayes = gradeMode === "12" && bayesFocusedLeafId === ln.id;
                    const nodeHasIssue = validationIssues.has(ln.id);

                    const labelDisplay =
                      ln.node.label.length > 16
                        ? `${ln.node.label.slice(0, 15)}…`
                        : ln.node.label;
                    const boxWidth = Math.max(84, Math.min(138, labelDisplay.length * 7.2 + 24));
                    const boxHeight = 32;

                    let fillColor = "#ffffff";
                    let strokeColor = printBwMode ? "#334155" : "#cbd5e1";
                    let textColor = printBwMode ? "#000000" : "#1e293b";

                    if (printBwMode) {
                      if (ln.depth === 0) {
                        fillColor = "#f1f5f9";
                        strokeColor = "#000000";
                        textColor = "#000000";
                      } else if (isSelectedLeaf) {
                        fillColor = "#e2e8f0";
                        strokeColor = "#000000";
                        textColor = "#000000";
                      } else if (isHi) {
                        fillColor = "#f8fafc";
                        strokeColor = "#000000";
                        textColor = "#000000";
                      }
                    } else if (nodeHasIssue) {
                      fillColor = "#fef2f2";
                      strokeColor = "#dc2626";
                      textColor = "#991b1b";
                    } else if (ln.depth === 0) {
                      fillColor = "#eef2ff";
                      strokeColor = "#4f46e5";
                      textColor = "#312e81";
                    } else if (isSelectedLeaf) {
                      fillColor = gradeMode === "12" ? "#ffe4e6" : "#d1fae5";
                      strokeColor = gradeMode === "12" ? "#e11d48" : "#059669";
                      textColor = gradeMode === "12" ? "#881337" : "#065f46";
                    } else if (isHi) {
                      fillColor = gradeMode === "12" ? "#fff1f2" : "#ecfdf5";
                      strokeColor = gradeMode === "12" ? "#fb7185" : "#34d399";
                      textColor = "#0f172a";
                    }

                    // Leaf outcome summary text on the right
                    let leafRightText = "";
                    if (ln.isLeaf) {
                      if (gradeMode === "10") {
                        leafRightText = `(${ln.outcomeCode})`;
                      } else {
                        const probMasked =
                          teachingMode &&
                          hideProbs &&
                          layout.edges
                            .filter((e) => e.to.id === ln.id || ln.ancestorIds.includes(e.to.id))
                            .some((e) => !revealedEdgeIds.has(e.id));
                        leafRightText = probMasked
                          ? "P = ?"
                          : `P = ${formatFractionPlain(ln.pathProb, displayMode)}`;
                      }
                    }

                    return (
                      <g
                        key={ln.id}
                        onClick={() => handleNodeClick(ln.id, ln.isLeaf, ln.node.label, hasChildren)}
                        className={ln.isLeaf || isHiddenBranchTrigger ? "cursor-pointer" : undefined}
                      >
                        <rect
                          x={ln.x - boxWidth / 2}
                          y={ln.y - boxHeight / 2}
                          width={boxWidth}
                          height={boxHeight}
                          rx={9}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={
                            isFocusedBayes
                              ? 3
                              : isSelectedLeaf || ln.depth === 0
                                ? printBwMode
                                  ? 2.4
                                  : 2.2
                                : printBwMode && isHi
                                  ? 2
                                  : 1.4
                          }
                          filter={printBwMode ? undefined : "url(#ptree-shadow)"}
                        />

                        <text
                          x={ln.x}
                          y={ln.y + 4}
                          textAnchor="middle"
                          fontSize={12}
                          fontWeight={ln.depth === 0 || isSelectedLeaf || (printBwMode && isHi) ? 700 : 600}
                          fill={textColor}
                        >
                          {labelDisplay}
                        </text>

                        {/* Teaching Mode "+" badge when children are hidden */}
                        {isHiddenBranchTrigger && (
                          <g>
                            <circle
                              cx={ln.x + boxWidth / 2 + 10}
                              cy={ln.y}
                              r={10}
                              fill={printBwMode ? "#000000" : "#f59e0b"}
                              stroke="#ffffff"
                              strokeWidth={1.5}
                            />
                            <text
                              x={ln.x + boxWidth / 2 + 10}
                              y={ln.y + 4}
                              textAnchor="middle"
                              fontSize={13}
                              fontWeight={800}
                              fill="#ffffff"
                            >
                              +
                            </text>
                          </g>
                        )}

                        {/* Leaf Right Summary Pill (Outcome Tuple or Path Product Probability) */}
                        {ln.isLeaf && leafRightText && (
                          <g>
                            <rect
                              x={ln.x + boxWidth / 2 + 10}
                              y={ln.y - 12}
                              width={Math.max(66, leafRightText.length * 7.2 + 16)}
                              height={24}
                              rx={6}
                              fill={
                                printBwMode
                                  ? isSelectedLeaf
                                    ? "#000000"
                                    : "#ffffff"
                                  : isSelectedLeaf
                                    ? gradeMode === "12"
                                      ? "#e11d48"
                                      : "#059669"
                                    : "#f8fafc"
                              }
                              stroke={
                                printBwMode
                                  ? isSelectedLeaf
                                    ? "#000000"
                                    : "#475569"
                                  : isSelectedLeaf
                                    ? gradeMode === "12"
                                      ? "#be123c"
                                      : "#047857"
                                    : "#e2e8f0"
                              }
                              strokeWidth={printBwMode ? 1.2 : 1}
                            />
                            <text
                              x={ln.x + boxWidth / 2 + 18}
                              y={ln.y + 4}
                              textAnchor="start"
                              fontSize={11.5}
                              fontWeight={700}
                              fill={
                                printBwMode
                                  ? isSelectedLeaf
                                    ? "#ffffff"
                                    : "#000000"
                                  : isSelectedLeaf
                                    ? "#ffffff"
                                    : "#334155"
                              }
                            >
                              {leafRightText}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* Automatic Solution Box */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                  Khung lời giải &amp; Công thức tự động
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleExportWordOmml(false)}
                  disabled={isExportingWord}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                  title="Tải file Word (.docx) chuẩn Equation OMML bản màu gồm Đề bài + Sơ đồ cây 3x + Lời giải chi tiết"
                >
                  {isExportingWord ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>Tải Word OMML (Màu)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportWordOmml(true)}
                  disabled={isExportingWord}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                  title="Tải file Word (.docx) chuẩn Equation OMML chế độ đen trắng tương phản cao, in rõ nét trên máy in/photocopy"
                >
                  {isExportingWord ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>Word OMML Đen Trắng (In ấn)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySolution}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
                >
                  {copiedSolution ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-600" />
                      <span>Sao chép lời giải</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div ref={solutionContainerRef} className="p-4 text-sm text-slate-800">
              <MarkdownRenderer
                content={solutionMarkdown}
                skipWorksheetFormatting={true}
                disableAutoBbtSvg={true}
              />
            </div>
          </div>
        </div>
      </div>

      {/* TikZ Code Preview Drawer/Modal (when user clicks LaTeX TikZ) */}
      {tikzModalCode && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-indigo-600" />
                <h4 className="text-sm font-extrabold text-slate-900">
                  Mã LaTeX (TikZ) Sơ đồ cây Xác suất
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(tikzModalCode);
                    setCopiedTikz(true);
                    showToast("Đã sao chép mã TikZ!");
                    setTimeout(() => setCopiedTikz(false), 2000);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  {copiedTikz ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTikz ? "Đã chép" : "Sao chép mã"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTikzModalCode(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4">
              <pre className="bg-slate-950 text-emerald-300 text-xs font-mono p-3.5 rounded-xl overflow-auto max-h-[60vh] leading-relaxed">
                {tikzModalCode}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProbabilityTreeTool;
