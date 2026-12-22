"use client";

import { useEffect, useState } from "react";
import { formatClock } from "@/lib/reading/timing";
import { Icon } from "../icon";

/** Thời gian còn lại (ms) tới `deadline`, cập nhật mỗi giây; `null` khi không đếm giờ. */
export function useRemaining(deadline: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline === null ? null : deadline - now;
}

/** Đồng hồ đếm ngược. Dưới 5 phút chuyển màu cam; quá giờ hiện số âm màu đỏ. */
export function Clock({ remaining, label = "Thời gian còn lại" }: { remaining: number; label?: string }) {
  const tone = remaining < 0 ? "text-red-700 dark:text-red-300" : remaining < 300_000 ? "text-amber-700 dark:text-amber-300" : "";
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold tabular-nums ${tone}`} role="timer" aria-label={`${label}: ${formatClock(remaining)}`}>
      <Icon name="timer" className="size-4" /> {formatClock(remaining)}
    </span>
  );
}
