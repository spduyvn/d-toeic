"use client";

import { useEffect } from "react";
import type { Word } from "@/lib/content/schema";
import { confetti, firework, smoke, stars } from "@/lib/games/particles";
import type { RacerId } from "@/lib/games/racers";
import { FxCanvas } from "../fx/fx-canvas";
import { Banner, useGameSound, useStage } from "../fx/use-stage";
import { INK } from "../race/racer-art";
import { PlaneArt } from "../race/race-scene";
import { RunnerArt } from "./runner-art";

const rnd = Math.random;
const BAGS = ["#ef4444", "#2563eb", "#16a34a", "#a855f7", "#ea580c", "#0d9488"];

/** Vali có ghi từ; chữ dài thì vali rộng thêm. */
export function Bag({ text, color }: { text: string; color: string }) {
  return (
    <span className="relative inline-block">
      <span className="absolute -top-2 left-1/2 h-3 w-7 -translate-x-1/2 rounded-t-md border-3 border-b-0 border-[#1f2433]" />
      <span className="relative grid h-11 min-w-16 place-items-center rounded-lg border-2 border-[#1f2433] px-3 text-sm font-bold whitespace-nowrap text-white" style={{ background: `linear-gradient(90deg, #0003 0 6px, transparent 6px calc(100% - 6px), #0003 calc(100% - 6px)), ${color}` }}>{text}</span>
      <span className="absolute -bottom-1 left-2 size-2 rounded-full bg-[#1f2433]" /><span className="absolute right-2 -bottom-1 size-2 rounded-full bg-[#1f2433]" />
    </span>
  );
}

const Terminal = () => (
  <svg viewBox="0 0 360 100" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-9 h-[100px] w-full" aria-hidden>
    <path d="M0 70q90-14 180-4t180-4v38H0z" fill="#94a3b8" /><path d="M0 82h360" stroke="#fff" strokeWidth="2" strokeDasharray="14 10" />
    <path d="M286 70V30h12v40M278 30l4-16h20l4 16z" fill="#e2e8f0" stroke="#334155" strokeWidth="2" /><path d="M283 18h18" stroke="#38bdf8" strokeWidth="5" />
    <path d="M0 0v100M90 0v100M180 0v100M270 0v100M360 0v100" stroke="#334155" strokeWidth="5" /><path d="M0 3h360" stroke="#334155" strokeWidth="6" />
  </svg>
);

/** Quầy hành lý: ghép đúng thì vali lên băng chuyền, ghép sai thì thẻ bung ra, xong bảng thì máy bay cất cánh. */
export function AirportScene({ racer, sent, total, bag, misses, complete, last }: { racer: RacerId; sent: number; total: number; bag: Word | null; misses: number; complete: boolean; last: boolean }) {
  const { stage, fx, banner, shout, shake, punch } = useStage();
  const play = useGameSound();

  useEffect(() => {
    if (!sent) return;
    play("right");
    fx.current?.emit((w, h) => stars(w * 0.34, h - 40, rnd));
  }, [sent, fx, play]);
  useEffect(() => {
    if (!misses) return;
    play("wrong");
    shout("NHẦM THẺ!", "red");
    shake();
    fx.current?.emit((w, h) => smoke(w * 0.4, h - 40, rnd));
  }, [misses, fx, play, shake, shout]);
  useEffect(() => {
    if (!complete) return;
    play(last ? "win" : "nitro");
    shout("CẤT CÁNH!", "gold");
    punch();
    const pop = () => fx.current?.emit((w, h) => [...firework(w * (0.2 + 0.6 * rnd()), h * (0.2 + 0.3 * rnd()), rnd), ...confetti(w, rnd)]);
    const t = setTimeout(pop, 350);
    return () => clearTimeout(t);
  }, [complete, last, fx, play, punch, shout]);

  return (
    <div className="relative h-36 overflow-hidden rounded-2xl border border-line bg-[linear-gradient(#38bdf8,#e0f2fe)] select-none" aria-hidden>
      <div ref={stage} className="absolute inset-0">
        <Terminal />
        {complete && <div className="bag-plane absolute bottom-12 left-0 w-36"><PlaneArt className="w-full" /></div>}
        <div className="absolute inset-x-0 bottom-0 h-9 border-t-4 border-[#1f2433] bg-[#475569]">
          <div className="race-road absolute top-1.5 left-0 h-2 w-[200%]" style={{ backgroundImage: "repeating-linear-gradient(90deg, #1f2937 0 60px, #94a3b8 60px 64px, #1f2937 64px 80px)", animationDirection: "reverse" }} />
        </div>
        <div className="absolute bottom-2 left-[4%] w-16"><RunnerArt id={racer} pose="catch" className={`race-outline w-full ${complete ? "race-cheer" : ""}`} /></div>
        {bag && <div key={`b${sent}`} className="bag-ride absolute bottom-7 left-[26%]" lang="en"><Bag text={bag.word} color={BAGS[sent % BAGS.length]} /></div>}
        {misses > 0 && (
          <svg key={`m${misses}`} viewBox="0 0 60 30" className="bag-tag absolute bottom-10 left-[36%] w-16">
            <path d="M12 2h46v26H12L2 15z" fill="#fef3c7" stroke={INK} strokeWidth="2" strokeLinejoin="round" /><circle cx="13" cy="15" r="3" fill={INK} /><path d="M28 8l14 14M42 8L28 22" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
          </svg>
        )}
        <div className="absolute right-0 bottom-7 h-20 w-12 rounded-tl-xl border-3 border-[#1f2433] bg-[#334155]" style={{ backgroundImage: "repeating-linear-gradient(90deg, #64748b 0 7px, #334155 7px 9px)" }} />
      </div>
      <FxCanvas ref={fx} />
      <Banner banner={banner} className="top-8" />
      <span className="absolute top-2 left-2 rounded-full bg-black/65 px-3 py-0.5 text-sm font-bold text-white tabular-nums">Đã gửi <span key={sent} className="fx-pop inline-block">{sent}</span>/{total} vali</span>
      <span className="absolute top-2 right-2 rounded bg-black/80 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">{complete ? "ĐANG BAY" : "CHỜ VALI"}</span>
    </div>
  );
}
