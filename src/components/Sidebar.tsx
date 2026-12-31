import {
  Trophy, BookOpen, Calendar, FileText, Sparkles, Clock,
  ClipboardList, FileEdit, FileCheck, Award,
  Calculator, HelpCircle, Sun, Moon, GraduationCap,
  Dna, Zap, Shuffle, FlaskConical, Languages, Bot, Target, BookOpenCheck, Phone, Wand2
} from "lucide-react";
import { cn } from "../lib/cn";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenSettings?: (defaultTab?: "apikey" | "subjects") => void;
  onOpenGuide?: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

interface NavItem {
  id: string;
  code?: string;
  label: string;
  icon: typeof Sparkles;
  isAction?: boolean;
}

interface NavGroup {
  title: string;
  iconAccent: string;
  items: NavItem[];
}

export function Sidebar({
  activeTab,
  setActiveTab,
  onOpenGuide,
  isDarkMode = false,
  onToggleTheme,
}: SidebarProps) {
  const navGroups: NavGroup[] = [
    {
      title: "Chuyên môn & Soạn giảng",
      iconAccent: "text-sky-300/90 group-hover:text-sky-200",
      items: [
        { id: "edu_ai_assistant", code: "00", label: "Trợ lí Giáo dục AI THPT", icon: Bot },
        { id: "worksheets", code: "01", label: "Phiếu học tập", icon: ClipboardList },
        { id: "exercise", code: "02", label: "Giải bài tập", icon: Sparkles },
        { id: "exercise_developer", code: "2b", label: "Phát triển bài tập", icon: Wand2 },
        { id: "pdf2word", code: "03", label: "Chuyển PDF sang Word", icon: FileEdit },
        { id: "exam_shuffler", code: "04", label: "Khảo thí & Chấm OMR", icon: Shuffle },
        { id: "exam", code: "05", label: "Tạo & Trộn đề (Ma trận)", icon: FileCheck },
        { id: "isomorphic_exam", code: "5b", label: "Tạo đề tương tự (Đẳng cấu)", icon: Sparkles },
        { id: "study_guide_matrix", code: "5c", label: "Soạn Đề cương theo Ma trận", icon: BookOpenCheck },
        { id: "de_online_pdf", code: "06", label: "Đề online từ PDF của GV", icon: FileText },
        { id: "khgd", code: "07", label: "Kế hoạch giáo dục", icon: Calendar },
        { id: "khdh", code: "08", label: "Kế hoạch dạy học", icon: BookOpen },
        { id: "graduation_review", code: "8b", label: "Ôn TN THPT 12 (CV 5512)", icon: GraduationCap },
        { id: "on_thi_tn_thpt", code: "8c", label: "Ôn thi TN THPT (Toán)", icon: Target },
        { id: "ai_doc_beautifier", code: "09", label: "Làm đẹp file tải từ gemini, chatgpt, claude...", icon: Sparkles },
        { id: "math_tools", code: "10", label: "Công cụ Toán học", icon: Calculator },
      ],
    },
    {
      title: "Bộ môn THPT (GDPT 2018)",
      iconAccent: "text-amber-300/90 group-hover:text-amber-200",
      items: [
        { id: "physics", label: "Vật lý (Physics Toolkit)", icon: Zap },
        { id: "chemistry", label: "Hóa học (Chemistry Toolkit)", icon: FlaskConical },
        { id: "english", label: "Tiếng Anh (English Toolkit)", icon: Languages },
        { id: "biology", label: "Sinh học (Biology Toolkit)", icon: Dna },
      ],
    },
    {
      title: "Nghiệp vụ & Hồ sơ",
      iconAccent: "text-rose-300/90 group-hover:text-rose-200",
      items: [
        { id: "gamification", label: "Thi đua & Gọi tên", icon: Trophy },
        { id: "history", label: "Lịch sử đã tạo", icon: Clock },
        { id: "exam_results", label: "Kết quả thi", icon: Award },
        { id: "user_guide", label: "Hướng dẫn sử dụng", icon: HelpCircle, isAction: true },
      ],
    },
  ];

  return (
    <aside className="sidebar-ui w-[284px] shrink-0 bg-gradient-to-b from-[#132c56] via-[#10254a] to-[#0b1b38] dark:from-[#0f2244] dark:via-[#0d1c38] dark:to-[#09152b] text-white h-full flex flex-col border-r border-sky-200/15 shadow-lg shadow-slate-950/20 select-none">
      {/* Brand Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-sky-400/12 via-blue-400/6 to-transparent border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 ring-1 ring-white/30 shadow-md shadow-blue-950/40 flex items-center justify-center text-white shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[16px] font-bold tracking-tight text-white leading-tight">
              EduPlan AI
            </h1>
            <p className="text-[11px] text-sky-100/75 mt-0.5 leading-tight">
              Ứng dụng đa năng cho Giáo viên
            </p>
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-2 text-[11px] text-sky-100/75">
          <Phone className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span>Hỗ trợ kỹ thuật:</span>
          <span className="font-semibold text-white tabular-nums tracking-wide">
            0835606162
          </span>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 px-3 py-3.5 overflow-y-auto sidebar-scrollbar space-y-5">
        {navGroups.map((group, groupIdx) => (
          <div
            key={group.title}
            className={cn(groupIdx > 0 && "pt-4 border-t border-white/10")}
          >
            <h3 className="px-2.5 mb-2 text-[11px] font-semibold text-sky-200/75 tracking-[0.03em]">
              {group.title}
            </h3>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = !item.isAction && activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.id === "user_guide") {
                          onOpenGuide?.();
                        } else {
                          setActiveTab(item.id);
                        }
                      }}
                      className={cn(
                        "group relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-all duration-150 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/80",
                        isActive
                          ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold shadow-sm shadow-blue-950/40 ring-1 ring-sky-300/40"
                          : "text-slate-100/90 font-medium hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive ? "text-white" : group.iconAccent
                        )}
                      />
                      {item.code && (
                        <span
                          className={cn(
                            "w-5 shrink-0 text-[11px] font-mono tabular-nums text-right transition-colors",
                            isActive
                              ? "text-sky-100"
                              : "text-sky-200/55 group-hover:text-sky-100/85"
                          )}
                        >
                          {item.code}
                        </span>
                      )}
                      <span className="flex-1 leading-snug break-words">
                        {item.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer Theme Switch */}
      <div className="px-3.5 py-3 border-t border-white/10 bg-[#0a1933]/40">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-white/8 hover:bg-white/14 text-white border border-white/12 transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/80"
          title="Chuyển đổi giao diện Sáng / Tối"
        >
          <div className="flex items-center gap-2.5">
            {isDarkMode ? (
              <Moon className="w-4 h-4 text-sky-300 transition-transform group-hover:rotate-12" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300 transition-transform group-hover:rotate-45" />
            )}
            <span className="text-xs font-medium text-white">
              Giao diện: {isDarkMode ? "Tối" : "Sáng"}
            </span>
          </div>

          <div
            className={cn(
              "w-8 h-4 rounded-full p-0.5 transition-colors flex items-center",
              isDarkMode ? "bg-sky-500 justify-end" : "bg-white/25 justify-start"
            )}
          >
            <div className="w-3 h-3 rounded-full bg-white dark:bg-white shadow-xs" />
          </div>
        </button>
      </div>
    </aside>
  );
}
