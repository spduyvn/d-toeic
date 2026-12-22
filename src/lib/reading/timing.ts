/**
 * Thời gian gợi ý cho phần Đọc, chia từ chuẩn 75 phút cho 100 câu: Part 5 khoảng 20 giây một câu,
 * Part 6 khoảng 30 giây một chỗ trống, Part 7 khoảng 1 phút một câu (bài ghép 70 giây vì phải đọc nhiều bài).
 */
export const SECONDS_PER_QUESTION = { part5: 20, part6: 30, part7: 60, part7multi: 70 } as const;
export type TimedPart = keyof typeof SECONDS_PER_QUESTION;

export const timeLimitMs = (part: TimedPart, questions: number) => SECONDS_PER_QUESTION[part] * questions * 1000;

/** Hiển thị thời gian còn lại dạng m:ss hoặc h:mm:ss; số âm hiện dấu trừ (quá giờ). */
export function formatClock(ms: number): string {
  const neg = ms < 0;
  const total = Math.floor(Math.abs(ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const body = h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
  return neg ? `-${body}` : body;
}

export const TIPS: Record<"part5" | "part6" | "part7", string[]> = {
  part5: [
    "Đọc bốn phương án trước: nếu chúng cùng gốc từ (decide, decision, decisive...) thì đây là câu từ loại, chỉ cần nhìn từ đứng trước và sau chỗ trống.",
    "Phương án là các thì khác nhau: tìm dấu hiệu thời gian (yesterday, since, by next week).",
    "Phương án là các từ khác nghĩa: đọc cả câu, đây là câu từ vựng; không chắc thì chọn nhanh và đi tiếp.",
    "Không dừng quá 30 giây ở một câu: Part 7 cần thời gian hơn.",
  ],
  part6: [
    "Đọc lướt cả đoạn trước khi làm: câu chọn thì và câu chèn câu phụ thuộc vào các câu xung quanh.",
    "Câu chèn câu: xem câu trước và sau chỗ trống nói về điều gì, chọn câu nối tiếp đúng ý và đúng từ nối.",
    "Đại từ (it, they, this) phải khớp với danh từ đã nhắc trước đó.",
  ],
  part7: [
    "Đọc câu hỏi trước, gạch từ khóa (tên, ngày, con số), rồi tìm trong bài.",
    "Câu hỏi mục đích thường nằm ở đầu bài; câu hỏi chi tiết thì đáp án hay diễn đạt lại bằng từ đồng nghĩa.",
    "Câu NOT true: loại ba phương án có trong bài, còn lại là đáp án.",
    "Bài ghép: luôn có ít nhất một câu phải nối thông tin hai bài (ví dụ giá ở bảng và số người ở email).",
    "Tin nhắn: câu hỏi \"what does ... mean\" phải đọc câu ngay trước câu được trích.",
  ],
};
