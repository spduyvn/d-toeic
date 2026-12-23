"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { level, targetOf, typedText, type FallState } from "@/lib/games/falling";
import { ring, smoke, splinters, stars } from "@/lib/games/particles";
import type { RacerId } from "@/lib/games/racers";
import { calmMotion } from "../calm-motion";
import { FxCanvas } from "../fx/fx-canvas";
import { Banner, CountdownOverlay, useGameSound, useStage } from "../fx/use-stage";
import { Lives } from "../lives";
import { INK } from "../race/racer-art";
import { Hero } from "./hero";

const rnd = Math.random;
/** Chiều cao thùng hàng và phần sàn (px), khớp với các lớp Tailwind bên dưới. */
const CRATE = 76;
const FLOOR = 64;
const CHUTES = ["#ef4444", "#3b82f6", "#22c55e", "#a855f7"];

function Parachute({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 100 40" className="absolute bottom-full left-1/2 -mb-0.5 h-10 w-[100px] -translate-x-1/2" aria-hidden>
      <path d="M10 22L38 40M36 24l8 16M64 24l-8 16M90 22L62 40" stroke={INK} strokeWidth="1.5" />
      <path d="M6 24Q8 2 50 2t44 22q-8-6-15 0-8-7-15 0-7-6-14 0-8-6-15 0-7-7-14 0-8-6-15 0z" fill={color} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M35 24Q36 6 50 2q14 4 14 22-7-6-14 0-8-6-15 0z" fill="#fff" opacity=".55" />
    </svg>
  );
}

/** Kho hàng phía sau: cửa sổ, kệ, đèn. */
const Warehouse = () => (
  <svg viewBox="0 0 360 400" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" aria-hidden>
    <path d="M0 0h360v400H0z" fill="#334155" />
    <path d="M0 0h360v14H0zM0 60h360M0 120h360M0 180h360M0 240h360" stroke="#3f4d63" strokeWidth="2" fill="#1e293b" />
    <path d="M20 26h90v54H20zM135 26h90v54h-90zM250 26h90v54h-90z" fill="#7dd3fc" opacity=".45" /><path d="M65 26v54M180 26v54M295 26v54" stroke="#1e293b" strokeWidth="4" />
    <path d="M60 0l-30 336h70zM300 0l-40 336h80z" fill="#fef9c3" opacity=".07" />
    <g stroke="#0f172a" strokeWidth="2">
      <path d="M0 214h74v8H0zM0 276h74v8H0zM286 214h74v8h-74zM286 276h74v8h-74z" fill="#f97316" />
      <path d="M8 190h26v24H8zM38 196h28v18H38zM6 252h32v24H6zM42 248h22v28H42zM8 306h36v30H8zM294 188h30v26h-30zM328 196h24v18h-24zM296 250h22v26h-22zM322 246h32v30h-32zM312 304h38v32h-38z" fill="#a16207" />
      <path d="M72 160v176M288 160v176" stroke="#ea580c" strokeWidth="5" />
    </g>
  </svg>
);

