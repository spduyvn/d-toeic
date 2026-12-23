"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { confetti, exhaust, firework, ring, smoke } from "@/lib/games/particles";
import { racePositions, RACERS, type MapId, type Mood, type RacerId } from "@/lib/games/racers";
import { pickOne } from "@/lib/random";
import { calmMotion } from "../calm-motion";
import { FxCanvas, type Fx } from "../fx/fx-canvas";
import { SCENES, ScrollLayer } from "./map-art";
import { RacerArt } from "./racer-art";

export interface RaceEvent {
  /** Số thứ tự câu trả lời, đổi là chạy hiệu ứng mới. */
  n: number;
  ok: boolean;
  nitro: boolean;
  /** Điểm vừa cộng hoặc trừ. */
  delta: number;
  streak: number;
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
  count?: number;
}
type Tone = "gold" | "blue" | "red";

const rnd = Math.random;
/** Tâm xe tính từ mép trái xe (xe rộng 26% khung, tối đa 128px). */
const carWidth = (w: number) => Math.min(128, w * 0.26);

/** Đường đua: màn hình đi theo hai xe, khoảng cách giữa hai xe là chênh lệch điểm. */
export function RaceScene({ map, me, rival, running, left, event, end, count }: Props) {
  const scene = SCENES[map];
  const pos = racePositions(me.score, rival?.score ?? null);
  const at = {
    me: end === "me" ? 70 : end === "rival" ? 26 : end === "draw" ? 66 : pos.me,
    rival: end === "rival" ? 70 : end === "me" ? 26 : end === "draw" ? 66 : pos.rival,
  };
  const leader = !rival || me.score === rival.score ? 0 : me.score > rival.score ? 1 : -1;
  const rush = running && left <= 10;
  const [say, setSay] = useState<{ who: "me" | "rival"; text: string } | null>(null);
  const [banner, setBanner] = useState<{ id: number; text: string; tone: Tone } | null>(null);
  const last = useRef(0);
  const fx = useRef<Fx>(null);
  const stage = useRef<HTMLDivElement>(null);
  const hurt = useRef(0);
  const rushRef = useRef(rush);
  const xMe = useRef(at.me);
  useEffect(() => {
    xMe.current = at.me;
  });

  const shout = useCallback((text: string, tone: Tone) => setBanner((b) => ({ id: (b?.id ?? 0) + 1, text, tone })), []);
  /** Tốc độ trôi của cảnh; không đặt lại hoạt ảnh nên cảnh không bị giật. */
  const speed = useCallback((rate: number) => {
    for (const a of stage.current?.getAnimations({ subtree: true }) ?? []) {
      if (a instanceof CSSAnimation && /^race-(scroll|road|spin)$/.test(a.animationName)) a.updatePlaybackRate(rate);
    }
  }, []);

  // Hiệu ứng cho từng câu trả lời
  useEffect(() => {
    if (!event) return;
    const calm = calmMotion();
    fx.current?.emit((w, h) => {
      const x = (xMe.current / 100) * w + 6;
      return event.ok ? exhaust(x, h - 24, event.nitro ? 2 : 1, rnd) : smoke(x + carWidth(w) * 0.6, h - 50, rnd);
    });
    if (event.ok && (event.streak === 3 || event.streak % 5 === 0)) shout(event.streak === 3 ? "NITRO!" : `COMBO x${event.streak}`, "blue");
    if (calm) return;
    if (event.nitro) {
      stage.current?.animate([{ transform: "none" }, { transform: "scale(1.07)" }, { transform: "none" }], { duration: 520, easing: "ease-out" });
      speed(3.2);
      const normal = () => speed(rushRef.current ? 1.7 : 1);
      const t = setTimeout(normal, 750);
      return () => {
        clearTimeout(t);
        normal(); // câu sau tới sớm thì cũng không kẹt ở tốc độ nitro
      };
    }
    // Rung tối đa hai lần mỗi giây để không gây khó chịu khi sai liên tiếp
    if (!event.ok && Date.now() - hurt.current > 500) {
      hurt.current = Date.now();
      stage.current?.animate(["none", "translate(-7px,3px)", "translate(6px,-3px)", "translate(-4px,2px)", "translate(2px,0)", "none"].map((transform) => ({ transform })), { duration: 380 });
    }
  }, [event, shout, speed]);

  useEffect(() => {
    rushRef.current = rush;
    if (calmMotion()) return;
    speed(rush ? 1.7 : 1);
    if (rush) shout("10 GIÂY CUỐI!", "red");
  }, [rush, shout, speed]);

  const started = useRef(false);
  useEffect(() => {
    if (!running || started.current) return;
    started.current = true;
    shout("XUẤT PHÁT!", "gold");
    fx.current?.emit((w, h) => [...smoke(w * 0.34, h - 22, rnd), ...exhaust(w * 0.34, h - 24, 2, rnd)]);
  }, [running, shout]);

  // Đổi người dẫn đầu: chữ lớn, vòng sáng, và một trong hai bên nói một câu
  const mine = me.racer;
  const theirs = rival?.racer;
  useEffect(() => {
    if (!theirs || !leader || leader === last.current) return;
    if (last.current) {
      shout(leader === 1 ? "VƯỢT MẶT!" : "BỊ VƯỢT!", leader === 1 ? "gold" : "red");
      if (leader === 1) fx.current?.emit((w, h) => ring((xMe.current / 100) * w + carWidth(w) / 2, h - 45, rnd));
    }
    last.current = leader;
    const who = rnd() < 0.5 ? "me" : "rival";
    const mood: Mood = (who === "me") === (leader === 1) ? "lead" : "behind";
    setSay({ who, text: pickOne(RACERS[who === "me" ? mine : theirs].lines[mood]) });
    const t = setTimeout(() => setSay(null), 2200);
    return () => clearTimeout(t);
  }, [leader, mine, theirs, shout]);

  // Về đích: pháo hoa nổ liên tiếp
  useEffect(() => {
    if (!end) return;
    shout(end === "me" ? "VỀ NHẤT!" : end === "draw" ? "VỀ CÙNG LÚC!" : "VỀ ĐÍCH!", end === "rival" ? "red" : "gold");
    if (end === "rival") return;
    const pop = () => fx.current?.emit((w, h) => [...firework(w * (0.15 + 0.7 * rnd()), h * (0.12 + 0.3 * rnd()), rnd), ...confetti(w, rnd)]);
    pop();
    const t = setInterval(pop, 420);
    return () => clearInterval(t);
  }, [end, shout]);

  const finish = end ? 62 : left <= 10 ? 90 + left : null;
  return (
    <div className={`relative h-56 overflow-hidden rounded-2xl border border-line select-none sm:h-60 ${running ? "" : "race-paused"}`} style={{ background: scene.sky }}>
      <div ref={stage} aria-hidden className="absolute inset-0">
        <svg viewBox="0 0 400 130" className="absolute top-0 left-0 h-[130px] w-[400px]">{scene.back}</svg>
        <ScrollLayer seconds={40} className="bottom-[6.75rem]">{scene.far}</ScrollLayer>
        <Flyer map={map} />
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
          <Car x={at.rival} racer={rival.racer} night={map === "saigon"} className={`bottom-[3.1rem] ${rival.ghost ? "opacity-55 grayscale" : ""}`} bubble={say?.who === "rival" ? say.text : null} />
        )}
        <Car x={at.me} racer={me.racer} night={map === "saigon"} className="bottom-0" event={event} bubble={say?.who === "me" ? say.text : null} />
        {event?.nitro && <SpeedLines key={event.n} />}
      </div>
      {event && !event.ok && <div key={`h${event.n}`} aria-hidden className="fx-hurt pointer-events-none absolute inset-0" />}
      {rush && <div aria-hidden className="fx-rush pointer-events-none absolute inset-0 rounded-2xl" />}
      <FxCanvas ref={fx} />
      {banner && (
        <p key={`b${banner.id}`} aria-hidden className={`fx-slam fx-${banner.tone} pointer-events-none absolute inset-x-0 top-10 text-center text-4xl font-black italic`}>
          {banner.text}
        </p>
      )}
      {!!count && (
        <div aria-hidden className="absolute inset-0 grid place-items-center bg-black/35">
          <div className="text-center">
            <div className="mx-auto mb-1 flex w-max gap-2 rounded-full bg-black p-2">
              {[3, 2, 1].map((n) => <span key={n} className={`size-5 rounded-full ${count <= n ? "bg-red-500 shadow-[0_0_14px_#ef4444]" : "bg-neutral-700"}`} />)}
            </div>
            <span key={count} className="fx-count fx-gold block text-7xl leading-none font-black italic">{count}</span>
          </div>
        </div>
      )}
      <div className="absolute inset-x-2 top-2 flex justify-between text-sm font-bold text-white">
        <span className="rounded-full bg-brand-700/90 px-3 py-0.5 tabular-nums">Bạn <span key={me.score} className="fx-pop inline-block">{me.score}</span></span>
        {rival && <span className="rounded-full bg-black/65 px-3 py-0.5 tabular-nums">{rival.name} <span key={rival.score} className="fx-pop inline-block">{rival.score}</span></span>}
      </div>
    </div>
  );
}

