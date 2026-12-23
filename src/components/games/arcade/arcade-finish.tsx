"use client";

import { useEffect, useRef } from "react";
import { confetti, firework } from "@/lib/games/particles";
import { RACERS, type RacerId } from "@/lib/games/racers";
import { FxCanvas, type Fx } from "../fx/fx-canvas";
import type { GameId } from "@/lib/games/games";
import { Bag } from "./airport-scene";
import { ALLEY_SKIES } from "./alley-art";
import { DogArt, RunnerArt } from "./runner-art";

/** Cảnh cuối ván: `party` (kỷ lục hoặc không sai từ nào) thì pháo hoa, `happy` thì nói câu mừng, không thì gỡ gạc một câu. */
export function ArcadeFinish({ game, racer, happy, party }: { game: GameId; racer: RacerId; happy: boolean; party: boolean }) {
  const fx = useRef<Fx>(null);
  useEffect(() => {
    if (!party) return;
    let n = 0;
    const pop = () => {
      const r = Math.random;
      fx.current?.emit((w, h) => [...firework(w * (0.08 + 0.84 * r()), h * (0.1 + 0.4 * r()), r), ...(n % 3 === 0 ? confetti(w, r) : [])]);
      n += 1;
      if (n > 14) clearInterval(t);
    };
    const t = setInterval(pop, 480);
    pop();
    return () => clearInterval(t);
  }, [party]);
  return (
    <div className="relative mb-4 h-48 overflow-hidden rounded-2xl border border-line" style={{ background: ALLEY_SKIES[party ? 2 : 1].sky }}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-11 bg-[#57534e]" />
      {party && <div aria-hidden className="fx-rays absolute bottom-0 left-1/2 -ml-28 size-56 rounded-full" />}
      <p className="fx-bubble absolute inset-x-0 top-2 mx-auto w-max max-w-[90%] rounded-xl border-2 border-black bg-white px-2 py-0.5 text-sm font-bold text-black">{RACERS[racer].lines[happy ? "win" : "lose"][0]}</p>
      <div className="race-paused absolute bottom-2 left-1/2 -ml-12 w-24"><RunnerArt id={racer} pose="catch" className={`race-outline w-full ${happy ? "race-cheer" : ""}`} /></div>
      {game === "sinh-ton" ? (
        <div className="race-paused absolute bottom-1 left-[4%] w-28"><DogArt className="race-outline w-full" /></div>
      ) : game === "xep-chu" ? (
        <svg aria-hidden viewBox="0 0 110 60" className="absolute bottom-2 left-[3%] w-28"><g stroke="#1f2433" strokeWidth="2"><path d="M12 18V4h10v14" fill="#1f2937" /><path d="M6 18h34v28H6z" fill="#16a34a" /><path d="M36 8h26v38H36z" fill="#15803d" /><path d="M42 14h13v12H42z" fill="#bae6fd" /><path d="M68 16h38v30H68z" fill="#fde68a" /><path d="M62 42h6" /><circle cx="18" cy="50" r="7" fill="#6b7280" /><circle cx="48" cy="50" r="7" fill="#6b7280" /><circle cx="78" cy="50" r="6" fill="#6b7280" /><circle cx="97" cy="50" r="6" fill="#6b7280" /></g><text x="87" y="37" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1c1207">A</text></svg>
      ) : game !== "chu-roi" ? (
        <div aria-hidden className="absolute bottom-3 left-[4%]"><Bag text="TOEIC" color="#2563eb" /></div>
      ) : (
        <svg aria-hidden viewBox="0 0 90 60" className="absolute bottom-2 left-[4%] w-24"><g fill="#d97706" stroke="#451a03" strokeWidth="2.5"><path d="M4 30h38v28H4zM46 34h38v24H46zM24 4h36v26H24z" /><path d="M4 44h38M46 46h38M24 17h36" /></g></svg>
      )}
      <FxCanvas ref={fx} />
    </div>
  );
}
