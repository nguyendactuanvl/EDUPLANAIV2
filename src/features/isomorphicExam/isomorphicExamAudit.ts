export interface IsomorphicAuditPatch {
  findText: string;
  replaceText: string;
}

export interface IsomorphicAuditFinding {
  questionLabel: string;
  section: string;
  status: 'ok' | 'fixed' | 'warning';
  errorType: string;
  issueDescription: string;
  originalAnswer: string;
  verifiedAnswer: string;
  fixApplied: string;
  examPatch?: IsomorphicAuditPatch | null;
  gradingPatches?: IsomorphicAuditPatch[];
}

export interface IsomorphicAuditResult {
  success: boolean;
  allCorrectInitially: boolean;
  readyToUse100Percent: boolean;
  totalQuestionsChecked: number;
  okCount: number;
  errorCount: number;
  fixedCount: number;
  remainingWarningCount: number;
  summary: string;
  findings: IsomorphicAuditFinding[];
  correctedExamMarkdown: string;
  correctedGradingMarkdown: string;
  examWasModified: boolean;
  gradingWasModified: boolean;
  modelUsed?: string;
}

export interface SvgVaultResult {
  masked: string;
  vault: string[];
}

/**
 * Masks <svg-wrapper>...</svg-wrapper> and <svg>...</svg> blocks with stable placeholders
 * so AI auditing/patching never corrupts, truncates, or alters mathematical diagrams.
 */
export function vaultSvgBlocksForAudit(markdown: string): SvgVaultResult {
  if (!markdown) return { masked: '', vault: [] };
  const vault: string[] = [];
  let masked = markdown.replace(/<svg-wrapper\b[\s\S]*?<\/svg-wrapper>/gi, (m) => {
    const idx = vault.length;
    vault.push(m);
    return `@@AUDIT_SVG_${idx}@@`;
  });
  masked = masked.replace(/<svg\b[\s\S]*?<\/svg>/gi, (m) => {
    const idx = vault.length;
    vault.push(m);
    return `@@AUDIT_SVG_${idx}@@`;
  });
  return { masked, vault };
}

export function restoreSvgBlocksFromAudit(markdown: string, vault: string[]): string {
  if (!markdown || !vault.length) return markdown;
  return markdown.replace(/@@AUDIT_SVG_(\d+)@@/g, (full, idxStr) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && idx >= 0 && idx < vault.length ? vault[idx] : full;
  });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Applies targeted find/replace patches to Markdown text cleanly:
 * 1) Exact substring replacement
 * 2) Whitespace-flexible regex match (handles minor newline/space differences)
 */
export function applyAuditPatchesToMarkdown(
  original: string,
  patches: IsomorphicAuditPatch[]
): { updated: string; appliedCount: number; failedPatches: IsomorphicAuditPatch[] } {
  let current = original;
  let appliedCount = 0;
  const failedPatches: IsomorphicAuditPatch[] = [];

  for (const patch of patches) {
    const find = (patch?.findText || '').trim();
    const replace = (patch?.replaceText || '').trim();
    if (!find || !replace || find === replace) continue;

    if (current.includes(find)) {
      current = current.replace(find, replace);
      appliedCount += 1;
      continue;
    }

    // Try whitespace-normalized fuzzy match
    const tokens = find.split(/\s+/).filter(Boolean);
    if (tokens.length >= 2) {
      const pattern = tokens.map(escapeRegExp).join('\\s+');
      try {
        const re = new RegExp(pattern);
        if (re.test(current)) {
          current = current.replace(re, () => replace);
          appliedCount += 1;
          continue;
        }
      } catch {
        // Ignore regex failure
      }
    }

    failedPatches.push(patch);
  }

  return { updated: current, appliedCount, failedPatches };
}

