import localforage from "localforage";
import { HistoryItem } from "../types";
import { rescueCodeAndNestedText } from "./utils";

const HISTORY_KEY = "eduplan_history";
const MAX_HISTORY_ITEMS = 12;
const AUX_HISTORY_KEYS = [
  "eduplan_teacher_exams_history",
  "eduplan_worksheet_exams_history",
  "eduplan_shuffled_exams_history",
] as const;

const CACHE_KEY_PREFIXES = [
  "eduplan_cache_",
  "upload_chunk_",
  "examPdf_",
  "examCache_",
] as const;

let didAutoPruneThisSession = false;

const examIdbCache =
  typeof window !== "undefined"
    ? localforage.createInstance({ name: "eduplan_exam_cache", storeName: "exams" })
    : null;

function safeTrimArrayKey(key: string, keepCount: number): number {
  if (typeof localStorage === "undefined") return 0;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return 0;
    if (arr.length <= keepCount) return 0;
    const removed = arr.length - keepCount;
    const trimmed = arr.slice(0, keepCount);
    if (trimmed.length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(trimmed));
    }
    return removed;
  } catch {
    return 0;
  }
}

function autoPruneOversizedHistoryOnce() {
  if (didAutoPruneThisSession || typeof localStorage === "undefined") return;
  didAutoPruneThisSession = true;
  try {
    // Trim main & auxiliary histories gently to lightweight cap
    safeTrimArrayKey(HISTORY_KEY, MAX_HISTORY_ITEMS);
    for (const key of AUX_HISTORY_KEYS) {
      safeTrimArrayKey(key, 8);
    }
    // Remove stale temporary AI response & upload chunks older than current session
    const staleKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith("eduplan_cache_") || k.startsWith("upload_chunk_")) {
        staleKeys.push(k);
      }
    }
    if (staleKeys.length > 10) {
      for (const k of staleKeys.slice(0, staleKeys.length - 5)) {
        try {
          localStorage.removeItem(k);
        } catch {}
      }
    }
  } catch {
    // Ignore storage read errors
  }
}

export const getHistory = (): HistoryItem[] => {
  autoPruneOversizedHistoryOnce();
  const data = localStorage.getItem(HISTORY_KEY);
  if (!data) return [];
  try {
    const items = JSON.parse(data);
    return items.map((item: any) => {
      if (item.content && typeof item.content === "object") {
        let textContent = "";
        try {
          if (item.content.candidates && item.content.candidates[0]?.content?.parts) {
            textContent = item.content.candidates[0].content.parts
              .map((p: any) => p.text)
              .join("");
          } else if (item.content.text) {
            textContent =
              typeof item.content.text === "function"
                ? item.content.text()
                : item.content.text;
          } else {
            textContent = JSON.stringify(item.content);
          }
        } catch {
          textContent = "[Lỗi định dạng dữ liệu]";
        }
        return { ...item, content: rescueCodeAndNestedText(textContent) };
      }
      if (typeof item.content === "string") {
        return { ...item, content: rescueCodeAndNestedText(item.content) };
      }
      return item;
    });
  } catch {
    return [];
  }
};

export const saveToHistory = (item: Omit<HistoryItem, "id" | "createdAt">) => {
  try {
    const history = getHistory();
    const newItem: HistoryItem = {
      ...item,
      id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
      createdAt: Date.now(),
    };
    history.unshift(newItem);
    const trimmed = history.slice(0, MAX_HISTORY_ITEMS);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
    } catch {
      // If quota exceeded, keep only top 5 latest records
      localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed.slice(0, 5)));
    }
    return newItem;
  } catch (e) {
    console.warn("Could not save to history:", e);
    return null;
  }
};

export const deleteFromHistory = (id: string) => {
  const history = getHistory();
  const newHistory = history.filter((h) => h.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
};

export const clearHistory = () => {
  localStorage.removeItem(HISTORY_KEY);
};

export interface HistoryCleanupResult {
  removedHistoryItems: number;
  removedCacheEntries: number;
  freedKB: number;
}

export const getHistoryStorageStats = (): {
  historyCount: number;
  cacheCount: number;
  usedKB: number;
} => {
  if (typeof localStorage === "undefined") {
    return { historyCount: 0, cacheCount: 0, usedKB: 0 };
  }
  let bytes = 0;
  let historyCount = 0;
  let cacheCount = 0;
  try {
    const mainRaw = localStorage.getItem(HISTORY_KEY);
    if (mainRaw) {
      bytes += mainRaw.length * 2;
      const parsed = JSON.parse(mainRaw);
      if (Array.isArray(parsed)) historyCount += parsed.length;
    }
    for (const key of AUX_HISTORY_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        bytes += raw.length * 2;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) historyCount += parsed.length;
      }
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (CACHE_KEY_PREFIXES.some((p) => k.startsWith(p))) {
        const raw = localStorage.getItem(k) || "";
        bytes += raw.length * 2;
        cacheCount += 1;
      }
    }
  } catch {
    // ignore
  }
  return {
    historyCount,
    cacheCount,
    usedKB: Math.round(bytes / 1024),
  };
};

/**
 * Dọn bớt lịch sử cũ & bộ nhớ đệm (chỉ giữ lại `keepCount` bản mới nhất),
 * đồng thời giữ nguyên 100% API Key, cấu hình giao diện, lớp học & học sinh.
 */
export const trimHistoryKeepLatest = async (
  keepCount: number = 5
): Promise<HistoryCleanupResult> => {
  if (typeof localStorage === "undefined") {
    return { removedHistoryItems: 0, removedCacheEntries: 0, freedKB: 0 };
  }
  const beforeKB = getHistoryStorageStats().usedKB;
  let removedHistoryItems = 0;
  let removedCacheEntries = 0;

  removedHistoryItems += safeTrimArrayKey(HISTORY_KEY, keepCount);
  for (const key of AUX_HISTORY_KEYS) {
    removedHistoryItems += safeTrimArrayKey(key, keepCount);
  }

  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    if (CACHE_KEY_PREFIXES.some((p) => k.startsWith(p))) {
      keysToRemove.push(k);
    }
  }
  for (const k of keysToRemove) {
    try {
      localStorage.removeItem(k);
      removedCacheEntries += 1;
    } catch {}
  }

  if (examIdbCache) {
    try {
      await examIdbCache.clear();
    } catch {}
  }

  const afterKB = getHistoryStorageStats().usedKB;
  return {
    removedHistoryItems,
    removedCacheEntries,
    freedKB: Math.max(0, beforeKB - afterKB),
  };
};

/**
 * Xóa toàn bộ lịch sử đã tạo & bộ nhớ đệm (giữ nguyên API Key và cài đặt hệ thống).
 */
export const clearAllCreatedHistory = async (): Promise<HistoryCleanupResult> => {
  return trimHistoryKeepLatest(0);
};
