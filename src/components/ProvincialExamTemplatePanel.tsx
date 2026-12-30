import React, { useState, useMemo, useEffect } from "react";
import {
  FileSpreadsheet,
  ClipboardList,
  Sparkles,
  Shuffle,
  Download,
  FileText,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  BookOpen,
  ShieldCheck,
  Award,
  Eye,
  EyeOff,
  Check,
  TrendingUp,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { generateContent } from "../services/geminiService";
import { exportHtmlToWord } from "../lib/exportUtils";
import {
  convertBbtTableToSvg,
  unflattenMarkdownTables,
  convertMarkdownTableToHtmlTable,
} from "../lib/bbtRenderer";
import {
  PROVINCIAL_EXAM_TEMPLATES_2026,
  PROVINCIAL_EXAM_GROUPS_2026,
  PROVINCIAL_EXAM_HIERARCHY_GROUPS_2026,
  ProvincialExamTemplate,
  ProvincialMatrixUnit,
  HsgMatrixVariant,
  HsgSessionOption,
  getProvincialTemplateById,
  getProvinceCode,
} from "../data/provincialExamTemplates2026";
import {
  ProvincialExamData,
  ProvincialMCQuestion,
  ProvincialTFQuestion,
  ProvincialSAQuestion,
  ProvincialEssayQuestion,
  ShuffledProvincialExam,
  generateFourShuffledExams,
  stripOptionPrefix,
} from "../utils/provincialExamShuffler";
import {
  auditProvincialExamWithAI,
  GeneratedExamAuditReport,
} from "../lib/examQualityAudit";
import { ExamQualityAuditPanel } from "./ExamQualityAuditPanel";
import { useMathTypeExport } from "../utils/mathTypeExport";
import {
  DifficultyBoostConfig,
  ProvincialPartKey,
  DIFFICULTY_BOOST_PRESETS,
  getAvailableTemplateParts,
  createDefaultDifficultyBoostConfig,
  computeDifficultyBoostSummary,
  buildDifficultyBoostDirective,
  resolveTargetsForExistingExam,
  buildUpgradeExistingExamPrompt,
  mergeUpgradedProvincialExam,
} from "../utils/provincialDifficultyBoost";

interface ProvincialExamTemplatePanelProps {
  templateId: string;
  onChangeTemplate: (id: string) => void;
  onBackToDefault: () => void;
}

type PanelTab = "matrix" | "spec" | "base_exam" | "shuffled_4";

interface ChapterGroup {
  chapterOrder: number;
  chapterTitle: string;
  units: ProvincialMatrixUnit[];
}

function groupUnitsByChapter(units: ProvincialMatrixUnit[]): ChapterGroup[] {
  const map = new Map<string, ChapterGroup>();
  units.forEach((u) => {
    const key = `${u.chapterOrder}::${u.chapterTitle}`;
    if (!map.has(key)) {
      map.set(key, {
        chapterOrder: u.chapterOrder,
        chapterTitle: u.chapterTitle,
        units: [],
      });
    }
    map.get(key)!.units.push(u);
  });
  return Array.from(map.values());
}

function escapeHtml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatEssayLabel(
  num: number,
  codeLabel: string,
  points: number,
  shortPoints = false
): string {
  const pts = String(points).replace(".", ",");
  const unit = shortPoints ? "đ" : " điểm";
  const clean = (codeLabel || "").trim();
  if (/^(Câu|Bài)\s+\d+/i.test(clean)) {
    return `${clean} (${pts}${unit})`;
  }
  return `Bài ${num} (${clean} – ${pts}${unit})`;
}

function repairAiMathJson(jsonStr: string): string {
  let out = "";
  let inString = false;
  let i = 0;
  const len = jsonStr.length;

  while (i < len) {
    const ch = jsonStr[i];

    if (!inString) {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
      i++;
      continue;
    }

    // Inside a JSON string
    if (ch === '"') {
      inString = false;
      out += ch;
      i++;
      continue;
    }

    if (ch === "\n") {
      out += "\\n";
      i++;
      continue;
    }

    if (ch === "\r") {
      i++;
      continue;
    }

    if (ch === "\t") {
      out += "\\t";
      i++;
      continue;
    }

    if (ch === "\\") {
      if (i + 1 >= len) {
        out += "\\\\";
        i++;
        continue;
      }
      const next = jsonStr[i + 1];

      // Already-escaped backslash pair `\\`: consume BOTH so we never turn `\\infty` into invalid `\\\infty`
      if (next === "\\") {
        out += "\\\\";
        i += 2;
        continue;
      }

      if (next === '"' || next === "/") {
        out += "\\" + next;
        i += 2;
        continue;
      }

      if (next === "u") {
        const hex = jsonStr.slice(i + 2, i + 6);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += "\\u" + hex;
          i += 6;
        } else {
          // LaTeX commands like \uparrow, \underline, \upsilon
          out += "\\\\u";
          i += 2;
        }
        continue;
      }

      if (next === "b" || next === "f" || next === "r" || next === "t") {
        const afterNext = jsonStr[i + 2] || "";
        // If followed by a letter, it's almost certainly a LaTeX command (\frac, \beta, \tan, \times, \text, \to, \rightarrow...)
        if (/[a-zA-Z]/.test(afterNext)) {
          out += "\\\\" + next;
        } else {
          out += "\\" + next;
        }
        i += 2;
        continue;
      }

      if (next === "n") {
        const tail = jsonStr.slice(i + 1, i + 12);
        // Only treat as LaTeX command for known \n... macros; preserve genuine \n line breaks (e.g., BBT table rows)
        if (/^(?:nearrow|neq|notin|nabla|nu\b|not\b|ne(?![a-zA-Z]))/.test(tail)) {
          out += "\\\\n";
        } else {
          out += "\\n";
        }
        i += 2;
        continue;
      }

      // Any other single backslash escape (\infty, \sqrt, \sin, \cos, \cdot, \le, \ge, \|, \{, \}, etc.)
      out += "\\\\" + next;
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }

  // Strip trailing commas before closing } or ]
  return out.replace(/,\s*([}\]])/g, "$1");
}

function deepHealParsedJsonLatex(val: any): any {
  if (typeof val === "string") {
    return val
      .replace(/\x0c(?=[a-zA-Z])/g, "\\f")
      .replace(/\x08(?=[a-zA-Z])/g, "\\b")
      .replace(/\x0d(?=(?:ight|ho|angle|ceil|floor|m\b|egion|atio))/g, "\\r")
      .replace(/\x09(?=(?:ext|an|imes|heta|au|frac|o\b|riangle|op))/g, "\\t");
  }
  if (Array.isArray(val)) return val.map(deepHealParsedJsonLatex);
  if (val && typeof val === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = deepHealParsedJsonLatex(v);
    }
    return out;
  }
  return val;
}

function extractJsonObjectFromAiText(raw: string): any {
  const trimmed = (raw || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Không tìm thấy khối JSON hợp lệ trong phản hồi AI.");
  }

  const jsonStr = candidate.slice(firstBrace, lastBrace + 1);

  try {
    return deepHealParsedJsonLatex(JSON.parse(jsonStr));
  } catch {
    const repaired = repairAiMathJson(jsonStr);
    try {
      return deepHealParsedJsonLatex(JSON.parse(repaired));
    } catch (e2: any) {
      throw new Error(
        `Không thể phân tích JSON từ AI (${e2?.message || "Lỗi cú pháp"}). Hãy bấm Sinh đề lại.`
      );
    }
  }
}

function normalizeLevel(lvl?: string): "NB" | "TH" | "VD" {
  const s = (lvl || "").toUpperCase();
  if (s.includes("VD") || s.includes("VẬN")) return "VD";
  if (s.includes("TH") || s.includes("HIỂU")) return "TH";
  return "NB";
}

function parseAiExamPayload(
  rawObj: any,
  template: ProvincialExamTemplate
): ProvincialExamData {
  const mcRaw: any[] = Array.isArray(rawObj?.mc) ? rawObj.mc : [];
  const tfRaw: any[] = Array.isArray(rawObj?.tf) ? rawObj.tf : [];
  const saRaw: any[] = Array.isArray(rawObj?.sa) ? rawObj.sa : [];
  const essayRaw: any[] = Array.isArray(rawObj?.essay) ? rawObj.essay : [];

  const mc: ProvincialMCQuestion[] = mcRaw.map((q, idx) => {
    const optsRaw = Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"];
    const opts = [0, 1, 2, 3].map((i) =>
      stripOptionPrefix(String(optsRaw[i] ?? ""))
    ) as [string, string, string, string];

    let correctIndex: 0 | 1 | 2 | 3 = 0;
    if (typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex <= 3) {
      correctIndex = q.correctIndex as 0 | 1 | 2 | 3;
    } else if (typeof q.correctAnswer === "string") {
      const ch = q.correctAnswer.trim().toUpperCase()[0];
      const mapIdx = { A: 0, B: 1, C: 2, D: 3 }[ch as "A" | "B" | "C" | "D"];
      if (typeof mapIdx === "number") correctIndex = mapIdx as 0 | 1 | 2 | 3;
    }

    return {
      id: `mc_${idx + 1}`,
      codeLabel: String(q.codeLabel || `Câu ${idx + 1}`),
      level: normalizeLevel(q.level),
      competencyCode: q.competencyCode ? String(q.competencyCode) : undefined,
      unitTitle: q.unitTitle ? String(q.unitTitle) : undefined,
      stem: String(q.stem || q.content || ""),
      options: opts,
      correctIndex,
      solution: String(q.solution || q.explanation || ""),
    };
  });

  const tfKeys: Array<"a" | "b" | "c" | "d"> = ["a", "b", "c", "d"];
  const tf: ProvincialTFQuestion[] = template.hasTF
    ? tfRaw.map((q, idx) => {
        const stmtsRaw = Array.isArray(q.statements) ? q.statements : [];
        const statements = tfKeys.map((k, sIdx) => {
          const st = stmtsRaw[sIdx] || {};
          return {
            key: k,
            level: normalizeLevel(st.level),
            competencyCode: st.competencyCode ? String(st.competencyCode) : undefined,
            text: String(st.text || st.statement || ""),
            isTrue: Boolean(st.isTrue ?? st.correct ?? false),
            solution: String(st.solution || ""),
          };
        });
        return {
          id: `tf_${idx + 1}`,
          codeLabel: String(q.codeLabel || `Câu ${idx + 1}`),
          unitTitle: q.unitTitle ? String(q.unitTitle) : undefined,
          stem: String(q.stem || q.content || ""),
          statements,
        };
      })
    : [];

  const sa: ProvincialSAQuestion[] = template.hasSA
    ? saRaw.map((q, idx) => {
        let ans = String(q.answer ?? q.correctAnswer ?? "").trim();
        if (template.saMaxChars && ans.length > template.saMaxChars) {
          ans = ans.slice(0, template.saMaxChars);
        }
        return {
          id: `sa_${idx + 1}`,
          codeLabel: String(q.codeLabel || `Câu ${idx + 1}`),
          level: normalizeLevel(q.level),
          competencyCode: q.competencyCode ? String(q.competencyCode) : undefined,
          unitTitle: q.unitTitle ? String(q.unitTitle) : undefined,
          stem: String(q.stem || q.content || ""),
          answer: ans,
          solution: String(q.solution || q.explanation || ""),
        };
      })
    : [];

  const essay: ProvincialEssayQuestion[] = template.hasEssay
    ? essayRaw.map((q, idx) => ({
        id: `essay_${idx + 1}`,
        codeLabel: String(q.codeLabel || `Câu ${idx + 1}`),
        level: normalizeLevel(q.level),
        points: typeof q.points === "number" ? q.points : 0.5,
        unitTitle: q.unitTitle ? String(q.unitTitle) : undefined,
        stem: String(q.stem || q.content || ""),
        solution: String(q.solution || q.explanation || ""),
      }))
    : [];

  if (mc.length === 0 && tf.length === 0 && sa.length === 0 && essay.length === 0) {
    throw new Error("AI trả về bộ đề trống. Vui lòng thử lại.");
  }

  return {
    templateId: template.id,
    generatedAt: new Date().toLocaleString("vi-VN"),
    mc,
    tf,
    sa,
    essay,
  };
}

type OptionalSelectionState = {
  star1: string[];
  star2: string;
  star3: string;
  star3EssayCount: 1 | 2;
};

function formatTemplateDurationLabel(template: ProvincialExamTemplate): string {
  if (template.hsgSessions?.length && (template.totalPoints ?? 10) === 40) {
    const unit = template.id === "prov_gl_2026_toan12_hsg" ? "ngày" : "vòng";
    return `2 ${unit} × ${template.durationMinutes} phút`;
  }
  if (template.splitSessionNote && template.id === "prov_na_2026_toan12_hsg") {
    return `${template.durationMinutes} phút (50p TN + 100p TL)`;
  }
  return `${template.durationMinutes} phút`;
}