export function buildIsomorphicExamAuditPrompt(params: {
  examCode: string;
  maskedExamMarkdown: string;
  maskedGradingMarkdown: string;
  subjectHint?: string;
  gradeHint?: string;
}): string {
  const { examCode, maskedExamMarkdown, maskedGradingMarkdown, subjectHint, gradeHint } = params;

  return `Bạn là **Hội đồng Thẩm định Đề thi Quốc gia & Chuyên gia Toán - STEM** (${subjectHint || 'Toán học'}${gradeHint ? `, ${gradeHint}` : ''}) khắt khe nhất, với mục tiêu **ĐẢM BẢO CHÍNH XÁC TUYỆT ĐỐI 100% — KHÔNG CÒN BẤT KỲ SAI SÓT NÀO** trước khi giáo viên đem đề đi in hoặc phát cho học sinh.

Hãy thực hiện **TỰ GIẢI ĐỘC LẬP 100% TỪ ĐẦU ĐẾN CUỐI** mọi câu hỏi trong **ĐỀ THI TƯƠNG TỰ (MÃ ĐỀ ${examCode})** và đối chiếu từng chi tiết với **ĐÁP ÁN & HƯỚNG DẪN CHẤM** bên dưới!

=====================================================================
PHẦN A: ĐỀ THI TƯƠNG TỰ (MÃ ĐỀ ${examCode})
=====================================================================
${maskedExamMarkdown}

=====================================================================
PHẦN B: ĐÁP ÁN & HƯỚNG DẪN CHẤM HIỆN TẠI
=====================================================================
${maskedGradingMarkdown}

=====================================================================
QUY TRÌNH KIỂM TRA & TỰ SỬA BẮT BUỘC CHO TỪNG CÂU HỎI
=====================================================================
1. **Tự giải độc lập 100% mọi câu hỏi** (không tin mù quáng lời giải cũ!):
   - Tính lại toàn bộ đạo hàm, cực trị, tiệm cận, nguyên hàm, tích phân, phương trình, bất phương trình, hình học $Oxy$/$Oxyz$, hình không gian, xác suất, thống kê ghép nhóm, lượng giác, mũ–logarit, dãy số, giới hạn...
2. **Kiểm tra Phần I (Trắc nghiệm nhiều lựa chọn A, B, C, D):**
   - Kiểm tra xem đề bài có đủ dữ kiện và chặt chẽ không.
   - BẮT BUỘC có **ĐÚNG 01 phương án đúng duy nhất** trong 4 phương án A, B, C, D (không có 2 đáp án cùng đúng, không thiếu đáp án đúng).
   - Nếu cả 4 phương án đều sai hoặc có 2 phương án trùng nhau: BẮT BUỘC tạo \`examPatch\` sửa đúng phương án trong Đề thi VÀ tạo \`gradingPatches\` sửa đồng bộ cả Bảng đáp án nhanh lẫn Lời giải chi tiết!
   - Đối chiếu 3 nơi phải khớp tuyệt đối 100%: **(i) Kết quả tự giải của bạn**, **(ii) Chữ cái trong Bảng đáp án nhanh**, **(iii) Chữ cái & phép tính trong Lời giải chi tiết**.
3. **Kiểm tra Phần II (Trắc nghiệm Đúng – Sai, các ý a, b, c, d):**
   - Tự kiểm chứng độc lập TỪNG ý a), b), c), d) là **Đúng** hay **Sai**.
   - Nếu sai nhãn Đúng/Sai hoặc lập luận chứng minh sai: BẮT BUỘC sửa đồng bộ cả Bảng đáp án nhanh lẫn phần giải thích chi tiết trong \`gradingPatches\`.
4. **Kiểm tra Phần III (Trắc nghiệm Trả lời ngắn):**
   - Tính chính xác đáp số cuối cùng (dấu âm/dương, đơn vị, quy tắc làm tròn hàng phần mười / hàng phần trăm theo yêu cầu đề).
   - Đối chiếu khớp 100% giữa Bảng đáp án nhanh và Lời giải chi tiết.
5. **Kiểm tra Phần IV (Tự luận):**
   - Rà soát từng bước biến đổi, điều kiện xác định, dấu của bất đẳng thức, điều kiện dấu bằng, kết luận cuối cùng và tổng điểm các bước chia nhỏ ($0,25$ điểm).
6. **BẢO TOÀN 100% ĐỊNH DẠNG & HÌNH VẼ:**
   - TUYỆT ĐỐI GIỮ NGUYÊN mọi mã giữ chỗ \`@@AUDIT_SVG_N@@\` nếu đoạn văn có chứa chúng.
   - Mọi công thức, ký hiệu, biến đơn lẻ ($x, y, m, a...$) phải bọc chuẩn trong \`$...$\` hoặc \`$$...$$\`, dùng \`\\frac\` (không dùng \`\\dfrac\`), tiếng Việt UTF-8 chuẩn.
7. **QUY TẮC TRẢ VỀ PATCH SỬA CHÍNH XÁC:**
   - Với câu ĐÃ ĐÚNG 100%: đặt \`status = "ok"\`, \`errorType = "NONE"\`, \`issueDescription = ""\`, \`fixApplied = ""\`, \`examPatch = null\`, \`gradingPatches = []\`.
   - Với BẤT KỲ câu nào CÓ SAI SÓT (dù nhỏ nhất):
     * Đặt \`status = "fixed"\`.
     * Ghi rõ \`originalAnswer\`, \`verifiedAnswer\`, \`issueDescription\` (nêu chính xác lỗi sai ở đâu), và \`fixApplied\` (đã sửa thành gì).
     * Nếu cần sửa đề bài / phương án A, B, C, D trong Đề thi: điền \`examPatch: { findText, replaceText }\` với \`findText\` trích NGUYÊN VĂN chính xác từ PHẦN A (đủ ngữ cảnh 1–3 dòng để khớp duy nhất) và \`replaceText\` là đoạn đã sửa chuẩn 100%.
     * Điền \`gradingPatches\` (mảng 1 hoặc nhiều cặp \`{ findText, replaceText }\` trích NGUYÊN VĂN từ PHẦN B) để sửa ĐỒNG BỘ cả **Bảng đáp án nhanh** lẫn **Lời giải chi tiết**!
   - BẮT BUỘC liệt kê ĐẦY ĐỦ tất cả các câu hỏi có trong đề vào mảng \`findings\` theo đúng thứ tự từ câu đầu đến câu cuối.`;
}

