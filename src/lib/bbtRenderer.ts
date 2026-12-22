/**
 * BẢNG BIẾN THIÊN (BBT) CHUẨN ĐỒ HỌA SÁCH GIÁO KHOA GDPT MỚI
 * - Tự động nhận diện và chuyển đổi mọi Bảng biến thiên (từ Markdown table, TikZ tkz-tab, mã BBT)
 * - Khung bảng: 1 vách dọc phân cách nhãn (x, y', y), 2 vách ngang (dưới hàng x và dưới hàng y')
 * - Hàng y: Canvas SVG vẽ mũi tên liền mạch, dài thanh thoát, không chia ô HTML
 * - Vạch || tiệm cận đứng kéo dài từ hàng y' xuống tận đáy hàng y
 * - Vùng ngoài tập xác định được tô họa tiết gạch chéo //
 */

import { evaluate } from 'mathjs';
import {
  resolveRealWorldFiguresInText,
  evaluateMathExpression,
  isEmptyCoordinateAxesSvg
} from './realWorldMathVisuals';

export interface BBTPoint {
  x: string;
  yPrime?: string;
  isAsymptote?: boolean;
  isDerivativeUndefinedOnly?: boolean;
  yVal?: string;
  yPosition?: "top" | "bottom" | "middle";
  yLeftVal?: string;
  yLeftPosition?: "top" | "bottom" | "middle";
  yRightVal?: string;
  yRightPosition?: "top" | "bottom" | "middle";
}

export interface BBTInterval {
  sign?: "+" | "-" | "";
  isExcludedDomain?: boolean;
  trend?: "increasing" | "decreasing" | "none";
}

export interface BBTData {
  functionName: string;
  varLabel?: string;
  derivativeLabel?: string;
  functionLabel?: string;
  domainNote?: string;
  points: BBTPoint[];
  intervals: BBTInterval[];
  showDerivative?: boolean;
}

const BBT_DOUBLE_BAR_EXACT_RE =
  /^(?:__DBLBAR__|\\parallel|\\Vert|\\vert\s*\\vert|\\\|\\\|?|\|\||∥|‖|kxd|kxđ|k\.x\.đ\.?|không\s*xác\s*định)$/i;

const BBT_DOUBLE_BAR_SPLIT_RE =
  /(?:__DBLBAR__|\\parallel(?![a-zA-Z])|\\Vert(?![a-zA-Z])|\\vert\s*\\vert(?![a-zA-Z])|\\\|\\\|?|(?<!\\)\|\||∥|‖)/gi;

