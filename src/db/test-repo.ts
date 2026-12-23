/** Lưu bài xếp lớp và bài kiểm tra cuối chặng. Luật chấm ở lib/placement; ở đây chỉ ghi/đọc. */
import { dayKey } from "@/lib/date";
import { answerItemId } from "@/lib/placement/bank";
import { trackMistakes } from "./mistake-repo";
import type { TestRow, ToeicDB } from "./schema";

/** Lưu một lần làm bài và ghi từng câu vào nhật ký (nguồn "test", tính vào mục tiêu ngày) và sổ lỗi. */
export async function saveTest(db: ToeicDB, row: Omit<TestRow, "id">): Promise<number> {
  return db.transaction("rw", db.tests, db.answers, db.mistakes, async () => {
    const id = await db.tests.add(row);
    const day = dayKey(new Date(row.at));
    const log = row.items.map((it, i) => ({ at: row.at, day, source: "test", itemId: answerItemId(it), kind: row.kind, correct: row.correct[i] }));
    await db.answers.bulkAdd(log);
    await trackMistakes(db, log);
    return id;
  });
}

export const allTests = async (db: ToeicDB): Promise<TestRow[]> => (await db.tests.toArray()).sort((a, b) => a.at - b.at);

/** Lần xếp lớp gần nhất. */
export async function lastPlacement(db: ToeicDB): Promise<TestRow | undefined> {
  return (await db.tests.where("kind").equals("placement").toArray()).sort((a, b) => b.at - a.at)[0];
}
