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
} from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { generateContent } from "../services/geminiService";
import { exportHtmlToWord } from "../lib/exportUtils";
import {
  PROVINCIAL_EXAM_TEMPLATES_2026,
  ProvincialExamTemplate,
  ProvincialMatrixUnit,
  getProvincialTemplateById,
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

function extractJsonObjectFromAiText(raw: string): any {
  const trimmed = (raw || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Không tìm thấy khối JSON hợp lệ trong phản hồi AI.");
  }

  let jsonStr = candidate.slice(firstBrace, lastBrace + 1);

  try {
    return JSON.parse(jsonStr);
  } catch {
    // Fix unescaped single backslashes inside JSON strings (common with LaTeX \frac, \sqrt, \sin...)
    const repaired = jsonStr.replace(
      /\\(?!["\\/bfnrtu])/g,
      "\\\\"
    );
    try {
      return JSON.parse(repaired);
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

function buildGeminiSpecPrompt(
  template: ProvincialExamTemplate,
  teacherCustomNote: string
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
      if (u.tf.nb) cells.push(`ĐS-NB: [${u.tf.nb}]`);
      if (u.tf.th) cells.push(`ĐS-TH: [${u.tf.th}]`);
      if (u.tf.vd) cells.push(`ĐS-VD: [${u.tf.vd}]`);
      if (u.sa.nb) cells.push(`TLN-NB: [${u.sa.nb}]`);
      if (u.sa.th) cells.push(`TLN-TH: [${u.sa.th}]`);
      if (u.sa.vd) cells.push(`TLN-VD: [${u.sa.vd}]`);
      if (u.essay.nb) cells.push(`TL-NB: [${u.essay.nb}]`);
      if (u.essay.th) cells.push(`TL-TH: [${u.essay.th}]`);
      if (u.essay.vd) cells.push(`TL-VD: [${u.essay.vd}]`);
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
        u.competencyNote ? `LƯU Ý ĐẶC BIỆT: ${u.competencyNote}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      return `${idx + 1}. ${u.chapterTitle} -> ${u.unitTitle} (${u.percentText}): ${cells.join("; ")}. Yêu cầu cần đạt: ${specs}`;
    })
    .filter(Boolean)
    .join("\n");

  const systemInstruction = `Bạn là Chuyên gia ra đề kiểm tra Toán học GDPT 2018 của ${template.departmentHeader}.
QUY TẮC BẮT BUỘC:
1. Chỉ trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm giải thích ngoài JSON).
2. MỌI công thức, ký hiệu toán học, biến số (x, y, m, a, b, n, ...) BẮT BUỘC bọc trong cặp dấu $...$ (inline) và dùng cú pháp LaTeX chuẩn (\\frac thay cho \\dfrac, \\sin, \\cos, \\sqrt{}, \\le, \\ge, \\in, \\Leftrightarrow). Trong JSON chuỗi LaTeX nhớ escape dấu gạch chéo ngược thành \\\\ (ví dụ: "$\\\\frac{1}{2}$").
3. Mọi câu hỏi phải chính xác 100% về mặt Toán học, đáp án kiểm chứng chặt chẽ, lời giải chi tiết mạch lạc theo đúng chương trình Toán ${template.grade} GDPT 2018.
4. KHÔNG tạo câu hỏi yêu cầu "xem hình vẽ bên dưới" nếu không mô tả đầy đủ bằng bảng biến thiên Markdown / số liệu tọa độ / hàm số cụ thể để học sinh giải được hoàn toàn tự lập.`;

  const refStyleBlock = template.referenceExamStyle
    ? `\nKHUÔN MẪU CẤU TRÚC TỪNG CÂU (${template.referenceExamStyle.codeTitle}) — BẮT BUỘC BÁM SÁT ĐÚNG DẠNG BÀI TỪNG CÂU:\n${template.referenceExamStyle.sections
        .map((s) => `- ${s.partLabel}: ${s.guidance}`)
        .join("\n")}\n`
    : "";

  const prompt = `Hãy soạn trọn vẹn 01 ĐỀ KIỂM TRA GỐC + ĐÁP ÁN + LỜI GIẢI CHI TIẾT chuẩn 100% theo mẫu:
- Đơn vị: ${template.departmentHeader}
- Kì kiểm tra: ${template.examTitle} (${template.schoolYear}, ${template.durationMinutes} phút)
- Căn cứ: ${template.legalBasis}
- Cơ cấu bắt buộc:
  + Phần MC (NLC): ĐÚNG ${mcPart?.questionCount ?? 0} câu (${mcPart?.breakdownText ?? "0"}).
  + Phần TF (Đúng/Sai): ĐÚNG ${tfPart?.questionCount ?? 0} câu (${tfPart?.itemCount ?? 0} lệnh a, b, c, d; ${tfPart?.breakdownText ?? "0"}).
  + Phần SA (Trả lời ngắn): ĐÚNG ${saPart?.questionCount ?? 0} câu (${saPart?.breakdownText ?? "0"}).
  + Phần Essay (Tự luận): ĐÚNG ${essayPart ? essayPart.itemCount : 0} mục tự luận (${essayPart?.breakdownText ?? "0"}).

RÀNG BUỘC CỨNG CỦA SỞ GD&ĐT:
${template.promptConstraints.map((c, i) => `${i + 1}. ${c}`).join("\n")}
${template.saMaxChars ? `- QUAN TRỌNG: Đáp án mỗi câu Trả lời ngắn (trường "answer") chỉ được tối đa ${template.saMaxChars} kí tự (tính cả dấu âm và dấu phẩy thập phân, ví dụ "12", "-2,5", "0,75").` : ""}
${teacherCustomNote.trim() ? `- GHI CHÚ BỔ SUNG CỦA GIÁO VIÊN: ${teacherCustomNote.trim()}` : ""}
${refStyleBlock}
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
        <p style="margin:0; font-style:italic;">${escapeHtml(template.schoolYear)} – Thời gian làm bài: ${template.durationMinutes} phút</p>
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

  let headerRow1 = `
    <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">TT</th>
    <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Chương / Chủ đề</th>
    <th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Nội dung / Đơn vị kiến thức</th>
    <th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">TNKQ (NLC)</th>
  `;
  if (template.hasTF) {
    headerRow1 += `<th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Đúng – Sai</th>`;
  }
  if (template.hasSA) {
    headerRow1 += `<th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Trả lời ngắn</th>`;
  }
  if (template.hasEssay) {
    headerRow1 += `<th colspan="3" style="border:1px solid #000; padding:5px; text-align:center;">Tự luận</th>`;
  }
  headerRow1 += `<th rowspan="2" style="border:1px solid #000; padding:5px; text-align:center;">Tổng % điểm</th>`;

  const subCols = `<th style="border:1px solid #000; padding:4px; text-align:center;">NB</th><th style="border:1px solid #000; padding:4px; text-align:center;">TH</th><th style="border:1px solid #000; padding:4px; text-align:center;">VD</th>`;
  const headerRow2 =
    subCols +
    (template.hasTF ? subCols : "") +
    (template.hasSA ? subCols : "") +
    (template.hasEssay ? subCols : "");

  let bodyRows = "";
  chapters.forEach((ch, cIdx) => {
    ch.units.forEach((u, uIdx) => {
      const td = (val?: string, isBold = false) =>
        `<td style="border:1px solid #000; padding:4px; text-align:center; ${isBold ? "font-weight:bold;" : ""}">${escapeHtml(val || "")}</td>`;
      bodyRows += `<tr>`;
      if (uIdx === 0) {
        bodyRows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${cIdx + 1}</td>`;
        bodyRows += `<td rowspan="${ch.units.length}" style="border:1px solid #000; padding:5px; font-weight:bold;">${escapeHtml(ch.chapterTitle)}</td>`;
      }
      bodyRows += `<td style="border:1px solid #000; padding:5px;">${escapeHtml(u.unitTitle)}${u.competencyNote ? `<br/><em>(${escapeHtml(u.competencyNote)})</em>` : ""}</td>`;
      bodyRows += td(u.mc.nb) + td(u.mc.th) + td(u.mc.vd);
      if (template.hasTF) bodyRows += td(u.tf.nb) + td(u.tf.th) + td(u.tf.vd);
      if (template.hasSA) bodyRows += td(u.sa.nb) + td(u.sa.th) + td(u.sa.vd);
      if (template.hasEssay) {
        bodyRows +=
          td(u.essay.nb, u.boldEssay) +
          td(u.essay.th, u.boldEssay) +
          td(u.essay.vd, u.boldEssay);
      }
      bodyRows += `<td style="border:1px solid #000; padding:4px; text-align:center; font-weight:bold;">${escapeHtml(u.percentText)}</td>`;
      bodyRows += `</tr>`;
    });
  });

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

  return `
    <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
      <p style="margin:0; font-weight:bold;">${escapeHtml(template.departmentHeader)}</p>
      <h2 style="margin:6px 0 2px 0; font-size:14pt;">MA TRẬN ĐỀ ${escapeHtml(template.examTitle)}</h2>
      <p style="margin:0; font-style:italic;">${escapeHtml(template.schoolYear)} – Thời gian làm bài: ${template.durationMinutes} phút</p>
    </div>
    ${summaryBannerHtml}
    <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt;">
      <thead>
        <tr style="background:#f1f5f9;">${headerRow1}</tr>
        <tr style="background:#f8fafc;">${headerRow2}</tr>
      </thead>
      <tbody>${bodyRows}</tbody>
    </table>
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

      const distParts: string[] = [];
      const addDist = (label: string, spec: { nb?: string; th?: string; vd?: string }, bold = false) => {
        const items = [
          spec.nb ? `NB: ${spec.nb}` : "",
          spec.th ? `TH: ${spec.th}` : "",
          spec.vd ? `VD: ${spec.vd}` : "",
        ].filter(Boolean);
        if (items.length > 0) {
          const text = `${label}: ${items.join(" | ")}`;
          distParts.push(bold ? `<strong>${escapeHtml(text)}</strong>` : escapeHtml(text));
        }
      };
      addDist("NLC", u.mc);
      if (template.hasTF) addDist("Đ/S", u.tf);
      if (template.hasSA) addDist("TLN", u.sa);
      if (template.hasEssay) addDist("TL", u.essay, Boolean(u.boldEssay));
      if (u.competencyCells) {
        addDist("NL-TD", u.competencyCells.td || {});
        addDist("NL-GQ", u.competencyCells.gq || {});
        addDist("NL-MH", u.competencyCells.mh || {});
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

  return `
    <div style="text-align:center; font-family:'Times New Roman',serif; margin-bottom:10px;">
      <h2 style="margin:6px 0 2px 0; font-size:14pt;">BẢNG ĐẶC TẢ KĨ THUẬT ${escapeHtml(template.examTitle)}</h2>
      <p style="margin:0; font-style:italic;">${escapeHtml(template.departmentHeader)} – ${escapeHtml(template.schoolYear)}</p>
    </div>
    <table style="width:100%; border-collapse:collapse; font-family:'Times New Roman',serif; font-size:10.5pt;">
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
          <div style="font-style:italic; font-size:10.5pt;">Thời gian làm bài: ${template.durationMinutes} phút (không kể thời gian phát đề)</div>
          <div style="display:inline-block; border:1px solid #000; padding:2px 10px; margin-top:4px; font-weight:bold; font-size:11pt;">Mã đề: ${escapeHtml(examCodeLabel)}</div>
        </td>
      </tr>
    </table>
    <p style="font-family:'Times New Roman',serif; font-size:11pt; margin:4px 0 10px 0;">
      Họ và tên thí sinh: ........................................................................ Số báo danh: ........................
    </p>
  `;

  let sectionsHtml = "";

  if (mc.length > 0) {
    sectionsHtml += `<p style="font-weight:bold; font-family:'Times New Roman',serif; font-size:12pt; margin:10px 0 6px 0;">${escapeHtml(mcPart?.fullLabel || "PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN")}</p>`;
    mc.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      sectionsHtml += `
        <div style="font-family:'Times New Roman',serif; font-size:12pt; margin-bottom:8px;">
          <p style="margin:2px 0;"><strong>Câu ${num}.</strong> ${q.stem}</p>
          <p style="margin:2px 0 2px 14px;"><strong>A.</strong> ${q.options[0]} &nbsp;&nbsp;&nbsp;&nbsp; <strong>B.</strong> ${q.options[1]} &nbsp;&nbsp;&nbsp;&nbsp; <strong>C.</strong> ${q.options[2]} &nbsp;&nbsp;&nbsp;&nbsp; <strong>D.</strong> ${q.options[3]}</p>
        </div>
      `;
    });
  }

  if (tf.length > 0) {
    sectionsHtml += `<p style="font-weight:bold; font-family:'Times New Roman',serif; font-size:12pt; margin:12px 0 6px 0;">${escapeHtml(tfPart?.fullLabel || "PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI")}</p>`;
    tf.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      sectionsHtml += `
        <div style="font-family:'Times New Roman',serif; font-size:12pt; margin-bottom:8px;">
          <p style="margin:2px 0;"><strong>Câu ${num}.</strong> ${q.stem}</p>
          ${q.statements
            .map(
              (s) =>
                `<p style="margin:2px 0 2px 16px;"><strong>${s.key})</strong> ${s.text}</p>`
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
          <p style="margin:2px 0;"><strong>Câu ${num}.</strong> ${q.stem}</p>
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
          <p style="margin:2px 0;"><strong>${escapeHtml(formatEssayLabel(num, q.codeLabel, q.points))}.</strong> ${q.stem}</p>
        </div>
      `;
    });
  }

  sectionsHtml += `<p style="text-align:center; font-weight:bold; font-family:'Times New Roman',serif; margin-top:14px;">---------- HẾT ----------</p>`;
  return headerHtml + sectionsHtml;
}

function buildSolutionsHtml(
  title: string,
  mc: Array<ProvincialMCQuestion & { displayNumber?: number; answerLetter?: string }>,
  tf: Array<ProvincialTFQuestion & { displayNumber?: number }>,
  sa: Array<ProvincialSAQuestion & { displayNumber?: number }>,
  essay: Array<ProvincialEssayQuestion & { displayNumber?: number }>
): string {
  const letters = ["A", "B", "C", "D"];
  let html = `<h2 style="text-align:center; font-family:'Times New Roman',serif; font-size:13.5pt; margin-bottom:10px;">${escapeHtml(title)}</h2>`;

  if (mc.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif;">PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN</p>`;
    mc.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      const ans = q.answerLetter || letters[q.correctIndex] || "A";
      html += `<p style="font-family:'Times New Roman',serif; margin:3px 0;"><strong>Câu ${num}: Chọn ${ans}</strong>${q.competencyCode ? ` <em>(${escapeHtml(q.competencyCode)})</em>` : ""}. ${q.solution}</p>`;
    });
  }

  if (tf.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px;">PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI</p>`;
    tf.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      html += `<p style="font-family:'Times New Roman',serif; margin:4px 0;"><strong>Câu ${num}:</strong></p>`;
      q.statements.forEach((s) => {
        html += `<p style="font-family:'Times New Roman',serif; margin:2px 0 2px 16px;"><strong>${s.key}) ${s.isTrue ? "Đúng" : "Sai"}</strong>${s.competencyCode ? ` <em>(${escapeHtml(s.competencyCode)})</em>` : ""}. ${s.solution}</p>`;
      });
    });
  }

  if (sa.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px;">PHẦN III. TRẢ LỜI NGẮN</p>`;
    sa.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      html += `<p style="font-family:'Times New Roman',serif; margin:3px 0;"><strong>Câu ${num}: Đáp án: ${escapeHtml(q.answer)}</strong>${q.competencyCode ? ` <em>(${escapeHtml(q.competencyCode)})</em>` : ""}. ${q.solution}</p>`;
    });
  }

  if (essay.length > 0) {
    html += `<p style="font-weight:bold; font-family:'Times New Roman',serif; margin-top:10px;">PHẦN TỰ LUẬN – HƯỚNG DẪN CHẤM</p>`;
    essay.forEach((q, idx) => {
      const num = q.displayNumber ?? idx + 1;
      html += `<p style="font-family:'Times New Roman',serif; margin:4px 0;"><strong>${escapeHtml(formatEssayLabel(num, q.codeLabel, q.points))}:</strong> ${q.solution}</p>`;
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
  const template = useMemo(
    () =>
      getProvincialTemplateById(templateId) || PROVINCIAL_EXAM_TEMPLATES_2026[0],
    [templateId]
  );

  const [activeTab, setActiveTab] = useState<PanelTab>("matrix");
  const [teacherNote, setTeacherNote] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [wordMathMode, setWordMathMode] = useState<"omml" | "mathtype">("omml");

  // Store generated base exams per templateId so switching tabs/templates doesn't lose work
  const [examsByTemplate, setExamsByTemplate] = useState<
    Record<string, ProvincialExamData>
  >({});

  const baseExam = examsByTemplate[template.id] || null;
  const [showBaseSolutions, setShowBaseSolutions] = useState(true);

  // Shuffler controls (Frontend-only, zero API cost)
  const [examCodes, setExamCodes] = useState<[string, string, string, string]>(
    template.defaultExamCodes
  );
  const [keepTFStatementsOrder, setKeepTFStatementsOrder] = useState(true);
  const [shuffleSeedOffset, setShuffleSeedOffset] = useState(0);
  const [previewShuffledIdx, setPreviewShuffledIdx] = useState<number | "keys">(0);

  useEffect(() => {
    setExamCodes(template.defaultExamCodes);
    setGenError(null);
    setPreviewShuffledIdx(0);
  }, [template.id]);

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
  const handleGenerateBaseExam = async () => {
    setIsGenerating(true);
    setGenError(null);
    try {
      const { systemInstruction, prompt } = buildGeminiSpecPrompt(
        template,
        teacherNote
      );
      const { text } = await generateContent(prompt, systemInstruction);
      const parsedObj = extractJsonObjectFromAiText(text);
      const normalized = parseAiExamPayload(parsedObj, template);
      setExamsByTemplate((prev) => ({ ...prev, [template.id]: normalized }));
      setActiveTab("base_exam");
      showToast("Đã sinh đề gốc chuẩn đặc tả & lời giải chi tiết!");
    } catch (err: any) {
      setGenError(
        err?.message ||
          "Không thể sinh đề từ Gemini API. Vui lòng kiểm tra API Key hoặc thử lại."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // =========================================================================
  // EXPORT WORD (.DOCX) VIA EXISTING exportHtmlToWord
  // =========================================================================
  const exportHtmlStringToWord = async (html: string, filename: string) => {
    const tempDiv = document.createElement("div");
    tempDiv.style.position = "fixed";
    tempDiv.style.left = "-99999px";
    tempDiv.style.top = "0";
    tempDiv.style.width = "800px";
    tempDiv.innerHTML = html;
    document.body.appendChild(tempDiv);
    try {
      await exportHtmlToWord(tempDiv, filename, wordMathMode);
      showToast(`Đã xuất file ${filename}!`);
    } finally {
      if (tempDiv.parentNode) tempDiv.parentNode.removeChild(tempDiv);
    }
  };

  const handleExportFullOriginalDossier = async () => {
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
          baseExam.essay
        );
    }

    const safeFile = `Ho_So_De_Goc_${template.id}.docx`;
    await exportHtmlStringToWord(html, safeFile);
  };

  const handleExportFourShuffledCodesWord = async () => {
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
          sh.essay
        );
    });

    const safeFile = `Bo_4_Ma_De_Tron_${template.id}.docx`;
    await exportHtmlStringToWord(html, safeFile);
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
                {template.provinceShort}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-indigo-200 border border-white/15 text-[11px] font-bold">
                Toán {template.grade} • {template.semesterLabel || "Cuối HK1"} ({template.schoolYear})
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-amber-400/20 text-amber-200 border border-amber-400/30 text-[11px] font-bold">
                {template.durationMinutes} phút
              </span>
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
            Chuyển nhanh {PROVINCIAL_EXAM_TEMPLATES_2026.length} mẫu Sở GD&amp;ĐT (2026–2027):
          </label>
          <select
            value={template.id}
            onChange={(e) => onChangeTemplate(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg bg-slate-800/90 border border-indigo-500/40 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer"
          >
            {PROVINCIAL_EXAM_TEMPLATES_2026.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.optionLabel}
              </option>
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
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all ${
                  wordMathMode === "mathtype"
                    ? "bg-indigo-400 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                MathType (LaTeX)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleExportFullOriginalDossier}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              title="Xuất trọn bộ: Ma trận (gộp ô) + Bảng đặc tả + Đề gốc + Đáp án & Lời giải chi tiết"
            >
              <FileText className="w-4 h-4" />
              <span>Xuất Hồ sơ Đề gốc (.docx)</span>
            </button>
            <button
              type="button"
              onClick={handleExportFourShuffledCodesWord}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
              title="Xuất 04 mã đề (mỗi mã đề 1 trang mới, đúng tiêu đề Sở) + Bảng đáp án tổng hợp 04 mã đề"
            >
              <Download className="w-4 h-4" />
              <span>Xuất Bộ 04 Mã đề trộn (.docx)</span>
            </button>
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
            <button
              type="button"
              onClick={() => setActiveTab("base_exam")}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sang Sinh đề theo ma trận này</span>
            </button>
          </div>

          {/* Merged-cell Matrix Table (3-Competency Layout for Lang Son OR Standard 4-Format Layout) */}
          {template.competencyMatrix?.enabled ? (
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
                    <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-blue-50/80 text-blue-900">
                      TNKQ (NLC)
                    </th>
                    {template.hasTF && (
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-purple-50/80 text-purple-900">
                        Đúng – Sai
                      </th>
                    )}
                    {template.hasSA && (
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-amber-50/80 text-amber-900">
                        Trả lời ngắn
                      </th>
                    )}
                    {template.hasEssay && (
                      <th colSpan={3} className="border border-slate-300 px-2 py-1.5 text-center bg-emerald-50/80 text-emerald-900">
                        Tự luận
                      </th>
                    )}
                    <th rowSpan={2} className="border border-slate-300 px-2 py-2 text-center w-20 bg-slate-200/70">
                      Tỉ lệ %
                    </th>
                  </tr>
                  <tr className="bg-slate-50 text-[11px] font-bold text-slate-600">
                    <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                    <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                    <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                    {template.hasTF && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                      </>
                    )}
                    {template.hasSA && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                      </>
                    )}
                    {template.hasEssay && (
                      <>
                        <th className="border border-slate-300 px-2 py-1 text-center">NB</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">TH</th>
                        <th className="border border-slate-300 px-2 py-1 text-center">VD</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {chapters.map((ch, cIdx) =>
                    ch.units.map((u, uIdx) => (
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
                        <td className="border border-slate-300 px-2 py-2 text-center font-medium text-blue-900">
                          {u.mc.nb || ""}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-medium text-blue-900">
                          {u.mc.th || ""}
                        </td>
                        <td className="border border-slate-300 px-2 py-2 text-center font-medium text-blue-900">
                          {u.mc.vd || ""}
                        </td>
                        {template.hasTF && (
                          <>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-purple-900">
                              {u.tf.nb || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-purple-900">
                              {u.tf.th || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-purple-900">
                              {u.tf.vd || ""}
                            </td>
                          </>
                        )}
                        {template.hasSA && (
                          <>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-amber-900">
                              {u.sa.nb || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-amber-900">
                              {u.sa.th || ""}
                            </td>
                            <td className="border border-slate-300 px-2 py-2 text-center font-medium text-amber-900">
                              {u.sa.vd || ""}
                            </td>
                          </>
                        )}
                        {template.hasEssay && (
                          <>
                            <td
                              className={`border border-slate-300 px-2 py-2 text-center text-emerald-900 ${
                                u.boldEssay ? "font-black" : "font-medium"
                              }`}
                            >
                              {u.essay.nb || ""}
                            </td>
                            <td
                              className={`border border-slate-300 px-2 py-2 text-center text-emerald-900 ${
                                u.boldEssay ? "font-black" : "font-medium"
                              }`}
                            >
                              {u.essay.th || ""}
                            </td>
                            <td
                              className={`border border-slate-300 px-2 py-2 text-center text-emerald-900 ${
                                u.boldEssay ? "font-black" : "font-medium"
                              }`}
                            >
                              {u.essay.vd || ""}
                            </td>
                          </>
                        )}
                        <td className="border border-slate-300 px-2 py-2 text-center font-black text-slate-900 bg-slate-50">
                          {u.percentText}
                          {u.pointsText && (
                            <div className="text-[10px] font-semibold text-slate-500">
                              ({u.pointsText})
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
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
                      spec: { nb?: string; th?: string; vd?: string },
                      color: string,
                      bold = false
                    ) => {
                      const segs = [
                        spec.nb ? `NB: ${spec.nb}` : "",
                        spec.th ? `TH: ${spec.th}` : "",
                        spec.vd ? `VD: ${spec.vd}` : "",
                      ].filter(Boolean);
                      if (segs.length > 0) {
                        distBadges.push({ tag, text: segs.join(" | "), bold, color });
                      }
                    };
                    pushFormat("NLC", u.mc, "bg-blue-50 text-blue-800 border-blue-200");
                    if (template.hasTF)
                      pushFormat("Đ/S", u.tf, "bg-purple-50 text-purple-800 border-purple-200");
                    if (template.hasSA)
                      pushFormat("TLN", u.sa, "bg-amber-50 text-amber-800 border-amber-200");
                    if (template.hasEssay)
                      pushFormat(
                        "TL",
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
                      <tr key={u.id} className="hover:bg-slate-50/70">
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
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerateBaseExam}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all shrink-0"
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
                      {baseExam ? "Sinh lại Đề gốc mới (Gemini AI)" : "Sinh Đề gốc theo Đặc tả (Gemini AI)"}
                    </span>
                  </>
                )}
              </button>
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
                    {template.schoolYear} • Thời gian: {template.durationMinutes} phút •{" "}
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
                            {template.schoolYear} • {template.durationMinutes} phút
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
