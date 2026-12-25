import {
  BBTData,
  BBTInterval,
  BBTPoint,
  generateBbtSvg,
} from './bbtRenderer';
import { renderRealWorldMathFigureSvg } from './realWorldMathVisuals';

export type PdfFigureType =
  | 'bbt'
  | 'graph'
  | 'geometry_2d'
  | 'geometry_3d'
  | 'chart'
  | 'illustration';

export interface PdfRedrawAuditFeedback {
  issues: string[];
  fixInstructions: string;
  previousSvg?: string;
}

export interface PdfRedrawApiResult {
  figureType: PdfFigureType;
  title: string;
  renderEngine: 'bbt_structured' | 'realworld_spec' | 'svg';
  bbtData?: BBTData | null;
  realWorldFigSpec?: Record<string, any> | null;
  svgCode: string;
  mathCheckSummary: string;
  detectedLabels: string[];
  width?: number;
  height?: number;
}

export interface PdfVisualAuditItem {
  imageIndex: number;
  figureId: string;
  page: number;
  alt: string;
  mode: 'compare_redrawn' | 'audit_crop';
  figureType: PdfFigureType;
  passed: boolean;
  score: number;
  visualMatchCheck: string;
  mathAccuracyCheck: string;
  aestheticsCheck: string;
  issues: string[];
  fixInstructions: string;
  recommendation: 'ok' | 'auto_repair' | 'redraw_new' | 'recrop';
  autoRepaired?: boolean;
  auditedAt: number;
}

export interface PdfOriginalFigureRecord {
  figureId: string;
  originalSrc: string;
  originalAlt: string;
  originalWidth: number;
  originalHeight: number;
  page: number;
  redrawnSrc?: string;
  redrawnSvg?: string;
  redrawnWidth?: number;
  redrawnHeight?: number;
  figureType?: PdfFigureType;
  mathCheckSummary?: string;
}

export const FIGURE_TYPE_LABELS_VI: Record<PdfFigureType, string> = {
  bbt: 'Bảng biến thiên / Bảng xét dấu',
  graph: 'Đồ thị hàm số',
  geometry_2d: 'Hình học phẳng 2D',
  geometry_3d: 'Hình học không gian 3D',
  chart: 'Biểu đồ / Sơ đồ',
  illustration: 'Hình minh họa thực tế',
};

export function extractJsonObjectFromAiText(rawText: string): any | null {
  if (!rawText || typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();
  const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    cleaned = fencedMatch[1].trim();
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');
    if (startIdx >= 0 && endIdx > startIdx) {
      const candidate = cleaned.slice(startIdx, endIdx + 1);
      try {
        return JSON.parse(candidate);
      } catch {
        // Attempt light repair for unescaped newlines inside string values
        try {
          const repaired = candidate.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
          return JSON.parse(repaired);
        } catch {
          return null;
        }
      }
    }
    return null;
  }
}

