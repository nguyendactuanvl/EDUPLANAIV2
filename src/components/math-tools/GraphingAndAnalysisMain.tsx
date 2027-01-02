import React, { useState } from "react";
import { Grades6To9GeometryHub, type ThcsGradeTab } from "./Grades6To9GeometryHub";
import { Grade10Graphing } from "./Grade10Graphing";
import { Grade11Graphing } from "./Grade11Graphing";
import { Grade12Graphing } from "./Grade12Graphing";
import { Compass, GraduationCap, Shapes } from "lucide-react";

type GradeViewId =
  | "grade12"
  | "grade11"
  | "grade10"
  | "grade9_func"
  | "grade9_geom"
  | "grade8"
  | "grade7"
  | "grade6";

interface GradeButtonDef {
  id: GradeViewId;
  badge: string;
  title: string;
  subtitle: string;
  level: "THPT" | "THCS";
  activeClass: string;
  idleClass: string;
  badgeActiveClass: string;
  badgeIdleClass: string;
}

const GRADE_BUTTONS: GradeButtonDef[] = [
  {
    id: "grade12",
    badge: "12",
    title: "Lớp 12",
    subtitle: "KSHS & Đồ thị",
    level: "THPT",
    activeClass:
      "bg-gradient-to-br from-emerald-600 to-teal-600 text-white border-emerald-500 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-300/80",
    idleClass:
      "bg-emerald-50/90 hover:bg-emerald-100 text-emerald-950 border-emerald-300/90 hover:border-emerald-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-emerald-600 text-white",
  },
  {
    id: "grade11",
    badge: "11",
    title: "Lớp 11",
    subtitle: "Lượng giác, Mũ & Log",
    level: "THPT",
    activeClass:
      "bg-gradient-to-br from-purple-600 to-violet-600 text-white border-purple-500 shadow-md shadow-purple-600/25 ring-2 ring-purple-300/80",
    idleClass:
      "bg-purple-50/90 hover:bg-purple-100 text-purple-950 border-purple-300/90 hover:border-purple-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-purple-600 text-white",
  },
  {
    id: "grade10",
    badge: "10",
    title: "Lớp 10",
    subtitle: "Parabol & BPT",
    level: "THPT",
    activeClass:
      "bg-gradient-to-br from-blue-600 to-indigo-600 text-white border-blue-500 shadow-md shadow-blue-600/25 ring-2 ring-blue-300/80",
    idleClass:
      "bg-blue-50/90 hover:bg-blue-100 text-blue-950 border-blue-300/90 hover:border-blue-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-blue-600 text-white",
  },
  {
    id: "grade9_func",
    badge: "9",
    title: "Lớp 9 (KSHS)",
    subtitle: "Đồ thị & Hàm số",
    level: "THCS",
    activeClass:
      "bg-gradient-to-br from-cyan-600 to-sky-600 text-white border-cyan-500 shadow-md shadow-cyan-600/25 ring-2 ring-cyan-300/80",
    idleClass:
      "bg-cyan-50/90 hover:bg-cyan-100 text-cyan-950 border-cyan-300/90 hover:border-cyan-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-cyan-600 text-white",
  },
  {
    id: "grade9_geom",
    badge: "9",
    title: "Lớp 9 (Hình)",
    subtitle: "Đường tròn & 3D",
    level: "THCS",
    activeClass:
      "bg-gradient-to-br from-indigo-600 to-blue-700 text-white border-indigo-500 shadow-md shadow-indigo-600/25 ring-2 ring-indigo-300/80",
    idleClass:
      "bg-indigo-50/90 hover:bg-indigo-100 text-indigo-950 border-indigo-300/90 hover:border-indigo-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-indigo-600 text-white",
  },
  {
    id: "grade8",
    badge: "8",
    title: "Lớp 8",
    subtitle: "Hình học & Chóp",
    level: "THCS",
    activeClass:
      "bg-gradient-to-br from-amber-500 to-orange-600 text-white border-amber-500 shadow-md shadow-amber-600/25 ring-2 ring-amber-300/80",
    idleClass:
      "bg-amber-50/90 hover:bg-amber-100 text-amber-950 border-amber-300/90 hover:border-amber-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-amber-600 text-white",
  },
  {
    id: "grade7",
    badge: "7",
    title: "Lớp 7",
    subtitle: "Tam giác & Lăng trụ",
    level: "THCS",
    activeClass:
      "bg-gradient-to-br from-orange-600 to-rose-600 text-white border-orange-500 shadow-md shadow-orange-600/25 ring-2 ring-orange-300/80",
    idleClass:
      "bg-orange-50/90 hover:bg-orange-100 text-orange-950 border-orange-300/90 hover:border-orange-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-orange-600 text-white",
  },
  {
    id: "grade6",
    badge: "6",
    title: "Lớp 6",
    subtitle: "Hình học trực quan",
    level: "THCS",
    activeClass:
      "bg-gradient-to-br from-rose-600 to-pink-600 text-white border-rose-500 shadow-md shadow-rose-600/25 ring-2 ring-rose-300/80",
    idleClass:
      "bg-rose-50/90 hover:bg-rose-100 text-rose-950 border-rose-300/90 hover:border-rose-500 shadow-2xs",
    badgeActiveClass: "bg-white/20 text-white",
    badgeIdleClass: "bg-rose-600 text-white",
  },
];

const isThcsTab = (id: GradeViewId): id is ThcsGradeTab =>
  id === "grade9_func" || id === "grade9_geom" || id === "grade8" || id === "grade7" || id === "grade6";

export const GraphingAndAnalysisMain: React.FC = () => {
  const [activeGrade, setActiveGrade] = useState<GradeViewId>("grade12");

  return (
    <div className="flex flex-col gap-3.5 max-w-[95rem] mx-auto w-full p-2 sm:p-4">
      {/* Header + Prominent Descending Grade Selector (Lớp 12 -> 11 -> 10 -> 9 -> 8 -> 7 -> 6) */}
      <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-xl shadow-sm shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                1. Hỗ trợ Vẽ hình &amp; Khảo sát hàm số (KSHS) • Từ Lớp 12 đến Lớp 6
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chọn nhanh khối lớp bên dưới: THPT (Lớp 12, 11, 10) &amp; THCS (Lớp 9, 8, 7, 6)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              <GraduationCap className="w-3.5 h-3.5" />
              THPT: 12 → 10
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Shapes className="w-3.5 h-3.5" />
              THCS: 9 → 6
            </span>
          </div>
        </div>

        {/* Prominent Grade Action Buttons Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {GRADE_BUTTONS.map((btn) => {
            const isActive = activeGrade === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setActiveGrade(btn.id)}
                className={`group flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-left transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                  isActive ? btn.activeClass : btn.idleClass
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 tabular-nums shadow-2xs ${
                    isActive ? btn.badgeActiveClass : btn.badgeIdleClass
                  }`}
                >
                  {btn.badge}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-[13px] font-extrabold leading-tight truncate flex items-center gap-1">
                    {btn.title}
                  </div>
                  <div
                    className={`text-[10px] font-semibold leading-tight truncate mt-0.5 ${
                      isActive ? "text-white/90" : "opacity-75"
                    }`}
                  >
                    {btn.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grade Content */}
      <div className="transition-all flex-1">
        {activeGrade === "grade12" && <Grade12Graphing />}
        {activeGrade === "grade11" && <Grade11Graphing />}
        {activeGrade === "grade10" && <Grade10Graphing />}
        {isThcsTab(activeGrade) && (
          <Grades6To9GeometryHub controlledGradeTab={activeGrade} hideGradeSelector />
        )}
      </div>
    </div>
  );
};
