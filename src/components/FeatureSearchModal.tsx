import React, { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search, X, Clock, ArrowRight } from "lucide-react";
import { cn } from "../lib/cn";
import {
  ALL_SEARCHABLE_FEATURES,
  searchAppFeatures,
  type AppFeatureItem,
} from "./featureCatalog";

const RECENT_KEY = "eduplan_recent_feature_ids_v1";

function loadRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentId(id: string) {
  try {
    const current = loadRecentIds().filter((x) => x !== id);
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...current].slice(0, 5)));
  } catch {
    // ignore storage errors
  }
}

interface FeatureSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  onSelectFeature: (item: AppFeatureItem) => void;
}

export const FeatureSearchModal: React.FC<FeatureSearchModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectFeature,
}) => {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setSelectedIndex(0);
    setRecentIds(loadRecentIds());
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  const results = useMemo(() => searchAppFeatures(query), [query]);

  const recentItems = useMemo(() => {
    if (query.trim()) return [];
    return recentIds
      .map((id) => ALL_SEARCHABLE_FEATURES.find((f) => f.id === id))
      .filter((x): x is AppFeatureItem => Boolean(x));
  }, [query, recentIds]);

  const displayList = useMemo(() => {
    if (query.trim()) return results;
    const recentSet = new Set(recentItems.map((i) => i.id));
    return [...recentItems, ...results.filter((i) => !recentSet.has(i.id))];
  }, [query, recentItems, results]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keep active row scrolled into view during arrow key navigation
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLButtonElement>(
      `[data-search-idx="${selectedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex, isOpen]);

  const handleChoose = (item: AppFeatureItem) => {
    saveRecentId(item.id);
    onSelectFeature(item);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          displayList.length === 0 ? 0 : (prev + 1) % displayList.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          displayList.length === 0
            ? 0
            : (prev - 1 + displayList.length) % displayList.length
        );
      } else if (e.key === "Enter" && displayList[selectedIndex]) {
        e.preventDefault();
        handleChoose(displayList[selectedIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!isOpen) return null;

  const recentCount = recentItems.length;

  return (
    <div
      className="no-print print:hidden fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-xs flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm chức năng"
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <Search className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nhập từ khóa chức năng (vd: pdf, word, ppt, qr, trộn đề, 09b, lý, hóa...)"
            className="flex-1 bg-transparent text-[15px] font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              title="Xóa từ khóa"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {displayList.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Không tìm thấy chức năng phù hợp với &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thử tìm bằng từ khóa ngắn hơn như: <span className="font-semibold">pdf</span>,{" "}
                <span className="font-semibold">ppt</span>,{" "}
                <span className="font-semibold">qr</span>,{" "}
                <span className="font-semibold">đề thi</span>,{" "}
                <span className="font-semibold">giáo án</span> hoặc mã mục{" "}
                <span className="font-semibold">03</span>,{" "}
                <span className="font-semibold">09b</span>,{" "}
                <span className="font-semibold">11</span>.
              </p>
            </div>
          ) : (
            displayList.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              const isCurrent = item.actionKind === "tab" && activeTab === item.id;
              const showRecentHeader = !query.trim() && recentCount > 0 && idx === 0;
              const showAllHeader =
                !query.trim() && recentCount > 0 && idx === recentCount;

              return (
                <React.Fragment key={`${item.id}-${idx}`}>
                  {showRecentHeader && (
                    <div className="px-2.5 pt-1.5 pb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      <Clock className="w-3 h-3" />
                      Dùng gần đây
                    </div>
                  )}
                  {showAllHeader && (
                    <div className="px-2.5 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800 mt-1.5">
                      Tất cả chức năng ({results.length})
                    </div>
                  )}
                  <button
                    type="button"
                    data-search-idx={idx}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => handleChoose(item)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer",
                      isSelected
                        ? "bg-blue-50 dark:bg-sky-950/60 ring-1 ring-blue-200 dark:ring-sky-700/70"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    )}
                  >
                    <div
                      className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border",
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {item.code && (
                          <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                            {item.code}
                          </span>
                        )}
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.label}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 shrink-0">
                            Đang mở
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.description}
                      </p>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 max-w-[120px] truncate">
                        {item.groupTitle}
                      </span>
                      {isSelected ? (
                        <CornerDownLeft className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                      )}
                    </div>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Keyboard Hint Footer */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] font-bold">
                ↑↓
              </kbd>{" "}
              chọn
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] font-bold">
                Enter
              </kbd>{" "}
              mở ngay
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] font-bold">
                Esc
              </kbd>{" "}
              đóng
            </span>
          </div>
          <span className="font-semibold tabular-nums">
            {results.length} chức năng
          </span>
        </div>
      </div>
    </div>
  );
};