function buildGeminiSpecPrompt(
  template: ProvincialExamTemplate,
  teacherCustomNote: string,
  realWorldConfig?: { enabled: boolean; ratioPercent: number },
  optionalSelection?: OptionalSelectionState,
  difficultyBoostConfig?: DifficultyBoostConfig,
  selectedHsgVariant?: HsgMatrixVariant | null,
  selectedHsgSession?: HsgSessionOption | null
): { systemInstruction: string; prompt: string } {
  const mcPart = template.parts.find((p) => p.key === "mc");
  const tfPart = template.parts.find((p) => p.key === "tf");
  const saPart = template.parts.find((p) => p.key === "sa");
  const essayPart = template.parts.find((p) => p.key === "essay");

  const unitLines = template.units
    .map((u, idx) => {
      const cells: string[] = [];
      if (u.mc.nb) cells.push(`NLC-NB: [${u.mc.nb}]`);
      if (u.mc.th) cells.push(`NLC-TH: [${u.mc.th}]`);
      if (u.mc.vd) cells.push(`NLC-VD: [${u.mc.vd}]`);
      if (u.mc.vdc) cells.push(`NLC-VDC: [${u.mc.vdc}]`);
      if (u.tf.nb) cells.push(`ĐS-NB${u.tfRowSpan && u.tfRowSpan > 1 ? " (gộp)" : ""}: [${u.tf.nb}]`);
      if (u.tf.th) cells.push(`ĐS-TH${u.tfRowSpan && u.tfRowSpan > 1 ? " (gộp)" : ""}: [${u.tf.th}]`);
      if (u.tf.vd) cells.push(`ĐS-VD${u.tfRowSpan && u.tfRowSpan > 1 ? " (gộp)" : ""}: [${u.tf.vd}]`);
      if (u.tf.vdc) cells.push(`ĐS-VDC: [${u.tf.vdc}]`);
      if (u.tfMergedSkip) {
        cells.push(
          template.optionalSelectionRules
            ? `ĐS: [Thuộc nhóm Đ/S chung của chương]`
            : `ĐS: [Gộp chung 3 câu Đ/S với nội dung liền trước]`
        );
      }
      if (u.sa.nb) cells.push(`TLN-NB: [${u.sa.nb}]`);
      if (u.sa.th) cells.push(`TLN-TH: [${u.sa.th}]`);
      if (u.sa.vd) cells.push(`TLN-VD: [${u.sa.vd}]`);
      if (u.sa.vdc) cells.push(`TLN-VDC: [${u.sa.vdc}]`);
      if (u.essay.nb) cells.push(`TL-NB: [${u.essay.nb}]`);
      if (u.essay.th) cells.push(`TL-TH: [${u.essay.th}]`);
      if (u.essay.vd) cells.push(`TL-VD: [${u.essay.vd}]`);
      if (u.essay.vdc) cells.push(`TL-VDC: [${u.essay.vdc}]`);
      if (u.competencyCells) {
        const ccParts: string[] = [];
        const fmtCC = (code: string, spec?: { nb?: string; th?: string; vd?: string }) => {
          if (!spec) return;
          const items = [
            spec.nb ? `Biết: ${spec.nb}` : "",
            spec.th ? `Hiểu: ${spec.th}` : "",
            spec.vd ? `VD: ${spec.vd}` : "",
          ].filter(Boolean);
          if (items.length > 0) ccParts.push(`${code}(${items.join(", ")})`);
        };
        fmtCC("TD", u.competencyCells.td);
        fmtCC("GQ", u.competencyCells.gq);
        fmtCC("MH", u.competencyCells.mh);
        if (ccParts.length > 0) cells.push(`Năng lực 3 cột: ${ccParts.join(" | ")}`);
      }
      if (cells.length === 0) return null;

      const specs = [
        u.specNB ? `NB: ${u.specNB}` : "",
        u.specTH ? `TH: ${u.specTH}` : "",
        u.specVD ? `VD: ${u.specVD}` : "",
        u.specVDC ? `VDC: ${u.specVDC}` : "",
        u.competencyNote ? `LƯU Ý ĐẶC BIỆT: ${u.competencyNote}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      return `${idx + 1}. ${u.chapterTitle} -> ${u.unitTitle} (${u.percentText}): ${cells.join("; ")}. Yêu cầu cần đạt: ${specs}`;
    })
    .filter(Boolean)
    .join("\n");

  const fiveCompBlock = template.fiveCompetencyMatrix
    ? `\nPHÂN BỔ 05 NĂNG LỰC TOÁN HỌC BẮT BUỘC (${template.fiveCompetencyMatrix.totals.totalCommands} lệnh):\n${template.fiveCompetencyMatrix.rows
        .map((r) => {
          const fmt = (lbl: string, c: { nb?: string; th?: string; vd?: string }) => {
            const p = [c.nb ? `${c.nb} NB` : "", c.th ? `${c.th} TH` : "", c.vd ? `${c.vd} VD` : ""].filter(Boolean);
            return p.length ? `${lbl}[${p.join(", ")}]` : "";
          };
          const segs = [fmt("P1", r.p1), fmt("P2", r.p2), fmt("P3", r.p3), fmt("P4", r.p4)].filter(Boolean);
          return `- ${r.order}. ${r.competencyName} (${r.totalCommands}): ${segs.join("; ")}`;
        })
        .join("\n")}\n`
    : "";

  const isLanguageSubject = template.subject === "Ngữ văn" || template.subject === "Tiếng Việt";
  const isEnglishSubject = template.subject === "Tiếng Anh";
  const systemInstruction = isEnglishSubject
    ? `Bạn là Chuyên gia ra đề kiểm tra môn Tiếng Anh lớp ${template.grade} GDPT 2018 của ${template.departmentHeader}.
QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm giải thích ngoài JSON). Xuống dòng trong chuỗi JSON bằng ký tự \\n (KHÔNG xuống dòng thô trong chuỗi JSON).
2. TUYỆT ĐỐI KHÔNG dùng ký hiệu LaTeX ($...$) hay công thức Toán học; soạn câu hỏi, bài nghe (kèm Audio Script ngắn gọn rõ ràng cho giáo viên), bài đọc, bài tập ngôn ngữ và bài viết bằng tiếng Anh tự nhiên, chuẩn xác về ngữ pháp và từ vựng theo chương trình Tiếng Anh lớp ${template.grade} GDPT 2018.
3. Tuân thủ CHÍNH XÁC tuyệt đối số lượng câu hỏi của từng mảng trong JSON theo đúng Ma trận của Sở GD&ĐT (ví dụ bài thi chung 32 câu = 8,0 điểm thì CHỈ sinh đúng 24 câu mc + 8 câu essay = 32 câu, KHÔNG tự ý sinh thêm thành 40 câu).
4. Trong trường "solution" của mỗi câu, trình bày rõ Đáp án đúng và giải thích ngắn gọn (bằng tiếng Việt hoặc song ngữ Anh – Việt) giúp giáo viên và học sinh đối chiếu dễ dàng.`
    : isLanguageSubject
    ? `Bạn là Chuyên gia ra đề kiểm tra môn ${template.subject} lớp ${template.grade} GDPT 2018 của ${template.departmentHeader}.
QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm giải thích ngoài JSON). Xuống dòng trong chuỗi JSON bằng ký tự \\n (KHÔNG xuống dòng thô trong chuỗi JSON).
2. Không dùng công thức Toán học hay ký hiệu LaTeX không cần thiết; giữ nguyên vẹn tiếng Việt UTF-8 chuẩn mực, trình bày ngữ liệu đọc hiểu và câu hỏi rõ ràng, phù hợp lứa tuổi học sinh lớp ${template.grade}.
3. Ngữ liệu đọc hiểu bắt buộc trích dẫn đầy đủ, chân thực (ghi rõ nguồn/tác giả, sử dụng ngữ liệu ngoài SGK hiện hành) ngay trong nội dung câu mở đầu Phần I; các câu hỏi bám sát đặc trưng thể loại, kiến thức Tiếng Việt và yêu cầu cần đạt môn ${template.subject} lớp ${template.grade} GDPT 2018.
4. Trong trường "solution" của mỗi câu, trình bày Đáp án và Hướng dẫn chấm chi tiết theo đúng biểu điểm.`
    : `Bạn là Chuyên gia ra đề kiểm tra Toán học GDPT 2018 của ${template.departmentHeader}.
QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm giải thích ngoài JSON).
2. MỌI công thức, ký hiệu toán học, biến số (x, y, m, a, b, n, ...) BẮT BUỘC bọc trong cặp dấu $...$ (inline) và dùng cú pháp LaTeX chuẩn (\\frac thay cho \\dfrac, \\sin, \\cos, \\sqrt{}, \\le, \\ge, \\in, \\Leftrightarrow). Trong JSON chuỗi LaTeX nhớ escape dấu gạch chéo ngược thành \\\\ (ví dụ: "$\\\\frac{1}{2}$").
3. Mọi câu hỏi phải chính xác 100% về mặt Toán học, đáp án kiểm chứng chặt chẽ, lời giải chi tiết mạch lạc theo đúng chương trình Toán ${template.grade} GDPT 2018.
4. KHÔNG tạo câu hỏi yêu cầu "xem hình vẽ bên dưới" nếu không mô tả đầy đủ bằng bảng biến thiên Markdown / số liệu tọa độ / hàm số cụ thể để học sinh giải được hoàn toàn tự lập.
5. QUY TẮC BẮT BUỘC KHI VẼ BẢNG BIẾN THIÊN (BBT) CHUẨN SGK TRONG MARKDOWN:
   - Luôn dùng đúng cấu trúc 3 hàng (x, y', y) có ô trống căn thẳng cột, xuống dòng bằng ký tự \\n trong chuỗi JSON (KHÔNG xuống dòng thô trong chuỗi JSON) và TUYỆT ĐỐI CHỈ DÙNG mũi tên ↗ (khi y' > 0) và ↘ (khi y' < 0); CẤM dùng \\to hay \\rightarrow trong hàng y.
   - Dưới -\\infty và +\\infty ở hàng y' luôn để trống (CẤM đặt số 0 dưới -\\infty hay +\\infty). Đặt số 0 đúng dưới các nghiệm của y', đặt đúng ký hiệu || (CẤM dùng \\parallel, \\vert\\vert, \\Vert hay số 0) dưới điểm gián đoạn / tiệm cận đứng ở cả hàng y' lẫn hàng y (ở hàng y ghi hai giới hạn trái - phải cách nhau bởi ||, ví dụ $-\\infty || +\\infty$).
   - Ví dụ mẫu BBT hàm bậc ba chuẩn SGK:
     | $x$ | $-\\infty$ | | $0$ | | $2$ | | $+\\infty$ |
     |---|---|---|---|---|---|---|---|
     | $y'$ | | $+$ | $0$ | $-$ | $0$ | $+$ | |
     | $y$ | $-\\infty$ | ↗ | $3$ | ↘ | $-1$ | ↗ | $+\\infty$ |
   - Đảm bảo 100% nhất quán toán học giữa dấu của y', chiều mũi tên ↗/↘, giá trị cực đại/cực tiểu của y và các phương án trắc nghiệm / lời giải.`;

  const refStyleBlock = template.referenceExamStyle
    ? `\nKHUÔN MẪU CẤU TRÚC TỪNG CÂU (${template.referenceExamStyle.codeTitle}) — BẮT BUỘC BÁM SÁT ĐÚNG DẠNG BÀI TỪNG CÂU:\n${template.referenceExamStyle.sections
        .map((s) => `- ${s.partLabel}: ${s.guidance}`)
        .join("\n")}\n`
    : "";

  const resolvedOptSel = template.optionalSelectionRules
    ? optionalSelection || template.optionalSelectionRules.defaultSelection
    : null;
  const resolvedEssayCount =
    selectedHsgSession
      ? selectedHsgSession.essayCount
      : selectedHsgVariant
      ? selectedHsgVariant.essayCount
      : template.optionalSelectionRules && resolvedOptSel
      ? 1 + resolvedOptSel.star3EssayCount
      : essayPart
      ? essayPart.itemCount
      : 0;

  let optionalSelectionDirective = "";
  if (template.optionalSelectionRules && resolvedOptSel) {
    const rules = template.optionalSelectionRules;
    const labelOf = (list: Array<{ key: string; label: string }>, k: string) =>
      list.find((c) => c.key === k)?.label || k;
    const star1Labels = resolvedOptSel.star1.map((k) => labelOf(rules.star1Chapters, k));
    const star1Excluded = rules.star1Chapters
      .filter((c) => !resolvedOptSel.star1.includes(c.key))
      .map((c) => c.label);
    const star2Label = labelOf(rules.star2Chapters, resolvedOptSel.star2);
    const star3Label = labelOf(rules.star3Chapters, resolvedOptSel.star3);
    const star3Detail =
      resolvedOptSel.star3EssayCount === 1
        ? "ĐÚNG 1 câu Tự luận mức Vận dụng (points = 2.0)"
        : "ĐÚNG 2 câu Tự luận mức Vận dụng (mỗi câu points = 1.0, tổng 2.0 điểm)";

    optionalSelectionDirective = `
- CHỐT PHƯƠNG ÁN LỰA CHỌN 1*, 1**, 1*** ĐÃ ĐƯỢC GIÁO VIÊN CHỌN (BẮT BUỘC TUYỆT ĐỐI — ĐẢM BẢO TỔNG ĐÚNG 10,0 ĐIỂM):
  + [1* — Trả lời ngắn mức Vận dụng (2 câu × 0,5đ = 1,0đ)]: CHỈ ra ở 2 chương: ${star1Labels.join(" VÀ ")} (mỗi chương ĐÚNG 1 câu TLN mức VD). KHÔNG ra câu TLN VD ở ${star1Excluded.join(", ")}. (Kết hợp với 1 câu TLN Hiểu Chương I và 1 câu TLN Hiểu Chương II thành đúng 4 câu Phần III).
  + [1** — Tự luận mức Hiểu (1,0đ)]: CHỈ ra ĐÚNG 1 câu Tự luận mức Hiểu (points = 1.0) thuộc ${star2Label}.
  + [1*** — Tự luận mức Vận dụng (2,0đ)]: CHỈ ra ${star3Detail} thuộc ${star3Label}.
  + Tổng số mục trong mảng "essay" PHẢI LÀ ĐÚNG ${resolvedEssayCount} câu, tổng điểm mảng "essay" = ĐÚNG 3.0 điểm, tổng toàn đề = ĐÚNG 10.0 điểm.`;
  }

  const totalCommandsCount = template.parts.reduce((acc, p) => acc + p.itemCount, 0);
  const targetRealWorldCount = realWorldConfig?.enabled
    ? Math.max(1, Math.round((totalCommandsCount * realWorldConfig.ratioPercent) / 100))
    : 0;
  const realWorldDirective = realWorldConfig?.enabled
    ? `\n- TĂNG CƯỜNG CÂU HỎI THỰC TẾ (TÙY CHỌN GIÁO VIÊN): Thiết kế khoảng ${realWorldConfig.ratioPercent}% số lệnh/câu hỏi toàn đề (xấp xỉ ${targetRealWorldCount}/${totalCommandsCount} lệnh/câu) gắn với bối cảnh thực tiễn đời sống, kinh tế, kỹ thuật, vật lí, tài chính, dân số hoặc bài toán thực tế địa phương. Ưu tiên lồng ghép tự nhiên vào các ý Đúng/Sai, Trả lời ngắn, Thông hiểu/Vận dụng nhưng VẪN TUÂN THỦ 100% cấu trúc số câu, tỉ lệ mức độ nhận thức và đơn vị kiến thức của Ma trận/Đặc tả.`
    : "";
  const difficultyBoostDirective = buildDifficultyBoostDirective(
    template,
    difficultyBoostConfig,
    resolvedEssayCount
  );

  const primarySpecBlock = template.primaryMatrix?.questionSpecs?.length
    ? `\nBẢNG ĐẶC TẢ VỊ TRÍ TỪNG CÂU HỎI BẮT BUỘC (KHỚP ĐÚNG THỨ TỰ CÂU & ĐIỂM SỐ):\n${template.primaryMatrix.questionSpecs
        .map(
          (q) =>
            `- ${q.questionNo} (${q.format} – ${q.level} – ${q.pointsText} | ${q.topic}): ${q.requirement}`
        )
        .join("\n")}\n`
    : "";

  const totalPointsNum = template.totalPoints ?? 10;
  const isHsgMode = template.category === "hsg_thpt" || totalPointsNum >= 20;
  const hsgDirective = isHsgMode
    ? `\n- CHẾ ĐỘ THI HỌC SINH GIỎI THPT (THANG ĐIỂM ${String(totalPointsNum).replace(".", ",")} ĐIỂM — BẮT BUỘC TUYỆT ĐỐI):
  + Tổng thang điểm toàn đề PHẢI BẰNG ĐÚNG ${totalPointsNum.toFixed(1)} điểm (KHÔNG phải 10,0 điểm!).
  + Thời gian làm bài: ${formatTemplateDurationLabel(template)}.
  + Độ khó & phân hóa: Ưu tiên mô hình hóa thực tiễn, tối ưu kinh tế – sản xuất, hình học không gian/Oxyz gắn ứng dụng và câu hỏi phân hóa sâu chuẩn HSG cấp Tỉnh/Thành phố.
  ${template.hasTF ? `+ Quy tắc chấm Đúng – Sai bắt buộc: ${template.tfScoringRule}${template.tfPointsPerQuestion ? ` (${String(template.tfPointsPerQuestion).replace(".", ",")} điểm/câu${template.tfLadderText ? ` | bậc thang: ${template.tfLadderText}` : ""})` : ""}` : ""}
  ${template.splitSessionNote ? `+ PHÂN TÁCH THỜI GIAN HAI PHẦN: ${template.splitSessionNote}` : ""}
  ${template.noCalculatorNote ? `+ QUY ĐỊNH MÁY TÍNH & TÀI LIỆU: ${template.noCalculatorNote} (Ưu tiên bài toán chứng minh, biến đổi đại số – giải tích, tổ hợp, hình học thuần túy không phụ thuộc máy tính cầm tay.)` : ""}
  ${selectedHsgSession ? `+ NGÀY / VÒNG THI GIÁO VIÊN ĐÃ CHỌN: ${selectedHsgSession.promptNote}` : ""}
  ${selectedHsgVariant ? `+ PHƯƠNG ÁN MA TRẬN GIÁO VIÊN ĐÃ CHỌN: ${selectedHsgVariant.promptNote}` : ""}`
    : "";

  const isTs10Mode = template.category === "ts10";
  const ts10Directive = isTs10Mode
    ? template.subject === "Toán"
      ? `\n- CHẾ ĐỘ TUYỂN SINH VÀO LỚP 10 TP. HỒ CHÍ MINH (NĂM HỌC 2027–2028 — CV 14084/SGDĐT-QLCL):
  + BẮT BUỘC XUẤT ĐÚNG 07 Bài lớn / 14 ý Tự luận 100% (mảng mc, tf, sa ĐỂ RỖNG []), tổng điểm CHÍNH XÁC = 10,0 điểm:
    Bài 1a (1,0đ, NB), Bài 1b (0,5đ, TH), Bài 2a (0,5đ, TH), Bài 2b (0,5đ, VD), Bài 3a (0,5đ, NB), Bài 3b (0,5đ, TH),
    Bài 4a (0,5đ, TH), Bài 4b (1,0đ, TH), Bài 5a (0,5đ, NB), Bài 5b (0,5đ, VD), Bài 6 (1,0đ, VD), Bài 7a (1,0đ, NB), Bài 7b (1,0đ, TH), Bài 7c (1,0đ, VD).
  + BẮT BUỘC ĐẠT ĐÚNG TỈ TRỌNG 35% BÀI TOÁN MÔ HÌNH HÓA THỰC TẾ (Bài 4: 1,5đ + Bài 5: 1,0đ + Bài 6: 1,0đ = 3,5đ/10,0đ), tất cả đặt trong bối cảnh đời sống thực tế hợp lý, số liệu đẹp, đáp số kiểm chứng chính xác 100%.
  + Đảm bảo tỉ lệ cấp độ tư duy: 30% NB (4 ý) – 40% TH (6 ý) – 30% VD (4 ý); năng lực: TD 30% (7a–c) – GQ 35% – MH 35%.`
      : `\n- CHẾ ĐỘ TUYỂN SINH VÀO LỚP 10 TP. HỒ CHÍ MINH (NĂM HỌC 2027–2028 — CV 14084/SGDĐT-QLCL):
  + Tuân thủ chính xác tuyệt đối số lượng câu hỏi, thang điểm 10,0đ và tỉ lệ cấp độ tư duy 20% NB – 40% TH – 40% VD theo cấu trúc Sở GD&ĐT TP. Hồ Chí Minh.`
    : "";

  const prompt = `Hãy soạn trọn vẹn 01 ĐỀ KIỂM TRA GỐC + ĐÁP ÁN + LỜI GIẢI CHI TIẾT chuẩn 100% theo mẫu:
- Đơn vị: ${template.departmentHeader}
- Kì kiểm tra: ${template.examTitle} (${template.schoolYear}, ${formatTemplateDurationLabel(template)}, thang điểm ${String(totalPointsNum).replace(".", ",")} điểm)
- Căn cứ: ${template.legalBasis}
- Cơ cấu bắt buộc:
  + Phần MC (NLC): ĐÚNG ${mcPart?.questionCount ?? 0} câu (${mcPart?.breakdownText ?? "0"}).
  + Phần TF (Đúng/Sai): ĐÚNG ${tfPart?.questionCount ?? 0} câu (${tfPart?.itemCount ?? 0} lệnh a, b, c, d; ${tfPart?.breakdownText ?? "0"}).
  + Phần SA (Trả lời ngắn): ĐÚNG ${saPart?.questionCount ?? 0} câu (${saPart?.breakdownText ?? "0"}).
  + Phần Essay (Tự luận): ĐÚNG ${resolvedEssayCount} mục tự luận (${selectedHsgSession ? selectedHsgSession.essayPointsText : selectedHsgVariant ? selectedHsgVariant.essayBreakdown : essayPart?.breakdownText ?? "0"}).

RÀNG BUỘC CỨNG CỦA SỞ GD&ĐT:
${template.promptConstraints.map((c, i) => `${i + 1}. ${c}`).join("\n")}
${template.saMaxChars ? `- QUAN TRỌNG: Đáp án mỗi câu Trả lời ngắn (trường "answer") chỉ được tối đa ${template.saMaxChars} kí tự (tính cả dấu âm và dấu phẩy thập phân, ví dụ "12", "-2,5", "0,75").` : ""}${hsgDirective}${ts10Directive}${optionalSelectionDirective}${realWorldDirective}${difficultyBoostDirective}
${teacherCustomNote.trim() ? `- GHI CHÚ BỔ SUNG CỦA GIÁO VIÊN: ${teacherCustomNote.trim()}` : ""}
${refStyleBlock}${fiveCompBlock}${primarySpecBlock}
BẢNG ĐẶC TẢ CHI TIẾT TỪNG MÃ CÂU / LỆNH HỎI:
${unitLines}

ĐỊNH DẠNG JSON ĐẦU RA BẮT BUỘC:
{
  "mc": [
    {
      "codeLabel": "C1",
      "level": "NB",
      "competencyCode": "${template.hasCompetencyCodes ? "TD1.3" : ""}",
      "unitTitle": "Tên đơn vị kiến thức",
      "stem": "Nội dung câu hỏi (bọc công thức trong $...$)",
      "options": ["Phương án A (không ghi chữ A.)", "Phương án B", "Phương án C", "Phương án D"],
      "correctIndex": 0,
      "solution": "Lời giải chi tiết và giải thích chọn đáp án."
    }
  ],
  "tf": [
    {
      "codeLabel": "Câu 1",
      "unitTitle": "Tên đơn vị kiến thức",
      "stem": "Đoạn dẫn chung cho 4 ý a, b, c, d",
      "statements": [
        { "key": "a", "level": "NB", "competencyCode": "", "text": "Phát biểu a", "isTrue": true, "solution": "Giải thích ý a" },
        { "key": "b", "level": "NB", "competencyCode": "", "text": "Phát biểu b", "isTrue": false, "solution": "Giải thích ý b" },
        { "key": "c", "level": "TH", "competencyCode": "", "text": "Phát biểu c", "isTrue": true, "solution": "Giải thích ý c" },
        { "key": "d", "level": "VD", "competencyCode": "", "text": "Phát biểu d", "isTrue": false, "solution": "Giải thích ý d" }
      ]
    }
  ],
  "sa": [
    {
      "codeLabel": "C1",
      "level": "TH",
      "competencyCode": "",
      "unitTitle": "Tên đơn vị kiến thức",
      "stem": "Nội dung câu trả lời ngắn",
      "answer": "12",
      "solution": "Lời giải chi tiết ra đúng số 12."
    }
  ],
  "essay": [
    {
      "codeLabel": "TL1",
      "level": "TH",
      "points": 0.5,
      "unitTitle": "Tên đơn vị kiến thức",
      "stem": "Nội dung đề bài tự luận",
      "solution": "Lời giải tự luận trình bày theo từng bước kèm thang điểm."
    }
  ]
}`;

  return { systemInstruction, prompt };
}

// ============================================================================
// WORD (.DOCX) HTML BUILDERS (For exportHtmlToWord — preserves rowSpan/colSpan,
// native page breaks, OMML/MathType formulas, and exact Department headers)
// ============================================================================

function buildMatrixTableHtml(template: ProvincialExamTemplate): string {
  const chapters = groupUnitsByChapter(template.units);

  const summaryBannerHtml = `
    <div style="margin-bottom: 10px; font-family: 'Times New Roman', serif; font-size: 12pt;">
      <p style="margin: 2px 0;"><strong>Cơ cấu đề:</strong> ${escapeHtml(template.totalQuestionsText)} | <strong>Tỉ lệ mức độ:</strong> ${escapeHtml(template.levelRatioText)}</p>
      <p style="margin: 2px 0;"><strong>Quy tắc chấm điểm:</strong> ${escapeHtml(template.scoringSummaryNote)}</p>
    </div>
  `;

  // Special Primary School Matrix HTML (Thông tư 27/2020 & Thông tư 89/2026 — Mức 1, Mức 2, Mức 3 chia TN/TL + Số câu & Số điểm)
  if (template.primaryMatrix) {
    const pm = template.primaryMatrix;
    const mt = pm.mainTable;
    const cell = (v?: string, bold = false) =>
      `<td style="border:1px solid #000; padding:4px; text-align:center; ${bold ? "font-weight:bold;" : ""}">${escapeHtml(v || "0")}</td>`;

    let rowsHtml = "";
    mt.rows.forEach((r) => {
      if (r.topicGroup) {
        rowsHtml += `<tr style="background:#e0e7ff;"><td colspan="11" style="border:1px solid #000; padding:5px 8px; font-weight:bold; color:#1e1b4b;">${escapeHtml(r.topicGroup)}</td></tr>`;
      }
      rowsHtml += `
        <tr>
          <td rowspan="2" style="border:1px solid #000; padding:5px; font-weight:bold; vertical-align:middle;">${escapeHtml(r.unitTitle)}</td>
          <td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold; background:#f8fafc;">Số câu</td>
          ${cell(r.countM1.tn)}${cell(r.countM1.tl)}
          ${cell(r.countM2.tn)}${cell(r.countM2.tl)}
          ${cell(r.countM3.tn)}${cell(r.countM3.tl)}
          ${cell(r.countTotal.tn, true)}${cell(r.countTotal.tl, true)}
          <td rowspan="2" style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold; vertical-align:middle; background:#f8fafc;">${escapeHtml(r.rowTotalPointsText)}${r.rowTotalPercentText ? `<br/><span style="font-weight:normal;">(${escapeHtml(r.rowTotalPercentText)})</span>` : ""}</td>
        </tr>
        <tr>
          <td style="border:1px solid #000; padding:4px; text-align:center; font-style:italic; background:#fffbeb;">Số điểm</td>
          ${cell(r.pointsM1.tn)}${cell(r.pointsM1.tl)}
          ${cell(r.pointsM2.tn)}${cell(r.pointsM2.tl)}
          ${cell(r.pointsM3.tn)}${cell(r.pointsM3.tl)}
          ${cell(r.pointsTotal.tn, true)}${cell(r.pointsTotal.tl, true)}
        </tr>
      `;
    });

    const footerHtml = `
      <tr style="background:#eef2ff; font-weight:bold;">
        <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng số câu</td>
        ${cell(mt.footerCounts.m1.tn, true)}${cell(mt.footerCounts.m1.tl, true)}
        ${cell(mt.footerCounts.m2.tn, true)}${cell(mt.footerCounts.m2.tl, true)}
        ${cell(mt.footerCounts.m3.tn, true)}${cell(mt.footerCounts.m3.tl, true)}
        ${cell(mt.footerCounts.total.tn, true)}${cell(mt.footerCounts.total.tl, true)}
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(mt.footerCounts.totalQuestionsText)}</td>
      </tr>
      <tr style="background:#fef3c7; font-weight:bold;">
        <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng số điểm</td>
        ${cell(mt.footerPoints.m1.tn, true)}${cell(mt.footerPoints.m1.tl, true)}
        ${cell(mt.footerPoints.m2.tn, true)}${cell(mt.footerPoints.m2.tl, true)}
        ${cell(mt.footerPoints.m3.tn, true)}${cell(mt.footerPoints.m3.tl, true)}
        ${cell(mt.footerPoints.total.tn, true)}${cell(mt.footerPoints.total.tl, true)}
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(mt.footerPoints.totalPointsText)}</td>
      </tr>
      <tr style="background:#ecfdf5; font-weight:bold;">
        <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tỉ lệ % theo mức độ</td>
        <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Mức 1: ${escapeHtml(mt.footerPercents.m1Text)}</td>
        <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Mức 2: ${escapeHtml(mt.footerPercents.m2Text)}</td>
        <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Mức 3: ${escapeHtml(mt.footerPercents.m3Text)}</td>
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Tổng: ${escapeHtml(mt.footerPercents.totalText)}</td>
      </tr>
    `;

    const writingHtml = pm.writingTable
      ? `
        <h4 style="margin-top:14px; margin-bottom:4px; font-family:'Times New Roman',serif;">${escapeHtml(pm.writingTable.title)}</h4>
        ${pm.writingTable.subtitle ? `<p style="margin:0 0 6px 0; font-style:italic; font-family:'Times New Roman',serif; font-size:10.5pt;">${escapeHtml(pm.writingTable.subtitle)}</p>` : ""}
        <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #000; padding:5px; text-align:left; width:45%;">Nội dung đánh giá</th>
              <th style="border:1px solid #000; padding:5px; text-align:center; width:15%;">Số câu</th>
              <th style="border:1px solid #000; padding:5px; text-align:center; width:15%;">Số điểm</th>
              <th style="border:1px solid #000; padding:5px; text-align:left; width:25%;">Phạm vi &amp; yêu cầu</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="border:1px solid #000; padding:6px; font-weight:bold;">${escapeHtml(pm.writingTable.taskTitle)}</td>
              <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold;">${escapeHtml(pm.writingTable.questionCountText)}</td>
              <td style="border:1px solid #000; padding:6px; text-align:center; font-weight:bold;">${escapeHtml(pm.writingTable.pointsText)}</td>
              <td style="border:1px solid #000; padding:6px;">${escapeHtml(pm.writingTable.scopeNote)}</td>
            </tr>
          </tbody>
        </table>
        ${pm.writingTable.readingAloudNote ? `<div style="margin-top:8px; padding:8px 10px; border:1px solid #000; background:#fffbeb; font-family:'Times New Roman',serif; font-size:10.5pt;"><strong>Lưu ý tổng hợp:</strong> ${escapeHtml(pm.writingTable.readingAloudNote)}</div>` : ""}
      `
      : "";

    const primaryNotesHtml = template.selectionNotes
      ? `
        <div style="margin-top:10px; padding:8px 12px; border:1px solid #000; background:#f8fafc; font-family:'Times New Roman',serif; font-size:10.5pt;">
          <p style="margin:0 0 6px 0; font-weight:bold; text-transform:uppercase;">${escapeHtml(template.selectionNotes.title)}</p>
          ${template.selectionNotes.items
            .map((it) => `<p style="margin:3px 0;"><strong>${escapeHtml(it.symbol)}:</strong> ${escapeHtml(it.rule)}</p>`)
            .join("")}
        </div>
      `
      : "";

    return `
      <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
        <p style="margin:0; font-weight:bold;">${escapeHtml(template.departmentHeader)}</p>
        <h2 style="margin:6px 0 2px 0; font-size:14pt;">${escapeHtml(mt.title)}</h2>
        <p style="margin:0; font-style:italic;">${escapeHtml(template.schoolYear)} – Thời gian làm bài: ${escapeHtml(formatTemplateDurationLabel(template))}</p>
        <p style="margin:2px 0 0 0; font-size:10.5pt;"><em>(${escapeHtml(pm.legalBasisBadge)})</em></p>
      </div>
      ${summaryBannerHtml}
      <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:left;">Mạch kiến thức, kĩ năng</th>
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center; width:10%;">Số câu / Số điểm</th>
            <th colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Mức 1</th>
            <th colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Mức 2</th>
            <th colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Mức 3</th>
            <th colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng</th>
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center; width:11%;">Tổng điểm</th>
          </tr>
          <tr style="background:#f8fafc;">
            <th style="border:1px solid #000; padding:4px; text-align:center;">TN</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TL</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TN</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TL</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TN</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TL</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TN</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">TL</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}${footerHtml}</tbody>
      </table>
      ${writingHtml}
      ${primaryNotesHtml}
    `;
  }

  // Special 3-Competency Grouped Matrix HTML (Mẫu 16 - Sở GD&ĐT tỉnh Lạng Sơn)
  if (template.competencyMatrix?.enabled) {
    const cm = template.competencyMatrix;
    const tdCell = (val?: string) =>
      `<td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(val || "")}</td>`;
    let bodyRows = "";
    chapters.forEach((ch, cIdx) => {
      ch.units.forEach((u, uIdx) => {
        const cc = u.competencyCells || {};
        bodyRows += `<tr>`;
        if (uIdx === 0) {
          bodyRows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${cIdx + 1}</td>`;
          bodyRows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:5px; font-weight:bold;">${escapeHtml(ch.chapterTitle)}</td>`;
        }
        bodyRows += `<td style="border:1px solid #000; padding:5px;">${escapeHtml(u.unitTitle)}${u.competencyNote ? `<br/><em>(${escapeHtml(u.competencyNote)})</em>` : ""}</td>`;
        bodyRows += tdCell(cc.td?.nb) + tdCell(cc.td?.th) + tdCell(cc.td?.vd);
        bodyRows += tdCell(cc.gq?.nb) + tdCell(cc.gq?.th) + tdCell(cc.gq?.vd);
        bodyRows += tdCell(cc.mh?.nb) + tdCell(cc.mh?.th) + tdCell(cc.mh?.vd);
        bodyRows += `<td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(cc.commandsText || "")}${u.pointsText ? `<br/>${escapeHtml(u.pointsText)}` : ""}<br/>(${escapeHtml(u.percentText)})</td>`;
        bodyRows += `</tr>`;
      });
    });

    const pointTotalsRowHtml = cm.footerPointTotals
      ? `
      <tr style="background:#f8fafc; font-weight:bold;">
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Tổng số điểm</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.td.nb || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.td.th || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.td.vd || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.gq.nb || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.gq.th || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.gq.vd || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.mh.nb || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.mh.th || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.mh.vd || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerPointTotals.totalText)}</td>
      </tr>
    `
      : "";

    const footerRowsHtml = `
      <tr style="background:#f1f5f9; font-weight:bold;">
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Tổng số lệnh</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.td.nb || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.td.th || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.td.vd || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.gq.nb || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.gq.th || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.gq.vd || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.mh.nb || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.mh.th || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.mh.vd || "—")}</td>
        <td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(cm.footerCommandTotals.totalText)}</td>
      </tr>
      ${pointTotalsRowHtml}
      <tr style="background:#eef2ff; font-weight:bold;">
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Tổng theo Năng lực (TD / GQ / MH)</td>
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">TD: ${escapeHtml(cm.footerCompetencySummary.tdText)}</td>
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">GQ: ${escapeHtml(cm.footerCompetencySummary.gqText)}</td>
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">MH: ${escapeHtml(cm.footerCompetencySummary.mhText)}</td>
        <td style="border:1px solid #000; padding:5px; text-align:center;">${escapeHtml(cm.footerCompetencySummary.totalText)}</td>
      </tr>
      <tr style="background:#ecfdf5; font-weight:bold;">
        <td colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">${escapeHtml(cm.footerLevelRowLabel || "Tổng theo cấp độ tư duy (40–40–20)")}</td>
        <td colspan="10" style="border:1px solid #000; padding:5px; text-align:center;">${escapeHtml(cm.footerLevelSummaryText)}</td>
      </tr>
    `;

    const notesHtml = cm.specialNotes.length
      ? `<div style="margin-top:10px; padding:8px 10px; border:1px solid #000; font-family:'Times New Roman',serif; font-size:11pt;">
           <p style="margin:0 0 4px 0; font-weight:bold;">GHI CHÚ ĐẶC THÙ (${escapeHtml(template.departmentHeader)}):</p>
           ${cm.specialNotes.map((n) => `<p style="margin:2px 0;">• ${escapeHtml(n)}</p>`).join("")}
         </div>`
      : "";

    return `
      <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
        <p style="margin:0; font-weight:bold;">${escapeHtml(template.departmentHeader)}</p>
        <h2 style="margin:6px 0 2px 0; font-size:14pt;">MA TRẬN ĐỀ ${escapeHtml(template.examTitle)}</h2>
        <p style="margin:0; font-style:italic;">${escapeHtml(template.schoolYear)} – Thời gian làm bài: ${escapeHtml(formatTemplateDurationLabel(template))}</p>
      </div>
      ${summaryBannerHtml}
      <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10pt;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">TT</th>
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Chủ đề / Chương</th>
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Nội dung / Đơn vị kiến thức</th>
            <th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Tư duy &amp; Lập luận (TD)</th>
            <th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Giải quyết vấn đề (GQ)</th>
            <th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Mô hình hóa Toán học (MH)</th>
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng lệnh / Điểm (%)</th>
          </tr>
          <tr style="background:#f8fafc;">
            <th style="border:1px solid #000; padding:4px; text-align:center;">Biết</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">Hiểu</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">VD</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">Biết</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">Hiểu</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">VD</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">Biết</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">Hiểu</th>
            <th style="border:1px solid #000; padding:4px; text-align:center;">VD</th>
          </tr>
        </thead>
        <tbody>${bodyRows}${footerRowsHtml}</tbody>
      </table>
      ${notesHtml}
    `;
  }

  const lvlSpan = template.hasFourLevels ? 4 : 3;
  const hasMC = template.hasMC !== false;
  const totalMatrixCols =
    3 +
    (hasMC ? lvlSpan : 0) +
    (template.hasTF ? lvlSpan : 0) +
    (template.hasSA ? lvlSpan : 0) +
    (template.hasEssay ? lvlSpan : 0) +
    1;

  let headerRow1 = `
    <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">TT</th>
    <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Chương / Chủ đề</th>
    <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Nội dung / Đơn vị kiến thức</th>
  `;
  if (hasMC) {
    headerRow1 += `<th colspan="${lvlSpan}" style="border:1px solid #000; padding:5px; text-align:center;">TNKQ (NLC)</th>`;
  }
  if (template.hasTF) {
    headerRow1 += `<th colspan="${lvlSpan}" style="border:1px solid #000; padding:5px; text-align:center;">Đúng – Sai</th>`;
  }
  if (template.hasSA) {
    headerRow1 += `<th colspan="${lvlSpan}" style="border:1px solid #000; padding:5px; text-align:center;">Trả lời ngắn</th>`;
  }
  if (template.hasEssay) {
    headerRow1 += `<th colspan="${lvlSpan}" style="border:1px solid #000; padding:5px; text-align:center;">Tự luận</th>`;
  }
  headerRow1 += `<th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng % điểm</th>`;

  const subCols = template.hasFourLevels
    ? `<th style="border:1px solid #000; padding:4px; text-align:center;">NB</th><th style="border:1px solid #000; padding:4px; text-align:center;">TH</th><th style="border:1px solid #000; padding:4px; text-align:center;">VD</th><th style="border:1px solid #000; padding:4px; text-align:center;">VDC</th>`
    : `<th style="border:1px solid #000; padding:4px; text-align:center;">NB</th><th style="border:1px solid #000; padding:4px; text-align:center;">TH</th><th style="border:1px solid #000; padding:4px; text-align:center;">VD</th>`;
  const headerRow2 =
    (hasMC ? subCols : "") +
    (template.hasTF ? subCols : "") +
    (template.hasSA ? subCols : "") +
    (template.hasEssay ? subCols : "");

  let bodyRows = "";
  chapters.forEach((ch, cIdx) => {
    const chStageHeader = ch.units[0]?.stageHeader;
    if (chStageHeader) {
      bodyRows += `<tr style="background:#e0e7ff;"><td colspan="${totalMatrixCols}" style="border:1px solid #000; padding:6px 8px; font-weight:bold; text-transform:uppercase; color:#1e1b4b;">${escapeHtml(chStageHeader)}</td></tr>`;
    }
    ch.units.forEach((u, uIdx) => {
      const td = (val?: string, isBold = false, rowSpan?: number, mergeBg = "#faf5ff") => {
        const rsAttr = rowSpan && rowSpan > 1 ? ` rowspan="${rowSpan}"` : "";
        const vaStyle = rowSpan && rowSpan > 1 ? `vertical-align:middle; background:${mergeBg};` : "";
        return `<td${rsAttr} style="border:1px solid #000; padding:4px; text-align:center; ${vaStyle} ${isBold ? "font-weight:bold;" : ""}">${escapeHtml(val || "")}</td>`;
      };
      const cells4 = (
        spec: { nb?: string; th?: string; vd?: string; vdc?: string },
        isBold = false,
        rowSpan?: number,
        mergeBg = "#faf5ff"
      ) =>
        td(spec.nb, isBold, rowSpan, mergeBg) +
        td(spec.th, isBold, rowSpan, mergeBg) +
        td(spec.vd, isBold, rowSpan, mergeBg) +
        (template.hasFourLevels ? td(spec.vdc, isBold, rowSpan, mergeBg) : "");
      bodyRows += `<tr>`;
      if (uIdx === 0) {
        bodyRows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${cIdx + 1}</td>`;
        bodyRows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:5px; font-weight:bold;">${escapeHtml(ch.chapterTitle)}</td>`;
      }
      bodyRows += `<td style="border:1px solid #000; padding:5px;">${escapeHtml(u.unitTitle)}${u.competencyNote ? `<br/><em>(${escapeHtml(u.competencyNote)})</em>` : ""}</td>`;
      if (hasMC) bodyRows += cells4(u.mc);
      if (template.hasTF && !u.tfMergedSkip) bodyRows += cells4(u.tf, false, u.tfRowSpan, "#faf5ff");
      if (template.hasSA && !u.saMergedSkip) bodyRows += cells4(u.sa, false, u.saRowSpan, "#fffbeb");
      if (template.hasEssay && !u.essayMergedSkip)
        bodyRows += cells4(u.essay, Boolean(u.boldEssay), u.essayRowSpan, "#ecfdf5");
      if (!u.percentMergedSkip) {
        const pctRsAttr = u.percentRowSpan && u.percentRowSpan > 1 ? ` rowspan="${u.percentRowSpan}"` : "";
        const pctVaStyle = u.percentRowSpan && u.percentRowSpan > 1 ? "vertical-align:middle;" : "";
        bodyRows += `<td${pctRsAttr} style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold; ${pctVaStyle}">${escapeHtml(u.percentText)}${u.pointsText ? `<br/>(${escapeHtml(u.pointsText)})` : ""}</td>`;
      }
      bodyRows += `</tr>`;
    });
  });

  let fiveCompHtml = "";
  if (template.fiveCompetencyMatrix) {
    const fc = template.fiveCompetencyMatrix;
    const cTd = (v?: string) =>
      `<td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(v || "")}</td>`;
    const fcRows = fc.rows
      .map(
        (r) => `
      <tr>
        <td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${r.order}</td>
        <td style="border:1px solid #000; padding:5px; font-weight:bold;">${escapeHtml(r.competencyName)}</td>
        ${cTd(r.p1.nb)}${cTd(r.p1.th)}${cTd(r.p1.vd)}
        ${cTd(r.p2.nb)}${cTd(r.p2.th)}${cTd(r.p2.vd)}
        ${cTd(r.p3.nb)}${cTd(r.p3.th)}${cTd(r.p3.vd)}
        ${cTd(r.p4.nb)}${cTd(r.p4.th)}${cTd(r.p4.vd)}
        <td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${r.totalCommands}</td>
      </tr>
    `
      )
      .join("");
    fiveCompHtml = `
      <h4 style="margin-top:12px; margin-bottom:6px; font-family:'Times New Roman',serif;">${escapeHtml(fc.title)}</h4>
      <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10pt;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th rowspan="2" style="border:1px solid #000; padding:4px; text-align:center;">TT</th>
            <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Năng lực Toán học</th>
            <th colspan="3" style="border:1px solid #000; padding:4px; text-align:center;">Phần 1 (NLC)</th>
            <th colspan="3" style="border:1px solid #000; padding:4px; text-align:center;">Phần 2 (Đúng/Sai)</th>
            <th colspan="3" style="border:1px solid #000; padding:4px; text-align:center;">Phần 3 (TLN)</th>
            <th colspan="3" style="border:1px solid #000; padding:4px; text-align:center;">Phần 4 (Tự luận)</th>
            <th rowspan="2" style="border:1px solid #000; padding:4px; text-align:center;">Tổng lệnh</th>
          </tr>
          <tr style="background:#f8fafc;">
            <th style="border:1px solid #000; padding:3px;">NB</th><th style="border:1px solid #000; padding:3px;">TH</th><th style="border:1px solid #000; padding:3px;">VD</th>
            <th style="border:1px solid #000; padding:3px;">NB</th><th style="border:1px solid #000; padding:3px;">TH</th><th style="border:1px solid #000; padding:3px;">VD</th>
            <th style="border:1px solid #000; padding:3px;">NB</th><th style="border:1px solid #000; padding:3px;">TH</th><th style="border:1px solid #000; padding:3px;">VD</th>
            <th style="border:1px solid #000; padding:3px;">NB</th><th style="border:1px solid #000; padding:3px;">TH</th><th style="border:1px solid #000; padding:3px;">VD</th>
          </tr>
        </thead>
        <tbody>
          ${fcRows}
          <tr style="background:#eef2ff; font-weight:bold;">
            <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng số lệnh theo phần &amp; cấp độ</td>
            ${cTd(fc.totals.p1.nb)}${cTd(fc.totals.p1.th)}${cTd(fc.totals.p1.vd)}
            ${cTd(fc.totals.p2.nb)}${cTd(fc.totals.p2.th)}${cTd(fc.totals.p2.vd)}
            ${cTd(fc.totals.p3.nb)}${cTd(fc.totals.p3.th)}${cTd(fc.totals.p3.vd)}
            ${cTd(fc.totals.p4.nb)}${cTd(fc.totals.p4.th)}${cTd(fc.totals.p4.vd)}
            <td style="border:1px solid #000; padding:4px; text-align:center;">${fc.totals.totalCommands}</td>
          </tr>
          <tr style="background:#ecfdf5; font-weight:bold;">
            <td colspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng theo 3 cấp độ (NB–TH–VD)</td>
            <td colspan="13" style="border:1px solid #000; padding:5px; text-align:center;">${escapeHtml(fc.totals.levelSummaryText)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  let subTableHtml = "";
  if (template.summarySubTable && template.summarySubTable.length > 0) {
    subTableHtml = `
      <h4 style="margin-top:12px; margin-bottom:6px; font-family:'Times New Roman',serif;">BẢNG TỔNG HỢP PHÂN BỔ MỨC ĐỘ ĐÁNH GIÁ</h4>
      <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:11pt;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="border:1px solid #000; padding:5px;">Mức độ</th>
            <th style="border:1px solid #000; padding:5px;">Chi tiết số lượng câu / lệnh hỏi</th>
            <th style="border:1px solid #000; padding:5px;">Tổng điểm</th>
            <th style="border:1px solid #000; padding:5px;">Tỉ lệ %</th>
          </tr>
        </thead>
        <tbody>
          ${template.summarySubTable
            .map(
              (r) => `
            <tr>
              <td style="border:1px solid #000; padding:5px; font-weight:bold;">${escapeHtml(r.levelLabel)}</td>
              <td style="border:1px solid #000; padding:5px;">${escapeHtml(r.detailText)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${escapeHtml(r.pointsText)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${escapeHtml(r.percentText)}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `;
  }

  const selectionNotesHtml = template.selectionNotes
    ? `
      <div style="margin-top:10px; padding:8px 12px; border:1px solid #000; background:#fffbeb; font-family:'Times New Roman',serif; font-size:10.5pt;">
        <p style="margin:0 0 6px 0; font-weight:bold; text-transform:uppercase;">${escapeHtml(template.selectionNotes.title)}</p>
        ${template.selectionNotes.items
          .map(
            (it) =>
              `<p style="margin:3px 0;"><strong>(${escapeHtml(it.symbol)}):</strong> ${escapeHtml(it.rule)}</p>`
          )
          .join("")}
      </div>
    `
    : "";

  return `
    <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
      <p style="margin:0; font-weight:bold;">${escapeHtml(template.departmentHeader)}</p>
      <h2 style="margin:6px 0 2px 0; font-size:14pt;">MA TRẬN ĐỀ ${escapeHtml(template.examTitle)}</h2>
      <p style="margin:0; font-style:italic;">${escapeHtml(template.schoolYear)} – Thời gian làm bài: ${escapeHtml(formatTemplateDurationLabel(template))}</p>
    </div>
    ${summaryBannerHtml}
    <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt;">
      <thead>
        <tr style="background:#f1f5f9;">${headerRow1}</tr>
        <tr style="background:#f8fafc;">${headerRow2}</tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    </table>
    ${selectionNotesHtml}
    ${fiveCompHtml}
    ${subTableHtml}
  `;
}

function buildSpecTableHtml(template: ProvincialExamTemplate): string {
  const chapters = groupUnitsByChapter(template.units);
  let rows = "";
  chapters.forEach((ch, cIdx) => {
    ch.units.forEach((u, uIdx) => {
      const yccdParts: string[] = [];
      if (u.specNB) yccdParts.push(`<strong>Nhận biết:</strong> ${u.specNB}`);
      if (u.specTH) yccdParts.push(`<strong>Thông hiểu:</strong> ${u.specTH}`);
      if (u.specVD) yccdParts.push(`<strong>Vận dụng:</strong> ${u.specVD}`);
      if (u.specVDC) yccdParts.push(`<strong>Vận dụng cao:</strong> ${u.specVDC}`);

      const distParts: string[] = [];
      const addDist = (
        label: string,
        spec: { nb?: string; th?: string; vd?: string; vdc?: string },
        bold = false
      ) => {
        const items = [
          spec.nb ? `NB: ${spec.nb}` : "",
          spec.th ? `TH: ${spec.th}` : "",
          spec.vd ? `VD: ${spec.vd}` : "",
          spec.vdc ? `VDC: ${spec.vdc}` : "",
        ].filter(Boolean);
        if (items.length > 0) {
          const text = `${label}: ${items.join(" | ")}`;
          distParts.push(bold ? `<strong>${escapeHtml(text)}</strong>` : escapeHtml(text));
        }
      };
      addDist("NLC", u.mc);
      if (template.hasTF) {
        if (u.tfMergedSkip) {
          distParts.push(
            template.optionalSelectionRules
              ? `<em>Đ/S: Phân bổ chung của Chương (1 câu = 4 ý)</em>`
              : `<em>Đ/S: Gộp ô chung Nội dung 1 (3 câu = 12 ý)</em>`
          );
        } else {
          const tfLbl =
            u.tfRowSpan && u.tfRowSpan > 1
              ? template.optionalSelectionRules
                ? "Đ/S (Chung Chương)"
                : "Đ/S (Gộp ND1+ND2)"
              : "Đ/S";
          addDist(tfLbl, u.tf);
        }
      }
      if (template.hasSA) {
        if (!u.saMergedSkip) {
          addDist(u.saRowSpan && u.saRowSpan > 1 ? "TLN (Chung Chương)" : "TLN", u.sa);
        }
      }
      if (template.hasEssay) {
        if (!u.essayMergedSkip) {
          addDist(
            u.essayRowSpan && u.essayRowSpan > 1 ? "TL (Chung Chương)" : "TL",
            u.essay,
            Boolean(u.boldEssay)
          );
        }
      }
      if (u.competencyCells) {
        addDist("NL-TD", u.competencyCells.td || {});
        addDist("NL-GQ", u.competencyCells.gq || {});
        addDist("NL-MH", u.competencyCells.mh || {});
      }

      if (uIdx === 0 && u.stageHeader) {
        rows += `<tr style="background:#e0e7ff;"><td colspan="5" style="border:1px solid #000; padding:6px 8px; font-weight:bold; text-transform:uppercase; color:#1e1b4b;">${escapeHtml(u.stageHeader)}</td></tr>`;
      }
      rows += `<tr>`;
      if (uIdx === 0) {
        rows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${cIdx + 1}</td>`;
        rows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:5px; font-weight:bold;">${escapeHtml(ch.chapterTitle)}</td>`;
      }
      rows += `<td style="border:1px solid #000; padding:5px;"><strong>${escapeHtml(u.unitTitle)}</strong> (${escapeHtml(u.percentText)})</td>`;
      rows += `<td style="border:1px solid #000; padding:5px;">${yccdParts.join("<br/>") || "—"}</td>`;
      rows += `<td style="border:1px solid #000; padding:5px;">${distParts.join("<br/>") || "0"}</td>`;
      rows += `</tr>`;
    });
  });

  const refHtml = template.referenceExamStyle
    ? `
      <div style="margin-top:12px; padding:8px 10px; border:1px solid #000; font-family:'Times New Roman',serif; font-size:10.5pt;">
        <p style="margin:0 0 4px 0; font-weight:bold;">KHUÔN MẪU CẤU TRÚC CÂU HỎI (${escapeHtml(template.referenceExamStyle.codeTitle)}):</p>
        ${template.referenceExamStyle.sections
          .map(
            (s) =>
              `<p style="margin:3px 0;"><strong>${escapeHtml(s.partLabel)}:</strong> ${s.guidance}</p>`
          )
          .join("")}
      </div>
    `
    : "";

  const primaryQuestionSpecsHtml = template.primaryMatrix?.questionSpecs?.length
    ? `
      <h3 style="margin-top:14px; margin-bottom:6px; font-family:'Times New Roman',serif; font-size:12pt;">BẢNG ĐẶC TẢ CHI TIẾT – VỊ TRÍ TỪNG CÂU HỎI TRONG ĐỀ (CÂU 1 ĐẾN CÂU ${template.primaryMatrix.questionSpecs.length})</h3>
      <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt;">
        <thead>
          <tr style="background:#eef2ff;">
            <th style="border:1px solid #000; padding:5px; width:9%;">Câu</th>
            <th style="border:1px solid #000; padding:5px; width:9%;">Hình thức</th>
            <th style="border:1px solid #000; padding:5px; width:10%;">Mức độ</th>
            <th style="border:1px solid #000; padding:5px; width:9%;">Điểm</th>
            <th style="border:1px solid #000; padding:5px; width:22%;">Mạch kiến thức</th>
            <th style="border:1px solid #000; padding:5px; width:41%;">Yêu cầu cần đạt cụ thể</th>
          </tr>
        </thead>
        <tbody>
          ${template.primaryMatrix.questionSpecs
            .map(
              (q) => `
            <tr>
              <td style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${escapeHtml(q.questionNo)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${escapeHtml(q.format)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:center;">${escapeHtml(q.level)}</td>
              <td style="border:1px solid #000; padding:5px; text-align:center; font-weight:bold;">${escapeHtml(q.pointsText)}</td>
              <td style="border:1px solid #000; padding:5px;">${escapeHtml(q.topic)}</td>
              <td style="border:1px solid #000; padding:5px;">${escapeHtml(q.requirement)}</td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `
    : "";

  return `
    <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
      <h2 style="margin:6px 0 2px 0; font-size:14pt;">BẢNG ĐẶC TẢ KĨ THUẬT ${escapeHtml(template.examTitle)}</h2>
      <p style="margin:0; font-style:italic;">${escapeHtml(template.departmentHeader)} – ${escapeHtml(template.schoolYear)}</p>
    </div>
    ${primaryQuestionSpecsHtml}
    <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt; margin-top:10px;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #000; padding:5px; width:5%;">TT</th>
          <th style="border:1px solid #000; padding:5px; width:18%;">Chương / Chủ đề</th>
          <th style="border:1px solid #000; padding:5px; width:19%;">Nội dung / Đơn vị kiến thức</th>
          <th style="border:1px solid #000; padding:5px; width:36%;">Mức độ đánh giá &amp; Yêu cầu cần đạt</th>
          <th style="border:1px solid #000; padding:5px; width:22%;">Phân bổ câu hỏi / Mã năng lực</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    ${refHtml}
  `;
}

function renderTextWithBbtForWord(rawText: string): string {
  if (!rawText) return "";
  const unflattened = rawText.includes("|") ? unflattenMarkdownTables(rawText) : rawText;

  // Replace every Markdown table block with either a BBT SVG or a clean Word-bordered HTML table
  const tokens: string[] = [];
  const withPlaceholders = unflattened.replace(
    /((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm,
    (match) => {
      let replacement: string | null = null;
      try {
        const svg = convertBbtTableToSvg(match);
        if (svg) {
          replacement = `<div style="margin:6px 0; text-align:center;">${svg}</div>`;
        }
      } catch {
        // Not a BBT table; fall through to standard HTML table
      }
      if (!replacement) {
        try {
          const htmlTbl = convertMarkdownTableToHtmlTable(match);
          if (htmlTbl) {
            replacement = htmlTbl;
          }
        } catch {
          // Keep original on unexpected error
        }
      }
      if (!replacement) return match;
      const idx = tokens.push(replacement) - 1;
      return `\n@@WORD_BLOCK_${idx}@@\n`;
    }
  );

  // Preserve intentional line breaks outside block placeholders without collapsing tables
  const formatted = withPlaceholders
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .split(/\n@@WORD_BLOCK_(\d+)@@\n/)
    .map((part, idx) => {
      if (idx % 2 === 1) {
        return tokens[Number(part)] || "";
      }
      const trimmed = part.trim();
      if (!trimmed) return "";
      return trimmed.replace(/\n+/g, "<br/>");
    })
    .filter(Boolean)
    .join("");

  return formatted;
}

function buildQuestionStemBlockHtml(prefixHtml: string, rawStem: string): string {
  const rendered = renderTextWithBbtForWord(rawStem);
  const hasBlockElement = /<(?:table|div)\b/i.test(rendered);
  if (!hasBlockElement) {
    return `<p style="margin:2px 0;">${prefixHtml} ${rendered}</p>`;
  }
  // Split around <table>...</table> and <div ...>...</div> so Word paragraphs and tables are proper sibling blocks
  const segments = rendered
    .split(/(<table[\s\S]*?<\/table>|<div[\s\S]*?<\/div>)/gi)
    .map((s) => s.trim())
    .filter(Boolean);

  let prefixInjected = false;
  return segments
    .map((seg) => {
      if (/^<(?:table|div)\b/i.test(seg)) {
        if (!prefixInjected) {
          prefixInjected = true;
          return `<p style="margin:2px 0;">${prefixHtml}</p>${seg}`;
        }
        return seg;
      }
      if (!prefixInjected) {
        prefixInjected = true;
        return `<p style="margin:2px 0;">${prefixHtml} ${seg}</p>`;
      }
      return `<p style="margin:2px 0;">${seg}</p>`;
    })
    .join("");
}

function buildExamPaperHtml(
  template: ProvincialExamTemplate,
  examCodeLabel: string,
  mc: Array<ProvincialMCQuestion & { displayNumber?: number }>,
  tf: Array<ProvincialTFQuestion & { displayNumber?: number }>,
  sa: Array<ProvincialSAQuestion & { displayNumber?: number }>,
  essay: Array<ProvincialEssayQuestion & { displayNumber?: number }>
): string {
  const mcPart = template.parts.find((p) => p.key === "mc");
  const tfPart = template.parts.find((p) => p.key === "tf");
  const saPart = template.parts.find((p) => p.key === "sa");
  const essayPart = template.parts.find((p) => p.key === "essay");

  const headerHtml = `
    <table style="width:100%; border:none; border-collapse:collapse; font-family:'Times New Roman',serif; margin-bottom:12px;">
      <tr>
        <td style="width:45%; text-align:center; vertical-align:top; border:none; padding:2px;">
          <div style="font-weight:bold; font-size:11pt;">${escapeHtml(template.departmentHeader)}</div>
          <div style="font-weight:bold; font-size:11pt;">${escapeHtml(template.schoolSubHeader)}</div>
          <div style="font-size:10.5pt; font-style:italic; margin-top:2px;">ĐỀ CHÍNH THỨC</div>
        </td>
        <td style="width:55%; text-align:center; vertical-align:top; border:none; padding:2px;">
          <div style="font-weight:bold; font-size:11.5pt;">${escapeHtml(template.examTitle)}</div>
          <div style="font-weight:bold; font-size:11pt;">${escapeHtml(template.schoolYear)}</div>
          <div style="font-style:italic; font-size:10.5pt;">Thời gian làm bài: ${escapeHtml(formatTemplateDurationLabel(template))} (không kể thời gian phát đề)</div>
          <div style="display:inline-block; border:1px solid #000; padding:2px 10px; margin-top:4px; font-weight:bold; font-size:11pt;">Mã đề: ${escapeHtml(examCodeLabel)}</div>
        </td>
      </tr>
    </table>
    <p style="font-family:'Times New Roman',serif; font-size:11pt; margin:4px 0 8px 0;">
      Họ và tên thí sinh: ........................................................................ Số báo danh: ........................
    </p>
    ${
      template.splitSessionNote
        ? `<p style="font-family:'Times New Roman',serif; font-size:10.5pt; font-style:italic; border:1px dashed #666; padding:4px 8px; margin:2px 0 10px 0;"><strong>Lưu ý thời gian:</strong> ${escapeHtml(template.splitSessionNote)}</p>`
        : ""
    }
  `;

  let sectionsHtml = "";

  if (mc.length > 0) {
    sectionsHtml += `<p style="font-weight:bold; font-family:'Times New Roman',serif; font-size:12pt; margin:10px 0 6px 0;">${escapeHtml(mcPart?.fullLabel || "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN")}</p>`;
    mc.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      sectionsHtml += `
        <div style="font-family:'Times New Roman',serif; font-size:12pt; margin-bottom:8px;">
          ${buildQuestionStemBlockHtml(`<strong>Câu ${num}.</strong>`, q.stem)}
          <p style="margin:2px 0 2px 14px;">${q.options
            .map((opt, oIdx) => `<strong>${["A", "B", "C", "D"][oIdx] || String.fromCharCode(65 + oIdx)}.</strong> ${opt}`)
            .join(" &nbsp;&nbsp;&nbsp;&nbsp; ")}</p>
        </div>
      `;
    });
  }

  if (tf.length > 0) {
    sectionsHtml += `<p style="font-weight:bold; font-family:'Times New Roman',serif; font-size:12pt; margin:12px 0 2px 0;">${escapeHtml(tfPart?.fullLabel || "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI")}</p>`;
    if (template.tfLadderText || (template.tfPointsPerQuestion && template.tfPointsPerQuestion !== 1)) {
      sectionsHtml += `<p style="font-family:'Times New Roman',serif; font-size:10.5pt; font-style:italic; margin:0 0 6px 0;">(${escapeHtml(template.tfScoringRule)})</p>`;
    }
    tf.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      sectionsHtml += `
        <div style="font-family:'Times New Roman',serif; font-size:12pt; margin-bottom:8px;">
          ${buildQuestionStemBlockHtml(`<strong>Câu ${num}.</strong>`, q.stem)}
          ${q.statements
            .map(
              (s) =>
                `<p style="margin:2px 0 2px 16px;"><strong>${s.key})</strong> ${renderTextWithBbtForWord(s.text)}</p>`
            )
            .join("")}
        </div>
      `;
    });
  }

  if (sa.length > 0) {
    sectionsHtml += `<p style="font-weight:bold; font-family:'Times New Roman',serif; font-size:12pt; margin:12px 0 6px 0;">${escapeHtml(saPart?.fullLabel || "PHẦN III. TRẢ LỜI NGẮN")}</p>`;
    sa.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      sectionsHtml += `
        <div style="font-family:'Times New Roman',serif; font-size:12pt; margin-bottom:8px;">
          ${buildQuestionStemBlockHtml(`<strong>Câu ${num}.</strong>`, q.stem)}
        </div>
      `;
    });
  }

  if (essay.length > 0) {
    sectionsHtml += `<p style="font-weight:bold; font-family:'Times New Roman',serif; font-size:12pt; margin:12px 0 6px 0;">${escapeHtml(essayPart?.fullLabel || "PHẦN TỰ LUẬN")}</p>`;
    essay.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      sectionsHtml += `
        <div style="font-family:'Times New Roman',serif; font-size:12pt; margin-bottom:8px;">
          ${buildQuestionStemBlockHtml(`<strong>${escapeHtml(formatEssayLabel(num, q.codeLabel, q.points))}.</strong>`, q.stem)}
        </div>
      `;
    });
  }

  if (template.noCalculatorNote) {
    sectionsHtml += `<p style="text-align:center; font-style:italic; font-weight:bold; font-family:'Times New Roman',serif; font-size:10.5pt; margin:12px 0 4px 0;">(${escapeHtml(template.noCalculatorNote)})</p>`;
  }

  sectionsHtml += `<p style="text-align:center; font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px;">---------- HẾT ----------</p>`;
  return headerHtml + sectionsHtml;
}

function buildSolutionsHtml(
  title: string,
  mc: Array<ProvincialMCQuestion & { displayNumber?: number; answerLetter?: string }>,
  tf: Array<ProvincialTFQuestion & { displayNumber?: number }>,
  sa: Array<ProvincialSAQuestion & { displayNumber?: number }>,
  essay: Array<ProvincialEssayQuestion & { displayNumber?: number }>,
  tfScoringNote?: string
): string {
  const letters = ["A", "B", "C", "D"];
  let html = `<h2 style="text-align:center; font-family:'Times New Roman',serif; font-size:13.5pt; margin-bottom:10px;">${escapeHtml(title)}</h2>`;

  if (mc.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif;">PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN</p>`;
    mc.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      const ans = q.answerLetter || letters[q.correctIndex] || "A";
      html += `<div style="font-family:'Times New Roman',serif; margin:3px 0;">${buildQuestionStemBlockHtml(`<strong>Câu ${num}: Chọn ${ans}</strong>${q.competencyCode ? ` <em>(${escapeHtml(q.competencyCode)})</em>` : ""}.`, q.solution)}</div>`;
    });
  }

  if (tf.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px; margin-bottom:2px;">PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI</p>`;
    if (tfScoringNote) {
      html += `<p style="font-family:'Times New Roman',serif; font-size:10.5pt; font-style:italic; margin:0 0 4px 0;">${escapeHtml(tfScoringNote)}</p>`;
    }
    tf.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      html += `<p style="font-family:'Times New Roman',serif; margin:4px 0;"><strong>Câu ${num}:</strong></p>`;
      q.statements.forEach((s) => {
        html += `<div style="font-family:'Times New Roman',serif; margin:2px 0 2px 16px;">${buildQuestionStemBlockHtml(`<strong>${s.key}) ${s.isTrue ? "Đúng" : "Sai"}</strong>${s.competencyCode ? ` <em>(${escapeHtml(s.competencyCode)})</em>` : ""}.`, s.solution)}</div>`;
      });
    });
  }

  if (sa.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px;">PHẦN III. TRẢ LỜI NGẮN</p>`;
    sa.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      html += `<div style="font-family:'Times New Roman',serif; margin:3px 0;">${buildQuestionStemBlockHtml(`<strong>Câu ${num}: Đáp án: ${escapeHtml(q.answer)}</strong>${q.competencyCode ? ` <em>(${escapeHtml(q.competencyCode)})</em>` : ""}.`, q.solution)}</div>`;
    });
  }

  if (essay.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px;">PHẦN TỰ LUẬN – HƯỚNG DẪN CHẤM</p>`;
    essay.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      html += `<div style="font-family:'Times New Roman',serif; margin:4px 0;">${buildQuestionStemBlockHtml(`<strong>${escapeHtml(formatEssayLabel(num, q.codeLabel, q.points))}:</strong>`, q.solution)}</div>`;
    });
  }

  return html;
}