/** Vật bay ngang trời theo map: tàu điện đêm, đàn chim, máy bay cất cánh. */
function Flyer({ map }: { map: MapId }) {
  if (map === "saigon") {
    return (
      <svg viewBox="0 0 170 22" className="fx-train absolute bottom-[10.2rem] left-0 h-[22px] w-[170px]">
        <path d="M2 4h150q14 2 16 14H2z" fill="#0f172a" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={8 + i * 12} y="7" width="8" height="6" rx="1" fill="#fde68a" />)}
        <circle cx="163" cy="14" r="2.5" fill="#fff" />
      </svg>
    );
  }
  if (map === "haivan") {
    return (
      <svg viewBox="0 0 70 30" className="fx-birds absolute top-9 left-0 h-[30px] w-[70px]" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round">
        <path className="fx-flap" d="M40 12q5-7 9 0 4-7 9 0" />
        <path className="fx-flap" d="M20 5q4-5 7 0 3-5 7 0" />
        <path className="fx-flap" d="M16 23q4-5 7 0 3-5 7 0" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 92 40" className="fx-plane absolute top-16 left-0 h-[40px] w-[92px]">
      <path d="M8 22q0-6 10-7h50q14 1 18 8-6 6-18 6H20Q10 29 8 22z" fill="#fff" stroke="#334155" strokeWidth="2" />
      <path d="M10 18L2 3h9l12 13zM42 24L28 39h9l22-15z" fill="#2563eb" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M28 20h38" stroke="#38bdf8" strokeWidth="3" strokeDasharray="4 3" />
    </svg>
  );
}

