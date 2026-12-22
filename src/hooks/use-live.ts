"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

/** Theo dõi một truy vấn Dexie; tự cập nhật khi dữ liệu đổi. `undefined` khi đang tải. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: setValue,
      error: (e) => console.error("Lỗi đọc dữ liệu:", e),
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
