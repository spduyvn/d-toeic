"use client";

import { useEffect, useRef } from "react";
import { confetti, DUST, firework, mud, smoke } from "@/lib/games/particles";
import { tugShift, type RacerId } from "@/lib/games/racers";
import { calmMotion } from "../calm-motion";
import { FxCanvas } from "../fx/fx-canvas";
import { ScoreChips } from "../fx/score-chips";
import { Banner, CountdownOverlay, useStage } from "../fx/use-stage";
import { INK } from "../race/racer-art";
import type { RaceEnd, RaceEvent } from "../race/race-scene";
import { Fan, Hero } from "./hero";

const rnd = Math.random;
/** Mép ngoài của hai người (% chiều ngang) khi hòa; khung người rộng 96px, tay nắm dây cách mép 57px. */
const EDGE = 11;
const HAND = 57;

const CROWD = ["#f43f5e", "#0ea5e9", "#facc15", "#a855f7", "#22c55e", "#fb923c", "#ec4899", "#14b8a6"];
/** Sân đình ngày hội: lũy tre, mái đình, cờ. */
const Village = () => (
  <svg viewBox="0 0 360 130" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-14 h-[130px] w-full" aria-hidden>
    <path d="M0 90q60-40 130-14t120-10 110 6v58H0z" fill="#86efac" />
    <g stroke="#15803d" strokeWidth="3" fill="none"><path d="M18 112q-2-50 14-92M34 112q0-44-14-80M332 112q0-50-14-92M346 112q-2-40 6-80" /></g>
    <path d="M32 20q18 2 22 16-14-2-22-16zM20 32Q4 34 0 48q14-4 20-16zM318 20q-18 2-22 16 14-2 22-16zM30 44q16 4 18 16-14-4-18-16zM322 46q-16 4-18 16 14-4 18-16z" fill="#22c55e" />
    <path d="M128 76h104v40H128z" fill="#fde68a" stroke="#78350f" strokeWidth="2" /><path d="M114 78q14-6 18-26h96q4 20 18 26z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="2" />
    <path d="M168 86h24v30h-24z" fill="#7f1d1d" /><path d="M140 84v32M220 84v32" stroke="#b45309" strokeWidth="5" />
    <path d="M56 58q124 26 248 0" fill="none" stroke="#1f2937" strokeWidth="1.5" />
    {[70, 98, 126, 154, 182, 210, 238, 266].map((x, i) => <path key={x} d={`M${x} ${61 + 8 * Math.sin(((x - 56) / 248) * Math.PI)}h16l-8 14z`} fill={CROWD[i]} />)}
  </svg>
);

/** Thùng nặng thay đối thủ khi chơi một mình. */
const Crate = () => (
  <svg viewBox="0 0 80 80" className="w-full" aria-hidden>
    <path d="M10 14h64v64H10z" fill="#d97706" stroke={INK} strokeWidth="2.5" /><path d="M10 30h64M10 62h64M14 60l56-28" stroke="#78350f" strokeWidth="3" />
    <text x="42" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fill={INK}>100 KG</text>
  </svg>
);

interface Props {
  me: { racer: RacerId; score: number };
  rival: { racer: RacerId; score: number; name: string; ghost: boolean } | null;
  left: number;
  running: boolean;
  event: RaceEvent | null;
  end: RaceEnd | null;
  /** Bất ngờ của đối thủ: khỏe lên (`ok`) hoặc trượt chân. */
  foul?: { n: number; ok: boolean } | null;
  count: number;
}

/** Người kéo dây: ngả ra sau, ngã thì nằm soài. */
const Puller = ({ id, down }: { id: RacerId; down: boolean }) => (
  <div className={down ? "" : "origin-bottom -rotate-14"}>
    <div className={down ? "" : "tug-strain"}><Hero id={id} pose={down ? "down" : "pull"} className="race-outline w-full" /></div>
  </div>
);

