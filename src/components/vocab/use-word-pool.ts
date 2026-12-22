"use client";

import { useMemo } from "react";
import { listCustomWords } from "@/db/custom-words-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import type { Word } from "@/lib/content/schema";
import { getWord, WORDS } from "@/lib/vocab/data";

/** Kho từ để ôn: từ có sẵn cộng từ riêng người học đã nhập (tự cập nhật khi thêm/xóa). */
export function useWordPool() {
  const custom = useLive(() => listCustomWords(getDb()));
  return useMemo(() => {
    const mine = custom ?? [];
    const byId = new Map(mine.map((w) => [w.id, w]));
    return {
      ready: custom !== undefined,
      custom: mine,
      words: mine.length ? [...WORDS, ...mine] : WORDS,
      getWord: (id: string): Word | undefined => getWord(id) ?? byId.get(id),
    };
  }, [custom]);
}
