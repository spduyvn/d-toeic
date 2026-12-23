/** Luật game Ghép cặp: hai cột từ và nghĩa, chọn mỗi bên một ô. Hàm thuần. */
import type { Word } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";

export const BOARD = 6;
export type Side = "word" | "meaning";

const low = (s: string) => s.toLowerCase().trim();
/** Các nghĩa rời của một từ: "xếp ưu tiên, làm trước" có hai. */
const senses = (s: string) => low(s).split(/[,;/()]/).map((x) => x.trim()).filter(Boolean);
/** Hai từ dễ lẫn nên không được cùng bảng: trùng chữ, chung một nghĩa, hoặc đồng nghĩa với nhau. */
export function conflicts(a: Word, b: Word): boolean {
  const syn = (x: Word, y: Word) => (x.syn ?? []).some((s) => low(s) === low(y.word));
  return low(a.word) === low(b.word) || senses(a.vi).some((x) => senses(b.vi).includes(x)) || syn(a, b) || syn(b, a);
}

/**
 * Chia từ thành các bảng tối đa BOARD cặp, từ xung đột nằm khác bảng. Bảng quá nhỏ (một cặp) thì không có gì
 * để chọn nên bị bỏ, trừ khi chỉ có một bảng.
 */
export function splitBoards(words: readonly Word[]): Word[][] {
  const boards: Word[][] = Array.from({ length: Math.max(1, Math.ceil(words.length / BOARD)) }, () => []);
  for (const w of words) {
    const free = boards.filter((b) => b.length < BOARD && !b.some((x) => conflicts(x, w))).sort((a, b) => a.length - b.length)[0];
    if (free) free.push(w);
    else boards.push([w]);
  }
  const ok = boards.filter((b) => b.length > 1);
  return ok.length ? ok : boards.slice(0, 1);
}

export interface MatchState {
  /** Mã từ theo thứ tự hiện ở mỗi cột. */
  left: string[];
  right: string[];
  picked: { side: Side; id: string } | null;
  matched: string[];
  /** Từ (cột trái) từng bị ghép sai. */
  missed: string[];
  /** Cặp vừa ghép sai, để tô đỏ. */
  bad: { word: string; meaning: string } | null;
}

export function startMatch(words: readonly Word[], rng: () => number): MatchState {
  const ids = words.map((w) => w.id);
  return { left: shuffle(ids, rng), right: shuffle(ids, rng), picked: null, matched: [], missed: [], bad: null };
}

/** Chọn một ô: chọn lại cùng cột thì đổi, bấm lại ô đang chọn thì bỏ chọn, đủ hai bên thì chấm. */
export function pickTile(s: MatchState, side: Side, id: string): MatchState {
  if (s.matched.includes(id)) return s;
  const p = s.picked;
  if (!p || p.side === side) return { ...s, bad: null, picked: p?.id === id ? null : { side, id } };
  if (p.id === id) return { ...s, picked: null, bad: null, matched: [...s.matched, id] };
  const word = side === "word" ? id : p.id;
  const meaning = side === "word" ? p.id : id;
  return { ...s, picked: null, bad: { word, meaning }, missed: s.missed.includes(word) ? s.missed : [...s.missed, word] };
}

export const matchDone = (s: MatchState) => s.matched.length === s.left.length;