export function buildPdfFigureRedrawPrompt(params: {
  questionContext?: string;
  figureHint?: string;
  auditFeedback?: PdfRedrawAuditFeedback | null;
}): string {
  const ctx = (params.questionContext || '').trim().slice(0, 2400);
  const hint = (params.figureHint || '').trim();
  const fb = params.auditFeedback;

  const feedbackBlock =
    fb && (fb.issues.length > 0 || fb.fixInstructions)
      ? `\n\n=== YÊU CẦU SỬA LỖI TỪ BƯỚC AI RÀ SOÁT TRƯỚC ĐÓ (BẮT BUỘC KHẮC PHỤC TRIỆT ĐỂ 100%) ===
Các lỗi đã phát hiện ở bản vẽ trước:
${fb.issues.map((iss, i) => `${i + 1}. ${iss}`).join('\n')}
Hướng dẫn sửa bắt buộc:
${fb.fixInstructions || 'Sửa triệt để mọi sai lệch về nhãn, số liệu, tọa độ, dấu đạo hàm, đường nét đứt và khung nhìn.'}
${fb.previousSvg ? `\nMã SVG cũ (CHỈ để tham khảo vị trí cần sửa, hãy viết lại bản hoàn chỉnh sạch đẹp hơn):\n${fb.previousSvg.slice(0, 3500)}` : ''}`
      : '';

  return `Bạn là Chuyên gia Đồ họa Sư phạm Toán học (chuẩn Sách giáo khoa GDPT 2018, GeoGebra, TikZ/PGFPlots) với yêu cầu CHÍNH XÁC 100% VỀ MẶT TOÁN HỌC VÀ GIỐNG 100% HÌNH GỐC.

NHIỆM VỤ:
Quan sát kỹ **HÌNH ẢNH GỐC** được cung cấp (và ngữ cảnh câu hỏi kèm theo), sau đó **VẼ MỚI HOÀN TOÀN 100%** bằng đồ họa vector sắc nét chuẩn in ấn SGK/đề thi, đảm bảo:
- Đúng tuyệt đối 100% mọi tên điểm, đỉnh, trục tọa độ, nhãn số, phân số, căn thức, ký hiệu vô cực ($-\\infty, +\\infty$), dấu $+, -, 0, \\|$, chiều mũi tên, nét liền/nét đứt, ký hiệu góc vuông, ký hiệu bằng nhau, miền gạch chéo/tô màu, đơn vị đo.
- Chính xác 100% về mặt toán học (tỉ lệ trục, vị trí cực trị, giao điểm với trục $Ox, Oy$, đường tiệm cận đứng/ngang/xiên, chiều đồng biến/nghịch biến, quan hệ vuông góc/song song/tiếp tuyến/nội tiếp/ngoại tiếp).
- Thẩm mỹ đẹp, sắc nét như sách giáo khoa: nền trắng tinh \`#ffffff\`, không bị cắt mất nhãn chữ ở mép, không có chữ chồng đè lên đường vẽ hoặc chồng lên nhau.
${hint ? `\nGỢI Ý MÔ TẢ HÌNH TỪ FILE GỐC: ${hint}` : ''}
${ctx ? `\nNGỮ CẢNH CÂU HỎI LIÊN QUAN TRONG FILE GỐC:\n"""\n${ctx}\n"""` : ''}${feedbackBlock}

QUY TẮC CHỌN ĐỘNG CƠ VẼ (RẤT QUAN TRỌNG):
1. **NẾU LÀ BẢNG BIẾN THIÊN (BBT) HOẶC BẢNG XÉT DẤU** (\`figureType: "bbt"\`):
   - BẮT BUỘC đặt \`"renderEngine": "bbt_structured"\` và điền CHÍNH XÁC 100% đối tượng \`"bbtData"\` gồm:
     * \`varLabel\`: thường là \`"x"\` (hoặc tên biến trên hàng 1 của ảnh gốc, vd \`"t"\`).
     * \`derivativeLabel\`: ví dụ \`"y'"\` hoặc \`"f'(x)"\` hoặc \`"g'(x)"\` đúng như ảnh gốc.
     * \`functionLabel\`: ví dụ \`"y"\` hoặc \`"f(x)"\` đúng như ảnh gốc.
     * \`showDerivative\`: \`true\` nếu ảnh gốc có hàng đạo hàm $y'/f'(x)$, \`false\` nếu chỉ có 2 hàng $x$ và $y/f(x)$.
     * \`points\`: Mảng các mốc từ trái sang phải (tối thiểu 2 mốc, VD: \`-\\infty\`, \`-1\`, \`0\`, \`1\`, \`+\\infty\`):
       - \`x\`: giá trị trên hàng $x$ (dùng dạng sạch như \`"-∞"\`, \`"+∞"\`, \`"-1"\`, \`"1/2"\`, \`"√2"\`, \`"0"\`).
       - \`yPrime\`: giá trị ngay dưới mốc $x$ trên hàng $y'$: \`"0"\`, \`"||"\` (tiệm cận đứng / không xác định cả $y'$ và $y$), \`"|"\` (chỉ $y'$ không xác định nhưng $y$ xác định), hoặc \`""\` (ở $-\\infty, +\\infty$).
       - \`isAsymptote\`: \`true\` nếu tại mốc đó có vạch đôi \`||\` (cả $y'$ và $y$ không xác định).
       - \`isDerivativeUndefinedOnly\`: \`true\` nếu $y'$ có vạch \`||\` hoặc \`|\` nhưng $y$ vẫn có giá trị xác định tại đó (như hàm có điểm gãy / $|x|$).
       - Nếu \`isAsymptote = false\`: điền \`yVal\` (giá trị hàng $y$, VD \`"-∞"\`, \`"3"\`, \`"-2"\`, \`"+∞"\`) và \`yPosition\`: \`"top"\` (nếu nằm ở trên cao — cực đại hoặc $+\\infty$ hoặc đầu trên của mũi tên đi xuống), \`"bottom"\` (nếu nằm ở dưới thấp — cực tiểu hoặc $-\\infty$ hoặc đầu dưới của mũi tên đi lên), \`"middle"\` (nếu nằm giữa 2 mũi tên cùng chiều).
       - Nếu \`isAsymptote = true\`: điền \`yLeftVal\`, \`yLeftPosition\` (\`"top" | "bottom" | "middle"\`), \`yRightVal\`, \`yRightPosition\` (\`"top" | "bottom" | "middle"\`).
     * \`intervals\`: Mảng có ĐÚNG \`points.length - 1\` phần tử tương ứng các khoảng giữa 2 mốc liên tiếp:
       - \`sign\`: \`"+"\` hoặc \`"-"\` hoặc \`""\` (nếu là miền ngoài tập xác định gạch chéo).
       - \`isExcludedDomain\`: \`true\` nếu khoảng đó bị gạch chéo \`////\` (ngoài tập xác định), ngược lại \`false\`.
       - \`trend\`: \`"increasing"\` (nếu mũi tên đi lên $\\nearrow$ / dấu \`+\`), \`"decreasing"\` (nếu mũi tên đi xuống $\\searrow$ / dấu \`-\`), \`"none"\` (nếu gạch chéo ngoài TXĐ hoặc bảng xét dấu chỉ 2 hàng không có hàng $y$).
   - LƯU Ý KIỂM TRA TOÁN HỌC BBT:
     * Nếu khoảng có \`sign: "+"\` thì mũi tên \`trend\` BẮT BUỘC là \`"increasing"\`, giá trị đầu trái phải ở vị trí thấp hơn đầu phải!
     * Nếu khoảng có \`sign: "-"\` thì mũi tên \`trend\` BẮT BUỘC là \`"decreasing"\`, giá trị đầu trái phải ở vị trí cao hơn đầu phải!
     * Nếu chỉ là **Bảng xét dấu** (chỉ có 2 hàng $x$ và $f'(x)$ hoặc $f(x)$ với dấu $+, -, 0, \\|$ mà KHÔNG có hàng mũi tên lên/xuống): vẫn có thể dùng \`"renderEngine": "svg"\` vẽ bảng xét dấu 2 hàng chuẩn SGK cực đẹp với cỡ chữ TO RÕ cân xứng văn bản Word (\`font-family="'Times New Roman', Times, serif"\`, nhãn cột trái \`24px\`, giá trị $x$ và số $0$ \`22px\`, dấu $+, -$ \`26px\`)!

2. **NẾU LÀ ĐỒ THỊ HÀM SỐ, HÌNH HỌC 2D/3D, BIỂU ĐỒ, MIỀN NGHIỆM HOẶC HÌNH MINH HỌA THỰC TẾ** (\`figureType: "graph" | "geometry_2d" | "geometry_3d" | "chart" | "illustration"\`):
   - Đặt \`"renderEngine": "svg"\` và trả về chuỗi \`"svgCode"\` là DUY NHẤT MỘT THẺ \`<svg viewBox="0 0 W H" width="W" height="H" xmlns="http://www.w3.org/2000/svg">...</svg>\` đạt chuẩn xuất bản Sách giáo khoa:
   - **Kích thước & Khung hình**: Chọn \`viewBox\` tỉ lệ khớp chính xác dáng hình gốc (thường \`0 0 460 340\` hoặc \`0 0 520 320\` cho hình ngang, \`0 0 400 380\` cho hình vuông). Luôn đặt \`<rect x="0" y="0" width="100%" height="100%" fill="#ffffff"/>\` đầu tiên và chừa lề an toàn tối thiểu \`24px\` mọi phía để KHÔNG BAO GIỜ bị cắt chữ!
   - **Đồ thị hàm số (\`graph\`)**:
     * Trục $Ox$, $Oy$ màu đen sắc nét (\`#0f172a\`, \`stroke-width="1.6"\`), có mũi tên sắc nét ở đầu dương (định nghĩa trong \`<defs><marker .../>\`), nhãn $x$, $y$, $O$ bằng \`font-family="'Times New Roman', Times, serif" font-style="italic" font-size="16" font-weight="600"\`.
     * MỌI số trên trục ($-2, -1, 1, 2, 3, ...$) phải đặt đúng tỉ lệ tuyến tính đều nhau, có vạch chia nhỏ (\`tick\`) dài \`6px\` vuông góc trục, đặt lệch gọn gàng không đè lên đường cong!
     * Đường cong đồ thị vẽ bằng \`<path d="M ... C ..." fill="none" stroke="#1d4ed8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>\` (hoặc chuỗi điểm mẫu dày \`L\` cách nhau $\\le 4\\text{px}$ để mượt hoàn hảo) — BẮT BUỘC đi qua CHÍNH XÁC 100% từng tọa độ cực trị, giao trục $Ox$, giao trục $Oy$, tâm đối xứng và bám sát đường tiệm cận đứng/ngang/xiên!
     * Các đường gióng tọa độ (từ điểm trên đồ thị xuống $Ox$, $Oy$) và đường tiệm cận đứng/ngang/xiên BẮT BUỘC dùng nét đứt \`stroke-dasharray="5,4"\` (\`#475569\`, \`stroke-width="1.2"\`), kèm chấm tròn đặc \`<circle r="3.2" fill="#0f172a"/>\` tại các điểm đặc biệt nếu ảnh gốc có chấm.
     * Miền gạch chéo / tô diện tích tích phân / miền nghiệm BPT: dùng \`<pattern id="hatch" ...>\` sọc chéo mảnh hoặc tô mờ tinh tế \`fill="#3b82f6" fill-opacity="0.14"\`.
   - **Hình học 2D & 3D (\`geometry_2d\`, \`geometry_3d\`)**:
     * Cạnh nhìn thấy: nét liền sắc nét \`stroke="#0f172a" stroke-width="1.8"\`.
     * Cạnh khuất (trong hình chóp, lăng trụ, lập phương, hộp, trụ, nón, cầu, nét trục): BẮT BUỘC nét đứt \`stroke="#475569" stroke-width="1.4" stroke-dasharray="6,4"\`.
     * Ký hiệu góc vuông: vẽ ô vuông góc nhỏ 8–10px chính xác theo đúng hai cạnh tạo góc (trong 3D vẽ hình bình hành phối cảnh theo đúng hướng hai cạnh!).
     * Ký hiệu góc bằng nhau / cung tròn góc / vạch chia đoạn bằng nhau / mũi tên kích thước: vẽ đầy đủ đúng như hình gốc.
     * Chấm đỉnh nhỏ \`<circle r="2.6" fill="#0f172a"/>\`, nhãn đỉnh ($S, A, B, C, D, A', B', C', D', H, O, M, N, I...$) đặt ngoài hình cách đỉnh \`10–14px\`, KHÔNG BAO GIỜ đè lên cạnh hay bị cắt mép.
   - **Biểu đồ & Hình minh họa thực tế (\`chart\`, \`illustration\`)**:
     * Vẽ lại sắc nét bằng SVG sạch đẹp, màu sắc hài hòa tinh tế chuẩn SGK (xanh lam \`#2563eb\`, cam nhạt \`#fed7aa\`, xanh ngọc \`#0d9488\`, nền xám sáng \`#f8fafc\`), giữ nguyên 100% nhãn chữ tiếng Việt có dấu UTF-8, kích thước, số đo, góc, đơn vị từ hình gốc.
   - **CẤM TUYỆT ĐỐI**: KHÔNG dùng \`<image>\`, KHÔNG nhúng link URL ngoài, KHÔNG dùng \`<script>\`, KHÔNG để thẻ \`<text>\` chứa cú pháp LaTeX thô có dấu \`$\` hay \`\\frac\` (hãy dùng Unicode chuẩn đẹp: \`-∞\`, \`+∞\`, \`π\`, \`√2\`, \`x²\`, \`y'\`, \`30°\`, hoặc \`<tspan dy="...">\` cho phân số/chỉ số dưới/trên!).

BẮT BUỘC TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ (không kèm lời giải thích ngoài JSON):
{
  "figureType": "bbt" | "graph" | "geometry_2d" | "geometry_3d" | "chart" | "illustration",
  "title": "Tên mô tả ngắn gọn của hình vẽ (tiếng Việt)",
  "renderEngine": "bbt_structured" | "svg",
  "bbtData": null,
  "svgCode": "<svg viewBox=\\"0 0 460 340\\" width=\\"460\\" height=\\"340\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>",
  "mathCheckSummary": "Tóm tắt ngắn gọn kiểm chứng toán học đã thực hiện (tọa độ điểm, cực trị, tiệm cận, dấu đạo hàm, quan hệ vuông góc/song song...)",
  "detectedLabels": ["Danh sách các nhãn/số/đỉnh chính đọc được từ hình gốc"]
}`;
}