/** Kho hàng: thùng nghĩa thả dù xuống, gõ xong từ thì nhân vật bắt trúng. */
export function DropScene({ s, racer, calm, count, onChoose }: { s: FallState; racer: RacerId; calm: boolean; count: number; onChoose: (key: number) => void }) {
  const { stage, fx, banner, shout, shake, punch } = useStage();
  const play = useGameSound();
  const hero = useRef<HTMLDivElement>(null);
  const crates = useRef(new Map<number, HTMLElement>());
  const target = targetOf(s);
  const lane = target?.lane ?? s.last?.lane ?? 0;
  const activeKey = useRef<number | undefined>(undefined);
  const latest = useRef(s);
  useEffect(() => {
    latest.current = s;
    activeKey.current = target?.key;
  });

  useEffect(() => {
    const { last, streak, lives } = latest.current;
    if (!s.cleared || !last) return;
    fx.current?.emit((w, h) => {
      const x = w * (0.25 + 0.5 * last.lane);
      const y = last.y * (h - FLOOR - CRATE) + CRATE / 2;
      return [...ring(x, y, rnd), ...stars(x, y, rnd)];
    });
    const up = s.cleared % 5 === 0;
    play(streak >= 5 ? "nitro" : "right");
    if (streak % 10 === 0) shout("+1 MẠNG!", "gold");
    else if (up) shout("NHANH HƠN!", "blue");
    else if (streak === 3) shout("GỌN GÀNG!", "gold");
    if (up && lives > 0) punch();
    if (!calmMotion()) hero.current?.animate([{ transform: "none" }, { transform: "translateY(-34px) rotate(-6deg)" }, { transform: "none" }], { duration: 380, easing: "ease-out" });
  }, [s.cleared, fx, play, punch, shout]);

  useEffect(() => {
    const { last, lives } = latest.current;
    if (!s.lost || !last) return;
    fx.current?.emit((w, h) => {
      const x = w * (0.25 + 0.5 * last.lane);
      return [...splinters(x, h - FLOOR, rnd), ...smoke(x, h - FLOOR, rnd)];
    });
    play(lives > 0 ? "wrong" : "lose");
    shout(lives > 0 ? "VỠ HÀNG!" : "ĐÓNG KHO!", "red");
    shake();
  }, [s.lost, fx, play, shake, shout]);

  useEffect(() => {
    if (!s.slips || calmMotion()) return;
    const el = crates.current.get(activeKey.current ?? -1);
    el?.animate(["none", "translateX(-7px)", "translateX(7px)", "translateX(-4px)", "none"].map((transform) => ({ transform })), { duration: 260 });
  }, [s.slips]);

  const danger = s.drops.some((d) => d.y > 0.72);
  const typed = (d: FallState["drops"][number]): ReactNode => {
    const t = typedText(d);
    return (
      <span className="mt-1 rounded bg-black/70 px-1.5 font-mono text-sm tracking-[0.18em] text-amber-200" lang="en" aria-label={`${d.letters.length} chữ cái, đã gõ ${t || "chưa có"}`}>
        {t}<span className="text-white/50">{"_".repeat(d.letters.length - d.used.length)}</span>
      </span>
    );
  };

  return (
    <div className="relative h-[min(54dvh,27rem)] min-h-72 overflow-hidden rounded-2xl border border-line select-none">
      <div ref={stage} className="absolute inset-0">
        <Warehouse />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-16 border-t-4 border-black/40 bg-[#57534e]">
          <div className="h-2.5" style={{ background: "repeating-linear-gradient(-45deg, #facc15 0 12px, #1c1917 12px 24px)" }} />
        </div>
        <div aria-hidden className="absolute bottom-1 w-[22%] max-w-24 -translate-x-1/2 transition-[left] duration-300 ease-out" style={{ left: `${25 + 50 * lane}%` }}>
          <div ref={hero}><Hero id={racer} pose={s.lives > 0 ? "catch" : "crouch"} className="race-outline w-full" /></div>
        </div>
        <div className="absolute inset-x-0 top-0 bottom-16" role="group" aria-label="Các từ đang rơi">
          {s.drops.map((d) => {
            const on = d.key === target?.key;
            const y = calm ? Math.floor(d.y * 10) / 10 : d.y;
            return (
              // Lớp ngoài cao bằng vùng rơi nên dịch theo phần trăm; trừ chiều cao thùng để mép dưới chạm sàn khi y = 1
              <div key={d.key} className="pointer-events-none absolute inset-y-0 w-1/2 px-1.5" style={{ left: `${d.lane * 50}%`, transform: `translateY(calc(${y} * (100% - ${CRATE}px)))`, zIndex: on ? 1 : 0 }}>
                <div ref={(el) => { if (el) crates.current.set(d.key, el); else crates.current.delete(d.key); }}>
                  <div className="fall-sway relative">
                    <Parachute color={CHUTES[d.key % CHUTES.length]} />
                    <button
                      type="button"
                      onClick={() => onChoose(d.key)}
                      aria-pressed={on}
                      className={`pointer-events-auto flex h-19 w-full flex-col items-center justify-center overflow-hidden rounded-md border-3 px-2 text-center text-[#2b1503] ${on ? "border-yellow-300 shadow-[0_0_16px_4px_#fde047b0]" : d.y > 0.72 ? "border-red-600" : "border-[#451a03]"}`}
                      style={{ background: "repeating-linear-gradient(#f0b45c 0 17px, #c98a37 17px 19px)" }}
                    >
                      <span className="line-clamp-2 text-sm leading-tight font-bold">{d.word.vi}</span>
                      {typed(d)}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {danger && s.lives > 0 && <div aria-hidden className="fx-rush pointer-events-none absolute inset-0 rounded-2xl" />}
      <FxCanvas ref={fx} />
      <Banner banner={banner} className="top-[56%]" />
      <CountdownOverlay count={count} />
      <Lives lives={s.lives} score={s.cleared} className="pointer-events-none absolute inset-x-2 top-2 z-10" />
      {level(s.cleared) > 0 && <span className="pointer-events-none absolute right-2 bottom-1 z-10 rounded-full bg-black/65 px-2 text-xs font-bold text-white">Cấp {level(s.cleared) + 1}</span>}
    </div>
  );
}
