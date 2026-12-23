/**
 * Luật game Xếp chữ: xem nghĩa, xếp các chữ cái rời thành từ. Đầy ô thì tự chấm; sai lần đầu được sửa,
 * sai lần hai thì hiện đáp án. Hàm thuần.
 */
import type { Word } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";

export const MAX_TRIES = 2;
export const MAX_HINTS = 2;

/** Từ đơn 4-10 chữ cái không dấu: ngắn hơn thì quá dễ, dài hơn thì không vừa một hàng ở màn 360px. */
export const canSpell = (w: Pick<Word, "word">) => /^[a-z]{4,10}$/i.test(w.word);

/** So từng chữ, không phân biệt hoa thường. Dùng chung cho mọi bài gõ từ. */
export function checkSpelling(word: string, typed: string): { correct: boolean; marks: boolean[] } {
  const a = [...word.toLowerCase()];
  const b = [...typed.toLowerCase()];
  return { correct: a.length === b.length && a.every((c, i) => c === b[i]), marks: b.map((c, i) => c === a[i]) };
}

export interface SpellState {
  word: string;
  /** Các chữ cái rời, thứ tự cố định trên màn hình. */
  tiles: string[];
  /** Mỗi ô chứa chỉ số chữ cái trong `tiles`, hoặc null. */
  slots: (number | null)[];
  /** Ô được gợi ý: khóa lại. */
  locked: boolean[];
  tries: number;
  hints: number;
  status: "playing" | "right" | "wrong";
}

export function startSpell(word: string, rng: () => number): SpellState {
  const letters = [...word.toLowerCase()];
  let tiles = shuffle(letters, rng);
  // Xáo mà ra đúng từ thì xoay một vị trí (từ toàn một chữ cái thì chịu)
  if (tiles.join("") === letters.join("")) tiles = [...tiles.slice(1), tiles[0]];
  return { word: letters.join(""), tiles, slots: letters.map(() => null), locked: letters.map(() => false), tries: 0, hints: 0, status: "playing" };
}

export const typedOf = (s: SpellState) => s.slots.map((i) => (i === null ? " " : s.tiles[i])).join("");
const full = (s: SpellState) => s.slots.every((i) => i !== null);
/** Đang hiện một lần xếp sai, chờ sửa. */
export const isBad = (s: SpellState) => s.status === "playing" && full(s);

function settle(s: SpellState): SpellState {
  if (!full(s)) return s;
  if (checkSpelling(s.word, typedOf(s)).correct) return { ...s, status: "right" };
  const tries = s.tries + 1;
  return { ...s, tries, status: tries >= MAX_TRIES ? "wrong" : "playing" };
}

/** Đặt một chữ vào ô trống đầu tiên. */
export function place(s: SpellState, tile: number): SpellState {
  const at = s.slots.indexOf(null);
  if (s.status !== "playing" || at < 0 || s.slots.includes(tile) || tile < 0 || tile >= s.tiles.length) return s;
  return settle({ ...s, slots: s.slots.map((x, i) => (i === at ? tile : x)) });
}

/** Gõ bàn phím: lấy chữ cái đó còn trong khay. */
export function typeLetter(s: SpellState, ch: string): SpellState {
  const tile = s.tiles.findIndex((t, i) => t === ch.toLowerCase() && !s.slots.includes(i));
  return tile < 0 ? s : place(s, tile);
}

export function removeAt(s: SpellState, slot: number): SpellState {
  if (s.status !== "playing" || s.locked[slot] || s.slots[slot] === null) return s;
  return { ...s, slots: s.slots.map((x, i) => (i === slot ? null : x)) };
}

/** Phím xóa: bỏ chữ cuối cùng không bị khóa. */
export function backspace(s: SpellState): SpellState {
  for (let i = s.slots.length - 1; i >= 0; i -= 1) if (s.slots[i] !== null && !s.locked[i]) return removeAt(s, i);
  return s;
}

/** Gợi ý: đặt đúng và khóa chữ đầu tiên còn trống hoặc còn sai. */
export function hint(s: SpellState): SpellState {
  if (s.status !== "playing" || s.hints >= MAX_HINTS) return s;
  const ok = (i: number) => s.slots[i] !== null && s.tiles[s.slots[i]!] === s.word[i];
  const at = s.slots.findIndex((_, i) => !ok(i));
  if (at < 0) return s;
  const need = s.word[at];
  const slots = [...s.slots];
  let tile = s.tiles.findIndex((t, i) => t === need && !slots.includes(i));
  if (tile < 0) {
    // Chữ cần tìm đang nằm ở một ô sai khác: lấy nó về
    const from = slots.findIndex((x, i) => x !== null && !ok(i) && s.tiles[x] === need);
    tile = slots[from]!;
    slots[from] = null;
  }
  slots[at] = tile;
  return settle({ ...s, slots, locked: s.locked.map((l, i) => l || i === at), hints: s.hints + 1 });
}

export const giveUp = (s: SpellState): SpellState => (s.status === "playing" ? { ...s, status: "wrong" } : s);

/** Nhớ ra nhưng còn vất vả: phải xem gợi ý hoặc sửa lại. */
export const wasHard = (s: SpellState) => s.hints > 0 || s.tries > 0;
