/** Chọn kiểu câu hỏi cho một từ theo mức thuộc: từ mới hỏi nhận biết, từ đã biết hỏi vận dụng. */
import type { QuestionKind } from "@/lib/vocab/questions";
import { masteryOf, type StoredCard } from "./card";

const BY_LEVEL: Record<ReturnType<typeof masteryOf>, QuestionKind[]> = {
  new: ["meaning", "listen", "reverse"],
  learning: ["meaning", "listen", "reverse", "cloze"],
  known: ["reverse", "cloze", "listen", "family", "collocation", "synonym"],
  mastered: ["cloze", "family", "collocation", "synonym", "reverse"],
};

/**
 * Kiểu câu tiếp theo: trong các kiểu hợp mức thuộc (và sinh được cho từ này), ưu tiên kiểu chưa từng
 * trả lời đúng theo thứ tự; nếu đã đúng hết thì bốc ngẫu nhiên, kiểu hay sai được trọng số cao hơn.
 */
export function chooseKind(card: StoredCard | undefined, available: QuestionKind[], rng: () => number = Math.random): QuestionKind {
  const level = masteryOf(card);
  let pool = BY_LEVEL[level].filter((k) => available.includes(k));
  if (!pool.length) pool = available.length ? available : ["meaning"];
  const kinds = card?.kinds ?? {};
  const untried = pool.find((k) => !(kinds[k]?.right));
  if (untried) return untried;
  const weights = pool.map((k) => 1 + 2 * (kinds[k]?.wrong ?? 0));
  let r = rng() * weights.reduce((s, w) => s + w, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r < 0) return pool[i];
  }
  return pool[pool.length - 1];
}
