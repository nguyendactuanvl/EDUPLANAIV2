import {
  Trophy, BookOpen, Calendar, FileText, Sparkles, Clock,
  ClipboardList, FileEdit, FileCheck, Award,
  Calculator, HelpCircle, Sun, Moon, GraduationCap,
  Dna, Zap, Shuffle, FlaskConical, Languages, Bot, Target, BookOpenCheck, Phone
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
      items: [
        { id: "edu_ai_assistant", code: "00", label: "Trợ lí Giáo dục AI THPT", icon: Bot },
        { id: "worksheets", code: "01", label: "Phiếu học tập", icon: ClipboardList },
        { id: "exercise", code: "02", label: "Giải bài tập", icon: Sparkles },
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
        { id: "math_tools", code: "09", label: "Công cụ Toán học", icon: Calculator },
      ],
    },
    {
      title: "Bộ môn THPT (GDPT 2018)",
      items: [
        { id: "physics", label: "Vật lý (Physics Toolkit)", icon: Zap },
        { id: "chemistry", label: "Hóa học (Chemistry Toolkit)", icon: FlaskConical },
        { id: "english", label: "Tiếng Anh (English Toolkit)", icon: Languages },
        { id: "biology", label: "Sinh học (Biology Toolkit)", icon: Dna },
      ],
    },
    {
      title: "Nghiệp vụ & Hồ sơ",
      items: [
        { id: "gamification", label: "Thi đua & Gọi tên", icon: Trophy },
        { id: "history", label: "Lịch sử đã tạo", icon: Clock },
        { id: "exam_results", label: "Kết quả thi", icon: Award },
        { id: "user_guide", label: "Hướng dẫn sử dụng", icon: HelpCircle, isAction: true },
      ],
    },
  ];

  return (
    <aside className="sidebar-ui w-[284px] shrink-0 bg-slate-950 text-slate-100 h-full flex flex-col border-r border-slate-800/80 select-none">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-white shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[16px] font-bold tracking-tight text-white leading-tight">
              EduPlan AI
            </h1>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-tight">
              Ứng dụng đa năng cho Giáo viên
            </p>
          </div>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center gap-2 text-[11px] text-slate-400">
          <Phone className="h-3.5 w-3.5 text-slate-500 dark:text-slate-500 shrink-0" />
          <span>Hỗ trợ kỹ thuật:</span>
          <span className="font-semibold text-slate-200 tabular-nums tracking-wide">
            0835606162
          </span>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 px-3 py-3.5 overflow-y-auto custom-scrollbar space-y-5">
        {navGroups.map((group, groupIdx) => (
          <div
            key={group.title}
            className={cn(groupIdx > 0 && "pt-4 border-t border-slate-800/70")}
          >
            <h3 className="px-2.5 mb-2 text-[10px] font-semibold text-slate-500 dark:text-slate-500 uppercase tracking-[0.08em]">
              {group.title}
            </h3>
            <ul className="space-y-0.5">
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
                        "group relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer text-left",
                        isActive
                          ? "bg-slate-800/95 text-white font-semibold ring-1 ring-slate-700/80 shadow-2xs"
                          : "text-slate-300 font-medium hover:bg-slate-900 hover:text-white"
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-white"
                        />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive
                            ? "text-white"
                            : "text-slate-400 group-hover:text-slate-200"
                        )}
                      />
                      {item.code && (
                        <span
                          className={cn(
                            "w-5 shrink-0 text-[11px] font-mono tabular-nums text-right",
                            isActive ? "text-slate-300" : "text-slate-500 dark:text-slate-500 group-hover:text-slate-400"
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
      <div className="px-3.5 py-3 border-t border-slate-800/80">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800/90 text-slate-200 border border-slate-800 transition-colors cursor-pointer group"
          title="Chuyển đổi giao diện Sáng / Tối"
        >
          <div className="flex items-center gap-2.5">
            {isDarkMode ? (
              <Moon className="w-4 h-4 text-slate-300 transition-transform group-hover:rotate-12" />
            ) : (
              <Sun className="w-4 h-4 text-slate-300 transition-transform group-hover:rotate-45" />
            )}
            <span className="text-xs font-medium text-slate-200">
              Giao diện: {isDarkMode ? "Tối" : "Sáng"}
            </span>
          </div>

          <div
            className={cn(
              "w-8 h-4 rounded-full p-0.5 transition-colors flex items-center",
              isDarkMode ? "bg-slate-600 justify-end" : "bg-slate-700 justify-start"
            )}
          >
            <div className="w-3 h-3 rounded-full bg-white shadow-xs" />
          </div>
        </button>
      </div>
    </aside>
  );
}
