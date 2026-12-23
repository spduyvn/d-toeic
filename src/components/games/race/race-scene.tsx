"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { pickOne } from "@/lib/random";
import { racePositions, RACERS, type MapId, type Mood, type RacerId } from "@/lib/games/racers";
import { calmMotion } from "../calm-motion";
import { SCENES, ScrollLayer } from "./map-art";
import { RacerArt } from "./racer-art";

export interface RaceEvent {
  /** Số thứ tự câu trả lời, đổi là chạy hiệu ứng mới. */
  n: number;
  ok: boolean;
  nitro: boolean;
}
export type RaceEnd = "me" | "rival" | "draw";

interface Props {
  map: MapId;
  me: { racer: RacerId; score: number };
  rival: { racer: RacerId; score: number; name: string; ghost: boolean } | null;
  running: boolean;
  /** Giây còn lại: mười giây cuối thì thấy vạch đích. */
  left: number;
  event: RaceEvent | null;
  end: RaceEnd | null;
  /** Số đếm ngược trước khi xuất phát. */
  count?: ReactNode;
}

/** Đường đua: màn hình đi theo hai xe, khoảng cách giữa hai xe là chênh lệch điểm. */
export function RaceScene({ map, me, rival, running, left, event, end, count }: Props) {
  const scene = SCENES[map];
  const pos = racePositions(me.score, rival?.score ?? null);
  const at = {
    me: end === "me" ? 70 : end === "rival" ? 26 : end === "draw" ? 66 : pos.me,
    rival: end === "rival" ? 70 : end === "me" ? 26 : end === "draw" ? 66 : pos.rival,
  };
  const leader = !rival || me.score === rival.score ? 0 : me.score > rival.score ? 1 : -1;
  const [say, setSay] = useState<{ who: "me" | "rival"; text: string } | null>(null);
  const last = useRef(0);

  // Đổi người dẫn đầu thì một trong hai bên nói một câu
  const mine = me.racer;
  const theirs = rival?.racer;
  useEffect(() => {
    if (!theirs || !leader || leader === last.current) return;
    last.current = leader;
    const who = Math.random() < 0.5 ? "me" : "rival";
    const mood: Mood = (who === "me") === (leader === 1) ? "lead" : "behind";
    setSay({ who, text: pickOne(RACERS[who === "me" ? mine : theirs].lines[mood]) });
    const t = setTimeout(() => setSay(null), 2200);
    return () => clearTimeout(t);
  }, [leader, mine, theirs]);

  const finish = end ? 62 : left <= 10 ? 90 + left : null;
  return (
    <div className={`relative h-56 overflow-hidden rounded-2xl border border-line select-none sm:h-60 ${running ? "" : "race-paused"}`} style={{ background: scene.sky }}>
      <div aria-hidden>
        <svg viewBox="0 0 400 130" className="absolute top-0 left-0 h-[130px] w-[400px]">{scene.back}</svg>
        <ScrollLayer seconds={40} className="bottom-[6.75rem]">{scene.far}</ScrollLayer>
        <ScrollLayer seconds={9} className="bottom-[6.5rem]">{scene.near}</ScrollLayer>
        <div className="absolute inset-x-0 bottom-0 h-[6.5rem] border-t-4 border-black/30" style={{ background: scene.road }}>
          <div className="race-road absolute top-12 left-0 h-1 w-[200%]" style={{ backgroundImage: `repeating-linear-gradient(90deg, ${scene.line} 0 36px, transparent 36px 80px)` }} />
        </div>
        {finish !== null && (
          <div className="absolute bottom-0 h-[6.5rem] w-5 transition-[left] duration-300" style={{ left: `${finish}%`, background: "repeating-conic-gradient(#fff 0 25%, #111 0 50%) 0 0 / 10px 10px" }}>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 rounded bg-black px-1.5 text-[10px] font-bold text-white">ĐÍCH</span>
          </div>
        )}
        {rival && (
          <Car x={at.rival} racer={rival.racer} className={`bottom-[3.1rem] ${rival.ghost ? "opacity-55 grayscale" : ""}`} bubble={say?.who === "rival" ? say.text : null} />
        )}
        <Car x={at.me} racer={me.racer} className="bottom-0" event={event} bubble={say?.who === "me" ? say.text : null} />
        {count !== undefined && <div className="absolute inset-0 grid place-items-center bg-black/35 text-6xl font-black text-white">{count}</div>}
      </div>
      <div className="absolute inset-x-2 top-2 flex justify-between text-sm font-bold text-white">
        <span className="rounded-full bg-brand-700/90 px-3 py-0.5 tabular-nums">Bạn {me.score}</span>
        {rival && <span className="rounded-full bg-black/65 px-3 py-0.5 tabular-nums">{rival.name} {rival.score}</span>}
      </div>
    </div>
  );
}

