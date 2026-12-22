/** Thói quen học hằng ngày: biểu đồ 14 ngày, từ của ngày. Hàm thuần, ngày theo giờ địa phương. */
import type { Word } from "@/lib/content/schema";
import { dayKey } from "@/lib/date";
import { hashString } from "@/lib/random";
import { masteryOf, type StoredCard } from "@/lib/srs/card";

/** Lùi n ngày (lấy giữa trưa để tránh lệch giờ). */
export function daysAgo(now: number, n: number): string {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return dayKey(d);
}

export interface Snapshot {
  day: string;
  mastered: number;
  known: number;
  learning: number;
}

export interface HistoryPoint {
  date: string;
  mastered: number;
  known: number;
  learning: number;
  answers: number;
}

/** `count` ngày gần nhất; ngày không có ảnh chụp lấy giá trị gần nhất trước đó. */
export function historyOf(snapshots: Snapshot[], answers: Record<string, number>, now: number, count = 14): HistoryPoint[] {
  const sorted = [...snapshots].sort((a, b) => a.day.localeCompare(b.day));
  const byDay = new Map(sorted.map((s) => [s.day, s]));
  const start = daysAgo(now, count - 1);
  let last: Omit<Snapshot, "day"> = [...sorted].reverse().find((s) => s.day < start) ?? { mastered: 0, known: 0, learning: 0 };
  const out: HistoryPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const date = daysAgo(now, i);
    const s = byDay.get(date);
    if (s) last = s;
    out.push({ date, mastered: last.mastered, known: last.known, learning: last.learning, answers: answers[date] ?? 0 });
  }
  return out;
}

/** Từ của ngày: cố định theo ngày, chọn trong các từ chưa thuộc ở chặng hiện tại (hết thì cả kho). */
export function wordOfDay(words: Word[], cards: StoredCard[], now: number, stage = 1): Word | null {
  if (!words.length) return null;
  const byId = new Map(cards.map((c) => [c.wordId, c]));
  const notMastered = words.filter((w) => masteryOf(byId.get(w.id)) !== "mastered");
  const atStage = notMastered.filter((w) => w.stage === stage);
  const pool = atStage.length ? atStage : notMastered.length ? notMastered : words;
  return pool[hashString(dayKey(new Date(now))) % pool.length];
}
