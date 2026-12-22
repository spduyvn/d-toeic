// Từ riêng của người học: thêm (ghi đè từ cùng mã), xóa kèm thẻ ôn, liệt kê.
import type { Word } from "@/lib/content/schema";
import type { ToeicDB } from "./schema";

export interface AddResult {
  added: number;
  updated: number;
}

/** Thêm từ đã kiểm tra bằng parseWordFile. Từ cùng mã được cập nhật nội dung, giữ nguyên thẻ ôn. */
export async function addCustomWords(db: ToeicDB, words: Word[], now = Date.now()): Promise<AddResult> {
  return db.transaction("rw", db.customWords, async () => {
    const existing = await db.customWords.bulkGet(words.map((w) => w.id));
    const rows = words.map((w, i) => ({ ...w, addedAt: existing[i]?.addedAt ?? now }));
    await db.customWords.bulkPut(rows);
    const updated = existing.filter(Boolean).length;
    return { added: words.length - updated, updated };
  });
}

/** Xóa từ riêng và thẻ ôn của nó (nhật ký câu trả lời giữ lại để thống kê ngày cũ không đổi). */
export async function deleteCustomWords(db: ToeicDB, ids: string[]): Promise<void> {
  await db.transaction("rw", db.customWords, db.cards, async () => {
    await db.customWords.bulkDelete(ids);
    await db.cards.bulkDelete(ids);
  });
}

export async function listCustomWords(db: ToeicDB): Promise<Word[]> {
  const rows = await db.customWords.orderBy("addedAt").toArray();
  return rows.map(({ addedAt: _, ...w }) => w);
}
