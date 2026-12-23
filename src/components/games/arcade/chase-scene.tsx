"use client";

import { useEffect, useRef, useState } from "react";
import { smoke, stars } from "@/lib/games/particles";
import type { RacerId } from "@/lib/games/racers";
import { calmMotion } from "../calm-motion";
import { FxCanvas } from "../fx/fx-canvas";
import { Banner, CountdownOverlay, useStage } from "../fx/use-stage";
import { Lives } from "../lives";
import { ScrollLayer } from "../race/map-art";
import { ALLEY_SKIES, alleyFar, alleyNear, Hurdle } from "./alley-art";
import { DogArt } from "./dog-art";
import { Hero, type HeroPose } from "./hero";

export interface ChaseEvent {
  n: number;
  ok: boolean;
  streak: number;
  healed: boolean;
}

/** Mỗi 10 từ vượt qua là một cấp: hẻm đổi giờ trong ngày. */
const PER_LEVEL = 10;
const rnd = Math.random;

/** Chạy trốn trong hẻm: chó càng gần là càng sắp hết giờ. */
export function ChaseScene({ racer, lives, score, left, asking, event, count }: { racer: RacerId; lives: number; score: number; left: number; asking: boolean; event: ChaseEvent | null; count: number }) {
  const { stage, fx, banner, shout, speed, shake, punch } = useStage();
  const runner = useRef<HTMLDivElement>(null);
  const [move, setMove] = useState<HeroPose>("run");
  const caught = lives <= 0;
  const bitten = !asking && !!event && !event.ok;
  const level = Math.floor(score / PER_LEVEL);
  const scene = ALLEY_SKIES[level % ALLEY_SKIES.length];
  const dog = caught ? 47 : bitten ? 38 : asking ? 1 + (1 - left) * 33 : 1;
  const danger = asking && count === 0 && left < 0.3;

  useEffect(() => {
    if (!event) return;
    if (event.ok) {
      fx.current?.emit((w, h) => stars(w * 0.66, h - 30, rnd));
      if (event.healed) shout("+1 MẠNG!", "gold");
      else if (event.streak >= 5 && event.streak % 5 === 0) shout(`COMBO x${event.streak}`, "blue");
      if (event.streak % 5 === 0) punch();
    } else {
      fx.current?.emit((w, h) => smoke(w * 0.62, h - 24, rnd));
      shake();
    }
    if (calmMotion()) return;
    setMove(event.ok ? "jump" : "down");
    const back = setTimeout(() => setMove("run"), event.ok ? 520 : 1000);
    const path = event.ok
      ? ["none", "translateY(-62px) rotate(-8deg)", "translateY(-66px) rotate(4deg)", "none"]
      : ["none", "translate(6px,-26px) rotate(-18deg)", "translate(12px,4px) rotate(4deg)", "translate(6px,2px)", "none"];
    runner.current?.animate(path.map((transform) => ({ transform })), { duration: event.ok ? 560 : 900, easing: "ease-out" });
    return () => clearTimeout(back);
  }, [event, fx, punch, shake, shout]);

  useEffect(() => {
    if (caught) shout("BỊ TÓM RỒI!", "red");
  }, [caught, shout]);
  useEffect(() => {
    if (level) shout(`CẤP ${level + 1}!`, "gold");
  }, [level, shout]);
  useEffect(() => {
    if (!calmMotion()) speed(Math.min(2.4, 1 + score * 0.035));
  }, [score, speed]);

  return (
    <div className={`relative h-48 overflow-hidden rounded-2xl border border-line select-none ${count || caught ? "race-paused" : ""}`} style={{ background: scene.sky }}>
      <div ref={stage} aria-hidden className="absolute inset-0">
        <ScrollLayer seconds={36} className="bottom-12">{alleyFar}</ScrollLayer>
        <ScrollLayer seconds={5} className="bottom-11">{alleyNear}</ScrollLayer>
        <div className="absolute inset-x-0 bottom-0 h-11 border-t-4 border-black/30 bg-[#78716c]">
          <div className="race-road absolute top-5 left-0 h-1 w-[200%]" style={{ backgroundImage: "repeating-linear-gradient(90deg, #a8a29e 0 22px, transparent 22px 40px)" }} />
        </div>
        <div className="absolute inset-0 bg-[#1e1b4b]" style={{ opacity: scene.shade }} />
        <div className="absolute bottom-0 w-[29%] max-w-32 transition-[left] duration-200 ease-linear" style={{ left: `${dog}%` }}>
          {(danger || bitten) && <p className="fx-bubble absolute -top-6 left-1/3 rounded-xl border-2 border-black bg-white px-2 text-sm font-black text-black">GÂU!</p>}
          <DogArt className="race-outline w-full" />
        </div>
        {event && <div key={event.n} className="run-hurdle absolute bottom-1"><Hurdle kind={event.n} /></div>}
        <div ref={runner} className="absolute bottom-1 left-[57%] w-[27%] max-w-28 origin-bottom">
          <Hero id={racer} pose={caught ? "down" : count ? "idle" : move} className="race-outline w-full" />
        </div>
      </div>
      {event && !event.ok && <div key={`h${event.n}`} aria-hidden className="fx-hurt pointer-events-none absolute inset-0" />}
      {danger && <div aria-hidden className="fx-rush pointer-events-none absolute inset-0 rounded-2xl" />}
      <FxCanvas ref={fx} />
      <Banner banner={banner} />
      <CountdownOverlay count={count} />
      <Lives lives={lives} score={score} className="absolute inset-x-2 top-2 z-10" />
    </div>
  );
}
