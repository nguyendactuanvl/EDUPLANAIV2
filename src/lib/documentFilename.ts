/**
 * Smart filename extractor for converted Vietnamese educational documents (PDF/Image -> Word/LaTeX).
 * Extracts exam name, subject, grade, academic year, and province/city (or lesson/document title).
 * Example output: "Đề HK1 Toán lớp 12 năm học 2026-2027 Hà Nội"
 */

const VN_PROVINCES: ReadonlyArray<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: 'Hà Nội', patterns: [/hà\s*nội/i, /\btp\.?\s*hn\b/i] },
  {
    canonical: 'TP Hồ Chí Minh',
    patterns: [/(?:tp\.?|thành\s*phố)?\s*hồ\s*chí\s*minh/i, /\btp\.?\s*hcm\b/i, /\btphcm\b/i],
  },
  { canonical: 'Đà Nẵng', patterns: [/đà\s*nẵng/i] },
  { canonical: 'Hải Phòng', patterns: [/hải\s*phòng/i] },
  { canonical: 'Cần Thơ', patterns: [/cần\s*thơ/i] },
  { canonical: 'Huế', patterns: [/thừa\s*thiên\s*[-–]?\s*huế/i, /(?:tỉnh|thành\s*phố|tp\.?|sở\s*(?:giáo\s*dục\s*và\s*đào\s*tạo|gd\s*&\s*đt|gdđt))\s+huế(?![a-zA-ZÀ-ỹ])/i] },
  { canonical: 'An Giang', patterns: [/an\s*giang/i] },
  { canonical: 'Bà Rịa - Vũng Tàu', patterns: [/bà\s*rịa\s*[-–]?\s*vũng\s*tàu/i, /\bbr\s*[-–]?\s*vt\b/i] },
  { canonical: 'Bắc Giang', patterns: [/bắc\s*giang/i] },
  { canonical: 'Bắc Kạn', patterns: [/bắc\s*kạn/i] },
  { canonical: 'Bạc Liêu', patterns: [/bạc\s*liêu/i] },
  { canonical: 'Bắc Ninh', patterns: [/bắc\s*ninh/i] },
  { canonical: 'Bến Tre', patterns: [/bến\s*tre/i] },
  { canonical: 'Bình Định', patterns: [/bình\s*định/i] },
  { canonical: 'Bình Dương', patterns: [/bình\s*dương/i] },
  { canonical: 'Bình Phước', patterns: [/bình\s*phước/i] },
  { canonical: 'Bình Thuận', patterns: [/bình\s*thuận/i] },
  { canonical: 'Cà Mau', patterns: [/cà\s*mau/i] },
  { canonical: 'Cao Bằng', patterns: [/cao\s*bằng/i] },
  { canonical: 'Đắk Lắk', patterns: [/đắk\s*lắk/i, /đăk\s*lăk/i, /đắc\s*lắc/i] },
  { canonical: 'Đắk Nông', patterns: [/đắk\s*nông/i, /đăk\s*nông/i] },
  { canonical: 'Điện Biên', patterns: [/điện\s*biên/i] },
  { canonical: 'Đồng Nai', patterns: [/đồng\s*nai/i] },
  { canonical: 'Đồng Tháp', patterns: [/đồng\s*tháp/i] },
  { canonical: 'Gia Lai', patterns: [/gia\s*lai/i] },
  { canonical: 'Hà Giang', patterns: [/hà\s*giang/i] },
  { canonical: 'Hà Nam', patterns: [/hà\s*nam/i] },
  { canonical: 'Hà Tĩnh', patterns: [/hà\s*tĩnh/i] },
  { canonical: 'Hải Dương', patterns: [/hải\s*dương/i] },
  { canonical: 'Hậu Giang', patterns: [/hậu\s*giang/i] },
  { canonical: 'Hòa Bình', patterns: [/h[oò]a\s*bình/i] },
  { canonical: 'Hưng Yên', patterns: [/hưng\s*yên/i] },
  { canonical: 'Khánh Hòa', patterns: [/khánh\s*h[oò]a/i] },
  { canonical: 'Kiên Giang', patterns: [/kiên\s*giang/i] },
  { canonical: 'Kon Tum', patterns: [/kon\s*tum/i] },
  { canonical: 'Lai Châu', patterns: [/lai\s*châu/i] },
  { canonical: 'Lâm Đồng', patterns: [/lâm\s*đồng/i] },
  { canonical: 'Lạng Sơn', patterns: [/lạng\s*sơn/i] },
  { canonical: 'Lào Cai', patterns: [/lào\s*cai/i] },
  { canonical: 'Long An', patterns: [/long\s*an/i] },
  { canonical: 'Nam Định', patterns: [/nam\s*định/i] },
  { canonical: 'Nghệ An', patterns: [/nghệ\s*an/i] },
  { canonical: 'Ninh Bình', patterns: [/ninh\s*bình/i] },
  { canonical: 'Ninh Thuận', patterns: [/ninh\s*thuận/i] },
  { canonical: 'Phú Thọ', patterns: [/phú\s*thọ/i] },
  { canonical: 'Phú Yên', patterns: [/phú\s*yên/i] },
  { canonical: 'Quảng Bình', patterns: [/quảng\s*bình/i] },
  { canonical: 'Quảng Nam', patterns: [/quảng\s*nam/i] },
  { canonical: 'Quảng Ngãi', patterns: [/quảng\s*ngãi/i] },
  { canonical: 'Quảng Ninh', patterns: [/quảng\s*ninh/i] },
  { canonical: 'Quảng Trị', patterns: [/quảng\s*trị/i] },
  { canonical: 'Sóc Trăng', patterns: [/sóc\s*trăng/i] },
  { canonical: 'Sơn La', patterns: [/sơn\s*la/i] },
  { canonical: 'Tây Ninh', patterns: [/tây\s*ninh/i] },
  { canonical: 'Thái Bình', patterns: [/thái\s*bình/i] },
  { canonical: 'Thái Nguyên', patterns: [/thái\s*nguyên/i] },
  { canonical: 'Thanh Hóa', patterns: [/thanh\s*h[oó]a/i] },
  { canonical: 'Tiền Giang', patterns: [/tiền\s*giang/i] },
  { canonical: 'Trà Vinh', patterns: [/trà\s*vinh/i] },
  { canonical: 'Tuyên Quang', patterns: [/tuyên\s*quang/i] },
  { canonical: 'Vĩnh Long', patterns: [/vĩnh\s*long/i] },
  { canonical: 'Vĩnh Phúc', patterns: [/vĩnh\s*phúc/i] },
  { canonical: 'Yên Bái', patterns: [/yên\s*bái/i] },
];

