"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { BoostInfo } from "@/lib/games/boosts";
import { Icon } from "../../icon";
import { calmMotion } from "../calm-motion";
import { useGameSound } from "./use-stage";

export interface Surprise {
  /** Đổi số là một lần bất ngờ mới. */
  n: number;
  info: BoostInfo;
  /** Phần thời gian còn tác dụng (0-1); `null` là còn tới khi dùng; `undefined` là hết tác dụng. */
  left: number | null | undefined;
  /** Lớp phủ riêng trên cảnh. */
  cover?: "fog" | "wind";
}

const DROP = [
  { transform: "translateY(-140px) rotate(-200deg) scale(.4)", opacity: 0 },
  { transform: "translateY(0) rotate(0) scale(1.25)", opacity: 1, offset: 0.3 },
  { transform: "scale(1)", opacity: 1, offset: 0.42 },
  { transform: "scale(1.06)", opacity: 1, offset: 0.8 },
  { transform: "scale(2.2)", opacity: 0 },
];

/** Bọc quanh cảnh game: vật phẩm rơi vào giữa màn, tên hiệu ứng, viền sáng và nhãn thời gian còn lại. */
export function SurpriseLayer({ surprise, children }: { surprise: Surprise | null; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const item = useRef<HTMLDivElement>(null);
  const play = useGameSound();
  const n = surprise?.n ?? 0;
  const good = surprise?.info.good ?? true;
  useEffect(() => {
    if (!n) return;
    play(good ? "buff" : "debuff");
    if (calmMotion()) return;
    item.current?.animate(DROP, { duration: 1500, easing: "ease-out" });
    const jolt = good ? ["none", "scale(1.03)", "none"] : ["none", "translate(-6px,2px)", "translate(6px,-2px)", "translate(-3px,1px)", "none"];
    box.current?.animate(jolt.map((transform) => ({ transform })), { duration: 420, delay: 350, easing: "ease-out" });
  }, [n, good, play]);

  const on = surprise && surprise.left !== undefined;
  return (
    <div ref={box} className="relative">
      {children}
      {surprise && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl">
          {on && <div aria-hidden className={`absolute inset-0 rounded-2xl ${good ? "fx-aura-good" : "fx-aura-bad"}`} />}
          {on && surprise.cover && <div aria-hidden className={`absolute inset-0 ${surprise.cover === "fog" ? "fx-fog" : "fx-gust"}`} />}
          <div key={n} aria-hidden className="absolute inset-0 grid place-content-center justify-items-center">
            <div ref={item} className={`grid size-16 place-items-center rounded-2xl border-4 border-white text-white opacity-0 ${good ? "bg-amber-500 shadow-[0_0_30px_8px_#fde047]" : "bg-purple-700 shadow-[0_0_30px_8px_#c084fc]"}`}>
              <Icon name={surprise.info.icon} className="size-9" />
            </div>
            <p className={`fx-slam mt-1 px-2 text-center text-2xl font-black italic ${good ? "fx-gold" : "fx-red"}`}>{surprise.info.title}</p>
          </div>
          {on && (
            <div aria-hidden className={`absolute top-9 left-1/2 flex w-max max-w-[92%] -translate-x-1/2 items-center gap-1.5 overflow-hidden rounded-full py-1 pr-3 pl-2 text-xs font-bold text-white ${good ? "bg-amber-800" : "bg-purple-800"}`}>
              <Icon name={surprise.info.icon} className="size-4 shrink-0" />
              <span className="truncate">{surprise.info.text}</span>
              {typeof surprise.left === "number" && <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-white transition-transform duration-200 ease-linear" style={{ transform: `scaleX(${surprise.left})` }} />}
            </div>
          )}
        </div>
      )}
      <p role="status" className="sr-only">{surprise && `${good ? "Có lợi" : "Bất lợi"}: ${surprise.info.text}`}</p>
    </div>
  );
}
