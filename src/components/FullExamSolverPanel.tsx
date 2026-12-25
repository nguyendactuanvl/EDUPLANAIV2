import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Upload, FileText, Image as ImageIcon, Sparkles, Loader2, X, Trash2,
  CheckCircle2, Download, Copy, Check, Presentation, Wand2, Save,
  Printer, Globe, Layers, ListChecks, BookOpen, AlertTriangle, StopCircle, Plus,
  Play, RefreshCw, ShieldCheck, RotateCcw
} from 'lucide-react';
import mammoth from 'mammoth';
import { apiFetch, API_KEY_STORAGE } from '../lib/apiFetch';
import { exportHtmlToWord } from '../lib/exportUtils';
import { SplitWordExportButton } from './SplitWordExportButton';
import { useMathTypeExport } from '../utils/mathTypeExport';
import { printElement } from '../lib/print';
import { saveToHistory } from '../lib/history';
import { parseApiResponse } from '../lib/utils';
import { openPdfDocument, renderLoadedPdfPageWithFigures, PdfDetectedFigure } from '../lib/pdfUtils';
import { enrichExerciseSolutionWithOriginalFigures } from '../lib/figureExtraction';
import { extractSmartSolutionFilename } from '../lib/documentFilename';
import { MathView } from './MathView';
import { ErrorBoundary } from './ErrorBoundary';
import { ApiErrorBanner } from './ApiErrorBanner';
import { run1ClickMathFix } from './math-tools/MathFormulaFixer';
import { ExerciseFigureStudioPanel, ExerciseSourcePageItem } from './ExerciseFigureStudioPanel';
import { scanExerciseFigures } from '../lib/exerciseFigureManager';

interface FullExamSolverPanelProps {
  onPresentContent: (content: string, title?: string) => void;
  onHistorySaved?: () => void;
}

interface UploadedExamItem {
  id: string;
  file: File;
  name: string;
  size: number;
  kind: 'pdf' | 'docx' | 'image' | 'text';
  previewUrl?: string;
}

interface ExamBatchJob {
  label: string;
  files?: { data: string; type: string; name: string }[];
  examText?: string;
  pageNumbers?: number[];
  expectedQuestions?: number;
}

interface ExamAuditFinding {
  questionHeading: string;
  sectionLabel: string;
  isCorrect: boolean;
  originalAnswer: string;
  correctedAnswer: string;
  issueDescription: string;
  correctedBlockMarkdown: string;
  batchLabel?: string;
  applied?: boolean;
}

interface ExamAuditReport {
  totalChecked: number;
  fixedCount: number;
  findings: ExamAuditFinding[];
  summary: string;
}

const tokenizeOriginalImages = (md: string): { tokenized: string; imgs: string[] } => {
  const imgs: string[] = [];
  const tokenized = (md || '').replace(/<img\b[^>]*\/?>/gi, (tag) => {
    const idx = imgs.length;
    imgs.push(tag);
    return `[[ORIG_IMG_${idx}]]`;
  });
  return { tokenized, imgs };
};

const restoreOriginalImages = (md: string, imgs: string[]): string => {
  if (!md || imgs.length === 0) return md;
  return md.replace(/\[\[ORIG_IMG_(\d+)\]\]/g, (full, idxStr) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && idx >= 0 && idx < imgs.length ? imgs[idx] : full;
  });
};

const normalizeAuditSection = (raw?: string): string => {
  if (!raw) return '';
  const m = raw.toUpperCase().match(/(?:PHẦN|PHAN|PART)\s*(IV|III|II|I|[1-4])\b/);
  if (!m) return '';
  const t = m[1];
  if (t === 'I' || t === '1') return '1';
  if (t === 'II' || t === '2') return '2';
  if (t === 'III' || t === '3') return '3';
  if (t === 'IV' || t === '4') return '4';
  return '';
};