const SUBJECT_RULES: ReadonlyArray<{ canonical: string; pattern: RegExp }> = [
  { canonical: 'Toán', pattern: /(?<![a-zA-ZÀ-ỹ])toán(?:\s*học)?(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Ngữ văn', pattern: /(?<![a-zA-ZÀ-ỹ])ngữ\s*văn(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Tiếng Anh', pattern: /(?<![a-zA-ZÀ-ỹ])tiếng\s*anh(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Vật lí', pattern: /(?<![a-zA-ZÀ-ỹ])vật\s*l[íý](?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Hóa học', pattern: /(?<![a-zA-ZÀ-ỹ])h[oó]a\s*học(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Sinh học', pattern: /(?<![a-zA-ZÀ-ỹ])sinh\s*học(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Lịch sử và Địa lí', pattern: /(?<![a-zA-ZÀ-ỹ])(?:ls\s*&\s*đl|lịch\s*sử\s*và\s*địa\s*l[íý])(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Lịch sử', pattern: /(?<![a-zA-ZÀ-ỹ])lịch\s*sử(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Địa lí', pattern: /(?<![a-zA-ZÀ-ỹ])địa\s*l[íý](?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Tin học', pattern: /(?<![a-zA-ZÀ-ỹ])tin\s*học(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'Công nghệ', pattern: /(?<![a-zA-ZÀ-ỹ])công\s*nghệ(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'GDKT&PL', pattern: /(?<![a-zA-ZÀ-ỹ])(?:gdkt\s*&\s*pl|giáo\s*dục\s*kinh\s*tế\s*và\s*pháp\s*luật)(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'GDCD', pattern: /(?<![a-zA-ZÀ-ỹ])(?:gdcd|giáo\s*dục\s*công\s*dân)(?![a-zA-ZÀ-ỹ])/i },
  { canonical: 'KHTN', pattern: /(?<![a-zA-ZÀ-ỹ])(?:khtn|khoa\s*học\s*tự\s*nhiên)(?![a-zA-ZÀ-ỹ])/i },
];

const BOILERPLATE_LINE_RE =
  /^(?:cộng\s*h[oò]a\s*xã\s*hội|độc\s*lập\s*[-–—]\s*tự\s*do|ubnd\b|ủy\s*ban\s*nhân\s*dân|sở\s*(?:giáo\s*dục|gd)|phòng\s*(?:giáo\s*dục|gd)|bộ\s*giáo\s*dục|trường\s+(?:thpt|thcs|tiểu\s*học|th\b|ptth)|tổ\s+(?:toán|vật|hóa|sinh|văn|anh|chuyên\s*môn)|họ\s*và\s*tên|số\s*báo\s*danh|thời\s*gian\s*làm\s*bài|không\s*kể\s*thời\s*gian|đề\s*(?:thi|kiểm\s*tra)\s*(?:gồm|có)\s*\d+|mã\s*đề|trang\s*\d+\s*\/\s*\d+|đề\s*chính\s*thức|đề\s*minh\s*họa|[-–—=*_]{3,}|phần\s+[ivx\d]+\b|câu\s*\d+[\.:]|bài\s*\d+\s*\(|hướng\s*dẫn\s*chung|lưu\s*ý\s*:|đề\s*bài\s*:?$|lời\s*giải(?:\s*chi\s*tiết)?\s*:?$|đáp\s*án(?:\s*nhanh|\s*chi\s*tiết)?\s*:?$|bảng\s*đáp\s*án(?:\s*nhanh)?\s*:?$|problem(?:\s*statement)?\s*:?$|detailed\s*solution\s*:?$|solution\s*:?$|phân\s*tích\s*đề\s*bài\s*:?$|phương\s*pháp\s*giải\s*:?$)/i;

const GENERIC_UPLOAD_NAME_RE =
  /^(?:image|img|photo|picture|pasted[_ -]?image|screenshot|capture|scan|document|doc|file|untitled|de_bai_van_ban|english_math_problem|z\d{8,}|\d{6,})(?:[_ -]*\d+)*$/i;

/**
 * Strip HTML tags, Markdown syntax, and LaTeX wrappers to inspect the top header lines cleanly.
 */
const extractTopPlainLines = (markdownText: string): string[] => {
  if (!markdownText) return [];
  // Inspect first ~3200 chars (always covers exam header table + title + subject/grade/year)
  const head = markdownText.slice(0, 3500);

  // Stop before actual question body ("PHẦN I", "Câu 1.", "I. TRẮC NGHIỆM") if we already have header text
  const cleaned = head
    .replace(/\[CROP_FIG[^\]]*\]/gi, ' ')
    .replace(/\[DOCX_IMG_\d+\]/gi, ' ')
    .replace(/<img\b[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:tr|td|th|p|div|h[1-6]|li)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$([^$\n]{1,60})\$/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/[*_`~#>]+/g, ' ')
    .replace(/\r\n/g, '\n');

  const lines = cleaned
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0);

  const headerLines: string[] = [];
  for (const line of lines) {
    // Stop collecting header metadata once we reach Question 1 or Part I/II after collecting some header lines
    if (
      headerLines.length >= 2 &&
      /^(?:câu\s*1\b|phần\s*(?:i|1)\b[\s.:–-]|i\.\s*(?:trắc\s*nghiệm|tự\s*luận)|a\.\s*trắc\s*nghiệm)/i.test(line)
    ) {
      break;
    }
    headerLines.push(line);
    if (headerLines.length >= 28) break;
  }
  return headerLines;
};

const toCleanTitleCase = (raw: string): string => {
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (!trimmed) return '';
  // If the string is mostly ALL CAPS Vietnamese, convert to clean sentence/title form while keeping acronyms
  const letters = trimmed.replace(/[^a-zA-ZÀ-ỹ]/g, '');
  const upperLetters = trimmed.replace(/[^A-ZÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ]/g, '');
  if (letters.length >= 6 && upperLetters.length / letters.length > 0.72) {
    const keepUpper = new Set([
      'THPT', 'THCS', 'TH', 'GD', 'ĐT', 'GD&ĐT', 'GDĐT', 'HK1', 'HK2', 'HKI', 'HKII',
      'GHK1', 'GHK2', 'KSCL', 'HSG', 'ĐGNL', 'ĐGTD', 'TN', 'GDCD', 'KHTN', 'TP', 'HCM',
      'TPHCM', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'SGK', 'SBT',
    ]);
    const words = trimmed.split(' ');
    return words
      .map((w, idx) => {
        const bare = w.replace(/^[(\["']+|[)\]"'.,:;!?]+$/g, '');
        if (keepUpper.has(bare.toUpperCase())) return w.toUpperCase();
        const lower = w.toLocaleLowerCase('vi-VN');
        const prevEndsWithSep = idx > 0 && /[:\-–—]$/.test(words[idx - 1]);
        if (idx === 0 || prevEndsWithSep) {
          return lower.charAt(0).toLocaleUpperCase('vi-VN') + lower.slice(1);
        }
        return lower;
      })
      .join(' ');
  }
  return trimmed;
};

const extractLocation = (headerText: string, lines: string[]): string => {
  // 1. Prioritize province/city appearing on a Sở GD&ĐT / UBND / Phòng GD&ĐT / Kỳ thi line
  const orgLines = lines.filter((l) =>
    /(?:sở\s*(?:giáo\s*dục|gd)|ubnd|ủy\s*ban|phòng\s*(?:giáo\s*dục|gd)|tỉnh|thành\s*phố|tp\.?\s*hcm|cụm\s*(?:trường|số))/i.test(l)
  );
  const searchScopes = [orgLines.join(' \n '), headerText];

  for (const scope of searchScopes) {
    if (!scope) continue;
    for (const prov of VN_PROVINCES) {
      if (prov.patterns.some((re) => re.test(scope))) {
        return prov.canonical;
      }
    }
  }

  // 2. If no province/city found, check for Phòng GD&ĐT <Quận/Huyện/TX/TP>
  for (const line of lines) {
    const phongM = line.match(
      /phòng\s*(?:giáo\s*dục(?:\s*và\s*đào\s*tạo)?|gd\s*&\s*đt|gdđt)\s+((?:quận|huyện|thị\s*xã|tx\.?|thành\s*phố|tp\.?)?\s*[A-ZÀ-Ỹa-zà-ỹ0-9\s-]{2,32})/i
    );
    if (phongM && phongM[1]) {
      const cleaned = toCleanTitleCase(phongM[1].replace(/\s*[-–|].*$/, '').trim());
      if (cleaned.length >= 2 && cleaned.length <= 32) return cleaned;
    }
  }

  // 3. Fallback: School name (e.g., "Trường THPT Chu Văn An" -> "THPT Chu Văn An")
  for (const line of lines) {
    const schoolM = line.match(
      /trường\s+((?:thpt|thcs|tiểu\s*học|ptth|liên\s*cấp)\s*(?:chuyên\s+)?[A-ZÀ-Ỹa-zà-ỹ0-9\s-]{2,34})/i
    );
    if (schoolM && schoolM[1]) {
      const rawSchool = schoolM[1].replace(/\s*[-–|].*$/, '').trim();
      if (rawSchool.length >= 4 && rawSchool.length <= 36) {
        // Preserve proper nouns cleanly
        return rawSchool
          .split(/\s+/)
          .map((w) => {
            if (/^(?:thpt|thcs|ptth|th)$/i.test(w)) return w.toUpperCase();
            if (/^[A-ZÀ-Ỹ]{2,}$/.test(w)) {
              return w.charAt(0).toLocaleUpperCase('vi-VN') + w.slice(1).toLocaleLowerCase('vi-VN');
            }
            return w;
          })
          .join(' ');
      }
    }
  }

  return '';
};

const extractAcademicYear = (headerText: string): string => {
  // "Năm học 2026 - 2027" / "NĂM HỌC: 2025–2026"
  const schoolYearM = headerText.match(
    /(?:năm\s*học\s*[:\-]?\s*)?(20\d{2})\s*[-–—\/]\s*(20\d{2})/i
  );
  if (schoolYearM) {
    return `năm học ${schoolYearM[1]}-${schoolYearM[2]}`;
  }
  // Single year in exam context: "Kỳ thi ... năm 2026"
  const singleYearM = headerText.match(/năm\s+(20\d{2})\b/i);
  if (singleYearM) {
    return `năm ${singleYearM[1]}`;
  }
  return '';
};

const extractSubject = (headerText: string): string => {
  // Prioritize explicit "Môn thi: ..." or "Môn: ..." line first
  const explicitM = headerText.match(/môn(?:\s*thi|\s*học)?\s*[:\-]\s*([^\n,|;]{2,32})/i);
  if (explicitM && explicitM[1]) {
    for (const rule of SUBJECT_RULES) {
      if (rule.pattern.test(explicitM[1])) return rule.canonical;
    }
  }
  for (const rule of SUBJECT_RULES) {
    if (rule.pattern.test(headerText)) return rule.canonical;
  }
  return '';
};

const extractGrade = (headerText: string): string => {
  // Explicit "Lớp 12", "Khối 11", "Toán 12", "Ngữ văn 9" (avoid matching "vào lớp 10" twice later)
  const explicitGradeM = headerText.match(/(?:lớp|khối)\s*(1[0-2]|[1-9])\b/i);
  if (explicitGradeM) {
    return `lớp ${explicitGradeM[1]}`;
  }
  const subjectGradeM = headerText.match(
    /\b(?:toán|ngữ\s*văn|văn|tiếng\s*anh|anh|vật\s*l[íý]|h[oó]a(?:\s*học)?|sinh(?:\s*học)?|lịch\s*sử|địa\s*l[íý]|tin\s*học|khtn|gdcd|gdkt&pl)\s*(1[0-2]|[6-9])\b/i
  );
  if (subjectGradeM) {
    return `lớp ${subjectGradeM[1]}`;
  }
  return '';
};

const extractExamKind = (headerText: string): { label: string; impliesGrade?: string } | null => {
  const isAnswer =
    /(?:hướng\s*dẫn\s*chấm|đáp\s*án\s*(?:và\s*thang\s*điểm|chi\s*tiết|đề)?|biểu\s*điểm)/i.test(headerText);
  const isMatrix = /(?:ma\s*trận\s*đề|bảng\s*đặc\s*tả|khung\s*ma\s*trận)/i.test(headerText);
  const isOutline = /đề\s*cương\s*ôn\s*tập/i.test(headerText);

  const prefix = isMatrix
    ? 'Ma trận'
    : isAnswer
      ? 'Đáp án'
      : isOutline
        ? 'Đề cương'
        : 'Đề';

  if (/(?:thi\s*thử\s*tốt\s*nghiệp|thử\s*tn\s*thpt)/i.test(headerText)) {
    return { label: `${prefix} thi thử TN THPT`, impliesGrade: 'lớp 12' };
  }
  if (/(?:tốt\s*nghiệp\s*thpt|tn\s*thpt)/i.test(headerText)) {
    return { label: `${prefix} TN THPT`, impliesGrade: 'lớp 12' };
  }
  if (/(?:tuyển\s*sinh\s*(?:vào\s*)?lớp\s*10|thi\s*vào\s*(?:lớp\s*)?10)/i.test(headerText)) {
    return { label: `${prefix} tuyển sinh lớp 10`, impliesGrade: 'lớp 10' };
  }
  if (/(?:chọn\s*học\s*sinh\s*giỏi|học\s*sinh\s*giỏi|\bhsg\b)/i.test(headerText)) {
    return { label: `${prefix} HSG` };
  }
  if (/(?:giữa\s*(?:học\s*k[ìỳ]|hk)\s*(?:ii|2)\b|\bghk\s*(?:ii|2)\b)/i.test(headerText)) {
    return { label: `${prefix} giữa HK2` };
  }
  if (/(?:giữa\s*(?:học\s*k[ìỳ]|hk)\s*(?:i|1)\b|\bghk\s*(?:i|1)\b)/i.test(headerText)) {
    return { label: `${prefix} giữa HK1` };
  }
  if (/(?:(?:cuối\s*)?(?:học\s*k[ìỳ]|hk)\s*(?:ii|2)\b|\bchk\s*(?:ii|2)\b)/i.test(headerText)) {
    return { label: `${prefix} HK2` };
  }
  if (/(?:(?:cuối\s*)?(?:học\s*k[ìỳ]|hk)\s*(?:i|1)\b|\bchk\s*(?:i|1)\b)/i.test(headerText)) {
    return { label: `${prefix} HK1` };
  }
  if (/(?:khảo\s*sát\s*chất\s*lượng|\bkscl\b)/i.test(headerText)) {
    return { label: `${prefix} KSCL` };
  }
  if (/(?:đánh\s*giá\s*năng\s*lực|\bđgnl\b)/i.test(headerText)) {
    return { label: `${prefix} ĐGNL` };
  }
  if (/(?:đánh\s*giá\s*tư\s*duy|\bđgtd\b)/i.test(headerText)) {
    return { label: `${prefix} ĐGTD` };
  }
  if (/(?:đề\s*(?:minh\s*họa|tham\s*khảo))/i.test(headerText)) {
    return { label: `${prefix} minh họa` };
  }
  if (/(?:kiểm\s*tra\s*15\s*phút|\b15\s*phút\b)/i.test(headerText)) {
    return { label: `${prefix} kiểm tra 15 phút` };
  }
  if (/(?:kiểm\s*tra\s*(?:1\s*tiết|45\s*phút))/i.test(headerText)) {
    return { label: `${prefix} kiểm tra 1 tiết` };
  }
  if (/(?:đề\s*kiểm\s*tra|đề\s*thi|k[ìỳ]\s*thi|bài\s*kiểm\s*tra)/i.test(headerText)) {
    return { label: `${prefix} kiểm tra` };
  }
  if (isAnswer) {
    return { label: 'Đáp án' };
  }
  if (isMatrix) {
    return { label: 'Ma trận đề' };
  }
  if (isOutline) {
    return { label: 'Đề cương ôn tập' };
  }

  return null;
};

const extractLessonOrDocumentTitle = (lines: string[]): string => {
  // 1. Explicit lesson plan / lesson title / chapter / topic heading
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // "TÊN BÀI DẠY: ..." or "Tên bài học: ..."
    const tenBaiM = line.match(/^(?:tên\s*bài\s*(?:dạy|học)|chủ\s*đề\s*dạy\s*học)\s*[:\-]\s*(.+)$/i);
    if (tenBaiM && tenBaiM[1].trim().length >= 3) {
      return toCleanTitleCase(tenBaiM[1].trim());
    }

    // "BÀI 3: HÀM SỐ LƯỢNG GIÁC", "CHUYÊN ĐỀ 2: ...", "CHỦ ĐỀ: ...", "CHƯƠNG I: ...", "TIẾT 12: ..."
    const lessonM = line.match(
      /^((?:bài|chuyên\s*đề|chủ\s*đề|chương|tiết|phiếu\s*(?:bài\s*tập|học\s*tập)|bài\s*tập|giáo\s*án|kế\s*hoạch\s*bài\s*dạy)\b[^.]{2,80})/i
    );
    if (lessonM && lessonM[1]) {
      const candidate = lessonM[1].trim();
      // If line is just "KẾ HOẠCH BÀI DẠY", check next line for actual lesson name
      if (/^(?:kế\s*hoạch\s*bài\s*dạy|giáo\s*án)$/i.test(candidate) && lines[i + 1]) {
        const nextClean = lines[i + 1].replace(/^tên\s*bài\s*(?:dạy|học)\s*[:\-]\s*/i, '').trim();
        if (nextClean.length >= 3 && !BOILERPLATE_LINE_RE.test(nextClean)) {
          return toCleanTitleCase(`KHBD ${nextClean}`);
        }
      }
      // Exclude question-style "Bài 1 (2,0 điểm): Giải phương trình..."
      if (!/^bài\s*\d+\s*\([\d,.]+\s*(?:điểm|đ)\)/i.test(candidate)) {
        return toCleanTitleCase(candidate.replace(/[:\-]+$/, '').trim());
      }
    }
  }

  // 2. First meaningful non-boilerplate title line near the top (ONLY before question/solution body begins)
  for (const line of lines.slice(0, 10)) {
    if (/^(?:câu\s*\d+[\.:]|lời\s*giải(?:\s*chi\s*tiết)?\s*:?$|detailed\s*solution\s*:?$)/i.test(line)) break;
    if (line.length < 5 || line.length > 90) continue;
    if (BOILERPLATE_LINE_RE.test(line)) continue;
    if (/^\d+\.\s/.test(line)) continue; // skip numbered solution steps like "1. Sắp xếp..."
    if (/^[0-9.,\s/:;-]+$/.test(line)) continue;
    if (/[=<>\\^_{}]/.test(line)) continue; // skip math equations
    return toCleanTitleCase(line);
  }

  return '';
};

const cleanFilenameFragment = (raw: string): string =>
  raw
    .replace(/[:\\/*?"<>|]+/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s_-]+|[.\s_-]+$/g, '')
    .slice(0, 82)
    .replace(/[.\s_-]+$/g, '');

/**
 * Derive a clear, human-friendly base filename (without extension) from converted document text.
 * - Exam / Rubric / Matrix: e.g. "Đề HK1 Toán lớp 12 năm học 2026-2027 Hà Nội"
 * - Lesson / Topic / Plan: e.g. "Bài 3 Hàm số lượng giác"
 * - Fallback: original uploaded filename (if meaningful) or "Tài liệu đã chuyển đổi".
 */
export const extractSmartDocumentFilename = (
  markdownText: string,
  originalFileName?: string | null
): string => {
  const lines = extractTopPlainLines(markdownText);
  const headerText = lines.join('\n');

  const examKind = extractExamKind(headerText);
  const subject = extractSubject(headerText);
  const grade = extractGrade(headerText);
  const year = extractAcademicYear(headerText);
  const location = extractLocation(headerText, lines);

  // Case 1: Exam / Answer key / Matrix / Outline detected
  if (examKind) {
    const parts: string[] = [examKind.label];
    if (subject) parts.push(subject);
    if (grade && examKind.impliesGrade !== grade) {
      parts.push(grade);
    }
    if (year) parts.push(year);
    if (location) parts.push(location);

    // If we got at least 2 meaningful components (e.g., examKind + subject/grade/year/location), use it!
    if (parts.length >= 2) {
      const built = cleanFilenameFragment(parts.join(' '));
      if (built.length >= 6) return built;
    }
  }

  // Case 2: Lesson / Topic / Lecture / Document heading
  const lessonTitle = extractLessonOrDocumentTitle(lines);
  if (lessonTitle) {
    const parts: string[] = [lessonTitle];
    if (subject && !new RegExp(subject, 'i').test(lessonTitle)) {
      parts.push(subject);
    }
    if (grade && !new RegExp(grade.replace('lớp ', ''), 'i').test(lessonTitle)) {
      parts.push(grade);
    }
    if (year && !lessonTitle.includes(year)) {
      parts.push(year);
    }
    if (location && !lessonTitle.toLowerCase().includes(location.toLowerCase())) {
      parts.push(location);
    }
    const built = cleanFilenameFragment(parts.join(' '));
    if (built.length >= 5) return built;
  }

  // Case 3: Exam metadata present without explicit exam title (e.g., subject + grade + location)
  if (subject && (grade || location || year)) {
    const built = cleanFilenameFragment(
      [subject, grade, year, location].filter(Boolean).join(' ')
    );
    if (built.length >= 5) return built;
  }

  // Case 4: Meaningful uploaded file name fallback
  if (originalFileName) {
    const stripped = originalFileName.replace(/\.[^/.]+$/, '').trim();
    if (stripped && !GENERIC_UPLOAD_NAME_RE.test(stripped)) {
      const cleanedOrig = cleanFilenameFragment(stripped);
      if (cleanedOrig.length >= 3) return cleanedOrig;
    }
  }

  return 'Tài liệu đã chuyển đổi';
};

const extractShortProblemSnippet = (markdownText: string): string => {
  if (!markdownText) return '';
  const cleaned = markdownText
    .slice(0, 1800)
    .replace(/\[CROP_FIG[^\]]*\]/gi, ' ')
    .replace(/\[DOCX_IMG_\d+\]/gi, ' ')
    .replace(/<img\b[^>]*>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:tr|td|th|p|div|h[1-6]|li)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]*\$/g, ' ')
    .replace(/[*_`~#>]+/g, ' ')
    .replace(/\r\n/g, '\n');

  const lines = cleaned
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 6);

  const snippetSkipRe =
    /^(?:cộng\s*h[oò]a\s*xã\s*hội|độc\s*lập\s*[-–—]\s*tự\s*do|ubnd\b|sở\s*(?:giáo\s*dục|gd)|phòng\s*(?:giáo\s*dục|gd)|trường\s+|họ\s*và\s*tên|số\s*báo\s*danh|thời\s*gian\s*làm\s*bài|mã\s*đề|trang\s*\d+\s*\/\s*\d+|đề\s*bài\s*:?$|lời\s*giải(?:\s*chi\s*tiết)?\s*:?$|đáp\s*án(?:\s*nhanh|\s*chi\s*tiết)?\s*:?$|bảng\s*đáp\s*án(?:\s*nhanh)?\s*:?$|problem(?:\s*statement)?\s*:?$|detailed\s*solution\s*:?$|solution\s*:?$|phân\s*tích\s*đề\s*bài\s*:?$|phương\s*pháp\s*giải\s*:?$|phần\s+[ivx\d]+\b|[-–—=*_]{3,}|[A-D]\.\s)/i;

  for (const line of lines.slice(0, 14)) {
    if (snippetSkipRe.test(line)) continue;
    // Strip trailing colons/punctuation and trim cleanly at a word boundary around ~56 chars
    let snippet = line
      .replace(/\(\s*(?:đơn\s*vị\s*:)?[^)]{1,20}\)/gi, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[:;,.\-–—]+$/, '')
      .trim();
    if (snippet.length > 58) {
      const cut = snippet.slice(0, 58);
      const lastSpace = cut.lastIndexOf(' ');
      snippet = (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim();
    }
    const clean = cleanFilenameFragment(snippet);
    if (clean.length >= 6) return clean;
  }
  return '';
};

export interface SmartSolutionFilenameOptions {
  originalFileName?: string | null;
  sourceText?: string | null;
  language?: 'vi' | 'en';
  similarCount?: number | null;
}

/**
 * Derive a clear filename for ExerciseSolver & FullExamSolver exports.
 * Priority:
 *  1. Exam / province / subject / grade / academic year or lesson title from solution/source text
 *     -> e.g. "Lời giải Đề HK1 Toán lớp 12 năm học 2026-2027 Hà Nội"
 *  2. Meaningful uploaded file name (also parsed for exam/lesson metadata)
 *  3. Short readable snippet of the problem statement (for pasted single exercises)
 *  4. Clean fallback ("Lời giải bài tập" / "Detailed Solution")
 */
export const extractSmartSolutionFilename = (
  solutionText: string,
  options: SmartSolutionFilenameOptions = {}
): string => {
  const { originalFileName, sourceText, language = 'vi', similarCount } = options;
  const combinedForDetection = [sourceText || '', solutionText || ''].filter(Boolean).join('\n');

  // 1. Try full exam/province/lesson detection on content (without generic fallback)
  let detected = extractSmartDocumentFilename(combinedForDetection, null);
  const isDefaultFallback = detected === 'Tài liệu đã chuyển đổi';

  // 2. If content had no exam/lesson header, use the meaningful uploaded filename without dropping unaccented details
  if (isDefaultFallback && originalFileName) {
    const strippedOrig = originalFileName.replace(/\.[^/.]+$/, '').trim();
    if (strippedOrig && !GENERIC_UPLOAD_NAME_RE.test(strippedOrig)) {
      const normalizedOrig = strippedOrig.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
      const hasDiacritics = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(normalizedOrig);
      if (hasDiacritics) {
        const fromOrigMeta = extractSmartDocumentFilename(normalizedOrig, null);
        detected =
          fromOrigMeta !== 'Tài liệu đã chuyển đổi' && fromOrigMeta.length >= normalizedOrig.length * 0.7
            ? fromOrigMeta
            : cleanFilenameFragment(strippedOrig);
      } else {
        detected = cleanFilenameFragment(strippedOrig);
      }
    }
  }

  // 3. If still no structured title (e.g. single pasted math problem screenshot), extract a clean short problem snippet
  if (!detected || detected === 'Tài liệu đã chuyển đổi') {
    const snippet = extractShortProblemSnippet(combinedForDetection);
    if (snippet) {
      detected = snippet;
    } else {
      detected = language === 'en' ? 'Detailed Solution' : 'Lời giải bài tập';
    }
  }

  // Apply clean contextual prefix (similar exercises or solution) without duplicating existing prefixes
  if (similarCount && similarCount > 0) {
    const bare = detected.replace(/^(?:lời\s*giải|đáp\s*án|solution)\s*[-–:]?\s*/i, '').trim();
    return cleanFilenameFragment(`${similarCount} bài tập tương tự - ${bare || 'Bài tập'}`);
  }

  if (language === 'en') {
    if (/^(?:detailed\s+)?solution\b/i.test(detected)) return cleanFilenameFragment(detected);
    return cleanFilenameFragment(`Solution - ${detected}`);
  }

  if (/^(?:lời\s*giải|đáp\s*án|hướng\s*dẫn\s*chấm)\b/i.test(detected)) {
    return cleanFilenameFragment(detected);
  }
  return cleanFilenameFragment(`Lời giải ${detected}`);
};

