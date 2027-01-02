import { apiFetch, classifyApiErrorStatus } from '../../lib/apiFetch';
import { DEFAULT_GEMINI_MODEL } from '../../services/geminiService';
import {
  buildCompactTypePromptList,
  getAllowedTypeIds,
  normalizeLevel,
} from './curriculumIndex';
import type {
  BatchTaggingProgress,
  CognitiveLevel,
  CurriculumScope,
  QuestionItem,
} from './types';

/**
 * Exact System Prompt requested for low-token, strict-JSON batch classification.
 */
export const TOPIC_TAGGER_SYSTEM_PROMPT =
  'Bạn là chuyên gia phân loại câu hỏi Toán THPT theo chương trình GDPT 2018. Đọc danh sách câu hỏi (`id`, `content`) và gán cho mỗi câu đúng 1 `typeId` trong danh sách cung cấp kèm `level` (`NB`, `TH`, `VD`, `VDC`). Nếu không khớp dạng nào, gán `"typeId": "OTHER"`. Tuyệt đối không viết lại đề, không giải bài, không giải thích. Trả về duy nhất mảng JSON hợp lệ: `[{"id":"D1_C1","typeId":"G12_T01_D03","level":"TH"}]`.';

export interface BatchTaggingController {
  isPaused: () => boolean;
  isCancelled: () => boolean;
}

export interface TagAssignment {
  id: string;
  typeId: string;
  level: CognitiveLevel;
}

export interface RunBatchTaggingOptions {
  questions: QuestionItem[];
  scope: CurriculumScope;
  batchSize?: number; // 15–20 (default 18)
  interBatchDelayMs?: number; // default 1500ms
  controller: BatchTaggingController;
  onProgress: (progress: BatchTaggingProgress) => void;
  onBatchComplete: (assignments: TagAssignment[], failedIds: string[], errorMessage?: string) => void;
}

const RETRY_DELAYS_MS = [3000, 6000, 12000];

function buildCompactQuestionContent(q: QuestionItem): string {
  const parts: string[] = [];
  let stem = (q.stem || q.rawContent || '').trim();
  stem = stem.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g, '[HÌNH]');
  if (stem.length > 750) {
    stem = stem.slice(0, 750) + '…';
  }
  parts.push(stem);

  if (q.kind === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
    const optSummary = q.options
      .slice(0, 4)
      .map((o) => `${o.label}. ${o.text.replace(/\s+/g, ' ').trim().slice(0, 90)}`)
      .join(' | ');
    if (optSummary) parts.push(optSummary);
  } else if (q.kind === 'tf' && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
    const tfSummary = q.tfStatements
      .slice(0, 4)
      .map((s) => `${s.label}) ${s.text.replace(/\s+/g, ' ').trim().slice(0, 110)}`)
      .join(' | ');
    if (tfSummary) parts.push(tfSummary);
  }

  return parts.join('\n').trim();
}

async function interruptibleSleep(
  ms: number,
  controller: BatchTaggingController,
  onTick?: (remainingMs: number) => void
): Promise<boolean> {
  const endAt = Date.now() + ms;
  while (Date.now() < endAt) {
    if (controller.isCancelled()) return false;
    const remaining = endAt - Date.now();
    onTick?.(remaining);
    await new Promise((resolve) => setTimeout(resolve, Math.min(200, remaining)));
  }
  return !controller.isCancelled();
}

