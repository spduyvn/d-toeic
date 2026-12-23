import { describe, expect, it } from "vitest";
import { agoText, autoFileName, NO_BACKUP, shouldAutoBackup, shouldRemind } from "./backup-plan";

const NOW = new Date(2026, 11, 23, 12).getTime();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe("Nhắc sao lưu", () => {
  it("chưa sao lưu thì nhắc khi đã có đủ câu trả lời", () => {
    expect(shouldRemind(NO_BACKUP, 29, NOW)).toBe(false);
    expect(shouldRemind(NO_BACKUP, 30, NOW)).toBe(true);
  });
  it("đã sao lưu thì chờ 7 ngày và 30 câu mới", () => {
    const m = { at: NOW - 6 * DAY, answers: 100, snoozedUntil: 0 };
    expect(shouldRemind(m, 500, NOW)).toBe(false);
    expect(shouldRemind(m, 129, NOW + DAY)).toBe(false);
    expect(shouldRemind(m, 130, NOW + DAY)).toBe(true);
  });
  it("bấm Để sau thì im cho tới hạn", () => {
    const m = { ...NO_BACKUP, snoozedUntil: NOW + DAY };
    expect(shouldRemind(m, 999, NOW)).toBe(false);
    expect(shouldRemind(m, 999, NOW + DAY)).toBe(true);
  });
});

describe("Tự sao lưu", () => {
  const m = { at: NOW - HOUR, answers: 100, snoozedUntil: 0 };
  it("cần dữ liệu mới, và cách 4 giờ hoặc sang ngày khác", () => {
    expect(shouldAutoBackup(NO_BACKUP, 1, NOW)).toBe(true);
    expect(shouldAutoBackup(m, 101, NOW)).toBe(false);
    expect(shouldAutoBackup(m, 101, NOW + 3 * HOUR)).toBe(true);
    expect(shouldAutoBackup(m, 100, NOW + 5 * DAY)).toBe(false);
    const late = { ...m, at: new Date(2026, 11, 22, 23, 30).getTime() };
    expect(shouldAutoBackup(late, 101, new Date(2026, 11, 23, 0, 30).getTime())).toBe(true);
  });
  it("dữ liệu ít đi thì không ghi đè bản cũ", () => {
    expect(shouldAutoBackup(m, 0, NOW + 30 * DAY)).toBe(false);
    expect(shouldAutoBackup(m, 40, NOW + 30 * DAY)).toBe(false);
  });
  it("bảy tệp xoay vòng theo thứ", () => {
    const names = Array.from({ length: 14 }, (_, i) => autoFileName(new Date(2026, 11, 1 + i)));
    expect(new Set(names).size).toBe(7);
    expect(autoFileName(new Date(2026, 11, 23))).toBe("d-toeic-tu-dong-thu-4.json");
  });
  it("nói lần gần nhất theo ngày lịch", () => {
    expect(agoText(null, NOW)).toBe("Chưa sao lưu lần nào");
    expect([agoText(NOW - HOUR, NOW), agoText(NOW - 13 * HOUR, NOW), agoText(NOW - 5 * DAY, NOW)]).toEqual(["Hôm nay", "Hôm qua", "5 ngày trước"]);
  });
});
