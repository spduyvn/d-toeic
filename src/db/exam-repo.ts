/** Lưu lượt thi thử. Dựng đề và chấm điểm nằm ở lib/exam; ở đây chỉ đọc/ghi. */
import { dayKey } from "@/lib/date";
import { EXAM_MINUTES, type ExamPaper } from "@/lib/exam/paper";
import type { ExamResult } from "@/lib/exam/score";
import { trackMistakes } from "./mistake-repo";
import type { ExamRow, ToeicDB } from "./schema";

export async function startExam(db: ToeicDB, o: { seed: number; units: string[]; now?: number }): Promise<number> {
  const now = o.now ?? Date.now();
  return db.exams.add({ startedAt: now, deadline: now + EXAM_MINUTES * 60_000, status: "doing", seed: o.seed, units: o.units, answers: {}, played: [] });
}

/** Lượt đang làm dở (mới nhất), nếu có. */
export async function currentExam(db: ToeicDB): Promise<ExamRow | undefined> {
  const doing = await db.exams.where("status").equals("doing").toArray();
  return doing.sort((a, b) => b.startedAt - a.startedAt)[0];
}

export async function saveExamAnswer(db: ToeicDB, id: number, n: number, picked: number): Promise<void> {
  await db.transaction("rw", db.exams, async () => {
    const row = await db.exams.get(id);
    if (!row || row.status !== "doing") return;
    await db.exams.update(id, { answers: { ...row.answers, [n]: picked } });
  });
}

export async function markPlayed(db: ToeicDB, id: number, unitId: string): Promise<void> {
  await db.transaction("rw", db.exams, async () => {
    const row = await db.exams.get(id);
    if (!row || row.played.includes(unitId)) return;
    await db.exams.update(id, { played: [...row.played, unitId] });
  });
}

/**
 * Nộp bài: lưu kết quả và ghi từng câu vào nhật ký câu trả lời (nguồn "exam", kiểu part1..part7)
 * để tính vào mục tiêu ngày và chuỗi ngày. Câu chọn sai vào sổ lỗi, câu bỏ trống thì không. Nộp hai lần không ghi trùng.
 */
export async function finishExam(db: ToeicDB, id: number, paper: ExamPaper, result: ExamResult, now = Date.now()): Promise<void> {
  await db.transaction("rw", db.exams, db.answers, db.mistakes, async () => {
    const row = await db.exams.get(id);
    if (!row || row.status === "done") return;
    const finishedAt = Math.min(now, row.deadline);
    await db.exams.update(id, { status: "done", finishedAt, result });
    const day = dayKey(new Date(now));
    const log = paper.questions.map((q) => ({ at: now, day, source: "exam", itemId: q.qid, kind: `part${q.part}`, correct: row.answers[q.n] === q.correctIndex }));
    await db.answers.bulkAdd(log);
    await trackMistakes(db, log.filter((_, i) => row.answers[paper.questions[i].n] !== undefined));
  });
}

export const finishedExams = async (db: ToeicDB): Promise<ExamRow[]> => (await db.exams.where("status").equals("done").toArray()).sort((a, b) => a.startedAt - b.startedAt);

export const deleteExam = (db: ToeicDB, id: number) => db.exams.delete(id);