export function buildExerciseFigureFromTextPrompt(params: {
  questionContext?: string;
  customInstruction?: string;
  figureHint?: string;
}): string {
  const ctx = (params.questionContext || '').trim().slice(0, 3200);
  const custom = (params.customInstruction || '').trim().slice(0, 1000);
  const hint = (params.figureHint || '').trim();

  return `Bạn là Chuyên gia Đồ họa Sư phạm Toán học (chuẩn Sách giáo khoa GDPT 2018, GeoGebra, TikZ/PGFPlots) với yêu cầu CHÍNH XÁC 100% VỀ MẶT TOÁN HỌC VÀ THẨM MỸ SẮC NÉT.

NHIỆM VỤ:
Dựa trên **ĐỀ BÀI / LỜI GIẢI** (và yêu cầu bổ sung của giáo viên nếu có), hãy **TỰ THIẾT KẾ VÀ VẼ MỚI 100%** hình vẽ minh họa phù hợp nhất cho bài toán (Hình học phẳng 2D, Hình học không gian 3D, Đồ thị hàm số, Bảng biến thiên, Biểu đồ hoặc Minh họa thực tế) bằng đồ họa vector sắc nét chuẩn in ấn SGK/đề thi:
- Đúng tuyệt đối 100% giả thiết hình học/giải tích trong đề bài (tên đỉnh $S, A, B, C, D, H, O, M, N...$, cạnh vuông góc, trung điểm, đường cao, góc, kích thước, hệ trục $Oxy/Oxyz$, đường cong đồ thị đi qua đúng cực trị/giao trục/tiệm cận, dấu đạo hàm & chiều mũi tên BBT).
- Nền trắng tinh \`#ffffff\`, lề an toàn tối thiểu \`26px\` mọi phía, KHÔNG BAO GIỜ bị cắt nhãn chữ ở mép hay chữ đè lên nét vẽ.
- Hình học 3D: cạnh nhìn thấy nét liền \`#0f172a\` (\`stroke-width="1.8"\`), cạnh khuất BẮT BUỘC nét đứt \`#475569\` (\`stroke-dasharray="6,4"\`), ký hiệu góc vuông phối cảnh chuẩn xác.
- Đồ thị hàm số: trục $Ox, Oy$ có mũi tên, vạch chia đều, đường cong xanh lam \`#1d4ed8\` (\`stroke-width="2.4"\`) mượt mà đi qua chính xác các điểm đặc biệt, đường gióng và tiệm cận nét đứt.
- KHÔNG dùng \`<image>\`, KHÔNG dùng \`<script>\`, KHÔNG để thẻ \`<text>\` chứa mã LaTeX thô có dấu \`$\` hay \`\\frac\` (hãy dùng Unicode chuẩn đẹp: \`-∞\`, \`+∞\`, \`π\`, \`√2\`, \`x²\`, \`y'\`, \`30°\`).
${hint ? `\nLOẠI HÌNH / GỢI Ý: ${hint}` : ''}
${custom ? `\nYÊU CẦU CỤ THỂ CỦA GIÁO VIÊN (ƯU TIÊN CAO NHẤT):\n"""\n${custom}\n"""` : ''}
${ctx ? `\nNỘI DUNG ĐỀ BÀI / NGỮ CẢNH TOÁN HỌC:\n"""\n${ctx}\n"""` : ''}

QUY TẮC CHỌN ĐỘNG CƠ VẼ:
1. Nếu cần vẽ **Bảng biến thiên** (\`figureType: "bbt"\`): đặt \`"renderEngine": "bbt_structured"\` và điền đầy đủ \`"bbtData"\` chuẩn xác (\`varLabel\`, \`derivativeLabel\`, \`functionLabel\`, \`showDerivative\`, \`points\`, \`intervals\`), đảm bảo dấu \`+\` đi với \`"increasing"\`, dấu \`-\` đi với \`"decreasing"\`.
2. Với **Hình học 2D/3D, Đồ thị hàm số, Biểu đồ, Minh họa thực tế** (\`figureType: "graph" | "geometry_2d" | "geometry_3d" | "chart" | "illustration"\`): đặt \`"renderEngine": "svg"\` và xuất duy nhất 1 thẻ \`<svg viewBox="0 0 W H" width="W" height="H" xmlns="http://www.w3.org/2000/svg">...</svg>\` (ưu tiên kích thước cân đối \`460x340\` hoặc \`440x360\`).

BẮT BUỘC TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ (không kèm văn bản ngoài JSON):
{
  "figureType": "bbt" | "graph" | "geometry_2d" | "geometry_3d" | "chart" | "illustration",
  "title": "Tên mô tả ngắn gọn của hình vẽ (tiếng Việt)",
  "renderEngine": "bbt_structured" | "svg",
  "bbtData": null,
  "svgCode": "<svg viewBox=\\"0 0 460 340\\" width=\\"460\\" height=\\"340\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>",
  "mathCheckSummary": "Tóm tắt ngắn gọn các yếu tố toán học đã dựng đúng theo đề bài",
  "detectedLabels": ["Danh sách các đỉnh/nhãn chính trên hình"]
}`;
}

