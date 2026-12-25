import { exportHtmlToWord } from '../lib/exportUtils';
import { SplitWordExportButton } from '../components/SplitWordExportButton';
import React, { useState, useEffect, useRef } from "react";
import {
  getHistory,
  deleteFromHistory,
  trimHistoryKeepLatest,
  clearAllCreatedHistory,
  getHistoryStorageStats,
} from "../lib/history";
import { HistoryItem } from "../types";
import { Trash2, Download, Clock, BookOpen, Sparkles, CheckCircle2 } from "lucide-react";
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { cn } from "../lib/utils";
import { printElement } from '../lib/print';
import { FeatureQuickGuideBanner } from "../components/FeatureQuickGuideBanner";


export function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>('all');
  const [viewingItem, setViewingItem] = useState<HistoryItem | null>(null);
  const [confirmMode, setConfirmMode] = useState<'none' | 'trim' | 'clearAll'>('none');
  const [cleanupMessage, setCleanupMessage] = useState<string | null>(null);
  const [storageStats, setStorageStats] = useState(() => getHistoryStorageStats());

  const exportRef = useRef<HTMLDivElement>(null);

  const refreshHistory = () => {
    setHistory(getHistory());
    setStorageStats(getHistoryStorageStats());
  };

  useEffect(() => {
    refreshHistory();
  }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteFromHistory(id);
    refreshHistory();
    if (viewingItem?.id === id) {
      setViewingItem(null);
    }
  };

  const handleTrimOld = async () => {
    const res = await trimHistoryKeepLatest(5);
    refreshHistory();
    setConfirmMode('none');
    setCleanupMessage(
      `Đã dọn ${res.removedHistoryItems} bản ghi cũ và ${res.removedCacheEntries} tệp đệm (giải phóng ~${res.freedKB} KB), giữ lại 5 bản mới nhất.`
    );
  };

  const handleClearAll = async () => {
    const res = await clearAllCreatedHistory();
    refreshHistory();
    setViewingItem(null);
    setConfirmMode('none');
    setCleanupMessage(
      `Đã xóa sạch lịch sử đã tạo (${res.removedHistoryItems} bản ghi, ${res.removedCacheEntries} tệp đệm — giải phóng ~${res.freedKB} KB). API Key & cài đặt vẫn giữ nguyên.`
    );
  };

  const handleExportPDF = () => {
    printElement(exportRef.current, "Lich_su");
  };

  const handleExportWord = async (item: HistoryItem, mode: 'omml' | 'mathtype' = 'omml', hideTableBorders: boolean = false, extraLayout?: 'no-tables' | 'two-column') => {
    if (!exportRef.current) return;
    const baseName = `Giao_an_${item.lessonName ? item.lessonName.substring(0, 30) : 'bai_hoc'}`;
    const suffix = extraLayout === 'no-tables'
      ? '_KhongDangBang'
      : extraLayout === 'two-column'
      ? '_2Cot_TietKiemGiay'
      : `${mode === 'mathtype' ? '_MathType' : ''}${hideTableBorders ? '_KhongKeBang' : ''}`;
    const layoutOpts = extraLayout === 'no-tables'
      ? { noTables: true }
      : extraLayout === 'two-column'
      ? { layout: 'two-column' as const, showPageNumbers: true }
      : hideTableBorders
      ? { hideTableBorders: true }
      : undefined;
    await exportHtmlToWord(
      exportRef.current,
      `${baseName}${suffix}.docx`,
      mode,
      false,
      layoutOpts
    );
  };

  const filteredHistory = history.filter(item =>
    selectedGrade === 'all' ? true : item.grade === selectedGrade
  );

  return (
    <div className="flex flex-col lg:flex-row min-h-full bg-slate-50 lg:overflow-hidden">
      {/* Sidebar / List */}
      <div className="w-full lg:w-1/3 lg:border-r border-b lg:border-b-0 border-slate-200 bg-white flex flex-col h-auto lg:h-full shrink-0">
        <div className="p-4 border-b border-slate-200">
          <FeatureQuickGuideBanner sectionId="history" />
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            <div>
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600" />
                Lịch sử đã tạo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {history.length} bản ghi • Bộ nhớ đệm: ~{storageStats.usedKB} KB
              </p>
            </div>
            {(history.length > 0 || storageStats.cacheCount > 0) && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConfirmMode(confirmMode === 'trim' ? 'none' : 'trim')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors cursor-pointer"
                  title="Xóa bớt lịch sử cũ và tệp đệm, chỉ giữ lại 5 bản mới nhất"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Dọn bớt
                </button>
                <button
                  onClick={() => setConfirmMode(confirmMode === 'clearAll' ? 'none' : 'clearAll')}
                  className="px-2.5 py-1 rounded-md bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Xóa tất cả
                </button>
              </div>
            )}
          </div>

          {confirmMode !== 'none' && (
            <div className="mb-3 p-3 rounded-lg border border-amber-200 bg-amber-50/80 text-xs text-slate-700 space-y-2">
              <p className="font-medium">
                {confirmMode === 'trim'
                  ? "Xóa bớt lịch sử cũ & bộ nhớ đệm (chỉ giữ lại 5 bản mới nhất)? API Key và cài đặt vẫn được giữ nguyên."
                  : "Xóa TẤT CẢ lịch sử đã tạo & bộ nhớ đệm để giải phóng tối đa bộ nhớ? API Key và cài đặt vẫn được giữ nguyên."}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setConfirmMode('none')}
                  className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  onClick={confirmMode === 'trim' ? handleTrimOld : handleClearAll}
                  className={cn(
                    "px-2.5 py-1 rounded text-white font-semibold cursor-pointer",
                    confirmMode === 'trim'
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-red-600 hover:bg-red-700"
                  )}
                >
                  {confirmMode === 'trim' ? "Xác nhận dọn bớt" : "Xác nhận xóa hết"}
                </button>
              </div>
            </div>
          )}

          {cleanupMessage && (
            <div className="mb-3 p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 flex items-start justify-between gap-2">
              <span className="flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{cleanupMessage}</span>
              </span>
              <button
                onClick={() => setCleanupMessage(null)}
                className="text-emerald-600 hover:text-emerald-800 font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setSelectedGrade('all')}
              className={cn(
                "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                selectedGrade === 'all' ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              Tất cả
            </button>
            {[10, 11, 12].map(grade => (
              <button
                key={grade}
                onClick={() => setSelectedGrade(grade)}
                className={cn(
                  "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors",
                  selectedGrade === grade ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                Khối {grade}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filteredHistory.length === 0 ? (
            <div className="text-center p-8 text-slate-400">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>Chưa có lịch sử nào cho lựa chọn này.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setViewingItem(item)}
                  className={cn(
                    "p-3 rounded-lg border cursor-pointer transition-colors group",
                    viewingItem?.id === item.id
                      ? "bg-emerald-50 border-emerald-200"
                      : "bg-white border-slate-200 hover:border-emerald-300 hover:bg-slate-50"
                  )}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {item.type === "GBT" ? "Giải bài tập" : item.type === "PHT" ? "Phiếu bài tập" : (item.grade === 0 ? "Khác" : `Lớp ${item.grade}`)} • {item.subject}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <h3 className="font-medium text-slate-800 text-sm line-clamp-2 mt-1">
                    {item.lessonName || "Bài học không tên"}
                  </h3>

                  <div className="flex justify-end gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => handleDelete(item.id, e)}
                      className="p-1.5 text-slate-400 hover:text-red-500 rounded bg-white border border-slate-200 hover:border-red-200 shadow-sm cursor-pointer"
                      title="Xóa bản ghi này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content Viewer */}
      <div className="w-full lg:w-2/3 bg-slate-50 p-6 flex flex-col min-h-screen lg:min-h-0 lg:overflow-hidden">
        {viewingItem ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full lg:overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-lg text-slate-800">{viewingItem.lessonName}</h3>
                <p className="text-sm text-slate-500">Môn: {viewingItem.subject} {viewingItem.grade !== 0 && `• Lớp ${viewingItem.grade}`}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleExportWord(viewingItem, 'omml')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                  title="Xuất file Word (.docx) công thức chuẩn Word Equation (OMML)"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất Word (Equation)</span>
                </button>
                <button
                  onClick={() => handleExportWord(viewingItem, 'mathtype')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                  title="Xuất file Word (.docx) công thức chuẩn Word MathType"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất Word (MathType)</span>
                </button>
                <SplitWordExportButton
                  targetRef={exportRef}
                  documentTitle={viewingItem.lessonName || "Tài liệu lưu trữ"}
                  label="Tải Word từng phần"
                  className="flex items-center gap-1.5 px-3 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                />
                <button
                  onClick={() => handleExportWord(viewingItem, 'omml', true)}
                  className="flex items-center gap-1.5 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                  title="Tải file Word (.docx) công thức chuẩn Equation (OMML) và ẩn toàn bộ đường kẻ bảng"
                >
                  <Download className="w-4 h-4" />
                  <span>Word (Không kẻ bảng)</span>
                </button>
                <button
                  onClick={() => handleExportWord(viewingItem, 'omml', false, 'no-tables')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                  title="Tải file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
                >
                  <Download className="w-4 h-4" />
                  <span>Word (Không dạng bảng)</span>
                </button>
                <button
                  onClick={() => handleExportWord(viewingItem, 'omml', false, 'two-column')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                  title="Tải file Word (.docx) bố cục 2 cột tiết kiệm giấy in ấn"
                >
                  <Download className="w-4 h-4" />
                  <span>Word 2 cột (Tiết kiệm giấy)</span>
                </button>
                <button
                  onClick={() => handleExportPDF()}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors shadow-sm text-xs font-bold cursor-pointer"
                >
                  <span className="text-xs font-bold border-2 border-current px-1 rounded">PDF</span>
                  <span>Tải PDF</span>
                </button>
              </div>
            </div>
            <div className="p-8 overflow-y-auto flex-1">
              <div ref={exportRef}>
                <MarkdownRenderer content={viewingItem.content} />
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <BookOpen className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-lg font-medium">Chọn một giáo án từ danh sách để xem chi tiết</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoryPage;
