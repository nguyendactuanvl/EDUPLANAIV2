import React, { useMemo } from 'react';
import { MarkdownRenderer } from './MarkdownRenderer';
import {
  PedagogicalMatrixExportView,
  MatrixRowItem,
  SpecUnitItem,
  SAMPLE_COMPETENCY_MATRIX_11,
  SAMPLE_SPEC_LIST_11
} from './CompetencyMatrixModal';
import {
  ALL_MATRIX_TEMPLATES,
  ExamMatrixTemplate,
  TEMPLATE_TOAN_11_GK1,
  TEMPLATE_TOAN_12_GK1
} from '../data/matrixLibraryData';
import { HeaderConfig } from '../lib/headerConfig';
import { fixMath, cleanQuestionStem, cleanOptionText } from '../lib/utils';
import { autoEnrichTextWithVisuals } from '../lib/bbtRenderer';
import {
  identifyQuestionSection,
  SECTION_NAMES,
  SECTION_ROMAN,
  computePerSectionMeta,
  groupQuestionsBySection,
  formatPerSectionQuestionLabel
} from '../lib/examMixer';

export interface OriginalDossierQuestion {
  type?: 'mc' | 'tf' | 'sa' | 'essay' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
  explanation?: string;
  solution?: string;
  id: number;
  content: string;
  question?: string;
  text?: string;
  options?: string[];
  correctOptionIndex?: number;
  correctAnswer?: string;
  tfStatements?: { statement: string; correct: boolean }[];
  level?: string;
  isRealWorld?: boolean;
  topic?: string;
  subtopic?: string;
  imageUrl?: string;
  hasFigure?: boolean;
  section?: 1 | 2 | 3 | 4;
  partNumber?: number;
}

interface OriginalExamFullDossierExportProps {
  questions: OriginalDossierQuestion[];
  examName: string;
  subject: string;
  grade: string;
  duration: number;
  headerConfig: HeaderConfig;
  matrixViewMode: 'competency' | 'standard';
  competencyMatrixRows?: MatrixRowItem[];
  competencySpecRows?: SpecUnitItem[];
  matrixStructure: { topic: string; subtopics: string[] }[];
}

