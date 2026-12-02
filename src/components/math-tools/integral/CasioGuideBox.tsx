import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import { MathView } from '../../MathView';

interface CasioGuideBoxProps {
  mode: 'primitive' | 'definite' | 'area_2d' | 'volume_ox' | 'volume_oy' | 'volume_sx';
  expression?: string;
  a?: number;
  b?: number;
}

function KeyCap({ label, accent = false }: { label: string; accent?: boolean }) {
  return (
    <kbd
      className={
        accent
          ? 'inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-mono font-bold rounded border border-amber-400 bg-amber-50 text-amber-900 shadow-2xs'
          : 'inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded border border-slate-300 bg-white text-slate-800 shadow-2xs'
      }
    >
      {label}
    </kbd>
  );
}

export const CasioGuideBox: React.FC<CasioGuideBoxProps> = ({
  mode,
  expression = 'x^2',
  a = 0,
  b = 2
}) => {
  const [open, setOpen] = useState(false);

  const renderContent = () => {
    if (mode === 'primitive') {
      return (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="font-semibold text-slate-900">
            <MathView
              inline
              content="Kiểm tra họ nguyên hàm $F(x)$ bằng phép đạo hàm tại điểm $x_0 = 1{,}5$:"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-semibold text-slate-600 mr-1">Casio fx-580VN X:</span>
              <KeyCap label="SHIFT" accent />
              <KeyCap label="∫□ (d/dx)" />
              <span className="text-slate-500">
                nhập <MathView inline content="$F(X)$" />
              </span>
              <KeyCap label="▶" />
              <KeyCap label="1.5" />
              <KeyCap label="−" />
              <span className="text-slate-500">
                nhập <MathView inline content="$f(1.5)$" />
              </span>
              <KeyCap label="=" accent />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-semibold text-slate-600 mr-1">Casio fx-880BTG:</span>
              <KeyCap label="CATALOG" accent />
              <KeyCap label="Phân tích hàm" />
              <KeyCap label="Đạo hàm (d/dx)" />
              <span className="text-slate-500">
                <MathView inline content="nhập $F(x)$ tại $x = 1.5$ rồi trừ $f(1.5)$" />
              </span>
              <KeyCap label="EXE" accent />
            </div>
          </div>
          <div className="text-slate-600">
            <MathView
              inline
              content="Nếu kết quả xấp xỉ $0$ (ví dụ $10^{-10}$) thì $F(x)$ là nguyên hàm đúng. Có thể lưu kết quả bằng phím STO A để đối chiếu các phương án A, B, C, D."
            />
          </div>
        </div>
      );
    }

    if (mode === 'definite' || mode === 'volume_sx') {
      return (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="font-semibold text-slate-900">
            <MathView
              inline
              content={`Tính nhanh tích phân $\\int_{${a}}^{${b}} f(x)\\,dx$ và lưu vào biến nhớ $A$:`}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-semibold text-slate-600 mr-1">Casio fx-580VN X:</span>
              <KeyCap label="∫□" accent />
              <span className="text-slate-500">nhập biểu thức theo</span>
              <KeyCap label="X" />
              <KeyCap label="▼" />
              <KeyCap label={String(a)} />
              <KeyCap label="▲" />
              <KeyCap label={String(b)} />
              <KeyCap label="=" accent />
              <KeyCap label="STO" accent />
              <KeyCap label="A" />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-semibold text-slate-600 mr-1">Casio fx-880BTG:</span>
              <KeyCap label="CATALOG" accent />
              <KeyCap label="Phân tích hàm" />
              <KeyCap label="Tích phân (∫)" />
              <span className="text-slate-500">nhập hàm &amp; hai cận</span>
              <KeyCap label="EXE" accent />
              <KeyCap label="VARIABLE" />
              <KeyCap label="A → Lưu" />
            </div>
          </div>
          <div className="text-slate-600">
            <MathView
              inline
              content={"Chú ý: Nếu có hàm lượng giác $\\sin x, \\cos x, \\tan x$, luôn chuyển máy sang chế độ Radian (SHIFT MENU → 2 → 2)."}
            />
          </div>
        </div>
      );
    }

    if (mode === 'area_2d') {
      return (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="font-semibold text-slate-900">
            <MathView
              inline
              content={`Kiểm tra diện tích $S = \\int_{${a}}^{${b}} |f(x) - g(x)|\\,dx$ (có dấu trị tuyệt đối):`}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-semibold text-slate-600 mr-1">Casio fx-580VN X:</span>
              <KeyCap label="∫□" accent />
              <KeyCap label="SHIFT" accent />
              <KeyCap label="( (Abs)" />
              <span className="text-slate-500">
                nhập <MathView inline content="$f(X) - g(X)$" />
              </span>
              <KeyCap label="▼" />
              <KeyCap label={String(a)} />
              <KeyCap label="▲" />
              <KeyCap label={String(b)} />
              <KeyCap label="=" accent />
              <KeyCap label="STO" accent />
              <KeyCap label="A" />
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              <span className="font-semibold text-slate-600 mr-1">Casio fx-880BTG:</span>
              <KeyCap label="CATALOG" accent />
              <KeyCap label="Tích phân (∫)" />
              <KeyCap label="CATALOG" />
              <KeyCap label="Abs" />
              <span className="text-slate-500">
                <MathView inline content="nhập $f(x) - g(x)$ và cận $[a; b]$" />
              </span>
              <KeyCap label="EXE" accent />
            </div>
          </div>
          <div className="text-slate-600">
            <MathView
              inline
              content="Mẹo: Khi tích phân theo biến $y$, vẫn bấm phím ẩn $X$ trên máy tính Casio (chỉ thay cận $c, d$ của biến $y$)."
            />
          </div>
        </div>
      );
    }

    // volume_ox or volume_oy
    const varLabel = mode === 'volume_oy' ? 'y' : 'x';
    return (
      <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
        <div className="font-semibold text-slate-900">
          <MathView
            inline
            content={`Kiểm tra nhanh thể tích khối tròn xoay quanh trục $O${varLabel}$ ($V = \\pi \\int_{${a}}^{${b}} |f^2 - g^2|\\,d${varLabel}$):`}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-semibold text-slate-600 mr-1">Casio fx-580VN X:</span>
            <KeyCap label="SHIFT" accent />
            <KeyCap label="×10ˣ (π)" />
            <KeyCap label="∫□" accent />
            <KeyCap label="SHIFT" />
            <KeyCap label="Abs" />
            <span className="text-slate-500">
              nhập <MathView inline content="$(f(X))^2 - (g(X))^2$" />
            </span>
            <KeyCap label="=" accent />
            <KeyCap label="STO" accent />
            <KeyCap label="A" />
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            <span className="font-semibold text-slate-600 mr-1">
              <MathView inline content={"Kiểm tra hệ số của $\\pi$:"} />
            </span>
            <span className="text-slate-500">Lấy</span>
            <KeyCap label="ALPHA" />
            <KeyCap label="A" />
            <KeyCap label="÷" />
            <KeyCap label="π" />
            <KeyCap label="=" accent />
            <span className="text-slate-500">rồi bấm</span>
            <KeyCap label="S⇔D" />
            <span className="text-slate-500">để đọc phân số chính xác.</span>
          </div>
        </div>
        {expression && (
          <div className="text-[11px] text-slate-500 font-mono">
            Biểu thức đang xét: {expression}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <Calculator className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Hướng dẫn bấm máy kiểm tra nhanh (Casio fx-580VN X &amp; fx-880BTG)</span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-3.5 pt-1 border-t border-slate-200/80 bg-white">
          {renderContent()}
        </div>
      )}
    </div>
  );
};

export default CasioGuideBox;
