/** Chọn bài nghe cho một lượt luyện. Hàm thuần: nhận lịch sử, trả danh sách. */
import type { AnswerRow } from "@/db/schema";
import { shuffle } from "@/lib/random";
import { DICTATION, TALKS, type DictationItem, type ListeningSource, type Talk } from "./data";

export interface History {
  /** Mã mục → số lần đã làm. */
  seen: Map<string, number>;
  /** Mã mục làm sai ở lần gần nhất. */
  missed: Set<string>;
  /** Mã câu Part 1/2 đang ở sổ lỗi: để dành cho sổ lỗi hỏi lại đúng ngày. */
  waiting?: Set<string>;
}

/** Lịch sử theo mã mục của một nguồn (part1, part2, dictation...). Câu Part 3/4 tính theo bài. */
export function historyOf(answers: readonly AnswerRow[], source: ListeningSource): History {
  const seen = new Map<string, number>();
  const last = new Map<string, AnswerRow>();
  for (const a of [...answers].filter((x) => x.source === source).sort((x, y) => x.at - y.at)) {
    const id = source === "part3" || source === "part4" ? a.itemId.replace(/-\d+$/, "") : a.itemId;
    seen.set(id, (seen.get(id) ?? 0) + 1);
    last.set(a.itemId, a);
  }
  const missed = new Set<string>();
  for (const [itemId, a] of last) if (!a.correct) missed.add(itemId);
  return { seen, missed };
}

interface Pickable {
  id: string;
  stage: number;
}

/**
 * Chọn `count` mục: câu đang ở sổ lỗi xếp cuối (-4); ưu tiên câu làm sai lần gần nhất mà không có trong sổ
 * (+3, chỉ còn chép chính tả), câu chưa làm (+2), câu thuộc chặng hiện tại trở xuống (+1); cùng điểm thì ngẫu nhiên.
 */
export function pickItems<T extends Pickable>(items: readonly T[], h: History, o: { count: number; stage: number; rng: () => number }): T[] {
  const scored = shuffle(items, o.rng).map((it) => ({
    it,
    score: (h.waiting?.has(it.id) ? -4 : h.missed.has(it.id) ? 3 : 0) + (h.seen.has(it.id) ? 0 : 2) + (it.stage <= o.stage ? 1 : 0),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, o.count).map((x) => x.it);
}

/** Bài Part 3/4 tiếp theo: chưa nghe hoặc nghe ít nhất, ưu tiên chặng hiện tại trở xuống. */
export function pickTalk(part: 3 | 4, h: History, o: { stage: number; rng: () => number; exclude?: string }): Talk {
  const pool = TALKS.filter((t) => t.part === part && t.id !== o.exclude);
  const ranked = shuffle(pool, o.rng).sort((a, b) => {
    const s = (h.seen.get(a.id) ?? 0) - (h.seen.get(b.id) ?? 0);
    if (s) return s;
    return Number(a.stage > o.stage) - Number(b.stage > o.stage);
  });
  return ranked[0];
}

/** Câu chép chính tả cho một lượt. */
export function pickDictation(h: History, o: { count: number; stage: number; rng: () => number }): DictationItem[] {
  return pickItems(DICTATION, h, o);
}

/** Tóm tắt cuối lượt: kỹ năng sai nhiều nhất trước. */
export function skillSummary(results: { skill?: string; correct: boolean }[]): { skill: string; wrong: number; total: number }[] {
  const map = new Map<string, { wrong: number; total: number }>();
  for (const r of results) {
    if (!r.skill) continue;
    const s = map.get(r.skill) ?? { wrong: 0, total: 0 };
    s.total += 1;
    if (!r.correct) s.wrong += 1;
    map.set(r.skill, s);
  }
  return [...map.entries()].map(([skill, s]) => ({ skill, ...s })).sort((a, b) => b.wrong - a.wrong || b.total - a.total);
}
