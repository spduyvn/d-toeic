/** Luật game Đúng hay sai: hiện một từ và một nghĩa, hỏi có khớp không. Hàm thuần. */
import type { Word } from "@/lib/content/schema";
import { pickOne } from "@/lib/random";
import { conflicts } from "./match";

export interface TrueFalse {
  word: Word;
  shown: string;
  truth: boolean;
}

/** Một nửa số câu đúng. Nghĩa sai lấy từ một từ khác trong ván, ưu tiên cùng loại từ, không gần nghĩa với từ đang hỏi. */
export function askTrueFalse(word: Word, words: readonly Word[], rng: () => number): TrueFalse {
  const right: TrueFalse = { word, shown: word.vi, truth: true };
  if (rng() < 0.5) return right;
  const others = words.filter((w) => w.id !== word.id && !conflicts(w, word));
  const samePos = others.filter((w) => w.pos === word.pos);
  const from = samePos.length >= 3 ? samePos : others;
  return from.length ? { word, shown: pickOne(from, rng).vi, truth: false } : right;
}
