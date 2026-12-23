/** Danh sách mini game từ vựng, cách chọn từ cho một ván và cách so kỷ lục. Hàm thuần. */
import type { Word } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";
import { isDue, State, type StoredCard } from "@/lib/srs/card";
import { hardWords } from "@/lib/srs/plan";
import { canSpell } from "./spell";

export type GameId = "ghep-cap" | "ghep-nghe" | "xep-chu" | "sinh-ton" | "chu-roi";

export interface GameInfo {
  title: string;
  /** Số từ của một ván đầy đủ (chỉ ván đầy đủ mới tính kỷ lục). */
  size: number;
  /** Ít từ hơn mức này thì không chơi được. */
  min: number;
  /** Chơi đến khi hết mạng: `size` là số từ bốc ra để xoay vòng, kỷ lục là số từ vượt qua. */
  endless?: boolean;
  /** Từ nào chơi được. */
  fits: (w: Word) => boolean;
}

export const GAMES: Record<GameId, GameInfo> = {
  "ghep-cap": { title: "Vali lên máy bay", size: 12, min: 4, fits: () => true },
  "ghep-nghe": { title: "Vali bí ẩn", size: 12, min: 4, fits: () => true },
  "xep-chu": { title: "Chuyến tàu chữ cái", size: 8, min: 1, fits: canSpell },
  "sinh-ton": { title: "Chạy trốn chó dữ", size: 40, min: 8, endless: true, fits: () => true },
  "chu-roi": { title: "Kho hàng nhảy dù", size: 40, min: 8, endless: true, fits: canSpell },
};
export const isGame = (id: string | null | undefined): id is GameId => !!id && Object.hasOwn(GAMES, id);

const RECENT_MS = 14 * 86_400_000;

/**
 * Từ cho một ván: chỉ lấy từ đã học. Ưu tiên từ đến hạn ôn, rồi từ khó, rồi từ mới học trong hai tuần,
 * rồi các từ còn lại; cùng mức thì ngẫu nhiên để ván sau không lặp lại ván trước.
 */
export function pickGameWords(o: { cards: readonly StoredCard[]; words: readonly Word[]; game: GameId; now: number; rng: () => number; size?: number }): Word[] {
  const { fits } = GAMES[o.game];
  const size = o.size ?? GAMES[o.game].size;
  const byId = new Map(o.words.map((w) => [w.id, w]));
  const hard = new Set(hardWords([...o.cards]).map((c) => c.wordId));
  const tier = (c: StoredCard) => (isDue(c, o.now) ? 0 : hard.has(c.wordId) ? 1 : o.now - c.addedAt < RECENT_MS ? 2 : 3);
  const learned = o.cards.filter((c) => c.state !== State.New && byId.has(c.wordId) && fits(byId.get(c.wordId)!));
  const picked = shuffle(learned, o.rng)
    .sort((a, b) => tier(a) - tier(b))
    .slice(0, size)
    .map((c) => byId.get(c.wordId)!);
  return shuffle(picked, o.rng);
}

export interface GameRecord {
  right: number;
  total: number;
  /** Thời gian chơi; không có khi tắt đồng hồ. */
  ms?: number;
  at: number;
}

/** Kỷ lục mới: đúng nhiều hơn, hoặc đúng bằng nhau mà nhanh hơn. */
export function beats(a: GameRecord, b: GameRecord | undefined): boolean {
  if (!b) return a.right > 0;
  if (a.right !== b.right) return a.right > b.right;
  return a.ms !== undefined && (b.ms === undefined || a.ms < b.ms);
}
