/** Kỷ lục mini game (bảng kv, có trong sao lưu) và ghi từ đã chơi vào lịch ôn. */
import type { Word } from "@/lib/content/schema";
import { beats, type GameId, type GameRecord } from "@/lib/games/games";
import { NEW_DUEL, settleDuel, type DuelOutcome, type DuelState } from "@/lib/games/duel";
import { isDue, State } from "@/lib/srs/card";
import type { ToeicDB } from "./schema";
import { recordVocabAnswer } from "./vocab-repo";

const KEY = "games";
export type GameRecords = Partial<Record<GameId, GameRecord>>;

export const loadRecords = async (db: ToeicDB): Promise<GameRecords> => ((await db.kv.get(KEY))?.value as GameRecords | undefined) ?? {};

/** Lưu nếu là kỷ lục mới; trả về có phải kỷ lục không. */
export async function saveRecord(db: ToeicDB, game: GameId, r: GameRecord): Promise<boolean> {
  return db.transaction("rw", db.kv, async () => {
    const all = await loadRecords(db);
    if (!beats(r, all[game])) return false;
    await db.kv.put({ key: KEY, value: { ...all, [game]: r } });
    return true;
  });
}

const DUEL_KEY = "duel";
/** Hạng, điểm gần đây và bóng của chế độ đấu (bảng kv, có trong sao lưu). */
export const loadDuel = async (db: ToeicDB): Promise<DuelState> => ({ ...NEW_DUEL, ...((await db.kv.get(DUEL_KEY))?.value as Partial<DuelState> | undefined) });

export async function finishDuel(db: ToeicDB, run: Parameters<typeof settleDuel>[1]): Promise<DuelOutcome> {
  return db.transaction("rw", db.kv, async () => {
    const out = settleDuel(await loadDuel(db), run);
    await db.kv.put({ key: DUEL_KEY, value: out.state });
    return out;
  });
}

/**
 * Ghi một từ xếp chữ vào lịch ôn, chỉ khi từ đã đến hạn: chơi lại từ vừa ôn xong thì đúng cũng không có nghĩa
 * là nhớ lâu hơn. Trả về có ghi không.
 */
export async function recordSpelling(db: ToeicDB, words: Word[], a: { wordId: string; correct: boolean; hard: boolean; ms?: number; now?: number; retention?: number }): Promise<boolean> {
  const now = a.now ?? Date.now();
  const card = await db.cards.get(a.wordId);
  if (!card || card.state === State.New || !isDue(card, now)) return false;
  await recordVocabAnswer(db, words, { ...a, now, kind: "spell" });
  return true;
}
