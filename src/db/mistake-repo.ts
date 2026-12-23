/** Đọc/ghi Sổ lỗi sai. Luật xếp lịch nằm ở lib/mistakes/schedule; ở đây chỉ lưu. */
import { applyAnswer, type MistakeAnswer, type MistakeRow, type Reason } from "@/lib/mistakes/schedule";
import type { ToeicDB } from "./schema";

/** Cập nhật sổ theo các câu vừa trả lời. Gọi trong giao dịch đang ghi nhật ký (phải có bảng `mistakes`). */
export async function trackMistakes(db: ToeicDB, answers: readonly MistakeAnswer[]): Promise<void> {
  const rows = await db.mistakes.bulkGet(answers.map((a) => a.itemId));
  const book = new Map(rows.filter((r): r is MistakeRow => !!r).map((r) => [r.itemId, r]));
  const changed = new Map<string, MistakeRow>();
  for (const a of answers) {
    const before = book.get(a.itemId);
    const after = applyAnswer(before, a);
    if (!after || after === before) continue;
    book.set(a.itemId, after);
    changed.set(a.itemId, after);
  }
  if (changed.size) await db.mistakes.bulkPut([...changed.values()]);
}

export const allMistakes = (db: ToeicDB): Promise<MistakeRow[]> => db.mistakes.toArray();

/** Mã các câu còn trong sổ: luyện tự do tránh các câu này để không phá khoảng cách ôn. */
export async function openMistakeIds(db: ToeicDB): Promise<Set<string>> {
  return new Set(await db.mistakes.where("status").equals("open").primaryKeys());
}

/** Đặt hoặc bỏ lý do sai. */
export async function setMistakeReason(db: ToeicDB, itemId: string, reason: Reason | undefined): Promise<void> {
  await db.mistakes.update(itemId, { reason });
}