export function buildPdfFigureAuditPrompt(params: {
  mode: 'compare_redrawn' | 'audit_crop';
  questionContext?: string;
  figureHint?: string;
}): string {
  const ctx = (params.questionContext || '').trim().slice(0, 2200);
  const hint = (params.figureHint || '').trim();

  if (params.mode === 'compare_redrawn') {
    return `Bạn là Hội đồng Thẩm định Đề thi & Đồ họa Toán học Cấp Quốc gia (Cực kỳ nghiêm khắc, yêu cầu độ chính xác 100%).

BẠN ĐƯỢC CUNG CẤP 2 HÌNH ẢNH:
- **ẢNH 1 (ẢNH ĐẦU TIÊN)**: Hình gốc được cắt trực tiếp từ file PDF/ảnh đề thi của giáo viên.
- **ẢNH 2 (ẢNH THỨ HAI)**: Hình mới được AI vẽ lại 100% bằng đồ họa vector.
${hint ? `\nMô tả hình: ${hint}` : ''}
${ctx ? `\nNGỮ CẢNH CÂU HỎI TRONG ĐỀ:\n"""\n${ctx}\n"""` : ''}

NHIỆM VỤ RÀ SOÁT CHÉO 3 TẦNG (SO SÁNH ẢNH 2 VỚI ẢNH 1 VÀ NGỮ CẢNH TOÁN HỌC):
1. **Đối chiếu 100% với Hình gốc (Ảnh 1)**:
   - Mọi nhãn chữ, tên đỉnh ($A, B, C, S, H, O...$), trục ($O, x, y$), giá trị số trên trục ($-2, -1, 0, 1, 2...$), dấu đạo hàm ($+, -, 0, \\|$), giới hạn ($-\\infty, +\\infty$), chiều mũi tên ($\\nearrow, \\searrow$) ở Ảnh 2 có KHỚP 100% với Ảnh 1 không? Có thiếu, thừa, hay sai bất kỳ ký tự/dấu âm dương nào không?
   - Hình dáng đường cong, số điểm cực trị, vị trí giao trục $Ox, Oy$, đường tiệm cận đứng/ngang/xiên, cạnh nét đứt/nét liền, miền gạch chéo/tô đậm, ký hiệu góc vuông ở Ảnh 2 có GIỐNG ĐÚNG như Ảnh 1 không?
2. **Kiểm tra độ chính xác Toán học 100%**:
   - Với BBT: dấu $y'$ ($+$ phải đi với mũi tên đi lên $\\nearrow$, $-$ phải đi với mũi tên đi xuống $\\searrow$), vị trí cao/thấp của cực đại/cực tiểu và $\\pm\\infty$, vạch đôi $\\|$ tại điểm không xác định có đúng 100% toán học không?
   - Với Đồ thị: điểm cực trị, điểm đi qua có nằm đúng vị trí số trên trục $Ox, Oy$ không? Tỉ lệ khoảng cách các vạch chia có hợp lý không? Đường cong có bị gãy khúc hoặc đi sai góc phần tư không?
   - Với Hình học 2D/3D: các cạnh khuất có nét đứt đúng quy ước hình học không gian không? Quan hệ vuông góc, trung điểm, giao điểm, tiếp tuyến có chuẩn xác không?
3. **Kiểm tra thẩm mỹ & bố cục in ấn Word**:
   - Có nhãn chữ nào bị cắt mất ở mép khung hình không?
   - Có chữ/số nào bị chồng đè lên nhau hoặc đè nặng lên nét vẽ gây khó đọc không?
   - Có sót mã LaTeX thô như \`$x$\`, \`\\infty\`, \`\\frac\` hiển thị nguyên văn trên hình không?

NGUYÊN TẮC CHẤM ĐIỂM NGHIÊM NGẶT:
- CHỈ đặt \`"passed": true\` khi KHÔNG có bất kỳ sai sót toán học, sai lệch số liệu/nhãn/chiều mũi tên, mất nét, hay cắt mất chữ nào (điểm \`score >= 92\` và \`issues\` là mảng rỗng \`[]\`).
- Nếu phát hiện BẤT KỲ lỗi dù nhỏ (sai 1 dấu trừ, thiếu 1 nhãn đỉnh, sai vị trí cực trị, nét đứt thành nét liền, chữ đè lên đường, cắt chữ mép ảnh...): BẮT BUỘC đặt \`"passed": false\`, ghi rõ từng lỗi cụ thể vào \`issues\`, đặt \`"recommendation": "auto_repair"\` và viết \`fixInstructions\` cực kỳ chi tiết để hệ thống tự động vẽ sửa lại đạt 100%!

BẮT BUỘC TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ:
{
  "figureType": "bbt" | "graph" | "geometry_2d" | "geometry_3d" | "chart" | "illustration",
  "passed": true | false,
  "score": 0,
  "visualMatchCheck": "Nhận xét ngắn gọn về độ khớp 100% với hình gốc (tiếng Việt)",
  "mathAccuracyCheck": "Nhận xét ngắn gọn về độ chính xác toán học (tiếng Việt)",
  "aestheticsCheck": "Nhận xét ngắn gọn về thẩm mỹ, bố cục, độ sắc nét (tiếng Việt)",
  "issues": ["Danh sách lỗi cụ thể nếu có; mảng rỗng [] nếu đạt chuẩn 100%"],
  "fixInstructions": "Hướng dẫn sửa chi tiết tọa độ/nhãn/dấu/nét vẽ nếu passed=false; để chuỗi rỗng nếu passed=true",
  "recommendation": "ok" | "auto_repair"
}`;
  }

  return `Bạn là Chuyên gia Rà soát Hình vẽ, Đồ thị và Bảng biến thiên trong đề thi Toán/Khoa học.

BẠN ĐƯỢC CUNG CẤP 1 HÌNH ẢNH ĐƯỢC CẮT TỪ FILE PDF/ẢNH GỐC.
${hint ? `\nMô tả hình: ${hint}` : ''}
${ctx ? `\nNGỮ CẢNH CÂU HỎI LIÊN QUAN:\n"""\n${ctx}\n"""` : ''}

NHIỆM VỤ RÀ SOÁT CHẤT LƯỢNG ẢNH CẮT & TOÁN HỌC:
1. Kiểm tra xem ảnh cắt có bị **cắt cụt mất mép** (mất mũi tên trục $Ox/Oy$, mất nhãn số, mất đỉnh hình, mất cột cuối BBT) hay không?
2. Kiểm tra xem ảnh cắt có bị **dính rác văn bản** (dính câu chữ đề bài, phương án A, B, C, D, số trang/watermark) hay không?
3. Kiểm tra xem ảnh có **mờ, nhiễu, nghiêng, nền xám tối** khó in ấn hay không, và nội dung hình có **khớp đúng với câu hỏi** trong ngữ cảnh hay không?
4. Đề xuất hành động tối ưu:
   - \`"ok"\`: Ảnh rõ nét, đầy đủ, không dính rác, khớp đúng câu hỏi.
   - \`"redraw_new"\`: Nên dùng AI Vẽ mới 100% bằng đồ họa vector sắc nét (khi ảnh mờ/nền tối/scan xấu/dính watermark hoặc có thể vẽ lại chuẩn đẹp hơn nhiều).
   - \`"recrop"\`: Ảnh bị cắt cụt mất phần quan trọng hoặc cắt nhầm vị trí -> cần cắt lại từ trang PDF gốc.

BẮT BUỘC TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ:
{
  "figureType": "bbt" | "graph" | "geometry_2d" | "geometry_3d" | "chart" | "illustration",
  "passed": true | false,
  "score": 0,
  "visualMatchCheck": "Đánh giá độ đầy đủ vùng cắt & độ khớp với đề bài",
  "mathAccuracyCheck": "Đánh giá các chi tiết toán học nhìn thấy trên hình (trục, nhãn, dấu, đỉnh...)",
  "aestheticsCheck": "Đánh giá độ nét, nền trắng, có dính chữ thừa/watermark không",
  "issues": ["Danh sách vấn đề phát hiện; mảng rỗng [] nếu đạt chuẩn"],
  "fixInstructions": "Gợi ý cụ thể nên vẽ mới 100% hay cắt lại vùng nào",
  "recommendation": "ok" | "redraw_new" | "recrop"
}`;
}