/** Vệt tốc độ khi bật nitro. */
function SpeedLines() {
  return (
    <div className="fx-lines pointer-events-none absolute inset-0">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="absolute h-0.5 rounded-full bg-white" style={{ top: `${(i * 37) % 96}%`, left: `${(i * 53) % 90}%`, width: `${18 + ((i * 29) % 30)}%`, opacity: 0.35 + ((i * 13) % 50) / 100 }} />
      ))}
    </div>
  );
}

function Car({ x, racer, className, night, event, bubble }: { x: number; racer: RacerId; className: string; night: boolean; event?: RaceEvent | null; bubble: string | null }) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!event || calmMotion()) return;
    const move = !event.ok
      ? ["none", "translateX(-12px) rotate(6deg)", "translateX(6px) rotate(-5deg)", "translateX(-5px) rotate(3deg)", "none"]
      : event.nitro
        ? ["none", "translate(-8px,1px) rotate(2deg)", "translate(26px,-4px) rotate(-13deg)", "translate(10px,0) rotate(2deg)", "none"]
        : ["none", "translate(12px,-1px) rotate(-6deg)", "none"];
    body.current?.animate(move.map((transform) => ({ transform })), { duration: event.nitro ? 620 : event.ok ? 320 : 480, easing: "ease-out" });
  }, [event]);
  return (
    <div className={`absolute w-[26%] max-w-32 transition-[left] duration-500 ease-out ${className}`} style={{ left: `${x}%` }}>
      {bubble && <p className={`fx-bubble absolute bottom-full z-10 mb-0.5 w-max max-w-40 rounded-xl border-2 border-black bg-white px-2 py-0.5 text-xs font-bold text-black ${x > 40 ? "right-0 origin-bottom-right" : "left-0 origin-bottom-left"}`}>{bubble}</p>}
      {event && event.delta !== 0 && (
        <span key={event.n} className={`fx-float absolute -top-2 left-1/2 z-10 text-2xl font-black ${event.ok ? "fx-gold" : "fx-red"}`}>{event.delta > 0 ? `+${event.delta}` : `−${-event.delta}`}</span>
      )}
      <div ref={body} className="origin-[25%_90%]">
        <div className="race-bounce relative">
          {night && <div className="absolute bottom-1 left-[88%] h-9 w-[85%]" style={{ background: "linear-gradient(90deg, #fef9c3b0, transparent)", clipPath: "polygon(0 35%, 100% 0, 100% 100%, 0 55%)" }} />}
          {event?.ok && <Flame key={event.n} nitro={event.nitro} />}
          <RacerArt id={racer} className="race-outline relative w-full" />
        </div>
      </div>
    </div>
  );
}

