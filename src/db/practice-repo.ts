/** Đọc/ghi câu trả lời ngữ pháp, Part 5/6 và nghe. Luật luyện tập nằm ở lib/grammar, lib/listening; ở đây chỉ lưu. */
import { dayKey } from "@/lib/date";
import type { PracticeSource } from "@/lib/grammar/practice";
import { LISTENING_SOURCES, type ListeningSource } from "@/lib/listening/sources";
import type { Reason } from "@/lib/mistakes/schedule";
import { trackMistakes } from "./mistake-repo";
import type { AnswerRow, ToeicDB } from "./schema";

export const PRACTICE_SOURCES: PracticeSource[] = ["grammar", "part5", "part6"];

export interface PracticeAnswer {
  source: PracticeSource | ListeningSource | "part7" | "pronunciation";
  itemId: string;
  correct: boolean;
  ms?: number;
  now?: number;
  /** Lý do sai người học vừa chọn (ghi vào sổ lỗi). */
  reason?: Reason;
}

/** Ghi một câu trả lời vào nhật ký (dùng cho chuỗi ngày, mục tiêu ngày và thống kê chủ điểm) và cập nhật sổ lỗi. */
export async function recordPracticeAnswer(db: ToeicDB, a: PracticeAnswer): Promise<void> {
  const now = a.now ?? Date.now();
  await db.transaction("rw", db.answers, db.mistakes, async () => {
    await db.answers.add({ at: now, day: dayKey(new Date(now)), source: a.source, itemId: a.itemId, kind: a.source, correct: a.correct, ms: a.ms });
    await trackMistakes(db, [{ source: a.source, itemId: a.itemId, correct: a.correct, at: now, reason: a.reason }]);
  });
}

/** Mọi câu trả lời ngữ pháp và Part 5/6 (cả câu Part 5/6 trong đề thi sau này nếu dùng cùng mã mục). */
export function practiceAnswers(db: ToeicDB): Promise<AnswerRow[]> {
  return db.answers.where("source").anyOf(PRACTICE_SOURCES).toArray();
}

/** Mọi câu trả lời nghe (Part 1-4 và chép chính tả). */
export function listeningAnswers(db: ToeicDB): Promise<AnswerRow[]> {
  return db.answers.where("source").anyOf(LISTENING_SOURCES).toArray();
}

/** Mọi câu trả lời Part 7 khi luyện (không tính đề thi thử). */
export function readingAnswers(db: ToeicDB): Promise<AnswerRow[]> {
  return db.answers.where("source").equals("part7").toArray();
}