async function waitWhilePaused(controller: BatchTaggingController): Promise<boolean> {
  while (controller.isPaused()) {
    if (controller.isCancelled()) return false;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return !controller.isCancelled();
}

export function parseBatchTagResponse(
  rawText: string,
  allowedIds: Set<string>,
  expectedBatchIds: string[]
): TagAssignment[] {
  let cleaned = String(rawText || '').trim();
  if (!cleaned) return [];

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  const firstBracket = cleaned.indexOf('[');
  const lastBracket = cleaned.lastIndexOf(']');
  const jsonCandidate =
    firstBracket !== -1 && lastBracket > firstBracket
      ? cleaned.slice(firstBracket, lastBracket + 1)
      : cleaned;

  let parsed: any = null;
  try {
    parsed = JSON.parse(jsonCandidate);
  } catch {
    try {
      const noTrailingComma = jsonCandidate.replace(/,\s*([\]}])/g, '$1');
      parsed = JSON.parse(noTrailingComma);
    } catch {
      const objects: any[] = [];
      const objRegex = /\{[^{}]*"id"\s*:\s*"[^"]+"[^{}]*\}/g;
      let om: RegExpExecArray | null;
      while ((om = objRegex.exec(cleaned)) !== null) {
        try {
          objects.push(JSON.parse(om[0].replace(/,\s*\}/g, '}')));
        } catch {
          // ignore malformed object
        }
      }
      parsed = objects;
    }
  }

  const arr: any[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.items)
    ? parsed.items
    : Array.isArray(parsed?.results)
    ? parsed.results
    : [];

  const expectedSet = new Set(expectedBatchIds);
  const map = new Map<string, TagAssignment>();

  for (const entry of arr) {
    if (!entry || typeof entry !== 'object') continue;
    const id = String(entry.id ?? '').trim();
    if (!id || !expectedSet.has(id)) continue;
    const rawType = String(entry.typeId ?? entry.type_id ?? 'OTHER').trim();
    const validTypeId = allowedIds.has(rawType) ? rawType : 'OTHER';
    const level = normalizeLevel(entry.level);
    map.set(id, { id, typeId: validTypeId, level });
  }

  return Array.from(map.values());
}

async function callGeminiTagBatch(
  prompt: string,
  controller: BatchTaggingController,
  onRetryStatus: (attempt: number, maxRetries: number, delayMs: number, message: string) => void
): Promise<string> {
  let lastError: any = null;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (controller.isCancelled()) {
      throw new Error('CANCELLED');
    }

    try {
      const response = await apiFetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemInstruction: TOPIC_TAGGER_SYSTEM_PROMPT,
          model: DEFAULT_GEMINI_MODEL,
          temperature: 0,
          responseMimeType: 'application/json',
          fastMode: true,
        }),
      });

      if (!response.ok) {
        let errText = '';
        try {
          errText = await response.text();
        } catch {}
        let parsedMsg = errText;
        try {
          const errJson = JSON.parse(errText);
          parsedMsg = errJson?.error?.message || errJson?.error || errText;
        } catch {}

        const errObj: any = new Error(parsedMsg || `Lỗi HTTP ${response.status}`);
        errObj.status = response.status;
        throw errObj;
      }

      const data = await response.json();
      return data?.result || data?.text || (typeof data === 'string' ? data : JSON.stringify(data));
    } catch (err: any) {
      if (err?.message === 'CANCELLED' || controller.isCancelled()) {
        throw new Error('CANCELLED');
      }

      lastError = err;
      const status = typeof err?.status === 'number' ? err.status : 0;
      const errMsg = String(err?.message || err || '');
      const classified = classifyApiErrorStatus(status, errMsg);
      const isRateLimit =
        classified === 'rate_limited' ||
        status === 429 ||
        /429|quota|rate.?limit|resource.?exhausted/i.test(errMsg);

      if (isRateLimit && attempt < RETRY_DELAYS_MS.length) {
        const delayMs = RETRY_DELAYS_MS[attempt];
        onRetryStatus(
          attempt + 1,
          RETRY_DELAYS_MS.length,
          delayMs,
          `Gặp giới hạn tốc độ (429). Đang thử lại lần ${attempt + 1}/${RETRY_DELAYS_MS.length} sau ${Math.round(
            delayMs / 1000
          )}s…`
        );
        const ok = await interruptibleSleep(delayMs, controller, (rem) => {
          onRetryStatus(
            attempt + 1,
            RETRY_DELAYS_MS.length,
            rem,
            `Gặp lỗi 429 — đang xoay vòng key & chờ ${Math.ceil(rem / 1000)}s (lần ${attempt + 1}/${RETRY_DELAYS_MS.length})…`
          );
        });
        if (!ok) throw new Error('CANCELLED');
        continue;
      }

      throw err;
    }
  }

  throw lastError || new Error('Không thể phân loại lô câu hỏi sau khi thử lại.');
}

