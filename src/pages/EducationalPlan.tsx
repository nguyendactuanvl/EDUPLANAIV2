import { apiFetch } from '../lib/apiFetch';
import { useSubjects } from '../lib/subjects';
import { exportHtmlToWord } from '../lib/exportUtils';
import { useMathTypeExport } from '../utils/mathTypeExport';
import React, { useState, useRef } from "react";
import { KHGDRow } from "../types";
import { fullPlan } from "../data/mockData";
import { Download, Upload, Sparkles, Plus, Loader2, FileText } from "lucide-react";
import { cn, parseApiResponse } from "../lib/utils";
import { printElement } from '../lib/print';
import { FeatureQuickGuideBanner } from '../components/FeatureQuickGuideBanner';
import { IntegrityHoChiMinhOption } from '../components/IntegrityHoChiMinhOption';
import { IntegrityHoChiMinhMode } from '../lib/integrityHoChiMinhIntegration';


export function EducationalPlan() {
  const [plans, setPlans] = useState<KHGDRow[]>(fullPlan);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<number>(10);
  const exportRef = useRef<HTMLDivElement>(null);
  const [subject, setSubject] = useState("Toán");
  const { subjects } = useSubjects();
  
  const [topic, setTopic] = useState("Đại số tổ hợp");
  const [integrateIntegrityHCM, setIntegrateIntegrityHCM] = useState(false);
  const [integrityHCMMode, setIntegrityHCMMode] = useState<IntegrityHoChiMinhMode>("auto");
  const [uploadedFiles, setUploadedFiles] = useState<{data: string, type: string, name: string}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      filesArray.forEach(file => {
        const fileType = file.type || '';
        const validTypes = ['application/pdf', 'text/plain', 'text/csv', 'text/html', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!validTypes.includes(fileType) && !file.name.match(/\.(pdf|txt|csv|html|doc|docx)$/i)) {
          alert(`File "${file.name}" không được hỗ trợ. Trí tuệ nhân tạo (AI) hiện tại chỉ đọc được định dạng PDF, TXT, CSV, HTML, DOC, DOCX.`);
          return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result?.toString().split(',')[1];
          if (base64) {
            setUploadedFiles(prev => [...prev, {
              data: base64,
              type: file.type || 'text/plain',
              name: file.name
            }]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  
  const handleExportPDF = () => {
    printElement(exportRef.current, "Tai_lieu");
  };

  const { isExportingMathType } = useMathTypeExport();

  const handleExportWord = async (
    hideTableBorders = false,
    extraLayout?: 'no-tables' | 'two-column',
    mathMode: 'omml' | 'mathtype' = 'omml'
  ) => {
    let tableHTML = "<table><thead><tr><th>STT</th><th>Bài học</th><th>Số tiết/bài</th><th>Yêu cầu cần đạt</th><th>Năng lực số (Bổ sung)</th><th>Năng lực AI (Bổ sung)</th><th>Giáo dục STEM/STEAM (Bổ sung)</th><th>Ghi chú</th></tr></thead><tbody>";
    
    const grades = Array.from(new Set(plans.map(p => p.grade || 10))).sort((a, b) => Number(a) - Number(b));
    
    grades.forEach(grade => {
      tableHTML += `<tr><td colspan="8" style="font-weight: bold; font-size: 16px; text-transform: uppercase; background-color: #f1f5f9; text-align: center;">Khối ${grade}</td></tr>`;
      plans.filter(p => p.grade === grade).forEach(plan => {
        tableHTML += `<tr>
          <td style="text-align: center;">${plan.stt}</td>
          <td>${plan.lesson}</td>
          <td style="text-align: center;">${plan.periods}</td>
          <td>${plan.requirement}</td>
          <td style="color: #1d4ed8;">${plan.digitalComp}</td>
          <td style="color: #7e22ce;">${plan.aiComp}</td>
          <td style="color: #047857;">${plan.stem}</td>
          <td>${plan.note}</td>
        </tr>`;
      });
    });
    
    tableHTML += "</tbody></table>";

    if (mathMode === 'mathtype' || extraLayout === 'no-tables' || extraLayout === 'two-column') {
      const container = document.createElement('div');
      container.innerHTML = `<h2 style="text-align: center;">KẾ HOẠCH GIÁO DỤC CỦA TỔ CHUYÊN MÔN</h2><p style="text-align: center;">Năm học 2026-2027</p>${tableHTML}`;
      const suffix =
        extraLayout === 'no-tables'
          ? '_KhongDangBang'
          : extraLayout === 'two-column'
          ? '_2Cot_TietKiemGiay'
          : '_MathType';
      await exportHtmlToWord(
        container,
        `KeHoachGiaoDuc_2026_2027${suffix}.docx`,
        mathMode,
        false,
        extraLayout === 'no-tables'
          ? { noTables: true }
          : extraLayout === 'two-column'
          ? { layout: 'two-column', showPageNumbers: true }
          : hideTableBorders
          ? { hideTableBorders: true }
          : undefined
      );
      return;
    }

    const borderCss = hideTableBorders ? 'border: none;' : 'border: 1px solid black;';
    const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export HTML To Doc</title><style>table { border-collapse: collapse; width: 100%; border: none; } th, td { ${borderCss} padding: 8px; text-align: left; vertical-align: top; white-space: pre-wrap; }</style></head><body>`;
    const footer = "</body></html>";

    const html = header + "<h2 style='text-align: center;'>KẾ HOẠCH GIÁO DỤC CỦA TỔ CHUYÊN MÔN</h2><p style='text-align: center;'>Năm học 2026-2027</p>" + tableHTML + footer;
    
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = hideTableBorders ? 'KeHoachGiaoDuc_2026_2027_KhongKeBang.doc' : 'KeHoachGiaoDuc_2026_2027.doc';
    link.click();
  };

  const generateAIPlan = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const response = await apiFetch("/api/generate-plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",

        },
        body: JSON.stringify({
          subject,
          grade: selectedGrade.toString(),
          topic,
          files: uploadedFiles,
          integrateIntegrityHCM,
          integrityHCMMode,
        }),
      });
      
      if (!response.ok) {
        let errorMsg = "Lỗi khi kết nối với AI (API trả về lỗi).";
        try {
          const text = await response.text();
          try {
             const errorData = JSON.parse(text);
             errorMsg = errorData.error || errorMsg;
          } catch(e) {
             if (response.status === 503 || response.status === 504 || response.status === 502) {
                errorMsg = "Hệ thống đang quá tải hoặc hết thời gian chờ. Vui lòng thử lại sau.";
             } else {
                errorMsg = `Lỗi hệ thống (${response.status}): Không thể kết nối với máy chủ.`;
             }
          }
        } catch (e) {
          // ignore
        }
        throw new Error(errorMsg);
      }
      
      const text = await response.text();
      const data = parseApiResponse<any>(text);
      if (data && Array.isArray(data) && data.length > 0) {
        const newPlans = data.map((item: any, index: number) => ({
          id: Date.now().toString() + index,
          grade: selectedGrade,
          stt: plans.length + index + 1,
          lesson: item.lesson,
          periods: item.periods,
          requirement: item.requirement,
          digitalComp: item.digitalComp,
          aiComp: item.aiComp,
          stem: item.stem,
          note: item.note
        }));
        setPlans([...plans, ...newPlans]);
      }
    } catch (error) {
      console.error("Lỗi khi tạo KHGD:", error);
      alert("Có lỗi xảy ra khi kết nối AI.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateField = (id: string, field: keyof KHGDRow, value: string | number) => {
    setPlans(plans.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  return (
    <div className="flex-1 bg-slate-50 min-h-screen">
      <div className="bg-white px-4 lg:px-8 py-4 lg:py-6 border-b border-slate-200">
        <FeatureQuickGuideBanner sectionId="khgd" />
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="flex-1">
            <h2 className="text-2xl font-bold text-slate-800">Kế hoạch giáo dục</h2>
            <p className="text-slate-500 mt-1">Cập nhật theo Công văn 5512 và QĐ 2422</p>
            
            <div className="flex flex-wrap gap-3 mt-4 items-end">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Môn học</label>
                <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-48 px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-white">
                {subjects.map(sub => (<option key={sub} value={sub}>{sub}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Chủ đề</label>
                <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-48 px-3 py-1.5 border border-slate-300 rounded-md text-sm" />
              </div>
              
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden" 
                accept=".pdf,.txt,.csv,.html,.doc,.docx"
                multiple
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 text-sm"
              >
                <Upload className="h-4 w-4" />
                Tải liệu ({uploadedFiles.length})
              </button>
            </div>
            {uploadedFiles.length > 0 && (
              <div className="flex gap-2 mt-2 flex-wrap">
                {uploadedFiles.map((f, i) => (
                  <span key={i} className="text-xs bg-slate-200 text-slate-700 px-2 py-1 rounded-full flex items-center gap-1">
                    {f.name}
                    <button onClick={() => setUploadedFiles(prev => prev.filter((_, idx) => idx !== i))} className="text-red-500 font-bold ml-1 hover:text-red-700">×</button>
                  </span>
                ))}
              </div>
            )}
            <IntegrityHoChiMinhOption
              compact
              enabled={integrateIntegrityHCM}
              onEnabledChange={setIntegrateIntegrityHCM}
              mode={integrityHCMMode}
              onModeChange={setIntegrityHCMMode}
              idPrefix="khdh-integrity-hcm"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-2.5">
            <button 
              onClick={() => handleExportWord(false)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-lg transition-all shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95"
              title="Xuất kế hoạch giáo dục tổ chuyên môn sang file Word (.docx) chuẩn định dạng A4"
            >
              <FileText className="h-4 w-4" />
              <span>Xuất file A4 (.docx)</span>
            </button>
            <button 
              type="button"
              disabled={isExportingMathType}
              onClick={() => handleExportWord(false, undefined, 'mathtype')}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-sm rounded-lg transition-all shadow-md shadow-indigo-600/20 cursor-pointer active:scale-95"
              title="Xuất file Word (.docx) chuẩn MathType (tự động convert nền trên Electron hoặc giữ LaTeX $...$ / $$...$$ để Toggle TeX trên Web)"
            >
              <FileText className="h-4 w-4" />
              <span>{isExportingMathType ? 'Đang xuất MathType...' : 'Xuất chuẩn MathType'}</span>
            </button>
            <button 
              onClick={() => handleExportWord(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm rounded-lg transition-all shadow-md shadow-amber-600/20 cursor-pointer active:scale-95"
              title="Xuất kế hoạch giáo dục tổ chuyên môn sang file Word ẩn toàn bộ đường kẻ bảng"
            >
              <FileText className="h-4 w-4" />
              <span>Word (Không kẻ bảng)</span>
            </button>
            <button 
              onClick={() => handleExportWord(false, 'no-tables')}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm rounded-lg transition-all shadow-md shadow-teal-600/20 cursor-pointer active:scale-95"
              title="Xuất file Word (.docx) dạng đoạn văn bản thuần, không dùng khung bảng giúp giáo viên dễ chỉnh sửa"
            >
              <FileText className="h-4 w-4" />
              <span>Word (Không dạng bảng)</span>
            </button>
            <button 
              onClick={() => handleExportWord(false, 'two-column')}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-lg transition-all shadow-md shadow-cyan-600/20 cursor-pointer active:scale-95"
              title="Xuất file Word (.docx) bố cục 2 cột tiết kiệm giấy in ấn"
            >
              <FileText className="h-4 w-4" />
              <span>Word 2 cột (Tiết kiệm giấy)</span>
            </button>
            <button 
              onClick={() => handleExportPDF()}
              className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors"
            >
              <span className="text-xs font-bold border-2 border-current px-1 rounded">PDF</span>
              Xuất PDF
            </button>
            <button 
              onClick={generateAIPlan}
              disabled={isGenerating}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-70"
            >
              {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              AI Bổ sung NLS/AI
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 lg:p-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto" ref={exportRef}>
            {/* We keep a hidden simplified version of the table just for export, or we can use the same */}
            <div id="khgd-table-export">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="text-xs text-slate-700 bg-slate-100 uppercase">
                  <tr>
                    <th className="px-4 py-3 border border-slate-200 w-12 text-center">STT</th>
                    <th className="px-4 py-3 border border-slate-200 min-w-[200px]">Bài học</th>
                    <th className="px-4 py-3 border border-slate-200 w-24 text-center">Số tiết/bài</th>
                    <th className="px-4 py-3 border border-slate-200 min-w-[250px]">Yêu cầu cần đạt</th>
                    <th className="px-4 py-3 border border-slate-200 min-w-[200px] text-blue-700">Năng lực số (Bổ sung)</th>
                    <th className="px-4 py-3 border border-slate-200 min-w-[200px] text-purple-700">Năng lực AI (Bổ sung)</th>
                    <th className="px-4 py-3 border border-slate-200 min-w-[150px] text-emerald-700">Giáo dục STEM/STEAM (Bổ sung)</th>
                    <th className="px-4 py-3 border border-slate-200 w-32">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from(new Set(plans.map(p => p.grade || 10))).sort((a, b) => Number(a) - Number(b)).map(grade => (
                    <React.Fragment key={grade}>
                      <tr className="bg-slate-200/80">
                        <td colSpan={8} className="px-4 py-3 font-bold text-lg text-slate-800 uppercase border border-slate-300">
                          Khối {grade}
                        </td>
                      </tr>
                      {plans.filter(p => p.grade === grade).map((plan) => (
                        <tr key={plan.id} className="bg-white hover:bg-slate-50 transition-colors group">
                          <td className="px-4 py-3 border border-slate-200 text-center">{plan.stt}</td>
                          <td className="border border-slate-200 p-0">
                            <textarea 
                              className="w-full h-full min-h-[80px] p-4 resize-none border-none outline-none bg-transparent"
                              value={plan.lesson}
                              onChange={(e) => handleUpdateField(plan.id, 'lesson', e.target.value)}
                            />
                          </td>
                          <td className="border border-slate-200 p-0">
                            <input 
                              type="number"
                              className="w-full h-full p-4 text-center border-none outline-none bg-transparent"
                              value={plan.periods}
                              onChange={(e) => handleUpdateField(plan.id, 'periods', parseInt(e.target.value) || 0)}
                            />
                          </td>
                          <td className="border border-slate-200 p-0">
                            <textarea 
                              className="w-full h-full min-h-[80px] p-4 resize-none border-none outline-none bg-transparent"
                              value={plan.requirement}
                              onChange={(e) => handleUpdateField(plan.id, 'requirement', e.target.value)}
                            />
                          </td>
                          <td className="border border-slate-200 p-0 bg-blue-50/30">
                            <textarea 
                              className="w-full h-full min-h-[80px] p-4 resize-none border-none outline-none bg-transparent text-blue-800"
                              value={plan.digitalComp}
                              onChange={(e) => handleUpdateField(plan.id, 'digitalComp', e.target.value)}
                              placeholder="[Mã NLS]..."
                            />
                          </td>
                          <td className="border border-slate-200 p-0 bg-purple-50/30">
                            <textarea 
                              className="w-full h-full min-h-[80px] p-4 resize-none border-none outline-none bg-transparent text-purple-800"
                              value={plan.aiComp}
                              onChange={(e) => handleUpdateField(plan.id, 'aiComp', e.target.value)}
                              placeholder="[Mã NLAI]..."
                            />
                          </td>
                          <td className="border border-slate-200 p-0 bg-emerald-50/30">
                            <textarea 
                              className="w-full h-full min-h-[80px] p-4 resize-none border-none outline-none bg-transparent text-emerald-800"
                              value={plan.stem}
                              onChange={(e) => handleUpdateField(plan.id, 'stem', e.target.value)}
                              placeholder="Dự án STEM..."
                            />
                          </td>
                          <td className="border border-slate-200 p-0">
                            <textarea 
                              className="w-full h-full min-h-[80px] p-4 resize-none border-none outline-none bg-transparent"
                              value={plan.note}
                              onChange={(e) => handleUpdateField(plan.id, 'note', e.target.value)}
                            />
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="p-4 bg-slate-50 border-t border-slate-200">
            <button 
              onClick={() => {
                setPlans([...plans, {
                  id: Date.now().toString(),
                  grade: selectedGrade,
                  stt: plans.length + 1,
                  lesson: "",
                  periods: 1,
                  requirement: "",
                  digitalComp: "",
                  aiComp: "",
                  stem: "",
                  note: ""
                }]);
              }}
              className="flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Thêm bài học mới
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EducationalPlan;
