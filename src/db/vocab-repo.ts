/** Đọc/ghi dữ liệu học từ vựng. Luật học nằm ở lib/srs; ở đây chỉ lưu. */
import type { Word } from "@/lib/content/schema";
import { dayKey } from "@/lib/date";
import { answerCard, newCard, type StoredCard } from "@/lib/srs/card";
import { masteryCounts } from "@/lib/srs/plan";
import type { QuestionKind } from "@/lib/vocab/questions";
import type { ToeicDB } from "./schema";

export interface VocabAnswer {
  wordId: string;
  kind: QuestionKind;
  correct: boolean;
  ms?: number;
  now?: number;
  retention?: number;
}

/** Ghi một câu trả lời từ vựng: cập nhật thẻ FSRS, nhật ký câu trả lời, ảnh chụp mức thuộc hôm nay. */
export async function recordVocabAnswer(db: ToeicDB, words: Word[], a: VocabAnswer): Promise<StoredCard> {
  const now = a.now ?? Date.now();
  const day = dayKey(new Date(now));
  return db.transaction("rw", db.cards, db.answers, db.snapshots, async () => {
    const card = (await db.cards.get(a.wordId)) ?? newCard(a.wordId, now);
    const next = answerCard(card, { kind: a.kind, correct: a.correct, ms: a.ms, now, retention: a.retention });
    await db.cards.put(next);
    await db.answers.add({ at: now, day, source: "vocab", itemId: a.wordId, kind: a.kind, correct: a.correct, ms: a.ms });
    const counts = masteryCounts(await db.cards.toArray(), words);
    await db.snapshots.put({ day, mastered: counts.mastered, known: counts.known, learning: counts.learning });
    return next;
  });
}

/** Số câu trả lời theo ngày (mọi nguồn). */
export async function answersByDay(db: ToeicDB, sinceDay: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  await db.answers.where("day").aboveOrEqual(sinceDay).each((r) => {
    out[r.day] = (out[r.day] ?? 0) + 1;
  });
  return out;
}
