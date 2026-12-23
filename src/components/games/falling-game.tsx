"use client";

import { useEffect, useRef, useState } from "react";
import { choose, release, startFall, stepFall, tapTile, targetOf, typedText, typeFall, type FallState } from "@/lib/games/falling";
import { useScrollTop } from "../focus";
import type { GameProps } from "./game-page";
import { Lives } from "./lives";

/** Máy có cảm ứng là chính thì hiện chữ rời để bấm; máy có bàn phím thì gõ. */
const touchFirst = () => window.matchMedia("(pointer: coarse)").matches;
/** Giảm chuyển động (hệ thống hoặc cài đặt của app): từ nhảy từng nấc thay vì trôi. */
const calmMotion = () => {
  const root = document.documentElement.classList;
  return root.contains("motion-off") || (!root.contains("motion-on") && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
};

/** Chữ rơi: nghĩa rơi xuống, gõ hoặc bấm chữ cái thành từ trước khi chạm đáy. */
export function FallingGame({ words, onFinish }: GameProps) {
  const [s, setS] = useState<FallState>(() => startFall(words));
  const live = useRef(s);
  const [tiles, setTiles] = useState(touchFirst);
  const [calm] = useState(calmMotion);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });
  useScrollTop();

  const act = (f: (x: FallState) => FallState) => {
    live.current = f(live.current);
    setS(live.current);
  };

  const over = s.lives <= 0;
  useEffect(() => {
    if (over) {
      const t = setTimeout(() => {
        const { cleared, missed } = live.current;
        finish.current({ right: cleared, total: cleared + live.current.lost, missed });
      }, 1200);
      return () => clearTimeout(t);
    }
    // Ẩn ứng dụng thì requestAnimationFrame dừng; giới hạn dt để lúc quay lại từ không rơi vọt
    let last = performance.now();
    let id = requestAnimationFrame(function frame(now) {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      act((x) => stepFall(x, dt, words, Math.random));
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [over, words]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.key === "Backspace") {
        e.preventDefault();
        act(release);
      } else if (/^[a-z]$/i.test(e.key)) act((x) => typeFall(x, e.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const target = targetOf(s);
  return (
    <div className="space-y-3">
      <Lives lives={s.lives} score={s.cleared} />
      <div className="relative h-[min(50dvh,26rem)] overflow-hidden rounded-2xl border border-line border-b-4 border-b-red-600 bg-surface dark:border-b-red-500" role="group" aria-label="Các từ đang rơi">
        {s.drops.map((d) => {
          const on = d.key === target?.key;
          const y = calm ? Math.floor(d.y * 10) / 10 : d.y;
          return (
            // Lớp ngoài cao bằng khung nên dịch theo phần trăm chiều cao khung; trừ chiều cao thẻ để mép dưới chạm đáy khi y = 1
            <div key={d.key} className="pointer-events-none absolute inset-y-0 w-1/2 px-1" style={{ left: `${d.lane * 50}%`, transform: `translateY(calc(${y} * (100% - 4.75rem)))`, zIndex: on ? 1 : 0 }}>
              <button type="button" onClick={() => act((x) => choose(x, d.key))} aria-pressed={on} className={`pointer-events-auto flex h-19 w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 px-1 text-center ${on ? "border-brand-600 bg-brand-50 dark:border-brand-500 dark:bg-brand-900" : d.y > 0.7 ? "border-red-600 bg-surface dark:border-red-500" : "border-edge bg-surface"}`}>
                <span className="line-clamp-2 text-sm leading-tight font-semibold">{d.word.vi}</span>
                <span className="mt-1 font-mono text-sm tracking-wider" lang="en" aria-label={`${d.letters.length} chữ cái, đã gõ ${typedText(d) || "chưa có"}`}>
                  {typedText(d)}<span className="text-muted">{"_".repeat(d.letters.length - d.used.length)}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <p role="status" className="min-h-6 text-center text-sm">
        {s.last && (
          <span className={s.last.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>
            {s.last.ok ? "Chính xác: " : "Lỡ mất: "}<strong lang="en">{s.last.word.word}</strong> là {s.last.word.vi}
          </span>
        )}
      </p>
      {tiles && target && !over && (
        <ul aria-label="Chữ cái" className="flex min-h-24 flex-wrap content-start justify-center gap-2">
          {target.tiles.map((ch, i) => {
            const used = target.used.includes(i);
            return (
              <li key={`${target.key}-${i}`}>
                <button type="button" lang="en" disabled={used} onClick={() => act((x) => tapTile(x, i))} className={`grid size-11 place-items-center rounded-xl border text-lg font-semibold ${used ? "border-line bg-track text-transparent" : "border-edge bg-canvas active:bg-track"}`}>{ch}</button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span>{tiles ? "Bấm chữ theo thứ tự. Sai thì từ tụt xuống." : "Gõ từ tiếng Anh. Sai thì từ tụt xuống, phím Xóa để bỏ chọn."}</span>
        <button type="button" className="min-h-11 font-semibold text-ink underline" onClick={() => setTiles((x) => !x)}>{tiles ? "Ẩn chữ cái" : "Hiện chữ cái"}</button>
      </div>
    </div>
  );
}