export function normalizeFigureType(raw: any): PdfFigureType {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'bbt' || s.includes('biến thiên') || s.includes('xét dấu')) return 'bbt';
  if (s === 'graph' || s.includes('đồ thị') || s.includes('function')) return 'graph';
  if (s === 'geometry_3d' || s.includes('3d') || s.includes('không gian')) return 'geometry_3d';
  if (s === 'geometry_2d' || s.includes('2d') || s.includes('hình học')) return 'geometry_2d';
  if (s === 'chart' || s.includes('biểu đồ') || s.includes('sơ đồ')) return 'chart';
  return 'illustration';
}

export function normalizeBbtDataFromAi(raw: any): BBTData | null {
  if (!raw || typeof raw !== 'object') return null;
  if (!Array.isArray(raw.points) || raw.points.length < 2) return null;

  const normalizePos = (v: any, fallback: 'top' | 'bottom' | 'middle' = 'middle'): 'top' | 'bottom' | 'middle' => {
    const s = String(v || '').toLowerCase().trim();
    if (s === 'top' || s === 'high' || s === 'up') return 'top';
    if (s === 'bottom' || s === 'low' || s === 'down') return 'bottom';
    if (s === 'middle' || s === 'mid' || s === 'center') return 'middle';
    return fallback;
  };

  const points: BBTPoint[] = raw.points.map((pt: any) => {
    const xStr = String(pt?.x ?? '').trim();
    const yPrimeRaw = String(pt?.yPrime ?? '').trim();
    const isAsymptote =
      Boolean(pt?.isAsymptote) ||
      /^(?:\|\||∥|‖|__DBLBAR__|\\parallel)$/i.test(yPrimeRaw);
    const isDerivativeUndefinedOnly = Boolean(pt?.isDerivativeUndefinedOnly) && !isAsymptote;

    const cleanPoint: BBTPoint = {
      x: xStr || '0',
      yPrime: isAsymptote ? '||' : yPrimeRaw,
      isAsymptote,
      isDerivativeUndefinedOnly,
    };

    if (isAsymptote) {
      cleanPoint.yLeftVal = String(pt?.yLeftVal ?? '').trim();
      cleanPoint.yLeftPosition = normalizePos(
        pt?.yLeftPosition,
        cleanPoint.yLeftVal.includes('+∞') || cleanPoint.yLeftVal.includes('+\\infty')
          ? 'top'
          : cleanPoint.yLeftVal.includes('-∞') || cleanPoint.yLeftVal.includes('-\\infty')
            ? 'bottom'
            : 'middle'
      );
      cleanPoint.yRightVal = String(pt?.yRightVal ?? '').trim();
      cleanPoint.yRightPosition = normalizePos(
        pt?.yRightPosition,
        cleanPoint.yRightVal.includes('+∞') || cleanPoint.yRightVal.includes('+\\infty')
          ? 'top'
          : cleanPoint.yRightVal.includes('-∞') || cleanPoint.yRightVal.includes('-\\infty')
            ? 'bottom'
            : 'middle'
      );
    } else {
      cleanPoint.yVal = String(pt?.yVal ?? '').trim();
      cleanPoint.yPosition = normalizePos(
        pt?.yPosition,
        cleanPoint.yVal.includes('+∞') || cleanPoint.yVal.includes('+\\infty')
          ? 'top'
          : cleanPoint.yVal.includes('-∞') || cleanPoint.yVal.includes('-\\infty')
            ? 'bottom'
            : 'middle'
      );
    }
    return cleanPoint;
  });

  const expectedIntervals = points.length - 1;
  const rawIntervals: any[] = Array.isArray(raw.intervals) ? raw.intervals : [];
  const intervals: BBTInterval[] = [];

  for (let i = 0; i < expectedIntervals; i++) {
    const it = rawIntervals[i] || {};
    const isExcludedDomain = Boolean(it.isExcludedDomain);
    const rawSign = String(it.sign ?? '').trim();
    const sign: '+' | '-' | '' = isExcludedDomain
      ? ''
      : rawSign === '+' || rawSign === '-'
        ? rawSign
        : '';
    let trend: 'increasing' | 'decreasing' | 'none' = 'none';
    if (!isExcludedDomain) {
      const rawTrend = String(it.trend ?? '').toLowerCase().trim();
      // Enforce mathematical sign <-> monotonicity consistency!
      if (sign === '+') {
        trend = 'increasing';
      } else if (sign === '-') {
        trend = 'decreasing';
      } else if (rawTrend === 'increasing' || rawTrend === 'up') {
        trend = 'increasing';
      } else if (rawTrend === 'decreasing' || rawTrend === 'down') {
        trend = 'decreasing';
      }
    }
    intervals.push({ sign, isExcludedDomain, trend });
  }

  // Reconcile endpoint yPositions with neighboring interval trends so arrows always slant cleanly
  for (let i = 0; i < points.length; i++) {
    const pt = points[i];
    const leftInt = i > 0 ? intervals[i - 1] : null;
    const rightInt = i < intervals.length ? intervals[i] : null;
    if (pt.isAsymptote) {
      if (leftInt && !leftInt.isExcludedDomain) {
        if (leftInt.trend === 'increasing' && pt.yLeftPosition === 'bottom') pt.yLeftPosition = 'top';
        if (leftInt.trend === 'decreasing' && pt.yLeftPosition === 'top') pt.yLeftPosition = 'bottom';
      }
      if (rightInt && !rightInt.isExcludedDomain) {
        if (rightInt.trend === 'increasing' && pt.yRightPosition === 'top') pt.yRightPosition = 'bottom';
        if (rightInt.trend === 'decreasing' && pt.yRightPosition === 'bottom') pt.yRightPosition = 'top';
      }
    } else {
      const leftT = leftInt && !leftInt.isExcludedDomain ? leftInt.trend : 'none';
      const rightT = rightInt && !rightInt.isExcludedDomain ? rightInt.trend : 'none';
      if (leftT === 'increasing' && rightT === 'decreasing') {
        pt.yPosition = 'top';
      } else if (leftT === 'decreasing' && rightT === 'increasing') {
        pt.yPosition = 'bottom';
      } else if (leftT === 'increasing' && rightT === 'none') {
        pt.yPosition = 'top';
      } else if (leftT === 'decreasing' && rightT === 'none') {
        pt.yPosition = 'bottom';
      } else if (leftT === 'none' && rightT === 'increasing') {
        pt.yPosition = 'bottom';
      } else if (leftT === 'none' && rightT === 'decreasing') {
        pt.yPosition = 'top';
      }
    }
  }

  const hasAnyYVal = points.some(
    (p) => Boolean(p.yVal || p.yLeftVal || p.yRightVal)
  );
  if (!hasAnyYVal && intervals.every((it) => it.trend === 'none')) {
    return null;
  }

  return {
    functionName: String(raw.functionName || raw.functionLabel || 'y').trim(),
    varLabel: String(raw.varLabel || 'x').trim(),
    derivativeLabel: String(raw.derivativeLabel || "y'").trim(),
    functionLabel: String(raw.functionLabel || 'y').trim(),
    showDerivative: raw.showDerivative !== false,
    points,
    intervals,
  };
}

