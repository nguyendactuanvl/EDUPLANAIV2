import React, { useState, useRef, useEffect, Suspense } from 'react';
import {
  Sigma,
  TrendingUp,
  Box,
  ClipboardCheck,
  BookOpen,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { typesetMathJax } from '../../MarkdownRenderer';
import { MathView } from '../../MathView';
import { TabPrimitive } from './TabPrimitive';
import { TabIntegralRealWorld } from './TabIntegralRealWorld';
import { TabPractice2018 } from './TabPractice2018';
import { SharedCalculusContext } from './mathEngine';

// Lazy-load Three.js 3D Lab so WebGL & Three.js bundle only load when Tab 3 is opened
const TeacherGeometryLab3D = React.lazy(() => import('./TeacherGeometryLab3D'));

type IntegralTabId = 'primitive' | 'integral' | 'geometry_3d' | 'practice_2018';

interface TabConfig {
  id: IntegralTabId;
  shortLabel: string;
  title: string;
  lesson: string;
  icon: React.ComponentType<{ className?: string }>;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}

const TABS: TabConfig[] = [
  {
    id: 'primitive',
    shortLabel: 'Nguyên hàm',
    title: 'Nguyên hàm cơ bản',
    lesson: 'Bài 11',
    icon: Sigma,
    accentText: 'text-emerald-700',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-300'
  },
  {
    id: 'integral',
    shortLabel: 'Tích phân & Thực tiễn',
    title: 'Tích phân & Bài toán thực tiễn',
    lesson: 'Bài 12',
    icon: TrendingUp,
    accentText: 'text-sky-700',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-300'
  },
  {
    id: 'geometry_3d',
    shortLabel: 'Hình học 2D & 3D',
    title: 'Ứng dụng hình học & Phòng Lab 3D',
    lesson: 'Bài 13',
    icon: Box,
    accentText: 'text-indigo-700',
    accentBg: 'bg-indigo-50',
    accentBorder: 'border-indigo-300'
  },
  {
    id: 'practice_2018',
    shortLabel: 'Luyện tập 2018',
    title: 'Luyện tập chuẩn đề GDPT 2018',
    lesson: '3 Phần',
    icon: ClipboardCheck,
    accentText: 'text-amber-700',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-300'
  }
];

export function IntegralCalculusTool() {
  const [activeTab, setActiveTab] = useState<IntegralTabId>('primitive');
  const [sharedContext, setSharedContext] = useState<SharedCalculusContext | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (containerRef.current) {
        typesetMathJax(containerRef.current);
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeTab]);

  return (
    <div ref={containerRef} className="w-full space-y-4">
      {/* Compact Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wide">
                <BookOpen className="w-3.5 h-3.5" />
                Toán 12 · Chương IV · SGK Kết nối tri thức
              </span>
              <span className="inline-flex items-center px-2 py-1 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                Chuẩn GDPT 2018
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Nguyên hàm – Tích phân &amp; Ứng dụng Hình học 2D/3D
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              Tính chính xác bảng nguyên hàm cơ bản, mô phỏng hình thang cong với tổng Riemann, phòng Lab trình chiếu 3D khối tròn xoay &amp; mặt cắt{' '}
              <MathView inline content="$S(x)$" />, cùng đề luyện tập 3 phần chuẩn cấu trúc thi tốt nghiệp THPT.
            </p>
          </div>

          {sharedContext && activeTab !== 'practice_2018' && (
            <button
              type="button"
              onClick={() => setActiveTab('practice_2018')}
              className="self-start lg:self-center inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <ClipboardCheck className="w-4 h-4 text-amber-600" />
              <span>Tạo câu hỏi GDPT 2018 từ bài vừa giải</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 4-Tab Responsive Navigation */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex overflow-x-auto no-scrollbar gap-2">
          {TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer shrink-0',
                  isActive
                    ? cn(tab.accentBg, tab.accentBorder, tab.accentText, 'shadow-2xs ring-1 ring-inset ring-black/5')
                    : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className={cn('w-4 h-4 shrink-0', isActive ? tab.accentText : 'text-slate-400')} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-75">
                      Tab {idx + 1} · {tab.lesson}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold whitespace-nowrap">
                    <span className="hidden sm:inline">{tab.title}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[480px]">
        {activeTab === 'primitive' && (
          <TabPrimitive onContextChange={setSharedContext} />
        )}

        {activeTab === 'integral' && (
          <TabIntegralRealWorld onContextChange={setSharedContext} />
        )}

        {activeTab === 'geometry_3d' && (
          <Suspense
            fallback={
              <div className="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                <div className="text-sm font-bold text-slate-800">
                  Đang khởi tạo Phòng Lab Hình học 2D &amp; 3D (Three.js WebGL)...
                </div>
                <p className="text-xs text-slate-500">
                  Engine đồ họa 3D được nạp động theo yêu cầu để tối ưu tốc độ tải ứng dụng.
                </p>
              </div>
            }
          >
            <TeacherGeometryLab3D onContextChange={setSharedContext} />
          </Suspense>
        )}

        {activeTab === 'practice_2018' && (
          <TabPractice2018 sharedContext={sharedContext} />
        )}
      </div>
    </div>
  );
}

export default IntegralCalculusTool;
