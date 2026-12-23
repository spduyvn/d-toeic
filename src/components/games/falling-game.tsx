"use client";

import { useEffect, useRef, useState } from "react";
import { FALL_BOOSTS, FALL_MS } from "@/lib/games/boosts";
import { choose, release, startFall, stepFall, tapTile, targetOf, typeFall, type FallState } from "@/lib/games/falling";
import { useScrollTop } from "../focus";
import { useSettings } from "../settings-provider";
import { DropScene } from "./arcade/drop-scene";
import { calmMotion } from "./calm-motion";
import { SurpriseLayer, type Surprise } from "./fx/surprise";
import { useCountdown } from "./fx/use-stage";
import type { GameProps } from "./game-page";

/** Máy có cảm ứng là chính thì hiện chữ rời để bấm; máy có bàn phím thì gõ. */
const touchFirst = () => window.matchMedia("(pointer: coarse)").matches;

/** Chữ rơi: nghĩa rơi xuống, gõ hoặc bấm chữ cái thành từ trước khi chạm đáy. */
export function FallingGame({ words, onFinish }: GameProps) {
  const [s, setS] = useState<FallState>(() => startFall(words));
  const live = useRef(s);
  const [tiles, setTiles] = useState(touchFirst);
  const [calm] = useState(calmMotion);
  const { settings } = useSettings();
  const count = useCountdown();
  const waiting = count > 0;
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
    if (waiting) return;
    if (over) {
      const t = setTimeout(() => {
        const { cleared, missed } = live.current;
        finish.current({ right: cleared, total: cleared + live.current.lost, missed });
      }, 1800);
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
  }, [over, waiting, words]);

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
  const lasts = s.boost && FALL_MS[s.boost.kind];
  const surprise: Surprise | null = s.boost && {
    n: s.boost.n,
    info: FALL_BOOSTS[s.boost.kind],
    left: lasts && s.boost.left > 0 && !over ? s.boost.left / lasts : undefined,
    cover: s.boost.kind === "gust" ? "wind" : undefined,
  };
  return (
    <div className="space-y-3">
      <SurpriseLayer surprise={surprise}><DropScene s={s} racer={settings.racer} calm={calm} count={count} onChoose={(key) => act((x) => choose(x, key))} /></SurpriseLayer>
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