export function sanitizeAndValidateRedrawnSvg(rawSvg: string): {
  svg: string;
  width: number;
  height: number;
} | null {
  if (!rawSvg || typeof rawSvg !== 'string') return null;
  const match = rawSvg.match(/<svg\b[\s\S]*?<\/svg>/i);
  if (!match) return null;

  let svg = match[0]
    // Strip scripts, foreignObject, external images, inline event handlers
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<image\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/javascript:/gi, '')
    .trim();

  // Reject empty or degenerate SVGs with no real drawing primitives
  const primitiveCount = (
    svg.match(/<(?:path|line|polyline|polygon|circle|ellipse|rect|text)\b/gi) || []
  ).length;
  if (primitiveCount < 2) return null;

  // Ensure xmlns attribute exists so browser Image() / canvas rasterization always succeeds
  if (!/\bxmlns\s*=/i.test(svg)) {
    svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  // Extract or infer viewBox, width, height
  let width = 460;
  let height = 320;
  const vbMatch = svg.match(/\bviewBox\s*=\s*["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*["']/i);
  if (vbMatch) {
    const vbW = parseFloat(vbMatch[3]);
    const vbH = parseFloat(vbMatch[4]);
    if (Number.isFinite(vbW) && vbW >= 40 && Number.isFinite(vbH) && vbH >= 40) {
      width = Math.round(vbW);
      height = Math.round(vbH);
    }
  } else {
    const wMatch = svg.match(/\bwidth\s*=\s*["']\s*([\d.]+)/i);
    const hMatch = svg.match(/\bheight\s*=\s*["']\s*([\d.]+)/i);
    if (wMatch) width = Math.max(120, Math.round(parseFloat(wMatch[1])));
    if (hMatch) height = Math.max(80, Math.round(parseFloat(hMatch[1])));
    svg = svg.replace(/<svg\b/i, `<svg viewBox="0 0 ${width} ${height}"`);
  }

  // Guarantee explicit numeric width/height attributes matching aspect ratio
  if (!/\bwidth\s*=/i.test(svg.slice(0, svg.indexOf('>') + 1))) {
    svg = svg.replace(/<svg\b/i, `<svg width="${width}"`);
  }
  if (!/\bheight\s*=/i.test(svg.slice(0, svg.indexOf('>') + 1))) {
    svg = svg.replace(/<svg\b/i, `<svg height="${height}"`);
  }

  // Ensure clean white background rect so exported Word PNG never has transparent black artifacts
  const hasWhiteBg = /<rect\b[^>]*fill\s*=\s*["'](?:#fff|#ffffff|white)["']/i.test(svg);
  if (!hasWhiteBg) {
    const openEnd = svg.indexOf('>');
    if (openEnd !== -1) {
      const bgRect = `<rect x="0" y="0" width="100%" height="100%" fill="#ffffff"/>`;
      svg = svg.slice(0, openEnd + 1) + bgRect + svg.slice(openEnd + 1);
    }
  }

  return { svg, width, height };
}

export function resolveRedrawnFigureToSvg(rawPayload: any): PdfRedrawApiResult | null {
  if (!rawPayload || typeof rawPayload !== 'object') return null;

  const figureType = normalizeFigureType(rawPayload.figureType);
  const title =
    String(rawPayload.title || '').trim() ||
    FIGURE_TYPE_LABELS_VI[figureType] ||
    'Hình vẽ toán học';
  const mathCheckSummary = String(rawPayload.mathCheckSummary || '').trim();
  const detectedLabels = Array.isArray(rawPayload.detectedLabels)
    ? rawPayload.detectedLabels.map((x: any) => String(x || '').trim()).filter(Boolean).slice(0, 40)
    : [];

  // 1. Prefer deterministic SGK BBT vector engine when figureType === 'bbt' and valid bbtData is provided
  if (figureType === 'bbt' && rawPayload.bbtData) {
    const normalizedBbt = normalizeBbtDataFromAi(rawPayload.bbtData);
    if (normalizedBbt) {
      try {
        const generatedBbtSvg = generateBbtSvg(normalizedBbt);
        const validated = sanitizeAndValidateRedrawnSvg(generatedBbtSvg);
        if (validated) {
          return {
            figureType: 'bbt',
            title,
            renderEngine: 'bbt_structured',
            bbtData: normalizedBbt,
            svgCode: validated.svg,
            mathCheckSummary,
            detectedLabels,
            width: validated.width,
            height: validated.height,
          };
        }
      } catch (e) {
        console.warn('[resolveRedrawnFigureToSvg] BBT renderer fallback to raw SVG:', e);
      }
    }
  }

  // 2. Optional deterministic realWorldFigSpec fallback if explicitly returned
  if (rawPayload.realWorldFigSpec && typeof rawPayload.realWorldFigSpec === 'object') {
    try {
      const rwSvg = renderRealWorldMathFigureSvg(rawPayload.realWorldFigSpec as any);
      if (rwSvg) {
        const validated = sanitizeAndValidateRedrawnSvg(rwSvg);
        if (validated) {
          return {
            figureType,
            title,
            renderEngine: 'realworld_spec',
            realWorldFigSpec: rawPayload.realWorldFigSpec,
            svgCode: validated.svg,
            mathCheckSummary,
            detectedLabels,
            width: validated.width,
            height: validated.height,
          };
        }
      }
    } catch {}
  }

  // 3. Direct precision vector SVG
  const validatedSvg = sanitizeAndValidateRedrawnSvg(String(rawPayload.svgCode || ''));
  if (!validatedSvg) return null;

  return {
    figureType,
    title,
    renderEngine: 'svg',
    bbtData: null,
    svgCode: validatedSvg.svg,
    mathCheckSummary,
    detectedLabels,
    width: validatedSvg.width,
    height: validatedSvg.height,
  };
}

export function sanitizeAuditApiResponse(
  raw: any,
  meta: {
    imageIndex: number;
    figureId: string;
    page: number;
    alt: string;
    mode: 'compare_redrawn' | 'audit_crop';
  }
): PdfVisualAuditItem {
  const figureType = normalizeFigureType(raw?.figureType);
  const issues = Array.isArray(raw?.issues)
    ? raw.issues.map((x: any) => String(x || '').trim()).filter(Boolean)
    : [];
  const rawScore = Number(raw?.score);
  const score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : issues.length === 0
      ? 96
      : 72;
  const passed = Boolean(raw?.passed) && issues.length === 0 && score >= 90;
  const rawRec = String(raw?.recommendation || '').toLowerCase().trim();
  let recommendation: PdfVisualAuditItem['recommendation'] = 'ok';
  if (!passed) {
    if (meta.mode === 'compare_redrawn') {
      recommendation = 'auto_repair';
    } else if (rawRec === 'recrop') {
      recommendation = 'recrop';
    } else {
      recommendation = 'redraw_new';
    }
  } else if (rawRec === 'redraw_new' || rawRec === 'recrop') {
    recommendation = rawRec as PdfVisualAuditItem['recommendation'];
  }

  return {
    imageIndex: meta.imageIndex,
    figureId: meta.figureId,
    page: meta.page,
    alt: meta.alt,
    mode: meta.mode,
    figureType,
    passed,
    score,
    visualMatchCheck:
      String(raw?.visualMatchCheck || '').trim() ||
      (passed ? 'Khớp đầy đủ chi tiết, nhãn và tỉ lệ với hình gốc.' : 'Cần kiểm tra lại một số chi tiết so với hình gốc.'),
    mathAccuracyCheck:
      String(raw?.mathAccuracyCheck || '').trim() ||
      (passed ? 'Chính xác về mặt toán học.' : 'Có chi tiết toán học cần rà soát bổ sung.'),
    aestheticsCheck:
      String(raw?.aestheticsCheck || '').trim() ||
      (passed ? 'Đường nét sắc nét, bố cục cân đối chuẩn SGK.' : 'Cần cải thiện độ sắc nét / căn chỉnh nhãn.'),
    issues,
    fixInstructions: String(raw?.fixInstructions || '').trim(),
    recommendation,
    auditedAt: Date.now(),
  };
}

/**
 * Extracts the surrounding question text around the N-th `<img>` tag in markdown
 * so the AI Redrawer and AI Visual Auditor have exact mathematical context.
 */
export function extractSurroundingContextForImage(
  markdown: string,
  targetImageIndex: number,
  maxChars = 1800
): string {
  if (!markdown) return '';
  const imgRe = /<img\b[^>]*>/gi;
  let idx = 0;
  let foundStart = -1;
  let foundEnd = -1;
  let m: RegExpExecArray | null;
  while ((m = imgRe.exec(markdown)) !== null) {
    if (idx === targetImageIndex) {
      foundStart = m.index;
      foundEnd = m.index + m[0].length;
      break;
    }
    idx += 1;
  }
  if (foundStart === -1) return '';

  // Walk backward to the start of the current question heading (**Câu N.** / **Bài N.**)
  const before = markdown.slice(Math.max(0, foundStart - 1600), foundStart);
  const qHeaderRe = /(?:^|\n)(?:\*{0,2})(?:Câu|Bài|Question)\s*\d+[\.\:\s]/gi;
  let lastHeaderOffset = -1;
  let hm: RegExpExecArray | null;
  while ((hm = qHeaderRe.exec(before)) !== null) {
    lastHeaderOffset = hm.index;
  }
  const cleanBefore = (lastHeaderOffset >= 0 ? before.slice(lastHeaderOffset) : before.slice(-700))
    .replace(/<img\b[^>]*>/gi, '[Hình khác]')
    .trim();

  // Walk forward to the next question heading (or +800 chars)
  const after = markdown.slice(foundEnd, Math.min(markdown.length, foundEnd + 1100));
  const nextQMatch = after.match(/\n(?:\*{0,2})(?:Câu|Bài|Question)\s*\d+[\.\:\s]/i);
  const cleanAfter = (nextQMatch && typeof nextQMatch.index === 'number' ? after.slice(0, nextQMatch.index) : after.slice(0, 600))
    .replace(/<img\b[^>]*>/gi, '[Hình khác]')
    .trim();

  const combined = `${cleanBefore}\n[VỊ TRÍ HÌNH CẦN XỬ LÝ]\n${cleanAfter}`.trim();
  return combined.slice(0, maxChars);
}

/**
 * Converts a vector SVG string into an ultra-crisp 3x Retina PNG data URL
 * so it embeds cleanly into Markdown Preview, Classroom Presentation,
 * Word Equation (OMML), Word MathType, and 2-Column Word exports.
 */
export async function renderSvgStringToCrispPng(
  svgString: string,
  maxDisplayWidth = 480,
  scale = 3
): Promise<{
  pngDataUrl: string;
  displayW: number;
  displayH: number;
}> {
  const validated = sanitizeAndValidateRedrawnSvg(svgString);
  if (!validated) {
    throw new Error('Mã SVG không hợp lệ để kết xuất hình ảnh.');
  }
  const { svg, width, height } = validated;

  // Compute comfortable Word/Preview display dimensions
  const clampedW = Math.max(180, Math.min(maxDisplayWidth, width));
  const displayW = Math.round(clampedW);
  const displayH = Math.max(90, Math.round((displayW * height) / Math.max(1, width)));

  // UTF-8 safe base64 SVG data URI
  const utf8Bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  const svgDataUri = `data:image/svg+xml;base64,${btoa(binary)}`;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { pngDataUrl: svgDataUri, displayW, displayH };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const pixelW = Math.min(2400, Math.max(360, Math.round(displayW * scale)));
        const pixelH = Math.min(2400, Math.max(200, Math.round(displayH * scale)));
        const canvas = document.createElement('canvas');
        canvas.width = pixelW;
        canvas.height = pixelH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ pngDataUrl: svgDataUri, displayW, displayH });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pixelW, pixelH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, pixelW, pixelH);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve({ pngDataUrl, displayW, displayH });
      } catch {
        resolve({ pngDataUrl: svgDataUri, displayW, displayH });
      }
    };
    img.onerror = () => {
      // Fallback to URI-encoded SVG data URL if base64 fails in any browser
      const fallbackUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      resolve({ pngDataUrl: fallbackUri, displayW, displayH });
    };
    img.src = svgDataUri;
  });
}