export function buildFallbackFullSyncPrompt(params: {
  targetType: 'exam' | 'grading';
  maskedOriginal: string;
  unappliedFixes: Array<{
    questionLabel: string;
    issueDescription: string;
    originalAnswer: string;
    verifiedAnswer: string;
    fixApplied: string;
  }>;
}): string {
  const label =
    params.targetType === 'exam'
      ? 'ĐỀ THI TƯƠNG TỰ'
      : 'ĐÁP ÁN & HƯỚNG DẪN CHẤM CHI TIẾT';

  return `Hãy cập nhật CHÍNH XÁC các điểm cần chỉnh sửa sau vào tài liệu **${label}** bên dưới.
QUY TẮC BẮT BUỘC:
- CHỈ sửa đúng các câu/mục được liệt kê trong DANH SÁCH CHỈNH SỬA (bao gồm cả Bảng đáp án nhanh nếu là tài liệu Đáp án & HDC).
- GIỮ NGUYÊN 100% mọi câu hỏi khác, giữ nguyên cấu trúc bảng Markdown, giữ nguyên 100% mọi thẻ giữ chỗ \`@@AUDIT_SVG_N@@\`.
- Công thức Toán dùng chuẩn LaTeX \`$...$\` / \`$$...$$\`, luôn dùng \`\\frac\`, giữ tiếng Việt chuẩn UTF-8.
- CHỈ trả về toàn văn Markdown đã cập nhật (không bọc code fence \`\`\`markdown, không giải thích thêm).

DANH SÁCH CHỈNH SỬA CẦN ÁP DỤNG:
${params.unappliedFixes
  .map(
    (f, i) =>
      `${i + 1}. ${f.questionLabel}: ${f.issueDescription} | Đáp án gốc: ${f.originalAnswer} → Đáp án chuẩn: ${f.verifiedAnswer} | Chỉnh sửa: ${f.fixApplied}`
  )
  .join('\n')}

TÀI LIỆU ${label} GỐC:
${params.maskedOriginal}`;
}
