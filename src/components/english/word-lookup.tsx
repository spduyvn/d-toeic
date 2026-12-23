"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface Target {
  /** Mã của từ đang tra (câu + vị trí), để tô nổi đúng chỗ. */
  key: string;
  sentence: string;
  index: number;
  el: HTMLElement;
  /** Bản dịch cả câu, khi nơi chạm chưa hiện sẵn. */
  vi?: ReactNode;
  /** Lời đọc cả câu, nếu khác chữ đang hiện (câu có chỗ trống). */
  speech?: string;
}

const LookupContext = createContext<{ active: string | null; open: (t: Target) => void }>({ active: null, open: () => {} });
export const useWordLookup = () => useContext(LookupContext);

// Từ điển kéo theo cả kho từ: chỉ tải khi người học chạm vào từ đầu tiên.
const WordSheet = dynamic(() => import("./word-sheet").then((m) => m.WordSheet), { ssr: false });

/** Giữ bảng tra từ duy nhất của app: chạm vào từ tiếng Anh nào cũng mở bảng này. */
export function WordLookupProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<Target | null>(null);
  const open = useCallback((t: Target) => setTarget(t), []);
  const close = useCallback(() => setTarget(null), []);
  const value = useMemo(() => ({ active: target?.key ?? null, open }), [target, open]);
  return (
    <LookupContext.Provider value={value}>
      {children}
      {target && <WordSheet key={target.key} target={target} close={close} />}
    </LookupContext.Provider>
  );
}