const getAuditBlockSection = (text: string, pos: number): string => {
  const before = text.slice(0, pos);
  const matches = Array.from(
    before.matchAll(/(?:^|\n)[ \t]*(?:#{1,4}\s*)?(?:\*{0,2})(?:PHẦN|Phần|PART|Part)\s*(IV|III|II|I|[1-4])\b/g)
  );
  if (matches.length === 0) return '';
  return normalizeAuditSection(matches[matches.length - 1][0]);
};

const normalizeAnswerForCompare = (raw?: string): string => {
  if (!raw) return '';
  return raw
    .replace(/[*`]/g, '')
    .replace(/^(?:đáp\s*án(?:\s*đúng)?|chọn(?:\s*đáp\s*án)?|đáp\s*số|kết\s*quả|final\s*answer|correct\s*answer|answer)\s*:?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
};

/**
 * Guarantees that the answer line right ABOVE "- **Lời giải:**" / "- **Solution:**"
 * inside a question block matches `correctedAnswer` 100%, even if the LLM forgot to
 * update that top answer line when rewriting the solution body.
 */
const enforceAnswerLineAboveSolution = (
  blockMd: string,
  correctedAnswer: string,
  isEnglish: boolean
): string => {
  const cleanAns = (correctedAnswer || '').trim();
  if (!blockMd || !cleanAns) return blockMd;

  // Match the first answer line inside the question block (before or above Lời giải / Solution)
  const solHeadingMatch = blockMd.match(
    /(?:^|\n)[ \t]*(?:[-*•]\s*)?\*{0,2}(?:Lời\s*giải|Hướng\s*dẫn\s*giải|Detailed\s*Solution|Solution)\s*:?\*{0,2}/i
  );
  const searchEnd = solHeadingMatch && typeof solHeadingMatch.index === 'number'
    ? solHeadingMatch.index
    : blockMd.length;

  const upperPart = blockMd.slice(0, searchEnd);
  const lowerPart = blockMd.slice(searchEnd);

  const ansLineRe =
    /(^|\n)([ \t]*(?:[-*•]\s*)?\*{0,2}(?:Đáp\s*án\s*đúng|Đáp\s*án|Đáp\s*số|Chọn\s*đáp\s*án|Chọn|Final\s*Answer|Correct\s*Answer|Answer)\s*:?\*{0,2}[ \t]*:?[ \t]*)([^\n]*)/i;

  if (ansLineRe.test(upperPart)) {
    const updatedUpper = upperPart.replace(ansLineRe, (_m, lead, label) => {
      // Preserve clean colon formatting after label
      const cleanLabel = label.replace(/:+\s*$/, ': ').replace(/\*{2}\s*:\s*$/, ':** ');
      const sep = cleanLabel.endsWith(' ') ? '' : ' ';
      return `${lead}${cleanLabel}${sep}${cleanAns}`;
    });
    return updatedUpper + lowerPart;
  }

  // If no answer line existed above Lời giải / Solution, insert it right above Lời giải / Solution
  if (solHeadingMatch && typeof solHeadingMatch.index === 'number') {
    const answerBullet = isEnglish
      ? `- **Final Answer:** ${cleanAns}`
      : `- **Đáp án đúng:** ${cleanAns}`;
    const trimmedUpper = upperPart.replace(/\s+$/, '');
    const trimmedLower = lowerPart.replace(/^\n+/, '');
    return `${trimmedUpper}\n${answerBullet}\n${trimmedLower}`;
  }

  // Fallback: replace any answer line anywhere in the block
  if (ansLineRe.test(blockMd)) {
    return blockMd.replace(ansLineRe, (_m, lead, label) => {
      const cleanLabel = label.replace(/:+\s*$/, ': ').replace(/\*{2}\s*:\s*$/, ':** ');
      const sep = cleanLabel.endsWith(' ') ? '' : ' ';
      return `${lead}${cleanLabel}${sep}${cleanAns}`;
    });
  }

  return blockMd;
};

/**
 * Extracts the answer value from a question block's "- **Đáp án đúng:** ..." line (if any).
 */
const extractAnswerLineFromBlock = (blockMd: string): string => {
  const m = blockMd.match(
    /(?:^|\n)[ \t]*(?:[-*•]\s*)?\*{0,2}(?:Đáp\s*án\s*đúng|Đáp\s*án|Đáp\s*số|Final\s*Answer|Correct\s*Answer|Answer)\s*:?\*{0,2}[ \t]*:?[ \t]*([^\n]+)/i
  );
  return m ? m[1].replace(/^\*{1,2}|\*{1,2}$/g, '').trim() : '';
};

/**
 * Synchronizes a question's corrected answer inside "## Bảng đáp án nhanh" / "## Quick Answer Key"
 * across horizontal tables, vertical tables, True/False 4-row tables, and bulleted quick-answer lists.
 */
const syncAnswerInQuickTable = (
  markdown: string,
  qNum: string,
  targetSec: string,
  correctedAnswer: string
): string => {
  const cleanAnswer = (correctedAnswer || '').replace(/\|/g, '/').trim();
  if (!markdown || !qNum || !cleanAnswer) return markdown;

  const ansSecRe = /(##{1,2}\s*(?:Bảng đáp án|Quick Answer Key|Đáp án nhanh)[\s\S]*?)(?=\n##\s|$)/gi;
  return markdown.replace(ansSecRe, (tableSection) => {
    const lines = tableSection.split('\n');
    const qCellRe = new RegExp(`^\\*{0,2}(?:Câu|Bài|Question)?\\s*${qNum}[\\.:\\)]?\\*{0,2}$`, 'i');
    const sepRowRe = /^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$/;

    const splitRow = (line: string): string[] | null => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return null;
      return trimmed.slice(1, -1).split('|').map((c) => c.trim());
    };
    const joinRow = (cells: string[]): string => `| ${cells.join(' | ')} |`;

    let curSec = '';
    let updatedAny = false;
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const secMatch = line.match(/(?:PHẦN|PART)\s*(IV|III|II|I|[1-4])\b/i);
      if (secMatch) {
        curSec = normalizeAuditSection(secMatch[1]);
      }

      // Detect start of a GFM table: header line followed by separator line
      if (i + 1 < lines.length && splitRow(line) && sepRowRe.test(lines[i + 1])) {
        const headerIdx = i;
        const headerCells = splitRow(lines[headerIdx])!;
        let endIdx = i + 2;
        while (endIdx < lines.length && splitRow(lines[endIdx])) {
          endIdx++;
        }

        const sectionMatches = !targetSec || !curSec || curSec === targetSec;
        if (sectionMatches) {
          // Case 1: Horizontal table where question numbers sit in the header row (colIdx >= 1)
          const colIdx = headerCells.findIndex((cell, idx) => idx >= 1 && qCellRe.test(cell));
          if (colIdx >= 1 && endIdx > headerIdx + 2) {
            const dataRows = lines.slice(headerIdx + 2, endIdx).map((r) => splitRow(r)!);
            const normTfLabel = (rawCell: string) =>
              rawCell
                .replace(/[\*\.\)\:\s]/g, '')
                .replace(/^ý/i, '')
                .toLowerCase();
            const isTrueFalseTable =
              dataRows.length >= 4 &&
              normTfLabel(dataRows[0]?.[0] || '') === 'a' &&
              normTfLabel(dataRows[1]?.[0] || '') === 'b';

            if (isTrueFalseTable) {
              const tfMap: Record<string, string> = {};
              const keyed = [
                ...cleanAnswer.matchAll(
                  /(?:^|[\s,;\.\(\|\/])([abcd])\s*[\)\.\:\-]\s*(Đúng|Sai|Đ|S|True|False|T|F)(?=$|[\s,;\.\-\)\|\/])/gi
                ),
              ];
              for (const m of keyed) {
                const val = /^(?:Đ|Đúng|T|True)/i.test(m[2]) ? 'Đ' : 'S';
                tfMap[m[1].toLowerCase()] = val;
              }
              if (Object.keys(tfMap).length === 0) {
                const seq = [
                  ...cleanAnswer.matchAll(
                    /(?:^|[\s,;\.\:\-\(\|\/])(Đúng|Sai|Đ|S|True|False|T|F)(?=$|[\s,;\.\-\)\|\/])/gi
                  ),
                ];
                if (seq.length === 4) {
                  ['a', 'b', 'c', 'd'].forEach((k, idx) => {
                    tfMap[k] = /^(?:Đ|Đúng|T|True)/i.test(seq[idx][1]) ? 'Đ' : 'S';
                  });
                }
              }
              if (Object.keys(tfMap).length > 0) {
                for (let r = headerIdx + 2; r < endIdx; r++) {
                  const rowCells = splitRow(lines[r]);
                  if (!rowCells || colIdx >= rowCells.length) continue;
                  const label = normTfLabel(rowCells[0]);
                  if (tfMap[label]) {
                    rowCells[colIdx] = tfMap[label];
                    lines[r] = joinRow(rowCells);
                    updatedAny = true;
                  }
                }
                if (updatedAny) break;
              }
            } else {
              // Single answer row below header (e.g. | Chọn | A | ... | or | Đáp án | 12 | ... |)
              let targetRowIdx = headerIdx + 2;
              for (let r = headerIdx + 2; r < endIdx; r++) {
                const rowCells = splitRow(lines[r]);
                if (
                  rowCells &&
                  /^(?:Chọn|Đáp\s*án(?:\s*đúng)?|Đáp\s*số|Answer|Key|KQ|Kết\s*quả)$/i.test(
                    rowCells[0].replace(/[\*\:]/g, '').trim()
                  )
                ) {
                  targetRowIdx = r;
                  break;
                }
              }
              const rowCells = splitRow(lines[targetRowIdx]);
              if (rowCells && colIdx < rowCells.length) {
                rowCells[colIdx] = cleanAnswer;
                lines[targetRowIdx] = joinRow(rowCells);
                updatedAny = true;
                break;
              }
            }
          } else {
            // Case 2: Vertical table where each data row starts with | Câu N | Answer |
            for (let r = headerIdx + 2; r < endIdx; r++) {
              const rowCells = splitRow(lines[r]);
              if (rowCells && rowCells.length >= 2 && qCellRe.test(rowCells[0])) {
                rowCells[1] = cleanAnswer;
                lines[r] = joinRow(rowCells);
                updatedAny = true;
                break;
              }
            }
            if (updatedAny) break;
          }
        }

        i = endIdx;
        continue;
      }

      // Case 3: Bulleted/inline quick answer line (e.g. "- **Câu 8:** A" or "Câu 8: B")
      const sectionMatchesInline = !targetSec || !curSec || curSec === targetSec;
      if (sectionMatchesInline) {
        const inlineAnsRe = new RegExp(
          `^([ \\t]*(?:[-*•]\\s*)?\\*{0,2}(?:Câu|Bài|Question)\\s+${qNum}\\b\\*{0,2}\\s*[:\\-\\.]\\s*)(.+)$`,
          'i'
        );
        if (inlineAnsRe.test(line)) {
          lines[i] = line.replace(inlineAnsRe, `$1${cleanAnswer}`);
          updatedAny = true;
          break;
        }
      }

      i++;
    }

    return lines.join('\n');
  });
};

const patchExamBatchWithFindings = (
  batchMd: string,
  findings: ExamAuditFinding[],
  imgs: string[],
  isEnglish: boolean = false
): { updatedMd: string; appliedCount: number; updatedFindings: ExamAuditFinding[] } => {
  let updated = batchMd;
  let appliedCount = 0;
  const updatedFindings: ExamAuditFinding[] = [];

  for (const rawFinding of findings) {
    const finding: ExamAuditFinding = { ...rawFinding, applied: false };
    const hasAnswerChange = Boolean(
      finding.correctedAnswer &&
      (!finding.originalAnswer ||
        normalizeAnswerForCompare(finding.correctedAnswer) !== normalizeAnswerForCompare(finding.originalAnswer))
    );
    const hasCorrectedBlock = Boolean(finding.correctedBlockMarkdown && finding.correctedBlockMarkdown.trim());
    const needsFix = !finding.isCorrect || hasAnswerChange || hasCorrectedBlock;

    if (!needsFix) {
      updatedFindings.push(finding);
      continue;
    }

    // Ensure isCorrect reflects that a fix is being applied
    if (hasAnswerChange || hasCorrectedBlock) {
      finding.isCorrect = false;
    }

    const qNumMatch = finding.questionHeading.match(/(?:Câu|Bài|Question|Problem)\s*(\d+)/i);
    if (!qNumMatch) {
      updatedFindings.push(finding);
      continue;
    }

    const qNum = qNumMatch[1];
    const targetSec = normalizeAuditSection(finding.sectionLabel || finding.questionHeading);
    const headingRe = new RegExp(
      `(?:^|\\n)([ \\t]*###\\s+(?:Câu|Bài|Question|Problem)\\s+${qNum}\\b[^\\n]*)`,
      'gi'
    );
    const matches = Array.from(updated.matchAll(headingRe));
    if (matches.length === 0) {
      // Even if the heading is in another batch, still sync the Quick Answer Key if present in this batch
      if (finding.correctedAnswer) {
        const synced = syncAnswerInQuickTable(updated, qNum, targetSec, finding.correctedAnswer);
        if (synced !== updated) {
          updated = synced;
          finding.applied = true;
          appliedCount += 1;
        }
      }
      updatedFindings.push(finding);
      continue;
    }

    const candidates = matches.map((m) => {
      const start = (m.index ?? 0) + (m[0].startsWith('\n') ? 1 : 0);
      const searchAfter = (m.index ?? 0) + m[0].length;
      const nextRe = /\n[ \t]*(?:###\s+(?:Câu|Bài|Question|Problem)\b|##\s+)/gi;
      nextRe.lastIndex = searchAfter;
      const nextHit = nextRe.exec(updated);
      const end = nextHit ? nextHit.index : updated.length;
      return {
        start,
        end,
        block: updated.slice(start, end),
        sec: getAuditBlockSection(updated, start),
      };
    });

    const chosen =
      (targetSec ? candidates.find((c) => c.sec === targetSec) : undefined) ||
      (finding.originalAnswer
        ? candidates.find((c) => c.block.includes(finding.originalAnswer))
        : undefined) ||
      candidates[0];

    if (chosen) {
      let replacement = '';
      if (hasCorrectedBlock) {
        replacement = restoreOriginalImages(finding.correctedBlockMarkdown.trim(), imgs);
        // Guarantee every original <img> in the replaced block stays intact even if AI omitted a token
        const oldImgs = chosen.block.match(/<img\b[^>]*\/?>/gi) || [];
        const missingOldImgs = oldImgs.filter((tag) => !replacement.includes(tag));
        if (missingOldImgs.length > 0) {
          const imgBundle = `\n\n${missingOldImgs.join('\n\n')}\n\n`;
          const optMatch = replacement.match(/\n[ \t]*(?:[-*•]\s*)?\*{0,2}(?:A[\.\)]|a\)|Đáp\s*án|Lời\s*giải|Final\s*Answer|Solution)/i);
          if (optMatch && typeof optMatch.index === 'number') {
            replacement = replacement.slice(0, optMatch.index) + imgBundle + replacement.slice(optMatch.index);
          } else {
            replacement = `${replacement}${imgBundle}`;
          }
        }
        // Deterministically enforce that the "- **Đáp án đúng:**" line right ABOVE "- **Lời giải:**" matches correctedAnswer
        if (finding.correctedAnswer) {
          replacement = enforceAnswerLineAboveSolution(replacement, finding.correctedAnswer, isEnglish);
        }
      } else if (finding.correctedAnswer) {
        // AI returned a correctedAnswer without rewriting the whole block: still update the top answer line above the solution!
        replacement = enforceAnswerLineAboveSolution(chosen.block, finding.correctedAnswer, isEnglish);
      }

      if (replacement) {
        updated = updated.slice(0, chosen.start) + replacement + updated.slice(chosen.end);
        finding.applied = true;
        appliedCount += 1;

        // Derive the final verified answer for syncing "## Bảng đáp án nhanh"
        const effectiveCorrectedAnswer =
          finding.correctedAnswer || extractAnswerLineFromBlock(replacement);
        if (effectiveCorrectedAnswer) {
          if (!finding.correctedAnswer) {
            finding.correctedAnswer = effectiveCorrectedAnswer;
          }
          updated = syncAnswerInQuickTable(updated, qNum, targetSec, effectiveCorrectedAnswer);
        }
      }
    }

    updatedFindings.push(finding);
  }

  return { updatedMd: updated, appliedCount, updatedFindings };
};

const COMPLETE_MARKER_TEST_RE = /\[HOAN_TAT_PHAN_GIAI\]/i;
const ALREADY_FULL_MARKER_TEST_RE = /\[DA_GIAI_DU_100\]/i;
const COMPLETE_MARKER_REPLACE_RE = /\[HOAN_TAT_PHAN_GIAI\]/gi;
const ALREADY_FULL_MARKER_REPLACE_RE = /\[DA_GIAI_DU_100\]/gi;

const countQuestionsInRawText = (raw: string): number => {
  if (!raw) return 0;
  const matches = raw.match(/(?:^|\n)[ \t]*(?:#{1,4}\s*)?(?:\*{0,2})(?:Câu|Bài|Question)\s+\d+\s*[:.\)]/gi);
  return matches ? matches.length : 0;
};

const countSolvedQuestionsInMarkdown = (md: string): number => {
  if (!md) return 0;
  const matches = md.match(/(?:^|\n)###\s+(?:Câu|Bài|Question)\b/gi);
  return matches ? matches.length : 0;
};

const extractSolvedQuestionTitles = (md: string): string[] => {
  if (!md) return [];
  const matches = Array.from(md.matchAll(/(?:^|\n)(###\s+(?:Câu|Bài|Question)[^\n]*)/gi));
  return matches.map((m) => m[1].replace(/^###\s*/, '').trim());
};

const looksAbruptlyTruncated = (text: string, hadCompleteMarker: boolean): boolean => {
  const trimmed = (text || '').trim();
  if (!trimmed) return true;
  if (/(?:làm tương tự cho các câu còn lại|tương tự cho các câu sau|còn tiếp\.\.\.|to be continued)/i.test(trimmed)) {
    return true;
  }
  const doubleDollarCount = (trimmed.match(/\$\$/g) || []).length;
  if (doubleDollarCount % 2 === 1) return true;
  if (!hadCompleteMarker) {
    // Check if the ending looks cut mid-sentence/mid-equation
    const lastLine = trimmed.split('\n').filter((l) => l.trim()).pop()?.trim() || '';
    const endsCleanly = /[.!?)\]}`*0-9a-zA-ZÀ-ỹ]$/.test(lastLine) && !/[=+\-*/,(:\[]$/.test(lastLine);
    if (!endsCleanly || trimmed.length > 14000) {
      return true;
    }
  }
  return false;
};

const cleanBase64 = (str: string): string => {
  if (!str) return '';
  if (str.includes(',')) return str.split(',')[1] || str;
  return str.trim();
};

const optimizeImageFileToBase64 = (file: File): Promise<{ base64: string; dataUrl: string; mime: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const rawDataUrl = (e.target?.result as string) || '';
      const rawMime = file.type || 'image/jpeg';
      const needsCompression = rawMime.startsWith('image/') && (file.size > 220 * 1024 || rawMime === 'image/png' || rawMime === 'image/bmp');
      if (!needsCompression) {
        resolve({
          base64: cleanBase64(rawDataUrl),
          dataUrl: rawDataUrl,
          mime: rawMime,
        });
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1600;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
            if (dataUrl.length < rawDataUrl.length || width < img.width || height < img.height) {
              resolve({ base64: cleanBase64(dataUrl), dataUrl, mime: 'image/jpeg' });
              return;
            }
          }
        } catch {
          // fallback to raw
        }
        resolve({
          base64: cleanBase64(rawDataUrl),
          dataUrl: rawDataUrl,
          mime: rawMime,
        });
      };
      img.onerror = () => {
        resolve({
          base64: cleanBase64(rawDataUrl),
          dataUrl: rawDataUrl,
          mime: rawMime,
        });
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
};

/**
 * Splits long exam plain text cleanly on question boundaries so large Word/Text exams
 * are solved 100% without output truncation.
 */
const chunkExamTextByQuestions = (rawText: string, maxCharsPerChunk = 7500): string[] => {
  const trimmed = rawText.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxCharsPerChunk) return [trimmed];

  // Split right before lines beginning with Câu X / Bài X / Question X / PHẦN I
  const blocks = trimmed.split(/(?=\n\s*(?:PHẦN\s+[IVX1-4]+|PART\s+[IVX1-4]+|Câu\s+\d+|Bài\s+\d+|Question\s+\d+)[\s.:)])/i);
  const chunks: string[] = [];
  let current = '';

  for (const block of blocks) {
    if ((current + block).length > maxCharsPerChunk && current.trim().length > 0) {
      chunks.push(current.trim());
      current = block;
    } else {
      current += block;
    }
  }
  if (current.trim()) {
    chunks.push(current.trim());
  }
  return chunks.length > 0 ? chunks : [trimmed];
};

const extractDocxTextAndImages = async (file: File): Promise<{ text: string; imageMap: Record<string, string> }> => {
  const arrayBuffer = await file.arrayBuffer();
  const imageMap: Record<string, string> = {};
  let imgCounter = 0;

  try {
    const htmlRes = await mammoth.convertToHtml(
      { arrayBuffer },
      {
        convertImage: mammoth.images.imgElement(async (image: any) => {
          imgCounter += 1;
          const b64 = await image.read('base64');
          const mime = image.contentType || 'image/png';
          const token = `[DOCX_IMG_${imgCounter}]`;
          imageMap[token] = `data:${mime};base64,${b64}`;
          return { src: token };
        }),
      }
    );

    // Replace <img src="[DOCX_IMG_N]"> with the literal token, strip remaining HTML tags neatly
    let textFromHtml = (htmlRes.value || '')
      .replace(/<img[^>]*src="(\[DOCX_IMG_\d+\])"[^>]*\/?>/gi, '\n$1\n')
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<td[^>]*>/gi, ' | ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (textFromHtml.length > 20) {
      return { text: textFromHtml, imageMap };
    }
  } catch {
    // fallback to raw text
  }

  const rawRes = await mammoth.extractRawText({ arrayBuffer });
  return { text: (rawRes.value || '').trim(), imageMap };
};

const replaceDocxImageTokens = (markdown: string, imageMap: Record<string, string>): string => {
  if (!markdown || Object.keys(imageMap).length === 0) return markdown;
  let out = markdown;
  for (const [token, dataUrl] of Object.entries(imageMap)) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(
      new RegExp(escaped, 'g'),
      `\n\n<img src="${dataUrl}" alt="Hình minh họa đề thi" class="max-w-[460px] mx-auto my-3 rounded-lg border border-slate-200 shadow-xs" />\n\n`
    );
  }
  return out;
};

export const FullExamSolverPanel: React.FC<FullExamSolverPanelProps> = ({
  onPresentContent,
  onHistorySaved,
}) => {
  const [uploadedItems, setUploadedItems] = useState<UploadedExamItem[]>([]);
  const [pastedExamText, setPastedExamText] = useState<string>('');
  const [language, setLanguage] = useState<'vi' | 'en'>('vi');
  const [detailLevel, setDetailLevel] = useState<'detailed' | 'concise'>('detailed');
  const [includeAnswerTable, setIncludeAnswerTable] = useState<boolean>(true);
  const [autoVerifyAfterSolve, setAutoVerifyAfterSolve] = useState<boolean>(true);
  const [pagesPerBatch, setPagesPerBatch] = useState<number>(2);

  const [isSolving, setIsSolving] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [fullSolution, setFullSolution] = useState<string>('');
  const [examTitle, setExamTitle] = useState<string>('Lời giải toàn bộ đề thi');
  const [exportFileName, setExportFileName] = useState<string>('');
  const isCustomFileNameRef = useRef<boolean>(false);

  useEffect(() => {
    if (!fullSolution.trim()) {
      isCustomFileNameRef.current = false;
      setExportFileName('');
      return;
    }
    if (!isCustomFileNameRef.current) {
      const origName = uploadedItems.length > 0 ? uploadedItems[0].name : null;
      setExportFileName(
        extractSmartSolutionFilename(fullSolution, {
          originalFileName: origName,
          sourceText: pastedExamText || null,
          language,
        })
      );
    }
  }, [fullSolution, pastedExamText, uploadedItems, language]);

  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verifyProgressText, setVerifyProgressText] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyReport, setVerifyReport] = useState<ExamAuditReport | null>(null);
  const [preVerifyBackup, setPreVerifyBackup] = useState<string | null>(null);

  const [viewFilter, setViewFilter] = useState<'all' | 'answers' | 'questions'>('all');
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [fixedNotice, setFixedNotice] = useState<boolean>(false);
  const [showFigureStudio, setShowFigureStudio] = useState<boolean>(false);

  const [solveStatus, setSolveStatus] = useState<'idle' | 'solving' | 'partial' | 'complete'>('idle');
  const [statusDetail, setStatusDetail] = useState<string>('');
  const [completedBatchesCount, setCompletedBatchesCount] = useState<number>(0);
  const [totalBatchesCount, setTotalBatchesCount] = useState<number>(0);
  const [expectedQuestionsCount, setExpectedQuestionsCount] = useState<number>(0);

  const cancelRequestedRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportContainerRef = useRef<HTMLDivElement>(null);
  const examSessionRef = useRef<{
    jobs: ExamBatchJob[];
    completedBatchCount: number;
    incompleteBatchIndices: number[];
    pageImagesMap: Record<number, string>;
    pageDetectedFiguresMap: Record<number, PdfDetectedFigure[]>;
    mergedDocxImageMap: Record<string, string>;
    combinedSections: string[];
    expectedQuestionCount: number;
  }>({
    jobs: [],
    completedBatchCount: 0,
    incompleteBatchIndices: [],
    pageImagesMap: {},
    pageDetectedFiguresMap: {},
    mergedDocxImageMap: {},
    combinedSections: [],
    expectedQuestionCount: 0,
  });

  const handleFilesAdded = (fileList: FileList | File[]) => {
    setError(null);
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const newItems: UploadedExamItem[] = [];
    for (const file of incoming) {
      const lower = file.name.toLowerCase();
      let kind: UploadedExamItem['kind'] = 'text';
      if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
        kind = 'pdf';
      } else if (lower.endsWith('.docx') || lower.endsWith('.doc')) {
        kind = 'docx';
      } else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(lower)) {
        kind = 'image';
      }
      const previewUrl = kind === 'image' ? URL.createObjectURL(file) : undefined;
      newItems.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        size: file.size,
        kind,
        previewUrl,
      });
    }

    // If user uploads a PDF or DOCX, replace previous PDF/DOCX cleanly or append multiple images
    setUploadedItems(prev => {
      const hasDoc = newItems.some(i => i.kind === 'pdf' || i.kind === 'docx');
      if (hasDoc && newItems.length === 1) {
        prev.forEach(p => { if (p.previewUrl) URL.revokeObjectURL(p.previewUrl); });
        return newItems;
      }
      return [...prev, ...newItems];
    });
  };

  const removeUploadedItem = (id: string) => {
    setUploadedItems(prev => {
      const target = prev.find(i => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter(i => i.id !== id);
    });
  };

  const clearAllInputs = () => {
    uploadedItems.forEach(i => { if (i.previewUrl) URL.revokeObjectURL(i.previewUrl); });
    setUploadedItems([]);
    setPastedExamText('');
    setError(null);
  };

  const callSolveBatch = async (payload: {
    files?: { data: string; type: string; name: string }[];
    examText?: string;
    batchIndex: number;
    totalBatches: number;
    pageRangeLabel: string;
    pageNumbers?: number[];
    continueMode?: boolean;
    alreadySolvedSummary?: string;
    previousTail?: string;
  }): Promise<{ text: string; hadCompleteMarker: boolean; alreadyFull: boolean }> => {
    const res = await apiFetch('/api/solve-full-exam', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        files: payload.files || [],
        examText: payload.examText || '',
        language,
        detailLevel,
        includeAnswerTable,
        batchIndex: payload.batchIndex,
        totalBatches: payload.totalBatches,
        pageRangeLabel: payload.pageRangeLabel,
        pageNumbers: payload.pageNumbers || [],
        continueMode: Boolean(payload.continueMode),
        alreadySolvedSummary: payload.alreadySolvedSummary || '',
        previousTail: payload.previousTail || '',
      }),
    });

    const rawText = await res.text();
    if (!res.ok) {
      let msg = `Lỗi máy chủ (${res.status})`;
      try {
        const parsedErr = JSON.parse(rawText);
        if (parsedErr?.message || parsedErr?.error) {
          msg = parsedErr.message || parsedErr.error;
        }
      } catch {
        if (rawText) msg = rawText.slice(0, 300);
      }
      throw new Error(msg);
    }

    const data = parseApiResponse<any>(rawText);
    if (data?.customKeyFailed) {
      localStorage.removeItem(API_KEY_STORAGE);
    }

    const rawResult = data?.result ?? data?.text ?? '';
    let extracted = '';
    if (typeof rawResult === 'string') {
      extracted = rawResult;
    } else if (rawResult && typeof rawResult === 'object') {
      if (typeof rawResult.text === 'string') {
        extracted = rawResult.text;
      } else if (typeof rawResult.result === 'string') {
        extracted = rawResult.result;
      } else if (typeof rawResult?.candidates?.[0]?.content?.parts?.[0]?.text === 'string') {
        extracted = rawResult.candidates[0].content.parts
          .filter((p: any) => !p?.thought && typeof p?.text === 'string')
          .map((p: any) => p.text)
          .join('\n');
      }
    }
    const hadCompleteMarker = COMPLETE_MARKER_TEST_RE.test(extracted);
    const alreadyFull = ALREADY_FULL_MARKER_TEST_RE.test(extracted);
    const cleanText = extracted
      .replace(COMPLETE_MARKER_REPLACE_RE, '')
      .replace(ALREADY_FULL_MARKER_REPLACE_RE, '')
      .replace(/\s*(?:undefined|null)\s*$/gi, '')
      .trim();
    if (!cleanText && !alreadyFull) {
      throw new Error('Máy chủ AI không trả về nội dung lời giải hợp lệ cho phần này. Vui lòng thử lại.');
    }
    return { text: cleanText, hadCompleteMarker, alreadyFull };
  };

  const enrichBatchMarkdown = async (
    rawMarkdown: string,
    job: ExamBatchJob,
    pageImagesMap: Record<number, string>,
    pageDetectedFiguresMap: Record<number, PdfDetectedFigure[]>,
    mergedDocxImageMap: Record<string, string>
  ): Promise<string> => {
    let batchMarkdown = rawMarkdown;
    if (typeof batchMarkdown !== 'string' || !batchMarkdown.trim()) return '';

    if (Object.keys(pageImagesMap).length > 0 || Object.keys(mergedDocxImageMap).length > 0) {
      const defaultPage = job.pageNumbers?.[0] || 1;
      const batchPageImagesMap: Record<number, string> = {};
      const batchDetectedFiguresMap: Record<number, PdfDetectedFigure[]> = {};
      const targetPages = job.pageNumbers?.length ? job.pageNumbers : Object.keys(pageImagesMap).map(Number);
      for (const pNum of targetPages) {
        if (pageImagesMap[pNum]) batchPageImagesMap[pNum] = pageImagesMap[pNum];
        if (pageDetectedFiguresMap[pNum]) batchDetectedFiguresMap[pNum] = pageDetectedFiguresMap[pNum];
      }

      // Call enrichExerciseSolutionWithOriginalFigures ONCE in fullExamMode so Layer 1 [CROP_FIG] boxes
      // are shared with Layer 2/3 deduplication, generous crop padding + smart ink-edge expansion is applied,
      // and duplicate figures never appear in unrelated questions.
      const enriched = await enrichExerciseSolutionWithOriginalFigures(batchMarkdown, {
        pageImagesMap: batchPageImagesMap,
        pageDetectedFiguresMap: batchDetectedFiguresMap,
        docxImageMap: mergedDocxImageMap,
        showInSolution: false,
        defaultPage,
        fullExamMode: true,
        generousCrop: true,
      }).catch(() => batchMarkdown);
      if (typeof enriched === 'string' && enriched.trim()) {
        batchMarkdown = enriched;
      }
    }

    if (Object.keys(mergedDocxImageMap).length > 0) {
      batchMarkdown = replaceDocxImageTokens(batchMarkdown, mergedDocxImageMap);
    }

    return batchMarkdown.trim() === '[object Object]' ? '' : batchMarkdown.trim();
  };

  const evaluateCompletionStatus = (
    wasCancelled: boolean,
    explicitErrorMessage?: string
  ) => {
    const session = examSessionRef.current;
    const total = session.jobs.length;
    const done = session.completedBatchCount;
    const fullMd = session.combinedSections.join('\n\n---\n\n');
    const solvedQ = countSolvedQuestionsInMarkdown(fullMd);
    const expectedQ = session.expectedQuestionCount;

    setCompletedBatchesCount(done);
    setTotalBatchesCount(total);
    setExpectedQuestionsCount(expectedQ);

    if (total === 0) {
      setSolveStatus('idle');
      setStatusDetail('');
      return;
    }

    if (done < total) {
      setSolveStatus('partial');
      const remaining = total - done;
      setStatusDetail(
        wasCancelled
          ? `Đã dừng sớm — mới giải ${done}/${total} phần (còn ${remaining} phần chưa giải).`
          : explicitErrorMessage
            ? `Mới giải ${done}/${total} phần (còn ${remaining} phần chưa giải do lỗi tạm thời).`
            : `Mới giải ${done}/${total} phần của đề (còn ${remaining} phần chưa giải).`
      );
      return;
    }

    if (session.incompleteBatchIndices.length > 0) {
      const labels = session.incompleteBatchIndices
        .map((idx) => session.jobs[idx]?.label || `Phần ${idx + 1}`)
        .join(', ');
      setSolveStatus('partial');
      setStatusDetail(
        `Hệ thống phát hiện phần lời giải (${labels}) có thể chưa hoàn tất hoặc bị cắt dở — bấm "Giải tiếp đề" để giải nốt.`
      );
      return;
    }

    if (expectedQ >= 4 && solvedQ > 0 && solvedQ < expectedQ - 1) {
      setSolveStatus('partial');
      setStatusDetail(
        `Đã giải ${solvedQ}/${expectedQ} câu hỏi nhận diện được từ đề gốc — bấm "Giải tiếp đề" để giải bổ sung các câu còn thiếu.`
      );
      return;
    }

    setSolveStatus('complete');
    setStatusDetail(
      solvedQ > 0
        ? `Đã giải hoàn tất 100% toàn bộ đề (${done}/${total} phần • ${solvedQ} câu hỏi).`
        : `Đã giải hoàn tất 100% toàn bộ đề (${done}/${total} phần).`
    );
  };

  const handleSolveFullExam = async () => {
    if (uploadedItems.length === 0 && !pastedExamText.trim()) {
      setError('Thầy/cô vui lòng tải lên tệp đề thi (PDF, Word, nhiều ảnh) hoặc dán nội dung đề trước khi giải.');
      return;
    }

    cancelRequestedRef.current = false;
    setIsSolving(true);
    setSolveStatus('solving');
    setStatusDetail('');
    setError(null);
    setVerifyError(null);
    setVerifyReport(null);
    setPreVerifyBackup(null);
    setFullSolution('');
    setProgressPercent(5);
    setProgressText('Đang chuẩn bị dữ liệu toàn bộ đề thi...');
    setViewFilter('all');
    setSelectedQuestionIdx(0);

    const primaryName = uploadedItems[0]?.name
      ? uploadedItems[0].name.replace(/\.[^.]+$/, '')
      : 'Đề thi tổng hợp';
    setExamTitle(`Giải trọn bộ: ${primaryName}`);

    const combinedSections: string[] = [];
    const pageImagesMap: Record<number, string> = {};
    const pageDetectedFiguresMap: Record<number, PdfDetectedFigure[]> = {};
    const mergedDocxImageMap: Record<string, string> = {};
    const jobs: ExamBatchJob[] = [];
    let totalExpectedQuestions = 0;

    examSessionRef.current = {
      jobs,
      completedBatchCount: 0,
      incompleteBatchIndices: [],
      pageImagesMap,
      pageDetectedFiguresMap,
      mergedDocxImageMap,
      combinedSections,
      expectedQuestionCount: 0,
    };

    try {
      let globalPageCounter = 0;

      // 1. Process PDF files page-by-page (open PDF once for speed & lower memory)
      const pdfItems = uploadedItems.filter(i => i.kind === 'pdf');
      for (const item of pdfItems) {
        setProgressText(`Đang đọc và phân tích các trang PDF "${item.name}"...`);
        const buffer = await item.file.arrayBuffer();
        const docHandle = await openPdfDocument(buffer);
        const totalPages = docHandle.numPages;

        const renderedPages: { pageNum: number; base64: string; mimeType: string; name: string; qCount: number }[] = [];
        try {
          for (let p = 1; p <= totalPages; p++) {
            if (cancelRequestedRef.current) break;
            setProgressText(`Đang trích xuất trang ${p}/${totalPages} của "${item.name}"...`);
            setProgressPercent(Math.min(25, Math.round((p / Math.max(1, totalPages)) * 20) + 5));
            const rendered = await renderLoadedPdfPageWithFigures(docHandle.pdf, p, 1.6, 'jpeg');
            const actualMime = rendered.mimeType || 'image/jpeg';
            const ext = actualMime === 'image/png' ? 'png' : 'jpg';
            globalPageCounter += 1;
            pageImagesMap[globalPageCounter] = rendered.dataUrl;
            if (rendered.detectedFigures?.length) {
              pageDetectedFiguresMap[globalPageCounter] = rendered.detectedFigures;
            }
            const qLabelsOnPage = (rendered.detectedQuestionLabels || []).filter(
              (lbl) => !/^PHẦN\b/i.test(String(lbl || '').trim())
            );
            totalExpectedQuestions += qLabelsOnPage.length;
            renderedPages.push({
              pageNum: globalPageCounter,
              base64: cleanBase64(rendered.dataUrl),
              mimeType: actualMime,
              name: `${item.name}_page_${p}.${ext}`,
              qCount: qLabelsOnPage.length,
            });
          }
        } finally {
          await docHandle.destroy().catch(() => {});
        }

        const step = Math.max(1, Math.min(4, pagesPerBatch));
        for (let idx = 0; idx < renderedPages.length; idx += step) {
          const slice = renderedPages.slice(idx, idx + step);
          const firstP = slice[0].pageNum;
          const lastP = slice[slice.length - 1].pageNum;
          jobs.push({
            label: firstP === lastP ? `Trang ${firstP}` : `Trang ${firstP}–${lastP}`,
            files: slice.map(s => ({ data: s.base64, type: s.mimeType, name: s.name })),
            pageNumbers: slice.map(s => s.pageNum),
            expectedQuestions: slice.reduce((acc, s) => acc + s.qCount, 0),
          });
        }
      }

      // 2. Process image files (grouped by pagesPerBatch)
      const imgItems = uploadedItems.filter(i => i.kind === 'image');
      if (imgItems.length > 0 && !cancelRequestedRef.current) {
        const preparedImages: { pageNum: number; base64: string; mime: string; name: string }[] = [];
        for (let idx = 0; idx < imgItems.length; idx++) {
          const item = imgItems[idx];
          setProgressText(`Đang tối ưu ảnh đề thi ${idx + 1}/${imgItems.length}...`);
          const opt = await optimizeImageFileToBase64(item.file);
          globalPageCounter += 1;
          pageImagesMap[globalPageCounter] = opt.dataUrl;
          preparedImages.push({
            pageNum: globalPageCounter,
            base64: opt.base64,
            mime: opt.mime,
            name: item.name,
          });
        }
        const step = Math.max(1, Math.min(3, pagesPerBatch));
        for (let idx = 0; idx < preparedImages.length; idx += step) {
          const slice = preparedImages.slice(idx, idx + step);
          const firstIdx = idx + 1;
          const lastIdx = idx + slice.length;
          jobs.push({
            label: firstIdx === lastIdx ? `Ảnh ${firstIdx}` : `Ảnh ${firstIdx}–${lastIdx}`,
            files: slice.map(s => ({ data: s.base64, type: s.mime, name: s.name })),
            pageNumbers: slice.map(s => s.pageNum),
          });
        }
      }

      // 3. Process DOCX & TXT files
      const docItems = uploadedItems.filter(i => i.kind === 'docx' || i.kind === 'text');
      for (const item of docItems) {
        if (cancelRequestedRef.current) break;
        setProgressText(`Đang đọc nội dung tệp "${item.name}"...`);
        let extractedText = '';
        if (item.kind === 'docx') {
          const docRes = await extractDocxTextAndImages(item.file);
          extractedText = docRes.text;
          Object.assign(mergedDocxImageMap, docRes.imageMap);
        } else {
          extractedText = await item.file.text();
        }
        const chunks = chunkExamTextByQuestions(extractedText, 7500);
        chunks.forEach((chunk, cIdx) => {
          const qCount = countQuestionsInRawText(chunk);
          totalExpectedQuestions += qCount;
          jobs.push({
            label: chunks.length > 1 ? `${item.name} (Phần ${cIdx + 1}/${chunks.length})` : item.name,
            examText: chunk,
            expectedQuestions: qCount,
          });
        });
      }

      // 4. Process pasted exam text
      if (pastedExamText.trim() && !cancelRequestedRef.current) {
        const chunks = chunkExamTextByQuestions(pastedExamText.trim(), 7500);
        chunks.forEach((chunk, cIdx) => {
          const qCount = countQuestionsInRawText(chunk);
          totalExpectedQuestions += qCount;
          jobs.push({
            label: chunks.length > 1 ? `Đề dán trực tiếp (Phần ${cIdx + 1}/${chunks.length})` : 'Đề dán trực tiếp',
            examText: chunk,
            expectedQuestions: qCount,
          });
        });
      }

      if (jobs.length === 0) {
        throw new Error('Không trích xuất được nội dung hợp lệ từ tệp đề thi.');
      }

      examSessionRef.current.expectedQuestionCount = totalExpectedQuestions;
      setTotalBatchesCount(jobs.length);
      setCompletedBatchesCount(0);
      setExpectedQuestionsCount(totalExpectedQuestions);

      // 5. Execute batches with bounded parallelism (up to 3 concurrent batches) while preserving exact question order!
      const SOLVE_CONCURRENCY = Math.min(3, jobs.length);
      const slotResults: (string | null)[] = new Array(jobs.length).fill(null);
      const incompleteFlags: boolean[] = new Array(jobs.length).fill(false);
      let nextJobIdx = 0;
      let finishedCount = 0;
      let firstBatchError: any = null;

      setProgressPercent(25);
      setProgressText(
        jobs.length > 1
          ? `Đang giải song song ${SOLVE_CONCURRENCY} phần cùng lúc (0/${jobs.length} phần xong)...`
          : `Đang giải toàn bộ đề thi (${jobs[0].label})...`
      );

      const runSolveWorker = async () => {
        while (true) {
          if (cancelRequestedRef.current || firstBatchError) break;
          const i = nextJobIdx++;
          if (i >= jobs.length) break;
          const job = jobs[i];

          try {
            const batchRes = await callSolveBatch({
              files: job.files,
              examText: job.examText,
              batchIndex: i + 1,
              totalBatches: jobs.length,
              pageRangeLabel: job.label,
              pageNumbers: job.pageNumbers,
            });

            const enrichedBatch = await enrichBatchMarkdown(
              batchRes.text,
              job,
              pageImagesMap,
              pageDetectedFiguresMap,
              mergedDocxImageMap
            );

            slotResults[i] = enrichedBatch || '';
            finishedCount += 1;

            const batchSolvedCount = countSolvedQuestionsInMarkdown(enrichedBatch);
            const batchMissedQuestions =
              (job.expectedQuestions || 0) >= 3 &&
              batchSolvedCount > 0 &&
              batchSolvedCount < (job.expectedQuestions || 0) - 1;
            if (looksAbruptlyTruncated(batchRes.text, batchRes.hadCompleteMarker) || batchMissedQuestions) {
              incompleteFlags[i] = true;
            }

            // Rebuild ordered sections progressively so teacher sees solved parts in exact order right away
            const orderedSections = slotResults.filter((s): s is string => Boolean(s && s.trim()));
            combinedSections.length = 0;
            combinedSections.push(...orderedSections);
            if (orderedSections.length > 0) {
              setFullSolution(orderedSections.join('\n\n---\n\n'));
            }

            let contiguousDone = 0;
            while (contiguousDone < jobs.length && slotResults[contiguousDone] !== null) {
              contiguousDone += 1;
            }
            examSessionRef.current.completedBatchCount = contiguousDone;
            examSessionRef.current.incompleteBatchIndices = incompleteFlags
              .map((flag, idx) => (flag ? idx : -1))
              .filter(idx => idx >= 0);

            setCompletedBatchesCount(finishedCount);
            const pctDone = 25 + Math.round((finishedCount / jobs.length) * 70);
            setProgressPercent(Math.min(95, pctDone));
            if (finishedCount < jobs.length) {
              setProgressText(
                jobs.length > 1
                  ? `Đang giải song song: đã xong ${finishedCount}/${jobs.length} phần...`
                  : `Đang hoàn thiện lời giải (${job.label})...`
              );
            }
          } catch (batchErr: any) {
            if (!firstBatchError) firstBatchError = batchErr;
            break;
          }
        }
      };

      await Promise.all(Array.from({ length: SOLVE_CONCURRENCY }, () => runSolveWorker()));

      if (firstBatchError) {
        throw firstBatchError;
      }

      setProgressPercent(100);
      evaluateCompletionStatus(cancelRequestedRef.current);
      setProgressText(
        cancelRequestedRef.current
          ? 'Đã dừng theo yêu cầu — có thể bấm "Giải tiếp đề" để làm nốt các phần còn lại.'
          : 'Đã hoàn tất đợt giải!'
      );
      setIsSolving(false);

      // Automatically run independent AI verification pass when enabled
      if (autoVerifyAfterSolve && !cancelRequestedRef.current && combinedSections.length > 0) {
        await handleVerifyFullExam(combinedSections, jobs);
      }
    } catch (err: any) {
      const msg = err?.message || 'Đã xảy ra lỗi khi giải toàn bộ đề thi. Vui lòng thử lại.';
      setError(msg);
      if (examSessionRef.current.combinedSections.length > 0) {
        evaluateCompletionStatus(false, msg);
      } else {
        setSolveStatus('idle');
      }
      setIsSolving(false);
    }
  };

  /**
   * Resumes solving the remaining unexecuted batches OR continues an incomplete/truncated batch
   * without repeating questions that have already been solved.
   */
  const handleContinueSolving = async (forceCheckRemaining = false) => {
    const session = examSessionRef.current;
    if (isSolving || session.jobs.length === 0) return;

    cancelRequestedRef.current = false;
    setIsSolving(true);
    setSolveStatus('solving');
    setError(null);

    try {
      // Case 1: There are still unexecuted batches left (e.g., user stopped early or batch errored mid-exam)
      if (session.completedBatchCount < session.jobs.length) {
        const startIdx = session.completedBatchCount;
        const total = session.jobs.length;
        for (let i = startIdx; i < total; i++) {
          if (cancelRequestedRef.current) break;
          const job = session.jobs[i];
          const pct = Math.min(95, Math.round(((i + 0.3) / total) * 100));
          setProgressPercent(pct);
          setProgressText(`Đang giải tiếp phần ${i + 1}/${total} (${job.label})...`);

          const batchRes = await callSolveBatch({
            files: job.files,
            examText: job.examText,
            batchIndex: i + 1,
            totalBatches: total,
            pageRangeLabel: job.label,
            pageNumbers: job.pageNumbers,
          });

          const enrichedBatch = await enrichBatchMarkdown(
            batchRes.text,
            job,
            session.pageImagesMap,
            session.pageDetectedFiguresMap,
            session.mergedDocxImageMap
          );
          if (enrichedBatch) {
            session.combinedSections.push(enrichedBatch);
            setFullSolution(session.combinedSections.join('\n\n---\n\n'));
          }

          session.completedBatchCount = i + 1;
          setCompletedBatchesCount(i + 1);

          const batchSolvedCount = countSolvedQuestionsInMarkdown(enrichedBatch);
          const batchMissedQuestions =
            (job.expectedQuestions || 0) >= 3 &&
            batchSolvedCount > 0 &&
            batchSolvedCount < (job.expectedQuestions || 0) - 1;
          if (looksAbruptlyTruncated(batchRes.text, batchRes.hadCompleteMarker) || batchMissedQuestions) {
            if (!session.incompleteBatchIndices.includes(i)) {
              session.incompleteBatchIndices.push(i);
            }
          }
        }
      } else {
        // Case 2: All batches ran, but a batch was truncated/missed questions OR user manually requested a continuation check
        const targetIndices =
          session.incompleteBatchIndices.length > 0
            ? [...session.incompleteBatchIndices]
            : forceCheckRemaining
              ? [session.jobs.length - 1]
              : [];

        let verifiedCompleteByAI = false;

        for (let k = 0; k < targetIndices.length; k++) {
          if (cancelRequestedRef.current) break;
          const idx = targetIndices[k];
          const job = session.jobs[idx];
          if (!job) continue;

          setProgressPercent(Math.min(92, Math.round(((k + 0.5) / Math.max(1, targetIndices.length)) * 90)));
          setProgressText(`Đang giải tiếp các câu còn thiếu ở ${job.label}...`);

          const currentCombined = session.combinedSections.join('\n\n---\n\n');
          const solvedTitles = extractSolvedQuestionTitles(currentCombined);
          const batchRes = await callSolveBatch({
            files: job.files,
            examText: job.examText,
            batchIndex: idx + 1,
            totalBatches: session.jobs.length,
            pageRangeLabel: job.label,
            pageNumbers: job.pageNumbers,
            continueMode: true,
            alreadySolvedSummary: solvedTitles.slice(-40).join(', '),
            previousTail: currentCombined.slice(-1400),
          });

          if (batchRes.alreadyFull && !batchRes.text) {
            verifiedCompleteByAI = true;
            session.incompleteBatchIndices = session.incompleteBatchIndices.filter((x) => x !== idx);
            continue;
          }

          const enrichedBatch = await enrichBatchMarkdown(
            batchRes.text,
            job,
            session.pageImagesMap,
            session.pageDetectedFiguresMap,
            session.mergedDocxImageMap
          );
          if (enrichedBatch) {
            session.combinedSections.push(enrichedBatch);
            setFullSolution(session.combinedSections.join('\n\n---\n\n'));
          }

          if (!looksAbruptlyTruncated(batchRes.text, batchRes.hadCompleteMarker)) {
            session.incompleteBatchIndices = session.incompleteBatchIndices.filter((x) => x !== idx);
          }
          if (batchRes.alreadyFull) {
            verifiedCompleteByAI = true;
          }
        }

        if (verifiedCompleteByAI) {
          session.incompleteBatchIndices = [];
          const finalMd = session.combinedSections.join('\n\n---\n\n');
          const finalSolved = countSolvedQuestionsInMarkdown(finalMd);
          // Align expected count when AI verified 100% of questions are solved
          session.expectedQuestionCount = Math.max(finalSolved, 0);
        }
      }

      setProgressPercent(100);
      evaluateCompletionStatus(cancelRequestedRef.current);
      setProgressText('Đã cập nhật phần giải tiếp của đề!');
      setIsSolving(false);
      if (autoVerifyAfterSolve && !cancelRequestedRef.current && session.combinedSections.length > 0) {
        await handleVerifyFullExam(session.combinedSections, session.jobs);
      }
    } catch (err: any) {
      const msg = err?.message || 'Đã xảy ra lỗi khi giải tiếp đề. Thầy/cô vui lòng thử lại.';
      setError(msg);
      evaluateCompletionStatus(false, msg);
      setIsSolving(false);
    }
  };

  /**
   * Independent AI audit of the solved exam (batch-by-batch with original exam images/text attached)
   * that automatically catches calculation/reading/choice errors and patches ONLY the erroneous questions
   * while preserving 100% of original cropped figures and numbering.
   */
  const handleVerifyFullExam = async (
    sectionsOverride?: string[],
    jobsOverride?: ExamBatchJob[]
  ) => {
    const session = examSessionRef.current;
    const sections =
      sectionsOverride && sectionsOverride.length > 0
        ? [...sectionsOverride]
        : session.combinedSections.length > 0
          ? [...session.combinedSections]
          : fullSolution
            ? [fullSolution]
            : [];
    const jobs = jobsOverride && jobsOverride.length > 0 ? jobsOverride : session.jobs;

    if (sections.length === 0 || isVerifying) return;

    setIsVerifying(true);
    setVerifyError(null);
    setVerifyReport(null);
    const snapshotBeforeVerify = sections.join('\n\n---\n\n');

    let totalChecked = 0;
    let totalFixed = 0;
    const allFindings: ExamAuditFinding[] = [];
    const updatedSections = [...sections];

    try {
      const VERIFY_CONCURRENCY = Math.min(2, updatedSections.length);
      const findingsByBatch: ExamAuditFinding[][] = new Array(updatedSections.length).fill(null).map(() => []);
      let nextVerifyIdx = 0;
      let verifiedDone = 0;
      let firstVerifyErr: any = null;

      setVerifyProgressText(
        updatedSections.length > 1
          ? `AI đang kiểm tra độc lập song song (0/${updatedSections.length} phần)...`
          : 'AI đang tự động kiểm tra độc lập từng câu hỏi trong lời giải...'
      );

      const runVerifyWorker = async () => {
        while (true) {
          if (firstVerifyErr) break;
          const i = nextVerifyIdx++;
          if (i >= updatedSections.length) break;
          const batchMd = updatedSections[i];
          if (!batchMd || !batchMd.trim()) {
            verifiedDone += 1;
            continue;
          }

          const job = jobs[i];
          const batchLabel = job?.label || (updatedSections.length > 1 ? `Phần ${i + 1}/${updatedSections.length}` : 'Toàn bộ đề');
          try {
            const { tokenized, imgs } = tokenizeOriginalImages(batchMd);
            const res = await apiFetch('/api/verify-full-exam-solution', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                batchMarkdown: tokenized,
                files: job?.files || [],
                examText: job?.examText || '',
                batchLabel,
                language,
              }),
            });

            const rawText = await res.text();
            if (!rawText || !rawText.trim()) {
              throw new Error(`Không nhận được phản hồi kiểm tra cho ${batchLabel}. Vui lòng bấm kiểm tra lại.`);
            }
            const data = parseApiResponse<any>(rawText);
            if (data?.customKeyFailed) {
              localStorage.removeItem(API_KEY_STORAGE);
            }
            if (!res.ok) {
              throw new Error(data?.error || `Lỗi kiểm tra ${batchLabel}`);
            }

            const auditRes = data?.result;
            if (auditRes && typeof auditRes === 'object') {
              const batchFindings: ExamAuditFinding[] = Array.isArray(auditRes.findings)
                ? auditRes.findings.map((f: any) => ({ ...f, batchLabel }))
                : [];
              const checkedInBatch =
                typeof auditRes.totalChecked === 'number' && auditRes.totalChecked > 0
                  ? auditRes.totalChecked
                  : Math.max(batchFindings.length, countSolvedQuestionsInMarkdown(batchMd));
              totalChecked += checkedInBatch;

              const { updatedMd, appliedCount, updatedFindings } = patchExamBatchWithFindings(
                batchMd,
                batchFindings,
                imgs,
                language === 'en'
              );

              if (appliedCount > 0) {
                updatedSections[i] = updatedMd;
                totalFixed += appliedCount;
                session.combinedSections = [...updatedSections];
                setFullSolution(updatedSections.join('\n\n---\n\n'));
              }

              findingsByBatch[i] = updatedFindings;
            }

            verifiedDone += 1;
            if (updatedSections.length > 1 && verifiedDone < updatedSections.length) {
              setVerifyProgressText(`AI đang kiểm tra độc lập song song (${verifiedDone}/${updatedSections.length} phần)...`);
            }
          } catch (vErr: any) {
            if (!firstVerifyErr) firstVerifyErr = vErr;
            break;
          }
        }
      };

      await Promise.all(Array.from({ length: VERIFY_CONCURRENCY }, () => runVerifyWorker()));

      if (firstVerifyErr) {
        throw firstVerifyErr;
      }

      for (const list of findingsByBatch) {
        allFindings.push(...list);
      }

      // Cross-batch Quick Answer Key synchronization: if Batch 1 holds a combined answer table for questions in later batches, keep it 100% in sync!
      const findingsWithAnswerChange = allFindings.filter(
        (f) => !f.isCorrect && Boolean(f.correctedAnswer && f.correctedAnswer.trim())
      );
      if (findingsWithAnswerChange.length > 0 && updatedSections.length > 1) {
        let crossSynced = false;
        for (let sIdx = 0; sIdx < updatedSections.length; sIdx++) {
          let secText = updatedSections[sIdx];
          if (!/##{1,2}\s*(?:Bảng đáp án|Quick Answer Key|Đáp án nhanh)/i.test(secText)) continue;
          for (const f of findingsWithAnswerChange) {
            const qm = f.questionHeading.match(/(?:Câu|Bài|Question|Problem)\s*(\d+)/i);
            if (!qm) continue;
            const tSec = normalizeAuditSection(f.sectionLabel || f.questionHeading);
            const nextSecText = syncAnswerInQuickTable(secText, qm[1], tSec, f.correctedAnswer);
            if (nextSecText !== secText) {
              secText = nextSecText;
              crossSynced = true;
            }
          }
          updatedSections[sIdx] = secText;
        }
        if (crossSynced) {
          session.combinedSections = [...updatedSections];
          setFullSolution(updatedSections.join('\n\n---\n\n'));
        }
      }

      if (totalFixed > 0) {
        setPreVerifyBackup(snapshotBeforeVerify);
      } else {
        setPreVerifyBackup(null);
      }

      const incorrectFindings = allFindings.filter((f) => !f.isCorrect);
      setVerifyReport({
        totalChecked,
        fixedCount: totalFixed,
        findings: allFindings,
        summary:
          incorrectFindings.length === 0
            ? `AI đã tự giải lại độc lập ${totalChecked} câu hỏi — Không phát hiện sai sót nào!`
            : `AI đã kiểm tra ${totalChecked} câu hỏi, phát hiện ${incorrectFindings.length} câu có sai sót và đã tự động cập nhật đồng bộ cả Đáp án đúng (bảng đáp án nhanh & dòng đáp án phía trên lời giải) lẫn Lời giải chuẩn cho ${totalFixed} câu.`,
      });
    } catch (err: any) {
      setVerifyError(err?.message || 'Không thể hoàn tất kiểm tra lời giải lúc này. Thầy/cô vui lòng thử lại.');
    } finally {
      setIsVerifying(false);
      setVerifyProgressText('');
    }
  };

  const handleUndoVerifyCorrections = () => {
    if (!preVerifyBackup) return;
    setFullSolution(preVerifyBackup);
    examSessionRef.current.combinedSections = preVerifyBackup.split('\n\n---\n\n');
    setPreVerifyBackup(null);
    setVerifyReport(null);
  };

  // Parse answer tables & individual questions for quick navigation tabs
  const parsedViewData = useMemo(() => {
    if (!fullSolution) {
      return { answerTablesMd: '', questions: [] as { title: string; content: string }[] };
    }
    const h2Blocks = fullSolution.split(/(?=\n##\s|^##\s)/g).filter(b => b.trim());
    const answerBlocks = h2Blocks.filter(b =>
      /^##\s*(?:Bảng đáp án|Quick Answer Key|Đáp án nhanh)/i.test(b.trim())
    );
    const answerTablesMd = answerBlocks.join('\n\n');

    const questionSplits = fullSolution
      .split(/(?=\n###\s+(?:Câu|Bài|Question)\b)/gi)
      .filter(b => /^###\s+(?:Câu|Bài|Question)\b/i.test(b.trim()));

    const questions = questionSplits.map((chunk, idx) => {
      const firstLine = chunk.trim().split('\n')[0] || `Câu ${idx + 1}`;
      const cleanTitle = firstLine.replace(/^###\s*/, '').trim();
      return { title: cleanTitle, content: chunk.trim() };
    });

    return { answerTablesMd, questions };
  }, [fullSolution]);

  const fullExamFigureCount = useMemo(() => scanExerciseFigures(fullSolution).length, [fullSolution]);

  const fullExamSourcePages = useMemo<ExerciseSourcePageItem[]>(() => {
    const map = examSessionRef.current.pageImagesMap || {};
    return Object.entries(map)
      .map(([k, dataUrl]) => ({
        pageNumber: Number(k),
        label: `Trang ${k}`,
        dataUrl,
      }))
      .filter((p) => Boolean(p.dataUrl))
      .sort((a, b) => a.pageNumber - b.pageNumber);
  }, [fullSolution, showFigureStudio, completedBatchesCount]);

  const handleFullExamStudioMarkdownChange = (nextMd: string) => {
    setFullSolution(nextMd);
    examSessionRef.current.combinedSections = nextMd.split('\n\n---\n\n');
  };

  const handleCopy = async () => {
    if (!fullSolution) return;
    try {
      await navigator.clipboard.writeText(fullSolution);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard fallback
    }
  };

  const { isExportingMathType } = useMathTypeExport();

  const getResolvedExportBaseName = (): string => {
    const custom = exportFileName
      .replace(/[:\\/*?"<>|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (custom) return custom;
    const origName = uploadedItems.length > 0 ? uploadedItems[0].name : null;
    return extractSmartSolutionFilename(fullSolution, {
      originalFileName: origName,
      sourceText: pastedExamText || null,
      language,
    });
  };

  const handleExportWord = async (
    hideTableBorders: boolean = false,
    extraLayout?: 'no-tables' | 'two-column',
    mathMode: 'omml' | 'mathtype' = 'omml'
  ) => {
    if (!exportContainerRef.current) return;
    const baseName = getResolvedExportBaseName();
    const suffix = extraLayout === 'no-tables'
      ? ' (Không dạng bảng)'
      : extraLayout === 'two-column'
      ? ' (2 cột)'
      : `${mathMode === 'mathtype' ? ' (MathType)' : ''}${hideTableBorders ? ' (Không kẻ bảng)' : ''}`;
    const layoutOpts = extraLayout === 'no-tables'
      ? { noTables: true }
      : extraLayout === 'two-column'
      ? { layout: 'two-column' as const, showPageNumbers: true }
      : hideTableBorders
      ? { hideTableBorders: true }
      : undefined;
    await exportHtmlToWord(
      exportContainerRef.current,
      `${baseName}${suffix}.docx`,
      mathMode,
      false,
      layoutOpts
    );
  };

  const handleSaveHistory = () => {
    if (!fullSolution) return;
    saveToHistory({
      type: 'GBT',
      subject: language === 'en' ? 'Toán (Tiếng Anh)' : 'Giải cả đề thi',
      grade: 0,
      lessonName: `[Giải cả đề] ${examTitle.replace(/^Giải trọn bộ:\s*/i, '')}`,
      content: fullSolution,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
    onHistorySaved?.();
  };

  const handle1ClickMathFix = () => {
    if (!fullSolution) return;
    const { fixed } = run1ClickMathFix(fullSolution);
    setFullSolution(fixed);
    setFixedNotice(true);
    setTimeout(() => setFixedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Independent Full Exam Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-blue-900 to-violet-900 text-white p-5 md:p-6 shadow-md border border-indigo-700/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-200">
              <Layers className="w-4 h-4" />
              <span>Chế độ Giải Trọn Bộ Đề Thi (Độc lập)</span>
            </div>
            <h3 className="text-xl md:text-2xl font-extrabold tracking-tight">
              Upload cả đề thi — Giải đầy đủ 100% trong 1 lần
            </h3>
            <p className="text-xs md:text-sm text-indigo-100/90 max-w-2xl leading-relaxed">
              Hỗ trợ tải lên toàn bộ file <b>PDF nhiều trang</b>, <b>Word (.docx)</b>, <b>nhiều ảnh chụp đề thi cùng lúc</b> hoặc dán trực tiếp văn bản đề. Hệ thống tự động chia lô thông minh để giải đủ mọi câu (không cắt bớt), tạo bảng đáp án nhanh và hỗ trợ trình chiếu toàn màn hình.
            </p>
          </div>
          {fullSolution && (
            <button
              type="button"
              onClick={() => onPresentContent(fullSolution, examTitle)}
              className="px-4 py-2.5 bg-white text-indigo-900 hover:bg-sky-50 font-extrabold text-sm rounded-xl shadow-md flex items-center gap-2 shrink-0 cursor-pointer transition-all active:scale-95"
            >
              <Presentation className="w-4 h-4 text-indigo-700" />
              <span>Trình chiếu cả đề</span>
            </button>
          )}
        </div>
      </div>

      {/* Upload & Options Card */}
      <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 md:p-6 space-y-5">
        {/* Options Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <label className="block text-xs font-bold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-indigo-600" /> Ngôn ngữ lời giải
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setLanguage('vi')}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                  language === 'vi'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                  language === 'en'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                English Math
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3">
            <label className="block text-xs font-bold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" /> Mức độ trình bày
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setDetailLevel('detailed')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                  detailLevel === 'detailed'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Chi tiết từng bước
              </button>
              <button
                type="button"
                onClick={() => setDetailLevel('concise')}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                  detailLevel === 'concise'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Ngắn gọn + Đáp án
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAnswerTable}
                onChange={(e) => setIncludeAnswerTable(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
              />
              <span>Tạo Bảng đáp án nhanh ở đầu</span>
            </label>
            <label
              className="flex items-center gap-2 text-xs font-bold text-purple-800 cursor-pointer bg-purple-50/80 border border-purple-200/80 rounded-lg px-2 py-1.5"
              title="Sau khi giải xong, AI tự động giải lại độc lập từng câu để soát lỗi tính toán/chọn đáp án và tự sửa sai ngay"
            >
              <input
                type="checkbox"
                checked={autoVerifyAfterSolve}
                onChange={(e) => setAutoVerifyAfterSolve(e.target.checked)}
                className="w-4 h-4 accent-purple-600 rounded cursor-pointer shrink-0"
              />
              <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
              <span>AI tự động kiểm tra &amp; sửa sai</span>
            </label>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 font-medium">Số trang/ảnh mỗi đợt giải:</span>
              <select
                value={pagesPerBatch}
                onChange={(e) => setPagesPerBatch(Number(e.target.value))}
                className="px-2 py-1 rounded-md border border-slate-300 bg-white font-bold text-slate-800 text-xs"
              >
                <option value={1}>1 trang/đợt (Kỹ nhất)</option>
                <option value={2}>2 trang/đợt (Khuyên dùng)</option>
                <option value={3}>3 trang/đợt (Nhanh)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Dropzone for Full Exam Files */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) {
              handleFilesAdded(e.dataTransfer.files);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-white hover:bg-indigo-50/30 rounded-xl p-6 text-center cursor-pointer transition-all"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.doc,.txt,image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                handleFilesAdded(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <div className="flex flex-col items-center gap-2">
            <div className="p-3 rounded-full bg-indigo-100 text-indigo-700">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm md:text-base font-bold text-slate-800">
              Kéo thả hoặc nhấn chọn toàn bộ đề thi (PDF, Word .docx, TXT hoặc chọn nhiều ảnh cùng lúc)
            </p>
            <p className="text-xs text-slate-500">
              Có thể chọn cùng lúc nhiều trang ảnh chụp đề thi — hệ thống sẽ giải lần lượt đầy đủ 100% từng câu
            </p>
          </div>
        </div>

        {/* Uploaded Files Preview List */}
        {uploadedItems.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Đã chọn {uploadedItems.length} tệp đề thi
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm trang/tệp
                </button>
                <button
                  type="button"
                  onClick={clearAllInputs}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {uploadedItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 bg-slate-50"
                >
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="w-10 h-10 object-cover rounded border border-slate-300 bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {idx + 1}. {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {(item.size / 1024).toFixed(0)} KB • {item.kind.toUpperCase()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeUploadedItem(item.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                    title="Gỡ tệp này"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Paste Full Exam Text */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Hoặc dán trực tiếp toàn bộ nội dung văn bản đề thi (tuỳ chọn):
          </label>
          <textarea
            rows={4}
            value={pastedExamText}
            onChange={(e) => setPastedExamText(e.target.value)}
            placeholder="Dán toàn bộ đề thi (Câu 1, Câu 2, ... Câu 22) vào đây nếu thầy/cô không dùng file tải lên..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Action Buttons & Live Progress */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Hệ thống giữ nguyên hình vẽ/đồ thị gốc từ PDF/Word và đảm bảo công thức LaTeX chuẩn.
          </p>
          <div className="flex items-center gap-2.5">
            {isSolving && (
              <button
                type="button"
                onClick={() => { cancelRequestedRef.current = true; }}
                className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <StopCircle className="w-4 h-4" /> Dừng giải
              </button>
            )}
            <button
              type="button"
              disabled={isSolving || (uploadedItems.length === 0 && !pastedExamText.trim())}
              onClick={handleSolveFullExam}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white text-sm font-extrabold shadow-md flex items-center gap-2 cursor-pointer transition-all active:scale-95"
            >
              {isSolving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang giải cả đề...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Giải toàn bộ đề thi ngay</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {isSolving && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                {progressText}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full h-2.5 bg-indigo-200/70 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-600 to-blue-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {error && <ApiErrorBanner error={error} onRetry={handleSolveFullExam} />}
      </div>

      {/* Full Exam Solution Display */}
      {fullSolution && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Result Action Toolbar */}
          <div className="px-4 py-3 md:px-6 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              {solveStatus === 'partial' && !isSolving ? (
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              )}
              <div className="min-w-0">
                <h4 className="font-extrabold text-sm md:text-base text-slate-900 truncate">
                  {examTitle}
                </h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  {isSolving
                    ? `Đang giải đề (${completedBatchesCount}/${Math.max(1, totalBatchesCount)} phần • ${parsedViewData.questions.length} câu)...`
                    : statusDetail ||
                      (parsedViewData.questions.length > 0
                        ? `Đã trích xuất & giải ${parsedViewData.questions.length} câu hỏi`
                        : 'Đã hoàn tất lời giải đề thi')}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 focus-within:border-blue-400 transition-colors max-w-md">
                  <label
                    htmlFor="fullexam-export-filename"
                    className="text-[11px] font-semibold text-slate-500 whitespace-nowrap"
                  >
                    Tên file:
                  </label>
                  <input
                    id="fullexam-export-filename"
                    type="text"
                    value={exportFileName}
                    onChange={(e) => {
                      isCustomFileNameRef.current = true;
                      setExportFileName(e.target.value);
                    }}
                    placeholder="Ví dụ: Lời giải Đề HK1 Toán lớp 12 năm học 2026-2027 Hà Nội"
                    className="bg-transparent text-xs font-medium text-slate-800 outline-none flex-1 min-w-0"
                  />
                  <span className="text-[11px] font-semibold text-slate-400 select-none">.docx</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Status / Continue Solving Action Pill */}
              {!isSolving && solveStatus === 'partial' && (
                <button
                  type="button"
                  onClick={() => handleContinueSolving(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-95"
                  title="Hệ thống mới giải 1 phần của đề — nhấn để giải tiếp phần còn lại"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    Giải tiếp đề
                    {totalBatchesCount > completedBatchesCount
                      ? ` (còn ${totalBatchesCount - completedBatchesCount}/${totalBatchesCount} phần)`
                      : ''}
                  </span>
                </button>
              )}
              {!isSolving && solveStatus === 'complete' && (
                <span
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs select-none"
                  title="Hệ thống đã giải đủ toàn bộ các phần của đề thi"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đã giải toàn bộ đề</span>
                </span>
              )}

              <button
                type="button"
                disabled={isSolving || isVerifying}
                onClick={() => handleVerifyFullExam()}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-95"
                title="AI tự động giải lại độc lập từng câu để soát lỗi tính toán, đối chiếu đề gốc và tự sửa các câu sai"
              >
                {isVerifying ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-200" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>{isVerifying ? 'AI đang kiểm tra...' : 'AI Kiểm tra lại lời giải'}</span>
              </button>

              <button
                type="button"
                disabled={isSolving}
                onClick={() => setShowFigureStudio((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-95 disabled:opacity-60 ${
                  showFigureStudio
                    ? 'bg-emerald-700 text-white'
                    : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white'
                }`}
                title="Mở Xưởng Hình vẽ: AI vẽ lại hình sắc nét, vẽ hình mới, cắt lại từ bất kỳ trang nào của đề gốc hoặc xóa hình thừa"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>AI Vẽ lại / Cắt / Xóa hình ({fullExamFigureCount})</span>
              </button>

              <button
                type="button"
                onClick={() => onPresentContent(fullSolution, examTitle)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
                title="Mở chế độ trình chiếu toàn màn hình (zoom tùy biến & đổi màu nền/chữ)"
              >
                <Presentation className="w-3.5 h-3.5" /> Trình chiếu
              </button>
              <button
                type="button"
                onClick={handle1ClickMathFix}
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Chuẩn hóa nhanh công thức LaTeX"
              >
                <Wand2 className="w-3.5 h-3.5" />
                {fixedNotice ? 'Đã chuẩn hóa!' : 'Sửa công thức'}
              </button>
              <button
                type="button"
                onClick={() => handleExportWord(false, undefined, 'omml')}
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Xuất file Word (.docx) công thức chuẩn Word Equation (OMML)"
              >
                <Download className="w-3.5 h-3.5" /> Xuất Word (Equation)
              </button>
              <button
                type="button"
                disabled={isExportingMathType}
                onClick={() => handleExportWord(false, undefined, 'mathtype')}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs transition-all active:scale-95"
                title="Xuất lời giải chi tiết sang tệp Word (.docx) công thức chuẩn Word MathType"
              >
                <Download className="w-3.5 h-3.5" /> <span>{isExportingMathType ? 'Đang xuất MathType...' : 'Xuất Word (MathType)'}</span>
              </button>
              <SplitWordExportButton
                targetRef={exportContainerRef}
                documentTitle={getResolvedExportBaseName()}
                label="Tải Word từng phần"
                className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs transition-all active:scale-95"
              />
              <button
                type="button"
                onClick={() => handleExportWord(true)}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Tải file Word (.docx) công thức chuẩn Equation (OMML) và ẩn toàn bộ đường kẻ bảng"
              >
                <Download className="w-3.5 h-3.5" /> Word (Không kẻ bảng)
              </button>
              <button
                type="button"
                onClick={() => handleExportWord(false, 'no-tables')}
                className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Tải file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
              >
                <Download className="w-3.5 h-3.5" /> Word (Không dạng bảng)
              </button>
              <button
                type="button"
                onClick={() => handleExportWord(false, 'two-column')}
                className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                title="Tải file Word (.docx) bố cục 2 cột tiết kiệm giấy in ấn"
              >
                <Download className="w-3.5 h-3.5" /> Word 2 cột (Tiết kiệm giấy)
              </button>
              <button
                type="button"
                onClick={() => exportContainerRef.current && printElement(exportContainerRef.current, getResolvedExportBaseName())}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> In
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Đã chép' : 'Sao chép'}
              </button>
              <button
                type="button"
                onClick={handleSaveHistory}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {savedNotice ? 'Đã lưu!' : 'Lưu lịch sử'}
              </button>
            </div>
          </div>

          {/* Filter View Tabs (All / Quick Answer Key / Question-by-Question) */}
          {(parsedViewData.answerTablesMd || parsedViewData.questions.length > 0) && (
            <div className="px-4 py-2.5 md:px-6 bg-white border-b border-slate-200 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  viewFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Toàn bộ bài giải
              </button>
              {parsedViewData.answerTablesMd && (
                <button
                  type="button"
                  onClick={() => setViewFilter('answers')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                    viewFilter === 'answers'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5" /> Bảng đáp án nhanh
                </button>
              )}
              {parsedViewData.questions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setViewFilter('questions');
                    setSelectedQuestionIdx(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    viewFilter === 'questions'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  Xem từng câu ({parsedViewData.questions.length})
                </button>
              )}
            </div>
          )}

          {/* Question Selector Strip when viewing question-by-question */}
          {viewFilter === 'questions' && parsedViewData.questions.length > 0 && (
            <div className="px-4 py-2.5 md:px-6 bg-indigo-50/50 border-b border-indigo-100 flex flex-wrap gap-1.5">
              {parsedViewData.questions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedQuestionIdx(idx)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold border cursor-pointer transition-colors ${
                    selectedQuestionIdx === idx
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {q.title.length > 20 ? `${q.title.slice(0, 20)}...` : q.title}
                </button>
              ))}
            </div>
          )}

          {/* AI Verification Progress / Error / Audit Report Panel */}
          {isVerifying && (
            <div className="mx-4 md:mx-6 mt-4 p-4 rounded-xl bg-purple-50 border border-purple-200 flex items-center gap-3 text-sm text-purple-950 shadow-2xs">
              <Loader2 className="w-5 h-5 animate-spin text-purple-600 shrink-0" />
              <div>
                <p className="font-bold">
                  {verifyProgressText || 'AI đang kiểm tra độc lập từng câu hỏi trong bài giải...'}
                </p>
                <p className="text-xs text-purple-800 mt-0.5">
                  Đang đối chiếu số liệu đề gốc, giải lại từng bước, rà soát đáp án A/B/C/D, Đúng/Sai và tự động sửa lỗi nếu phát hiện sai sót.
                </p>
              </div>
            </div>
          )}

          {verifyError && !isVerifying && (
            <div className="mx-4 md:mx-6 mt-4">
              <ApiErrorBanner
                error={verifyError}
                onDismiss={() => setVerifyError(null)}
                onRetry={() => handleVerifyFullExam()}
              />
            </div>
          )}

          {verifyReport && !isVerifying && (
            <div
              className={`mx-4 md:mx-6 mt-4 rounded-xl border p-4 space-y-3 shadow-2xs ${
                verifyReport.fixedCount === 0 && verifyReport.findings.every((f) => f.isCorrect)
                  ? 'bg-emerald-50/80 border-emerald-300'
                  : 'bg-amber-50/80 border-amber-300'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      verifyReport.fixedCount === 0 && verifyReport.findings.every((f) => f.isCorrect)
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="text-sm font-extrabold text-slate-900">
                        {verifyReport.fixedCount === 0 && verifyReport.findings.every((f) => f.isCorrect)
                          ? 'AI Kiểm tra lời giải: Đã xác thực chính xác'
                          : `AI Kiểm tra lời giải: Đã phát hiện & tự động sửa ${verifyReport.fixedCount} câu sai`}
                      </h5>
                      <span className="px-2 py-0.5 rounded-md bg-white/90 border border-slate-200 text-[11px] font-bold text-slate-700">
                        Đã rà soát {verifyReport.totalChecked} câu
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1 leading-relaxed">{verifyReport.summary}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {preVerifyBackup && (
                    <button
                      type="button"
                      onClick={handleUndoVerifyCorrections}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Khôi phục bản lời giải trước khi AI sửa lỗi"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Hoàn tác
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleVerifyFullExam()}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-purple-50 text-purple-800 border border-purple-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Kiểm tra lại
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifyReport(null)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-white rounded-lg cursor-pointer"
                    title="Đóng báo cáo kiểm tra"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {verifyReport.findings.some((f) => !f.isCorrect) && (
                <div className="space-y-2 pt-2 border-t border-amber-200/80">
                  <p className="text-xs font-bold text-amber-950">
                    Chi tiết các câu phát hiện sai sót &amp; đã sửa chuẩn:
                  </p>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {verifyReport.findings
                      .filter((f) => !f.isCorrect)
                      .map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-white border border-amber-200 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-extrabold text-rose-700">
                              {item.sectionLabel ? `${item.sectionLabel} — ` : ''}
                              {item.questionHeading || `Câu ${idx + 1}`}
                            </span>
                            {item.applied && (
                              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Đã tự động cập nhật vào bài giải
                              </span>
                            )}
                          </div>
                          {(item.originalAnswer || item.correctedAnswer) && (
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              {item.originalAnswer && (
                                <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 line-through">
                                  Cũ: {item.originalAnswer}
                                </span>
                              )}
                              {item.correctedAnswer && (
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                                  Chuẩn: {item.correctedAnswer}
                                </span>
                              )}
                            </div>
                          )}
                          {item.issueDescription && (
                            <div className="text-slate-700 leading-relaxed">
                              <ErrorBoundary>
                                <MathView content={item.issueDescription} preserveOriginalNumbering disableAutoBbtSvg />
                              </ErrorBoundary>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Flexible Figure Management Studio (AI Redraw / Re-crop / Delete) */}
          {showFigureStudio && (
            <div className="mx-4 md:mx-6 mt-4">
              <ExerciseFigureStudioPanel
                markdown={fullSolution}
                onChangeMarkdown={handleFullExamStudioMarkdownChange}
                sourcePages={fullExamSourcePages}
                mode="full_exam"
                problemTextFallback={pastedExamText || ''}
                onClose={() => setShowFigureStudio(false)}
              />
            </div>
          )}

          {/* Rendered Solution Body */}
          <div
            ref={exportContainerRef}
            className="p-5 md:p-8 markdown-body prose prose-slate max-w-none prose-headings:text-slate-800 prose-h2:text-xl prose-h2:font-bold prose-h2:text-indigo-800 prose-h2:border-b prose-h2:border-slate-200 prose-h2:pb-1.5 prose-h2:mt-6 prose-h2:mb-3 prose-h3:text-lg prose-h3:font-bold prose-h3:mt-5 prose-h3:mb-2 prose-table:my-3"
          >
            <ErrorBoundary>
              <MathView
                content={
                  viewFilter === 'answers' && parsedViewData.answerTablesMd
                    ? parsedViewData.answerTablesMd
                    : viewFilter === 'questions' && parsedViewData.questions[selectedQuestionIdx]
                      ? parsedViewData.questions[selectedQuestionIdx].content
                      : fullSolution
                }
                preserveOriginalNumbering
                disableAutoBbtSvg
              />
            </ErrorBoundary>
          </div>

          {/* Bottom Completion Status / Continue Solving Action Bar */}
          {!isSolving && (solveStatus === 'partial' || solveStatus === 'complete') && (
            <div
              className={`px-5 py-4 md:px-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                solveStatus === 'partial'
                  ? 'bg-amber-50/90 border-amber-200'
                  : 'bg-emerald-50/90 border-emerald-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {solveStatus === 'partial' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`text-sm font-extrabold ${
                      solveStatus === 'partial' ? 'text-amber-900' : 'text-emerald-900'
                    }`}
                  >
                    {solveStatus === 'partial'
                      ? 'Hệ thống mới giải 1 phần của đề thi'
                      : 'Đã giải toàn bộ đề thi (100%)'}
                  </p>
                  <p
                    className={`text-xs mt-0.5 ${
                      solveStatus === 'partial' ? 'text-amber-800/90' : 'text-emerald-800/90'
                    }`}
                  >
                    {statusDetail ||
                      (solveStatus === 'partial'
                        ? 'Vẫn còn phần hoặc câu hỏi chưa được giải hết. Nhấn nút bên cạnh để giải tiếp liền mạch.'
                        : `Tất cả ${completedBatchesCount}/${Math.max(1, totalBatchesCount)} phần đề thi${
                            expectedQuestionsCount > 0 || parsedViewData.questions.length > 0
                              ? ` (${parsedViewData.questions.length} câu hỏi)`
                              : ''
                          } đã được giải hoàn chỉnh.`)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {solveStatus === 'partial' ? (
                  <button
                    type="button"
                    onClick={() => handleContinueSolving(false)}
                    className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-extrabold shadow-sm flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Giải tiếp đề</span>
                  </button>
                ) : (
                  <>
                    <span className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs md:text-sm font-extrabold shadow-xs flex items-center gap-1.5 select-none">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đã giải toàn bộ đề</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleContinueSolving(true)}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                      title="Nếu thầy/cô thấy còn câu chưa có trong lời giải, bấm để hệ thống kiểm tra và giải bổ sung"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Giải tiếp nếu còn sót câu</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