/** Kéo co qua vũng bùn: hơn điểm thì dây về phía mình, hết giờ ai thua điểm thì ngã xuống bùn. */
export function TugScene({ me, rival, left, running, event, end, foul = null, count }: Props) {
  const { stage, fx, banner, shout, shake, punch } = useStage();
  const team = useRef<HTMLDivElement>(null);
  const shift = tugShift(me.score, rival?.score ?? null);
  const leader = rival ? Math.sign(me.score - rival.score) : 0;
  const last = useRef(0);
  const rush = running && left <= 10;

  useEffect(() => {
    if (!event) return;
    fx.current?.emit((w, h) => smoke(w * (event.ok ? 0.22 : 0.3), h - 18, rnd, DUST));
    if (event.ok && (event.streak === 3 || event.streak % 5 === 0)) {
      shout(event.streak === 3 ? "HÒ DÔ TA!" : `COMBO x${event.streak}`, "blue");
      punch();
    }
    if (!event.ok) shake();
    if (calmMotion()) return;
    const pull = event.ok ? (event.nitro ? -24 : -14) : 16;
    team.current?.animate([{ transform: "none" }, { transform: `translateX(${pull}px)` }, { transform: `translateX(${pull * -0.2}px)` }, { transform: "none" }], { duration: 460, easing: "ease-out" });
  }, [event, fx, punch, shake, shout]);

  const foulN = foul?.n;
  const foulOk = foul?.ok ?? false;
  useEffect(() => {
    if (foulN === undefined) return;
    fx.current?.emit((w, h) => smoke(w * 0.78, h - 18, rnd, DUST));
    if (calmMotion()) return;
    const pull = foulOk ? 26 : -26;
    team.current?.animate([{ transform: "none" }, { transform: `translateX(${pull}px)` }, { transform: "none" }], { duration: 620, easing: "ease-out" });
  }, [foulN, foulOk, fx]);
  useEffect(() => {
    if (!leader || leader === last.current) return;
    if (last.current) shout(leader > 0 ? "LẬT KÈO!" : "BỊ KÉO LẠI!", leader > 0 ? "gold" : "red");
    last.current = leader;
  }, [leader, shout]);
  useEffect(() => {
    if (rush) shout("10 GIÂY CUỐI!", "red");
  }, [rush, shout]);
  useEffect(() => {
    if (running) shout("KÉO!", "gold");
  }, [running, shout]);

  useEffect(() => {
    if (!end) return;
    shout(end === "me" ? "THẮNG RỒI!" : end === "draw" ? "BẤT PHÂN THẮNG BẠI!" : "NGÃ BÙN RỒI!", end === "rival" ? "red" : "gold");
    // Bùn bắn lên đúng lúc người thua vừa trượt tới vũng
    const splash = end === "draw" ? undefined : setTimeout(() => fx.current?.emit((w, h) => mud(w / 2, h - 26, rnd)), 420);
    const pop = () => fx.current?.emit((w, h) => [...firework(w * (0.15 + 0.7 * rnd()), h * (0.12 + 0.3 * rnd()), rnd), ...confetti(w, rnd)]);
    const t = end === "rival" ? undefined : setInterval(pop, 500);
    return () => {
      clearTimeout(splash);
      clearInterval(t);
    };
  }, [end, fx, shout]);

  const meDown = end === "rival";
  const rivalDown = end === "me";
  const person = "absolute bottom-3 w-24 transition-all duration-500 ease-out";
  // Ngã thì trượt vào giữa vũng
  const fallen = { left: "calc(50% - 48px)", transform: "translateY(6px)" };
  return (
    <div className={`relative h-48 overflow-hidden rounded-2xl border border-line bg-[linear-gradient(#38bdf8,#e0f2fe)] select-none ${running || end ? "" : "race-paused"}`}>
      <div ref={stage} aria-hidden className="absolute inset-0">
        <Village />
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="tug-crowd absolute bottom-12 w-11 sm:w-13" style={{ left: `${i * 11.6 - 3}%`, animationDelay: `${-(i * 0.17) % 0.5}s` }}>
            <Fan n={i} cheer={!!end || i % 3 === 1} className="w-full" />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-14 border-t-4 border-[#a16207] bg-[#d6a35c]" />
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute bottom-1 left-[34%] h-10 w-[32%]">
          <path d="M4 20Q8 4 34 6t38-1 24 14-20 17-44 0T4 20z" fill="#5b3413" stroke="#3f230c" strokeWidth="2" /><path d="M22 16q14-6 28-2M52 26q12 4 24-3" fill="none" stroke="#a87445" strokeWidth="2" />
        </svg>
        <div ref={team} className="absolute inset-0">
          <div className={`${person} ${rival?.ghost ? "opacity-55 grayscale" : ""}`} style={rivalDown ? fallen : { left: `calc(${100 - EDGE - shift}% - 96px)` }}>
            {rival ? <div className="-scale-x-100"><Puller id={rival.racer} down={rivalDown} /></div> : <div className="ml-6 w-20"><Crate /></div>}
          </div>
          <div className={person} style={meDown ? fallen : { left: `${EDGE - shift}%` }}>
            <Puller id={me.racer} down={meDown} />
          </div>
          <div className={`absolute bottom-[3.65rem] h-1.5 rounded-full border border-[#451a03] bg-[#fcd34d] transition-all duration-500 ease-out ${end && end !== "draw" ? "opacity-0" : ""}`} style={{ left: `calc(${EDGE - shift}% + ${HAND}px)`, right: `calc(${EDGE + shift}% + ${rival ? HAND : 76}px)` }} />
          <div className="absolute bottom-[2.6rem] h-7 w-2 rounded-b-full border border-black bg-red-600 transition-all duration-500 ease-out" style={{ left: `calc(${50 - shift}% - 4px)`, opacity: end && end !== "draw" ? 0 : 1 }} />
        </div>
        {event && event.delta !== 0 && (
          <span key={event.n} className={`fx-float absolute top-10 left-[24%] text-2xl font-black ${event.ok ? "fx-gold" : "fx-red"}`}>{event.delta > 0 ? `+${event.delta}` : `−${-event.delta}`}</span>
        )}
      </div>
      {event && !event.ok && <div key={`h${event.n}`} aria-hidden className="fx-hurt pointer-events-none absolute inset-0" />}
      {rush && <div aria-hidden className="fx-rush pointer-events-none absolute inset-0 rounded-2xl" />}
      <FxCanvas ref={fx} />
      <Banner banner={banner} />
      <CountdownOverlay count={count} />
      <ScoreChips mine={me.score} rival={rival} />
    </div>
  );
}