function Flame({ nitro }: { nitro: boolean }) {
  return (
    <svg viewBox="0 0 60 40" className={`race-blast absolute right-[88%] bottom-1 origin-right ${nitro ? "w-[95%]" : "w-[45%]"}`}>
      <path d="M60 8Q30 4 0 20q30 16 60 12z" fill={nitro ? "#38bdf8" : "#f97316"} />
      <path d="M60 14q-20-2-38 6 18 8 38 6z" fill={nitro ? "#e0f2fe" : "#fde047"} />
    </svg>
  );
}

/** Cảnh cuối trận: người thắng ăn mừng giữa pháo hoa, người thua đứng dưới mây mưa. */
export function RaceFinish({ map, mine, rival, rivalName, end }: { map: MapId; mine: RacerId; rival: RacerId | null; rivalName: string; end: RaceEnd }) {
  const scene = SCENES[map];
  const fx = useRef<Fx>(null);
  useEffect(() => {
    if (end === "rival") return;
    let n = 0;
    const pop = () => {
      fx.current?.emit((w, h) => [...firework(w * (0.08 + 0.84 * rnd()), h * (0.1 + 0.4 * rnd()), rnd), ...(n % 3 === 0 ? confetti(w, rnd) : [])]);
      n += 1;
      if (n > 16) clearInterval(t);
    };
    const t = setInterval(pop, 480);
    pop();
    return () => clearInterval(t);
  }, [end]);

  const side = (who: RacerId, won: boolean, label: string) => (
    <div className="relative flex min-w-0 flex-1 flex-col items-center justify-end text-center">
      <p className="fx-bubble rounded-xl border-2 border-black bg-white px-2 py-0.5 text-xs font-bold text-black">{RACERS[who].lines[won ? "win" : "lose"][0]}</p>
      <div className="relative">
        {won && <div aria-hidden className="fx-rays absolute top-1/2 left-1/2 -mt-28 -ml-28 size-56 rounded-full" />}
        {!won && (
          <svg aria-hidden viewBox="0 0 60 34" className="absolute -top-1 left-1/2 z-10 w-14 -translate-x-1/2">
            <path d="M8 16q0-8 9-8 4-7 13-6 9-1 12 7 11 0 11 8 0 5-6 5H14q-6 0-6-6z" fill="#475569" stroke="#1f2433" strokeWidth="1.5" />
            <path className="fx-rain" d="M18 25v5M30 25v5M42 25v5" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        )}
        <RacerArt id={who} className={`race-outline relative ${won ? "race-cheer w-32" : "w-20"}`} />
      </div>
      <p className="relative rounded-full bg-black/65 px-2 text-xs font-bold text-white">{label}</p>
    </div>
  );
  return (
    <div className="relative mb-4 flex h-52 items-end gap-2 overflow-hidden rounded-2xl border border-line p-2" style={{ background: scene.sky }}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-12" style={{ background: scene.road }} />
      <div className="relative flex w-full items-end gap-2">
        {side(mine, end !== "rival", "Bạn")}
        {rival && side(rival, end !== "me", rivalName)}
      </div>
      <FxCanvas ref={fx} />
    </div>
  );
}