export function cleanMathText(str?: string): string {
  if (!str) return '';
  const trimmedRaw = str.replace(/\$/g, '').trim();
  if (BBT_DOUBLE_BAR_EXACT_RE.test(trimmedRaw)) return '__DBLBAR__';

  let s = str
    // Xử lý triệt để mọi biến thể âm/dương vô cực có dấu gạch chéo rách chuỗi hoặc có dấu cách
    .replace(/[-–—]\s*\\+\s*infty/gi, '-∞')
    .replace(/\+\s*\\+\s*infty/gi, '+∞')
    .replace(/\\+\s*infty/gi, '∞')
    .replace(/\bin\s+fty\b/gi, '∞')
    .replace(/[-–—]\s*infty/gi, '-∞')
    .replace(/\+\s*infty/gi, '+∞')
    .replace(/[-–—]\s*∞/g, '-∞')
    .replace(/\+\s*∞/g, '+∞')
    .replace(/[’`´′]/g, "'")
    .replace(/[−–—]/g, '-')
    .replace(/\\prime/g, "'")
    .replace(/\^\{\s*['’′]\s*\}/g, "'")
    .replace(/\^\{\s*\\prime\s*\}/g, "'")
    // Loại bỏ lệnh định dạng LaTeX thừa trước khi chuyển đổi biểu thức
    .replace(/\\(?:left|right|displaystyle|textstyle|limits)\b/g, '')
    .replace(/\\(?:text|mathrm|mathbf|operatorname)\s*\{([^{}]+)\}/g, '$1')
    .replace(/\\(?:quad|qquad|,|;|:|!)/g, ' ')
    // Phân số chuẩn (\frac, \dfrac, \tfrac — chạy 2 vòng cho phân số lồng nhau)
    .replace(/-\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '-$1/$2')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2')
    .replace(/-\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '-$1/$2')
    .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\(?:d|t)?frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])/g, '$1/$2')
    // Căn bậc 3 và căn bậc 2 chuẩn đẹp (√2 thay vì √(2), √(x+1) cho biểu thức dài)
    .replace(/\\sqrt\s*\[\s*3\s*\]\s*\{([^{}]+)\}/g, (_m, inner) =>
      /^[0-9a-zA-Z]+$/.test(inner.trim()) ? `∛${inner.trim()}` : `∛(${inner.trim()})`
    )
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, (_m, inner) =>
      /^[0-9a-zA-Z]+$/.test(inner.trim()) ? `√${inner.trim()}` : `√(${inner.trim()})`
    )
    .replace(/\\sqrt\s+([0-9a-zA-Z])/g, '√$1')
    // Ký hiệu toán học và hàm cơ bản
    .replace(/\\pi\b/g, 'π')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\pm\b/g, '±')
    .replace(/\\mp\b/g, '∓')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\times\b/g, '×')
    .replace(/\\le(?:q)?\b/g, '≤')
    .replace(/\\ge(?:q)?\b/g, '≥')
    .replace(/\\ne(?:q)?\b/g, '≠')
    .replace(/\\(?:ln|log|sin|cos|tan|cot|exp)\b/g, (m) => m.slice(1))
    .replace(/\\mathbb\{R\}/g, 'ℝ')
    .replace(/\\vert(?![a-zA-Z])/g, '|')
    .replace(/\\mid(?![a-zA-Z])/g, '|')
    .replace(/\^\{?\s*2\s*\}?(?![0-9])/g, '²')
    .replace(/\^\{?\s*3\s*\}?(?![0-9])/g, '³')
    .replace(/\^\{?\s*-1\s*\}?/g, '⁻¹')
    .replace(/_\{([^{}]+)\}/g, '$1')
    .replace(/_([a-zA-Z0-9])/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (BBT_DOUBLE_BAR_EXACT_RE.test(s)) return '__DBLBAR__';

  // Deduplicate repeated artifacts from browser copy (e.g. "5 5" -> "5", "55" -> "5", "-∞ -∞" -> "-∞", "x x" -> "x")
  if (/e\s*a\s*r\s*r\s*o\s*w/i.test(s) || /n\s*e\s*a\s*r\s*r\s*o\s*w/i.test(s)) return '↗';
  if (/s\s*e\s*a\s*r\s*r\s*o\s*w/i.test(s)) return '↘';
  if (/^\\+(?:to|rightarrow|longrightarrow|mapsto)$/i.test(s) || s === '->' || s === '-->') return '→';
  if (s === '++' || s === '+ +') return '+';
  if (s === '--' || s === '- -') return '-';
  if (s === '00' || s === '0 0') return '0';
  if (s === '11' || s === '1 1') return '1';
  if (s === '22' || s === '2 2') return '2';
  if (s === '55' || s === '5 5') return '5';
  if (s === '↘↘' || s === '↘ ↘') return '↘';
  if (s === '↗↗' || s === '↗ ↗') return '↗';
  if (s === '-∞-∞' || s === '- ∞ -∞' || s === '-∞ -∞') return '-∞';
  if (s === '+∞+∞' || s === '+ ∞ +∞' || s === '+∞ +∞') return '+∞';
  if (s === '-1-1' || s === '- 1 -1' || s === '-1 -1') return '-1';
  if (s === 'xx' || s === 'x x') return 'x';

  const parts = s.split(' ');
  if (parts.length === 2 && parts[0] === parts[1]) {
    s = parts[0];
  } else if (parts.length > 2) {
    const half = Math.floor(parts.length / 2);
    if (parts.slice(0, half).join(' ') === parts.slice(half).join(' ')) {
      s = parts.slice(0, half).join(' ');
    }
  }

  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .trim();
}

/**
 * Tạo chuỗi SVG thuần túy của Bảng biến thiên chuẩn SGK
 */
export function generateBbtSvg(data: BBTData): string {
  const { points, intervals } = data;
  const numPoints = points.length;

  const hasDerivativeRow = data.showDerivative !== false && (
    points.some(p => p.yPrime !== undefined && p.yPrime !== '') ||
    intervals.some(i => i.sign !== undefined && i.sign !== '')
  );

  const hasFunctionRow = points.some(p => (p.yVal !== undefined && p.yVal !== '') || (p.yLeftVal !== undefined && p.yLeftVal !== '') || (p.yRightVal !== undefined && p.yRightVal !== ''));

  const varLabel = cleanMathText(data.varLabel || 'x') || 'x';
  const fallbackPrime =
    data.functionName && /^[a-zA-Z]'/.test(data.functionName.trim())
      ? cleanMathText(data.functionName.trim())
      : data.domainNote && data.domainNote.includes("f'(x)")
        ? "f'(x)"
        : "y'";
  const primeLabel = cleanMathText(data.derivativeLabel || fallbackPrime) || "y'";
  const funcLabel = cleanMathText(data.functionLabel || 'y') || 'y';

  const maxLeftLabelLen = Math.max(
    varLabel.length,
    hasDerivativeRow ? primeLabel.length : 1,
    hasFunctionRow ? funcLabel.length : 1
  );
  const leftLabelWidth = Math.max(86, Math.round(maxLeftLabelLen * 13.5 + 34));

  const firstEdgeLen = Math.max(
    cleanMathText(points[0]?.x).length,
    cleanMathText(points[0]?.yVal).length,
    cleanMathText(points[0]?.yRightVal).length
  );
  const lastEdgeLen = Math.max(
    cleanMathText(points[numPoints - 1]?.x).length,
    cleanMathText(points[numPoints - 1]?.yVal).length,
    cleanMathText(points[numPoints - 1]?.yLeftVal).length
  );
  const paddingLeft = Math.max(60, Math.round(firstEdgeLen * 7.2 + 28));
  const paddingRight = Math.max(60, Math.round(lastEdgeLen * 7.2 + 28));

  const maxLabelLen = points.reduce((acc, pt) => {
    return Math.max(
      acc,
      cleanMathText(pt.x).length,
      cleanMathText(pt.yVal).length,
      cleanMathText(pt.yLeftVal).length + cleanMathText(pt.yRightVal).length
    );
  }, 4);
  const minColSpacing = Math.max(134, Math.round(maxLabelLen * 11.5 + 54));
  const colSpacing = Math.max(minColSpacing, Math.min(196, Math.round(550 / Math.max(numPoints - 1, 1))));
  const contentWidth = Math.max(540, (numPoints - 1) * colSpacing + paddingLeft + paddingRight);
  const totalWidth = leftLabelWidth + contentWidth;

  const rowXHeight = 48;
  const rowYPrimeHeight = hasDerivativeRow ? 48 : 0;
  const rowYHeight = hasFunctionRow ? 152 : 0;
  const totalHeight = rowXHeight + rowYPrimeHeight + rowYHeight;

  const usableWidth = contentWidth - paddingLeft - paddingRight;
  const stepX = numPoints > 1 ? usableWidth / (numPoints - 1) : usableWidth;

  const getPointX = (index: number) => leftLabelWidth + paddingLeft + index * stepX;

  const getYPosValue = (pos?: 'top' | 'bottom' | 'middle') => {
    const yStart = rowXHeight + rowYPrimeHeight;
    if (pos === 'top') return yStart + 31;
    if (pos === 'bottom') return yStart + rowYHeight - 16;
    return yStart + rowYHeight / 2 + 7;
  };

  const getTextWidthEstimate = (txt?: string) => {
    if (!txt) return 18;
    const clean = cleanMathText(txt);
    return Math.max(24, clean.length * 12.2);
  };

  const svgParts: string[] = [];

  // 1. DEFS: Arrow markers and hatch patterns
  svgParts.push(`<defs>
    <marker id="bbt-arrow-marker" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
      <path d="M 0 1.3 L 8.8 5 L 0 8.7 z" fill="#0f172a" />
    </marker>
    <pattern id="bbt-hatch-pattern" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#64748b" stroke-width="1.2" />
    </pattern>
  </defs>`);

  // 2. KHUNG NGOÀI & VÁCH NGĂN CHUẨN SGK (1 vách dọc, 2 vách ngang hoặc 1 vách ngang nếu 2 dòng)
  svgParts.push(`<rect x="0.85" y="0.85" width="${totalWidth - 1.7}" height="${totalHeight - 1.7}" rx="3" fill="#ffffff" stroke="#111827" stroke-width="1.65" />`);
  // Nền nhẹ cho cột nhãn trái giúp phân tách trực quan mà vẫn chuẩn SGK
  svgParts.push(`<rect x="1.6" y="1.6" width="${leftLabelWidth - 1.6}" height="${totalHeight - 3.2}" fill="#f8fafc" />`);
  // Vách dọc duy nhất phân cách nhãn
  svgParts.push(`<line x1="${leftLabelWidth}" y1="0.85" x2="${leftLabelWidth}" y2="${totalHeight - 0.85}" stroke="#111827" stroke-width="1.45" />`);
  // Vách ngang 1 (dưới hàng x)
  svgParts.push(`<line x1="0.85" y1="${rowXHeight}" x2="${totalWidth - 0.85}" y2="${rowXHeight}" stroke="#111827" stroke-width="1.45" />`);
  // Vách ngang 2 (dưới hàng y' nếu có hàng đạo hàm VÀ có hàng hàm số y)
  if (hasDerivativeRow && hasFunctionRow) {
    svgParts.push(`<line x1="0.85" y1="${rowXHeight + rowYPrimeHeight}" x2="${totalWidth - 0.85}" y2="${rowXHeight + rowYPrimeHeight}" stroke="#111827" stroke-width="1.45" />`);
  }

  // 3. CỘT NHÃN TRÁI CHUẨN SGK: x, y' / g'(x), y / g(x) (Font Times New Roman nghiêng to rõ chuẩn toán)
  svgParts.push(`<text x="${leftLabelWidth / 2}" y="${rowXHeight / 2 + 8}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="24" font-style="italic" font-weight="700" fill="#0f172a">${varLabel}</text>`);
  if (hasDerivativeRow) {
    svgParts.push(`<text x="${leftLabelWidth / 2}" y="${rowXHeight + rowYPrimeHeight / 2 + 8}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="24" font-style="italic" font-weight="700" fill="#0f172a">${primeLabel}</text>`);
  }
  if (hasFunctionRow) {
    svgParts.push(`<text x="${leftLabelWidth / 2}" y="${rowXHeight + rowYPrimeHeight + rowYHeight / 2 + 8}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="24" font-style="italic" font-weight="700" fill="#0f172a">${funcLabel}</text>`);
  }

  // 4. HÀNG X: CÁC ĐIỂM MỐC
  points.forEach((pt, idx) => {
    const xPos = getPointX(idx);
    svgParts.push(`<text x="${xPos}" y="${rowXHeight / 2 + 8}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="22" font-weight="500" fill="#0f172a">${cleanMathText(pt.x)}</text>`);
  });

  // 5. MIỀN NGOÀI TẬP XÁC ĐỊNH (GẠCH CHÉO // XUYÊN SUỐT)
  intervals.forEach((inter, idx) => {
    if (!inter.isExcludedDomain) return;
    const xLeft = getPointX(idx);
    const xRight = getPointX(idx + 1);
    svgParts.push(`<rect x="${xLeft}" y="${rowXHeight}" width="${xRight - xLeft}" height="${rowYPrimeHeight + rowYHeight}" fill="url(#bbt-hatch-pattern)" stroke="#64748b" stroke-width="0.5" />`);
  });

  // 6. HÀNG Y': DẤU (+, -) MÀU ĐEN CHUẨN SGK
  intervals.forEach((inter, idx) => {
    if (inter.isExcludedDomain || !inter.sign) return;
    const midX = (getPointX(idx) + getPointX(idx + 1)) / 2;
    svgParts.push(`<text x="${midX}" y="${rowXHeight + rowYPrimeHeight / 2 + 9}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="26" font-weight="700" fill="#0f172a">${inter.sign}</text>`);
  });

  // 7. HÀNG Y': ĐIỂM 0 HOẶC VẠCH || TIỆM CẬN (MÀU ĐEN CHUẨN SGK)
  points.forEach((pt, idx) => {
    const xPos = getPointX(idx);

    if (pt.isAsymptote) {
      // Tiệm cận đứng: 2 vạch song song kéo dài từ hàng y' xuống tận đáy hàng y, màu đen chuẩn SGK
      svgParts.push(`<line x1="${xPos - 2.6}" y1="${rowXHeight}" x2="${xPos - 2.6}" y2="${totalHeight - 0.85}" stroke="#0f172a" stroke-width="1.45" />`);
      svgParts.push(`<line x1="${xPos + 2.6}" y1="${rowXHeight}" x2="${xPos + 2.6}" y2="${totalHeight - 0.85}" stroke="#0f172a" stroke-width="1.45" />`);
    } else if (pt.isDerivativeUndefinedOnly) {
      // Chỉ y' không xác định -> vạch || chỉ ở hàng y'
      svgParts.push(`<line x1="${xPos - 2.6}" y1="${rowXHeight}" x2="${xPos - 2.6}" y2="${rowXHeight + rowYPrimeHeight}" stroke="#0f172a" stroke-width="1.45" />`);
      svgParts.push(`<line x1="${xPos + 2.6}" y1="${rowXHeight}" x2="${xPos + 2.6}" y2="${rowXHeight + rowYPrimeHeight}" stroke="#0f172a" stroke-width="1.45" />`);
    } else if (pt.yPrime === '0') {
      svgParts.push(`<text x="${xPos}" y="${rowXHeight + rowYPrimeHeight / 2 + 8}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="22" font-weight="500" fill="#0f172a">0</text>`);
    }
  });

  // 8. HÀNG Y: ĐỒNG BỘ HÓA 100% VỊ TRÍ NHÃN & ĐẦU MÚT MŨI TÊN CHUẨN SGK (KHÔNG BAO GIỜ LỆCH MŨI TÊN KHỎI GIÁ TRỊ)
  if (hasFunctionRow) {
    const getIntervalDir = (idx: number): 'increasing' | 'decreasing' | null => {
      const inter = intervals[idx];
      if (!inter || inter.isExcludedDomain) return null;
      const sign = inter.sign?.trim();
      const trend = inter.trend;
      if (sign === '-' || trend === 'decreasing' || /searrow|\\searrow|↘|downarrow|\\downarrow/i.test(String(sign || ''))) {
        return 'decreasing';
      }
      if (sign === '+' || trend === 'increasing' || /nearrow|\\nearrow|↗|uparrow|\\uparrow/i.test(String(sign || ''))) {
        return 'increasing';
      }
      return null;
    };

    // Chuẩn hóa trước vị trí yPosition / yLeftPosition / yRightPosition cho từng mốc để mũi tên và nhãn KHỚP TUYỆT ĐỐI
    const resolvedPointLayout = points.map((pt, idx) => {
      const leftDir = idx > 0 ? getIntervalDir(idx - 1) : null;
      const rightDir = idx < numPoints - 1 ? getIntervalDir(idx) : null;

      if (pt.isAsymptote) {
        let leftVal = pt.yLeftVal ? cleanMathText(pt.yLeftVal) : '';
        let rightVal = pt.yRightVal ? cleanMathText(pt.yRightVal) : '';

        // Phòng thủ: nếu chuỗi vẫn còn chứa vạch đôi chưa tách (\parallel, \vert \vert, ||...) thì tách triệt để
        const rawCombined = `${pt.yLeftVal || ''} ${pt.yVal || ''} ${pt.yRightVal || ''}`;
        if (
          (pt.yLeftVal && BBT_DOUBLE_BAR_SPLIT_RE.test(pt.yLeftVal)) ||
          (pt.yRightVal && BBT_DOUBLE_BAR_SPLIT_RE.test(pt.yRightVal))
        ) {
          BBT_DOUBLE_BAR_SPLIT_RE.lastIndex = 0;
          const baseStr = pt.yLeftVal || pt.yRightVal || rawCombined;
          const splitPieces = baseStr
            .split(BBT_DOUBLE_BAR_SPLIT_RE)
            .map((s) => cleanMathText(s))
            .filter((s) => s && s !== '__DBLBAR__');
          if (splitPieces.length >= 2) {
            leftVal = splitPieces[0];
            rightVal = splitPieces[splitPieces.length - 1];
          }
        }
        BBT_DOUBLE_BAR_SPLIT_RE.lastIndex = 0;

        if (!leftVal || leftVal === '__DBLBAR__') {
          leftVal = leftDir === 'decreasing' ? '-∞' : leftDir === 'increasing' ? '+∞' : '-∞';
        }
        if (!rightVal || rightVal === '__DBLBAR__') {
          rightVal = rightDir === 'decreasing' ? '+∞' : rightDir === 'increasing' ? '-∞' : '+∞';
        }

        // Vị trí 100% đồng bộ chiều biến thiên SGK:
        // Khoảng trái giảm (↘) -> kết thúc ở ĐÁY (bottom); khoảng trái tăng (↗) -> kết thúc ở ĐỈNH (top)
        // Khoảng phải giảm (↘) -> xuất phát từ ĐỈNH (top); khoảng phải tăng (↗) -> xuất phát từ ĐÁY (bottom)
        const leftPos: 'top' | 'bottom' | 'middle' =
          leftDir === 'decreasing'
            ? 'bottom'
            : leftDir === 'increasing'
              ? 'top'
              : leftVal.includes('-∞')
                ? 'bottom'
                : pt.yLeftPosition || 'top';

        const rightPos: 'top' | 'bottom' | 'middle' =
          rightDir === 'decreasing'
            ? 'top'
            : rightDir === 'increasing'
              ? 'bottom'
              : rightVal.includes('+∞')
                ? 'top'
                : pt.yRightPosition || 'bottom';

        return {
          isAsymptote: true,
          yVal: '',
          yPos: 'middle' as 'top' | 'bottom' | 'middle',
          yLeftVal: leftVal,
          yLeftPos: leftPos,
          yRightVal: rightVal,
          yRightPos: rightPos,
        };
      }

      const cleanY = pt.yVal ? cleanMathText(pt.yVal) : '';
      let pos: 'top' | 'bottom' | 'middle' = pt.yPosition || 'middle';
      if (leftDir && rightDir) {
        if (leftDir === 'increasing' && rightDir === 'decreasing') pos = 'top';
        else if (leftDir === 'decreasing' && rightDir === 'increasing') pos = 'bottom';
        else pos = 'middle'; // Điểm uốn / không đổi dấu (- 0 - hoặc + 0 +)
      } else if (idx === 0 && rightDir) {
        pos = rightDir === 'decreasing' ? 'top' : 'bottom';
      } else if (idx === numPoints - 1 && leftDir) {
        pos = leftDir === 'decreasing' ? 'bottom' : 'top';
      } else if (cleanY.includes('-∞')) {
        pos = 'bottom';
      } else if (cleanY.includes('+∞')) {
        pos = 'top';
      }

      return {
        isAsymptote: false,
        yVal: cleanY,
        yPos: pos,
        yLeftVal: '',
        yLeftPos: 'top' as 'top' | 'bottom' | 'middle',
        yRightVal: '',
        yRightPos: 'bottom' as 'top' | 'bottom' | 'middle',
      };
    });

    // Vẽ mũi tên biến thiên bám khít 100% tọa độ nhãn đã đồng bộ
    for (let i = 0; i < numPoints - 1; i++) {
      const p1 = resolvedPointLayout[i];
      const p2 = resolvedPointLayout[i + 1];
      const inter = intervals[i];

      if (inter?.isExcludedDomain) continue;

      const startX = getPointX(i);
      const endX = getPointX(i + 1);
      const dir = getIntervalDir(i);

      let pos1 = p1.isAsymptote ? p1.yRightPos : p1.yPos;
      let pos2 = p2.isAsymptote ? p2.yLeftPos : p2.yPos;

      if (dir === 'decreasing' && pos1 === pos2) {
        pos1 = 'top';
        pos2 = 'bottom';
      } else if (dir === 'increasing' && pos1 === pos2) {
        pos1 = 'bottom';
        pos2 = 'top';
      } else if (!dir && pos1 === pos2) {
        const val1 = parseFloat(p1.yVal.replace('+', ''));
        const val2 = parseFloat(p2.yVal.replace('+', ''));
        if (!isNaN(val1) && !isNaN(val2)) {
          if (val1 > val2) {
            pos1 = 'top';
            pos2 = 'bottom';
          } else if (val1 < val2) {
            pos1 = 'bottom';
            pos2 = 'top';
          }
        }
      }

      const y1 = getYPosValue(pos1) - 6;
      const y2 = getYPosValue(pos2) - 6;

      let x1 = startX;
      if (p1.isAsymptote) {
        const rightW = getTextWidthEstimate(p1.yRightVal);
        x1 = startX + 9 + rightW + 9;
      } else if (p1.yVal) {
        const w = getTextWidthEstimate(p1.yVal);
        x1 = startX + w / 2 + 10;
      } else {
        x1 = startX + 12;
      }

      let x2 = endX;
      if (p2.isAsymptote) {
        const leftW = getTextWidthEstimate(p2.yLeftVal);
        x2 = endX - 9 - leftW - 9;
      } else if (p2.yVal) {
        const w = getTextWidthEstimate(p2.yVal);
        x2 = endX - w / 2 - 10;
      } else {
        x2 = endX - 12;
      }

      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);

      if (dist > 14) {
        const sx = x1.toFixed(1);
        const sy = (y1 + (dy < 0 ? -1 : dy > 0 ? 1 : 0)).toFixed(1);
        const ex = x2.toFixed(1);
        const ey = (y2 + (dy < 0 ? 1 : dy > 0 ? -1 : 0)).toFixed(1);

        svgParts.push(`<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="#0f172a" stroke-width="1.75" marker-end="url(#bbt-arrow-marker)" stroke-linecap="round" />`);
      }
    }

    // 9. HÀNG Y: CÁC GIÁ TRỊ ĐẦU MÚT MŨI TÊN (KHỚP TUYỆT ĐỐI VỚI ĐẦU & ĐUÔI MŨI TÊN)
    resolvedPointLayout.forEach((pt, idx) => {
      const xPos = getPointX(idx);

      if (pt.isAsymptote) {
        const yLeft = getYPosValue(pt.yLeftPos);
        const yRight = getYPosValue(pt.yRightPos);

        if (pt.yLeftVal) {
          svgParts.push(`<text x="${xPos - 9}" y="${yLeft}" text-anchor="end" font-family="'Times New Roman', Times, serif" font-size="22" font-weight="500" fill="#0f172a">${pt.yLeftVal}</text>`);
        }
        if (pt.yRightVal) {
          svgParts.push(`<text x="${xPos + 9}" y="${yRight}" text-anchor="start" font-family="'Times New Roman', Times, serif" font-size="22" font-weight="500" fill="#0f172a">${pt.yRightVal}</text>`);
        }
      } else if (pt.yVal) {
        const yCoord = getYPosValue(pt.yPos);
        svgParts.push(`<text x="${xPos}" y="${yCoord}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="22" font-weight="500" fill="#0f172a">${pt.yVal}</text>`);
      }
    });
  }

  return `<svg width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}" xmlns="http://www.w3.org/2000/svg" class="bbt-svg max-w-full h-auto mx-auto my-3 drop-shadow-sm bg-white rounded-md">
    ${svgParts.join('\n    ')}
  </svg>`;
}

/**
 * Tự động phục hồi và ngắt dòng chuẩn cho Bảng biến thiên (BBT) dạng Markdown table
 * nếu bị dính liền trên 1 dòng hoặc dính vào câu văn dẫn xuất của đề thi,
 * hoặc bị vỡ dòng khi sao chép từ trình duyệt (multiline cells, MathML/KaTeX artifacts)
 */
export function unflattenMarkdownTables(text: string): string {
  if (!text || (!text.includes('|') && !text.includes('\\n'))) return text;

  // Protect and convert LaTeX arrow commands before replacing any escaped newlines!
  let s = text
    .replace(/\\+(?:ne|e)?arrow/gi, '↗')
    .replace(/\\+(?:se)?arrow/gi, '↘')
    .replace(/\\+(?:up)?arrow/gi, '↑')
    .replace(/\\+(?:down)?arrow/gi, '↓')
    .replace(/\\r\\n(?![a-zA-Z])/g, '\n')
    .replace(/\\n(?![a-zA-Z])/g, '\n')
    .replace(/[’`´′]/g, "'")
    .replace(/\\prime/g, "'")
    .replace(/[−–—]/g, '-');

  // Helper: split any general flattened Markdown table on a single line (or prose + table on same line)
  // e.g.: "- Thời gian tập thể dục: | Nhóm | [0; 20) | [20; 40) | | :--- | :---: | :---: | | Tần số | 5 | 10 | Tính TB..."
  const splitFlattenedGeneralTableLine = (line: string): string => {
    const sepRegex = /\|[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|/;
    const sepMatch = line.match(sepRegex);
    if (!sepMatch || sepMatch.index === undefined) return line;

    const sepStart = sepMatch.index;
    const sepStr = sepMatch[0].trim();
    const sepEnd = sepStart + sepMatch[0].length;
    const beforeSep = line.slice(0, sepStart).trim();
    const afterSep = line.slice(sepEnd).trim();

    // If both beforeSep and afterSep are empty, this is just a standalone separator line
    if (!beforeSep && !afterSep) return line;

    const numCols = sepStr.replace(/^\||\|$/g, '').split('|').length;
    if (numCols < 2) return line;

    // Extract leading prose before the header row (if beforeSep has text before its first `|`)
    let leadingProse = '';
    let headerRow = '';
    if (beforeSep) {
      const firstPipeIdx = beforeSep.indexOf('|');
      if (firstPipeIdx > 0) {
        leadingProse = beforeSep.slice(0, firstPipeIdx).trim();
        headerRow = beforeSep.slice(firstPipeIdx).trim();
      } else if (firstPipeIdx === 0) {
        headerRow = beforeSep;
      } else {
        leadingProse = beforeSep;
      }
    }

    // Parse afterSep into rows of `numCols` cells if multiple rows are jammed on the same line
    const bodyRows: string[] = [];
    let trailingProse = '';
    if (afterSep) {
      // Split pipes carefully while respecting $...$ math expressions (e.g. $|x|$)
      const pipePositions: number[] = [];
      let inMath = false;
      for (let i = 0; i < afterSep.length; i++) {
        if (afterSep[i] === '$' && (i === 0 || afterSep[i - 1] !== '\\')) {
          inMath = !inMath;
        } else if (afterSep[i] === '|' && !inMath) {
          pipePositions.push(i);
        }
      }

      if (pipePositions.length >= numCols + 1) {
        // Walk segments starting from first pipe; each row needs numCols cells (numCols + 1 pipes)
        let cursor = pipePositions[0];
        let rowBuf: string[] = [];
        let pIdx = 0;
        while (pIdx < pipePositions.length - 1) {
          const pStart = pipePositions[pIdx];
          const pNext = pipePositions[pIdx + 1];
          const between = afterSep.slice(pStart + 1, pNext);

          // If we already completed a row and `between` is purely whitespace between closing `|` and next row opening `|`
          if (rowBuf.length === numCols && /^\s*$/.test(between)) {
            bodyRows.push(`| ${rowBuf.join(' | ')} |`);
            rowBuf = [];
            pIdx++;
            cursor = pipePositions[pIdx];
            continue;
          }

          rowBuf.push(between.trim());
          pIdx++;
          cursor = pNext;

          if (rowBuf.length === numCols) {
            bodyRows.push(`| ${rowBuf.join(' | ')} |`);
            rowBuf = [];
            // Peek if next segment is whitespace before next row's opening `|`
            if (pIdx < pipePositions.length - 1) {
              const gap = afterSep.slice(pipePositions[pIdx] + 1, pipePositions[pIdx + 1]);
              if (/^\s*$/.test(gap)) {
                pIdx++;
                cursor = pipePositions[pIdx];
              }
            }
          }
        }
        if (rowBuf.length > 0) {
          bodyRows.push(`| ${rowBuf.join(' | ')} |`);
        }
        trailingProse = afterSep.slice(cursor + 1).trim();
      } else {
        // Fallback: split between adjacent closing & opening pipes `| |`
        const lastPipe = pipePositions.length > 0 ? pipePositions[pipePositions.length - 1] : afterSep.lastIndexOf('|');
        const tableChunk = lastPipe >= 0 ? afterSep.slice(0, lastPipe + 1).trim() : '';
        trailingProse = lastPipe >= 0 ? afterSep.slice(lastPipe + 1).trim() : afterSep;
        if (tableChunk) {
          const splitRows = tableChunk
            .replace(/\|[ \t]+\|/g, '|\n|')
            .split('\n')
            .map((r) => r.trim())
            .filter(Boolean);
          bodyRows.push(...splitRows);
        }
      }
    }

    const parts: string[] = [];
    if (leadingProse) parts.push(leadingProse, '');
    if (headerRow) parts.push(headerRow);
    parts.push(sepStr);
    if (bodyRows.length > 0) parts.push(...bodyRows);
    if (trailingProse) parts.push('', trailingProse);
    return parts.join('\n');
  };

  // Kiểm tra xem văn bản có chứa cấu trúc bảng Markdown hay không
  const hasGeneralSeparator = /\|[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|/.test(s);
  const isBbtTable =
    /(?:^|\n)[ \t]*\|[ \t]*\$?[xt]\$?[ \t]*\|/i.test(s) ||
    /\|\s*(?:y['’′]|f['’′]|f\([a-z]\))\s*\|/i.test(s);

  if (!hasGeneralSeparator && !isBbtTable) {
    return s;
  }

  const sepLineRegex = /^[ \t]*\|?[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|?[ \t]*$/;

  const countUnescapedOutsideMathPipes = (line: string): number => {
    let count = 0;
    let inMath = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '$' && (i === 0 || line[i - 1] !== '\\')) {
        inMath = !inMath;
      } else if (line[i] === '|' && !inMath && (i === 0 || line[i - 1] !== '\\')) {
        count++;
      }
    }
    return count;
  };

  const isPipeTableRow = (line: string): boolean => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (sepLineRegex.test(trimmed)) return true;
    return trimmed.startsWith('|') && countUnescapedOutsideMathPipes(trimmed) >= 2;
  };

  const normalizePipeTableRow = (line: string): string => {
    let trimmed = line.trim();
    if (!trimmed) return '';
    if (!trimmed.startsWith('|')) trimmed = `| ${trimmed}`;
    if (!trimmed.endsWith('|')) trimmed = `${trimmed} |`;
    // Remove spurious quotes around numeric short-answer cells inside tables (e.g. | '200' | '31,7' | -> | 200 | 31,7 |)
    trimmed = trimmed.replace(/(?<=\|[ \t]*)'(-?\d+(?:[.,]\d+)?)'(?=[ \t]*\|)/g, '$1');
    return trimmed;
  };

  // First pass for general flattened Markdown tables (and prose stuck immediately before table header `| ... |`)
  if (hasGeneralSeparator) {
    const rawLines = s.split('\n');
    const fixedLines: string[] = [];

    for (let i = 0; i < rawLines.length; i++) {
      const cur = rawLines[i];
      // Case A: Single line containing separator + header/body rows jammed together
      if (/\|[ \t]*:?-{2,}:?[ \t]*(?:\|[ \t]*:?-{2,}:?[ \t]*)+\|/.test(cur) && !sepLineRegex.test(cur)) {
        fixedLines.push(splitFlattenedGeneralTableLine(cur));
        continue;
      }
      // Case B: Line i has prose followed by table header `... như sau: | Nhóm | ... |`, and line i+1 is the separator row
      if (
        i + 1 < rawLines.length &&
        sepLineRegex.test(rawLines[i + 1]) &&
        !/^[ \t]*\|/.test(cur) &&
        /\|[^|\n]+\|/.test(cur)
      ) {
        const firstPipe = cur.indexOf('|');
        const prose = cur.slice(0, firstPipe).trim();
        const headerPart = cur.slice(firstPipe).trim();
        if (prose) {
          fixedLines.push(prose, '');
        }
        fixedLines.push(normalizePipeTableRow(headerPart));
        continue;
      }
      // Case C: Final table row has trailing prose stuck on the same line (e.g. `| 5 | 10 | Tính trung bình...`)
      if (
        /^[ \t]*\|(?:[^|\n]+\|)+[ \t]+[A-Za-zÀ-ỹĐđ#*][^|\n]*$/.test(cur)
      ) {
        const m = cur.match(/^([ \t]*\|(?:[^|\n]+\|)+)[ \t]+([A-Za-zÀ-ỹĐđ#*][^|\n]*)$/);
        if (m) {
          fixedLines.push(normalizePipeTableRow(m[1]), '', m[2].trim());
          continue;
        }
      }
      fixedLines.push(cur);
    }
    s = fixedLines.join('\n');
  }

  // If this is NOT a BBT (no x / y' rows), clean up spacing around general Markdown tables and return early!
  if (!isBbtTable) {
    // Remove accidental blank lines between header pipe row and separator row
    const rawLines = s.split('\n');
    const compactLines: string[] = [];
    for (let i = 0; i < rawLines.length; i++) {
      const cur = rawLines[i];
      if (
        cur.trim() === '' &&
        compactLines.length > 0 &&
        isPipeTableRow(compactLines[compactLines.length - 1]) &&
        i + 1 < rawLines.length &&
        isPipeTableRow(rawLines[i + 1])
      ) {
        continue;
      }
      compactLines.push(cur);
    }

    // Ensure a blank line before/after any Markdown table block and normalize every row to start/end with '|'
    const out: string[] = [];
    for (let i = 0; i < compactLines.length; i++) {
      const prev = out.length > 0 ? out[out.length - 1] : '';
      let cur = compactLines[i];
      const curIsTable = isPipeTableRow(cur);
      const prevIsTable = isPipeTableRow(prev);
      if (curIsTable) {
        cur = normalizePipeTableRow(cur);
      }
      if (curIsTable && prev.trim() !== '' && !prevIsTable) {
        out.push('');
      } else if (!curIsTable && cur.trim() !== '' && prevIsTable) {
        out.push('');
      }
      out.push(cur);
    }
    return out.join('\n').replace(/(\|[^\n]+\|)[ \t]*\n\s*\n[ \t]*(\|)/g, '$1\n$2');
  }

  // 1. Tách văn bản đứng trước bảng nếu dính liền vào | x |:
  s = s.replace(/([^\n|])[ \t]*(\|(?:\s*\$?[xt]\$?|\s*[xt]\s*)\s*\|(?=[^\n|]+\|))/gi, '$1\n\n$2');

  // 2. Tách giữa hàng đầu (x) và hàng phân cách |---| nếu bị dính liền trên 1 dòng với || hoặc |:
  s = s.replace(/(\|[ \t]*)(?:\|\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?)/g, '$1\n|---|---|---|---|---|---|---|');
  s = s.replace(/(\|)[ \t]*(\|[:\- \t]*-{2,}[:\- \t]*\|)/g, '$1\n$2');

  // 3. Tách trước hàng y' / f'(x) nếu cùng 1 dòng với hàng phân cách:
  s = s.replace(/(\|[:\- \t]*-{2,}[:\- \t]*\|)[ \t]*(?:\|{0,3}[ \t]*)(\$?(?:y['’′]|f['’′]\(x\)|f['’′]|y\^\\prime)\$?)[ \t]*\|{1,3}/gi, '$1\n| $2 | ');

  // 4. Chuẩn hóa dòng bắt đầu bằng x hoặc y' mà thiếu dấu | ở đầu:
  s = s.replace(/(^|\n)[ \t]*(\$?[xt]\$?)[ \t]*\|/gi, '$1| $2 |');
  s = s.replace(/(^|\n)[ \t]*\|{0,3}[ \t]*(\$?(?:y['’′]|f['’′]\(x\)|f['’′]|y\^\\prime)\$?)[ \t]*\|{1,3}/gi, '$1| $2 | ');

  // 5. Tách trước hàng y / f(x) nếu cùng 1 dòng với hàng y':
  s = s.replace(/(\|[ \t]*)[ \t]*(?:\|{1,4}[ \t]*)(\$?(?:y(?![’'′\^])|f\(x\)|g\(x\))\$?)[ \t]*\|{1,3}/gi, '$1\n| $2 | ');
  s = s.replace(/(^|\n)[ \t]*\|{0,3}[ \t]*(\$?(?:y(?![’'′\^])|f\(x\)|g\(x\))\$?)[ \t]*\|{1,3}/gi, '$1| $2 | ');

  // 6. Tách văn bản sau bảng nếu bị dính liền với hàng cuối (chỉ tách phần text bên ngoài bảng sau dấu pipe cuối cùng):
  s = s.replace(/(^[ \t]*\|(?:[^|\n]+\|)+)[ \t]+([A-Za-zÀ-ỹĐđ#*][^|\n]*)$/gm, '$1\n\n$2');

  // 7. Xử lý qua bộ collapseMultilineTableLines để chuẩn hóa từng dòng
  if (s.includes('|')) {
    const lines = s.split('\n');
    const resultLines: string[] = [];
    let inTable = false;
    let tableBuffer: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const isTableRow = (line.startsWith('|') && (line.match(/\|/g) || []).length >= 2) ||
                         /\|[ \t]*:?-{2,}:?[ \t]*\|/.test(line) ||
                         /^(?:\$?[xt]\$?|\$?(?:y['’′]|y|f['’′]?\([a-z]\))\$?)\s*\|/.test(line);

      if (isTableRow) {
        inTable = true;
        tableBuffer.push(line);
      } else if (inTable && (!line.includes('|') || line === '' || /^(?:Câu|Bài|Giá trị|Đáp án|Mệnh đề|Tính|Tìm|Cho|Biết|Hỏi|Xét|Gọi|##|\d+[\.\)]|[A-Da-d][\.\)])/i.test(line))) {
        resultLines.push(collapseMultilineTableLines(tableBuffer));
        resultLines.push(lines[i]);
        tableBuffer = [];
        inTable = false;
      } else if (inTable) {
        tableBuffer.push(line);
      } else {
        resultLines.push(lines[i]);
      }
    }
    if (tableBuffer.length > 0) {
      resultLines.push(collapseMultilineTableLines(tableBuffer));
    }
    s = resultLines.join('\n');
  }

  // Đảm bảo không còn dòng trắng giữa các hàng bảng
  s = s.replace(/(\|[^\n]+\|)[ \t]*\n\s*\n[ \t]*(\|)/g, '$1\n$2');

  return s;
}

/**
 * Chuyển đổi bảng Markdown thông thường (bảng tần số ghép nhóm, bảng số liệu, bảng giá trị...)
 * sang HTML <table> chuẩn kẻ khung để xuất file Word (.docx) sắc nét, giữ nguyên công thức $...$.
 */
export function convertMarkdownTableToHtmlTable(tableMarkdown: string): string | null {
  if (!tableMarkdown || !tableMarkdown.includes('|')) return null;

  const lines = unflattenMarkdownTables(tableMarkdown)
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l.includes('|'));

  if (lines.length < 2) return null;

  const splitRowCells = (line: string): string[] => {
    let trimmed = line.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
    if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1);

    const cells: string[] = [];
    let current = '';
    let inMath = false;
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (ch === '$' && (i === 0 || trimmed[i - 1] !== '\\')) {
        inMath = !inMath;
        current += ch;
      } else if (ch === '|' && !inMath && (i === 0 || trimmed[i - 1] !== '\\')) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const isSeparatorCell = (cell: string) => /^:?-{2,}:?$/.test(cell.replace(/\s+/g, ''));

  const parsedRows: { cells: string[]; isSeparator: boolean }[] = lines.map((line) => {
    const cells = splitRowCells(line);
    const isSep = cells.length >= 2 && cells.every((c) => c === '' || isSeparatorCell(c));
    return { cells, isSeparator: isSep };
  });

  const sepIdx = parsedRows.findIndex((r) => r.isSeparator);
  const dataRows = parsedRows.filter((r) => !r.isSeparator);
  if (dataRows.length < 2) return null;

  const maxCols = Math.max(...dataRows.map((r) => r.cells.length));
  if (maxCols < 2) return null;

  const alignments: Array<'left' | 'center' | 'right'> = Array.from({ length: maxCols }, (_, colIdx) => {
    if (sepIdx >= 0) {
      const sepCell = (parsedRows[sepIdx].cells[colIdx] || '').replace(/\s+/g, '');
      if (sepCell.startsWith(':') && sepCell.endsWith(':')) return 'center';
      if (sepCell.endsWith(':')) return 'right';
      if (sepCell.startsWith(':')) return 'left';
    }
    return 'center';
  });

  const formatCellHtml = (cell: string): string => {
    // Preserve $...$ math verbatim; format simple markdown bold/italic outside math
    return cell
      .replace(/\\\|/g, '|')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  };

  const hasHeader = sepIdx === 1 || dataRows.length >= 2;
  const headerCells = hasHeader ? dataRows[0].cells : [];
  const bodyRows = hasHeader ? dataRows.slice(1) : dataRows;

  let html =
    `<table style="border-collapse:collapse; margin:6px auto; min-width:65%; max-width:100%; font-family:'Times New Roman',serif; font-size:11.5pt; border:1px solid #000;">`;

  if (hasHeader && headerCells.length > 0) {
    html += '<thead><tr>';
    for (let c = 0; c < maxCols; c++) {
      const val = formatCellHtml(headerCells[c] ?? '');
      const align = alignments[c] || 'center';
      html += `<th style="border:1px solid #000; padding:4px 8px; text-align:${align}; vertical-align:middle; font-weight:bold; background:#f8fafc;">${val}</th>`;
    }
    html += '</tr></thead>';
  }

  html += '<tbody>';
  for (const row of bodyRows) {
    html += '<tr>';
    for (let c = 0; c < maxCols; c++) {
      const val = formatCellHtml(row.cells[c] ?? '');
      const align = alignments[c] || 'center';
      const firstColStyle = c === 0 && !/^\s*[\d\[\(]/.test(row.cells[c] || '') ? ' font-weight:bold;' : '';
      html += `<td style="border:1px solid #000; padding:4px 8px; text-align:${align}; vertical-align:middle;${firstColStyle}">${val}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';

  return html;
}

function collapseMultilineTableLines(tblLines: string[]): string {
  const ensureRowPipes = (r: string) => {
    let trimmed = r.trim();
    if (!trimmed) return '';
    if (!trimmed.startsWith('|')) trimmed = '| ' + trimmed;
    if (!trimmed.endsWith('|')) trimmed = trimmed + ' |';
    return trimmed;
  };

  // Nếu tblLines đã là các hàng riêng biệt:
  if (tblLines.length >= 2) {
    const cleanLines = tblLines.map(ensureRowPipes).filter(Boolean);
    const hasHeaderOrSeparator = cleanLines.some(
      (l) => /\|[ \t]*\$?[xt]\$?[ \t]*\|/i.test(l) || /\|[ \t]*:?-{2,}:?[ \t]*\|/.test(l)
    );
    if (hasHeaderOrSeparator) {
      return cleanLines.join('\n');
    }
  }

  const joined = tblLines.join(' ');
  const sepMatch = joined.match(/\|\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|/);
  if (!sepMatch) {
    return tblLines.map(ensureRowPipes).filter(Boolean).join('\n');
  }

  const sepIdx = sepMatch.index || 0;
  const beforeSep = joined.substring(0, sepIdx).trim();
  const sepStr = sepMatch[0].trim();
  const afterSep = joined.substring(sepIdx + sepMatch[0].length).trim();

  // Tìm vị trí phân cách giữa hàng đạo hàm (y') và hàng hàm số (y)
  const row4Match = afterSep.match(/(?:\|{1,4}\s*|\s+)(?:\$?(?:y(?![’'′\^])|f\s*\([a-z]\))\$?)\s*\|/i);
  let row2 = afterSep;
  let row3 = '';
  if (row4Match && row4Match.index !== undefined) {
    row2 = afterSep.substring(0, row4Match.index).trim();
    row3 = afterSep.substring(row4Match.index).replace(/^[| \t]+/, '').trim();
  }

  // Tách văn bản câu hỏi dính vào cuối row3 nếu có
  let trailingText = '';
  if (row3) {
    const textMatch = row3.match(/^(.*?\|)[ \t]*([A-Za-zÀ-ỹĐđ#*].*)$/);
    if (textMatch) {
      row3 = textMatch[1].trim();
      trailingText = textMatch[2].trim();
    }
  }

  const cleanRowCells = (r: string) => {
    let clean = r.trim().replace(/^\|+/, '').replace(/\|+$/, '');
    clean = clean.replace(/\|{2,}/g, '| __DBLBAR__ |');
    return clean.split('|').map(cell => cleanMathText(cell)).join(' | ');
  };

  const rows = [
    ensureRowPipes(cleanRowCells(beforeSep)),
    ensureRowPipes(sepStr),
    ensureRowPipes(cleanRowCells(row2))
  ];
  if (row3) {
    rows.push(ensureRowPipes(cleanRowCells(row3)));
  }

  const tableResult = rows.filter(Boolean).join('\n');
  return trailingText ? `${tableResult}\n\n${trailingText}` : tableResult;
}

/**
 * Trích xuất và phân tích một Markdown Table thành cấu trúc BBTData
 * Hỗ trợ các định dạng Markdown BBT phong phú do AI sinh ra (hàm phân thức, đa thức, bậc 2, bậc 3, bậc 4, tiệm cận đứng...)
 */
export function parseMarkdownBbtTable(tableMarkdown: string): BBTData | null {
  try {
    const normalizedMarkdown = unflattenMarkdownTables(tableMarkdown);
    const lines = normalizedMarkdown
      .trim()
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.startsWith('|') && l.endsWith('|') && !l.includes('---'));

    if (lines.length < 2 || lines.length > 5) return null;

    // Giữ nguyên cấu trúc cột (kể cả ô trống `| |`) để căn chính xác cột mốc x với y' và y
    const splitPreserveCols = (line: string): string[] => {
      let cleanLine = line.trim().replace(/^\|/, '').replace(/\|$/, '');
      // Chỉ biến `||` thành `__DBLBAR__` nếu nó nằm trong nội dung có ký tự (VD: `| || |` hoặc `-∞ || +∞`),
      // KHÔNG nuốt ô trống giữa hai dấu phân cách cột khi bảng viết sát `||`
      cleanLine = cleanLine.replace(/(\|)[ \t]*(\|\|)[ \t]*(?=\|)/g, '$1 __DBLBAR__ ');
      return cleanLine.split(/(?<!\\)\|/).map(cell => cell.trim());
    };

    const rawRowCells = lines.map(splitPreserveCols);

    const rowCells = lines.map(line => {
      let cleanLine = line.trim().replace(/^\|+/, '').replace(/\|+$/, '');
      cleanLine = cleanLine.replace(/\|{2,}/g, '| __DBLBAR__ |').replace(/\|{2,}/g, '|');
      return cleanLine
        .split(/(?<!\\)\|/)
        .map(cell => cell.trim())
        .filter(Boolean);
    });

    if (rowCells.some(r => r.length === 0)) return null;

    // Kiểm tra hàng 1: bắt đầu bằng x hoặc t
    const rawRow1Header = cleanMathText(rowCells[0][0]).replace(/[\$\s]/g, '');
    const row1Header = rawRow1Header.toLowerCase();
    const isRow1X = row1Header === 'x' || row1Header === 't' || row1Header === 'u' || row1Header === 'xx' || (row1Header === '' && rowCells[0].length >= 3);
    if (!isRow1X) return null;

    // Kiểm tra hàng 2: bắt buộc phải là đạo hàm (y', f'(x), g'(x), V'(x), S'(x)...) hoặc hàm số (y, f(x), g(x)...)
    // Tuyệt đối từ chối bảng phân bố xác suất (P, P(X=x_i), p_i), bảng tần số/thống kê (n, tần số, tần suất...)
    const rawRow2Header = cleanMathText(rowCells[1][0]).replace(/[\$\s]/g, '');
    const row2Header = rawRow2Header.toLowerCase();
    if (/^(?:p|p\(.*\)|p_.*|xácsuất|tầnsố|tầnsuất|số.*|nhóm|giátrị|cỡmẫu|trungbình|phươngsai|độlệch)$/i.test(row2Header)) {
      return null;
    }
    const hasDerivative =
      /^[a-z](?:'|′)(?:\([a-z]\))?$/.test(row2Header) ||
      row2Header.includes("y'") ||
      row2Header.includes("f'") ||
      row2Header.includes("g'") ||
      row2Header.includes("h'") ||
      row2Header.includes("s'") ||
      row2Header.includes("v'") ||
      row2Header.includes("y′") ||
      row2Header.includes("f′") ||
      row2Header.includes("g′");
    const isFunctionRow2 = /^(?:y|f\(x\)|g\(x\)|h\(x\)|s\(t\)|v\(t\)|v\(x\)|s\(x\)|y=f\(x\)|f\(t\))$/.test(row2Header);
    if (!hasDerivative && !isFunctionRow2) {
      return null;
    }

    const rawRow3Header = rowCells.length >= 3 ? cleanMathText(rowCells[2][0]).replace(/[\$\s]/g, '') : '';
    const resolvedVarLabel = rawRow1Header === 'xx' || !rawRow1Header ? 'x' : rawRow1Header;
    const resolvedDerivLabel = hasDerivative ? (rawRow2Header || "y'") : undefined;
    const resolvedFuncLabel = hasDerivative
      ? (rawRow3Header || (rawRow2Header.includes('(') ? rawRow2Header.replace(/['′]/g, '') : 'y'))
      : (rawRow2Header || 'y');

    let xCells = rowCells[0].slice(1);
    let yPrimeCells: string[] = [];
    let yCells: string[] = [];

    let rawXCells = rawRowCells[0].slice(1);
    let rawYPrimeCells: string[] = [];
    let rawYCells: string[] = [];

    if (hasDerivative && rowCells.length >= 3) {
      yPrimeCells = rowCells[1].slice(1);
      yCells = rowCells[2].slice(1);
      rawYPrimeCells = rawRowCells[1].slice(1);
      rawYCells = rawRowCells[2].slice(1);
    } else if (hasDerivative && rowCells.length === 2) {
      // 2-row table: Bảng xét dấu đạo hàm (x và f'(x))
      yPrimeCells = rowCells[1].slice(1);
      rawYPrimeCells = rawRowCells[1].slice(1);
      yCells = [];
      rawYCells = [];
    } else {
      // 2-row table: Toán 10 parabol, hàm số đồng biến/nghịch biến (x và y)
      yCells = rowCells[1].slice(1);
      rawYCells = rawRowCells[1].slice(1);
    }

    // 1. Lọc danh sách mốc x hợp lệ và lưu vị trí cột gốc (khi có ô trống căn cột)
    const xValues: string[] = [];
    const xRawColIndices: number[] = [];
    for (let c = 0; c < rawXCells.length; c++) {
      const val = cleanMathText(rawXCells[c]);
      if (val && val !== '' && val !== '__DBLBAR__') {
        xValues.push(val);
        xRawColIndices.push(c);
      }
    }
    if (xValues.length < 2) {
      xValues.length = 0;
      for (let c = 0; c < xCells.length; c++) {
        const val = cleanMathText(xCells[c]);
        if (val && val !== '' && val !== '__DBLBAR__') {
          xValues.push(val);
        }
      }
    }
    if (xValues.length < 2) return null;

    const isInfMilestone = (val: string) => {
      const c = cleanMathText(val);
      return c.includes('∞') || c.includes('infty');
    };

    const hasDoubleBarToken = (val?: string) => {
      if (!val) return false;
      const t = val.replace(/\$/g, '').trim();
      BBT_DOUBLE_BAR_SPLIT_RE.lastIndex = 0;
      const matched = BBT_DOUBLE_BAR_SPLIT_RE.test(t);
      BBT_DOUBLE_BAR_SPLIT_RE.lastIndex = 0;
      return matched || BBT_DOUBLE_BAR_EXACT_RE.test(t) || t === 'd' || t === 'D';
    };

    const isDoubleBarCell = (val?: string) => hasDoubleBarToken(val);

    // 2. Trích xuất dấu của y'
    const signs: Array<'+' | '-' | ''> = [];
    yPrimeCells.forEach(cell => {
      const s = cleanMathText(cell);
      if (s === '+' || s === '-') {
        signs.push(s);
      }
    });

    // Kiểm tra hàng y' căn theo đúng cột gốc (nếu hàng x và hàng y' có cùng độ dài cột)
    const hasAlignedRawCols =
      xRawColIndices.length === xValues.length &&
      rawYPrimeCells.length >= xRawColIndices[xRawColIndices.length - 1] + 1;

    // 3. Phân tích hàng y theo token mũi tên (Arrow-based parsing, hỗ trợ đầy đủ ↗, ↘, \nearrow, \searrow, \to, \rightarrow, →)
    const isArrow = (txt: string) => {
      const clean = txt.replace(/[\$\s]/g, '').toLowerCase();
      return (
        clean.includes('nearrow') ||
        clean.includes('earrow') ||
        clean.includes('searrow') ||
        clean.includes('rightarrow') ||
        clean.includes('longrightarrow') ||
        clean.includes('uparrow') ||
        clean.includes('downarrow') ||
        clean === '\\to' ||
        clean === 'to' ||
        clean === '\\mapsto' ||
        clean.includes('↗') ||
        clean.includes('↘') ||
        clean.includes('↑') ||
        clean.includes('↓') ||
        clean.includes('->') ||
        clean.includes('-->') ||
        clean.includes('→')
      );
    };

    const getTrend = (txt: string): 'increasing' | 'decreasing' | 'neutral' => {
      const clean = txt.replace(/[\$\s]/g, '').toLowerCase();
      if (clean.includes('nearrow') || clean.includes('earrow') || clean.includes('↗') || clean.includes('uparrow') || clean.includes('↑')) {
        return 'increasing';
      }
      if (clean.includes('searrow') || clean.includes('↘') || clean.includes('downarrow') || clean.includes('↓')) {
        return 'decreasing';
      }
      return 'neutral';
    };

    // Tách cả trường hợp giá trị và mũi tên bị dính chung trong 1 ô (VD: `$-\infty \to$`, `$\to 3$`, `$-1 \nearrow +\infty$`)
    // VÀ tách cả vạch đôi tiệm cận (\parallel, \vert \vert, \Vert, \|, ||, ∥, ‖) thành token riêng để KHÔNG BAO GIỜ lọt chuỗi LaTeX thô!
    const yTokens: string[] = [];
    const arrowSplitRegex = /(\\(?:nearrow|searrow|uparrow|downarrow|longrightarrow|rightarrow|mapsto|to)(?![a-zA-Z])|↗|↘|↑|↓|→|-->|->)/gi;
    yCells.forEach(rawCell => {
      const arrowChunks = rawCell.split(arrowSplitRegex).filter(Boolean);
      for (const ac of arrowChunks) {
        if (isArrow(ac)) {
          yTokens.push(cleanMathText(ac));
          continue;
        }
        if (hasDoubleBarToken(ac)) {
          const splitByBar = ac.split(BBT_DOUBLE_BAR_SPLIT_RE);
          splitByBar.forEach((piece, pIdx) => {
            const cleanedPiece = cleanMathText(piece);
            if (cleanedPiece && cleanedPiece !== '__DBLBAR__') {
              yTokens.push(cleanedPiece);
            }
            if (pIdx < splitByBar.length - 1) {
              yTokens.push('__DBLBAR__');
            }
          });
        } else {
          const cleaned = cleanMathText(ac);
          if (cleaned) yTokens.push(cleaned);
        }
      }
    });

    const milestoneGroups: string[][] = [];
    const intervalTrends: Array<'increasing' | 'decreasing' | 'neutral'> = [];
    let currentGroup: string[] = [];

    for (let i = 0; i < yTokens.length; i++) {
      const tok = yTokens[i];
      if (isArrow(tok)) {
        milestoneGroups.push(currentGroup);
        intervalTrends.push(getTrend(tok));
        currentGroup = [];
      } else {
        currentGroup.push(tok);
      }
    }
    milestoneGroups.push(currentGroup);

    // Nếu bảng không có dòng đạo hàm (hasDerivative = false) VÀ cũng không có mũi tên biến thiên (intervalTrends.length === 0),
    // thì đây chỉ là bảng giá trị (x, y) hoặc bảng thống kê/xác suất thông thường, KHÔNG PHẢI Bảng biến thiên!
    if (!hasDerivative && intervalTrends.length === 0) {
      return null;
    }
    // Ngay cả khi có dòng đạo hàm nhưng không có dấu +/- và không có mũi tên biến thiên thì cũng không phải BBT
    if (hasDerivative && signs.length === 0 && intervalTrends.length === 0) {
      return null;
    }

    const resolveIntervalTrend = (idx: number): 'increasing' | 'decreasing' => {
      // Ưu tiên dấu y' làm chân lý toán học: y' > 0 => đồng biến (↗), y' < 0 => nghịch biến (↘)
      if (signs[idx] === '+') return 'increasing';
      if (signs[idx] === '-') return 'decreasing';
      const arrowT = intervalTrends[idx];
      if (arrowT === 'increasing' || arrowT === 'decreasing') return arrowT;
      return 'increasing';
    };

    const points: BBTPoint[] = [];
    const intervals: BBTInterval[] = [];

    if (intervalTrends.length > 0 && milestoneGroups.length >= xValues.length) {
      // Sử dụng thuật toán phân nhóm theo mốc & chiều biến thiên chính xác
      for (let i = 0; i < xValues.length; i++) {
        const xVal = xValues[i];
        const group = milestoneGroups[i] || [];
        const rawCol = hasAlignedRawCols ? xRawColIndices[i] : -1;
        const alignedYPCell = rawCol >= 0 ? rawYPrimeCells[rawCol] : undefined;

        // Kiểm tra tiệm cận đứng / không xác định tại mốc x[i]
        const hasDoubleBarInYP = rawCol >= 0
          ? isDoubleBarCell(alignedYPCell)
          : yPrimeCells.some((c, idx) => isDoubleBarCell(c) && (idx === i || idx === i * 2 - 1 || idx === i * 2));
        const hasDoubleBarInGroup = group.some(c => isDoubleBarCell(c));

        let isAsym = false;
        let isDerivUndefOnly = false;
        let yVal: string | undefined = undefined;
        let yLeftVal: string | undefined = undefined;
        let yRightVal: string | undefined = undefined;

        const cleanGroup: string[] = [];
        for (const tok of group) {
          if (isArrow(tok)) continue;
          if (hasDoubleBarToken(tok)) {
            const subParts = tok
              .split(BBT_DOUBLE_BAR_SPLIT_RE)
              .map(p => cleanMathText(p))
              .filter(p => p && !isDoubleBarCell(p) && !isArrow(p));
            cleanGroup.push(...subParts);
          } else if (!isDoubleBarCell(tok)) {
            cleanGroup.push(tok);
          }
        }

        const leftTrend = i > 0 ? resolveIntervalTrend(i - 1) : null;
        const rightTrend = i < xValues.length - 1 ? resolveIntervalTrend(i) : null;

        if (cleanGroup.length >= 2 || hasDoubleBarInGroup) {
          isAsym = true;
          yLeftVal = cleanGroup[0] || (leftTrend === 'decreasing' ? '-\\infty' : '+\\infty');
          yRightVal = cleanGroup.length >= 2
            ? cleanGroup[cleanGroup.length - 1]
            : (rightTrend === 'decreasing' ? '+\\infty' : '-\\infty');
        } else if (cleanGroup.length === 1) {
          if (hasDoubleBarInYP && i > 0 && i < xValues.length - 1) {
            // Nếu hàng y chỉ có 1 giá trị hữu hạn mà y' có || thì chỉ đạo hàm không xác định (VD: y = |x|)
            if (cleanGroup[0].includes('∞') || cleanGroup[0].includes('infty')) {
              isAsym = true;
              yLeftVal = leftTrend === 'decreasing' ? '-\\infty' : '+\\infty';
              yRightVal = rightTrend === 'decreasing' ? '+\\infty' : '-\\infty';
            } else {
              isDerivUndefOnly = true;
              yVal = cleanGroup[0];
            }
          } else {
            yVal = cleanGroup[0];
          }
        } else if (hasDoubleBarInYP && i > 0 && i < xValues.length - 1) {
          isAsym = true;
          yLeftVal = leftTrend === 'decreasing' ? '-\\infty' : '+\\infty';
          yRightVal = rightTrend === 'decreasing' ? '+\\infty' : '-\\infty';
        }

        let yPos: 'top' | 'bottom' | 'middle' = 'middle';
        if (yVal) {
          if (yVal.includes('-\\infty') || yVal.includes('-∞')) {
            yPos = 'bottom';
          } else if (yVal.includes('+\\infty') || yVal.includes('+∞')) {
            yPos = 'top';
          } else if (leftTrend === 'increasing' && rightTrend === 'decreasing') {
            yPos = 'top'; // Cực đại
          } else if (leftTrend === 'decreasing' && rightTrend === 'increasing') {
            yPos = 'bottom'; // Cực tiểu
          } else if (i === 0) {
            yPos = rightTrend === 'decreasing' ? 'top' : 'bottom';
          } else if (i === xValues.length - 1) {
            yPos = leftTrend === 'increasing' ? 'top' : 'bottom';
          } else {
            yPos = 'middle'; // Điểm uốn / không đổi dấu
          }
        }

        const yLeftPos: 'top' | 'bottom' | 'middle' =
          leftTrend === 'decreasing'
            ? 'bottom'
            : leftTrend === 'increasing'
              ? 'top'
              : (yLeftVal?.includes('-') ? 'bottom' : 'top');

        const yRightPos: 'top' | 'bottom' | 'middle' =
          rightTrend === 'decreasing'
            ? 'top'
            : rightTrend === 'increasing'
              ? 'bottom'
              : (yRightVal?.includes('+') ? 'top' : 'bottom');

        const isInterior = i > 0 && i < xValues.length - 1;
        let yPrimeSym: string | undefined = undefined;
        if (isAsym || isDerivUndefOnly) {
          yPrimeSym = '||';
        } else if (isInterior && !isInfMilestone(xVal)) {
          if (rawCol >= 0 && alignedYPCell !== undefined) {
            const cleanedYP = cleanMathText(alignedYPCell);
            yPrimeSym = cleanedYP === '0' || cleanedYP === '' ? '0' : (cleanedYP === '+' || cleanedYP === '-' ? undefined : '0');
          } else {
            yPrimeSym = '0';
          }
        }

        points.push({
          x: xVal,
          yPrime: yPrimeSym,
          isAsymptote: isAsym,
          isDerivativeUndefinedOnly: isDerivUndefOnly,
          yVal: isAsym ? undefined : yVal,
          yPosition: yPos,
          yLeftVal,
          yLeftPosition: yLeftPos,
          yRightVal,
          yRightPosition: yRightPos
        });

        if (i < xValues.length - 1) {
          const trend = resolveIntervalTrend(i);
          const sign = signs[i] || (trend === 'decreasing' ? '-' : '+');
          intervals.push({ sign, trend });
        }
      }
    } else {
      // Phương thức dự phòng theo cột gốc (bảo toàn ô trống `| |` để KHÔNG lệch cột y' / y)
      const landmarkCols: number[] = [];
      for (let c = 0; c < rawXCells.length; c++) {
        const val = cleanMathText(rawXCells[c]);
        if (val && val !== '' && val !== '__DBLBAR__') {
          landmarkCols.push(c);
        }
      }
      if (landmarkCols.length < 2) return null;

      // Xác định trước dấu các khoảng để vị trí giới hạn trái/phải của tiệm cận luôn khớp 100%
      const colIntervalSigns: Array<'+' | '-'> = [];
      for (let i = 0; i < landmarkCols.length - 1; i++) {
        const c = landmarkCols[i];
        const nextC = landmarkCols[i + 1];
        let sign: '+' | '-' | '' = '';
        for (let mid = c + 1; mid < nextC; mid++) {
          const pSign = cleanMathText(rawYPrimeCells[mid]);
          if (pSign === '+' || pSign === '-') {
            sign = pSign;
            break;
          }
          const ySign = cleanMathText(rawYCells[mid]);
          if (ySign.includes('↗')) {
            sign = '+';
            break;
          }
          if (ySign.includes('↘')) {
            sign = '-';
            break;
          }
        }
        if (!sign && signs[i]) sign = signs[i];
        colIntervalSigns.push(sign === '-' ? '-' : '+');
      }

      for (let i = 0; i < landmarkCols.length; i++) {
        const c = landmarkCols[i];
        const xVal = cleanMathText(rawXCells[c]);
        const yPRaw = rawYPrimeCells[c] || '';
        const yP = yPRaw ? cleanMathText(yPRaw) : undefined;
        const yValRaw = rawYCells[c] ? rawYCells[c].replace(/\$/g, '').trim() : '';

        const isInterior = i > 0 && i < landmarkCols.length - 1;
        const ypIsDoubleBar = isDoubleBarCell(yPRaw) || isDoubleBarCell(yP);
        const yIsDoubleBar = isDoubleBarCell(yValRaw);

        const leftSign = i > 0 ? colIntervalSigns[i - 1] : null;
        const rightSign = i < landmarkCols.length - 1 ? colIntervalSigns[i] : null;

        let isAsym = false;
        let isDerivUndefOnly = false;
        let yLeftVal: string | undefined;
        let yRightVal: string | undefined;
        let cleanYVal = yValRaw ? cleanMathText(yValRaw) : '';
        if (isArrow(cleanYVal) || cleanYVal === '__DBLBAR__') cleanYVal = '';

        if (isInterior && (yIsDoubleBar || ypIsDoubleBar)) {
          const parts = yValRaw
            .split(BBT_DOUBLE_BAR_SPLIT_RE)
            .map(s => cleanMathText(s))
            .filter(s => s && s !== '__DBLBAR__' && !isArrow(s));

          if (yIsDoubleBar || parts.length >= 2 || parts.length === 0 || parts[0].includes('∞')) {
            isAsym = true;
            yLeftVal = parts[0] || (leftSign === '-' ? '-\\infty' : '+\\infty');
            yRightVal = parts.length >= 2
              ? parts[parts.length - 1]
              : (rightSign === '-' ? '+\\infty' : '-\\infty');
          } else {
            // y' không xác định (||) nhưng y có giá trị hữu hạn duy nhất -> chỉ vẽ || ở hàng y'
            isDerivUndefOnly = true;
            cleanYVal = parts[0];
          }
        }

        let yPos: 'top' | 'bottom' | 'middle' = 'middle';
        if (cleanYVal) {
          if (cleanYVal.includes('-\\infty') || cleanYVal.includes('-∞')) {
            yPos = 'bottom';
          } else if (cleanYVal.includes('+\\infty') || cleanYVal.includes('+∞') || cleanYVal.includes('∞')) {
            yPos = 'top';
          }
        }

        const yPrimeSym = (isAsym || isDerivUndefOnly)
          ? '||'
          : (isInterior && !isInfMilestone(xVal) && yP === '0' ? '0' : undefined);

        points.push({
          x: xVal,
          yPrime: yPrimeSym,
          isAsymptote: isAsym,
          isDerivativeUndefinedOnly: isDerivUndefOnly,
          yVal: isAsym || !cleanYVal ? undefined : cleanYVal,
          yPosition: yPos,
          yLeftVal,
          yLeftPosition: leftSign === '-' ? 'bottom' : leftSign === '+' ? 'top' : (yLeftVal?.includes('-') ? 'bottom' : 'top'),
          yRightVal,
          yRightPosition: rightSign === '-' ? 'top' : rightSign === '+' ? 'bottom' : (yRightVal?.includes('+') ? 'top' : 'bottom')
        });

        if (i < landmarkCols.length - 1) {
          const sign = colIntervalSigns[i];
          intervals.push({
            sign,
            trend: sign === '-' ? 'decreasing' : 'increasing'
          });
        }
      }
    }

    // Điều chỉnh độ cao yPosition cho các điểm cực trị & mốc biên
    for (let i = 0; i < points.length; i++) {
      if (points[i].isAsymptote) continue;
      const prevInter = intervals[i - 1];
      const nextInter = intervals[i];

      if (prevInter?.trend === 'increasing' && nextInter?.trend === 'decreasing') {
        points[i].yPosition = 'top'; // Cực đại
      } else if (prevInter?.trend === 'decreasing' && nextInter?.trend === 'increasing') {
        points[i].yPosition = 'bottom'; // Cực tiểu
      } else if (prevInter && nextInter && prevInter.trend === nextInter.trend) {
        points[i].yPosition = 'middle'; // Điểm uốn / không đổi dấu
      } else if (i === 0 && nextInter?.trend === 'decreasing') {
        points[i].yPosition = 'top'; // Điểm đầu dốc xuống
      } else if (i === 0 && nextInter?.trend === 'increasing') {
        points[i].yPosition = 'bottom'; // Điểm đầu dốc lên
      } else if (i === points.length - 1 && prevInter?.trend === 'decreasing') {
        points[i].yPosition = 'bottom'; // Điểm cuối đáy dốc
      } else if (i === points.length - 1 && prevInter?.trend === 'increasing') {
        points[i].yPosition = 'top'; // Điểm cuối đỉnh dốc
      }
    }

    return {
      functionName: hasDerivative ? (resolvedDerivLabel || "y'") : (resolvedFuncLabel || 'y = f(x)'),
      varLabel: resolvedVarLabel,
      derivativeLabel: resolvedDerivLabel,
      functionLabel: resolvedFuncLabel,
      domainNote: hasDerivative && yCells.length === 0 ? 'Bảng xét dấu đạo hàm' : 'Bảng biến thiên',
      points,
      intervals,
      showDerivative: hasDerivative
    };
  } catch (e) {
    return null;
  }
}

/**
 * Phân tích và chuyển đổi mã TikZ (tkz-tab) thành BBTData
 */
export function parseTkzTabToBbtData(code: string): BBTData | null {
  try {
    const initMatch = code.match(/\\tkzTabInit(?:\[[^\]]*\])?\s*\{([^}]*)\}\s*\{([^}]*)\}/);
    if (!initMatch) return null;

    const xValues = initMatch[2].split(/,\s*(?![^{}]*\})/).map(s => s.replace(/\$/g, '').trim());
    if (xValues.length < 2) return null;

    const lineMatch = code.match(/\\tkzTabLine\s*\{([^}]*)\}/);
    const lineTokens = lineMatch ? lineMatch[1].split(',').map(s => s.trim()) : [];

    const varMatch = code.match(/\\tkzTabVar\s*\{([^}]*)\}/);
    const varTokens = varMatch ? varMatch[1].split(/,\s*(?![^{}]*\})/).map(s => s.trim()) : [];

    const points: BBTPoint[] = [];
    const intervals: BBTInterval[] = [];

    // Trích xuất dấu của y'
    let signIdx = 0;
    const signs: Array<'+' | '-' | ''> = [];
    lineTokens.forEach(tok => {
      if (tok === '+' || tok === '-') signs.push(tok);
    });

    let varIdx = 0;
    for (let i = 0; i < xValues.length; i++) {
      const xVal = xValues[i];
      const rawVar = varTokens[varIdx] || '';

      const isDoubleBar = rawVar.includes('D') || rawVar.includes('d') || lineTokens.some(t => (t === 'd' || t === '||') && xValues.indexOf(xVal) === i);

      if (isDoubleBar) {
        const matchSplit = rawVar.match(/[+-]?[Dd][+-]?\s*\/\s*([^/]+?)\s*\/\s*(.*)/);
        const yLeft = matchSplit ? matchSplit[1].trim() : '+\\infty';
        const yRight = matchSplit ? matchSplit[2].trim() : '-\\infty';

        points.push({
          x: xVal,
          yPrime: '||',
          isAsymptote: true,
          yLeftVal: yLeft,
          yLeftPosition: rawVar.startsWith('+') ? 'top' : 'bottom',
          yRightVal: yRight,
          yRightPosition: rawVar.includes('D+') ? 'top' : 'bottom'
        });
        varIdx++;
      } else {
        const isTop = rawVar.startsWith('+');
        const val = rawVar.replace(/^[+-][^/]*\/?/, '').trim();

        points.push({
          x: xVal,
          yPrime: (i > 0 && i < xValues.length - 1) ? '0' : undefined,
          yVal: val || undefined,
          yPosition: isTop ? 'top' : (rawVar.startsWith('-') ? 'bottom' : 'middle')
        });
        varIdx++;
      }

      if (i < xValues.length - 1) {
        const sign = signs[signIdx] || '+';
        intervals.push({
          sign,
          trend: sign === '-' ? 'decreasing' : 'increasing'
        });
        signIdx++;
      }
    }

    return {
      functionName: '',
      points,
      intervals
    };
  } catch (e) {
    return null;
  }
}

/**
 * Chuyển đổi bất kỳ khối Markdown Table BBT nào thành chuỗi SVG chuẩn SGK
 */
export function convertBbtTableToSvg(tableMarkdown: string): string | null {
  const data = parseMarkdownBbtTable(tableMarkdown);
  if (!data) return null;
  return generateBbtSvg(data);
}

/**
 * Chuyển đổi mọi bảng biến thiên (Markdown table) trong chuỗi văn bản thành thẻ <svg-wrapper>
 */
export function embedBbtSvgsInText(text: string): string {
  if (!text) return '';
  const unflattened = unflattenMarkdownTables(text);
  return unflattened.replace(/((?:^[ \t]*\|[^\n]+\|[ \t]*(?:\n|$))+)/gm, (match, _g1, offset) => {
    try {
      const preceding = unflattened.slice(Math.max(0, offset - 220), offset);
      if (/(?:phân\s*bố\s*xác\s*suất|biến\s*ngẫu\s*nhiên|bảng\s*tần\s*số|bảng\s*tần\s*suất|mẫu\s*số\s*liệu|bảng\s*thống\s*kê|bảng\s*giá\s*trị)/i.test(preceding)) {
        return match;
      }
      const svg = convertBbtTableToSvg(match);
      if (svg) {
        const base64 = typeof btoa !== 'undefined' 
          ? btoa(encodeURIComponent(svg)) 
          : Buffer.from(encodeURIComponent(svg)).toString('base64');
        return `\n\n<svg-wrapper data-svg="${base64}"></svg-wrapper>\n\n`;
      }
    } catch (e) {}
    return match;
  });
}

/**
 * Đảm bảo các mốc của BBT luôn có đủ 2 đầu mút vô cực (-∞ và +∞)
 */
export function ensureCompleteBbtPoints(data: BBTData): BBTData {
  if (!data || !Array.isArray(data.points) || data.points.length === 0) {
    return data;
  }
  const points = [...data.points];
  const intervals = Array.isArray(data.intervals) ? [...data.intervals] : [];

  const firstX = (points[0]?.x || '').replace(/\$/g, '').trim();
  if (!firstX.includes('-\\infty') && !firstX.includes('-∞')) {
    const nextTrend = intervals[0]?.trend || 'increasing';
    points.unshift({
      x: '-\\infty',
      yPosition: nextTrend === 'increasing' ? 'bottom' : 'top',
      yVal: nextTrend === 'increasing' ? '-\\infty' : '+\\infty'
    });
    if (intervals.length < points.length - 1) {
      intervals.unshift({
        sign: nextTrend === 'increasing' ? '+' : '-',
        trend: nextTrend
      });
    }
  }

  const lastX = (points[points.length - 1]?.x || '').replace(/\$/g, '').trim();
  if (!lastX.includes('+\\infty') && !lastX.includes('+∞') && !lastX.includes('∞')) {
    const prevTrend = intervals[intervals.length - 1]?.trend || 'increasing';
    points.push({
      x: '+\\infty',
      yPosition: prevTrend === 'increasing' ? 'top' : 'bottom',
      yVal: prevTrend === 'increasing' ? '+\\infty' : '-\\infty'
    });
    if (intervals.length < points.length - 1) {
      intervals.push({
        sign: prevTrend === 'increasing' ? '+' : '-',
        trend: prevTrend
      });
    }
  }

  while (intervals.length < points.length - 1) {
    intervals.push({ sign: '+', trend: 'increasing' });
  }

  return {
    ...data,
    points,
    intervals
  };
}

function parsePolynomialCoeffs(str: string): Record<number, number> {
  const result: Record<number, number> = {};
  if (!str) return result;

  const cleaned = str
    .replace(/\s+/g, '')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/x\^\{([^}]+)\}/g, 'x^$1')
    .replace(/x\{([^}]+)\}/g, 'x^$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '(($1)/($2))');

  const formatted = cleaned.replace(/(?<=[0-9xX\)])\-/g, '+-');
  const tokens = formatted.split('+').filter(Boolean);

  for (const tok of tokens) {
    if (tok.includes('x') || tok.includes('X')) {
      const parts = tok.split(/x|X/);
      const coeffStr = parts[0].replace(/\*$/, '');
      const powStr = parts[1] ? parts[1].replace(/^\^/, '').replace(/[\{\}]/g, '') : '1';

      let coeff = 1;
      if (coeffStr === '' || coeffStr === '+') coeff = 1;
      else if (coeffStr === '-') coeff = -1;
      else if (coeffStr.includes('/')) {
        const cParts = coeffStr.replace(/^\(|\)$/g, '').split('/');
        if (cParts.length === 2) {
          coeff = parseFloat(cParts[0]) / parseFloat(cParts[1]);
        } else {
          coeff = parseFloat(coeffStr);
        }
      } else {
        coeff = parseFloat(coeffStr);
      }

      const power = parseInt(powStr, 10) || 1;
      result[power] = (result[power] || 0) + (isNaN(coeff) ? 0 : coeff);
    } else {
      const val = parseFloat(tok);
      if (!isNaN(val)) {
        result[0] = (result[0] || 0) + val;
      }
    }
  }

  return result;
}

function formatNumDisplay(n: number): string {
  if (Math.abs(n - Math.round(n)) < 1e-5) return String(Math.round(n));
  for (let denom = 2; denom <= 12; denom++) {
    const num = Math.round(n * denom);
    if (Math.abs(n - num / denom) < 1e-4) {
      return num < 0 ? `-\\frac{${-num}}{${denom}}` : `\\frac{${num}}{${denom}}`;
    }
  }
  return n.toFixed(1).replace(/\.0$/, '');
}

/**
 * Bộ giải tích toán học tự động (Deterministic Math Analyzer):
 * Tự động tính toán giải tích chuẩn xác 100% cho các hàm số phổ biến (Lớp 10, 11, 12 GDPT 2018):
 * - Hàm phân thức bậc hai/bậc nhất: y = (ax^2+bx+c)/(dx+e)
 * - Hàm phân thức bậc nhất/bậc nhất: y = (ax+b)/(cx+d)
 * - Hàm bậc ba: y = ax^3 + bx^2 + cx + d
 * - Hàm trùng phương: y = ax^4 + bx^2 + c
 * - Hàm bậc hai (Parabol): y = ax^2 + bx + c
 * - Hàm căn thức: y = \sqrt{a - x^2} và y = \sqrt{x^2 - a}
 * Hoạt động offline 0ms, chính xác tuyệt đối, không phụ thuộc vào Gemini API hay quota mạng!
 */
export function analyzeFunctionToBbt(expression: string): BBTData | null {
  if (!expression || !expression.trim()) return null;

  try {
    let raw = expression.trim();
    if (raw.includes(':')) {
      const colonParts = raw.split(':');
      raw = colonParts[colonParts.length - 1].trim();
    }
    const yMatch = raw.match(/(?:y|f\(x\)|g\(x\))\s*=\s*([^;\n]+)/i);
    if (yMatch) {
      raw = yMatch[1].trim();
    }

    let clean = raw
      .replace(/\s+/g, '')
      .replace(/\$/g, '')
      .replace(/^y\s*=\s*/i, '')
      .replace(/^f\([a-z]\)\s*=\s*/i, '');

    // =========================================================================
    // 1. HÀM PHÂN THỨC: BẬC HAI / BẬC NHẤT hoặc BẬC NHẤT / BẬC NHẤT
    // =========================================================================
    let numStr = '';
    let denStr = '';
    const fracMatch = clean.match(/\\frac\{([^}]+)\}\{([^}]+)\}/i);
    if (fracMatch) {
      numStr = fracMatch[1];
      denStr = fracMatch[2];
    } else if (clean.includes('/')) {
      const parts = clean.split('/');
      if (parts.length === 2) {
        numStr = parts[0].replace(/^\(|\)$/g, '');
        denStr = parts[1].replace(/^\(|\)$/g, '');
      }
    }

    if (numStr && denStr) {
      const numCoeffs = parsePolynomialCoeffs(numStr);
      const denCoeffs = parsePolynomialCoeffs(denStr);

      const d = denCoeffs[1] || 0;
      const e = denCoeffs[0] || 0;

      // 1.1 Hàm phân thức bậc hai / bậc nhất: y = (ax^2 + bx + c) / (dx + e) (CHUẨN TOÁN 12 MỚI)
      if (numCoeffs[2] !== undefined && numCoeffs[2] !== 0 && d !== 0) {
        const a = numCoeffs[2];
        const b = numCoeffs[1] || 0;
        const c = numCoeffs[0] || 0;

        const x0 = -e / d;
        const x0Str = formatNumDisplay(x0);

        const A = a * d;
        const B = 2 * a * e;
        const C = b * e - c * d;
        const delta = B * B - 4 * A * C;

        if (delta > 0) {
          const r1 = (-B - Math.sqrt(delta)) / (2 * A);
          const r2 = (-B + Math.sqrt(delta)) / (2 * A);
          const xLeft = Math.min(r1, r2);
          const xRight = Math.max(r1, r2);

          const yLeftVal = (2 * a * xLeft + b) / d;
          const yRightVal = (2 * a * xRight + b) / d;

          const isBranchUp = a * d > 0;

          const points: BBTPoint[] = isBranchUp ? [
            { x: '-\\infty', yPosition: 'bottom', yVal: '-\\infty' },
            { x: formatNumDisplay(xLeft), yPrime: '0', yPosition: 'top', yVal: formatNumDisplay(yLeftVal) },
            {
              x: x0Str,
              yPrime: '||',
              isAsymptote: true,
              yLeftVal: '-\\infty',
              yLeftPosition: 'bottom',
              yRightVal: '+\\infty',
              yRightPosition: 'top'
            },
            { x: formatNumDisplay(xRight), yPrime: '0', yPosition: 'bottom', yVal: formatNumDisplay(yRightVal) },
            { x: '+\\infty', yPosition: 'top', yVal: '+\\infty' }
          ] : [
            { x: '-\\infty', yPosition: 'top', yVal: '+\\infty' },
            { x: formatNumDisplay(xLeft), yPrime: '0', yPosition: 'bottom', yVal: formatNumDisplay(yLeftVal) },
            {
              x: x0Str,
              yPrime: '||',
              isAsymptote: true,
              yLeftVal: '+\\infty',
              yLeftPosition: 'top',
              yRightVal: '-\\infty',
              yRightPosition: 'bottom'
            },
            { x: formatNumDisplay(xRight), yPrime: '0', yPosition: 'top', yVal: formatNumDisplay(yRightVal) },
            { x: '+\\infty', yPosition: 'bottom', yVal: '-\\infty' }
          ];

          const intervals: BBTInterval[] = isBranchUp ? [
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' },
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' }
          ] : [
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' },
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' }
          ];

          return {
            functionName: `y = \\frac{${numStr}}{${denStr}}`,
            domainNote: `Tập xác định: D = \\mathbb{R} \\setminus \\{${x0Str}\\}`,
            points,
            intervals
          };
        } else {
          const isIncreasing = A > 0;
          const points: BBTPoint[] = [
            { x: '-\\infty', yPosition: isIncreasing ? 'bottom' : 'top', yVal: isIncreasing ? '-\\infty' : '+\\infty' },
            {
              x: x0Str,
              yPrime: '||',
              isAsymptote: true,
              yLeftVal: isIncreasing ? '+\\infty' : '-\\infty',
              yLeftPosition: isIncreasing ? 'top' : 'bottom',
              yRightVal: isIncreasing ? '-\\infty' : '+\\infty',
              yRightPosition: isIncreasing ? 'bottom' : 'top'
            },
            { x: '+\\infty', yPosition: isIncreasing ? 'top' : 'bottom', yVal: isIncreasing ? '+\\infty' : '-\\infty' }
          ];

          const intervals: BBTInterval[] = [
            { sign: isIncreasing ? '+' : '-', trend: isIncreasing ? 'increasing' : 'decreasing' },
            { sign: isIncreasing ? '+' : '-', trend: isIncreasing ? 'increasing' : 'decreasing' }
          ];

          return {
            functionName: `y = \\frac{${numStr}}{${denStr}}`,
            domainNote: `Tập xác định: D = \\mathbb{R} \\setminus \\{${x0Str}\\}`,
            points,
            intervals
          };
        }
      }

      // 1.2 Hàm phân thức bậc nhất / bậc nhất: y = (ax + b) / (cx + d)
      if (d !== 0 && (numCoeffs[2] === undefined || numCoeffs[2] === 0)) {
        const a = numCoeffs[1] || 0;
        const b = numCoeffs[0] || 0;
        const c = d;
        const dConst = e;

        const x0 = -dConst / c;
        const x0Str = formatNumDisplay(x0);
        const det = a * dConst - b * c;
        const isIncreasing = det > 0;
        const horizVal = formatNumDisplay(a / c);

        const points: BBTPoint[] = [
          {
            x: '-\\infty',
            yPosition: isIncreasing ? 'bottom' : 'top',
            yVal: horizVal
          },
          {
            x: x0Str,
            yPrime: '||',
            isAsymptote: true,
            yLeftVal: isIncreasing ? '+\\infty' : '-\\infty',
            yLeftPosition: isIncreasing ? 'top' : 'bottom',
            yRightVal: isIncreasing ? '-\\infty' : '+\\infty',
            yRightPosition: isIncreasing ? 'bottom' : 'top'
          },
          {
            x: '+\\infty',
            yPosition: isIncreasing ? 'top' : 'bottom',
            yVal: horizVal
          }
        ];

        const intervals: BBTInterval[] = [
          { sign: isIncreasing ? '+' : '-', trend: isIncreasing ? 'increasing' : 'decreasing' },
          { sign: isIncreasing ? '+' : '-', trend: isIncreasing ? 'increasing' : 'decreasing' }
        ];

        return {
          functionName: `y = \\frac{${numStr}}{${denStr}}`,
          domainNote: `Tập xác định: D = \\mathbb{R} \\setminus \\{${x0Str}\\}`,
          points,
          intervals
        };
      }
    }

    // =========================================================================
    // 2. HÀM CĂN THỨC: y = \sqrt{a - x^2} hoặc y = \sqrt{x^2 - a}
    // =========================================================================
    const radMatch = clean.match(/(?:\\sqrt|sqrt)\{?([^{}()]+)\}?/i);
    if (radMatch) {
      const inner = radMatch[1];
      const radCoeffs = parsePolynomialCoeffs(inner);
      const a2 = radCoeffs[2] || 0;
      const c0 = radCoeffs[0] || 0;

      // Dạng 1: y = \sqrt{a - x^2} (ví dụ: \sqrt{4 - x^2})
      if (a2 < 0 && c0 > 0) {
        const radius = Math.sqrt(-c0 / a2);
        const rStr = formatNumDisplay(radius);
        const maxVal = formatNumDisplay(Math.sqrt(c0));

        const points: BBTPoint[] = [
          { x: '-\\infty', yVal: '', yPosition: 'bottom' },
          { x: `-${rStr}`, yPrime: '||', isDerivativeUndefinedOnly: true, yVal: '0', yPosition: 'bottom' },
          { x: '0', yPrime: '0', yVal: maxVal, yPosition: 'top' },
          { x: rStr, yPrime: '||', isDerivativeUndefinedOnly: true, yVal: '0', yPosition: 'bottom' },
          { x: '+\\infty', yVal: '', yPosition: 'bottom' }
        ];

        const intervals: BBTInterval[] = [
          { isExcludedDomain: true, trend: 'none' },
          { sign: '+', trend: 'increasing' },
          { sign: '-', trend: 'decreasing' },
          { isExcludedDomain: true, trend: 'none' }
        ];

        return {
          functionName: `y = \\sqrt{${inner}}`,
          domainNote: `Tập xác định: D = [ -${rStr}; ${rStr} ]`,
          points,
          intervals
        };
      }

      // Dạng 2: y = \sqrt{x^2 - a} (ví dụ: \sqrt{x^2 - 4})
      if (a2 > 0 && c0 < 0) {
        const radius = Math.sqrt(-c0 / a2);
        const rStr = formatNumDisplay(radius);

        const points: BBTPoint[] = [
          { x: '-\\infty', yVal: '+\\infty', yPosition: 'top' },
          { x: `-${rStr}`, yPrime: '||', isDerivativeUndefinedOnly: true, yVal: '0', yPosition: 'bottom' },
          { x: rStr, yPrime: '||', isDerivativeUndefinedOnly: true, yVal: '0', yPosition: 'bottom' },
          { x: '+\\infty', yVal: '+\\infty', yPosition: 'top' }
        ];

        const intervals: BBTInterval[] = [
          { sign: '-', trend: 'decreasing' },
          { isExcludedDomain: true, trend: 'none' },
          { sign: '+', trend: 'increasing' }
        ];

        return {
          functionName: `y = \\sqrt{${inner}}`,
          domainNote: `Tập xác định: D = (-\\infty; -${rStr}] \\cup [${rStr}; +\\infty)`,
          points,
          intervals
        };
      }
    }

    // =========================================================================
    // 3. HÀM TRÙNG PHƯƠNG (BẬC 4): y = ax^4 + bx^2 + c
    // =========================================================================
    if (clean.includes('x^4') || clean.includes('x⁴')) {
      const coeffs = parsePolynomialCoeffs(clean);
      const a = coeffs[4] || 0;
      const b = coeffs[2] || 0;
      const c = coeffs[0] || 0;

      if (a !== 0 && (coeffs[3] === undefined || coeffs[3] === 0) && (coeffs[1] === undefined || coeffs[1] === 0)) {
        if (a * b < 0) {
          const xExt = Math.sqrt(-b / (2 * a));
          const xExtStr = formatNumDisplay(xExt);
          const yExt = a * Math.pow(xExt, 4) + b * Math.pow(xExt, 2) + c;
          const yExtStr = formatNumDisplay(yExt);
          const y0Str = formatNumDisplay(c);

          const isUp = a > 0;

          const points: BBTPoint[] = isUp ? [
            { x: '-\\infty', yVal: '+\\infty', yPosition: 'top' },
            { x: `-${xExtStr}`, yPrime: '0', yVal: yExtStr, yPosition: 'bottom' },
            { x: '0', yPrime: '0', yVal: y0Str, yPosition: 'top' },
            { x: xExtStr, yPrime: '0', yVal: yExtStr, yPosition: 'bottom' },
            { x: '+\\infty', yVal: '+\\infty', yPosition: 'top' }
          ] : [
            { x: '-\\infty', yVal: '-\\infty', yPosition: 'bottom' },
            { x: `-${xExtStr}`, yPrime: '0', yVal: yExtStr, yPosition: 'top' },
            { x: '0', yPrime: '0', yVal: y0Str, yPosition: 'bottom' },
            { x: xExtStr, yPrime: '0', yVal: yExtStr, yPosition: 'top' },
            { x: '+\\infty', yVal: '-\\infty', yPosition: 'bottom' }
          ];

          const intervals: BBTInterval[] = isUp ? [
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' }
          ] : [
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' }
          ];

          return {
            functionName: `y = ${raw}`,
            domainNote: 'Tập xác định: D = \\mathbb{R}',
            points,
            intervals
          };
        } else {
          const y0Str = formatNumDisplay(c);
          const isUp = a > 0;

          const points: BBTPoint[] = isUp ? [
            { x: '-\\infty', yVal: '+\\infty', yPosition: 'top' },
            { x: '0', yPrime: '0', yVal: y0Str, yPosition: 'bottom' },
            { x: '+\\infty', yVal: '+\\infty', yPosition: 'top' }
          ] : [
            { x: '-\\infty', yVal: '-\\infty', yPosition: 'bottom' },
            { x: '0', yPrime: '0', yVal: y0Str, yPosition: 'top' },
            { x: '+\\infty', yVal: '-\\infty', yPosition: 'bottom' }
          ];

          const intervals: BBTInterval[] = isUp ? [
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' }
          ] : [
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' }
          ];

          return {
            functionName: `y = ${raw}`,
            domainNote: 'Tập xác định: D = \\mathbb{R}',
            points,
            intervals
          };
        }
      }
    }

    // =========================================================================
    // 4. HÀM BẬC 3: y = ax^3 + bx^2 + cx + d
    // =========================================================================
    if (clean.includes('x^3') || clean.includes('x³')) {
      const coeffs = parsePolynomialCoeffs(clean);
      const a = coeffs[3] || 0;
      const b = coeffs[2] || 0;
      const c = coeffs[1] || 0;
      const d = coeffs[0] || 0;

      if (a !== 0) {
        const A = 3 * a;
        const B = 2 * b;
        const C = c;
        const delta = B * B - 4 * A * C;

        if (delta > 0) {
          const r1 = (-B - Math.sqrt(delta)) / (2 * A);
          const r2 = (-B + Math.sqrt(delta)) / (2 * A);
          const x1 = Math.min(r1, r2);
          const x2 = Math.max(r1, r2);

          const calcY = (x: number) => a * x * x * x + b * x * x + c * x + d;
          const y1 = calcY(x1);
          const y2 = calcY(x2);

          const points: BBTPoint[] = [
            { x: '-\\infty', yVal: a > 0 ? '-\\infty' : '+\\infty', yPosition: a > 0 ? 'bottom' : 'top' },
            { x: formatNumDisplay(x1), yPrime: '0', yVal: formatNumDisplay(y1), yPosition: a > 0 ? 'top' : 'bottom' },
            { x: formatNumDisplay(x2), yPrime: '0', yVal: formatNumDisplay(y2), yPosition: a > 0 ? 'bottom' : 'top' },
            { x: '+\\infty', yVal: a > 0 ? '+\\infty' : '-\\infty', yPosition: a > 0 ? 'top' : 'bottom' }
          ];

          const intervals: BBTInterval[] = a > 0 ? [
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' }
          ] : [
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' }
          ];

          return {
            functionName: `y = ${raw}`,
            domainNote: 'Tập xác định: D = \\mathbb{R}',
            points,
            intervals
          };
        } else {
          const isUp = a > 0;
          const points: BBTPoint[] = [
            { x: '-\\infty', yVal: isUp ? '-\\infty' : '+\\infty', yPosition: isUp ? 'bottom' : 'top' },
            { x: '+\\infty', yVal: isUp ? '+\\infty' : '-\\infty', yPosition: isUp ? 'top' : 'bottom' }
          ];
          const intervals: BBTInterval[] = [
            { sign: isUp ? '+' : '-', trend: isUp ? 'increasing' : 'decreasing' }
          ];
          return {
            functionName: `y = ${raw}`,
            domainNote: 'Tập xác định: D = \\mathbb{R}',
            points,
            intervals
          };
        }
      }
    }

    // =========================================================================
    // 5. HÀM BẬC 2 (PARABOL): y = ax^2 + bx + c
    // =========================================================================
    if ((clean.includes('x^2') || clean.includes('x²')) && !clean.includes('/')) {
      const coeffs = parsePolynomialCoeffs(clean);
      const a = coeffs[2] || 0;
      const b = coeffs[1] || 0;
      const c = coeffs[0] || 0;

      if (a !== 0) {
        const xv = -b / (2 * a);
        const yv = a * xv * xv + b * xv + c;

        const points: BBTPoint[] = [
          { x: '-\\infty', yVal: a > 0 ? '+\\infty' : '-\\infty', yPosition: a > 0 ? 'top' : 'bottom' },
          { x: formatNumDisplay(xv), yPrime: '0', yVal: formatNumDisplay(yv), yPosition: a > 0 ? 'bottom' : 'top' },
          { x: '+\\infty', yVal: a > 0 ? '+\\infty' : '-\\infty', yPosition: a > 0 ? 'top' : 'bottom' }
        ];

        const intervals: BBTInterval[] = a > 0 ? [
          { sign: '-', trend: 'decreasing' },
          { sign: '+', trend: 'increasing' }
        ] : [
          { sign: '+', trend: 'increasing' },
          { sign: '-', trend: 'decreasing' }
        ];

        return {
          functionName: `y = ${raw}`,
          domainNote: 'Tập xác định: D = \\mathbb{R}',
          points,
          intervals
        };
      }
    }

    // =========================================================================
    // 6. HÀM SỐ LƯỢNG GIÁC: y = sin x, y = cos x, y = tan x, y = cot x
    // =========================================================================
    if (/\b(?:sin|cos|tan|cot)\b/i.test(clean)) {
      if (clean.includes('sin')) {
        return {
          functionName: 'y = \\sin x',
          domainNote: 'Xét trên 1 chu kỳ [0; 2\\pi]',
          points: [
            { x: '0', yPrime: '', yVal: '0', yPosition: 'middle' },
            { x: '\\frac{\\pi}{2}', yPrime: '0', yVal: '1', yPosition: 'top' },
            { x: '\\frac{3\\pi}{2}', yPrime: '0', yVal: '-1', yPosition: 'bottom' },
            { x: '2\\pi', yPrime: '', yVal: '0', yPosition: 'middle' }
          ],
          intervals: [
            { sign: '+', trend: 'increasing' },
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' }
          ]
        };
      }
      if (clean.includes('cos')) {
        return {
          functionName: 'y = \\cos x',
          domainNote: 'Xét trên 1 chu kỳ [0; 2\\pi]',
          points: [
            { x: '0', yPrime: '', yVal: '1', yPosition: 'top' },
            { x: '\\pi', yPrime: '0', yVal: '-1', yPosition: 'bottom' },
            { x: '2\\pi', yPrime: '', yVal: '1', yPosition: 'top' }
          ],
          intervals: [
            { sign: '-', trend: 'decreasing' },
            { sign: '+', trend: 'increasing' }
          ]
        };
      }
      if (clean.includes('tan')) {
        return {
          functionName: 'y = \\tan x',
          domainNote: 'Xét trên khoảng (-\\frac{\\pi}{2}; \\frac{\\pi}{2})',
          points: [
            { x: '-\\frac{\\pi}{2}', yPrime: '||', isAsymptote: true, yLeftVal: '-\\infty', yLeftPosition: 'bottom', yRightVal: '-\\infty', yRightPosition: 'bottom' },
            { x: '0', yPrime: '', yVal: '0', yPosition: 'middle' },
            { x: '\\frac{\\pi}{2}', yPrime: '||', isAsymptote: true, yLeftVal: '+\\infty', yLeftPosition: 'top', yRightVal: '+\\infty', yRightPosition: 'top' }
          ],
          intervals: [
            { sign: '+', trend: 'increasing' },
            { sign: '+', trend: 'increasing' }
          ]
        };
      }
    }
  } catch (err) {}

  return null;
}

export interface MappedGraphPoint {
  x: number;
  y: number;
  label?: string;
  isExtremum?: boolean;
  isIntercept?: boolean;
}

export interface MappedGraphProperties {
  formula: string;
  xAsymptote: number | null;
  yAsymptote: number | null;
  slantAsymptote: { m: number; n: number } | null;
  extrema: MappedGraphPoint[];
  intercepts: MappedGraphPoint[];
}

/**
 * Khử hoàn toàn sai số dấu phẩy động (floating-point error rounding)
 * Làm tròn giá trị tọa độ về số nguyên gần nhất nếu chênh lệch < 1e-4,
 * hoặc giữ tối đa 4 chữ số thập phân chuẩn xác.
 */
export function snapCoordinateToGrid(val: number, epsilon: number = 1e-4): number {
  if (!isFinite(val) || isNaN(val)) return 0;
  const nearestInt = Math.round(val);
  if (Math.abs(val - nearestInt) < epsilon) {
    return nearestInt;
  }
  return Number(val.toFixed(4));
}

export interface ExtremaValidationResult {
  validExtrema: MappedGraphPoint[];
  invalidExtrema: MappedGraphPoint[];
  correctionsCount: number;
}

/**
 * Bộ kiểm tra (Validator) đối chiếu tọa độ các điểm cực trị truyền vào với các giá trị
 * được tính toán trực tiếp từ hàm số y(x), đảm bảo điểm cực đại/cực tiểu luôn nằm 100% chính xác
 * trên đường cong và khớp đúng vị trí ô lưới tọa độ.
 */
export function validateExtremaCoordinates(
  extrema: MappedGraphPoint[],
  evalYFunc: (xVal: number) => number | null,
  gridBounds: { minX: number; maxX: number; minY: number; maxY: number } = { minX: -6.5, maxX: 6.5, minY: -6.5, maxY: 6.5 }
): ExtremaValidationResult {
  const validExtrema: MappedGraphPoint[] = [];
  const invalidExtrema: MappedGraphPoint[] = [];
  let correctionsCount = 0;

  if (!Array.isArray(extrema)) {
    return { validExtrema: [], invalidExtrema: [], correctionsCount: 0 };
  }

  extrema.forEach(pt => {
    const snappedX = snapCoordinateToGrid(pt.x);
    const expectedY = evalYFunc(snappedX);

    if (expectedY !== null && isFinite(expectedY) && !isNaN(expectedY)) {
      const snappedExpectedY = snapCoordinateToGrid(expectedY);
      const diffY = Math.abs(pt.y - snappedExpectedY);

      // Nếu y truyền vào sai lệch so với y(x) tính từ hàm số -> tự động hiệu chỉnh chính xác
      let finalY = pt.y;
      if (diffY > 0.05) {
        finalY = snappedExpectedY;
        correctionsCount++;
        invalidExtrema.push({ ...pt });
      }

      if (
        snappedX >= gridBounds.minX && snappedX <= gridBounds.maxX &&
        finalY >= gridBounds.minY && finalY <= gridBounds.maxY
      ) {
        validExtrema.push({
          x: snappedX,
          y: finalY,
          label: pt.label,
          isExtremum: true,
          isIntercept: pt.isIntercept
        });
      }
    } else {
      if (
        snappedX >= gridBounds.minX && snappedX <= gridBounds.maxX &&
        pt.y >= gridBounds.minY && pt.y <= gridBounds.maxY
      ) {
        validExtrema.push({
          ...pt,
          x: snappedX,
          y: snapCoordinateToGrid(pt.y)
        });
      } else {
        invalidExtrema.push(pt);
      }
    }
  });

  return { validExtrema, invalidExtrema, correctionsCount };
}

/**
 * Hàm ánh xạ dữ liệu hợp nhất (Unified Data-Mapping Function)
 * Tự động đồng bộ chính xác 100% tọa độ điểm cực trị (min/max), đường tiệm cận, điểm cắt
 * giữa thuộc tính toán học trong đề bài và khung vẽ vector SVG, khử nhiễu sai số điểm nổi.
 */
/**
 * Chuẩn hóa biểu thức toán học từ LaTeX (kể cả lồng ngoặc như \frac{x^{2}+2x-3}{x-2}, \dfrac, \sqrt, \ln, \sin...)
 * sang biểu thức đại số sạch để phân tích cực trị, tiệm cận và tính giá trị bằng mathjs.
 */
function normalizeLatexMathExpression(expr: string): string {
  let s = (expr || '').trim()
    .replace(/\$/g, '')
    .replace(/\\(?:left|right|displaystyle|textstyle|limits)\b/g, '')
    .replace(/\\,|\\;|\\!|\\quad|\\qquad/g, '')
    .replace(/\s+/g, '')
    .replace(/^y\s*=\s*/i, '')
    .replace(/^[fgh]\([a-z]\)\s*=\s*/i, '')
    .replace(/\\(?:d|t)?frac\b/g, '\\frac')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/[−–—]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4');

  // Chuyển số mũ có dấu ngoặc nhọn trước khi xử lý \frac để không làm vỡ \frac{x^{2}+2x-3}{x-2}
  for (let i = 0; i < 4; i++) {
    const next = s
      .replace(/([a-zA-Z0-9\)\]])\^\{([^{}]+)\}/g, '$1^($2)')
      .replace(/([a-zA-Z])\{(\d+)\}/g, '$1^$2');
    if (next === s) break;
    s = next;
  }

  // Xử lý \sqrt[n]{...} và \sqrt{...} cân bằng ngoặc
  for (let i = 0; i < 6; i++) {
    const next = s
      .replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, '(($2)^(1/($1)))')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
    if (next === s) break;
    s = next;
  }

  // Chuyển \frac{num}{den} cân bằng ngoặc nhọn (hỗ trợ ngoặc lồng)
  let fracGuard = 0;
  while (s.includes('\\frac') && fracGuard++ < 12) {
    const idx = s.indexOf('\\frac');
    let pos = idx + 5;
    if (s[pos] !== '{') break;
    let depth = 0;
    let numEnd = -1;
    for (let i = pos; i < s.length; i++) {
      if (s[i] === '{') depth++;
      else if (s[i] === '}') {
        depth--;
        if (depth === 0) {
          numEnd = i;
          break;
        }
      }
    }
    if (numEnd === -1) break;
    const num = s.slice(pos + 1, numEnd);
    const denStart = numEnd + 1;
    if (s[denStart] !== '{') break;
    depth = 0;
    let denEnd = -1;
    for (let i = denStart; i < s.length; i++) {
      if (s[i] === '{') depth++;
      else if (s[i] === '}') {
        depth--;
        if (depth === 0) {
          denEnd = i;
          break;
        }
      }
    }
    if (denEnd === -1) break;
    const den = s.slice(denStart + 1, denEnd);
    s = s.slice(0, idx) + `((${num})/(${den}))` + s.slice(denEnd + 1);
  }

  // Chuyển các hàm chuẩn LaTeX sang cú pháp mathjs
  s = s
    .replace(/\\ln\b/g, 'log')
    .replace(/\\log_\{([^{}]+)\}\(([^)]+)\)/g, '(log($2)/log($1))')
    .replace(/\\log_(\d+)\(([^)]+)\)/g, '(log($2)/log($1))')
    .replace(/\\log\b/g, 'log10')
    .replace(/\\sin\b/g, 'sin')
    .replace(/\\cos\b/g, 'cos')
    .replace(/\\tan\b/g, 'tan')
    .replace(/\\cot\b/g, 'cot')
    .replace(/\\pi\b/g, 'pi')
    .replace(/\|([^|]+)\|/g, 'abs($1)')
    .replace(/\{([^{}]+)\}/g, '($1)');

  // Đơn giản hóa ngoặc đơn dư ở số mũ đơn giản: x^(2) -> x^2
  s = s.replace(/\^\((\d+)\)/g, '^$1');
  return s;
}

