"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Đồng hồ bấm giờ: chỉ chạy khi `running`, nên lúc đọc lời giải không bị tính giờ. `read()` cho số ms chính xác. */
export function useStopwatch(running: boolean, tick = 500) {
  const total = useRef(0);
  const since = useRef<number | null>(null);
  const [shown, setShown] = useState(0);
  const read = useCallback(() => total.current + (since.current === null ? 0 : Date.now() - since.current), []);
  useEffect(() => {
    if (!running) return;
    since.current = Date.now();
    const t = setInterval(() => setShown(read()), tick);
    return () => {
      clearInterval(t);
      total.current = read();
      since.current = null;
      setShown(total.current);
    };
  }, [running, read, tick]);
  return { shown, read };
}
