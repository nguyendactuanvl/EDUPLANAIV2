export type IntegrityHoChiMinhMode = "auto" | "sync_both" | "only_2907" | "only_2995";

export interface IntegrityHoChiMinhModeOption {
  id: IntegrityHoChiMinhMode;
  label: string;
}

export const INTEGRITY_HCM_MODES: readonly IntegrityHoChiMinhModeOption[] = [
  { id: "auto", label: "Tự động linh hoạt (Khuyên dùng)" },
  { id: "sync_both", label: "Đồng bộ giá trị giao thoa (Cả 2 khung)" },
  { id: "only_2907", label: "Chỉ Khung 2907 (GD Liêm chính)" },
  { id: "only_2995", label: "Chỉ Khung 2995 (Học tập theo Bác)" },
] as const;

export function getIntegrityHoChiMinhModeLabel(mode?: string): string {
  const found = INTEGRITY_HCM_MODES.find((m) => m.id === mode);
  return found ? found.label : INTEGRITY_HCM_MODES[0].label;
}

export function getIntegrityHoChiMinhFrameCode(mode?: string): string {
  if (mode === "only_2907") return "[Tích hợp 2907]";
  if (mode === "only_2995") return "[Tích hợp 2995]";
  return "[Tích hợp 2907 & 2995]";
}

export function getIntegrityHoChiMinhBoldTag(mode?: string): string {
  if (mode === "only_2907") return "**[Tích hợp GD Liêm chính (2907)]**";
  if (mode === "only_2995") return "**[Tích hợp Học tập theo Bác (2995)]**";
  return "**[Tích hợp GD Liêm chính & Học tập theo Bác]**";
}

export function buildIntegrityHoChiMinhPromptBlock(
  enabled: boolean,
  mode?: string
): string {
  if (!enabled) return "";
  const modeLabel = getIntegrityHoChiMinhModeLabel(mode);

  return `=== YÊU CẦU TÍCH HỢP KHUNG 2907 & KHUNG 2995 ===
Hãy tích hợp nội dung Giáo dục liêm chính (QĐ 2907/QĐ-BGDĐT) và Giáo dục học tập, thực hành tư tưởng, đạo đức, phương pháp, phong cách Hồ Chí Minh (QĐ 2995/QĐ-BGDĐT) theo chế độ: ${modeLabel}.

Các giá trị giao thoa cốt lõi cần ưu tiên khai thác:
- Cần, kiệm, liêm, chính;
- Trung thực, công bằng, trách nhiệm;
- Ý thức tổ chức, kỷ luật, tuân thủ pháp luật;
- Bảo vệ lợi ích chung;
- Lối sống giản dị, tiết kiệm;
- Tự giác học tập, lao động và rèn luyện.

Tuân thủ nghiêm ngặt 4 nguyên tắc tích hợp:
1. Thống nhất phương thức tổ chức: Xác định rõ địa chỉ tích hợp, mức độ tích hợp (Liên hệ / Bộ phận / Toàn phần) và hình thức đánh giá hành vi thực tế.
2. Khai thác đồng bộ các giá trị giao thoa khi nội dung bài học/hoạt động phù hợp.
3. Bảo đảm tính đặc thù của từng khung, không đồng nhất cơ học.
4. Tích hợp linh hoạt, tự nhiên, tuyệt đối không khiên cưỡng; nếu bài học chỉ phù hợp 1 khung thì chỉ tích hợp khung đó.

Quy cách thể hiện trong văn bản đầu ra:
- Nếu là Kế hoạch bài dạy (CV 5512):
  + Tại mục I. Mục tiêu (Phẩm chất): Nêu rõ biểu hiện phẩm chất gắn với nội dung tích hợp (ghi chú rõ mã khung: [Tích hợp 2907 & 2995] hoặc [Tích hợp 2907] / [Tích hợp 2995]).
  + Tại mục III. Tiến trình dạy học: Lồng ghép tự nhiên vào hoạt động Luyện tập, Vận dụng hoặc câu hỏi/bài toán thực tế, quy tắc làm việc nhóm, tự đánh giá trung thực. Đánh dấu rõ đoạn tích hợp bằng cụm từ in đậm **[Tích hợp GD Liêm chính & Học tập theo Bác]** (hoặc tên khung tương ứng).
- Nếu là Kế hoạch dạy học (KHDH / Phụ lục I): Bổ sung nội dung và địa chỉ tích hợp ngắn gọn vào cột Yêu cầu cần đạt hoặc cột Ghi chú.
- Nếu là Hoạt động giáo dục (HĐTN-HN / Sinh hoạt lớp): Thiết kế tình huống thực tiễn, tiêu chí thi đua minh bạch hoặc câu chuyện thực hành gắn với các giá trị giao thoa.
(Lưu ý định dạng: Giữ nguyên định dạng Markdown chuẩn và công thức LaTeX $...$/$$...$$, tuyệt đối không dùng mã HTML inline như <mark> hay <span> để đảm bảo tương thích 100% khi xuất Word, OMML và MathType.)`;
}
