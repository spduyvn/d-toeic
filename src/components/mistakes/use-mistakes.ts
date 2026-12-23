"use client";

import { allMistakes } from "@/db/mistake-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { mistakeItem } from "@/lib/mistakes/items";

/** Các câu trong sổ lỗi, bỏ câu đã bị gỡ khỏi nội dung. `undefined` khi đang tải. */
export function useMistakes() {
  return useLive(async () => (await allMistakes(getDb())).filter((r) => mistakeItem(r.itemId)));
}