/**
 * Kiểm tra chuỗi biểu thức có thực sự là công thức hàm số giải tích vẽ được theo biến x hay không.
 * Loại bỏ các trường hợp gây đồ thị đường thẳng phẳng y = 0 như "f(x)", "0", "f'(x)", chữ tiếng Việt...
 */
function isPlottableAlgebraicExpression(expr: string): boolean {
  if (!expr || typeof expr !== 'string') return false;
  const trimmed = expr.trim().replace(/^\$+|\$+$/g, '').trim();
  if (trimmed.length < 1 || trimmed.length > 140) return false;
  if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(trimmed)) return false;
  if (/(?:nào\s*dưới\s*đây|cho\s*trước|đồng\s*biến|nghịch\s*biến|liên\s*tục|xác\s*định|trục\s*hoành|hình\s*thang|diện\s*tích|nguyên\s*hàm|tích\s*phân)/i.test(trimmed)) {
    return false;
  }
  const stripped = trimmed
    .replace(/\s+/g, '')
    .replace(/^y=/i, '')
    .replace(/^[fgh]'?\([a-z]\)=/i, '');
  if (!stripped) return false;
  if (/^[+-]?\d*(?:\*?[a-z])?\.?[fgh]'?\(x\)$/i.test(stripped)) return false;
  if (/^[fgh]'?\(x\)/i.test(stripped) && !/\d/.test(stripped)) return false;
  if (/^[+-]?\d+(?:\.\d+)?$/.test(stripped)) return false;
  if (/^[a-wyz]$/i.test(stripped)) return false;
  if (!/[xX]/.test(stripped)) return false;
  if (/[<>≤≥=]|\\int|\\sum|\\lim|\\in|\\forall|\\exists/.test(stripped)) return false;
  return true;
}

/**
 * Vẽ nhãn số / phân số chuẩn SGK bằng vector SVG thuần (<text> + <line> gạch phân số),
 * TUYỆT ĐỐI không xuất chuỗi LaTeX thô như "-\frac{1}{3}" hay "\frac{3}{2}" vào thẻ <text>.
 */
function renderSvgGraphNumberLabel(val: number, x: number, y: number, color: string = '#dc2626'): string {
  const halo = `paint-order="stroke" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round"`;
  if (Math.abs(val - Math.round(val)) < 1e-4) {
    return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" font-family="'Times New Roman', Times, serif" font-size="12" font-weight="bold" fill="${color}" ${halo}>${Math.round(val)}</text>`;
  }

  for (let d = 2; d <= 12; d++) {
    const nRaw = val * d;
    if (Math.abs(nRaw - Math.round(nRaw)) < 1e-3) {
      let n = Math.round(nRaw);
      const isNeg = n < 0;
      n = Math.abs(n);
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      const g = gcd(n, d);
      const num = n / g;
      const den = d / g;
      if (den === 1) {
        return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" font-family="'Times New Roman', Times, serif" font-size="12" font-weight="bold" fill="${color}" ${halo}>${isNeg ? -num : num}</text>`;
      }
      const signOffset = isNeg ? 7.5 : 0;
      const maxDigits = Math.max(String(num).length, String(den).length);
      const barHalfW = maxDigits > 1 ? 8.5 : 5.5;
      const fracCenterX = x + signOffset + barHalfW;
      const parts: string[] = [];
      if (isNeg) {
        parts.push(
          `<text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" font-family="'Times New Roman', Times, serif" font-size="12" font-weight="bold" fill="${color}" ${halo}>−</text>`
        );
      }
      parts.push(
        `<text x="${fracCenterX.toFixed(1)}" y="${(y - 2.5).toFixed(1)}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="10.5" font-weight="bold" fill="${color}" ${halo}>${num}</text>`,
        `<line x1="${(fracCenterX - barHalfW).toFixed(1)}" y1="${(y + 0.2).toFixed(1)}" x2="${(fracCenterX + barHalfW).toFixed(1)}" y2="${(y + 0.2).toFixed(1)}" stroke="#ffffff" stroke-width="3" />`,
        `<line x1="${(fracCenterX - barHalfW).toFixed(1)}" y1="${(y + 0.2).toFixed(1)}" x2="${(fracCenterX + barHalfW).toFixed(1)}" y2="${(y + 0.2).toFixed(1)}" stroke="${color}" stroke-width="1.15" />`,
        `<text x="${fracCenterX.toFixed(1)}" y="${(y + 10.2).toFixed(1)}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="10.5" font-weight="bold" fill="${color}" ${halo}>${den}</text>`
      );
      return `<g class="svg-frac-label">${parts.join('')}</g>`;
    }
  }

  return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" font-family="'Times New Roman', Times, serif" font-size="12" font-weight="bold" fill="${color}" ${halo}>${Number(val.toFixed(2))}</text>`;
}

export function mapMathPropertiesToSvgCoordinates(expression: string, contextBlock?: string): MappedGraphProperties {
  let clean = normalizeLatexMathExpression(expression);

  let xAsymptote: number | null = null;
  let yAsymptote: number | null = null;
  let slantAsymptote: { m: number; n: number } | null = null;
  const extrema: MappedGraphPoint[] = [];
  const intercepts: MappedGraphPoint[] = [];

  const analyzeRationalAsymptotes = (exprStr: string) => {
    xAsymptote = null;
    yAsymptote = null;
    slantAsymptote = null;
    if (!exprStr.includes('/')) return;
    const stripOuterParens = (s: string) => {
      let cur = s.trim();
      while (cur.startsWith('(') && cur.endsWith(')')) {
        let d = 0;
        let balanced = true;
        for (let i = 0; i < cur.length; i++) {
          if (cur[i] === '(') d++;
          else if (cur[i] === ')') d--;
          if (d === 0 && i < cur.length - 1) {
            balanced = false;
            break;
          }
        }
        if (balanced) cur = cur.slice(1, -1).trim();
        else break;
      }
      return cur;
    };
    const unwrapped = stripOuterParens(exprStr);
    let depth = 0;
    let slashIndex = -1;
    for (let i = 0; i < unwrapped.length; i++) {
      if (unwrapped[i] === '(') depth++;
      else if (unwrapped[i] === ')') depth = Math.max(0, depth - 1);
      else if (unwrapped[i] === '/' && depth === 0) {
        slashIndex = i;
        break;
      }
    }
    if (slashIndex === -1) slashIndex = unwrapped.indexOf('/');
    const numPart = stripOuterParens(unwrapped.substring(0, slashIndex));
    const denPart = stripOuterParens(unwrapped.substring(slashIndex + 1));
    const numCoeffs = parsePolynomialCoeffs(numPart);
    const denCoeffs = parsePolynomialCoeffs(denPart);
    if (denCoeffs[1] && denCoeffs[1] !== 0) {
      xAsymptote = snapCoordinateToGrid(-(denCoeffs[0] || 0) / denCoeffs[1]);
      if (numCoeffs[2] === undefined || numCoeffs[2] === 0) {
        yAsymptote = snapCoordinateToGrid((numCoeffs[1] || 0) / denCoeffs[1]);
      } else if (numCoeffs[2]) {
        const d = denCoeffs[1];
        const e = denCoeffs[0] || 0;
        const a = numCoeffs[2];
        const b = numCoeffs[1] || 0;
        const c = numCoeffs[0] || 0;
        const m = snapCoordinateToGrid(a / d);
        const n = snapCoordinateToGrid((b * d - a * e) / (d * d));
        slantAsymptote = { m, n };
        const qa = a * d;
        const qb = 2 * a * e;
        const qc = b * e - c * d;
        const delta = qb * qb - 4 * qa * qc;
        if (delta > 1e-6 && Math.abs(qa) > 1e-6) {
          const r1 = (-qb - Math.sqrt(delta)) / (2 * qa);
          const r2 = (-qb + Math.sqrt(delta)) / (2 * qa);
          [r1, r2].forEach((rx) => {
            const denom = d * rx + e;
            if (Math.abs(denom) > 1e-4) {
              const ry = (a * rx * rx + b * rx + c) / denom;
              if (isFinite(ry) && Math.abs(rx) <= 12 && Math.abs(ry) <= 18) {
                extrema.push({
                  x: snapCoordinateToGrid(rx, 1e-2),
                  y: snapCoordinateToGrid(ry, 1e-2),
                  isExtremum: true
                });
              }
            }
          });
        }
      }
    }
  };

  // 1. Phân tích Tiệm cận (Asymptotes)
  analyzeRationalAsymptotes(clean);

  // 2. Trích xuất Cực trị từ BBT và công thức
  const bbtData = analyzeFunctionToBbt(clean);
  if (bbtData && Array.isArray(bbtData.points)) {
    bbtData.points.forEach(pt => {
      if (pt.yPrime === '0' && pt.x && pt.yVal) {
        const parseNum = (s: string) => {
          const cleaned = s.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/, '$1/$2');
          if (cleaned.includes('/')) {
            const [a, b] = cleaned.split('/').map(Number);
            return b ? a / b : NaN;
          }
          return parseFloat(cleaned);
        };
        const numX = snapCoordinateToGrid(parseNum(pt.x));
        const numY = snapCoordinateToGrid(parseNum(pt.yVal));
        if (!isNaN(numX) && !isNaN(numY) && Math.abs(numX) <= 10 && Math.abs(numY) <= 16) {
          if (!extrema.some(e => Math.abs(e.x - numX) < 1e-2 && Math.abs(e.y - numY) < 1e-2)) {
            extrema.push({
              x: numX,
              y: numY,
              isExtremum: true,
              label: pt.yPosition === 'top' ? 'Max' : 'Min'
            });
          }
        }
      }
    });
  }

  // Trích xuất điểm đặc biệt từ ngữ cảnh đề bài nếu có
  if (contextBlock) {
    const ptMatches = Array.from(contextBlock.matchAll(/\(\s*([-–—]?\d+(?:\.\d+)?)\s*;\s*([-–—]?\d+(?:\.\d+)?)\s*\)/g));
    ptMatches.forEach(m => {
      const px = snapCoordinateToGrid(parseFloat(m[1].replace(/[−–—]/g, '-')));
      const py = snapCoordinateToGrid(parseFloat(m[2].replace(/[−–—]/g, '-')));
      if (!isNaN(px) && !isNaN(py) && Math.abs(px) <= 10 && Math.abs(py) <= 14) {
        if (!extrema.some(e => Math.abs(e.x - px) < 1e-3 && Math.abs(e.y - py) < 1e-3)) {
          extrema.push({ x: px, y: py, isExtremum: true });
        }
      }
    });
  }

  // 3. Tự động giải hệ số hàm tham số tổng quát (ax^3+bx^2+cx+d, (ax+b)/(cx+d)...) — TUYỆT ĐỐI KHÔNG nhầm hằng số Euler e (e^x, ex, exp) là tham số!
  const cleanedNoFns = clean
    .replace(/\b(?:exp|sin|cos|tan|cot|log10|log|ln|sqrt|abs|pi)\b/gi, '')
    .replace(/(?:^|[+\-*/(\d])e(?=\^|\*?x|$|[+\-*/)])/gi, '');
  const hasSymbolicParams = /(?:^|[+\-*/(])[a-df-kmnp-wz]\*?x/i.test(cleanedNoFns);
  if (hasSymbolicParams) {
    const isCubic = /x\^3|bậc\s*ba/i.test(clean + ' ' + (contextBlock || ''));
    if (isCubic && extrema.length >= 2) {
      const sortedPts = [...extrema].sort((p1, p2) => p1.x - p2.x);
      const p1 = sortedPts[0];
      const p2 = sortedPts[1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      if (Math.abs(dx) > 1e-3) {
        const aVal = snapCoordinateToGrid(-2 * dy / Math.pow(dx, 3));
        const bVal = snapCoordinateToGrid(-1.5 * aVal * (p1.x + p2.x));
        const cVal = snapCoordinateToGrid(3 * aVal * p1.x * p2.x);
        const dVal = snapCoordinateToGrid(p1.y - (aVal * Math.pow(p1.x, 3) + bVal * Math.pow(p1.x, 2) + cVal * p1.x));
        clean = `${aVal}*x^3 + (${bVal})*x^2 + (${cVal})*x + (${dVal})`;
      } else {
        clean = '';
      }
    } else {
      // Không bịa công thức giả (x+1, x^3-3x...) khi hàm có tham số chưa xác định
      clean = '';
    }
  }

  return {
    formula: clean,
    xAsymptote,
    yAsymptote,
    slantAsymptote,
    extrema,
    intercepts
  };
}

/**
 * Sinh đồ thị hàm số vector SVG chuẩn SGK Toán 10, 11, 12 GDPT 2018
 * Hiển thị đầy đủ hệ trục Oxy, điểm cực trị, tiệm cận nét đứt và đường cong sắc nét
 */
export function generateFunctionGraphSvg(
  expression: string,
  contextBlock?: string,
  secondaryExpressions?: string[]
): string | null {
  try {
    const mapped = mapMathPropertiesToSvgCoordinates(expression, contextBlock);
    let currentExpr = mapped.formula;
    if (!currentExpr) return null;

    const extraExprs: Array<{ raw: string; clean: string }> = (secondaryExpressions || [])
      .map((raw) => ({ raw: raw.trim(), clean: normalizeLatexMathExpression(raw) }))
      .filter((item) => Boolean(item.clean));

    const width = 420;
    const height = 300;
    const originX = 210;

    // Phân tích khoảng giá trị Y cần hiển thị dựa trên cực trị, tiệm cận, điểm đặc biệt
    let maxYNeeded = 5;
    let minYNeeded = -5;
    if (mapped.extrema && mapped.extrema.length > 0) {
      mapped.extrema.forEach(pt => {
        if (isFinite(pt.y)) {
          if (pt.y + 1.5 > maxYNeeded) maxYNeeded = pt.y + 1.5;
          if (pt.y - 1.5 < minYNeeded) minYNeeded = pt.y - 1.5;
        }
      });
    }
    if (mapped.yAsymptote !== null && isFinite(mapped.yAsymptote)) {
      if (mapped.yAsymptote + 2 > maxYNeeded) maxYNeeded = mapped.yAsymptote + 2;
      if (mapped.yAsymptote - 2 < minYNeeded) minYNeeded = mapped.yAsymptote - 2;
    }
    if (mapped.slantAsymptote !== null && mapped.xAsymptote !== null) {
      const yCenter = mapped.slantAsymptote.m * mapped.xAsymptote + mapped.slantAsymptote.n;
      if (isFinite(yCenter)) {
        if (yCenter + 5.5 > maxYNeeded) maxYNeeded = yCenter + 5.5;
        if (yCenter - 5.5 < minYNeeded) minYNeeded = yCenter - 5.5;
      }
    }

    const ySpan = Math.max(10, maxYNeeded - minYNeeded + 1.5);
    let scale = 26;
    if (ySpan > 10) {
      scale = Math.max(13, Math.min(24, Math.floor((height - 36) / ySpan)));
    }
    const midY = (maxYNeeded + minYNeeded) / 2;
    let originY = 150;
    if (Math.abs(midY) > 0.5) {
      originY = Math.max(75, Math.min(235, Math.round(150 + midY * scale * 0.65)));
    }

    const toSvgX = (x: number) => snapCoordinateToGrid(originX + x * scale, 1e-2);
    const toSvgY = (y: number) => snapCoordinateToGrid(originY - y * scale, 1e-2);

    const sanitizeExprForMathJs = (expr: string): string => {
      let clean = normalizeLatexMathExpression(expr);
      const fnNames = ['log10', 'sqrt', 'sin', 'cos', 'tan', 'cot', 'log', 'exp', 'abs', 'pi'];
      fnNames.forEach((fn, idx) => {
        clean = clean.replace(new RegExp(`\\b${fn}\\b`, 'g'), String.fromCharCode(0xe200 + idx));
      });
      clean = clean
        .replace(/(\d)([a-zA-Z\uE200-\uE20F])/g, '$1*$2')
        .replace(/([a-wA-WyYzZ])([xX])/g, '$1*$2')
        .replace(/([xX])([a-wA-WyYzZ\uE200-\uE20F])/g, '$1*$2')
        .replace(/\)\s*\(/g, ')*(')
        .replace(/(\d)\s*\(/g, '$1*(')
        .replace(/\)\s*([a-zA-Z\uE200-\uE20F])/g, ')*$1');
      fnNames.forEach((fn, idx) => {
        clean = clean.replace(new RegExp(String.fromCharCode(0xe200 + idx), 'g'), fn);
      });
      return clean;
    };

    const evalY = (xVal: number, exprStr: string): number | null => {
      try {
        // 1. High-precision recursive-descent parser first (handles -x^2 = -(x^2), \frac, \sqrt, \sin, \ln, e^x, ex, |x|, etc.)
        const directVal = evaluateMathExpression(exprStr, xVal);
        if (typeof directVal === 'number' && !isNaN(directVal) && isFinite(directVal)) {
          return directVal;
        }

        const cleanExpr = sanitizeExprForMathJs(exprStr);
        if (!cleanExpr) return null;
        try {
          const scope = { x: xVal, X: xVal, e: Math.E, pi: Math.PI };
          const val = evaluate(cleanExpr, scope);
          if (typeof val === 'number' && !isNaN(val) && isFinite(val)) {
            return val;
          }
        } catch (e) {}

        if (cleanExpr.includes('/')) {
          const parts = cleanExpr.split('/');
          if (parts.length === 2) {
            const numCoeffs = parsePolynomialCoeffs(parts[0].replace(/^\(+|\)+$/g, ''));
            const denCoeffs = parsePolynomialCoeffs(parts[1].replace(/^\(+|\)+$/g, ''));
            const hasNum = Object.keys(numCoeffs).length > 0;
            const hasDen = Object.keys(denCoeffs).length > 0;
            if (hasNum && hasDen) {
              const num = (numCoeffs[2] || 0) * xVal * xVal + (numCoeffs[1] || 0) * xVal + (numCoeffs[0] || 0);
              const den = (denCoeffs[1] || 0) * xVal + (denCoeffs[0] || 0);
              if (Math.abs(den) < 1e-4) return null;
              return num / den;
            }
          }
        }

        if (isPlottableAlgebraicExpression(exprStr)) {
          const coeffs = parsePolynomialCoeffs(cleanExpr);
          let res = 0;
          let hasNonZeroVarCoeff = false;
          for (let p = 0; p <= 4; p++) {
            if (coeffs[p] !== undefined) {
              res += coeffs[p] * Math.pow(xVal, p);
              if (p >= 1 && Math.abs(coeffs[p]) > 1e-9) hasNonZeroVarCoeff = true;
            }
          }
          if (hasNonZeroVarCoeff) return res;
        }

        return null;
      } catch (e) {
        return null;
      }
    };

    const minX = -Math.floor((originX - 15) / scale) - 0.5;
    const maxX = Math.floor((width - originX - 15) / scale) + 0.5;
    const step = 0.04;
    let pathD = '';
    let validPointsCount = 0;
    let minPlottedY = Infinity;
    let maxPlottedY = -Infinity;

    let xAsym: number | null = mapped.xAsymptote;
    let yAsym: number | null = mapped.yAsymptote;
    let slantAsym: { m: number; n: number } | null = mapped.slantAsymptote;
    let activeExtrema: MappedGraphPoint[] = [...(mapped.extrema || [])];

    let inSubpath = false;
    for (let xVal = minX; xVal <= maxX; xVal += step) {
      if (xAsym !== null && Math.abs(xVal - xAsym) < 0.12) {
        inSubpath = false;
        continue;
      }
      const yVal = evalY(xVal, currentExpr);
      if (yVal === null || isNaN(yVal) || !isFinite(yVal)) {
        inSubpath = false;
        continue;
      }

      const sx = toSvgX(xVal);
      const sy = toSvgY(yVal);

      if (sx < 8 || sx > width - 8 || sy < 8 || sy > height - 8) {
        inSubpath = false;
        continue;
      }

      if (yVal < minPlottedY) minPlottedY = yVal;
      if (yVal > maxPlottedY) maxPlottedY = yVal;

      if (!inSubpath) {
        pathD += ` M ${sx.toFixed(1)} ${sy.toFixed(1)}`;
        inSubpath = true;
      } else {
        pathD += ` L ${sx.toFixed(1)} ${sy.toFixed(1)}`;
      }
      validPointsCount++;
    }

    const isExplicitConstantExpr = /^\s*[+-]?\d+(?:\.\d+)?\s*$/.test(currentExpr);
    const isDegenerateFlatCurve =
      !isExplicitConstantExpr &&
      (validPointsCount < 6 || !isFinite(minPlottedY) || !isFinite(maxPlottedY));

    // If initial viewport missed the ACTUAL function curve (e.g. y = x^2 + 12), auto-fit viewport to the REAL curve!
    // NEVER substitute an unrelated dummy curve (like x^3 - 3x) that contradicts the question!
    if (isDegenerateFlatCurve) {
      const sampleYs: number[] = [];
      for (let xVal = -5; xVal <= 5; xVal += 0.1) {
        if (xAsym !== null && Math.abs(xVal - xAsym) < 0.15) continue;
        const yVal = evalY(xVal, currentExpr);
        if (yVal !== null && isFinite(yVal) && Math.abs(yVal) < 500) {
          sampleYs.push(yVal);
        }
      }
      if (sampleYs.length >= 6) {
        sampleYs.sort((a, b) => a - b);
        const lo = sampleYs[Math.floor(sampleYs.length * 0.1)];
        const hi = sampleYs[Math.ceil(sampleYs.length * 0.9) - 1];
        const span = Math.max(4, hi - lo);
        const newScale = Math.max(4, Math.min(26, (height - 56) / (span * 1.25)));
        const newMidY = (lo + hi) / 2;
        scale = newScale;
        originY = Math.max(48, Math.min(height - 48, Math.round(height / 2 + newMidY * scale)));

        pathD = '';
        validPointsCount = 0;
        minPlottedY = Infinity;
        maxPlottedY = -Infinity;
        inSubpath = false;
        const adjMinX = -Math.floor((originX - 15) / scale) - 0.5;
        const adjMaxX = Math.floor((width - originX - 15) / scale) + 0.5;
        const adjStep = Math.max(0.02, (adjMaxX - adjMinX) / 220);
        for (let xVal = adjMinX; xVal <= adjMaxX; xVal += adjStep) {
          if (xAsym !== null && Math.abs(xVal - xAsym) < 0.12) {
            inSubpath = false;
            continue;
          }
          const yVal = evalY(xVal, currentExpr);
          if (yVal === null || !isFinite(yVal)) {
            inSubpath = false;
            continue;
          }
          const sx = snapCoordinateToGrid(originX + xVal * scale, 1e-2);
          const sy = snapCoordinateToGrid(originY - yVal * scale, 1e-2);
          if (sx < 8 || sx > width - 8 || sy < 8 || sy > height - 8) {
            inSubpath = false;
            continue;
          }
          if (yVal < minPlottedY) minPlottedY = yVal;
          if (yVal > maxPlottedY) maxPlottedY = yVal;
          if (!inSubpath) {
            pathD += ` M ${sx.toFixed(1)} ${sy.toFixed(1)}`;
            inSubpath = true;
          } else {
            pathD += ` L ${sx.toFixed(1)} ${sy.toFixed(1)}`;
          }
          validPointsCount++;
        }
      }
    }

    // ZERO EMPTY AXES GUARANTEE: Never return axes without an actual plotted function curve!
    if (!pathD.trim() || validPointsCount < 4) {
      return null;
    }

    const svgParts: string[] = [];

    // Grid definition (khớp 100% từng đơn vị với hệ trục và gốc O)
    svgParts.push(`<defs>
      <pattern id="graph-grid" width="${scale}" height="${scale}" patternUnits="userSpaceOnUse" x="${originX}" y="${originY}">
        <path d="M ${scale} 0 L 0 0 0 ${scale}" fill="none" stroke="#f1f5f9" stroke-width="1" />
      </pattern>
      <marker id="graph-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#1e293b" />
      </marker>
    </defs>`);

    // Background grid
    svgParts.push(`<rect width="${width}" height="${height}" fill="#ffffff" />`);
    svgParts.push(`<rect width="${width}" height="${height}" fill="url(#graph-grid)" />`);

    // Asymptotes
    if (xAsym !== null && isFinite(xAsym)) {
      const sx = toSvgX(xAsym);
      if (sx > 10 && sx < width - 10) {
        svgParts.push(`<line x1="${sx.toFixed(1)}" y1="8" x2="${sx.toFixed(1)}" y2="${height - 8}" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="5,4" />`);
        svgParts.push(`<line x1="${sx.toFixed(1)}" y1="${originY - 4}" x2="${sx.toFixed(1)}" y2="${originY + 4}" stroke="#dc2626" stroke-width="1.5" />`);
      }
    }
    if (yAsym !== null && isFinite(yAsym)) {
      const sy = toSvgY(yAsym);
      if (sy > 10 && sy < height - 10) {
        svgParts.push(`<line x1="8" y1="${sy.toFixed(1)}" x2="${width - 8}" y2="${sy.toFixed(1)}" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="5,4" />`);
        svgParts.push(`<line x1="${originX - 4}" y1="${sy.toFixed(1)}" x2="${originX + 4}" y2="${sy.toFixed(1)}" stroke="#dc2626" stroke-width="1.5" />`);
      }
    }
    if (slantAsym !== null && isFinite(slantAsym.m) && isFinite(slantAsym.n)) {
      const sx1 = toSvgX(minX);
      const sy1 = toSvgY(slantAsym.m * minX + slantAsym.n);
      const sx2 = toSvgX(maxX);
      const sy2 = toSvgY(slantAsym.m * maxX + slantAsym.n);
      svgParts.push(`<line x1="${sx1.toFixed(1)}" y1="${sy1.toFixed(1)}" x2="${sx2.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="5,4" />`);
    }
    // Tâm đối xứng I (giao điểm hai đường tiệm cận)
    if (xAsym !== null && isFinite(xAsym)) {
      let yCenter: number | null = null;
      if (yAsym !== null && isFinite(yAsym)) yCenter = yAsym;
      else if (slantAsym !== null) yCenter = slantAsym.m * xAsym + slantAsym.n;
      if (yCenter !== null && isFinite(yCenter)) {
        const ix = toSvgX(xAsym);
        const iy = toSvgY(yCenter);
        if (ix >= 10 && ix <= width - 10 && iy >= 10 && iy <= height - 10) {
          svgParts.push(`<circle cx="${ix.toFixed(1)}" cy="${iy.toFixed(1)}" r="3.2" fill="#dc2626" />`);
          svgParts.push(`<text x="${(ix + 6).toFixed(1)}" y="${(iy - 6).toFixed(1)}" font-family="'Times New Roman', Times, serif" font-size="14" font-weight="bold" font-style="italic" fill="#dc2626">I</text>`);
        }
      }
    }

    // Axes
    svgParts.push(`<line x1="12" y1="${originY}" x2="${width - 12}" y2="${originY}" stroke="#1e293b" stroke-width="1.5" marker-end="url(#graph-arrow)" />`);
    svgParts.push(`<line x1="${originX}" y1="${height - 12}" x2="${originX}" y2="12" stroke="#1e293b" stroke-width="1.5" marker-end="url(#graph-arrow)" />`);

    // Origin and axis labels
    svgParts.push(`<text x="${originX - 12}" y="${originY + 16}" font-family="'Times New Roman', Times, serif" font-size="14" font-style="italic" fill="#0f172a">O</text>`);
    svgParts.push(`<text x="${width - 16}" y="${originY + 18}" font-family="'Times New Roman', Times, serif" font-size="15" font-style="italic" fill="#0f172a">x</text>`);
    svgParts.push(`<text x="${originX - 16}" y="16" font-family="'Times New Roman', Times, serif" font-size="15" font-style="italic" fill="#0f172a">y</text>`);

    // Tick marks on axes
    const minTickX = Math.ceil((15 - originX) / scale);
    const maxTickX = Math.floor((width - 15 - originX) / scale);
    const tickLabelStep = scale < 17 ? 2 : 1;
    for (let u = minTickX; u <= maxTickX; u++) {
      if (u === 0) continue;
      const tx = toSvgX(u);
      if (tx > 15 && tx < width - 15) {
        svgParts.push(`<line x1="${tx}" y1="${originY - 3}" x2="${tx}" y2="${originY + 3}" stroke="#1e293b" stroke-width="1" />`);
        if (Math.abs(u) <= 4 && (u % tickLabelStep === 0 || Math.abs(u) === 1)) {
          svgParts.push(`<text x="${tx}" y="${originY + 16}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="11.5" fill="#475569">${u}</text>`);
        }
      }
    }

    const minTickY = Math.ceil((originY - (height - 15)) / scale);
    const maxTickY = Math.floor((originY - 15) / scale);
    for (let u = minTickY; u <= maxTickY; u++) {
      if (u === 0) continue;
      const ty = toSvgY(u);
      if (ty > 15 && ty < height - 15) {
        svgParts.push(`<line x1="${originX - 3}" y1="${ty}" x2="${originX + 3}" y2="${ty}" stroke="#1e293b" stroke-width="1" />`);
        if ((Math.abs(u) <= 4 && u % tickLabelStep === 0) || (activeExtrema && activeExtrema.some(e => Math.abs(e.y - u) < 0.1))) {
          svgParts.push(`<text x="${originX - 8}" y="${ty + 4}" text-anchor="end" font-family="'Times New Roman', Times, serif" font-size="11.5" fill="#475569">${u}</text>`);
        }
      }
    }

    // Shade bounded planar region & draw secondary curves (e.g. y = x^2 - 2x và y = x, or y = e^x with x = 0, x = 1)
    const isBoundedAreaContext =
      extraExprs.length > 0 ||
      /(?:diện\s*tích\s*hình\s*phẳng|hình\s*phẳng\s*giới\s*hạn|thể\s*tích\s*khối\s*tròn\s*xoay)/i.test(contextBlock || '');

    const verticalBounds: number[] = [];
    if (isBoundedAreaContext && contextBlock) {
      for (const xm of contextBlock.matchAll(/\bx\s*=\s*([-–—]?\d+(?:[.,]\d+)?)/gi)) {
        const v = parseFloat(xm[1].replace(/[−–—]/g, '-').replace(',', '.'));
        if (Number.isFinite(v) && !verticalBounds.some((b) => Math.abs(b - v) < 1e-6)) {
          verticalBounds.push(v);
        }
      }
      verticalBounds.sort((a, b) => a - b);
    }

    let shadeRange: [number, number] | null = null;
    const intersections: Array<{ x: number; y: number }> = [];
    if (extraExprs.length > 0) {
      const expr2 = extraExprs[0].clean;
      let prevX = minX;
      let prevDiff: number | null = null;
      for (let xv = minX; xv <= maxX; xv += 0.05) {
        const y1 = evalY(xv, currentExpr);
        const y2 = evalY(xv, expr2);
        if (y1 === null || y2 === null || !isFinite(y1) || !isFinite(y2)) {
          prevDiff = null;
          continue;
        }
        const diff = y1 - y2;
        if (Math.abs(diff) < 1e-4) {
          if (!intersections.some((pt) => Math.abs(pt.x - xv) < 0.12)) {
            intersections.push({ x: snapCoordinateToGrid(xv, 1e-2), y: snapCoordinateToGrid(y1, 1e-2) });
          }
        } else if (prevDiff !== null && prevDiff * diff < 0) {
          const t = Math.abs(prevDiff) / (Math.abs(prevDiff) + Math.abs(diff));
          const rx = prevX + t * (xv - prevX);
          const ry = evalY(rx, currentExpr);
          if (ry !== null && isFinite(ry) && !intersections.some((pt) => Math.abs(pt.x - rx) < 0.12)) {
            intersections.push({ x: snapCoordinateToGrid(rx, 1e-2), y: snapCoordinateToGrid(ry, 1e-2) });
          }
        }
        prevX = xv;
        prevDiff = diff;
      }
      if (verticalBounds.length >= 2) {
        shadeRange = [verticalBounds[0], verticalBounds[verticalBounds.length - 1]];
      } else if (intersections.length >= 2) {
        shadeRange = [intersections[0].x, intersections[intersections.length - 1].x];
      }
    } else if (isBoundedAreaContext && verticalBounds.length >= 2) {
      shadeRange = [verticalBounds[0], verticalBounds[verticalBounds.length - 1]];
    }

    if (shadeRange && shadeRange[1] > shadeRange[0]) {
      const [sA, sB] = shadeRange;
      const shadeN = 80;
      const topPts: string[] = [];
      const botPts: string[] = [];
      for (let i = 0; i <= shadeN; i++) {
        const xv = sA + ((sB - sA) * i) / shadeN;
        const y1 = evalY(xv, currentExpr);
        if (y1 === null || !isFinite(y1)) continue;
        const sx = toSvgX(xv);
        const sy1 = Math.max(8, Math.min(height - 8, toSvgY(y1)));
        topPts.push(`${topPts.length === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy1.toFixed(1)}`);
        const y2 = extraExprs.length > 0 ? evalY(xv, extraExprs[0].clean) : 0;
        if (y2 !== null && isFinite(y2)) {
          const sy2 = Math.max(8, Math.min(height - 8, toSvgY(y2)));
          botPts.unshift(`L ${sx.toFixed(1)} ${sy2.toFixed(1)}`);
        }
      }
      if (topPts.length >= 2 && botPts.length >= 2) {
        svgParts.push(`<path d="${topPts.join(' ')} ${botPts.join(' ')} Z" fill="#3b82f6" fill-opacity="0.18" stroke="none" />`);
      }
    }

    // Vertical boundary lines x = a, x = b for planar area problems
    for (const bx of verticalBounds) {
      if (Math.abs(bx) < 1e-6) continue; // x = 0 is Oy axis itself
      const sx = toSvgX(bx);
      if (sx > 12 && sx < width - 12) {
        svgParts.push(`<line x1="${sx.toFixed(1)}" y1="12" x2="${sx.toFixed(1)}" y2="${height - 12}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5,4" />`);
      }
    }

    // Vibrant royal blue primary curve
    if (pathD.trim()) {
      svgParts.push(`<path d="${pathD.trim()}" stroke="#2563eb" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" />`);
    }

    // Secondary curves (e.g. y = x alongside y = x^2 - 2x)
    const secondaryColors = ['#059669', '#dc2626', '#7c3aed'];
    extraExprs.forEach((sec, idx) => {
      let secPath = '';
      let secIn = false;
      for (let xVal = minX; xVal <= maxX; xVal += step) {
        const yVal = evalY(xVal, sec.clean);
        if (yVal === null || !isFinite(yVal)) {
          secIn = false;
          continue;
        }
        const sx = toSvgX(xVal);
        const sy = toSvgY(yVal);
        if (sx < 8 || sx > width - 8 || sy < 8 || sy > height - 8) {
          secIn = false;
          continue;
        }
        secPath += secIn ? ` L ${sx.toFixed(1)} ${sy.toFixed(1)}` : ` M ${sx.toFixed(1)} ${sy.toFixed(1)}`;
        secIn = true;
      }
      if (secPath.trim()) {
        svgParts.push(`<path d="${secPath.trim()}" stroke="${secondaryColors[idx % secondaryColors.length]}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" />`);
      }
    });

    // Highlight intersections between 2 curves
    intersections.forEach((pt) => {
      const px = toSvgX(pt.x);
      const py = toSvgY(pt.y);
      if (px > 12 && px < width - 12 && py > 12 && py < height - 12) {
        svgParts.push(`<line x1="${px}" y1="${originY}" x2="${px}" y2="${py}" stroke="#94a3b8" stroke-dasharray="3,3" stroke-width="1" />`);
        svgParts.push(`<line x1="${originX}" y1="${py}" x2="${px}" y2="${py}" stroke="#94a3b8" stroke-dasharray="3,3" stroke-width="1" />`);
        svgParts.push(`<circle cx="${px}" cy="${py}" r="3.6" fill="#dc2626" stroke="#ffffff" stroke-width="1.2" />`);
      }
    });

    // Clean legend badges when plotting multiple curves
    if (extraExprs.length > 0) {
      const formatBadgeExpr = (rawExpr: string) =>
        `y = ${rawExpr
          .replace(/^\$+|\$+$/g, '')
          .replace(/^y\s*=\s*/i, '')
          .replace(/\^2/g, '²')
          .replace(/\^3/g, '³')
          .replace(/\*/g, '')
          .trim()}`;
      const b1 = formatBadgeExpr(expression);
      const b2 = formatBadgeExpr(extraExprs[0].raw);
      svgParts.push(`<rect x="10" y="10" width="${Math.min(145, b1.length * 6.8 + 24)}" height="20" rx="4" fill="#eff6ff" stroke="#93c5fd" stroke-width="1" />`);
      svgParts.push(`<line x1="16" y1="20" x2="26" y2="20" stroke="#2563eb" stroke-width="2.2" />`);
      svgParts.push(`<text x="30" y="24" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" fill="#1e40af">${b1.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`);
      svgParts.push(`<rect x="10" y="34" width="${Math.min(145, b2.length * 6.8 + 24)}" height="20" rx="4" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="1" />`);
      svgParts.push(`<line x1="16" y1="44" x2="26" y2="44" stroke="#059669" stroke-width="2.2" />`);
      svgParts.push(`<text x="30" y="48" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" fill="#047857">${b2.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`);
    }

    // Key extreme points validated against mathematical function evalY
    const dynamicBounds = {
      minX: minTickX - 0.5,
      maxX: maxTickX + 0.5,
      minY: minTickY - 0.5,
      maxY: maxTickY + 0.5
    };
    const validationResult = validateExtremaCoordinates(activeExtrema, (x) => evalY(x, currentExpr), dynamicBounds);
    validationResult.validExtrema.forEach(pt => {
      const px = toSvgX(pt.x);
      const py = toSvgY(pt.y);
      if (px > 12 && px < width - 12 && py > 12 && py < height - 12) {
        svgParts.push(`<line x1="${px}" y1="${originY}" x2="${px}" y2="${py}" stroke="#64748b" stroke-dasharray="3,3" stroke-width="1" />`);
        svgParts.push(`<line x1="${originX}" y1="${py}" x2="${px}" y2="${py}" stroke="#64748b" stroke-dasharray="3,3" stroke-width="1" />`);
        svgParts.push(`<circle cx="${px}" cy="${py}" r="3.5" fill="#1e293b" />`);
      }
    });

    // Highlight explicit y-intercept (0, d) with crisp stacked SVG fraction label (never raw LaTeX)
    const yAt0 = evalY(0, currentExpr);
    if (yAt0 !== null && isFinite(yAt0) && Math.abs(yAt0) > 0.01) {
      const px = toSvgX(0);
      const py = toSvgY(yAt0);
      if (py > 16 && py < height - 16) {
        svgParts.push(`<line x1="${originX - 4}" y1="${py}" x2="${originX + 4}" y2="${py}" stroke="#dc2626" stroke-width="1.5" />`);
        svgParts.push(renderSvgGraphNumberLabel(yAt0, originX + 8, py, '#dc2626'));
        svgParts.push(`<circle cx="${px}" cy="${py}" r="3" fill="#dc2626" />`);
      }
    }

    const finalSvg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="max-w-full h-auto mx-auto my-3 drop-shadow-sm bg-white rounded-lg border border-slate-200">
      ${svgParts.join('\n      ')}
    </svg>`;
    if (isEmptyCoordinateAxesSvg(finalSvg)) return null;
    return finalSvg;
  } catch (e) {
    return null;
  }
}

/**
 * Interface cho kết quả xử lý AI Chỉnh sửa Đồ thị & BBT
 */
export interface AiFixResult {
  updatedContent: string;
  updatedSolution?: string;
  status: 'bbt_svg' | 'graph_svg' | 'both_svg' | 'teacher_annotation' | 'none';
  message: string;
}

/**
 * AI Chỉnh sửa Tự động Đồ thị & BBT chính xác 100%.
 * - Nếu nhận diện được công thức toán học: Tạo BBT / Đồ thị SVG vector 100% chính xác.
 * - Nếu là bài toán hàm ẩn / trừu tượng không có biểu thức đại số cố định: Chèn khối Chú thích dành cho GV.
 */
export function aiFixQuestionVisuals(content: string, solution?: string, options?: string[]): AiFixResult {
  if (!content) return { updatedContent: content || '', updatedSolution: solution || '', status: 'none', message: 'Nội dung câu hỏi rỗng.' };

  const mentionsBbt = /(bảng\s*biến\s*thiên|BBT|bbt|dấu\s*của\s*f'\(x\)|chiều\s*biến\s*thiên|khảo\s*sát\s*sự\s*biến\s*thiên)/i.test(content);
  const mentionsGraph = /(đồ\s*thị|hình\s*bên|hình\s*vẽ|như\s*hình|parabol|tiệm\s*cận)/i.test(content);

  // 1. Thử nhận diện công thức đại số cố định từ content, solution hoặc options
  let formulaMatch = content.match(/(?:y|f\(x\)|g\(x\))\s*=\s*([^,;.\n$\)]+)/i) || 
                       content.match(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+)/i) ||
                       (solution || '').match(/(?:y|f\(x\))\s*=\s*([^,;.\n$\)]+)/i);

  if (!formulaMatch && Array.isArray(options) && options.length > 0) {
    for (const opt of options) {
      const optM = opt.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) || opt.match(/(?:\$)?([^$]+)(?:\$)?/);
      if (optM && (optM[1].includes('x') || optM[1].includes('X')) && !/nào\s*dưới\s*đây/i.test(optM[1])) {
        formulaMatch = optM;
        break;
      }
    }
  }

  let updatedC = content;
  let updatedS = solution || '';

  if (formulaMatch && isPlottableAlgebraicExpression(formulaMatch[1])) {
    const formula = formulaMatch[1].trim();
    const bbtData = analyzeFunctionToBbt(formula);
    const graphSvg = generateFunctionGraphSvg(formula, content);

    let hasAdded = false;
    let currentStatus: 'bbt_svg' | 'graph_svg' | 'both_svg' | 'teacher_annotation' | 'none' = 'none';

    if (mentionsBbt && bbtData) {
      const bbtSvg = generateBbtSvg(bbtData);
      if (bbtSvg) {
        const base64 = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(bbtSvg)) : '';
        if (base64) {
          const snippet = `<svg-wrapper data-svg="${base64}"></svg-wrapper>`;
          updatedC = updatedC.replace(/<svg-wrapper[\s\S]*?<\/svg-wrapper>/gi, '').trim();
          updatedC = `${updatedC}\n\n<div class="my-3 text-center">${snippet}</div>\n\n`;
          currentStatus = 'bbt_svg';
          hasAdded = true;
        }
      }
    }

    if (mentionsGraph && graphSvg) {
      const base64Graph = typeof btoa !== 'undefined' ? btoa(encodeURIComponent(graphSvg)) : '';
      if (base64Graph) {
        const snippetGraph = `<svg-wrapper data-svg="${base64Graph}"></svg-wrapper>`;
        if (!hasAdded) {
          updatedC = updatedC.replace(/<svg-wrapper[\s\S]*?<\/svg-wrapper>/gi, '').trim();
          updatedC = `${updatedC}\n\n<div class="my-3 text-center">${snippetGraph}</div>\n\n`;
          currentStatus = 'graph_svg';
        } else {
          updatedC = `${updatedC}\n\n<div class="my-3 text-center">${snippetGraph}</div>\n\n`;
          currentStatus = 'both_svg';
        }
        hasAdded = true;
      }
    }

    if (hasAdded) {
      return {
        updatedContent: updatedC,
        updatedSolution: updatedS,
        status: currentStatus,
        message: `✨ AI đã tự động phân tích hàm số "${formula}" và chèn Đồ thị / BBT chính xác 100%!`
      };
    }
  }

  // 2. Nếu là bài toán hàm ẩn / tham số m / không giải được biểu thức duy nhất
  const isAbstractParameterProblem = /(chứa\s*tham\s*số|tham\s*số\s*m|hàm\s*ẩn|cho\s*hàm\s*số\s*y\s*=\s*f\(x\)\s*có|đồ\s*thị\s*của\s*hàm\s*số\s*y\s*=\s*f'\(x\))/i.test(content);

  if ((mentionsBbt || mentionsGraph) && isAbstractParameterProblem && !formulaMatch) {
    const teacherAnnotation = `<div class="my-3 p-3 bg-amber-50/90 border border-amber-300 rounded-xl text-amber-950 font-sans shadow-2xs no-print-border">
  <div class="flex items-center justify-between gap-2 mb-1">
    <div class="flex items-center gap-1.5 font-bold text-amber-900 text-xs sm:text-sm">
      <span class="text-base">📌</span>
      <span>CHÚ THÍCH HÌNH VẼ / BBT CHO GIÁO VIÊN:</span>
    </div>
    <span class="text-[10px] font-semibold uppercase px-2 py-0.5 bg-amber-200 text-amber-900 rounded-full">Hàm ẩn / Bổ sung hình</span>
  </div>
  <p class="text-xs text-amber-800 my-1 leading-relaxed">
    Đề bài yêu cầu hình minh họa cho hàm số $y=f(x)$ qua các điểm đặc biệt. Để đảm bảo <strong>tính chính xác 100%</strong> cho đề thi, Giáo viên có thể click vào nút <strong>"📈 BBT"</strong> hoặc <strong>"📊 Đồ thị"</strong> để chọn hình mẫu phù hợp hoặc tải hình thực tế lên.
  </p>
</div>`;

    if (!content.includes('CHÚ THÍCH HÌNH VẼ')) {
      updatedC = `${updatedC.trim()}\n\n${teacherAnnotation}\n\n`;
    }

    return {
      updatedContent: updatedC,
      updatedSolution: updatedS,
      status: 'teacher_annotation',
      message: '📌 Đã chèn Chú thích dành cho Giáo viên (do câu hỏi hàm ẩn/trừu tượng không có biểu thức cố định)!'
    };
  }

  // 3. Mặc định tự động hoàn thiện với autoEnrichTextWithVisuals
  const enriched = autoEnrichTextWithVisuals(content, false, options);
  return {
    updatedContent: enriched,
    updatedSolution: solution,
    status: enriched !== content ? 'bbt_svg' : 'none',
    message: enriched !== content ? '✨ AI đã chèn BBT/Đồ thị vector chuẩn SGK vào đề bài!' : 'Không cần thay đổi thêm.'
  };
}

/**
 * Tự động sinh dữ liệu BBT đại diện chuẩn SGK cho các câu hỏi tổng quát $y = f(x)$
 */
export function syntheticBbtFromQuestion(block: string, options?: string[]): BBTData {
  const isSignTable = /bảng\s*xét\s*dấu/i.test(block);
  const lower = (block + ' ' + (options || []).join(' ')).toLowerCase();

  // 1. Nếu câu hỏi về TIỆM CẬN, PHÂN THỨC HỮU TỶ hoặc có chứa phân thức:
  // TUYỆT ĐỐI KHÔNG sinh bảng bậc 3! Sinh bảng phân thức chuẩn với tiệm cận đứng và tiệm cận ngang!
  if (lower.includes('tiệm cận') || lower.includes('phân thức') || lower.includes('/') || lower.includes('bậc nhất trên bậc nhất') || /\\frac/i.test(block)) {
    const xMatch = block.match(/x\s*=\s*([-–—]?\d+)/i);
    const yMatch = block.match(/y\s*=\s*([-–—]?\d+)/i);
    const xAsym = xMatch ? xMatch[1].replace(/[−–—]/g, '-') : '1';
    const yAsym = yMatch ? yMatch[1].replace(/[−–—]/g, '-') : '2';

    const isNeg = lower.includes('nghịch biến') || lower.includes('nghich bien') || (block.match(/-/g) || []).length > (block.match(/\+/g) || []).length;
    const sign: '+' | '-' = isNeg ? '-' : '+';
    const trend: 'increasing' | 'decreasing' = isNeg ? 'decreasing' : 'increasing';

    return {
      functionName: 'y = f(x)',
      domainNote: 'Bảng biến thiên',
      points: [
        { x: '-\\infty', yVal: yAsym, yPosition: isNeg ? 'top' : 'bottom' },
        {
          x: xAsym,
          yPrime: '||',
          isAsymptote: true,
          yPosition: 'middle',
          yLeftVal: isNeg ? '-\\infty' : '+\\infty',
          yLeftPosition: isNeg ? 'bottom' : 'top',
          yRightVal: isNeg ? '+\\infty' : '-\\infty',
          yRightPosition: isNeg ? 'top' : 'bottom'
        },
        { x: '+\\infty', yVal: yAsym, yPosition: isNeg ? 'bottom' : 'top' }
      ],
      intervals: [
        { sign, trend },
        { sign, trend }
      ],
      showDerivative: true
    };
  }

  // 2. Nếu câu hỏi xác định trên đoạn đóng [a; b], ví dụ: liên tục trên [-2; 3]
  const domainMatch = block.match(/(?:trên\s*đoạn|liên\s*tục\s*trên)\s*\[\s*([-–—]?\d+)\s*;\s*([-–—]?\d+)\s*\]/i);
  let domainA: number | null = null;
  let domainB: number | null = null;
  if (domainMatch) {
    domainA = parseFloat(domainMatch[1].replace(/[−–—]/g, '-'));
    domainB = parseFloat(domainMatch[2].replace(/[−–—]/g, '-'));
  }

  const rawNumMatches = Array.from(block.matchAll(/(?<![a-zA-Z_\$\\])[-–—]?\d+(?:\.\d+)?(?![a-zA-Z0-9_\$])/g))
    .map(m => parseFloat(m[0].replace(/[−–—]/g, '-')))
    .filter(n => !isNaN(n) && Math.abs(n) <= 50);

  const sortedNums = Array.from(new Set(rawNumMatches)).sort((a, b) => a - b);

  let keyVals: number[] = [];
  if (sortedNums.includes(-1) && sortedNums.includes(2)) {
    keyVals = [-1, 2];
  } else if (sortedNums.includes(-2) && sortedNums.includes(3)) {
    keyVals = [-2, 3];
  } else if (sortedNums.includes(1) && sortedNums.includes(3)) {
    keyVals = [1, 3];
  } else if (sortedNums.includes(-1) && sortedNums.includes(1)) {
    keyVals = [-1, 1];
  } else {
    const negs = sortedNums.filter(n => n < 0);
    const pos = sortedNums.filter(n => n > 0);
    if (negs.length > 0 && pos.length > 0) {
      keyVals = [negs[negs.length - 1], pos[0]];
    } else {
      keyVals = [-1, 2];
    }
  }

  // Nếu có đoạn [a; b], sử dụng điểm đầu và điểm cuối là a và b
  const startX = domainA !== null ? String(domainA) : '-\\infty';
  const endX = domainB !== null ? String(domainB) : '+\\infty';

  const points: BBTPoint[] = [
    { x: startX, yVal: domainA !== null ? '1' : '-\\infty', yPosition: 'bottom' }
  ];
  const intervals: BBTInterval[] = [];

  let currentSign: '+' | '-' = '+';

  // Lọc keyVals nằm giữa startX và endX nếu có miền xác định
  const validKeyVals = domainA !== null && domainB !== null
    ? (sortedNums.filter(n => n > domainA! && n < domainB!))
    : keyVals;

  const actualKeys = validKeyVals.length > 0 ? validKeyVals : [0];

  // Trích xuất các giá trị cực trị từ văn bản nếu có (ví dụ: cực đại 4, cực tiểu 1)
  const cdMatch = block.match(/(?:cực\s*đại|y_\{?cđ\}?|y_\{?CĐ\}?)\s*(?:bằng|=\s*|là\s*|tại\s*[^;\n]*;\s*|y\s*=\s*)([-–—]?\d+(?:\.\d+)?)/i);
  const ctMatch = block.match(/(?:cực\s*tiểu|y_\{?ct\}?|y_\{?CT\}?)\s*(?:bằng|=\s*|là\s*|tại\s*[^;\n]*;\s*|y\s*=\s*)([-–—]?\d+(?:\.\d+)?)/i);
  const ptMatches = Array.from(block.matchAll(/\(\s*([-–—]?\d+(?:\.\d+)?)\s*;\s*([-–—]?\d+(?:\.\d+)?)\s*\)/g));

  let extractedTopY = cdMatch ? cdMatch[1].replace(/[−–—]/g, '-') : '';
  let extractedBotY = ctMatch ? ctMatch[1].replace(/[−–—]/g, '-') : '';

  if (!extractedTopY && ptMatches.length >= 1) {
    const yVals = ptMatches.map(m => parseFloat(m[2].replace(/[−–—]/g, '-'))).filter(n => !isNaN(n));
    if (yVals.length >= 2) {
      extractedTopY = String(Math.max(...yVals));
      extractedBotY = String(Math.min(...yVals));
    } else if (yVals.length === 1) {
      extractedTopY = String(yVals[0]);
    }
  }

  actualKeys.forEach((xv, idx) => {
    intervals.push({
      sign: currentSign,
      trend: currentSign === '+' ? 'increasing' : 'decreasing'
    });

    const isTop = (idx % 2 === 0 && currentSign === '+') || (idx % 2 === 1 && currentSign === '-');
    let valY = isTop ? (extractedTopY || '4') : (extractedBotY || '1');

    points.push({
      x: String(xv),
      yPrime: '0',
      yVal: valY,
      yPosition: isTop ? 'top' : 'bottom'
    });

    currentSign = currentSign === '+' ? '-' : '+';
  });

  intervals.push({
    sign: currentSign,
    trend: currentSign === '+' ? 'increasing' : 'decreasing'
  });
  points.push({
    x: endX,
    yVal: domainB !== null ? '-2' : (currentSign === '+' ? '+\\infty' : '-\\infty'),
    yPosition: currentSign === '+' ? 'top' : 'bottom'
  });

  return {
    functionName: 'y = f(x)',
    domainNote: isSignTable ? "Bảng xét dấu đạo hàm f'(x)" : (domainA !== null ? `Bảng biến thiên trên đoạn [${domainA}; ${domainB}]` : 'Bảng biến thiên hàm số y = f(x)'),
    points,
    intervals,
    showDerivative: true
  };
}

/**
 * Resolves the exact correct option text when a question has multiple-choice options,
 * preventing blind plotting of Option A when the true answer is B, C, or D.
 */
function resolveCorrectOptionText(
  options?: string[],
  correctOptionIndex?: number | string,
  solution?: string
): string | null {
  if (!Array.isArray(options) || options.length === 0) return null;

  let idx = -1;
  if (typeof correctOptionIndex === 'number' && Number.isInteger(correctOptionIndex)) {
    idx = correctOptionIndex;
  } else if (typeof correctOptionIndex === 'string') {
    const trimmed = correctOptionIndex.trim().toUpperCase();
    const letterMatch = trimmed.match(/^(?:ĐÁP\s*ÁN\s*[:\.]?\s*|CHỌN\s+)?([A-D])\b/);
    if (letterMatch) {
      idx = letterMatch[1].charCodeAt(0) - 65;
    } else if (/^[0-3]$/.test(trimmed)) {
      idx = Number(trimmed);
    }
  }

  if (idx < 0 && solution) {
    const solLetterMatch = solution.match(/(?:Chọn(?:\s+đáp\s+án)?|Đáp\s+án(?:\s+đúng)?(?:\s+là)?)\s*[:\.]?\s*\*{0,2}([A-D])\*{0,2}\b/i);
    if (solLetterMatch) {
      idx = solLetterMatch[1].toUpperCase().charCodeAt(0) - 65;
    }
  }

  if (idx >= 0 && idx < options.length) {
    return options[idx] || null;
  }
  return null;
}

export function generateSyntheticGraphSvg(
  block: string,
  options?: string[],
  correctOptionIndex?: number | string,
  solution?: string
): string | null {
  if (!block) return null;

  // Strip page separators before inspection so '/' in 'Hết Trang X / Sang Trang Y' never triggers rational graph fallback
  const cleanedBlock = block.replace(/---\s*\[Hết Trang \d+\s*\/\s*Sang Trang \d+\]\s*---/gi, '').trim();
  const lower = cleanedBlock.toLowerCase();

  // Tuyệt đối không vẽ đồ thị hàm số cho bài toán hình học, lượng giác chưa rõ phương trình, bài toán thực tế, vật lý, thống kê
  if (/(?:hình\s*chóp|lăng\s*trụ|tứ\s*diện|tam\s*giác|hình\s*vuông|hình\s*chữ\s*nhật|hình\s*thang|đường\s*tròn|mặt\s*cầu|hình\s*nón|hình\s*trụ|lượng\s*giác|con\s*lắc|tường|vận\s*động\s*viên|thực\s*tế|mẫu\s*số\s*liệu|bảng\s*tần\s*số|chiều\s*cao\s*\(|số\s*cây|góc\s*bắn|khoảng\s*cách)/i.test(cleanedBlock)) {
    return null;
  }

  // 1. CHỈ trích xuất công thức từ ĐÁP ÁN ĐÚNG (tuyệt đối không đoán bừa phương án A khi đáp án là B/C/D!)
  const correctOpt = resolveCorrectOptionText(options, correctOptionIndex, solution);
  if (correctOpt) {
    const rawOpt = correctOpt.replace(/^[A-Da-d][\.\:\)]\s*/, '').replace(/^\$|\$$/g, '').trim();
    const optMatch = rawOpt.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) || rawOpt.match(/([^$]+)/);
    if (optMatch && (optMatch[1].includes('x') || optMatch[1].includes('X')) && !/nào\s*dưới\s*đây/i.test(optMatch[1])) {
      const expr = optMatch[1].replace(/^[A-Da-d][\.\:\)]\s*/, '').replace(/^y\s*=\s*/i, '').trim();
      if (isPlottableAlgebraicExpression(expr)) {
        const svg = generateFunctionGraphSvg(expr, cleanedBlock);
        if (svg) return svg;
      }
    }
  }

  // 2. Kiểm tra nếu đề bài mô tả chính xác các điểm cực trị (ví dụ: cực trị (0;2) và (2;-2))
  const ptRegex = /\(\s*([-–—]?\d+(?:\.\d+)?)\s*;\s*([-–—]?\d+(?:\.\d+)?)\s*\)/g;
  const pts: [number, number][] = [];
  let m: RegExpExecArray | null;
  while ((m = ptRegex.exec(cleanedBlock)) !== null) {
    pts.push([parseFloat(m[1].replace(/[−–—]/g, '-')), parseFloat(m[2].replace(/[−–—]/g, '-'))]);
  }
  if (pts.length >= 2 && (/cực\s*trị|cực\s*đại|cực\s*tiểu|chữ\s*N|bậc\s*3|bậc\s*ba/i.test(cleanedBlock))) {
    const p1 = pts[0];
    const p2 = pts.find(p => Math.abs(p[0] - p1[0]) > 0.1);
    if (p2) {
      const [x1, y1] = p1;
      const [x2, y2] = p2;
      const dx = x2 - x1;
      const a = -2 * (y2 - y1) / Math.pow(dx, 3);
      const b = -1.5 * a * (x1 + x2);
      const c = 3 * a * x1 * x2;
      const d = y1 - (a * Math.pow(x1, 3) + b * Math.pow(x1, 2) + c * x1);

      const aStr = a === 1 ? '' : (a === -1 ? '-' : `${Number(a.toFixed(2))}`);
      const bStr = b === 0 ? '' : (b > 0 ? `+ ${b === 1 ? '' : Number(b.toFixed(2))}x^2` : `- ${Math.abs(b) === 1 ? '' : Number(Math.abs(b).toFixed(2))}x^2`);
      const cStr = c === 0 ? '' : (c > 0 ? `+ ${c === 1 ? '' : Number(c.toFixed(2))}x` : `- ${Math.abs(c) === 1 ? '' : Number(Math.abs(c).toFixed(2))}x`);
      const dStr = d === 0 ? '' : (d > 0 ? `+ ${Number(d.toFixed(2))}` : `- ${Number(Math.abs(d).toFixed(2))}`);
      const cubicExpr = `${aStr}x^3 ${bStr} ${cStr} ${dStr}`.replace(/\s+/g, ' ').trim();
      const svg = generateFunctionGraphSvg(cubicExpr, cleanedBlock);
      if (svg) return svg;
    }
  }

  // 3. Xử lý hàm phân thức dựa trên thông số tiệm cận VÀ giao điểm tường minh trong đề bài (không tự bịa công thức!)
  if (lower.includes('phân thức') || lower.includes('tiệm cận') || lower.includes('ax+b')) {
    const xAsymMatch = cleanedBlock.match(/(?:tiệm\s*cận\s*đứng|x\s*=)\s*([-–—]?\d+(?:\.\d+)?)/i);
    const yAsymMatch = cleanedBlock.match(/(?:tiệm\s*cận\s*ngang|y\s*=)\s*([-–—]?\d+(?:\.\d+)?)/i);
    const yIntMatch = cleanedBlock.match(/(?:trục\s*tung|cắt\s*trục\s*tung|điểm)\s*\(\s*0\s*;\s*([-–—]?\d+(?:\.\d+)?)\s*\)/i);

    if (xAsymMatch && yAsymMatch && yIntMatch) {
      const x0 = parseFloat(xAsymMatch[1].replace(/[−–—]/g, '-'));
      const y0 = parseFloat(yAsymMatch[1].replace(/[−–—]/g, '-'));
      const yInt = parseFloat(yIntMatch[1].replace(/[−–—]/g, '-'));

      if (!isNaN(x0) && !isNaN(y0) && !isNaN(yInt) && x0 !== 0) {
        const numConst = -yInt * x0;
        const numStr = numConst >= 0 ? `${y0 === 1 ? '' : y0}x + ${numConst}` : `${y0 === 1 ? '' : y0}x - ${Math.abs(numConst)}`;
        const denStr = x0 >= 0 ? `x - ${x0}` : `x + ${Math.abs(x0)}`;
        const ratioExpr = `(${numStr})/(${denStr})`;
        const svg = generateFunctionGraphSvg(ratioExpr, cleanedBlock);
        if (svg) return svg;
      }
    }
  }

  // 4. Xử lý hàm số liên tục trên đoạn [a; b] khi có cả cực đại và cực tiểu tường minh
  const domainMatch = cleanedBlock.match(/(?:trên\s*đoạn|liên\s*tục\s*trên)\s*\[\s*([-–—]?\d+)\s*;\s*([-–—]?\d+)\s*\]/i);
  if (domainMatch) {
    const cdMatch = cleanedBlock.match(/(?:lớn\s*nhất|cực\s*đại)\s*tại\s*x\s*=\s*([-–—]?\d+)\s*bằng\s*([-–—]?\d+)/i);
    const ctMatch = cleanedBlock.match(/(?:nhỏ\s*nhất|cực\s*tiểu)\s*tại\s*x\s*=\s*([-–—]?\d+)\s*bằng\s*([-–—]?\d+)/i);
    if (cdMatch && ctMatch) {
      const xMax = parseFloat(cdMatch[1].replace(/[−–—]/g, '-'));
      const yMax = parseFloat(cdMatch[2].replace(/[−–—]/g, '-'));
      const xMin = parseFloat(ctMatch[1].replace(/[−–—]/g, '-'));
      const yMin = parseFloat(ctMatch[2].replace(/[−–—]/g, '-'));

      if (!isNaN(xMax) && !isNaN(yMax) && !isNaN(xMin) && !isNaN(yMin) && xMax !== xMin) {
        const k = (yMax - yMin) / Math.pow(xMax - xMin, 2);
        const kStr = Number(k.toFixed(3));
        const quadExpr = `${yMax} - ${kStr}*(x - ${xMax})^2`;
        const svg = generateFunctionGraphSvg(quadExpr, cleanedBlock);
        if (svg) return svg;
      }
    }
  }

  return null;
}

export function autoEnrichTextWithVisuals(
  text: string,
  isSolution: boolean = false,
  options?: string[],
  correctOptionIndex?: number | string,
  solution?: string
): string {
  if (!text) return '';
  let updated = text;

  // 1. Resolve [REALWORLD_FIG:{...}] and fenced ```svg``` blocks FIRST (mathematically exact SVGs in-place!)
  updated = resolveRealWorldFiguresInText(updated, false);

  // 2. Strip any raw empty coordinate-axes <svg> so blank axes never slip into questions/solutions
  if (/<svg\b/i.test(updated)) {
    updated = updated.replace(/<svg\b[\s\S]*?<\/svg>/gi, (svgBlock) =>
      isEmptyCoordinateAxesSvg(svgBlock) ? '' : svgBlock
    );
  }

  if (/```tikz|\\begin\{tikzpicture\}/i.test(updated)) {
    try {
      const { embedTikzSvgsInText } = require('../components/TikzRenderer');
      updated = embedTikzSvgsInText(updated);
    } catch (e) {}
  }

  updated = embedBbtSvgsInText(updated);

  if (isSolution) {
    return updated;
  }

  const solutionBoxIndex = updated.search(/(?:<details\s*class=["']solution-box["']|---\s*HƯỚNG\s*DẪN\s*CHẤM|---\s*BẢNG\s*ĐÁP\s*ÁN|##\s*Hướng\s*dẫn\s*giải|##\s*Lời\s*giải\s*chi\s*tiết)/i);

  let questionBody = solutionBoxIndex !== -1 ? updated.substring(0, solutionBoxIndex) : updated;
  const solutionBody = solutionBoxIndex !== -1 ? updated.substring(solutionBoxIndex) : '';

  const questionRegex = /(\n(?=(?:#{1,3}\s*|\*{0,2})\b(?:Câu|Bài)\s*\d+[\s:\.\)]))/gi;
  const blocks = questionBody.split(questionRegex);

  const enrichedBlocks = blocks.map(block => {
    let b = block;

    const isProbOrStatQuestion = /(?:phân\s*bố\s*xác\s*suất|biến\s*ngẫu\s*nhiên|bảng\s*tần\s*số|bảng\s*tần\s*suất|mẫu\s*số\s*liệu)/i.test(b);
    if (isProbOrStatQuestion && b.includes('<svg-wrapper')) {
      b = b.replace(/<svg-wrapper\s+data-svg=["']([^"']+)["']\s*><\/svg-wrapper>/gi, (fullTag, b64) => {
        try {
          const decoded = typeof atob !== 'undefined'
            ? decodeURIComponent(atob(b64))
            : decodeURIComponent(Buffer.from(b64, 'base64').toString('utf8'));
          if (decoded.includes('Bảng biến thiên') || decoded.includes('f(x)')) {
            return '';
          }
        } catch (e) {}
        return fullTag;
      });
    }
    const hasBbtText = !isProbOrStatQuestion && /(?:bảng\s*biến\s*thiên|bảng\s*xét\s*dấu|chiều\s*biến\s*thiên|\bBBT\b)/i.test(b);
    const hasVisualAlready = b.includes('svg-wrapper') || b.includes('<img') || b.includes('data:image/') || b.includes('<svg') || b.includes('\\begin{tikzpicture}');

    if (hasBbtText && !hasVisualAlready) {
      let bbt: BBTData | null = null;
      let fMatch = b.match(/(?:y|f\(x\)|g\(x\))\s*=\s*([^,;.\n$]+)/i) ||
                   b.match(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+)/i);

      let exprCandidate = fMatch ? fMatch[1].trim() : '';
      if (/nào\s*dưới\s*đây|cho\s*trước|đồng\s*biến|nghịch\s*biến/i.test(exprCandidate)) {
        exprCandidate = '';
      }

      // Only use the TRUE correct option if available (never blindly plot Option A when answer is B/C/D)
      if (!exprCandidate) {
        const correctOpt = resolveCorrectOptionText(options, correctOptionIndex, solution);
        if (correctOpt) {
          const optMatch = correctOpt.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) ||
                           correctOpt.match(/(?:\$)?([^$]+)(?:\$)?/);
          if (optMatch && (optMatch[1].includes('x') || optMatch[1].includes('X'))) {
            exprCandidate = optMatch[1].replace(/^[A-Da-d][\.\:\)]\s*/, '').trim().replace(/^\$|\$$/g, '');
          }
        }
      }

      if (exprCandidate) {
        bbt = analyzeFunctionToBbt(exprCandidate);
      }

      if (!bbt) {
        bbt = syntheticBbtFromQuestion(b, options);
      }

      if (bbt) {
        const svg = generateBbtSvg(bbt);
        if (svg) {
          const b64 = typeof btoa !== 'undefined'
            ? btoa(encodeURIComponent(svg))
            : Buffer.from(encodeURIComponent(svg), 'utf8').toString('base64');
          if (b64) {
            const svgTag = `<svg-wrapper data-svg="${b64}"></svg-wrapper>`;
            const placeholderRegex = /!\[([^\]]*)\]\([^)]*\)|<img[^>]*src=["'](?!data:|http|\/)[^"']*["'][^>]*>|\[(?:HINH_ANH|BBT|Hình\s*vẽ|Bảng\s*biến\s*thiên|Đồ\s*thị(?:\s*hàm\s*số)?)(?:\[[^\]]*\]|[^\]])*\]/gi;
            if (placeholderRegex.test(b)) {
              b = b.replace(placeholderRegex, svgTag);
            }
            else if (/(\n\s*(?:\*{0,2}|[-*]\s*)?(?:[Aa][\.\:\)]|[Aa]\)))/i.test(b)) {
              b = b.replace(/(\n\s*(?:\*{0,2}|[-*]\s*)?(?:[Aa][\.\:\)]|[Aa]\)))/i, `\n\n${svgTag}\n\n$1`);
            }
            else if (/((?:bảng\s*(?:biến\s*thiên|xét\s*dấu)[^:\n]*[:\.\)]))/i.test(b)) {
              b = b.replace(/((?:bảng\s*(?:biến\s*thiên|xét\s*dấu)[^:\n]*[:\.\)]))/i, `$1\n\n${svgTag}\n\n`);
            }
            else {
              b = b + `\n\n${svgTag}\n\n`;
            }
          }
        }
      }
    }

    const isNonFunctionGraphTopic = /(?:hình\s*chóp|lăng\s*trụ|tứ\s*diện|tam\s*giác|hình\s*vuông|hình\s*chữ\s*nhật|hình\s*thang\s*cong|hình\s*thang|đường\s*tròn|mặt\s*cầu|hình\s*nón|hình\s*trụ|con\s*lắc|vận\s*động\s*viên|mẫu\s*số\s*liệu|bảng\s*tần\s*số|ý\s*nghĩa\s*hình\s*học|tính\s*chất\s*:)/i.test(b);
    const hasGraphText = !isNonFunctionGraphTopic && /(?:đồ\s*thị|hình\s*bên|hình\s*vẽ|cho\s*đồ\s*thị)/i.test(b);
    const hasExplicitFigurePrompt = /(?:như\s*hình|hình\s*bên|hình\s*vẽ|cho\s*đồ\s*thị|đồ\s*thị\s*(?:hàm\s*số\s*)?(?:sau|dưới\s*đây|như\s*hình)|là\s*đồ\s*thị\s*của\s*hàm\s*số)/i.test(b);
    const hasGraphAlready = b.includes('svg-wrapper') || b.includes('<img') || b.includes('data:image/') || b.includes('<svg') || b.includes('\\begin{tikzpicture}');

    if (hasGraphText && !hasGraphAlready) {
      let graphSvg: string | null = null;
      let exprCandidate = '';

      // Quét TẤT CẢ các khớp y = ... / f(x) = ... trong thân câu hỏi (hỗ trợ vẽ đủ 2 đường cho bài toán hình phẳng!)
      const formulaCandidates: string[] = [];
      for (const m of b.matchAll(/(?:y|f\(x\)|g\(x\))\s*=\s*([^,;.\n$]+?)(?=\s+(?:và|với|trục|trên|tại|bằng|có|là|như|hình|ở|trong|được)(?:\s|[,;.\n$]|$)|[,;.\n$]|$)/gi)) {
        if (m[1]) formulaCandidates.push(m[1].trim());
      }
      for (const m of b.matchAll(/hàm\s*số\s*(?:\$)?(?:y\s*=\s*)?([^,;.\n$]+?)(?=\s+(?:và|với|trục|trên|tại|bằng|có|là|như|hình|ở|trong|được)(?:\s|[,;.\n$]|$)|[,;.\n$]|$)/gi)) {
        if (m[1]) formulaCandidates.push(m[1].trim());
      }
      const validFormulas: string[] = [];
      for (const cand of formulaCandidates) {
        if (isPlottableAlgebraicExpression(cand)) {
          const normCand = normalizeLatexMathExpression(cand);
          if (normCand && !validFormulas.some((v) => normalizeLatexMathExpression(v) === normCand)) {
            validFormulas.push(cand);
          }
        }
      }
      if (validFormulas.length > 0) {
        exprCandidate = validFormulas[0];
      }
      const secondaryCandidates = validFormulas.slice(1, 3);

      // CHỈ dùng đáp án đúng khi câu hỏi là dạng "Đồ thị hình bên là của hàm số nào?" (KHÔNG tự ý vẽ đáp án A!)
      if (!exprCandidate && hasExplicitFigurePrompt) {
        const correctOpt = resolveCorrectOptionText(options, correctOptionIndex, solution);
        if (correctOpt) {
          const optMatch = correctOpt.match(/(?:y|f\(x\))\s*=\s*([^,;.\n$]+)/i) ||
                           correctOpt.match(/(?:\$)?([^$]+)(?:\$)?/);
          if (optMatch) {
            const cleanOpt = optMatch[1].replace(/^[A-Da-d][\.\:\)]\s*/, '').replace(/^\$|\$$/g, '').trim();
            if (isPlottableAlgebraicExpression(cleanOpt)) {
              exprCandidate = cleanOpt;
            }
          }
        }
      }

      if (exprCandidate) {
        graphSvg = generateFunctionGraphSvg(exprCandidate, b, secondaryCandidates);
      }

      if (!graphSvg && hasExplicitFigurePrompt) {
        graphSvg = generateSyntheticGraphSvg(b, options, correctOptionIndex, solution);
      }

      if (graphSvg && !isEmptyCoordinateAxesSvg(graphSvg)) {
        const b64 = typeof btoa !== 'undefined'
          ? btoa(encodeURIComponent(graphSvg))
          : Buffer.from(encodeURIComponent(graphSvg), 'utf8').toString('base64');
        if (b64) {
          const svgTag = `<svg-wrapper data-svg="${b64}"></svg-wrapper>`;
          const placeholderRegex = /!\[([^\]]*)\]\([^)]*\)|<img[^>]*src=["'](?!data:|http|\/)[^"']*["'][^>]*>|\[(?:HINH_ANH|BBT|Hình\s*vẽ|Bảng\s*biến\s*thiên|Đồ\s*thị(?:\s*hàm\s*số)?)(?:\[[^\]]*\]|[^\]])*\]/gi;
          if (placeholderRegex.test(b)) {
            b = b.replace(placeholderRegex, svgTag);
          } else if (/(\n\s*(?:\*{0,2}|[-*]\s*)?(?:[Aa][\.\:\)]|[Aa]\)))/i.test(b)) {
            b = b.replace(/(\n\s*(?:\*{0,2}|[-*]\s*)?(?:[Aa][\.\:\)]|[Aa]\)))/i, `\n\n${svgTag}\n\n$1`);
          } else if (/((?:đồ\s*thị[^:\n]*[:\.\)]|hình\s*(?:bên|vẽ)[^:\n]*[:\.\)]))/i.test(b)) {
            b = b.replace(/((?:đồ\s*thị[^:\n]*[:\.\)]|hình\s*(?:bên|vẽ)[^:\n]*[:\.\)]))/i, `$1\n\n${svgTag}\n\n`);
          } else {
            b = b + `\n\n${svgTag}\n\n`;
          }
        }
      }
    }

    return b;
  });

  questionBody = enrichedBlocks.join('');
  return questionBody + solutionBody;
}