function Car({ x, racer, className, event, bubble }: { x: number; racer: RacerId; className: string; event?: RaceEvent | null; bubble: string | null }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!event || calmMotion()) return;
    body.current?.animate(
      event.ok
        ? [{ transform: "none" }, { transform: "translateX(10px) rotate(-5deg)" }, { transform: "none" }]
        : [{ transform: "none" }, { transform: "translateX(-10px) rotate(4deg)" }, { transform: "translateX(4px) rotate(-3deg)" }, { transform: "translateX(-4px)" }, { transform: "none" }],
      { duration: event.ok ? 300 : 450, easing: "ease-out" },
    );
  }, [event]);
  return (
    <div className={`absolute w-[26%] max-w-32 transition-[left] duration-500 ease-out ${className}`} style={{ left: `${x}%` }}>
      {bubble && <p className={`absolute bottom-full z-10 mb-0.5 w-max max-w-40 rounded-xl border-2 border-black bg-white px-2 py-0.5 text-xs font-bold text-black ${x > 40 ? "right-0" : "left-0"}`}>{bubble}</p>}
      <div ref={body}>
        <div className="race-bounce relative">
          {event && <Blast key={event.n} event={event} />}
          <RacerArt id={racer} className="race-outline relative w-full" />
        </div>
      </div>
    </div>
  );
}

/** Lửa nitro hoặc lửa nhỏ khi đúng, khói đen khi sai; tự tắt sau một nhịp. */
function Blast({ event }: { event: RaceEvent }) {
  return (
    <svg viewBox="0 0 60 40" className="race-blast absolute right-[88%] bottom-1 w-[55%]">
      {event.ok ? (
        <g transform={event.nitro ? undefined : "translate(30 10) scale(.5)"}>
          <path d="M60 8Q30 4 0 20q30 16 60 12z" fill={event.nitro ? "#38bdf8" : "#f97316"} />
          <path d="M60 14q-20-2-38 6 18 8 38 6z" fill={event.nitro ? "#e0f2fe" : "#fde047"} />
        </g>
      ) : (
        <g fill="#374151" opacity=".85"><circle cx="46" cy="26" r="10" /><circle cx="30" cy="18" r="12" /><circle cx="14" cy="24" r="8" /></g>
      )}
    </svg>
  );
}

/** Cảnh cuối trận: người thắng ăn mừng, người thua có câu gỡ gạc. */
export function RaceFinish({ map, mine, rival, rivalName, end }: { map: MapId; mine: RacerId; rival: RacerId | null; rivalName: string; end: RaceEnd }) {
  const scene = SCENES[map];
  const line = (who: RacerId, won: boolean) => RACERS[who].lines[won ? "win" : "lose"][0];
  const side = (who: RacerId, won: boolean, label: string) => (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end text-center">
      <p className="rounded-xl border-2 border-black bg-white px-2 py-0.5 text-xs font-bold text-black">{line(who, won)}</p>
      <RacerArt id={who} className={won ? "race-cheer w-28" : "w-20 opacity-80"} />
      <p className="rounded-full bg-black/65 px-2 text-xs font-bold text-white">{label}</p>
    </div>
  );
  return (
    <div className="relative mb-4 flex h-44 items-end gap-2 overflow-hidden rounded-2xl border border-line p-2" style={{ background: scene.sky }}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-12" style={{ background: scene.road }} />
      {end !== "rival" && (
        <svg aria-hidden viewBox="0 0 360 100" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-24 w-full">
          {Array.from({ length: 36 }, (_, i) => <rect key={i} x={(i * 83) % 355} y={(i * 37) % 92} width="6" height="6" transform={`rotate(${i * 40} ${(i * 83) % 355} ${(i * 37) % 92})`} fill={["#f43f5e", "#fde047", "#34d399", "#60a5fa"][i % 4]} />)}
        </svg>
      )}
      <div className="relative flex w-full items-end gap-2">
        {side(mine, end !== "rival", "Bạn")}
        {rival && side(rival, end !== "me", rivalName)}
      </div>
    </div>
  );
}