function buildFourCodesSummaryAnswerTableHtml(
  template: ProvincialExamTemplate,
  shuffledExams: ShuffledProvincialExam[]
): string {
  const first = shuffledExams[0];
  if (!first) return "";

  let html = `
    <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
      <p style="margin:0; font-weight:bold;">${escapeHtml(template.departmentHeader)}</p>
      <h2 style="margin:6px 0 2px 0; font-size:14pt;">BẢNG ĐÁP ÁN TỔNG HỢP 04 MÃ ĐỀ TRỘN</h2>
      <p style="margin:0; font-style:italic;">${escapeHtml(template.examTitle)} – ${escapeHtml(template.schoolYear)}</p>
    </div>
    <p style="font-family:'Times New Roman',serif; font-size:11pt; margin-bottom:10px;">
      <strong>Quy tắc tính điểm chuẩn ${escapeHtml(template.provinceShort)}:</strong> ${escapeHtml(template.scoringSummaryNote)}
    </p>
  `;

  if (first.mc.length > 0) {
    html += `<h4 style="font-family:'Times New Roman',serif; margin:8px 0 4px 0;">1. Đáp án Phần Trắc nghiệm Nhiều lựa chọn</h4>`;
    html += `<table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:11pt;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #000; padding:4px;">Câu</th>
          ${shuffledExams.map((e) => `<th style="border:1px solid #000; padding:4px;">Mã ${escapeHtml(e.code)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${first.mc
          .map(
            (_, idx) => `
          <tr>
            <td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">Câu ${idx + 1}</td>
            ${shuffledExams
              .map(
                (e) =>
                  `<td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(e.mc[idx]?.answerLetter || "")}</td>`
              )
              .join("")}
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>`;
  }

  if (first.tf.length > 0) {
    html += `<h4 style="font-family:'Times New Roman',serif; margin:12px 0 4px 0;">2. Đáp án Phần Trắc nghiệm Đúng – Sai</h4>`;
    html += `<p style="font-family:'Times New Roman',serif; font-size:10.5pt; font-style:italic; margin:2px 0 6px 0;">${escapeHtml(template.tfScoringRule)}</p>`;
    html += `<table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:11pt;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #000; padding:4px;">Câu</th>
          ${shuffledExams.map((e) => `<th style="border:1px solid #000; padding:4px;">Mã ${escapeHtml(e.code)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${first.tf
          .map(
            (_, idx) => `
          <tr>
            <td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">Câu ${idx + 1}</td>
            ${shuffledExams
              .map(
                (e) =>
                  `<td style="border:1px solid #000; padding:4px; text-align:center;">${escapeHtml(e.tf[idx]?.answerSummary || "")}</td>`
              )
              .join("")}
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>`;
  }

  if (first.sa.length > 0) {
    html += `<h4 style="font-family:'Times New Roman',serif; margin:12px 0 4px 0;">3. Đáp án Phần Trả lời ngắn</h4>`;
    html += `<table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:11pt;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #000; padding:4px;">Câu</th>
          ${shuffledExams.map((e) => `<th style="border:1px solid #000; padding:4px;">Mã ${escapeHtml(e.code)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${first.sa
          .map(
            (_, idx) => `
          <tr>
            <td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">Câu ${idx + 1}</td>
            ${shuffledExams
              .map(
                (e) =>
                  `<td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(e.sa[idx]?.answer || "")}</td>`
              )
              .join("")}
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>`;
  }

  if (first.essay.length > 0) {
    html += `<h4 style="font-family:'Times New Roman',serif; margin:12px 0 4px 0;">4. Hướng dẫn chấm Phần Tự luận (Dùng chung cho 04 mã đề)</h4>`;
    first.essay.forEach((q, idx) => {
      html += `<p style="font-family:'Times New Roman',serif; margin:4px 0;"><strong>Bài ${idx + 1} (${escapeHtml(q.codeLabel)} – ${String(q.points).replace(".", ",")} điểm):</strong> ${q.solution}</p>`;
    });
  }

  return html;
}

// ============================================================================
// MAIN PANEL COMPONENT
// ============================================================================

export function ProvincialExamTemplatePanel({
  templateId,
  onChangeTemplate,
  onBackToDefault,
}: ProvincialExamTemplatePanelProps) {
  const rawTemplate = useMemo(
    () =>
      getProvincialTemplateById(templateId) || PROVINCIAL_EXAM_TEMPLATES_2026[0],
    [templateId]
  );

  const [selectedHsgVariantId, setSelectedHsgVariantId] = useState<string | null>(
    rawTemplate.hsgVariants?.[0]?.id ?? null
  );
  const [selectedHsgSessionId, setSelectedHsgSessionId] = useState<string | null>(
    rawTemplate.hsgSessions?.[0]?.id ?? null
  );
  const [selectedDurationMinutes, setSelectedDurationMinutes] = useState<number>(
    rawTemplate.durationMinutes
  );

  const selectedHsgVariant = useMemo<HsgMatrixVariant | null>(() => {
    if (!rawTemplate.hsgVariants?.length) return null;
    return (
      rawTemplate.hsgVariants.find((v) => v.id === selectedHsgVariantId) ||
      rawTemplate.hsgVariants[0]
    );
  }, [rawTemplate, selectedHsgVariantId]);

  const selectedHsgSession = useMemo<HsgSessionOption | null>(() => {
    if (!rawTemplate.hsgSessions?.length) return null;
    return (
      rawTemplate.hsgSessions.find((s) => s.id === selectedHsgSessionId) ||
      rawTemplate.hsgSessions[0]
    );
  }, [rawTemplate, selectedHsgSessionId]);

  const template = useMemo<ProvincialExamTemplate>(() => {
    const duration =
      rawTemplate.allowDurationChoices?.includes(selectedDurationMinutes)
        ? selectedDurationMinutes
        : rawTemplate.durationMinutes;
    if (
      duration === rawTemplate.durationMinutes &&
      !selectedHsgVariant &&
      !selectedHsgSession
    ) {
      return rawTemplate;
    }
    return {
      ...rawTemplate,
      totalPoints: selectedHsgSession ? selectedHsgSession.totalPoints : rawTemplate.totalPoints,
      durationMinutes: selectedHsgSession ? selectedHsgSession.durationMinutes : duration,
      parts: selectedHsgSession
        ? rawTemplate.parts.map((p) => {
            if (p.key === "essay") {
              const ptsText = String(selectedHsgSession.totalPoints).replace(".", ",");
              return {
                ...p,
                questionCount: selectedHsgSession.essayCount,
                itemCount: selectedHsgSession.essayCount,
                points: selectedHsgSession.totalPoints,
                pointPerItemText: selectedHsgSession.essayPointsText,
                shortLabel: `${selectedHsgSession.shortTitle.split(" (")[0]}: ${selectedHsgSession.essayCount} Tự luận`,
                fullLabel: `TỰ LUẬN – ${selectedHsgSession.label.toUpperCase()} (${selectedHsgSession.essayCount} câu = ${ptsText},0 điểm)`,
                breakdownText: selectedHsgSession.essayPointsText,
              };
            }
            return p;
          })
        : selectedHsgVariant
        ? rawTemplate.parts.map((p) => {
            if (p.key === "mc") return { ...p, breakdownText: selectedHsgVariant.mcBreakdown };
            if (p.key === "tf") return { ...p, breakdownText: selectedHsgVariant.tfBreakdown };
            if (p.key === "essay") {
              return {
                ...p,
                questionCount: selectedHsgVariant.essayCount,
                itemCount: selectedHsgVariant.essayCount,
                shortLabel: `Phần III: ${selectedHsgVariant.essayCount} Tự luận`,
                fullLabel: `PHẦN III. TỰ LUẬN (${selectedHsgVariant.essayCount} câu = 8,0 điểm)`,
                breakdownText: selectedHsgVariant.essayBreakdown,
              };
            }
            return p;
          })
        : rawTemplate.parts,
    };
  }, [rawTemplate, selectedDurationMinutes, selectedHsgVariant, selectedHsgSession]);

  const [activeTab, setActiveTab] = useState<PanelTab>("matrix");
  const [teacherNote, setTeacherNote] = useState("");
  const [boostRealWorld, setBoostRealWorld] = useState(false);
  const [realWorldRatio, setRealWorldRatio] = useState<number>(30);
  const [difficultyBoost, setDifficultyBoost] = useState<DifficultyBoostConfig>(() =>
    createDefaultDifficultyBoostConfig(template)
  );
  const [showSpecificItemPicker, setShowSpecificItemPicker] = useState(false);
  const [isUpgradingDifficulty, setIsUpgradingDifficulty] = useState(false);
  const [preDifficultyUpgradeBackupByTemplate, setPreDifficultyUpgradeBackupByTemplate] =
    useState<Record<string, ProvincialExamData | null>>({});
  const [optionalSelection, setOptionalSelection] = useState<OptionalSelectionState | null>(
    template.optionalSelectionRules ? { ...template.optionalSelectionRules.defaultSelection, star1: [...template.optionalSelectionRules.defaultSelection.star1] } : null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [wordMathMode, setWordMathMode] = useState<"omml" | "mathtype">("omml");
  const { isElectronMathTypeAvailable, isExportingMathType } = useMathTypeExport();

  // Store generated base exams per templateId so switching tabs/templates doesn't lose work
  const [examsByTemplate, setExamsByTemplate] = useState<
    Record<string, ProvincialExamData>
  >({});

  const baseExam = examsByTemplate[template.id] || null;
  const [showBaseSolutions, setShowBaseSolutions] = useState(true);

  // AI tự động thẩm định & chỉnh sửa sai sót Toán học 100% cho Đề gốc (tự đồng bộ cả 04 mã đề trộn)
  const [autoVerifyBaseExam, setAutoVerifyBaseExam] = useState<boolean>(true);
  const [isAuditingBaseExam, setIsAuditingBaseExam] = useState<boolean>(false);
  const [baseAuditProgressText, setBaseAuditProgressText] = useState<string>("");
  const [baseAuditProgressPercent, setBaseAuditProgressPercent] = useState<number>(0);
  const [baseAuditError, setBaseAuditError] = useState<string | null>(null);
  const [baseAuditReportByTemplate, setBaseAuditReportByTemplate] = useState<
    Record<string, GeneratedExamAuditReport | null>
  >({});
  const [preAuditExamBackupByTemplate, setPreAuditExamBackupByTemplate] = useState<
    Record<string, ProvincialExamData | null>
  >({});

  const currentBaseAuditReport = baseAuditReportByTemplate[template.id] || null;
  const currentPreAuditBackup = preAuditExamBackupByTemplate[template.id] || null;

  // Shuffler controls (Frontend-only, zero API cost)
  const [examCodes, setExamCodes] = useState<[string, string, string, string]>(
    template.defaultExamCodes
  );
  const [keepTFStatementsOrder, setKeepTFStatementsOrder] = useState(true);
  const [shuffleSeedOffset, setShuffleSeedOffset] = useState(0);
  const [previewShuffledIdx, setPreviewShuffledIdx] = useState<number | "keys">(0);

  useEffect(() => {
    setExamCodes(rawTemplate.defaultExamCodes);
    setSelectedHsgVariantId(rawTemplate.hsgVariants?.[0]?.id ?? null);
    setSelectedHsgSessionId(rawTemplate.hsgSessions?.[0]?.id ?? null);
    setSelectedDurationMinutes(rawTemplate.durationMinutes);
    setGenError(null);
    setBaseAuditError(null);
    setPreviewShuffledIdx(0);
    setShowSpecificItemPicker(false);
    setDifficultyBoost(createDefaultDifficultyBoostConfig(rawTemplate));
    setOptionalSelection(
      rawTemplate.optionalSelectionRules
        ? {
            ...rawTemplate.optionalSelectionRules.defaultSelection,
            star1: [...rawTemplate.optionalSelectionRules.defaultSelection.star1],
          }
        : null
    );
  }, [rawTemplate.id]);

  const resolvedEssayCountForBoost = useMemo(() => {
    if (template.optionalSelectionRules && optionalSelection) {
      return 1 + optionalSelection.star3EssayCount;
    }
    return template.parts.find((p) => p.key === "essay")?.questionCount ?? 0;
  }, [template, optionalSelection]);

  const availableTemplateParts = useMemo(
    () => getAvailableTemplateParts(template, resolvedEssayCountForBoost),
    [template, resolvedEssayCountForBoost]
  );

  const difficultyBoostSummary = useMemo(
    () => computeDifficultyBoostSummary(template, difficultyBoost, resolvedEssayCountForBoost),
    [template, difficultyBoost, resolvedEssayCountForBoost]
  );

  const currentPreDifficultyBackup = preDifficultyUpgradeBackupByTemplate[template.id] || null;

  const toggleBoostPart = (partKey: ProvincialPartKey) => {
    setDifficultyBoost((prev) => {
      const exists = prev.targetParts.includes(partKey);
      const nextParts = exists
        ? prev.targetParts.filter((k) => k !== partKey)
        : [...prev.targetParts, partKey];
      return {
        ...prev,
        targetParts: nextParts.length > 0 ? nextParts : [partKey],
      };
    });
  };

  const toggleSpecificBoostItem = (token: string) => {
    setDifficultyBoost((prev) => {
      const exists = prev.specificItems.includes(token);
      return {
        ...prev,
        specificItems: exists
          ? prev.specificItems.filter((t) => t !== token)
          : [...prev.specificItems, token],
      };
    });
  };

  const applyQuickSpecificPreset = (
    preset: "mc_tail" | "tf_cd" | "sa_all" | "clear"
  ) => {
    if (preset === "clear") {
      setDifficultyBoost((prev) => ({
        ...prev,
        specificItems: [],
        customSpecificText: "",
      }));
      return;
    }
    const tokens = new Set<string>(difficultyBoost.specificItems);
    const mcInfo = availableTemplateParts.find((p) => p.key === "mc");
    const tfInfo = availableTemplateParts.find((p) => p.key === "tf");
    const saInfo = availableTemplateParts.find((p) => p.key === "sa");

    if (preset === "mc_tail" && mcInfo) {
      const start = Math.max(1, mcInfo.questionCount - 2);
      for (let i = start; i <= mcInfo.questionCount; i++) tokens.add(`mc:${i}`);
    } else if (preset === "tf_cd" && tfInfo) {
      for (let q = 1; q <= tfInfo.questionCount; q++) {
        tokens.add(`tf:${q}:c`);
        tokens.add(`tf:${q}:d`);
      }
    } else if (preset === "sa_all" && saInfo) {
      for (let i = 1; i <= saInfo.questionCount; i++) tokens.add(`sa:${i}`);
    }

    setDifficultyBoost((prev) => ({
      ...prev,
      specificItems: Array.from(tokens),
    }));
  };

  const handleSelectStar1Chapter = (key: string) => {
    if (!template.optionalSelectionRules) return;
    setOptionalSelection((prev) => {
      const cur = prev || template.optionalSelectionRules!.defaultSelection;
      if (cur.star1.includes(key)) return cur; // luôn giữ đủ 2/3 chương hợp lệ
      const next = [...cur.star1.slice(-(template.optionalSelectionRules!.star1PickCount - 1)), key];
      return { ...cur, star1: next };
    });
  };

  const handleRandomizeOptionalSelection = () => {
    if (!template.optionalSelectionRules) return;
    const rules = template.optionalSelectionRules;
    const pool = [...rules.star1Chapters.map((c) => c.key)];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const pickedStar1 = pool.slice(0, rules.star1PickCount);
    const pickedStar2 =
      rules.star2Chapters[Math.floor(Math.random() * rules.star2Chapters.length)].key;
    const pickedStar3 =
      rules.star3Chapters[Math.floor(Math.random() * rules.star3Chapters.length)].key;
    const pickedEssayCount: 1 | 2 = Math.random() < 0.5 ? 1 : 2;
    setOptionalSelection({
      star1: pickedStar1,
      star2: pickedStar2,
      star3: pickedStar3,
      star3EssayCount: pickedEssayCount,
    });
    showToast("Đã bốc thăm phương án 1*, 1**, 1*** hợp lệ (tổng đúng 10,0 điểm)!");
  };

  const chapters = useMemo(
    () => groupUnitsByChapter(template.units),
    [template.units]
  );

  const shuffledExams = useMemo(() => {
    if (!baseExam) return [];
    return generateFourShuffledExams(baseExam, {
      examCodes,
      keepTFStatementsOrder,
      seedOffset: shuffleSeedOffset,
    });
  }, [baseExam, examCodes, keepTFStatementsOrder, shuffleSeedOffset]);

  const showToast = (msg: string) => {
    setExportStatus(msg);
    setTimeout(() => setExportStatus(null), 3200);
  };

  // =========================================================================
  // GENERATE BASE EXAM VIA EXISTING GEMINI API SERVICE (BYOK)
  // =========================================================================
  const handleVerifyBaseExam = async (
    examOverride?: ProvincialExamData,
    templateOverride?: ProvincialExamTemplate
  ) => {
    const tpl = templateOverride || template;
    const targetExam = examOverride || examsByTemplate[tpl.id];
    if (!targetExam) return;

    setIsAuditingBaseExam(true);
    setBaseAuditError(null);
    setBaseAuditProgressPercent(8);
    setBaseAuditProgressText(
      `AI đang tự giải độc lập & thẩm định chuẩn xác 100% Đề gốc ${tpl.provinceShort}...`
    );

    try {
      const { updatedExam, report, appliedCount } = await auditProvincialExamWithAI(
        targetExam,
        {
          subject: tpl.subject || "Toán học",
          grade: tpl.grade,
          examName: tpl.examTitle,
          saMaxChars: tpl.saMaxChars || 0,
          batchSize: 10,
          onProgress: (msg, percent) => {
            setBaseAuditProgressText(msg);
            setBaseAuditProgressPercent(percent);
          },
        }
      );

      setBaseAuditReportByTemplate((prev) => ({ ...prev, [tpl.id]: report }));

      if (appliedCount > 0) {
        setPreAuditExamBackupByTemplate((prev) => ({
          ...prev,
          [tpl.id]: targetExam,
        }));
        setExamsByTemplate((prev) => ({ ...prev, [tpl.id]: updatedExam }));
        showToast(
          `✅ AI đã tự rà soát & sửa chuẩn xác ${appliedCount} câu vào Đề gốc và đồng bộ ngay sang 04 mã đề trộn!`
        );
      } else {
        setPreAuditExamBackupByTemplate((prev) => ({ ...prev, [tpl.id]: null }));
        showToast(
          `✅ AI đã kiểm tra độc lập ${report.totalChecked} câu — Đề gốc & 04 mã đề trộn đạt chuẩn xác 100%!`
        );
      }
    } catch (err: any) {
      setBaseAuditError(
        err?.message || "Không thể kết nối AI thẩm định đề gốc. Vui lòng thử lại."
      );
    } finally {
      setIsAuditingBaseExam(false);
      setBaseAuditProgressPercent(100);
    }
  };

  const handleUndoBaseExamAudit = () => {
    const backup = preAuditExamBackupByTemplate[template.id];
    if (!backup) return;
    setExamsByTemplate((prev) => ({ ...prev, [template.id]: backup }));
    setPreAuditExamBackupByTemplate((prev) => ({ ...prev, [template.id]: null }));
    setBaseAuditReportByTemplate((prev) => ({ ...prev, [template.id]: null }));
    showToast("↩️ Đã hoàn tác Đề gốc (và 04 mã đề trộn) về trạng thái trước khi AI tự sửa.");
  };

  const handleGenerateBaseExam = async (forceDifficultyBoost = false) => {
    const effectiveDifficultyBoost: DifficultyBoostConfig = forceDifficultyBoost
      ? { ...difficultyBoost, enabled: true }
      : difficultyBoost;
    if (forceDifficultyBoost && !difficultyBoost.enabled) {
      setDifficultyBoost((prev) => ({ ...prev, enabled: true }));
    }
    setIsGenerating(true);
    setGenError(null);
    setBaseAuditError(null);
    setBaseAuditReportByTemplate((prev) => ({ ...prev, [template.id]: null }));
    setPreAuditExamBackupByTemplate((prev) => ({ ...prev, [template.id]: null }));
    setPreDifficultyUpgradeBackupByTemplate((prev) => ({ ...prev, [template.id]: null }));
    let generatedForAudit: ProvincialExamData | null = null;
    try {
      const { systemInstruction, prompt } = buildGeminiSpecPrompt(
        template,
        teacherNote,
        { enabled: boostRealWorld, ratioPercent: realWorldRatio },
        optionalSelection || undefined,
        effectiveDifficultyBoost,
        selectedHsgVariant,
        selectedHsgSession
      );
      const { text } = await generateContent(prompt, systemInstruction);
      const parsedObj = extractJsonObjectFromAiText(text);
      const normalized = parseAiExamPayload(parsedObj, template);
      setExamsByTemplate((prev) => ({ ...prev, [template.id]: normalized }));
      setActiveTab("base_exam");
      generatedForAudit = normalized;
      const boostSuffix = effectiveDifficultyBoost.enabled
        ? ` (đã tăng +${effectiveDifficultyBoost.increasePercent}% cho HS Khá – Giỏi)`
        : "";
      showToast(
        autoVerifyBaseExam
          ? `Đã sinh đề gốc${boostSuffix} — AI đang tự động rà soát & thẩm định Toán học 100%...`
          : `Đã sinh đề gốc chuẩn đặc tả${boostSuffix} & lời giải chi tiết!`
      );
    } catch (err: any) {
      setGenError(
        err?.message ||
          "Không thể sinh đề từ Gemini API. Vui lòng kiểm tra API Key hoặc thử lại."
      );
    } finally {
      setIsGenerating(false);
    }

    if (generatedForAudit && autoVerifyBaseExam) {
      void handleVerifyBaseExam(generatedForAudit, template);
    }
  };

  const handleUpgradeCurrentExamDifficulty = async () => {
    if (!baseExam) return;
    const effectiveConfig: DifficultyBoostConfig = { ...difficultyBoost, enabled: true };
    const targets = resolveTargetsForExistingExam(baseExam, effectiveConfig);
    if (!targets.hasAnyTarget) {
      setGenError("Vui lòng chọn ít nhất một Phần hoặc Câu/Ý cụ thể để nâng mức độ.");
      return;
    }

    setIsUpgradingDifficulty(true);
    setGenError(null);
    let upgradedForAudit: ProvincialExamData | null = null;
    try {
      const { systemInstruction, prompt } = buildUpgradeExistingExamPrompt(
        template,
        baseExam,
        effectiveConfig,
        targets,
        teacherNote
      );
      const { text } = await generateContent(prompt, systemInstruction);
      const patchObj = extractJsonObjectFromAiText(text);
      const { updatedExam, upgradedCount } = mergeUpgradedProvincialExam(
        baseExam,
        patchObj,
        template,
        targets
      );
      if (upgradedCount === 0) {
        throw new Error(
          "AI chưa trả về câu/ý nâng cấp khớp phạm vi đã chọn. Vui lòng bấm thử lại."
        );
      }
      setPreDifficultyUpgradeBackupByTemplate((prev) => ({
        ...prev,
        [template.id]: baseExam,
      }));
      setExamsByTemplate((prev) => ({ ...prev, [template.id]: updatedExam }));
      upgradedForAudit = updatedExam;
      showToast(
        `Đã nâng mức độ +${effectiveConfig.increasePercent}% (HS Khá – Giỏi) cho ${upgradedCount} câu/ý và tự đồng bộ 04 mã đề trộn!`
      );
    } catch (err: any) {
      setGenError(
        err?.message ||
          "Không thể nâng mức độ đề gốc hiện tại. Vui lòng kiểm tra API Key hoặc thử lại."
      );
    } finally {
      setIsUpgradingDifficulty(false);
    }

    if (upgradedForAudit && autoVerifyBaseExam) {
      void handleVerifyBaseExam(upgradedForAudit, template);
    }
  };

  const handleUndoDifficultyUpgrade = () => {
    const backup = preDifficultyUpgradeBackupByTemplate[template.id];
    if (!backup) return;
    setExamsByTemplate((prev) => ({ ...prev, [template.id]: backup }));
    setPreDifficultyUpgradeBackupByTemplate((prev) => ({ ...prev, [template.id]: null }));
    showToast("Đã hoàn tác Đề gốc (và 04 mã đề trộn) về mức độ trước khi tăng độ khó.");
  };

  // =========================================================================
  // EXPORT WORD (.DOCX) VIA EXISTING exportHtmlToWord
  // =========================================================================
  const exportHtmlStringToWord = async (
    html: string,
    filename: string,
    overrideLayout?: "standard" | "no-tables" | "two-column"
  ) => {
    const tempDiv = document.createElement("div");
    tempDiv.style.position = "fixed";
    tempDiv.style.left = "-99999px";
    tempDiv.style.top = "0";
    tempDiv.style.width = "800px";
    tempDiv.innerHTML = html;
    document.body.appendChild(tempDiv);
    try {
      const layoutOpts =
        overrideLayout === "no-tables"
          ? { noTables: true }
          : overrideLayout === "two-column"
          ? { layout: "two-column" as const, showPageNumbers: true }
          : undefined;
      const finalFilename =
        overrideLayout === "no-tables"
          ? filename.replace(/\.docx$/i, "_KhongDangBang.docx")
          : overrideLayout === "two-column"
          ? filename.replace(/\.docx$/i, "_2Cot_TietKiemGiay.docx")
          : filename;
      await exportHtmlToWord(tempDiv, finalFilename, wordMathMode, false, layoutOpts);
      showToast(`Đã xuất file ${finalFilename}!`);
    } finally {
      if (tempDiv.parentNode) tempDiv.parentNode.removeChild(tempDiv);
    }
  };

  const handleExportFullOriginalDossier = async (overrideLayout?: "standard" | "no-tables" | "two-column") => {
    const pageBreak = `<div class="docx-page-break" style="page-break-before: always;"></div>`;
    let html = buildMatrixTableHtml(template);
    html += pageBreak + buildSpecTableHtml(template);

    if (baseExam) {
      html +=
        pageBreak +
        buildExamPaperHtml(
          template,
          "ĐỀ GỐC",
          baseExam.mc,
          baseExam.tf,
          baseExam.sa,
          baseExam.essay
        );
      html +=
        pageBreak +
        buildSolutionsHtml(
          `ĐÁP ÁN & LỜI GIẢI CHI TIẾT ĐỀ GỐC – ${template.examTitle}`,
          baseExam.mc,
          baseExam.tf,
          baseExam.sa,
          baseExam.essay,
          template.tfScoringRule
        );
    }

    const safeFile = `Ho_So_De_Goc_${template.id}.docx`;
    await exportHtmlStringToWord(html, safeFile, overrideLayout);
  };

  const handleExportFourShuffledCodesWord = async (overrideLayout?: "standard" | "no-tables" | "two-column") => {
    if (!baseExam || shuffledExams.length === 0) {
      setGenError("Vui lòng sinh Đề gốc trước khi xuất Bộ 04 Mã đề trộn.");
      setActiveTab("base_exam");
      return;
    }

    const pageBreak = `<div class="docx-page-break" style="page-break-before: always;"></div>`;
    let html = shuffledExams
      .map((sh, idx) => {
        const paper = buildExamPaperHtml(
          template,
          sh.code,
          sh.mc,
          sh.tf,
          sh.sa,
          sh.essay
        );
        return idx === 0 ? paper : pageBreak + paper;
      })
      .join("");

    // Final page: Consolidated 4-code answer table + provincial scoring rules
    html += pageBreak + buildFourCodesSummaryAnswerTableHtml(template, shuffledExams);

    // Optional renumbered detailed solutions for Code 1..4
    shuffledExams.forEach((sh) => {
      html +=
        pageBreak +
        buildSolutionsHtml(
          `LỜI GIẢI CHI TIẾT MÃ ĐỀ ${sh.code} – ${template.departmentHeader}`,
          sh.mc,
          sh.tf,
          sh.sa,
          sh.essay,
          template.tfScoringRule
        );
    });

    const safeFile = `Bo_4_Ma_De_Tron_${template.id}.docx`;
    await exportHtmlStringToWord(html, safeFile, overrideLayout);
  };

  const handleExportSingleShuffledCodeWord = async (
    codeIdx: number,
    overrideLayout?: "standard" | "no-tables" | "two-column"
  ) => {
    if (!baseExam || shuffledExams.length === 0) {
      setGenError("Vui lòng sinh Đề gốc trước khi tải từng mã đề trộn.");
      setActiveTab("base_exam");
      return;
    }

    const sh = shuffledExams[codeIdx];
    if (!sh) return;

    const pageBreak = `<div class="docx-page-break" style="page-break-before: always;"></div>`;
    let html = buildExamPaperHtml(
      template,
      sh.code,
      sh.mc,
      sh.tf,
      sh.sa,
      sh.essay
    );
    html +=
      pageBreak +
      buildSolutionsHtml(
        `ĐÁP ÁN & LỜI GIẢI CHI TIẾT MÃ ĐỀ ${sh.code} – ${template.departmentHeader}`,
        sh.mc,
        sh.tf,
        sh.sa,
        sh.essay,
        template.tfScoringRule
      );

    const safeCode = (sh.code || String(codeIdx + 1)).replace(/[^a-zA-Z0-9_-]/g, "");
    const safeFile = `Ma_De_${safeCode}_${template.id}.docx`;
    await exportHtmlStringToWord(html, safeFile, overrideLayout);
  };

  return (
    <div className="space-y-5">
      {/* Toast */}
      {exportStatus && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{exportStatus}</span>
        </div>
      )}

      {/* Top Provincial Template Header Card */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-md border border-indigo-800/60 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500 text-slate-950 text-[11px] font-black uppercase tracking-wider">
                [{getProvinceCode(template.provinceShort)}] {template.provinceShort}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-indigo-200 border border-white/15 text-[11px] font-bold">
                {template.subject} {template.grade} • {template.semesterLabel || "Cuối HK1"} ({template.schoolYear})
              </span>
              {template.grade === 5 && (
                <span className="px-2.5 py-0.5 rounded-md bg-sky-400/20 text-sky-200 border border-sky-400/30 text-[11px] font-bold">
                  Cấp Tiểu học • TT 27/2020 &amp; TT 89/2026
                </span>
              )}
              <span className="px-2.5 py-0.5 rounded-md bg-amber-400/20 text-amber-200 border border-amber-400/30 text-[11px] font-bold">
                {formatTemplateDurationLabel(template)}
              </span>
              {(template.category === "hsg_thpt" || (template.totalPoints ?? 10) >= 20) && (
                <span className="px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-wide inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  HSG THPT • Thang điểm {String(template.totalPoints ?? 20).replace(".", ",")}
                </span>
              )}
              {template.category === "ts10" && (
                <span className="px-2.5 py-0.5 rounded-md bg-rose-500 text-white text-[11px] font-black uppercase tracking-wide inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  Tuyển sinh 10 • {template.schoolYear}
                </span>
              )}
              {template.splitSessionNote && (
                <span className="px-2.5 py-0.5 rounded-md bg-sky-500/25 text-sky-100 border border-sky-400/40 text-[11px] font-bold">
                  Tách 50p TN / 100p TL
                </span>
              )}
              {template.noCalculatorNote && (
                <span className="px-2.5 py-0.5 rounded-md bg-rose-500/25 text-rose-100 border border-rose-400/40 text-[11px] font-bold">
                  Không tài liệu &amp; MTCT
                </span>
              )}
              {template.tfPointsPerQuestion && template.tfPointsPerQuestion > 1 && (
                <span className="px-2.5 py-0.5 rounded-md bg-fuchsia-500/25 text-fuchsia-100 border border-fuchsia-400/40 text-[11px] font-bold">
                  Đ/S: {String(template.tfPointsPerQuestion).replace(".", ",")}đ/câu
                </span>
              )}
              {template.hasCompetencyCodes && (
                <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 text-[11px] font-bold">
                  Gắn mã Năng lực TD/GQ/MH
                </span>
              )}
              {template.saMaxChars && (
                <span className="px-2.5 py-0.5 rounded-md bg-rose-500/20 text-rose-200 border border-rose-400/30 text-[11px] font-bold">
                  P.III tối đa {template.saMaxChars} kí tự
                </span>
              )}
              {template.referenceExamStyle && (
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-[11px] font-bold">
                  Khuôn mẫu {template.referenceExamStyle.codeTitle}
                </span>
              )}
            </div>
            <h3 className="text-lg sm:text-xl font-black tracking-tight">
              {template.departmentHeader} — {template.examTitle}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {template.legalBasis} • <strong>{template.totalQuestionsText}</strong> • {template.levelRatioText}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onBackToDefault}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Về Ma trận mặc định</span>
            </button>
          </div>
        </div>

        {/* Quick Switch Between All Provincial Templates */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-white/10">
          <label className="text-[11px] font-bold text-indigo-200 whitespace-nowrap">
            Chuyển nhanh {PROVINCIAL_EXAM_TEMPLATES_2026.length} mẫu / {PROVINCIAL_EXAM_GROUPS_2026.length} Sở GD&amp;ĐT (Bắc → Nam):
          </label>
          <select
            value={template.id}
            onChange={(e) => onChangeTemplate(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg bg-slate-800/90 border border-indigo-500/40 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
          >
            {PROVINCIAL_EXAM_HIERARCHY_GROUPS_2026.map((group) => (
              <optgroup key={group.key} label={group.groupLabel}>
                {group.templates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    [{tpl.subject} {tpl.grade}] {tpl.optionLabel}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Global Word Export Bar + Math Mode */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-300 font-semibold">Định dạng công thức Word:</span>
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => setWordMathMode("omml")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all ${
                  wordMathMode === "omml"
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Equation (OMML)
              </button>
              <button
                type="button"
                onClick={() => setWordMathMode("mathtype")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                  wordMathMode === "mathtype"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
                title={
                  isElectronMathTypeAvailable
                    ? "Xuất Word (MathType): Tự động chuyển đổi sang đối tượng MathType thật qua Electron"
                    : "Xuất Word (MathType): Giữ nguyên công thức LaTeX ($...$) sạch để Toggle TeX trong Word"
                }
              >
                {isElectronMathTypeAvailable && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                )}
                <span>Xuất Word (MathType)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={wordMathMode === "mathtype" && isExportingMathType}
              onClick={() => handleExportFullOriginalDossier()}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              title="Xuất trọn bộ: Ma trận (gộp ô) + Bảng đặc tả + Đề gốc + Đáp án & Lời giải chi tiết"
            >
              {wordMathMode === "mathtype" && isExportingMathType ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              <span>Xuất Hồ sơ Đề gốc (.docx)</span>
            </button>
            <button
              type="button"
              disabled={wordMathMode === "mathtype" && isExportingMathType}
              onClick={() => handleExportFourShuffledCodesWord()}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              title="Xuất tất cả 04 mã đề (mỗi mã đề 1 trang mới, đúng tiêu đề Sở) + Bảng đáp án tổng hợp 04 mã đề"
            >
              {wordMathMode === "mathtype" && isExportingMathType ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Xuất Bộ 04 Mã đề trộn (.docx)</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportFullOriginalDossier("no-tables")}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              title="Xuất Hồ sơ Đề gốc sang file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
            >
              <FileText className="w-4 h-4" />
              <span>Word (Không dạng bảng)</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportFullOriginalDossier("two-column")}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              title="Xuất Hồ sơ Đề gốc sang file Word (.docx) bố cục 2 cột tiết kiệm giấy in ấn"
            >
              <FileText className="w-4 h-4" />
              <span>Word 2 cột (Tiết kiệm giấy)</span>
            </button>
            <div className="flex items-center gap-1 flex-wrap bg-slate-800/80 p-1 rounded-xl border border-amber-400/30">
              <span className="text-[10px] font-bold text-amber-300 px-1.5 uppercase tracking-wide">
                Tải riêng từng mã:
              </span>
              {examCodes.map((code, idx) => {
                const labelCode = code.trim() || String(101 + idx);
                return (
                  <button
                    key={`${labelCode}_${idx}`}
                    type="button"
                    onClick={() => handleExportSingleShuffledCodeWord(idx)}
                    className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-amber-400 text-amber-200 hover:text-slate-950 border border-amber-400/40 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition-all"
                    title={`Tải file Word (.docx) riêng Mã đề ${labelCode} kèm đáp án & lời giải`}
                  >
                    <Download className="w-3 h-3" />
                    <span>Mã {labelCode}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Seamless Navigation Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("matrix")}
          className={`px-3 py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === "matrix"
              ? "bg-white text-indigo-700 shadow-xs ring-1 ring-indigo-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>1. Khung Ma trận</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("spec")}
          className={`px-3 py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === "spec"
              ? "bg-white text-blue-700 shadow-xs ring-1 ring-blue-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ClipboardList className="w-4 h-4 text-blue-600 shrink-0" />
          <span>2. Bảng Đặc tả</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("base_exam")}
          className={`px-3 py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === "base_exam"
              ? "bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            3. Đề gốc &amp; Lời giải {baseExam ? "✓" : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("shuffled_4")}
          className={`px-3 py-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            activeTab === "shuffled_4"
              ? "bg-white text-amber-800 shadow-xs ring-1 ring-amber-300"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Shuffle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>4. Bộ 04 Mã đề trộn</span>
        </button>
      </div>

      {/* Error Alert */}
      {genError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Thông báo xử lý</div>
            <div>{genError}</div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: KHUNG MA TRẬN                                                */}
      {/* =================================================================== */}
      {activeTab === "matrix" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-5">
          {/* HSG THPT Controls: Duration Switcher (150/180 min), 2-Day/2-Round Selector, Split-Time & No-Calc Notices, and 05 Lâm Đồng Variants */}
          {(rawTemplate.allowDurationChoices?.length ||
            rawTemplate.hsgVariants?.length ||
            rawTemplate.hsgSessions?.length ||
            rawTemplate.splitSessionNote ||
            rawTemplate.noCalculatorNote) && (
            <div className="rounded-xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/60 to-yellow-50/60 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-amber-950 uppercase tracking-wide">
                  <Award className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Cấu hình Thi HSG THPT — Thang điểm {String(template.totalPoints ?? 20).replace(".", ",")}
                  </span>
                </div>
                {rawTemplate.allowDurationChoices?.length ? (
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-bold text-amber-900">Thời gian làm bài:</span>
                    {rawTemplate.allowDurationChoices.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setSelectedDurationMinutes(mins)}
                        className={`px-2.5 py-1 rounded-lg font-extrabold cursor-pointer transition-all border ${
                          selectedDurationMinutes === mins
                            ? "bg-amber-600 text-white border-amber-600 shadow-2xs"
                            : "bg-white text-amber-900 border-amber-300 hover:bg-amber-100"
                        }`}
                      >
                        {mins} phút
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {rawTemplate.hsgSessions?.length ? (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-amber-900">
                    Chọn phạm vi đề thi cần sinh (Cả 2 {rawTemplate.id === "prov_gl_2026_toan12_hsg" ? "ngày" : "vòng"} hoặc tách lẻ từng {rawTemplate.id === "prov_gl_2026_toan12_hsg" ? "ngày" : "vòng"}):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {rawTemplate.hsgSessions.map((session) => {
                      const active = selectedHsgSession?.id === session.id;
                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => setSelectedHsgSessionId(session.id)}
                          className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-0.5 ${
                            active
                              ? "bg-rose-600 text-white border-rose-700 shadow-sm"
                              : "bg-white text-slate-800 border-amber-200 hover:border-rose-400 hover:bg-rose-50/50"
                          }`}
                        >
                          <div className="text-xs font-black">{session.shortTitle}</div>
                          <div
                            className={`text-[10px] font-semibold ${
                              active ? "text-rose-100" : "text-slate-500"
                            }`}
                          >
                            {session.essayPointsText}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedHsgSession && (
                    <div className="p-2.5 rounded-lg bg-white/90 border border-amber-200 text-xs text-slate-700 space-y-0.5">
                      <div className="font-bold text-slate-900">
                        Đang chọn: {selectedHsgSession.label} — {selectedHsgSession.totalPoints},0 điểm ({selectedHsgSession.essayCount} câu)
                      </div>
                      <div className="text-[11px] text-slate-600">{selectedHsgSession.summary}</div>
                    </div>
                  )}
                </div>
              ) : null}

              {rawTemplate.splitSessionNote && (
                <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950 font-semibold">
                  ⏱ {rawTemplate.splitSessionNote}
                </div>
              )}

              {rawTemplate.noCalculatorNote && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 font-bold">
                  ⚠ Quy định bắt buộc (tự động chèn cuối đề thi &amp; file Word): {rawTemplate.noCalculatorNote}
                </div>
              )}

              {rawTemplate.hsgVariants?.length ? (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-amber-900">
                    Chọn nhanh 05 Phương án ma trận chuẩn CV 1499 (áp dụng trực tiếp vào Bảng cấu trúc &amp; lệnh sinh đề AI):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {rawTemplate.hsgVariants.map((variant) => {
                      const active = selectedHsgVariant?.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedHsgVariantId(variant.id)}
                          className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                            active
                              ? "bg-amber-600 text-white border-amber-700 shadow-sm"
                              : "bg-white text-slate-800 border-amber-200 hover:border-amber-400 hover:bg-amber-50/70"
                          }`}
                        >
                          <div className="text-xs font-black">{variant.shortTitle}</div>
                          <div
                            className={`text-[10px] font-semibold ${
                              active ? "text-amber-100" : "text-amber-800"
                            }`}
                          >
                            {variant.gradeDistributionText}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {selectedHsgVariant && (
                    <div className="p-2.5 rounded-lg bg-white/90 border border-amber-200 text-xs text-slate-700 space-y-0.5">
                      <div className="font-bold text-slate-900">
                        Đang chọn: {selectedHsgVariant.label} ({selectedHsgVariant.gradeDistributionText} • {selectedHsgVariant.essayCount} câu TL)
                      </div>
                      <div>
                        <strong>TN NLC:</strong> {selectedHsgVariant.mcBreakdown} &nbsp;|&nbsp;{" "}
                        <strong>Đúng – Sai:</strong> {selectedHsgVariant.tfBreakdown} &nbsp;|&nbsp;{" "}
                        <strong>Tự luận:</strong> {selectedHsgVariant.essayBreakdown}
                      </div>
                      <div className="text-[11px] text-slate-500">{selectedHsgVariant.summary}</div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Structure Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {template.parts.map((part) => (
              <div
                key={part.key}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-indigo-800">
                    {part.shortLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-black">
                    {String(part.points).replace(".", ",")}đ
                  </span>
                </div>
                <div className="text-[11px] text-slate-700 font-semibold">
                  {part.questionCount} câu ({part.itemCount} lệnh/ý) • {part.pointPerItemText}
                </div>
                <div className="text-[11px] text-slate-500">
                  Phân bổ: {part.breakdownText}
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Quy tắc chấm điểm chuẩn {template.provinceShort}:</strong>{" "}
              {template.scoringSummaryNote}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDifficultyBoost((prev) => ({ ...prev, enabled: true }));
                  setActiveTab("base_exam");
                }}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
                title="Mở tùy chọn tăng mức độ đề dành cho HS Khá – Giỏi (chọn % tăng, Phần I/II/III hoặc câu/ý cụ thể)"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Tăng mức độ (HS Khá – Giỏi)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("base_exam")}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sang Sinh đề theo ma trận này</span>
              </button>
            </div>
          </div>

          {/* Merged-cell Matrix Table (Primary TT 27/89 OR 3-Competency Layout OR Standard 4-Format Layout) */}
          {template.primaryMatrix ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wide text-indigo-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{template.primaryMatrix.mainTable.title}</span>
                    </h4>
                    {template.primaryMatrix.mainTable.subtitle && (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {template.primaryMatrix.mainTable.subtitle}
                      </p>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-[10.5px] font-bold shrink-0">
                    {template.primaryMatrix.legalBasisBadge}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-300">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800">
                        <th rowSpan={2} className="border border-slate-300 px-3 py-2 text-left min-w-[210px]">
                          Mạch kiến thức, kĩ năng
                        </th>
                        <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-24 bg-slate-50">
                          Số câu /<br />Số điểm
                        </th>
                        <th colSpan={2} className="border border-slate-300 px-2 py-1.5 text-center bg-blue-50 text-blue-900">
                          Mức 1
                        </th>
                        <th colSpan={2} className="border border-slate-300 px-2 py-1.5 text-center bg-amber-50 text-amber-900">
                          Mức 2
                        </th>
                        <th colSpan={2} className="border border-slate-300 px-2 py-1.5 text-center bg-rose-50 text-rose-900">
                          Mức 3
                        </th>
                        <th colSpan={2} className="border border-slate-300 px-2 py-1.5 text-center bg-emerald-50 text-emerald-900">
                          Tổng
                        </th>
                        <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-24 bg-slate-200/70">
                          Tổng điểm
                        </th>
                      </tr>
                      <tr className="bg-slate-50 text-[11px] font-bold text-slate-600">
                        <th className="border border-slate-300 px-2 py-1 text-center">TN</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TL</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TN</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TL</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TN</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TL</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TN</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {template.primaryMatrix.mainTable.rows.map((r, rIdx) => (
                        <React.Fragment key={`pm_row_${rIdx}`}>
                          {r.topicGroup && (
                            <tr className="bg-indigo-100/90">
                              <td
                                colSpan={11}
                                className="border border-slate-300 px-3 py-2 font-black text-indigo-950 uppercase tracking-wide text-xs"
                              >
                                {r.topicGroup}
                              </td>
                            </tr>
                          )}
                          <tr className="bg-white hover:bg-slate-50/70">
                            <td
                              rowSpan={2}
                              className="border border-slate-300 px-3 py-2 font-bold text-slate-800 align-middle"
                            >
                              {r.unitTitle}
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-slate-700 bg-slate-50">
                              Số câu
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-blue-900">{r.countM1.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-blue-900">{r.countM1.tl || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-amber-900">{r.countM2.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-amber-900">{r.countM2.tl || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-rose-900">{r.countM3.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-semibold text-rose-900">{r.countM3.tl || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-black text-emerald-900 bg-emerald-50/40">{r.countTotal.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-black text-emerald-900 bg-emerald-50/40">{r.countTotal.tl || "0"}</td>
                            <td
                              rowSpan={2}
                              className="border border-slate-300 px-2 py-2 text-center font-black text-slate-900 bg-slate-50 align-middle"
                            >
                              {r.rowTotalPointsText}
                              {r.rowTotalPercentText && (
                                <div className="text-[10.5px] font-semibold text-slate-500">
                                  ({r.rowTotalPercentText})
                                </div>
                              )}
                            </td>
                          </tr>
                          <tr className="bg-amber-50/30 hover:bg-amber-50/60">
                            <td className="border border-slate-300 px-2 py-1.5 text-center italic font-semibold text-amber-900 bg-amber-50/60">
                              Số điểm
                            </td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center text-blue-900">{r.pointsM1.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center text-blue-900">{r.pointsM1.tl || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center text-amber-900">{r.pointsM2.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center text-amber-900">{r.pointsM2.tl || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center text-rose-900">{r.pointsM3.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center text-rose-900">{r.pointsM3.tl || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-emerald-900 bg-emerald-50/40">{r.pointsTotal.tn || "0"}</td>
                            <td className="border border-slate-300 px-2 py-1.5 text-center font-bold text-emerald-900 bg-emerald-50/40">{r.pointsTotal.tl || "0"}</td>
                          </tr>
                        </React.Fragment>
                      ))}
                      {/* Footer 1: Tổng số câu */}
                      <tr className="bg-indigo-50/90 font-black text-slate-900">
                        <td colSpan={2} className="border border-slate-300 px-3 py-2 text-center">
                          Tổng số câu
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.primaryMatrix.mainTable.footerCounts.m1.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.primaryMatrix.mainTable.footerCounts.m1.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.primaryMatrix.mainTable.footerCounts.m2.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.primaryMatrix.mainTable.footerCounts.m2.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-rose-900">{template.primaryMatrix.mainTable.footerCounts.m3.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-rose-900">{template.primaryMatrix.mainTable.footerCounts.m3.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.primaryMatrix.mainTable.footerCounts.total.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.primaryMatrix.mainTable.footerCounts.total.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center bg-indigo-100 text-indigo-950">
                          {template.primaryMatrix.mainTable.footerCounts.totalQuestionsText}
                        </td>
                      </tr>
                      {/* Footer 2: Tổng số điểm */}
                      <tr className="bg-amber-50/90 font-black text-slate-900">
                        <td colSpan={2} className="border border-slate-300 px-3 py-2 text-center">
                          Tổng số điểm
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.primaryMatrix.mainTable.footerPoints.m1.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.primaryMatrix.mainTable.footerPoints.m1.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.primaryMatrix.mainTable.footerPoints.m2.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.primaryMatrix.mainTable.footerPoints.m2.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-rose-900">{template.primaryMatrix.mainTable.footerPoints.m3.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-rose-900">{template.primaryMatrix.mainTable.footerPoints.m3.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.primaryMatrix.mainTable.footerPoints.total.tn}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.primaryMatrix.mainTable.footerPoints.total.tl}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center bg-amber-100 text-amber-950">
                          {template.primaryMatrix.mainTable.footerPoints.totalPointsText}
                        </td>
                      </tr>
                      {/* Footer 3: Tỉ lệ % theo mức độ */}
                      <tr className="bg-emerald-50/90 font-black text-emerald-950">
                        <td colSpan={2} className="border border-slate-300 px-3 py-2 text-center">
                          Tỉ lệ % theo mức độ
                        </td>
                        <td colSpan={2} className="border border-slate-300 px-2 py-2 text-center text-blue-900">
                          Mức 1: {template.primaryMatrix.mainTable.footerPercents.m1Text}
                        </td>
                        <td colSpan={2} className="border border-slate-300 px-2 py-2 text-center text-amber-900">
                          Mức 2: {template.primaryMatrix.mainTable.footerPercents.m2Text}
                        </td>
                        <td colSpan={2} className="border border-slate-300 px-2 py-2 text-center text-rose-900">
                          Mức 3: {template.primaryMatrix.mainTable.footerPercents.m3Text}
                        </td>
                        <td colSpan={3} className="border border-slate-300 px-2 py-2 text-center text-emerald-950">
                          Tổng: {template.primaryMatrix.mainTable.footerPercents.totalText}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bảng 2: Ma trận Phần Viết 10,0đ (Tiếng Việt Lớp 5) */}
              {template.primaryMatrix.writingTable && (
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wide text-emerald-900 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{template.primaryMatrix.writingTable.title}</span>
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-emerald-300">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-emerald-50 text-emerald-950">
                          <th className="border border-slate-300 px-3 py-2 text-left w-[42%]">
                            Nội dung đánh giá Phần Viết
                          </th>
                          <th className="border border-slate-300 px-3 py-2 text-center w-[14%]">
                            Số câu
                          </th>
                          <th className="border border-slate-300 px-3 py-2 text-center w-[14%]">
                            Thang điểm
                          </th>
                          <th className="border border-slate-300 px-3 py-2 text-left">
                            Phạm vi &amp; yêu cầu đánh giá
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="bg-white">
                          <td className="border border-slate-300 px-3 py-2.5 font-bold text-slate-900">
                            {template.primaryMatrix.writingTable.taskTitle}
                          </td>
                          <td className="border border-slate-300 px-3 py-2.5 text-center font-black text-indigo-800">
                            {template.primaryMatrix.writingTable.questionCountText}
                          </td>
                          <td className="border border-slate-300 px-3 py-2.5 text-center font-black text-emerald-700">
                            {template.primaryMatrix.writingTable.pointsText}
                          </td>
                          <td className="border border-slate-300 px-3 py-2.5 text-slate-700 leading-relaxed">
                            {template.primaryMatrix.writingTable.scopeNote}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  {template.primaryMatrix.writingTable.readingAloudNote && (
                    <div className="p-3 rounded-xl bg-sky-50/80 border border-sky-200 text-xs text-sky-950 font-medium">
                      <strong>Thang điểm tổng hợp Tiếng Việt 5:</strong>{" "}
                      {template.primaryMatrix.writingTable.readingAloudNote}
                    </div>
                  )}
                </div>
              )}

              {/* Quick link to 10-question spec table for Toán 5 */}
              {template.primaryMatrix.questionSpecs && template.primaryMatrix.questionSpecs.length > 0 && (
                <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950">
                  <span>
                    <strong>Bản đặc tả chi tiết vị trí {template.primaryMatrix.questionSpecs.length} câu hỏi (Câu 1 đến Câu {template.primaryMatrix.questionSpecs.length})</strong> đã được tích hợp đầy đủ tại tab <strong>2. Bảng Đặc tả</strong> và tự động xuất kèm trong file Word (`.docx`).
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("spec")}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Xem Đặc tả Câu 1–{template.primaryMatrix.questionSpecs.length}
                  </button>
                </div>
              )}
            </div>
          ) : template.competencyMatrix?.enabled ? (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-10">
                        TT
                      </th>
                      <th rowSpan={2} className="border border-slate-300 px-3 py-2 text-left min-w-[170px]">
                        Chủ đề / Chương
                      </th>
                      <th rowSpan={2} className="border border-slate-300 px-3 py-2 text-left min-w-[180px]">
                        Nội dung / Đơn vị kiến thức
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-sky-50 text-sky-900">
                        Tư duy &amp; Lập luận (TD)
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-indigo-50 text-indigo-900">
                        Giải quyết vấn đề (GQ)
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-emerald-50 text-emerald-900">
                        Mô hình hóa Toán học (MH)
                      </th>
                      <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-24 bg-slate-200/70">
                        Lệnh / Điểm (%)
                      </th>
                    </tr>
                    <tr className="bg-slate-50 text-[11px] font-bold text-slate-600">
                      <th className="border border-slate-300 px-2 py-1 text-center bg-sky-50/40">Biết</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-sky-50/40">Hiểu</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-sky-50/40">VD</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-indigo-50/40">Biết</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-indigo-50/40">Hiểu</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-indigo-50/40">VD</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-emerald-50/40">Biết</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-emerald-50/40">Hiểu</th>
                      <th className="border border-slate-300 px-2 py-1 text-center bg-emerald-50/40">VD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chapters.map((ch, cIdx) =>
                      ch.units.map((u, uIdx) => {
                        const cc = u.competencyCells || {};
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/80">
                            {uIdx === 0 && (
                              <>
                                <td
                                  rowSpan={ch.units.length}
                                  className="border border-slate-300 px-2 py-2 text-center font-bold bg-slate-50/50 align-middle"
                                >
                                  {cIdx + 1}
                                </td>
                                <td
                                  rowSpan={ch.units.length}
                                  className="border border-slate-300 px-3 py-2 font-bold text-slate-800 bg-slate-50/50 align-middle"
                                >
                                  {ch.chapterTitle}
                                </td>
                              </>
                            )}
                            <td className="border border-slate-300 px-3 py-2 text-slate-700">
                              <div className="font-semibold">{u.unitTitle}</div>
                              {u.competencyNote && (
                                <div className="text-[10.5px] text-amber-800 bg-amber-50/80 px-1.5 py-0.5 rounded mt-1 border border-amber-200/70">
                                  ★ {u.competencyNote}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-sky-900">
                              {cc.td?.nb || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-sky-900">
                              {cc.td?.th || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-sky-900">
                              {cc.td?.vd || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-indigo-900">
                              {cc.gq?.nb || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-indigo-900">
                              {cc.gq?.th || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-indigo-900">
                              {cc.gq?.vd || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-emerald-900">
                              {cc.mh?.nb || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-emerald-900">
                              {cc.mh?.th || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-emerald-900">
                              {cc.mh?.vd || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-black text-slate-900 bg-slate-50">
                              <div>{cc.commandsText || ""}</div>
                              {u.pointsText && (
                                <div className="text-[11px] font-bold text-indigo-700">
                                  {u.pointsText}
                                </div>
                              )}
                              <div className="text-[10px] font-semibold text-slate-500">
                                ({u.percentText})
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}

                    {/* 3 Required Total Footer Rows for Lang Son Competency Matrix */}
                    <tr className="bg-slate-100 font-extrabold text-slate-900">
                      <td colSpan={3} className="border border-slate-300 px-3 py-2 text-center">
                        Tổng số lệnh
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                        {template.competencyMatrix.footerCommandTotals.td.nb || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                        {template.competencyMatrix.footerCommandTotals.td.th || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                        {template.competencyMatrix.footerCommandTotals.td.vd || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                        {template.competencyMatrix.footerCommandTotals.gq.nb || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                        {template.competencyMatrix.footerCommandTotals.gq.th || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                        {template.competencyMatrix.footerCommandTotals.gq.vd || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                        {template.competencyMatrix.footerCommandTotals.mh.nb || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                        {template.competencyMatrix.footerCommandTotals.mh.th || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                        {template.competencyMatrix.footerCommandTotals.mh.vd || "—"}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center bg-slate-200/80">
                        {template.competencyMatrix.footerCommandTotals.totalText}
                      </td>
                    </tr>
                    {template.competencyMatrix.footerPointTotals && (
                      <tr className="bg-slate-50 font-extrabold text-slate-800">
                        <td colSpan={3} className="border border-slate-300 px-3 py-2 text-center">
                          Tổng số điểm
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                          {template.competencyMatrix.footerPointTotals.td.nb || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                          {template.competencyMatrix.footerPointTotals.td.th || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                          {template.competencyMatrix.footerPointTotals.td.vd || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                          {template.competencyMatrix.footerPointTotals.gq.nb || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                          {template.competencyMatrix.footerPointTotals.gq.th || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                          {template.competencyMatrix.footerPointTotals.gq.vd || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                          {template.competencyMatrix.footerPointTotals.mh.nb || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                          {template.competencyMatrix.footerPointTotals.mh.th || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                          {template.competencyMatrix.footerPointTotals.mh.vd || "—"}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center bg-slate-200/70">
                          {template.competencyMatrix.footerPointTotals.totalText}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-indigo-50/90 font-black text-slate-900">
                      <td colSpan={3} className="border border-slate-300 px-3 py-2 text-center">
                        Tổng theo Năng lực (TD / GQ / MH)
                      </td>
                      <td colSpan={3} className="border border-slate-300 px-2 py-2 text-center text-sky-900">
                        TD: {template.competencyMatrix.footerCompetencySummary.tdText}
                      </td>
                      <td colSpan={3} className="border border-slate-300 px-2 py-2 text-center text-indigo-900">
                        GQ: {template.competencyMatrix.footerCompetencySummary.gqText}
                      </td>
                      <td colSpan={3} className="border border-slate-300 px-2 py-2 text-center text-emerald-900">
                        MH: {template.competencyMatrix.footerCompetencySummary.mhText}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-indigo-950">
                        {template.competencyMatrix.footerCompetencySummary.totalText}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/90 font-black text-emerald-950">
                      <td colSpan={3} className="border border-slate-300 px-3 py-2 text-center">
                        {template.competencyMatrix.footerLevelRowLabel || "Tổng theo cấp độ tư duy (40 – 40 – 20)"}
                      </td>
                      <td colSpan={10} className="border border-slate-300 px-3 py-2 text-center">
                        {template.competencyMatrix.footerLevelSummaryText}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Special Notes Box for ĐS* & MH >= 30% */}
              <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-300 text-xs text-amber-950 space-y-1.5">
                <div className="font-black text-amber-900 flex items-center gap-1.5 uppercase tracking-wide">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Ghi chú đặc thù Ma trận 3 Năng lực ({template.departmentHeader})</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 leading-relaxed">
                  {template.competencyMatrix.specialNotes.map((note, idx) => (
                    <li key={idx} className="font-medium">
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-300">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-10">
                      TT
                    </th>
                    <th rowSpan={2} className="border border-slate-300 px-3 py-2 text-left min-w-[170px]">
                      Chương / Chủ đề
                    </th>
                    <th rowSpan={2} className="border border-slate-300 px-3 py-2 text-left min-w-[190px]">
                      Nội dung / Đơn vị kiến thức
                    </th>
                    {template.hasMC !== false && (
                      <th colSpan={template.hasFourLevels ? 4 : 3} className="border border-slate-300 px-2 py-1.5 text-center bg-blue-50/80 text-blue-900">
                        TNKQ (NLC)
                      </th>
                    )}
                    {template.hasTF && (
                      <th colSpan={template.hasFourLevels ? 4 : 3} className="border border-slate-300 px-2 py-1.5 text-center bg-purple-50/80 text-purple-900">
                        Đúng – Sai
                      </th>
                    )}
                    {template.hasSA && (
                      <th colSpan={template.hasFourLevels ? 4 : 3} className="border border-slate-300 px-2 py-1.5 text-center bg-amber-50/80 text-amber-900">
                        Trả lời ngắn
                      </th>
                    )}
                    {template.hasEssay && (
                      <th colSpan={template.hasFourLevels ? 4 : 3} className="border border-slate-300 px-2 py-1.5 text-center bg-emerald-50/80 text-emerald-900">
                        Tự luận
                      </th>
                    )}
                    <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-20 bg-slate-200/70">
                      Tỉ lệ %
                    </th>
                  </tr>
                  <tr className="bg-slate-50 text-[11px] font-bold text-slate-600">
                    {template.hasMC !== false && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                        {template.hasFourLevels && (
                          <th className="border border-slate-300 px-2 py-1 text-center text-rose-700">VDC</th>
                        )}
                      </>
                    )}
                    {template.hasTF && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                        {template.hasFourLevels && (
                          <th className="border border-slate-300 px-2 py-1 text-center text-rose-700">VDC</th>
                        )}
                      </>
                    )}
                    {template.hasSA && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                        {template.hasFourLevels && (
                          <th className="border border-slate-300 px-2 py-1 text-center text-rose-700">VDC</th>
                        )}
                      </>
                    )}
                    {template.hasEssay && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                        {template.hasFourLevels && (
                          <th className="border border-slate-300 px-2 py-1 text-center text-rose-700">VDC</th>
                        )}
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {chapters.map((ch, cIdx) => {
                    const lvlCount = template.hasFourLevels ? 4 : 3;
                    const matrixColSpan =
                      3 +
                      (template.hasMC !== false ? lvlCount : 0) +
                      (template.hasTF ? lvlCount : 0) +
                      (template.hasSA ? lvlCount : 0) +
                      (template.hasEssay ? lvlCount : 0) +
                      1;
                    const stageBanner = ch.units[0]?.stageHeader;
                    return (
                      <React.Fragment key={`ch_${ch.chapterOrder}_${cIdx}`}>
                        {stageBanner && (
                          <tr className="bg-indigo-100/90">
                            <td
                              colSpan={matrixColSpan}
                              className="border border-slate-300 px-3 py-2 font-black text-indigo-950 uppercase tracking-wide text-xs"
                            >
                              {stageBanner}
                            </td>
                          </tr>
                        )}
                        {ch.units.map((u, uIdx) => (
                      <tr key={u.id} className="hover:bg-slate-50/80">
                        {uIdx === 0 && (
                          <>
                            <td
                              rowSpan={ch.units.length}
                              className="border border-slate-300 px-2 py-2 text-center font-bold bg-slate-50/50 align-middle"
                            >
                              {cIdx + 1}
                            </td>
                            <td
                              rowSpan={ch.units.length}
                              className="border border-slate-300 px-3 py-2 font-bold text-slate-800 bg-slate-50/50 align-middle"
                            >
                              {ch.chapterTitle}
                            </td>
                          </>
                        )}
                        <td className="border border-slate-300 px-3 py-2 text-slate-700">
                          <div className="font-semibold">{u.unitTitle}</div>
                          {u.competencyNote && (
                            <div className="text-[10.5px] text-indigo-700 mt-0.5 italic">
                              ★ {u.competencyNote}
                            </div>
                          )}
                        </td>
                        {template.hasMC !== false && (
                          <>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-blue-900">
                              {u.mc.nb || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-blue-900">
                              {u.mc.th || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-blue-900">
                              {u.mc.vd || ""}
                            </td>
                            {template.hasFourLevels && (
                              <td className="border border-slate-300 px-2 py-2 text-center font-bold text-rose-700">
                                {u.mc.vdc || ""}
                              </td>
                            )}
                          </>
                        )}
                        {template.hasTF && !u.tfMergedSkip && (
                          <>
                            <td
                              rowSpan={u.tfRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center font-medium text-purple-900 ${
                                u.tfRowSpan && u.tfRowSpan > 1 ? "align-middle bg-purple-50/40 font-bold" : ""
                              }`}
                            >
                              {u.tf.nb || ""}
                            </td>
                            <td
                              rowSpan={u.tfRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center font-medium text-purple-900 ${
                                u.tfRowSpan && u.tfRowSpan > 1 ? "align-middle bg-purple-50/40 font-bold" : ""
                              }`}
                            >
                              {u.tf.th || ""}
                            </td>
                            <td
                              rowSpan={u.tfRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center font-medium text-purple-900 ${
                                u.tfRowSpan && u.tfRowSpan > 1 ? "align-middle bg-purple-50/40 font-bold" : ""
                              }`}
                            >
                              {u.tf.vd || ""}
                            </td>
                            {template.hasFourLevels && (
                              <td
                                rowSpan={u.tfRowSpan}
                                className={`border border-slate-300 px-2 py-2 text-center font-bold text-rose-700 ${
                                  u.tfRowSpan && u.tfRowSpan > 1 ? "align-middle bg-purple-50/40" : ""
                                }`}
                              >
                                {u.tf.vdc || ""}
                              </td>
                            )}
                          </>
                        )}
                        {template.hasSA && !u.saMergedSkip && (
                          <>
                            <td
                              rowSpan={u.saRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center font-medium text-amber-900 ${
                                u.saRowSpan && u.saRowSpan > 1 ? "align-middle bg-amber-50/40 font-bold" : ""
                              }`}
                            >
                              {u.sa.nb || ""}
                            </td>
                            <td
                              rowSpan={u.saRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center font-medium text-amber-900 ${
                                u.saRowSpan && u.saRowSpan > 1 ? "align-middle bg-amber-50/40 font-bold" : ""
                              }`}
                            >
                              {u.sa.th || ""}
                            </td>
                            <td
                              rowSpan={u.saRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center font-medium text-amber-900 ${
                                u.saRowSpan && u.saRowSpan > 1 ? "align-middle bg-amber-50/40 font-bold" : ""
                              }`}
                            >
                              {u.sa.vd || ""}
                            </td>
                            {template.hasFourLevels && (
                              <td
                                rowSpan={u.saRowSpan}
                                className={`border border-slate-300 px-2 py-2 text-center font-bold text-rose-700 ${
                                  u.saRowSpan && u.saRowSpan > 1 ? "align-middle bg-amber-50/40" : ""
                                }`}
                              >
                                {u.sa.vdc || ""}
                              </td>
                            )}
                          </>
                        )}
                        {template.hasEssay && !u.essayMergedSkip && (
                          <>
                            <td
                              rowSpan={u.essayRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center text-emerald-900 ${
                                u.boldEssay ? "font-black" : "font-medium"
                              } ${u.essayRowSpan && u.essayRowSpan > 1 ? "align-middle bg-emerald-50/40" : ""}`}
                            >
                              {u.essay.nb || ""}
                            </td>
                            <td
                              rowSpan={u.essayRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center text-emerald-900 ${
                                u.boldEssay ? "font-black" : "font-medium"
                              } ${u.essayRowSpan && u.essayRowSpan > 1 ? "align-middle bg-emerald-50/40" : ""}`}
                            >
                              {u.essay.th || ""}
                            </td>
                            <td
                              rowSpan={u.essayRowSpan}
                              className={`border border-slate-300 px-2 py-2 text-center text-emerald-900 ${
                                u.boldEssay ? "font-black" : "font-medium"
                              } ${u.essayRowSpan && u.essayRowSpan > 1 ? "align-middle bg-emerald-50/40" : ""}`}
                            >
                              {u.essay.vd || ""}
                            </td>
                            {template.hasFourLevels && (
                              <td
                                rowSpan={u.essayRowSpan}
                                className={`border border-slate-300 px-2 py-2 text-center font-black text-rose-700 ${
                                  u.essayRowSpan && u.essayRowSpan > 1 ? "align-middle bg-emerald-50/40" : ""
                                }`}
                              >
                                {u.essay.vdc || ""}
                              </td>
                            )}
                          </>
                        )}
                        {!u.percentMergedSkip && (
                          <td
                            rowSpan={u.percentRowSpan}
                            className={`border border-slate-300 px-2 py-2 text-center font-black text-slate-900 bg-slate-50 ${
                              u.percentRowSpan && u.percentRowSpan > 1 ? "align-middle" : ""
                            }`}
                          >
                            {u.percentText}
                            {u.pointsText && (
                              <div className="text-[10px] font-semibold text-slate-500">
                                ({u.pointsText})
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Mandatory Selection Notes Box (e.g., Tây Ninh 1*, 1**, 1***) */}
          {template.selectionNotes && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 space-y-2 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-black text-amber-950 uppercase tracking-wide">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{template.selectionNotes.title}</span>
              </div>
              <div className="space-y-1.5">
                {template.selectionNotes.items.map((item) => (
                  <div
                    key={item.symbol}
                    className="flex items-start gap-2 text-xs text-slate-800 leading-relaxed"
                  >
                    <span className="px-2 py-0.5 rounded-md bg-amber-600 text-white font-black text-[11px] shrink-0">
                      {item.symbol}
                    </span>
                    <span>{item.rule}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5-Competency × 3-Level Matrix Table (Đồng Nai KH 7209) */}
          {template.fiveCompetencyMatrix && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wide text-indigo-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                {template.fiveCompetencyMatrix.title}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-10">
                        TT
                      </th>
                      <th rowSpan={2} className="border border-slate-300 px-3 py-2 text-left min-w-[210px]">
                        Năng lực Toán học
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-blue-50/80 text-blue-900">
                        Phần 1 (NLC)
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-purple-50/80 text-purple-900">
                        Phần 2 (Đúng/Sai)
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-amber-50/80 text-amber-900">
                        Phần 3 (TLN)
                      </th>
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-emerald-50/80 text-emerald-900">
                        Phần 4 (Tự luận)
                      </th>
                      <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-20 bg-slate-200/70">
                        Tổng lệnh
                      </th>
                    </tr>
                    <tr className="bg-slate-50 text-[11px] font-bold text-slate-600">
                      <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                      <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {template.fiveCompetencyMatrix.rows.map((r) => (
                      <tr key={r.order} className="hover:bg-slate-50/80">
                        <td className="border border-slate-300 px-2 py-2 text-center font-bold bg-slate-50/60">
                          {r.order}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-bold text-slate-800">
                          {r.competencyName}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-blue-900">{r.p1.nb || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-blue-900">{r.p1.th || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-blue-900">{r.p1.vd || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-purple-900">{r.p2.nb || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-purple-900">{r.p2.th || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-purple-900">{r.p2.vd || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-amber-900">{r.p3.nb || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-amber-900">{r.p3.th || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-semibold text-amber-900">{r.p3.vd || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-bold text-emerald-900">{r.p4.nb || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-bold text-emerald-900">{r.p4.th || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-bold text-emerald-900">{r.p4.vd || ""}</td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-black bg-slate-50 text-indigo-900">
                          {r.totalCommands}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-indigo-50/90 font-black text-slate-900">
                      <td colSpan={2} className="border border-slate-300 px-3 py-2 text-center">
                        Tổng theo dạng thức &amp; cấp độ
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.fiveCompetencyMatrix.totals.p1.nb}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.fiveCompetencyMatrix.totals.p1.th}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-blue-900">{template.fiveCompetencyMatrix.totals.p1.vd}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-purple-900">{template.fiveCompetencyMatrix.totals.p2.nb}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-purple-900">{template.fiveCompetencyMatrix.totals.p2.th}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-purple-900">{template.fiveCompetencyMatrix.totals.p2.vd}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.fiveCompetencyMatrix.totals.p3.nb}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.fiveCompetencyMatrix.totals.p3.th}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-amber-900">{template.fiveCompetencyMatrix.totals.p3.vd}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.fiveCompetencyMatrix.totals.p4.nb}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.fiveCompetencyMatrix.totals.p4.th}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center text-emerald-900">{template.fiveCompetencyMatrix.totals.p4.vd}</td>
                      <td className="border border-slate-300 px-2 py-2 text-center bg-indigo-100 text-indigo-950">
                        {template.fiveCompetencyMatrix.totals.totalCommands}
                      </td>
                    </tr>
                    <tr className="bg-emerald-50/90 font-black text-emerald-950">
                      <td colSpan={2} className="border border-slate-300 px-3 py-2 text-center">
                        Tổng theo 3 cấp độ (NB–TH–VD)
                      </td>
                      <td colSpan={13} className="border border-slate-300 px-3 py-2 text-center">
                        {template.fiveCompetencyMatrix.totals.levelSummaryText}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Summary Sub-table at bottom of Matrix */}
          {template.summarySubTable && template.summarySubTable.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-indigo-600" />
                Bảng phụ tổng hợp số lệnh, điểm số &amp; tỉ lệ mức độ đánh giá
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-indigo-50 text-indigo-950">
                      <th className="border border-slate-300 px-3 py-2 text-left">Mức độ</th>
                      <th className="border border-slate-300 px-3 py-2 text-left">
                        Chi tiết số lượng lệnh hỏi theo dạng thức
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center w-24">
                        Tổng điểm
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center w-24">
                        Tỉ lệ %
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {template.summarySubTable.map((row, idx) => (
                      <tr
                        key={row.levelLabel}
                        className={
                          idx === template.summarySubTable!.length - 1
                            ? "bg-slate-100 font-black"
                            : "bg-white"
                        }
                      >
                        <td className="border border-slate-300 px-3 py-2 font-bold">
                          {row.levelLabel}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          {row.detailText}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center font-bold text-emerald-700">
                          {row.pointsText}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center font-bold text-indigo-700">
                          {row.percentText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: BẢNG ĐẶC TẢ KĨ THUẬT                                         */}
      {/* =================================================================== */}
      {activeTab === "spec" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                BẢNG ĐẶC TẢ KĨ THUẬT — {template.examTitle}
              </h3>
              <p className="text-xs text-slate-500">
                Đầy đủ Yêu cầu cần đạt theo GDPT 2018, phân bổ mã câu/lệnh{template.hasCompetencyCodes ? " và mã Năng lực Toán học (TD/GQ/MH)" : ""}.
              </p>
            </div>
          </div>

          {/* Primary 10-Question Exact Position Spec Table (Toán 5 TP. Huế — Câu 1 đến Câu 10) */}
          {template.primaryMatrix?.questionSpecs && template.primaryMatrix.questionSpecs.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-indigo-950 uppercase tracking-wide">
                <ClipboardList className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>
                  Bản đặc tả chi tiết – Vị trí từng câu hỏi trong đề (Câu 1 đến Câu {template.primaryMatrix.questionSpecs.length})
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-indigo-200">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-indigo-50 text-indigo-950">
                      <th className="border border-slate-300 px-2 py-2 text-center w-16">Câu</th>
                      <th className="border border-slate-300 px-2 py-2 text-center w-20">Hình thức</th>
                      <th className="border border-slate-300 px-2 py-2 text-center w-20">Mức độ</th>
                      <th className="border border-slate-300 px-2 py-2 text-center w-16">Điểm</th>
                      <th className="border border-slate-300 px-3 py-2 text-left w-52">Mạch kiến thức</th>
                      <th className="border border-slate-300 px-3 py-2 text-left">Yêu cầu cần đạt cụ thể</th>
                    </tr>
                  </thead>
                  <tbody>
                    {template.primaryMatrix.questionSpecs.map((q) => (
                      <tr key={q.questionNo} className="hover:bg-slate-50/70 bg-white">
                        <td className="border border-slate-300 px-2 py-2 text-center font-black text-slate-900">
                          {q.questionNo}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${
                              q.format === "TN"
                                ? "bg-blue-50 text-blue-800 border border-blue-200"
                                : "bg-emerald-50 text-emerald-900 border border-emerald-300"
                            }`}
                          >
                            {q.format}
                          </span>
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${
                              q.level === "Mức 1"
                                ? "bg-sky-50 text-sky-900"
                                : q.level === "Mức 2"
                                ? "bg-amber-50 text-amber-900"
                                : "bg-rose-50 text-rose-900"
                            }`}
                          >
                            {q.level}
                          </span>
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-black text-emerald-700">
                          {q.pointsText}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-800">
                          {q.topic}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-slate-700 leading-relaxed">
                          {q.requirement}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-300">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border border-slate-300 px-2 py-2 text-center w-10">TT</th>
                  <th className="border border-slate-300 px-3 py-2 text-left w-48">
                    Chương / Chủ đề
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left w-52">
                    Đơn vị kiến thức
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Mức độ đánh giá &amp; Yêu cầu cần đạt
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left w-60">
                    Mã câu / Lệnh hỏi {template.hasCompetencyCodes ? "& Năng lực" : ""}
                  </th>
                </tr>
              </thead>
              <tbody>
                {chapters.map((ch, cIdx) =>
                  ch.units.map((u, uIdx) => {
                    const distBadges: Array<{ tag: string; text: string; bold?: boolean; color: string }> = [];
                    const pushFormat = (
                      tag: string,
                      spec: { nb?: string; th?: string; vd?: string; vdc?: string },
                      color: string,
                      bold = false
                    ) => {
                      const segs = [
                        spec.nb ? `NB: ${spec.nb}` : "",
                        spec.th ? `TH: ${spec.th}` : "",
                        spec.vd ? `VD: ${spec.vd}` : "",
                        spec.vdc ? `VDC: ${spec.vdc}` : "",
                      ].filter(Boolean);
                      if (segs.length > 0) {
                        distBadges.push({ tag, text: segs.join(" | "), bold, color });
                      }
                    };
                    pushFormat("NLC", u.mc, "bg-blue-50 text-blue-800 border-blue-200");
                    if (template.hasTF) {
                      if (u.tfMergedSkip) {
                        distBadges.push({
                          tag: "Đ/S",
                          text: template.optionalSelectionRules
                            ? "Phân bổ chung của Chương (1 câu = 4 ý: 2 NB | 2 TH)"
                            : "Gộp ô chung Nội dung 1 (3 câu = 12 ý: 5 NB | 5 TH | 2 VD)",
                          color: "bg-purple-50 text-purple-800 border-purple-200",
                        });
                      } else {
                        pushFormat(
                          u.tfRowSpan && u.tfRowSpan > 1
                            ? template.optionalSelectionRules
                              ? "Đ/S (Chung Chương)"
                              : "Đ/S (Gộp ND1+ND2)"
                            : "Đ/S",
                          u.tf,
                          "bg-purple-50 text-purple-800 border-purple-200"
                        );
                      }
                    }
                    if (template.hasSA && !u.saMergedSkip)
                      pushFormat(
                        u.saRowSpan && u.saRowSpan > 1 ? "TLN (Chung Chương)" : "TLN",
                        u.sa,
                        "bg-amber-50 text-amber-800 border-amber-200"
                      );
                    if (template.hasEssay && !u.essayMergedSkip)
                      pushFormat(
                        u.essayRowSpan && u.essayRowSpan > 1 ? "TL (Chung Chương)" : "TL",
                        u.essay,
                        "bg-emerald-50 text-emerald-900 border-emerald-300",
                        Boolean(u.boldEssay)
                      );
                    if (u.competencyCells) {
                      pushFormat("TD", u.competencyCells.td || {}, "bg-sky-50 text-sky-900 border-sky-200");
                      pushFormat("GQ", u.competencyCells.gq || {}, "bg-indigo-50 text-indigo-900 border-indigo-200");
                      pushFormat("MH", u.competencyCells.mh || {}, "bg-emerald-50 text-emerald-900 border-emerald-200");
                    }

                    return (
                      <React.Fragment key={u.id}>
                        {uIdx === 0 && u.stageHeader && (
                          <tr className="bg-indigo-100/90">
                            <td
                              colSpan={5}
                              className="border border-slate-300 px-3 py-2 font-black text-indigo-950 uppercase tracking-wide text-xs"
                            >
                              {u.stageHeader}
                            </td>
                          </tr>
                        )}
                        <tr className="hover:bg-slate-50/70">
                        {uIdx === 0 && (
                          <>
                            <td
                              rowSpan={ch.units.length}
                              className="border border-slate-300 px-2 py-2 text-center font-bold bg-slate-50/60 align-middle"
                            >
                              {cIdx + 1}
                            </td>
                            <td
                              rowSpan={ch.units.length}
                              className="border border-slate-300 px-3 py-2 font-bold text-slate-800 bg-slate-50/60 align-middle"
                            >
                              {ch.chapterTitle}
                            </td>
                          </>
                        )}
                        <td className="border border-slate-300 px-3 py-2 font-semibold text-slate-800">
                          {u.unitTitle}
                          <div className="text-[10.5px] font-bold text-indigo-700 mt-0.5">
                            Tỉ trọng: {u.percentText} {u.pointsText ? `(${u.pointsText})` : ""}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-3 py-2 space-y-1.5 text-slate-700">
                          {u.specNB && (
                            <div>
                              <span className="font-bold text-blue-800">Nhận biết: </span>
                              <span className="inline">
                                <MarkdownRenderer content={u.specNB} />
                              </span>
                            </div>
                          )}
                          {u.specTH && (
                            <div>
                              <span className="font-bold text-amber-800">Thông hiểu: </span>
                              <span className="inline">
                                <MarkdownRenderer content={u.specTH} />
                              </span>
                            </div>
                          )}
                          {u.specVD && (
                            <div>
                              <span className="font-bold text-rose-800">Vận dụng: </span>
                              <span className="inline">
                                <MarkdownRenderer content={u.specVD} />
                              </span>
                            </div>
                          )}
                          {u.specVDC && (
                            <div>
                              <span className="font-bold text-purple-900">Vận dụng cao: </span>
                              <span className="inline">
                                <MarkdownRenderer content={u.specVDC} />
                              </span>
                            </div>
                          )}
                          {u.competencyNote && (
                            <div className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-1 rounded border border-indigo-100">
                              ★ {u.competencyNote}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 space-y-1">
                          {distBadges.length === 0 ? (
                            <span className="text-slate-400 font-mono">0</span>
                          ) : (
                            distBadges.map((b) => (
                              <div
                                key={b.tag}
                                className={`px-2 py-1 rounded border text-[11px] ${b.color} ${
                                  b.bold ? "font-black" : "font-medium"
                                }`}
                              >
                                <span className="font-black mr-1">{b.tag}:</span>
                                {b.text}
                              </div>
                            ))
                          )}
                        </td>
                      </tr>
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {template.referenceExamStyle && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black text-indigo-950 uppercase tracking-wide">
                <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Khuôn mẫu cấu trúc từng câu — {template.referenceExamStyle.codeTitle}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {template.referenceExamStyle.sections.map((sec) => (
                  <div
                    key={sec.partLabel}
                    className="bg-white rounded-lg border border-indigo-200/80 p-3 text-xs space-y-1 shadow-2xs"
                  >
                    <div className="font-black text-indigo-900">{sec.partLabel}</div>
                    <div className="text-slate-700 leading-relaxed">
                      <MarkdownRenderer content={sec.guidance} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: ĐỀ GỐC & LỜI GIẢI CHI TIẾT (GEMINI API BYOK)                 */}
      {/* =================================================================== */}
      {activeTab === "base_exam" && (
        <div className="space-y-4">
          {/* Generator Control Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Sinh Đề gốc &amp; Lời giải chuẩn 100% Đặc tả {template.provinceShort}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tự động truyền chính xác từng mã câu/lệnh, ràng buộc liên bài Đúng/Sai{template.hasCompetencyCodes ? ", mã Năng lực TD/GQ/MH" : ""}{template.saMaxChars ? `, giới hạn tối đa ${template.saMaxChars} kí tự P.III` : ""}{template.referenceExamStyle ? `, khuôn mẫu ${template.referenceExamStyle.codeTitle}` : ""} vào Gemini API (BYOK).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {baseExam && (
                  <button
                    type="button"
                    disabled={isAuditingBaseExam || isGenerating || isUpgradingDifficulty}
                    onClick={() => handleVerifyBaseExam()}
                    className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                    title="AI tự giải độc lập từng câu hỏi, tự phát hiện và chỉnh sửa ngay sai sót Toán học & đáp án (tự đồng bộ cả 04 mã đề trộn)"
                  >
                    {isAuditingBaseExam ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang thẩm định...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>AI Kiểm tra &amp; Sửa đề 100%</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  disabled={isGenerating || isAuditingBaseExam || isUpgradingDifficulty}
                  onClick={() =>
                    setDifficultyBoost((prev) => ({ ...prev, enabled: !prev.enabled }))
                  }
                  className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all border ${
                    difficultyBoost.enabled
                      ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white border-orange-600"
                      : "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300"
                  }`}
                  title="Tăng mức độ phân hóa đề dành cho HS Khá – Giỏi (chọn % tăng, Phần I/II/III hoặc câu/ý cụ thể)"
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>
                    Tăng mức độ HS Khá – Giỏi
                    {difficultyBoost.enabled ? ` (+${difficultyBoost.increasePercent}%)` : ""}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating || isAuditingBaseExam || isUpgradingDifficulty}
                  onClick={() => handleGenerateBaseExam(false)}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang sinh đề chuẩn Sở {template.provinceShort}...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {baseExam
                          ? difficultyBoost.enabled
                            ? `Sinh lại Đề (+${difficultyBoost.increasePercent}% Khá – Giỏi)`
                            : "Sinh lại Đề gốc mới (Gemini AI)"
                          : difficultyBoost.enabled
                          ? `Sinh Đề gốc (+${difficultyBoost.increasePercent}% Khá – Giỏi)`
                          : "Sinh Đề gốc theo Đặc tả (Gemini AI)"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-purple-50/80 border border-purple-200 cursor-pointer hover:bg-purple-50 transition-colors">
              <input
                type="checkbox"
                checked={autoVerifyBaseExam}
                onChange={(e) => setAutoVerifyBaseExam(e.target.checked)}
                className="w-4 h-4 text-purple-600 rounded border-purple-300 mt-0.5 shrink-0"
              />
              <div className="text-xs leading-relaxed">
                <span className="font-extrabold text-purple-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
                  AI tự động thẩm định chất lượng Toán học &amp; tự chỉnh sửa sai sót 100% ngay sau khi sinh đề
                </span>
                <span className="text-purple-800/90 block mt-0.5">
                  Kiểm tra độc lập đáp án duy nhất Phần I, từng ý Đúng/Sai Phần II, giá trị làm tròn/kí tự Phần III và lời giải Tự luận — tự cập nhật ngay sang Đề gốc &amp; cả 04 mã đề trộn.
                </span>
              </div>
            </label>

            {/* Optional 1*, 1**, 1*** Chapter Selector & Randomizer (Tây Ninh) */}
            {template.optionalSelectionRules && optionalSelection && (() => {
              const rules = template.optionalSelectionRules!;
              const ch1Pts =
                3.0 +
                (optionalSelection.star1.includes("ch1") ? 0.5 : 0) +
                (optionalSelection.star2 === "ch1" ? 1.0 : 0) +
                (optionalSelection.star3 === "ch1" ? 2.0 : 0);
              const ch2Pts =
                2.5 +
                (optionalSelection.star1.includes("ch2") ? 0.5 : 0) +
                (optionalSelection.star2 === "ch2" ? 1.0 : 0) +
                (optionalSelection.star3 === "ch2" ? 2.0 : 0);
              const ch3Pts = 0.5 + (optionalSelection.star1.includes("ch3") ? 0.5 : 0);
              const totalPts = ch1Pts + ch2Pts + ch3Pts;
              return (
                <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-3.5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Cấu hình lựa chọn câu hỏi 1*, 1**, 1*** trước khi sinh đề AI</span>
                      </div>
                      <div className="text-[11px] font-semibold text-amber-900">
                        Phân bổ hiện tại: Ch.I {ch1Pts.toFixed(1).replace(".", ",")}đ ({Math.round(ch1Pts * 10)}%) • Ch.II {ch2Pts.toFixed(1).replace(".", ",")}đ ({Math.round(ch2Pts * 10)}%) • Ch.III {ch3Pts.toFixed(1).replace(".", ",")}đ ({Math.round(ch3Pts * 10)}%) • Tổng ={" "}
                        <strong className="text-emerald-800">{totalPts.toFixed(1).replace(".", ",")} điểm</strong> ({18 + 1 + optionalSelection.star3EssayCount} câu)
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleRandomizeOptionalSelection}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer shadow-2xs transition-colors"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Bốc thăm ngẫu nhiên</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOptionalSelection({
                            ...rules.defaultSelection,
                            star1: [...rules.defaultSelection.star1],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        Chuẩn 50–40–10
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 pt-1 border-t border-amber-200/80">
                    {/* 1* */}
                    <div className="bg-white rounded-lg border border-amber-200 p-2.5 space-y-1.5">
                      <div className="text-[11px] font-black text-amber-900">
                        1* — TLN Vận dụng (Chọn đúng 2/3 chương = 1,0đ)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rules.star1Chapters.map((ch) => {
                          const active = optionalSelection.star1.includes(ch.key);
                          return (
                            <button
                              key={ch.key}
                              type="button"
                              onClick={() => handleSelectStar1Chapter(ch.key)}
                              className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-all ${
                                active
                                  ? "bg-amber-600 text-white border-amber-700 shadow-2xs"
                                  : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-amber-50"
                              }`}
                            >
                              {active ? "✓ " : ""}
                              {ch.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 1** */}
                    <div className="bg-white rounded-lg border border-amber-200 p-2.5 space-y-1.5">
                      <div className="text-[11px] font-black text-emerald-900">
                        1** — Tự luận Hiểu (Chọn 1/2 chương = 1,0đ)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rules.star2Chapters.map((ch) => {
                          const active = optionalSelection.star2 === ch.key;
                          return (
                            <button
                              key={ch.key}
                              type="button"
                              onClick={() =>
                                setOptionalSelection((prev) =>
                                  prev ? { ...prev, star2: ch.key } : prev
                                )
                              }
                              className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-all ${
                                active
                                  ? "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                                  : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-emerald-50"
                              }`}
                            >
                              {active ? "✓ " : ""}
                              {ch.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 1*** */}
                    <div className="bg-white rounded-lg border border-amber-200 p-2.5 space-y-1.5">
                      <div className="text-[11px] font-black text-indigo-900">
                        1*** — Tự luận Vận dụng (Chọn 1/2 chương = 2,0đ)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rules.star3Chapters.map((ch) => {
                          const active = optionalSelection.star3 === ch.key;
                          return (
                            <button
                              key={ch.key}
                              type="button"
                              onClick={() =>
                                setOptionalSelection((prev) =>
                                  prev ? { ...prev, star3: ch.key } : prev
                                )
                              }
                              className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer transition-all ${
                                active
                                  ? "bg-indigo-600 text-white border-indigo-700 shadow-2xs"
                                  : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-indigo-50"
                              }`}
                            >
                              {active ? "✓ " : ""}
                              {ch.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                        <span className="text-[10.5px] font-bold text-slate-600">Số câu 1***:</span>
                        {([1, 2] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() =>
                              setOptionalSelection((prev) =>
                                prev ? { ...prev, star3EssayCount: cnt } : prev
                              )
                            }
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                              optionalSelection.star3EssayCount === cnt
                                ? "bg-indigo-100 text-indigo-900 border-indigo-400"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            {cnt === 1 ? "1 câu (2,0đ)" : "2 câu (1,0đ + 1,0đ)"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Optional Real-World Context Booster Toggle & Ratio */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={boostRealWorld}
                    onChange={(e) => setBoostRealWorld(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded cursor-pointer"
                  />
                  <span className="text-xs font-black text-emerald-900">
                    Tăng cường câu hỏi thực tế (Tùy chọn GV)
                  </span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-700">
                  {boostRealWorld
                    ? `Đang bật: ≈ ${realWorldRatio}% đề (${Math.max(
                        1,
                        Math.round(
                          (template.parts.reduce((s, p) => s + p.itemCount, 0) * realWorldRatio) / 100
                        )
                      )}/${template.parts.reduce((s, p) => s + p.itemCount, 0)} lệnh/câu gắn thực tiễn)`
                    : "Đang tắt: sinh đúng chuẩn tỉ lệ mặc định của Sở"}
                </span>
              </div>

              {boostRealWorld && (
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-200/80">
                  <span className="text-[11px] font-bold text-slate-700">
                    Chọn tỉ lệ câu hỏi thực tế:
                  </span>
                  {[15, 20, 30, 40, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setRealWorldRatio(pct)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition-all ${
                        realWorldRatio === pct
                          ? "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                          : "bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                  <div className="flex items-center gap-1 ml-auto">
                    <span className="text-[11px] font-semibold text-slate-600">Tùy chỉnh:</span>
                    <input
                      type="number"
                      min={5}
                      max={80}
                      step={5}
                      value={realWorldRatio}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          setRealWorldRatio(Math.min(80, Math.max(5, val)));
                        }
                      }}
                      className="w-16 px-2 py-1 text-xs font-bold text-center border border-emerald-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <span className="text-xs font-bold text-emerald-800">%</span>
                  </div>
                </div>
              )}
            </div>

            {/* Optional Difficulty Boost for HS Khá – Giỏi (% + Parts I/II/III/IV + Flexible Specific Questions/Items) */}
            <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={difficultyBoost.enabled}
                    onChange={(e) =>
                      setDifficultyBoost((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-orange-600 rounded cursor-pointer"
                  />
                  <TrendingUp className="w-4 h-4 text-orange-600 shrink-0" />
                  <span className="text-xs font-black text-amber-950">
                    Tăng mức độ đề dành cho HS Khá – Giỏi (Tùy chọn GV)
                  </span>
                </label>
                <span className="text-[11px] font-semibold text-orange-800">
                  {difficultyBoost.enabled
                    ? `Đang bật: +${difficultyBoost.increasePercent}% (${difficultyBoostSummary.tierLabel}) • ${
                        difficultyBoostSummary.hasSpecificSelection
                          ? difficultyBoostSummary.scopeSummaryText
                          : `≈ ${difficultyBoostSummary.estimatedUpgradedItems}/${difficultyBoostSummary.scopedItemsCount} lệnh trong ${difficultyBoostSummary.scopeSummaryText}`
                      }`
                    : "Đang tắt: sinh đúng mức độ chuẩn mặc định của Sở"}
                </span>
              </div>

              {difficultyBoost.enabled && (
                <div className="space-y-3 pt-2 border-t border-amber-200/90">
                  {/* Row 1: Percentage Increase Selector */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-800">
                      Chọn mức % tăng độ khó:
                    </span>
                    {DIFFICULTY_BOOST_PRESETS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() =>
                          setDifficultyBoost((prev) => ({ ...prev, increasePercent: pct }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition-all ${
                          difficultyBoost.increasePercent === pct
                            ? "bg-orange-600 text-white border-orange-700 shadow-2xs"
                            : "bg-white text-orange-900 border-amber-300 hover:bg-amber-100"
                        }`}
                      >
                        +{pct}%
                      </button>
                    ))}
                    <div className="flex items-center gap-1 ml-auto">
                      <span className="text-[11px] font-semibold text-slate-600">Tùy chỉnh:</span>
                      <span className="text-xs font-bold text-orange-700">+</span>
                      <input
                        type="number"
                        min={5}
                        max={80}
                        step={5}
                        value={difficultyBoost.increasePercent}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isNaN(val)) {
                            setDifficultyBoost((prev) => ({
                              ...prev,
                              increasePercent: Math.min(80, Math.max(5, val)),
                            }));
                          }
                        }}
                        className="w-16 px-2 py-1 text-xs font-bold text-center border border-amber-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <span className="text-xs font-bold text-orange-800">%</span>
                    </div>
                  </div>

                  {/* Row 2: Flexible Scope by Part (Phần I, II, III, IV) */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-800">
                        Chọn Phần áp dụng tăng mức độ:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setDifficultyBoost((prev) => ({
                              ...prev,
                              targetParts: availableTemplateParts.map((p) => p.key),
                            }))
                          }
                          className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 border border-amber-300 text-[10.5px] font-bold text-amber-900 cursor-pointer"
                        >
                          Tất cả phần
                        </button>
                        {availableTemplateParts.some((p) => p.key === "tf") &&
                          availableTemplateParts.some((p) => p.key === "sa") && (
                            <button
                              type="button"
                              onClick={() =>
                                setDifficultyBoost((prev) => ({
                                  ...prev,
                                  targetParts: ["tf", "sa"],
                                }))
                              }
                              className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 border border-amber-300 text-[10.5px] font-bold text-amber-900 cursor-pointer"
                            >
                              Chỉ Phần II &amp; III
                            </button>
                          )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableTemplateParts.map((part) => {
                        const active = difficultyBoost.targetParts.includes(part.key);
                        return (
                          <button
                            key={part.key}
                            type="button"
                            onClick={() => toggleBoostPart(part.key)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border cursor-pointer transition-all flex items-center gap-1.5 ${
                              active
                                ? "bg-amber-600 text-white border-amber-700 shadow-2xs"
                                : "bg-white text-slate-700 border-slate-300 hover:bg-amber-50"
                            }`}
                          >
                            <span>{active ? "✓" : "+"}</span>
                            <span>{part.label}</span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                active
                                  ? "bg-amber-700/80 text-amber-50"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {part.questionCount} câu
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Row 3: Specific Questions / Sub-items Flexible Selector */}
                  <div className="rounded-lg border border-amber-200 bg-white/90 p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSpecificItemPicker((v) => !v)}
                        className="text-[11px] font-black text-amber-950 flex items-center gap-1.5 cursor-pointer hover:text-orange-700"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
                        <span>
                          Chọn câu / ý cụ thể linh hoạt{" "}
                          {difficultyBoost.specificItems.length > 0
                            ? `(đang chọn ${difficultyBoost.specificItems.length} câu/ý)`
                            : "(tùy chọn — bỏ trống để tăng đều theo Phần đã chọn)"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSpecificItemPicker((v) => !v)}
                        className="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-950 text-[10.5px] font-bold cursor-pointer"
                      >
                        {showSpecificItemPicker ? "Thu gọn bảng chọn" : "Mở bảng chọn nhanh câu/ý"}
                      </button>
                    </div>

                    {showSpecificItemPicker && (
                      <div className="space-y-2.5 pt-2 border-t border-amber-100">
                        {/* Quick selection helpers */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10.5px] font-bold text-slate-600">Chọn nhanh:</span>
                          {availableTemplateParts.some((p) => p.key === "mc") && (
                            <button
                              type="button"
                              onClick={() => applyQuickSpecificPreset("mc_tail")}
                              className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[10.5px] font-bold cursor-pointer"
                            >
                              + 3 câu cuối P.I
                            </button>
                          )}
                          {availableTemplateParts.some((p) => p.key === "tf") && (
                            <button
                              type="button"
                              onClick={() => applyQuickSpecificPreset("tf_cd")}
                              className="px-2 py-0.5 rounded bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[10.5px] font-bold cursor-pointer"
                            >
                              + Tất cả ý c, d P.II
                            </button>
                          )}
                          {availableTemplateParts.some((p) => p.key === "sa") && (
                            <button
                              type="button"
                              onClick={() => applyQuickSpecificPreset("sa_all")}
                              className="px-2 py-0.5 rounded bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[10.5px] font-bold cursor-pointer"
                            >
                              + Toàn bộ P.III
                            </button>
                          )}
                          {(difficultyBoost.specificItems.length > 0 ||
                            difficultyBoost.customSpecificText.trim()) && (
                            <button
                              type="button"
                              onClick={() => applyQuickSpecificPreset("clear")}
                              className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[10.5px] font-bold cursor-pointer ml-auto"
                            >
                              Xóa tất cả chọn cụ thể
                            </button>
                          )}
                        </div>

                        {/* Visual chips per Part */}
                        <div className="space-y-2">
                          {availableTemplateParts.map((part) => {
                            if (part.key === "tf") {
                              return (
                                <div key={part.key} className="space-y-1">
                                  <div className="text-[10.5px] font-extrabold text-purple-900">
                                    {part.label} (chọn từng ý a, b, c, d):
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {Array.from({ length: part.questionCount }, (_, qIdx) => {
                                      const qNum = qIdx + 1;
                                      return (
                                        <div
                                          key={qNum}
                                          className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md bg-purple-50/70 border border-purple-200"
                                        >
                                          <span className="text-[10.5px] font-black text-purple-900 mr-0.5">
                                            C{qNum}:
                                          </span>
                                          {(["a", "b", "c", "d"] as const).map((sub) => {
                                            const token = `tf:${qNum}:${sub}`;
                                            const active =
                                              difficultyBoost.specificItems.includes(token);
                                            return (
                                              <button
                                                key={sub}
                                                type="button"
                                                onClick={() => toggleSpecificBoostItem(token)}
                                                className={`w-5 h-5 rounded text-[10px] font-black cursor-pointer transition-all ${
                                                  active
                                                    ? "bg-orange-600 text-white shadow-2xs"
                                                    : "bg-white text-purple-900 border border-purple-200 hover:bg-orange-100"
                                                }`}
                                              >
                                                {sub}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            }

                            const prefix =
                              part.key === "mc"
                                ? "C"
                                : part.key === "sa"
                                ? "C"
                                : "Bài ";
                            const colorCls =
                              part.key === "mc"
                                ? "text-indigo-900 border-indigo-200"
                                : part.key === "sa"
                                ? "text-amber-900 border-amber-200"
                                : "text-emerald-900 border-emerald-200";
                            return (
                              <div key={part.key} className="space-y-1">
                                <div className={`text-[10.5px] font-extrabold ${colorCls.split(" ")[0]}`}>
                                  {part.label}:
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {Array.from({ length: part.questionCount }, (_, qIdx) => {
                                    const qNum = qIdx + 1;
                                    const token = `${part.key}:${qNum}`;
                                    const active = difficultyBoost.specificItems.includes(token);
                                    return (
                                      <button
                                        key={token}
                                        type="button"
                                        onClick={() => toggleSpecificBoostItem(token)}
                                        className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer transition-all ${
                                          active
                                            ? "bg-orange-600 text-white border-orange-700 shadow-2xs"
                                            : `bg-white hover:bg-orange-50 ${colorCls}`
                                        }`}
                                      >
                                        {prefix}
                                        {qNum}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Flexible free-text input for specific questions/sub-items */}
                    <input
                      type="text"
                      value={difficultyBoost.customSpecificText}
                      onChange={(e) =>
                        setDifficultyBoost((prev) => ({
                          ...prev,
                          customSpecificText: e.target.value,
                        }))
                      }
                      placeholder="Hoặc nhập linh hoạt câu/ý cần tăng (VD: Phần I câu 10-12; Phần II câu 1d, 2c, 2d; Phần III câu 4, 5)"
                      className="w-full px-2.5 py-1.5 text-[11.5px] bg-amber-50/40 border border-amber-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  {/* Row 4: Quick Actions (Generate New Boosted OR Upgrade Current Base Exam In-Place) */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isGenerating || isAuditingBaseExam || isUpgradingDifficulty}
                      onClick={() => handleGenerateBaseExam(true)}
                      className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang sinh đề nâng mức độ...</span>
                        </>
                      ) : (
                        <>
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>
                            Sinh đề mới tăng +{difficultyBoost.increasePercent}% (HS Khá – Giỏi)
                          </span>
                        </>
                      )}
                    </button>

                    {baseExam && (
                      <button
                        type="button"
                        disabled={isGenerating || isAuditingBaseExam || isUpgradingDifficulty}
                        onClick={handleUpgradeCurrentExamDifficulty}
                        className="px-3.5 py-2 rounded-lg bg-white hover:bg-orange-50 border border-orange-400 disabled:opacity-60 text-orange-900 text-xs font-black flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
                        title="Chỉ nâng độ khó các Phần / Câu / Ý đã chọn ngay trên Đề gốc hiện tại, giữ nguyên các câu còn lại và tự đồng bộ 04 mã đề trộn"
                      >
                        {isUpgradingDifficulty ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
                            <span>Đang nâng mức độ đề hiện tại...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                            <span>
                              Nâng mức độ Đề gốc hiện tại (+{difficultyBoost.increasePercent}%)
                            </span>
                          </>
                        )}
                      </button>
                    )}

                    {currentPreDifficultyBackup && (
                      <button
                        type="button"
                        disabled={isGenerating || isAuditingBaseExam || isUpgradingDifficulty}
                        onClick={handleUndoDifficultyUpgrade}
                        className="px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer ml-auto"
                        title="Khôi phục Đề gốc về trạng thái trước lần nâng mức độ gần nhất"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Hoàn tác nâng mức độ</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={teacherNote}
                onChange={(e) => setTeacherNote(e.target.value)}
                placeholder="Ghi chú tùy chọn cho AI (VD: tăng bài toán thực tế địa phương, mức độ vừa phải cho HS đại trà...)"
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {baseExam && (
                <button
                  type="button"
                  onClick={() => setShowBaseSolutions((s) => !s)}
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  {showBaseSolutions ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Ẩn lời giải
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Hiện lời giải
                    </>
                  )}
                </button>
              )}
            </div>

            {template.referenceExamStyle && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2">
                <div className="text-[11.5px] font-black text-indigo-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Bám sát khuôn mẫu {template.referenceExamStyle.codeTitle} (AI tự động áp dụng khi sinh đề):
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11.5px] text-slate-700">
                  {template.referenceExamStyle.sections.map((sec) => (
                    <div key={sec.partLabel} className="bg-white/90 rounded-lg border border-indigo-100 p-2.5">
                      <span className="font-bold text-indigo-900">{sec.partLabel}: </span>
                      <span className="inline">
                        <MarkdownRenderer content={sec.guidance} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <ExamQualityAuditPanel
            isAuditing={isAuditingBaseExam}
            progressText={baseAuditProgressText}
            progressPercent={baseAuditProgressPercent}
            error={baseAuditError}
            report={currentBaseAuditReport}
            canUndo={Boolean(currentPreAuditBackup)}
            onUndo={handleUndoBaseExamAudit}
            onRetry={() => handleVerifyBaseExam()}
            onDismiss={() => {
              setBaseAuditError(null);
              setBaseAuditReportByTemplate((prev) => ({ ...prev, [template.id]: null }));
            }}
          />

          {!baseExam ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2.5">
              <BookOpen className="w-9 h-9 text-indigo-500 mx-auto" />
              <div className="text-sm font-black text-slate-800">
                Chưa có Đề gốc cho mẫu {template.provinceShort} – Toán {template.grade}
              </div>
              <p className="text-xs text-slate-500 max-w-xl mx-auto leading-relaxed">
                Bấm nút <strong>&ldquo;Sinh Đề gốc theo Đặc tả (Gemini AI)&rdquo;</strong> ở trên để AI tự động soạn đầy đủ các phần theo đúng cấu trúc {template.totalQuestionsText}, sau đó chuyển sang Tab 4 để trộn ngay 04 mã đề mà không tốn thêm lượt API.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6 shadow-2xs">
              {/* Exam Paper Header Preview */}
              <div className="flex flex-col sm:flex-row justify-between items-center border-b border-slate-200 pb-4 gap-3 text-center">
                <div>
                  <div className="text-xs font-extrabold uppercase text-slate-700">
                    {template.departmentHeader}
                  </div>
                  <div className="text-xs font-bold text-slate-500">
                    {template.schoolSubHeader}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-black text-slate-900">
                    {template.examTitle}
                  </div>
                  <div className="text-xs text-slate-600">
                    {template.schoolYear} • Thời gian: {formatTemplateDurationLabel(template)} •{" "}
                    <span className="font-bold text-emerald-700">ĐỀ GỐC</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("shuffled_4")}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Trộn ngay 04 Mã đề</span>
                </button>
              </div>

              {template.splitSessionNote && (
                <div className="px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950 font-semibold">
                  ⏱ {template.splitSessionNote}
                </div>
              )}

              {/* MC Section */}
              {baseExam.mc.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-black text-indigo-900 bg-indigo-50 px-3 py-2 rounded-lg border border-indigo-100">
                    {template.parts.find((p) => p.key === "mc")?.fullLabel || "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN"}
                  </h4>
                  {baseExam.mc.map((q, idx) => (
                    <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm text-slate-900 flex-1">
                          <span className="font-black text-indigo-700 mr-1.5">
                            Câu {idx + 1} ({q.codeLabel}):
                          </span>
                          <span className="inline">
                            <MarkdownRenderer content={q.stem} />
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                            {q.level}
                          </span>
                          {q.competencyCode && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900 text-[10px] font-bold">
                              {q.competencyCode}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-2 text-xs">
                        {q.options.map((opt, oIdx) => {
                          const letter = ["A", "B", "C", "D"][oIdx];
                          const isAns = showBaseSolutions && oIdx === q.correctIndex;
                          return (
                            <div
                              key={letter}
                              className={`px-2.5 py-1.5 rounded-lg border ${
                                isAns
                                  ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold"
                                  : "bg-white border-slate-200 text-slate-800"
                              }`}
                            >
                              <strong className="mr-1">{letter}.</strong>
                              <span className="inline">
                                <MarkdownRenderer content={opt} />
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      {showBaseSolutions && q.solution && (
                        <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs text-slate-800">
                          <span className="font-bold text-emerald-800">Lời giải: </span>
                          <MarkdownRenderer content={q.solution} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* TF Section */}
              {baseExam.tf.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-black text-purple-900 bg-purple-50 px-3 py-2 rounded-lg border border-purple-100">
                    {template.parts.find((p) => p.key === "tf")?.fullLabel || "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI"}
                  </h4>
                  {(template.tfLadderText || (template.tfPointsPerQuestion && template.tfPointsPerQuestion !== 1)) && (
                    <p className="text-xs italic text-purple-900 bg-purple-50/60 px-3 py-1.5 rounded-lg border border-purple-100">
                      {template.tfScoringRule}
                    </p>
                  )}
                  {baseExam.tf.map((q, idx) => (
                    <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5">
                      <div className="text-sm text-slate-900">
                        <span className="font-black text-purple-700 mr-1.5">
                          Câu {idx + 1} ({q.codeLabel}):
                        </span>
                        <MarkdownRenderer content={q.stem} />
                      </div>
                      <div className="space-y-1.5 pl-2">
                        {q.statements.map((s) => (
                          <div
                            key={s.key}
                            className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <strong className="text-purple-800 mr-1">{s.key})</strong>
                                <MarkdownRenderer content={s.text} />
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                                  {s.level}
                                </span>
                                {s.competencyCode && (
                                  <span className="px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900 text-[10px] font-bold">
                                    {s.competencyCode}
                                  </span>
                                )}
                                {showBaseSolutions && (
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                      s.isTrue
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-rose-100 text-rose-800"
                                    }`}
                                  >
                                    {s.isTrue ? "ĐÚNG" : "SAI"}
                                  </span>
                                )}
                              </div>
                            </div>
                            {showBaseSolutions && s.solution && (
                              <div className="text-[11.5px] text-slate-600 pl-4 border-l-2 border-purple-200">
                                <MarkdownRenderer content={s.solution} />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* SA Section */}
              {baseExam.sa.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-black text-amber-900 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                    {template.parts.find((p) => p.key === "sa")?.fullLabel || "PHẦN III. TRẢ LỜI NGẮN"}
                  </h4>
                  {baseExam.sa.map((q, idx) => (
                    <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm text-slate-900 flex-1">
                          <span className="font-black text-amber-800 mr-1.5">
                            Câu {idx + 1} ({q.codeLabel}):
                          </span>
                          <MarkdownRenderer content={q.stem} />
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                            {q.level}
                          </span>
                          {q.competencyCode && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900 text-[10px] font-bold">
                              {q.competencyCode}
                            </span>
                          )}
                        </div>
                      </div>
                      {showBaseSolutions && (
                        <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                          <div className="font-black text-amber-900">
                            Đáp án: <span className="font-mono bg-white px-2 py-0.5 rounded border border-amber-300">{q.answer}</span>
                          </div>
                          {q.solution && <MarkdownRenderer content={q.solution} />}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Essay Section */}
              {baseExam.essay.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-black text-emerald-900 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                    {template.parts.find((p) => p.key === "essay")?.fullLabel || "PHẦN TỰ LUẬN"}
                  </h4>
                  {baseExam.essay.map((q, idx) => (
                    <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm text-slate-900 flex-1">
                          <span className="font-black text-emerald-800 mr-1.5">
                            {formatEssayLabel(idx + 1, q.codeLabel, q.points, true)}:
                          </span>
                          <MarkdownRenderer content={q.stem} />
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-bold shrink-0">
                          {q.level}
                        </span>
                      </div>
                      {showBaseSolutions && q.solution && (
                        <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs">
                          <div className="font-bold text-emerald-900 mb-1">Hướng dẫn chấm &amp; Lời giải:</div>
                          <MarkdownRenderer content={q.solution} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {template.noCalculatorNote && (
                <div className="pt-3 border-t border-dashed border-slate-300 text-center text-xs font-bold italic text-rose-800">
                  ({template.noCalculatorNote})
                </div>
              )}
              <div className="text-center text-xs font-bold text-slate-500 tracking-widest">
                ---------- HẾT ----------
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: BỘ 04 MÃ ĐỀ TRỘN (FRONTEND-ONLY – 0 TỐN API)                 */}
      {/* =================================================================== */}
      {activeTab === "shuffled_4" && (
        <div className="space-y-4">
          {/* Shuffler Config Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                  <Shuffle className="w-4 h-4 text-amber-600" />
                  Trộn 04 Mã đề chuẩn {template.provinceShort} (Chạy tại Frontend – 0 tốn API)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tự động đảo câu &amp; phương án A/B/C/D (khóa phương án &ldquo;Cả A và B đều đúng&rdquo;), đảo câu Đ/S &amp; TLN, giữ nguyên Phần Tự luận và tự sinh Bảng đáp án tổng hợp 04 mã đề.
                </p>
              </div>
              <button
                type="button"
                disabled={!baseExam}
                onClick={() => {
                  setShuffleSeedOffset((s) => s + 1);
                  showToast("Đã trộn mới bộ 04 mã đề!");
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Trộn ngẫu nhiên lại 04 mã</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-600">
                  Chỉnh sửa 04 mã đề (mặc định theo khối {template.grade}):
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {examCodes.map((code, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={code}
                      onChange={(e) => {
                        const next = [...examCodes] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setExamCodes(next);
                      }}
                      className="px-2.5 py-1.5 text-xs font-mono font-bold text-center border border-slate-300 rounded-lg bg-slate-50 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {template.hasTF && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={keepTFStatementsOrder}
                      onChange={(e) => setKeepTFStatementsOrder(e.target.checked)}
                      className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                    />
                    <span>Giữ nguyên thứ tự ý a – b – c – d trong câu Đúng/Sai</span>
                  </label>
                )}
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {template.hasEssay
                      ? "Phần Tự luận luôn được giữ nguyên ổn định cho cả 04 mã đề."
                      : "Mẫu 100% Trắc nghiệm — trộn toàn bộ các phần theo đúng quy tắc Sở GD&ĐT."}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {!baseExam ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Shuffle className="w-9 h-9 text-amber-500 mx-auto" />
              <div className="text-sm font-black text-slate-800">
                Cần có Đề gốc trước khi xem 04 Mã đề trộn
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("base_exam")}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Chuyển sang Tab 3 để Sinh Đề gốc ngay
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-2xs">
              {/* Sub-tabs for 4 codes + Consolidated Answer Table */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setPreviewShuffledIdx("keys")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all flex items-center gap-1.5 ${
                    previewShuffledIdx === "keys"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Bảng đáp án chấm nhanh 04 mã đề</span>
                </button>
                {shuffledExams.map((sh, idx) => (
                  <button
                    key={sh.code + idx}
                    type="button"
                    onClick={() => setPreviewShuffledIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-all ${
                      previewShuffledIdx === idx
                        ? "bg-slate-900 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    Mã đề {sh.code}
                  </button>
                ))}
                <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                  {typeof previewShuffledIdx === "number" && shuffledExams[previewShuffledIdx] && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleExportSingleShuffledCodeWord(previewShuffledIdx)}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow-2xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải Mã {shuffledExams[previewShuffledIdx].code} (.docx)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportSingleShuffledCodeWord(previewShuffledIdx, "no-tables")}
                        className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow-2xs"
                        title="Tải mã đề này dạng Word văn bản thuần không dùng bảng"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Word (Không dạng bảng)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportSingleShuffledCodeWord(previewShuffledIdx, "two-column")}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow-2xs"
                        title="Tải mã đề này dạng Word 2 cột tiết kiệm giấy in ấn"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Word 2 cột (Tiết kiệm giấy)</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleExportFourShuffledCodesWord()}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải tất cả 04 mã (.docx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFourShuffledCodesWord("no-tables")}
                    className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow-2xs"
                    title="Tải tất cả 04 mã dạng Word văn bản thuần không dùng bảng"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>04 mã (Không dạng bảng)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportFourShuffledCodesWord("two-column")}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer shadow-2xs"
                    title="Tải tất cả 04 mã dạng Word 2 cột tiết kiệm giấy in ấn"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>04 mã 2 cột</span>
                  </button>
                </div>
              </div>

              {/* Consolidated 4-Code Quick Grading Answer Key Table */}
              {previewShuffledIdx === "keys" ? (
                <div className="space-y-5">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950">
                    <strong>Quy tắc chấm điểm chuẩn {template.provinceShort}:</strong>{" "}
                    {template.scoringSummaryNote}
                  </div>

                  {shuffledExams[0]?.mc.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-black uppercase text-slate-700">
                        1. Đáp án Trắc nghiệm Nhiều lựa chọn ({shuffledExams[0].mc.length} câu)
                      </h4>
                      <div className="overflow-x-auto rounded-lg border border-slate-300">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100">
                              <th className="border border-slate-300 px-3 py-1.5 text-center">Câu</th>
                              {shuffledExams.map((e) => (
                                <th key={e.code} className="border border-slate-300 px-3 py-1.5 text-center">
                                  Mã {e.code}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {shuffledExams[0].mc.map((_, idx) => (
                              <tr key={idx} className="even:bg-slate-50/70">
                                <td className="border border-slate-300 px-3 py-1.5 text-center font-bold">
                                  Câu {idx + 1}
                                </td>
                                {shuffledExams.map((e) => (
                                  <td
                                    key={e.code}
                                    className="border border-slate-300 px-3 py-1.5 text-center font-black text-indigo-700"
                                  >
                                    {e.mc[idx]?.answerLetter}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {shuffledExams[0]?.tf.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-black uppercase text-slate-700">
                        2. Đáp án Trắc nghiệm Đúng – Sai ({shuffledExams[0].tf.length} câu)
                      </h4>
                      <div className="overflow-x-auto rounded-lg border border-slate-300">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100">
                              <th className="border border-slate-300 px-3 py-1.5 text-center">Câu</th>
                              {shuffledExams.map((e) => (
                                <th key={e.code} className="border border-slate-300 px-3 py-1.5 text-center">
                                  Mã {e.code}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {shuffledExams[0].tf.map((_, idx) => (
                              <tr key={idx} className="even:bg-slate-50/70">
                                <td className="border border-slate-300 px-3 py-1.5 text-center font-bold">
                                  Câu {idx + 1}
                                </td>
                                {shuffledExams.map((e) => (
                                  <td
                                    key={e.code}
                                    className="border border-slate-300 px-3 py-1.5 text-center font-mono font-bold text-purple-800"
                                  >
                                    {e.tf[idx]?.answerSummary}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {shuffledExams[0]?.sa.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className="text-xs font-black uppercase text-slate-700">
                        3. Đáp án Trả lời ngắn ({shuffledExams[0].sa.length} câu)
                      </h4>
                      <div className="overflow-x-auto rounded-lg border border-slate-300">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-100">
                              <th className="border border-slate-300 px-3 py-1.5 text-center">Câu</th>
                              {shuffledExams.map((e) => (
                                <th key={e.code} className="border border-slate-300 px-3 py-1.5 text-center">
                                  Mã {e.code}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {shuffledExams[0].sa.map((_, idx) => (
                              <tr key={idx} className="even:bg-slate-50/70">
                                <td className="border border-slate-300 px-3 py-1.5 text-center font-bold">
                                  Câu {idx + 1}
                                </td>
                                {shuffledExams.map((e) => (
                                  <td
                                    key={e.code}
                                    className="border border-slate-300 px-3 py-1.5 text-center font-mono font-black text-amber-800"
                                  >
                                    {e.sa[idx]?.answer}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Preview Single Shuffled Code */
                (() => {
                  const sh = shuffledExams[previewShuffledIdx as number];
                  if (!sh) return null;
                  return (
                    <div className="space-y-5">
                      <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-50 p-3.5 rounded-xl border border-slate-200 gap-2 text-center">
                        <div>
                          <div className="text-xs font-extrabold">{template.departmentHeader}</div>
                          <div className="text-[11px] text-slate-500">{template.schoolSubHeader}</div>
                        </div>
                        <div>
                          <div className="text-sm font-black">{template.examTitle}</div>
                          <div className="text-xs text-slate-600">
                            {template.schoolYear} • {formatTemplateDurationLabel(template)}
                          </div>
                        </div>
                        <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-black">
                          Mã đề: {sh.code}
                        </div>
                      </div>

                      {sh.mc.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-black text-indigo-900 uppercase">
                            {template.parts.find((p) => p.key === "mc")?.fullLabel}
                          </h4>
                          {sh.mc.map((q) => (
                            <div
                              key={q.id}
                              className="p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs"
                            >
                              <div className="text-sm">
                                <strong className="text-indigo-700 mr-1.5">
                                  Câu {q.displayNumber}.
                                </strong>
                                <MarkdownRenderer content={q.stem} />
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2">
                                {q.options.map((opt, oIdx) => {
                                  const letter = ["A", "B", "C", "D"][oIdx];
                                  const isAns = oIdx === q.correctIndex;
                                  return (
                                    <div
                                      key={letter}
                                      className={`px-2 py-1 rounded border ${
                                        isAns
                                          ? "bg-emerald-50 border-emerald-300 font-bold text-emerald-900"
                                          : "bg-slate-50/70 border-slate-200"
                                      }`}
                                    >
                                      <strong>{letter}.</strong>{" "}
                                      <MarkdownRenderer content={opt} />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {sh.tf.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-black text-purple-900 uppercase">
                            {template.parts.find((p) => p.key === "tf")?.fullLabel}
                          </h4>
                          {sh.tf.map((q) => (
                            <div
                              key={q.id}
                              className="p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs"
                            >
                              <div className="text-sm">
                                <strong className="text-purple-700 mr-1.5">
                                  Câu {q.displayNumber}.
                                </strong>
                                <MarkdownRenderer content={q.stem} />
                              </div>
                              <div className="space-y-1 pl-2">
                                {q.statements.map((s) => (
                                  <div key={s.key} className="flex items-start justify-between gap-2">
                                    <div>
                                      <strong>{s.key})</strong>{" "}
                                      <MarkdownRenderer content={s.text} />
                                    </div>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-black shrink-0 ${
                                        s.isTrue
                                          ? "bg-emerald-100 text-emerald-800"
                                          : "bg-rose-100 text-rose-800"
                                      }`}
                                    >
                                      {s.isTrue ? "Đ" : "S"}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {sh.sa.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-black text-amber-900 uppercase">
                            {template.parts.find((p) => p.key === "sa")?.fullLabel}
                          </h4>
                          {sh.sa.map((q) => (
                            <div
                              key={q.id}
                              className="p-3 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs"
                            >
                              <div className="text-sm flex-1">
                                <strong className="text-amber-800 mr-1.5">
                                  Câu {q.displayNumber}.
                                </strong>
                                <MarkdownRenderer content={q.stem} />
                              </div>
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-black shrink-0">
                                ĐA: {q.answer}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {sh.essay.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-xs font-black text-emerald-900 uppercase">
                            {template.parts.find((p) => p.key === "essay")?.fullLabel}
                          </h4>
                          {sh.essay.map((q) => (
                            <div
                              key={q.id}
                              className="p-3 rounded-xl border border-slate-200 text-sm space-y-1"
                            >
                              <div>
                                <strong className="text-emerald-800 mr-1.5">
                                  {formatEssayLabel(q.displayNumber, q.codeLabel, q.points, true)}:
                                </strong>
                                <MarkdownRenderer content={q.stem} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProvincialExamTemplatePanel;
