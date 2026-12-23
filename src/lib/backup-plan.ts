/** Khi nào nhắc sao lưu, khi nào tự sao lưu. Hàm thuần. */
import { dayKey } from "./date";

/** Thông tin sao lưu của riêng máy này (không nằm trong tệp sao lưu). */
export interface BackupMeta {
  /** Lần sao lưu gần nhất (ms). */
  at: number | null;
  /** Số câu trả lời có trong bản sao lưu đó. */
  answers: number;
  /** Đã bấm "Để sau": chưa nhắc lại trước lúc này. */
  snoozedUntil: number;
}
export const NO_BACKUP: BackupMeta = { at: null, answers: 0, snoozedUntil: 0 };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const REMIND_DAYS = 7;
/** Học ít hơn mức này kể từ lần sao lưu trước thì chưa đáng nhắc. */
export const REMIND_ANSWERS = 30;
export const SNOOZE_MS = 3 * DAY;

/** Nhắc khi đã có đủ dữ liệu mới, và chưa sao lưu lần nào hoặc đã quá 7 ngày. */
export function shouldRemind(m: BackupMeta, answers: number, now: number): boolean {
  if (now < m.snoozedUntil || answers - m.answers < REMIND_ANSWERS) return false;
  return m.at === null || now - m.at >= REMIND_DAYS * DAY;
}

/**
 * Tự ghi vào thư mục đã chọn: có dữ liệu mới, và sang ngày khác hoặc đã quá 4 giờ. Dữ liệu ít đi so với bản trước
 * thì không ghi, để kho bị hỏng hay bị xóa không đè lên bản sao lưu còn tốt.
 */
export function shouldAutoBackup(m: BackupMeta, answers: number, now: number): boolean {
  if (answers <= m.answers) return false;
  return m.at === null || now - m.at >= 4 * HOUR || dayKey(new Date(m.at)) !== dayKey(new Date(now));
}

/** Mỗi thứ trong tuần một tệp, ghi đè sau một tuần: luôn có vài bản cũ mà thư mục không phình ra. */
export const autoFileName = (now: Date) => `d-toeic-tu-dong-${["chu-nhat", "thu-2", "thu-3", "thu-4", "thu-5", "thu-6", "thu-7"][now.getDay()]}.json`;

export function agoText(at: number | null, now: number): string {
  if (at === null) return "Chưa sao lưu lần nào";
  const days = Math.round((Date.parse(dayKey(new Date(now))) - Date.parse(dayKey(new Date(at)))) / DAY);
  return days <= 0 ? "Hôm nay" : days === 1 ? "Hôm qua" : `${days} ngày trước`;
}
