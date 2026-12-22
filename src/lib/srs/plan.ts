/** Lập danh sách ôn trong ngày: thẻ đến hạn (ưu tiên từ hay sai) và từ mới trong giới hạn mỗi ngày. */
import type { Word } from "@/lib/content/schema";
import { dayKey } from "@/lib/date";
import { masteryOf, overdueDays, State, type StoredCard } from "./card";

export interface PlanInput {
  cards: StoredCard[];
  words: Word[];
  now: number;
  /** Số từ mới tối đa mỗi ngày. */
  newPerDay: number;
  /** Tối đa số thẻ ôn trong một phiên. */
  maxReviews?: number;
  /** Chặng bắt đầu của người học (từ xếp lớp); từ mới lấy từ chặng này trước. */
  stage?: number;
  /** Chỉ lấy từ trong danh sách này (học theo chủ đề, luyện từ khó). */
  only?: Set<string>;
}

export interface Plan {
  review: string[];
  fresh: string[];
  /** Số thẻ đến hạn thật (trước khi cắt theo maxReviews). */
  dueCount: number;
  /** Số từ mới còn được học hôm nay. */
  newLeft: number;
}

/** Điểm ưu tiên ôn: quá hạn càng lâu so với khoảng ôn, sai càng nhiều, đang học lại thì càng lên trước. */
export function reviewPriority(c: StoredCard, now: number): number {
  const overdue = overdueDays(c, now) / Math.max(1, c.scheduled_days);
  const total = c.right + c.wrong;
  const wrongRatio = total ? c.wrong / total : 0;
  return overdue + 2 * wrongRatio + 0.3 * c.lapses + (c.state === State.Relearning || c.state === State.Learning ? 1 : 0);
}

export function newToday(cards: StoredCard[], now: number): number {
  const today = dayKey(new Date(now));
  return cards.filter((c) => dayKey(new Date(c.addedAt)) === today).length;
}

export function planDay(input: PlanInput): Plan {
  const { cards, words, now, newPerDay, maxReviews = 50, stage = 1, only } = input;
  const inScope = (id: string) => !only || only.has(id);
  const known = new Set(words.map((w) => w.id));
  const due = cards
    .filter((c) => known.has(c.wordId) && inScope(c.wordId) && c.state !== State.New && c.due <= now)
    .sort((a, b) => reviewPriority(b, now) - reviewPriority(a, now));

  const newLeft = Math.max(0, newPerDay - newToday(cards, now));
  const hasCard = new Set(cards.filter((c) => c.state !== State.New).map((c) => c.wordId));
  const order = new Map(words.map((w, i) => [w.id, i]));
  // Từ mới: chặng hiện tại trước, rồi chặng cao hơn, cuối cùng chặng thấp hơn; trong chặng: hay gặp trước.
  const stageRank = (s: number) => (s >= stage ? s - stage : 10 + (stage - s));
  const fresh = words
    .filter((w) => !hasCard.has(w.id) && inScope(w.id))
    .sort((a, b) => stageRank(a.stage) - stageRank(b.stage) || b.freq - a.freq || order.get(a.id)! - order.get(b.id)!)
    .slice(0, only ? Infinity : newLeft)
    .map((w) => w.id);

  return { review: due.slice(0, maxReviews).map((c) => c.wordId), fresh, dueCount: due.length, newLeft };
}

/** Thống kê mức thuộc của cả kho. */
export function masteryCounts(cards: StoredCard[], words: Word[]): Record<ReturnType<typeof masteryOf>, number> {
  const byId = new Map(cards.map((c) => [c.wordId, c]));
  const out = { new: 0, learning: 0, known: 0, mastered: 0 };
  for (const w of words) out[masteryOf(byId.get(w.id))] += 1;
  return out;
}

/** Ngưỡng sổ từ khó: sai ít nhất 2 lần, tỉ lệ sai từ 35% và chưa thuộc. */
export const HARD_MIN_WRONG = 2;
export const HARD_MIN_RATIO = 0.35;

export function hardWords(cards: StoredCard[], limit = Infinity): StoredCard[] {
  return cards
    .filter((c) => c.wrong >= HARD_MIN_WRONG && c.wrong / (c.right + c.wrong) >= HARD_MIN_RATIO && masteryOf(c) !== "mastered")
    .sort((a, b) => b.wrong / (b.right + b.wrong) - a.wrong / (a.right + a.wrong) || b.wrong - a.wrong)
    .slice(0, limit);
}
