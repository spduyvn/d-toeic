/** Luật game Sinh tồn: chọn nghĩa của từ, ba mạng, thời gian mỗi câu ngắn dần. Hàm thuần. */
import type { Word } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";
import { conflicts } from "./match";

export const LIVES = 3;
/** Đúng liền bấy nhiêu thì được thêm một mạng. */
export const HEAL_EVERY = 10;
const FIRST_MS = 8000;
const LAST_MS = 2500;

/** Thời gian cho câu thứ `n` (từ 0): 8 giây, mỗi câu bớt 3%, không dưới 2,5 giây. */
export const limitMs = (n: number) => Math.max(LAST_MS, Math.round(FIRST_MS * 0.97 ** n));

/** Mạng và chuỗi đúng, dùng chung cho Sinh tồn và Chữ rơi. */
export interface Life {
  lives: number;
  streak: number;
}
export const FULL_LIFE: Life = { lives: LIVES, streak: 0 };
export function hit(l: Life, ok: boolean): Life {
  if (!ok) return { lives: Math.max(0, l.lives - 1), streak: 0 };
  const streak = l.streak + 1;
  return { streak, lives: streak % HEAL_EVERY === 0 ? Math.min(LIVES, l.lives + 1) : l.lives };
}

/** Bốn lựa chọn, không có hai nghĩa gần nhau; ưu tiên từ cùng loại. */
export function survivalOptions(word: Word, words: readonly Word[], rng: () => number): Word[] {
  const pool = shuffle(words, rng);
  const out = [word];
  for (const w of [...pool.filter((x) => x.pos === word.pos), ...pool.filter((x) => x.pos !== word.pos)]) {
    if (out.length === 4) break;
    if (w.id !== word.id && !out.some((x) => conflicts(x, w))) out.push(w);
  }
  return shuffle(out, rng);
}