function getSpecificationText(subtopic: string, level: string): string {
  const s = (subtopic || '').toLowerCase();
  const l = (level || '').toLowerCase();

  if (s.includes('đơn điệu') || s.includes('đồng biến') || s.includes('nghịch biến')) {
    if (l === 'nb') return 'Nhận biết tính đơn điệu (đồng biến, nghịch biến) của hàm số dựa trên đồ thị hoặc bảng biến thiên cho trước.';
    if (l === 'th') return "Xác định các khoảng đơn điệu của một hàm số cho trước bằng cách xét dấu đạo hàm $f'(x)$ hoặc lập bảng biến thiên.";
    if (l === 'vd') return 'Vận dụng tính đơn điệu để giải quyết các bài toán chứa tham số thực $m$ hoặc các bài toán liên hệ thực tế.';
    return 'Vận dụng cao tìm tham số để các hàm liên kết, hàm hợp, hàm ẩn đồng biến hoặc nghịch biến trên khoảng xác định.';
  }
  if (s.includes('cực trị') || s.includes('cực đại') || s.includes('cực tiểu')) {
    if (l === 'nb') return 'Nhận biết điểm cực đại, điểm cực tiểu, cực trị của hàm số hoặc đồ thị hàm số từ bảng biến thiên hoặc đồ thị.';
    if (l === 'th') return 'Tìm cực trị của hàm số cho trước bằng quy tắc I hoặc quy tắc II đạo hàm.';
    if (l === 'vd') return 'Tìm tham số $m$ để hàm số đạt cực đại, cực tiểu tại điểm hoặc có số lượng cực trị thỏa mãn điều kiện.';
    return 'Vận dụng cao giải quyết các bài toán cực trị liên quan đến hàm hợp, hàm ẩn, bất đẳng thức phức tạp.';
  }
  if (s.includes('tiệm cận')) {
    if (l === 'nb') return 'Nhận biết đường tiệm cận đứng, tiệm cận ngang của đồ thị hàm số từ bảng biến thiên hoặc đồ thị.';
    if (l === 'th') return 'Tìm các đường tiệm cận đứng, tiệm cận ngang của đồ thị hàm số phân thức cụ thể bằng giới hạn.';
    if (l === 'vd') return 'Tìm tham số $m$ để đồ thị hàm số có số lượng đường tiệm cận đứng, tiệm cận ngang thỏa mãn điều kiện cho trước.';
    return 'Vận dụng cao giải quyết các bài toán về tiệm cận của đồ thị hàm số chứa căn thức, hàm ẩn phức tạp.';
  }
  if (s.includes('lớn nhất') || s.includes('nhỏ nhất') || s.includes('gtln') || s.includes('gtnn')) {
    if (l === 'nb') return 'Nhận biết GTLN, GTNN của hàm số trên một đoạn từ bảng biến thiên hoặc đồ thị cho trước.';
    if (l === 'th') return 'Tìm GTLN và GTNN của hàm số trên một đoạn hoặc khoảng xác định bằng đạo hàm.';
    if (l === 'vd') return 'Vận dụng giá trị lớn nhất, giá trị nhỏ nhất của hàm số để giải quyết các bài toán tối ưu thực tiễn đời sống.';
    return 'Vận dụng cao tìm GTLN, GTNN của biểu thức nhiều biến số, hàm hợp, hàm ẩn chứa tham số thực $m$.';
  }
  if (s.includes('đồ thị') || s.includes('khảo sát')) {
    if (l === 'nb') return 'Nhận dạng đồ thị các hàm số bậc ba, bậc bốn trùng phương, phân thức bậc nhất/bậc nhất.';
    if (l === 'th') return 'Xác định các hệ số của hàm số, tọa độ giao điểm, số nghiệm của phương trình từ đồ thị.';
    if (l === 'vd') return 'Vận dụng đồ thị để biện luận số nghiệm của phương trình chứa tham số $m$.';
    return 'Vận dụng cao đồ thị hàm số để giải các bài toán tương giao phức tạp, liên kết thực tế.';
  }
  if (s.includes('tọa độ') || s.includes('vectơ') || s.includes('vector')) {
    if (l === 'nb') return 'Nhận biết tọa độ vectơ, tọa độ điểm, các phép toán cộng, trừ vectơ, nhân vectơ với số trong không gian.';
    if (l === 'th') return 'Tính tích vô hướng, tích có hướng, độ dài vectơ, góc giữa hai vectơ, chứng minh đồng phẳng.';
    if (l === 'vd') return 'Vận dụng tọa độ vectơ để giải quyết bài toán mô phỏng vật lý, địa chất, đường bay thực tế.';
    return 'Vận dụng cao phương pháp tọa độ để giải bài toán hình học không gian, tìm cực trị khoảng cách.';
  }
  if (s.includes('mặt phẳng')) {
    if (l === 'nb') return 'Nhận biết vectơ pháp tuyến của mặt phẳng, phương trình tổng quát mặt phẳng cơ bản.';
    if (l === 'th') return 'Viết phương trình mặt phẳng đi qua các điểm, song song hoặc vuông góc với mặt phẳng khác.';
    if (l === 'vd') return 'Vận dụng tính khoảng cách từ điểm đến mặt phẳng, vị trí tương đối giữa các mặt phẳng.';
    return 'Vận dụng cao viết phương trình mặt phẳng thỏa mãn điều kiện tối ưu (khoảng cách cực đại, cực tiểu).';
  }
  if (s.includes('đường thẳng')) {
    if (l === 'nb') return 'Nhận biết vectơ chỉ phương, phương trình tham số, phương trình chính tắc của đường thẳng.';
    if (l === 'th') return 'Viết phương trình đường thẳng đi qua điểm, song song, vuông góc hoặc cắt đường thẳng khác.';
    if (l === 'vd') return 'Xác định vị trí tương đối giữa hai đường thẳng, tính góc và khoảng cách giữa hai đường thẳng.';
    return 'Vận dụng cao viết phương trình đường thẳng liên quan đến các yếu tố cực trị hình học, tương giao mặt cầu.';
  }
  if (s.includes('mặt cầu')) {
    if (l === 'nb') return 'Nhận biết phương trình chính tắc, xác định tâm và bán kính mặt cầu cho trước.';
    if (l === 'th') return 'Viết phương trình mặt cầu đi qua điểm, tiếp xúc với mặt phẳng hoặc có tâm thỏa mãn điều kiện.';
    if (l === 'vd') return 'Xác định vị trí tương đối giữa mặt cầu và mặt phẳng, mặt cầu và đường thẳng.';
    return 'Vận dụng cao bài toán tiếp xúc, tương giao cực trị liên quan đến mặt cầu, đường thẳng và mặt phẳng.';
  }
  if (s.includes('lượng giác')) {
    if (l === 'nb') return 'Nhận biết góc lượng giác, giá trị lượng giác của góc lượng giác, công thức lượng giác cơ bản.';
    if (l === 'th') return 'Giải phương trình lượng giác cơ bản, áp dụng công thức biến đổi lượng giác để rút gọn biểu thức.';
    if (l === 'vd') return 'Vận dụng phương trình lượng giác giải quyết các bài toán chu kỳ, dao động điều hòa thực tế.';
    return 'Vận dụng cao phương trình lượng giác chứa tham số, tìm nghiệm trong khoảng, cực trị lượng giác.';
  }
  if (s.includes('mũ') || s.includes('logarit') || s.includes('lôgarit')) {
    if (l === 'nb') return 'Nhận biết lũy thừa, logarit, tính chất mũ và logarit cơ bản.';
    if (l === 'th') return 'Giải phương trình mũ, phương trình logarit cơ bản bằng biến đổi biến số hoặc đưa về cùng cơ số.';
    if (l === 'vd') return 'Vận dụng hàm số mũ và logarit giải quyết bài toán tăng trưởng dân số, lãi suất ngân hàng, độ phóng xạ.';
    return 'Vận dụng cao phương trình, bất phương trình mũ/logarit chứa tham số thực $m$, hệ phương trình phức tạp.';
  }
  if (s.includes('tích phân') || s.includes('nguyên hàm')) {
    if (l === 'nb') return 'Nhận biết khái niệm nguyên hàm, tính chất nguyên hàm, tích phân và bảng nguyên hàm cơ bản.';
    if (l === 'th') return 'Tính nguyên hàm, tích phân bằng phương pháp đổi biến số, từng phần hoặc áp dụng tính chất định nghĩa.';
    if (l === 'vd') return 'Vận dụng tích phân để tính diện tích hình phẳng, thể tích vật thể tròn xoay và bài toán chuyển động.';
    return 'Vận dụng cao nguyên hàm, tích phân liên quan đến hàm ẩn, bài toán tối ưu kinh tế phức tạp.';
  }
  if (s.includes('xác suất') || s.includes('tổ hợp') || s.includes('nhị thức')) {
    if (l === 'nb') return 'Nhận biết hoán vị, chỉnh hợp, tổ hợp, quy tắc cộng, quy tắc nhân cơ bản.';
    if (l === 'th') return 'Tính xác suất của biến cố trong các trò chơi hoặc hoạt động chọn mẫu đơn giản.';
    if (l === 'vd') return 'Vận dụng công thức nhị thức Newton, xác suất có điều kiện, sơ đồ hình cây giải quyết bài toán mẫu.';
    return 'Vận dụng cao các bài toán xác suất thực tế phức tạp, phân phối nhị thức, trò chơi chiến thuật.';
  }

  const lvlName = l === 'nb' ? 'Nhận biết' : l === 'th' ? 'Thông hiểu' : l === 'vd' ? 'Vận dụng' : 'Vận dụng cao';
  return `${lvlName}: Hiểu và vận dụng các kiến thức, kỹ năng giải toán về đơn vị kiến thức "${subtopic}".`;
}