export async function runBatchTopicTagging(
  options: RunBatchTaggingOptions
): Promise<BatchTaggingProgress> {
  const {
    questions,
    scope,
    controller,
    onProgress,
    onBatchComplete,
    interBatchDelayMs = 1500,
  } = options;
  const batchSize = Math.max(10, Math.min(25, Math.round(options.batchSize ?? 18)));

  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    const empty: BatchTaggingProgress = {
      phase: 'done',
      currentBatch: 0,
      totalBatches: 0,
      processedQuestions: 0,
      totalQuestions: 0,
      taggedCount: 0,
      otherCount: 0,
      failedBatchCount: 0,
      statusMessage: 'Không có câu hỏi nào để phân loại.',
    };
    onProgress(empty);
    return empty;
  }

  const compactTypes = buildCompactTypePromptList(scope);
  const allowedIds = getAllowedTypeIds(scope);

  const batches: QuestionItem[][] = [];
  for (let i = 0; i < totalQuestions; i += batchSize) {
    batches.push(questions.slice(i, i + batchSize));
  }

  let processedQuestions = 0;
  let taggedCount = 0;
  let otherCount = 0;
  let failedBatchCount = 0;

  for (let bIdx = 0; bIdx < batches.length; bIdx++) {
    if (controller.isPaused()) {
      onProgress({
        phase: 'paused',
        currentBatch: bIdx + 1,
        totalBatches: batches.length,
        processedQuestions,
        totalQuestions,
        taggedCount,
        otherCount,
        failedBatchCount,
        statusMessage: `Đã tạm dừng ở lô ${bIdx + 1}/${batches.length} — ${processedQuestions}/${totalQuestions} câu`,
      });
      const resumed = await waitWhilePaused(controller);
      if (!resumed) {
        const cancelled: BatchTaggingProgress = {
          phase: 'cancelled',
          currentBatch: bIdx,
          totalBatches: batches.length,
          processedQuestions,
          totalQuestions,
          taggedCount,
          otherCount,
          failedBatchCount,
          statusMessage: `Đã hủy tại ${processedQuestions}/${totalQuestions} câu (giữ nguyên các câu đã phân loại).`,
        };
        onProgress(cancelled);
        return cancelled;
      }
    }

    if (controller.isCancelled()) {
      const cancelled: BatchTaggingProgress = {
        phase: 'cancelled',
        currentBatch: bIdx,
        totalBatches: batches.length,
        processedQuestions,
        totalQuestions,
        taggedCount,
        otherCount,
        failedBatchCount,
        statusMessage: `Đã hủy tại ${processedQuestions}/${totalQuestions} câu (giữ nguyên các câu đã phân loại).`,
      };
      onProgress(cancelled);
      return cancelled;
    }

    const batch = batches[bIdx];
    const batchIds = batch.map((q) => q.id);
    const payloadQuestions = batch.map((q) => ({
      id: q.id,
      content: buildCompactQuestionContent(q),
    }));

    const userPrompt = [
      'DANH SÁCH DẠNG BÀI (typeId: Tên dạng bài):',
      compactTypes,
      '',
      'DANH SÁCH CÂU HỎI CẦN GẮN NHÃN (JSON):',
      JSON.stringify(payloadQuestions),
    ].join('\n');

    onProgress({
      phase: 'running',
      currentBatch: bIdx + 1,
      totalBatches: batches.length,
      processedQuestions,
      totalQuestions,
      taggedCount,
      otherCount,
      failedBatchCount,
      statusMessage: `Đang phân loại lô ${bIdx + 1}/${batches.length} — ${processedQuestions}/${totalQuestions} câu…`,
    });

    try {
      const rawReply = await callGeminiTagBatch(userPrompt, controller, (attempt, maxRetries, remMs, msg) => {
        onProgress({
          phase: 'retrying',
          currentBatch: bIdx + 1,
          totalBatches: batches.length,
          processedQuestions,
          totalQuestions,
          taggedCount,
          otherCount,
          failedBatchCount,
          retryAttempt: attempt,
          retryMax: maxRetries,
          waitSeconds: Math.ceil(remMs / 1000),
          statusMessage: msg,
        });
      });

      const assignments = parseBatchTagResponse(rawReply, allowedIds, batchIds);
      const assignedIds = new Set(assignments.map((a) => a.id));
      const missingIds = batchIds.filter((id) => !assignedIds.has(id));

      for (const a of assignments) {
        if (a.typeId === 'OTHER') otherCount++;
        else taggedCount++;
      }
      otherCount += missingIds.length;
      processedQuestions += batch.length;

      onBatchComplete(assignments, missingIds);
    } catch (err: any) {
      if (err?.message === 'CANCELLED' || controller.isCancelled()) {
        const cancelled: BatchTaggingProgress = {
          phase: 'cancelled',
          currentBatch: bIdx,
          totalBatches: batches.length,
          processedQuestions,
          totalQuestions,
          taggedCount,
          otherCount,
          failedBatchCount,
          statusMessage: `Đã hủy tại ${processedQuestions}/${totalQuestions} câu (giữ nguyên các câu đã phân loại).`,
        };
        onProgress(cancelled);
        return cancelled;
      }

      failedBatchCount++;
      processedQuestions += batch.length;
      const errMessage = err?.message || 'Lỗi không xác định khi gọi AI';
      onBatchComplete([], batchIds, errMessage);
    }

    if (bIdx + 1 < batches.length) {
      const ok = await interruptibleSleep(interBatchDelayMs, controller, (rem) => {
        onProgress({
          phase: controller.isPaused() ? 'paused' : 'waiting',
          currentBatch: bIdx + 1,
          totalBatches: batches.length,
          processedQuestions,
          totalQuestions,
          taggedCount,
          otherCount,
          failedBatchCount,
          waitSeconds: Math.ceil(rem / 1000),
          statusMessage: `Đã xong lô ${bIdx + 1}/${batches.length} (${processedQuestions}/${totalQuestions} câu) — nghỉ ${Math.ceil(
            rem / 1000
          )}s trước lô tiếp theo…`,
        });
      });
      if (!ok) {
        const cancelled: BatchTaggingProgress = {
          phase: 'cancelled',
          currentBatch: bIdx + 1,
          totalBatches: batches.length,
          processedQuestions,
          totalQuestions,
          taggedCount,
          otherCount,
          failedBatchCount,
          statusMessage: `Đã hủy tại ${processedQuestions}/${totalQuestions} câu (giữ nguyên các câu đã phân loại).`,
        };
        onProgress(cancelled);
        return cancelled;
      }
    }
  }

  const finalState: BatchTaggingProgress = {
    phase: failedBatchCount === batches.length ? 'error' : 'done',
    currentBatch: batches.length,
    totalBatches: batches.length,
    processedQuestions,
    totalQuestions,
    taggedCount,
    otherCount,
    failedBatchCount,
    statusMessage:
      failedBatchCount > 0
        ? `Hoàn tất ${totalQuestions} câu (${taggedCount} câu khớp dạng, ${otherCount} câu Khác, ${failedBatchCount} lô lỗi).`
        : `Hoàn tất phân loại ${totalQuestions} câu (${taggedCount} câu khớp dạng, ${otherCount} câu Khác)!`,
  };
  onProgress(finalState);
  return finalState;
}
