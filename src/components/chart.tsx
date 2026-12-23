"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

/**
 * Đo bề rộng thật của khung để vẽ SVG theo pixel: chữ trong biểu đồ giữ đúng 12px ở mọi cỡ màn hình
 * (co giãn bằng viewBox thì ở điện thoại chữ chỉ còn 6-7px).
 */
export function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(200, Math.round(el.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

/**
 * Con trỏ chọn một mốc trên biểu đồ: rê, chạm, hoặc bàn phím (một điểm dừng Tab, rồi mũi tên, Home, End).
 * Gắn `svgProps` vào thẻ svg; trình đọc màn hình nghe `text` của mốc đang chọn.
 */
export function useCursor(count: number, label: string, text: (i: number) => string) {
  const [picked, setPicked] = useState<number | null>(null);
  const last = count - 1;
  const at = picked === null ? last : Math.min(picked, last);
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setPicked(Math.max(0, Math.min(last, to)));
  };
  const svgProps = {
    role: "slider",
    tabIndex: 0,
    "aria-label": label,
    "aria-valuemin": 1,
    "aria-valuemax": count,
    "aria-valuenow": at + 1,
    "aria-valuetext": text(at),
    onKeyDown,
    onPointerLeave: () => setPicked(null),
    onBlur: () => setPicked(null),
  } as const;
  return { at, active: picked !== null, pick: setPicked, svgProps };
}