function getLevelBucket(level?: string): 'nb' | 'th' | 'vd' | 'vdc' {
  const l = (level || '').toLowerCase();
  if (l.includes('cao') || l === 'vdc') return 'vdc';
  if (l.includes('dụng') || l === 'vd') return 'vd';
  if (l.includes('hiểu') || l === 'th') return 'th';
  return 'nb';
}

export function OriginalExamFullDossierExport({
  questions,
  examName,
  subject,
  grade,
  duration,
  headerConfig,
  matrixViewMode,
  competencyMatrixRows,
  competencySpecRows,
  matrixStructure
}: OriginalExamFullDossierExportProps) {
  const enrichedQuestions = useMemo(() => {
    const withSec = questions.map((q) => {
      const sec = ((q.section as 1 | 2 | 3 | 4) || identifyQuestionSection(q as any)) as 1 | 2 | 3 | 4;
      return {
        ...q,
        section: sec,
        content: autoEnrichTextWithVisuals(q.content || q.question || q.text || '', false, q.options),
        solution: autoEnrichTextWithVisuals(q.solution || q.explanation || '', true)
      };
    });
    // Giữ thứ tự chuẩn 4 phần (I -> II -> III -> IV), bảo toàn thứ tự gốc trong mỗi phần
    return [...withSec].sort((a, b) => (a.section || 1) - (b.section || 1));
  }, [questions]);

  const perSectionMeta = useMemo(
    () => computePerSectionMeta(enrichedQuestions),
    [enrichedQuestions]
  );

  const groupedSections = useMemo(
    () => groupQuestionsBySection(enrichedQuestions),
    [enrichedQuestions]
  );

  const hasMultipleSections = groupedSections.length > 1;

  const effectiveStructure = useMemo(() => {
    if (matrixStructure && matrixStructure.length > 0) return matrixStructure;
    const map = new Map<string, Set<string>>();
    enrichedQuestions.forEach((q) => {
      const t = q.topic || 'Chủ đề trọng tâm';
      const sub = q.subtopic || 'Nội dung kiến thức';
      if (!map.has(t)) map.set(t, new Set());
      map.get(t)!.add(sub);
    });
    return Array.from(map.entries()).map(([topic, subs]) => ({
      topic,
      subtopics: Array.from(subs)
    }));
  }, [matrixStructure, enrichedQuestions]);

  const activeTemplate = useMemo<ExamMatrixTemplate>(() => {
    if (grade === '12') return TEMPLATE_TOAN_12_GK1;
    if (grade === '10') return ALL_MATRIX_TEMPLATES.find((t) => t.grade === '10') || TEMPLATE_TOAN_11_GK1;
    return TEMPLATE_TOAN_11_GK1;
  }, [grade]);

  const activeCompetencyMatrix = useMemo(() => {
    if (competencyMatrixRows && competencyMatrixRows.length > 0) return competencyMatrixRows;
    if (grade === '12') return TEMPLATE_TOAN_12_GK1.matrixRows;
    if (grade === '10') return ALL_MATRIX_TEMPLATES.find((t) => t.grade === '10')?.matrixRows || SAMPLE_COMPETENCY_MATRIX_11;
    return SAMPLE_COMPETENCY_MATRIX_11;
  }, [competencyMatrixRows, grade]);

  const activeCompetencySpec = useMemo(() => {
    if (competencySpecRows && competencySpecRows.length > 0) return competencySpecRows;
    if (grade === '12') return TEMPLATE_TOAN_12_GK1.specUnits;
    if (grade === '10') return ALL_MATRIX_TEMPLATES.find((t) => t.grade === '10')?.specUnits || SAMPLE_SPEC_LIST_11;
    return SAMPLE_SPEC_LIST_11;
  }, [competencySpecRows, grade]);

  const schoolDisplay = headerConfig.schoolName
    ? headerConfig.schoolName.trim().toUpperCase().startsWith('TRƯỜNG')
      ? headerConfig.schoolName.trim().toUpperCase()
      : `TRƯỜNG ${headerConfig.schoolName.trim().toUpperCase()}`
    : 'TRƯỜNG THPT ...........................';

  const getAnswerDisplay = (q: OriginalDossierQuestion) => {
    const sec = q.section || identifyQuestionSection(q as any);
    if (q.type === 'mc' || q.type === 'MULTIPLE_CHOICE' || sec === 1) {
      return String.fromCharCode(65 + (q.correctOptionIndex || 0));
    }
    if ((q.type === 'tf' || q.type === 'TRUE_FALSE' || sec === 2) && q.tfStatements) {
      return q.tfStatements.map((s) => (s.correct ? 'Đ' : 'S')).join('');
    }
    if (q.type === 'sa' || q.type === 'SHORT_ANSWER' || sec === 3) {
      return (q.correctAnswer || '').replace(/<[^>]*>?/gm, '').trim();
    }
    return 'TL';
  };

  // Standard matrix totals
  const standardTotals = useMemo(() => {
    const total = enrichedQuestions.length || 1;
    const counts = { nb: 0, th: 0, vd: 0, vdc: 0 };
    enrichedQuestions.forEach((q) => {
      counts[getLevelBucket(q.level)] += 1;
    });
    return {
      total: enrichedQuestions.length,
      ...counts,
      pctNb: Math.round((counts.nb / total) * 100),
      pctTh: Math.round((counts.th / total) * 100),
      pctVd: Math.round((counts.vd / total) * 100),
      pctVdc: Math.round((counts.vdc / total) * 100)
    };
  }, [enrichedQuestions]);

  return (
    <div
      style={{
        position: 'fixed',
        left: '-14000px',
        top: 0,
        width: '1050px',
        backgroundColor: '#ffffff',
        color: '#000000',
        pointerEvents: 'none',
        zIndex: -1
      }}
      aria-hidden="true"
    >
      {/* PART 1 + PART 2: ĐỀ GỐC + BẢNG ĐÁP ÁN + HƯỚNG DẪN GIẢI CHI TIẾT */}
      <div
        id="original-dossier-exam-and-answers"
        style={{
          fontFamily: '"Times New Roman", Times, serif',
          color: '#000000',
          lineHeight: 1.38,
          backgroundColor: '#ffffff'
        }}
      >
        {/* Official Vietnamese School Exam Header */}
        <table
          className="borderless"
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            border: 'none',
            marginBottom: '8pt',
            fontFamily: '"Times New Roman", Times, serif'
          }}
        >
          <tbody>
            <tr>
              <td style={{ width: '45%', border: 'none', textAlign: 'center', verticalAlign: 'top', padding: '0 4pt' }}>
                <div style={{ fontSize: '10.5pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  {headerConfig.department || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO'}
                </div>
                <div style={{ fontSize: '11pt', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '1pt' }}>
                  {schoolDisplay}
                </div>
                <div style={{ fontSize: '10pt', fontWeight: 'bold', marginTop: '1.5pt' }}>
                  {headerConfig.teacherName ? `GV: ${headerConfig.teacherName}` : 'Giáo viên: .......................................'}
                </div>
                {headerConfig.subjectGroup && (
                  <div style={{ fontSize: '9.5pt', color: '#1e293b', fontStyle: 'italic', marginTop: '1pt' }}>
                    {headerConfig.subjectGroup}
                  </div>
                )}
                <div style={{ fontSize: '9pt', fontStyle: 'italic', marginTop: '2pt' }}>
                  (Đề thi gốc có {Math.max(1, Math.ceil(enrichedQuestions.length / 8))} trang)
                </div>
              </td>
              <td style={{ width: '55%', border: 'none', textAlign: 'center', verticalAlign: 'top', padding: '0 4pt' }}>
                <div style={{ fontSize: '11.5pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  {examName || 'KIỂM TRA ĐỊNH KỲ'}
                </div>
                <div style={{ fontSize: '10.5pt', fontWeight: 'bold', marginTop: '1pt' }}>
                  NĂM HỌC {headerConfig.schoolYear || '2026 - 2027'}
                </div>
                <div style={{ fontSize: '11pt' }}>
                  Môn: <b>{subject || 'Toán học'}</b> {grade ? `- Khối ${grade}` : ''}
                </div>
                <div style={{ fontSize: '10pt', fontStyle: 'italic', marginTop: '2pt' }}>
                  Thời gian làm bài: <b>{duration} phút</b> (không kể thời gian phát đề)
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Candidate Info & ĐỀ GỐC Box */}
        <table
          className="borderless"
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            border: 'none',
            marginBottom: '14pt',
            fontFamily: '"Times New Roman", Times, serif'
          }}
        >
          <tbody>
            <tr>
              <td style={{ border: 'none', verticalAlign: 'middle', fontSize: '11pt', padding: '2pt 0' }}>
                Họ và tên thí sinh: ................................................................ Lớp: ................ SBD: ................
              </td>
              <td
                style={{
                  width: '135px',
                  border: '1.5pt solid black',
                  textAlign: 'center',
                  verticalAlign: 'middle',
                  padding: '4pt 8pt',
                  fontWeight: 'bold',
                  fontSize: '11.5pt'
                }}
              >
                ĐỀ GỐC
              </td>
            </tr>
          </tbody>
        </table>

        {/* Original Questions List (đánh số lại từ Câu 1 trong từng Phần) */}
        {perSectionMeta.map((meta, idx) => {
          const q = meta.question;
          const currentSec = meta.section;
          const isNewSection = meta.isFirstOfSection;
          const partNum = meta.partNumber;
          const isMC = q.type === 'mc' || q.type === 'MULTIPLE_CHOICE' || (currentSec === 1 && Array.isArray(q.options) && q.options.length > 0);
          const isTF = q.type === 'tf' || q.type === 'TRUE_FALSE' || (currentSec === 2 && Array.isArray(q.tfStatements) && q.tfStatements.length > 0);

          return (
            <React.Fragment key={q.id || idx}>
              {isNewSection && (
                <div style={{ marginTop: idx > 0 ? '14pt' : '6pt', marginBottom: '6pt', pageBreakAfter: 'avoid' }}>
                  <div style={{ fontSize: '11.5pt', fontWeight: 'bold', textTransform: 'uppercase', color: '#0f172a' }}>
                    {SECTION_NAMES[currentSec] || `PHẦN ${currentSec}`}
                  </div>
                  <div style={{ fontSize: '10pt', fontStyle: 'italic', color: '#334155', marginTop: '2pt', marginBottom: '4pt' }}>
                    {currentSec === 1 && `Thí sinh trả lời từ câu 1 đến câu ${meta.sectionTotal}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`}
                    {currentSec === 2 && `Thí sinh trả lời từ câu 1 đến câu ${meta.sectionTotal}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.`}
                    {currentSec === 3 && `Thí sinh trả lời từ câu 1 đến câu ${meta.sectionTotal}. (Ghi kết quả là số có tối đa 4 ký tự vào phiếu trả lời).`}
                    {currentSec === 4 && `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${meta.sectionTotal} vào giấy làm bài.`}
                  </div>
                </div>
              )}

              <div className="question-block" style={{ marginBottom: '10pt', pageBreakInside: 'avoid' }}>
                <div style={{ fontSize: '12pt', marginBottom: '3pt' }}>
                  <strong>Câu {partNum}:</strong>{' '}
                  <MarkdownRenderer
                    className="markdown-body"
                    content={cleanQuestionStem(q.content || '', q.options, q.tfStatements)}
                  />
                </div>

                {q.imageUrl && (
                  <div style={{ textAlign: 'center', margin: '6pt 0' }}>
                    <img
                      src={q.imageUrl}
                      alt={`Hình minh họa Phần ${SECTION_ROMAN[currentSec]} - Câu ${partNum}`}
                      style={{ maxWidth: '420px', maxHeight: '280px', objectFit: 'contain', display: 'inline-block' }}
                    />
                  </div>
                )}

                {isMC && q.options && q.options.length > 0 && (() => {
                  const cleanedOpts = q.options.map((opt) => cleanOptionText(opt));
                  const maxLen = Math.max(...cleanedOpts.map((o) => (o || '').length), 0);
                  const cols = maxLen <= 18 ? 4 : maxLen <= 45 ? 2 : 1;

                  if (cols === 4) {
                    return (
                      <table className="options-table borderless" style={{ width: '100%', borderCollapse: 'collapse', border: 'none', marginTop: '3pt', marginBottom: '4pt' }}>
                        <tbody>
                          <tr>
                            {cleanedOpts.map((opt, oIdx) => (
                              <td key={oIdx} style={{ width: '25%', border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                                <b style={{ whiteSpace: 'nowrap' }}>{String.fromCharCode(65 + oIdx)}.</b>{' '}
                                <MarkdownRenderer inline={true} className="markdown-body inline align-baseline" content={fixMath(opt)} />
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    );
                  }

                  if (cols === 2) {
                    return (
                      <table className="options-table borderless" style={{ width: '100%', borderCollapse: 'collapse', border: 'none', marginTop: '3pt', marginBottom: '4pt' }}>
                        <tbody>
                          <tr>
                            <td style={{ width: '50%', border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                              <b style={{ whiteSpace: 'nowrap' }}>A.</b>{' '}
                              <MarkdownRenderer inline={true} className="markdown-body inline align-baseline" content={fixMath(cleanedOpts[0] || '')} />
                            </td>
                            <td style={{ width: '50%', border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                              <b style={{ whiteSpace: 'nowrap' }}>B.</b>{' '}
                              <MarkdownRenderer inline={true} className="markdown-body inline align-baseline" content={fixMath(cleanedOpts[1] || '')} />
                            </td>
                          </tr>
                          <tr>
                            <td style={{ width: '50%', border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                              <b style={{ whiteSpace: 'nowrap' }}>C.</b>{' '}
                              <MarkdownRenderer inline={true} className="markdown-body inline align-baseline" content={fixMath(cleanedOpts[2] || '')} />
                            </td>
                            <td style={{ width: '50%', border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                              <b style={{ whiteSpace: 'nowrap' }}>D.</b>{' '}
                              <MarkdownRenderer inline={true} className="markdown-body inline align-baseline" content={fixMath(cleanedOpts[3] || '')} />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    );
                  }

                  return (
                    <table className="options-table borderless" style={{ width: '100%', borderCollapse: 'collapse', border: 'none', marginTop: '3pt', marginBottom: '4pt' }}>
                      <tbody>
                        {cleanedOpts.map((opt, oIdx) => (
                          <tr key={oIdx}>
                            <td style={{ width: '100%', border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                              <b style={{ whiteSpace: 'nowrap' }}>{String.fromCharCode(65 + oIdx)}.</b>{' '}
                              <MarkdownRenderer inline={true} className="markdown-body inline align-baseline" content={fixMath(opt)} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  );
                })()}

                {isTF && q.tfStatements && q.tfStatements.length > 0 && (
                  <table className="tf-table borderless" style={{ width: '100%', borderCollapse: 'collapse', border: 'none', marginTop: '3pt', marginBottom: '4pt' }}>
                    <tbody>
                      {q.tfStatements.map((stmt, sIdx) => {
                        const stmtText = (stmt.statement || '')
                          .trim()
                          .replace(/^\s*(?:[-*]\s*)?(?:\*{0,2})(?:\([a-d]\)[\.\:\)]?|[a-d][\.\:\)])(?:\*{0,2})\s*/i, '');
                        return (
                          <tr key={sIdx}>
                            <td style={{ width: '32px', border: 'none', padding: '2pt 2pt', verticalAlign: 'top', fontWeight: 'bold', fontSize: '12pt', whiteSpace: 'nowrap' }}>
                              {['a)', 'b)', 'c)', 'd)'][sIdx] || `${String.fromCharCode(97 + sIdx)})`}
                            </td>
                            <td style={{ border: 'none', padding: '2pt 4pt', verticalAlign: 'top', fontSize: '12pt' }}>
                              <MarkdownRenderer className="markdown-body inline-block" content={fixMath(stmtText)} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}

                {!isMC && !isTF && (
                  <div style={{ marginTop: '4pt', marginBottom: '8pt', fontStyle: 'italic', color: '#475569', fontSize: '11pt' }}>
                    (Học sinh ghi câu trả lời vào phiếu thi / giấy làm bài)
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}

        {/* Official End Marker */}
        <div style={{ textAlign: 'center', marginTop: '18pt', marginBottom: '4pt', fontWeight: 'bold', fontSize: '11.5pt', letterSpacing: '1px' }}>
          ----------------------- HẾT -----------------------
        </div>
        <div style={{ textAlign: 'center', fontStyle: 'italic', fontSize: '10pt', marginBottom: '16pt' }}>
          (Cán bộ coi thi không giải thích gì thêm. Thí sinh không được sử dụng tài liệu)
        </div>

        {/* PAGE BREAK -> BẢNG ĐÁP ÁN & HƯỚNG DẪN GIẢI CHI TIẾT */}
        <div className="docx-page-break" data-page-break="true" style={{ pageBreakBefore: 'always' }} />

        <div
          className="answers-title"
          style={{
            textAlign: 'center',
            fontWeight: 'bold',
            fontSize: '13pt',
            textTransform: 'uppercase',
            marginBottom: '10pt'
          }}
        >
          BẢNG ĐÁP ÁN ĐỀ GỐC ({examName || `MÔN ${subject || 'TOÁN'} - KHỐI ${grade || ''}`})
        </div>

        <div style={{ marginBottom: '16pt' }}>
          {groupedSections.map((group) => {
            const colsPerRow = Math.min(10, Math.max(group.items.length, 1));
            const rowCount = Math.ceil(group.items.length / colsPerRow);
            return (
              <div key={`ans-sec-${group.section}`} style={{ marginBottom: '10pt' }}>
                <div style={{ fontWeight: 'bold', fontSize: '11pt', textTransform: 'uppercase', marginBottom: '4pt', color: '#0f172a' }}>
                  {group.sectionName}
                </div>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    border: '1px solid black',
                    textAlign: 'center',
                    fontSize: '11pt',
                    fontFamily: '"Times New Roman", Times, serif'
                  }}
                >
                  <tbody>
                    {Array.from({ length: rowCount }).map((_, rowIndex) => {
                      const slice = group.items.slice(rowIndex * colsPerRow, rowIndex * colsPerRow + colsPerRow);
                      return (
                        <React.Fragment key={rowIndex}>
                          <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold' }}>
                            {slice.map((item, colIndex) => (
                              <td
                                key={`h-${colIndex}`}
                                style={{ border: '1px solid black', padding: '4pt 2pt', width: `${100 / colsPerRow}%` }}
                              >
                                Câu {item.partNumber}
                              </td>
                            ))}
                            {Array.from({ length: colsPerRow - slice.length }).map((__, emptyIdx) => (
                              <td
                                key={`eh-${emptyIdx}`}
                                style={{ border: '1px solid black', padding: '4pt 2pt', width: `${100 / colsPerRow}%` }}
                              />
                            ))}
                          </tr>
                          <tr>
                            {slice.map((item, colIndex) => {
                              const q = item.question;
                              const ans = getAnswerDisplay(q);
                              const isSimple = q.type === 'mc' || q.type === 'tf' || q.type === 'MULTIPLE_CHOICE' || q.type === 'TRUE_FALSE';
                              return (
                                <td key={`a-${colIndex}`} style={{ border: '1px solid black', padding: '5pt 2pt', fontWeight: 'bold' }}>
                                  {!isSimple ? (
                                    <MarkdownRenderer className="markdown-body inline-block" content={fixMath(ans)} />
                                  ) : (
                                    ans
                                  )}
                                </td>
                              );
                            })}
                            {Array.from({ length: colsPerRow - slice.length }).map((__, emptyIdx) => (
                              <td key={`ea-${emptyIdx}`} style={{ border: '1px solid black', padding: '5pt 2pt' }} />
                            ))}
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>

        {/* Detailed Solutions Section */}
        <div
          style={{
            textAlign: 'center',
            fontWeight: 'bold',
            fontSize: '13pt',
            textTransform: 'uppercase',
            marginTop: '14pt',
            marginBottom: '10pt'
          }}
        >
          HƯỚNG DẪN GIẢI CHI TIẾT (ĐỀ GỐC)
        </div>

        <div>
          {perSectionMeta.map((meta, qIdx) => {
            const q = meta.question;
            const ans = getAnswerDisplay(q);
            const solText = (q.solution || q.explanation || '').trim();
            return (
              <React.Fragment key={`sol-${q.id || qIdx}`}>
                {meta.isFirstOfSection && (
                  <div
                    style={{
                      fontWeight: 'bold',
                      fontSize: '11.5pt',
                      textTransform: 'uppercase',
                      marginTop: qIdx > 0 ? '12pt' : '4pt',
                      marginBottom: '6pt',
                      color: '#0f172a',
                      pageBreakAfter: 'avoid'
                    }}
                  >
                    {SECTION_NAMES[meta.section] || `PHẦN ${meta.section}`}
                  </div>
                )}
                <div
                  style={{
                    marginBottom: '8pt',
                    paddingBottom: '6pt',
                    borderBottom: '1px dashed #cbd5e1',
                    pageBreakInside: 'avoid',
                    fontSize: '11.5pt'
                  }}
                >
                  <div style={{ fontWeight: 'bold', marginBottom: '2pt' }}>
                    Câu {meta.partNumber}:{' '}
                    <span style={{ color: '#047857' }}>
                      (Đáp án: {ans || 'Tự luận'})
                    </span>
                  </div>
                  {solText ? (
                    <div>
                      <MarkdownRenderer className="markdown-body" content={fixMath(solText)} />
                    </div>
                  ) : (
                    <div style={{ fontStyle: 'italic', color: '#475569' }}>
                      Đáp án đúng: {ans || 'Theo hướng dẫn chấm tự luận.'}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* PART 3 & PART 4: MA TRẬN & BẢN ĐẶC TẢ */}
      {matrixViewMode === 'competency' ? (
        <PedagogicalMatrixExportView
          tpl={activeTemplate}
          docTitle={examName || `ĐỀ KIỂM TRA MÔN ${subject || 'TOÁN'} - KHỐI ${grade || '12'}`}
          matrixRows={activeCompetencyMatrix}
          specUnits={activeCompetencySpec}
          idPrefix="original-dossier-pedagogical"
        />
      ) : (
        <div
          id="original-dossier-standard-matrix-spec"
          style={{
            fontFamily: '"Times New Roman", Times, serif',
            color: '#000000',
            backgroundColor: '#ffffff'
          }}
        >
          {/* STANDARD MATRIX */}
          <div style={{ marginBottom: '16pt' }}>
            <table className="borderless" style={{ width: '100%', borderCollapse: 'collapse', border: 'none', marginBottom: '10pt' }}>
              <tbody>
                <tr>
                  <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top', border: 'none' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '11pt' }}>{headerConfig.department || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO'}</div>
                    <div style={{ fontWeight: 'bold', fontSize: '11pt' }}>{schoolDisplay}</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>{headerConfig.subjectGroup || 'TỔ TOÁN - TIN HỌC'}</div>
                  </td>
                  <td style={{ width: '50%', textAlign: 'center', verticalAlign: 'top', border: 'none' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '11pt' }}>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                    <div style={{ fontWeight: 'bold', fontSize: '11pt', textDecoration: 'underline' }}>Độc lập - Tự do - Hạnh phúc</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic', marginTop: '2pt' }}>Năm học {headerConfig.schoolYear || '2026 - 2027'}</div>
                  </td>
                </tr>
              </tbody>
            </table>

            <div style={{ textAlign: 'center', marginBottom: '10pt' }}>
              <div style={{ fontSize: '13pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                MA TRẬN ĐỀ KIỂM TRA ĐỊNH KỲ
              </div>
              <div style={{ fontSize: '11.5pt', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '2pt' }}>
                MÔN {subject || 'TOÁN'} - KHỐI {grade || '12'} ({examName || 'ĐỀ GỐC'})
              </div>
            </div>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                border: '1px solid black',
                fontSize: '11pt',
                fontFamily: '"Times New Roman", Times, serif'
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold', textAlign: 'center' }}>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '5%' }} rowSpan={2}>TT</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '22%' }} rowSpan={2}>Chủ đề / Chương</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '25%' }} rowSpan={2}>Nội dung / Đơn vị kiến thức</th>
                  <th style={{ border: '1px solid black', padding: '5pt' }} colSpan={4}>Mức độ nhận thức (Số câu)</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '10%' }} rowSpan={2}>Tổng số câu</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '10%' }} rowSpan={2}>Tỷ lệ %</th>
                </tr>
                <tr style={{ backgroundColor: '#f8fafc', fontWeight: 'bold', textAlign: 'center' }}>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '7%' }}>Biết</th>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '7%' }}>Hiểu</th>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '7%' }}>VD</th>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '7%' }}>VDC</th>
                </tr>
              </thead>
              <tbody>
                {effectiveStructure.map((topicObj, tIdx) => {
                  const topicQs = enrichedQuestions.filter((q) => (q.topic || 'Chủ đề trọng tâm') === topicObj.topic);
                  return topicObj.subtopics.map((sub, sIdx) => {
                    const subQs = topicQs.filter((q) => (q.subtopic || 'Nội dung kiến thức') === sub);
                    const nb = subQs.filter((q) => getLevelBucket(q.level) === 'nb').length;
                    const th = subQs.filter((q) => getLevelBucket(q.level) === 'th').length;
                    const vd = subQs.filter((q) => getLevelBucket(q.level) === 'vd').length;
                    const vdc = subQs.filter((q) => getLevelBucket(q.level) === 'vdc').length;
                    const sum = subQs.length;
                    const pct = enrichedQuestions.length > 0 ? Math.round((sum / enrichedQuestions.length) * 100) : 0;

                    return (
                      <tr key={`m-${tIdx}-${sIdx}`}>
                        {sIdx === 0 && (
                          <>
                            <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center', fontWeight: 'bold' }} rowSpan={topicObj.subtopics.length}>
                              {tIdx + 1}
                            </td>
                            <td style={{ border: '1px solid black', padding: '4pt', fontWeight: 'bold' }} rowSpan={topicObj.subtopics.length}>
                              {topicObj.topic}
                            </td>
                          </>
                        )}
                        <td style={{ border: '1px solid black', padding: '4pt' }}>{sub}</td>
                        <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{nb || '-'}</td>
                        <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{th || '-'}</td>
                        <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{vd || '-'}</td>
                        <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{vdc || '-'}</td>
                        <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center', fontWeight: 'bold' }}>{sum}</td>
                        <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center', fontWeight: 'bold' }}>{pct}%</td>
                      </tr>
                    );
                  });
                })}
                <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold', textAlign: 'center' }}>
                  <td style={{ border: '1px solid black', padding: '5pt' }} colSpan={3}>TỔNG SỐ CÂU</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.nb}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.th}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.vd}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.vdc}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.total}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>100%</td>
                </tr>
                <tr style={{ backgroundColor: '#f8fafc', fontWeight: 'bold', textAlign: 'center' }}>
                  <td style={{ border: '1px solid black', padding: '5pt' }} colSpan={3}>TỶ LỆ %</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.pctNb}%</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.pctTh}%</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.pctVd}%</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.pctVdc}%</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }} colSpan={2}>100%</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* PAGE BREAK -> STANDARD SPECIFICATION TABLE */}
          <div className="docx-page-break" data-page-break="true" style={{ pageBreakBefore: 'always' }} />

          <div>
            <div style={{ textAlign: 'center', marginBottom: '10pt' }}>
              <div style={{ fontSize: '13pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                BẢN ĐẶC TẢ KĨ THUẬT ĐỀ KIỂM TRA ĐỊNH KỲ
              </div>
              <div style={{ fontSize: '11.5pt', fontWeight: 'bold', textTransform: 'uppercase', marginTop: '2pt' }}>
                MÔN {subject || 'TOÁN'} - KHỐI {grade || '12'}
              </div>
            </div>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                border: '1px solid black',
                fontSize: '10.5pt',
                fontFamily: '"Times New Roman", Times, serif'
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold', textAlign: 'center' }}>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '5%' }} rowSpan={2}>TT</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '16%' }} rowSpan={2}>Chủ đề / Chương</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '17%' }} rowSpan={2}>Nội dung / Đơn vị kiến thức</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '32%' }} rowSpan={2}>Mức độ đánh giá / Yêu cầu cần đạt</th>
                  <th style={{ border: '1px solid black', padding: '5pt' }} colSpan={4}>Số câu hỏi theo mức độ</th>
                  <th style={{ border: '1px solid black', padding: '5pt', width: '14%' }} rowSpan={2}>Câu hỏi tương ứng</th>
                </tr>
                <tr style={{ backgroundColor: '#f8fafc', fontWeight: 'bold', textAlign: 'center' }}>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '4%' }}>Biết</th>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '4%' }}>Hiểu</th>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '4%' }}>VD</th>
                  <th style={{ border: '1px solid black', padding: '4pt', width: '4%' }}>VDC</th>
                </tr>
              </thead>
              <tbody>
                {effectiveStructure.map((topicObj, tIdx) => {
                  const topicQs = enrichedQuestions.filter((q) => (q.topic || 'Chủ đề trọng tâm') === topicObj.topic);
                  let topicRowSpan = 0;
                  const subDataList = topicObj.subtopics.map((sub) => {
                    const subQs = topicQs.filter((q) => (q.subtopic || 'Nội dung kiến thức') === sub);
                    const levels = (['nb', 'th', 'vd', 'vdc'] as const).filter((lvl) =>
                      subQs.some((q) => getLevelBucket(q.level) === lvl)
                    );
                    const finalLevels: ('nb' | 'th' | 'vd' | 'vdc')[] = levels.length > 0 ? [...levels] : ['nb'];
                    topicRowSpan += finalLevels.length;
                    return { sub, subQs, finalLevels };
                  });

                  return (
                    <React.Fragment key={`spec-t-${tIdx}`}>
                      {subDataList.map((subData, sIdx) =>
                        subData.finalLevels.map((lvl, lIdx) => {
                          const isFirstTopicRow = sIdx === 0 && lIdx === 0;
                          const isFirstSubRow = lIdx === 0;
                          const matchingQs = subData.subQs.filter((q) => getLevelBucket(q.level) === lvl);
                          const qNumbers = matchingQs
                            .map((q) => {
                              const foundMeta = perSectionMeta.find((m) => m.question === q);
                              if (!foundMeta) return '';
                              return formatPerSectionQuestionLabel(foundMeta.section, foundMeta.partNumber, hasMultipleSections);
                            })
                            .filter(Boolean)
                            .join(', ');

                          return (
                            <tr key={`spec-${tIdx}-${sIdx}-${lvl}`}>
                              {isFirstTopicRow && (
                                <>
                                  <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center', fontWeight: 'bold' }} rowSpan={topicRowSpan}>
                                    {tIdx + 1}
                                  </td>
                                  <td style={{ border: '1px solid black', padding: '4pt', fontWeight: 'bold' }} rowSpan={topicRowSpan}>
                                    {topicObj.topic}
                                  </td>
                                </>
                              )}
                              {isFirstSubRow && (
                                <td style={{ border: '1px solid black', padding: '4pt' }} rowSpan={subData.finalLevels.length}>
                                  {subData.sub}
                                </td>
                              )}
                              <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'left' }}>
                                <MarkdownRenderer inline={true} className="markdown-body inline" content={getSpecificationText(subData.sub, lvl)} />
                              </td>
                              <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{lvl === 'nb' ? matchingQs.length || '-' : ''}</td>
                              <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{lvl === 'th' ? matchingQs.length || '-' : ''}</td>
                              <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{lvl === 'vd' ? matchingQs.length || '-' : ''}</td>
                              <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{lvl === 'vdc' ? matchingQs.length || '-' : ''}</td>
                              <td style={{ border: '1px solid black', padding: '4pt', textAlign: 'center' }}>{qNumbers || '-'}</td>
                            </tr>
                          );
                        })
                      )}
                    </React.Fragment>
                  );
                })}
                <tr style={{ backgroundColor: '#f1f5f9', fontWeight: 'bold', textAlign: 'center' }}>
                  <td style={{ border: '1px solid black', padding: '5pt' }} colSpan={4}>TỔNG CỘNG</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.nb}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.th}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.vd}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.vdc}</td>
                  <td style={{ border: '1px solid black', padding: '5pt' }}>{standardTotals.total} câu</td>
                </tr>
              </tbody>
            </table>

            {/* Signature block */}
            <table className="borderless" style={{ width: '100%', borderCollapse: 'collapse', border: 'none', marginTop: '18pt' }}>
              <tbody>
                <tr>
                  <td style={{ width: '50%', textAlign: 'center', border: 'none', verticalAlign: 'top' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '11pt' }}>DUYỆT CỦA TỔ CHUYÊN MÔN</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký và ghi rõ họ tên)</div>
                  </td>
                  <td style={{ width: '50%', textAlign: 'center', border: 'none', verticalAlign: 'top' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '11pt' }}>GIÁO VIÊN RA ĐỀ</div>
                    <div style={{ fontSize: '10pt', fontStyle: 'italic' }}>(Ký và ghi rõ họ tên)</div>
                    {headerConfig.teacherName && (
                      <div style={{ fontWeight: 'bold', fontSize: '11pt', marginTop: '48pt' }}>{headerConfig.teacherName}</div>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
