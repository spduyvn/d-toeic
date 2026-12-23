"use client";

import { useEffect, useRef, useState } from "react";
import { ring, smoke, stars } from "@/lib/games/particles";
import type { RacerId } from "@/lib/games/racers";
import type { SpellState } from "@/lib/games/spell";
import { calmMotion } from "../calm-motion";
import { FxCanvas } from "../fx/fx-canvas";
import { Banner, useGameSound, useStage } from "../fx/use-stage";
import { INK } from "../race/racer-art";
import { RunnerArt } from "./runner-art";

const rnd = Math.random;
const PRAISE = ["TÀU CHẠY!", "ĐÚNG GIỜ!", "LÊN ĐƯỜNG!"];

const Station = ({ go }: { go: boolean }) => (
  <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-9 h-[120px] w-full" aria-hidden>
    <path d="M0 74l50-34 44 26 60-44 66 46 46-24 94 40v60H0z" fill="#93c5fd" /><path d="M0 92q90-26 180-6t180-6v60H0z" fill="#4ade80" />
    <path d="M196 60h132v54H196z" fill="#fde68a" stroke="#78350f" strokeWidth="2" /><path d="M186 62l14-22h124l14 22z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
    <rect x="222" y="44" width="80" height="14" rx="2" fill="#1e3a8a" /><text x="262" y="55" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">GA TỪ VỰNG</text>
    <path d="M206 74h22v26h-22zM296 74h22v26h-22z" fill="#7dd3fc" stroke="#78350f" strokeWidth="2" /><circle cx="262" cy="82" r="11" fill="#fff" stroke={INK} strokeWidth="2" /><path d="M262 75v7h5" fill="none" stroke={INK} strokeWidth="2" />
    <path d="M160 114V52" stroke="#334155" strokeWidth="4" /><rect x="151" y="26" width="18" height="34" rx="7" fill="#1f2937" />
    <circle cx="160" cy="35" r="5.5" fill={go ? "#4b5563" : "#ef4444"} /><circle cx="160" cy="51" r="5.5" fill={go ? "#4ade80" : "#4b5563"} />
  </svg>
);

/** Đầu máy quay sang trái, kéo các toa theo thứ tự đọc. */
const Engine = () => (
  <svg viewBox="0 0 48 62" className="w-9 shrink-0 sm:w-12" aria-hidden>
    <path d="M10 22V8h9v14" fill="#1f2937" stroke={INK} strokeWidth="2" /><path d="M7 5h15v5H7z" fill="#facc15" stroke={INK} strokeWidth="1.5" />
    <path d="M5 24h24v24H5z" fill="#16a34a" stroke={INK} strokeWidth="2" /><path d="M27 12h20v36H27z" fill="#15803d" stroke={INK} strokeWidth="2" /><path d="M24 8h24v5H24z" fill="#facc15" stroke={INK} strokeWidth="1.5" />
    <path d="M32 18h10v11H32z" fill="#bae6fd" stroke={INK} strokeWidth="1.5" /><circle cx="6" cy="31" r="4" fill="#fef08a" stroke={INK} strokeWidth="1.5" /><path d="M0 52l6-6h6v6z" fill="#ef4444" stroke={INK} strokeWidth="1.5" />
    <g fill="#374151" stroke={INK} strokeWidth="2"><circle cx="15" cy="53" r="7" /><circle cx="37" cy="53" r="7" /></g><path d="M15 53h22" stroke="#facc15" strokeWidth="2.5" />
  </svg>
);

/** Ga tàu: mỗi chữ cái là một toa. Xếp đúng thì tàu chạy, sai thì toa sai rung lên. */
export function TrainScene({ s, bad, marks, racer, round, onRemove }: { s: SpellState; bad: boolean; marks: boolean[]; racer: RacerId; round: number; onRemove: (slot: number) => void }) {
  const { stage, fx, banner, shout, shake, punch } = useStage();
  const play = useGameSound();
  const [calm] = useState(calmMotion);
  const praise = useRef(PRAISE[round % PRAISE.length]);
  const over = s.status !== "playing";
  const right = s.status === "right";

  useEffect(() => {
    if (right) {
      play("nitro");
      shout(praise.current, "gold");
      punch();
      fx.current?.emit((w, h) => [...ring(w / 2, h - 50, rnd), ...stars(w * 0.3, h - 50, rnd), ...stars(w * 0.7, h - 50, rnd), ...smoke(24, h - 86, rnd)]);
    } else if (s.status === "wrong") {
      play("wrong");
      shout("LỠ CHUYẾN!", "red");
      shake();
      fx.current?.emit((w, h) => smoke(24, h - 86, rnd));
    } else if (s.tries) {
      play("wrong");
      shout("TRẬT TOA!", "red");
      shake();
    }
  }, [right, s.status, s.tries, fx, play, punch, shake, shout]);

  const tone = (i: number) => {
    if (right) return "border-[#14532d] bg-[#bbf7d0]";
    if ((bad || s.status === "wrong") && s.slots[i] !== null && !marks[i]) return "border-[#991b1b] bg-[#fecaca] tile-shake";
    if (s.locked[i]) return "border-[#334155] bg-[#cbd5e1]";
    return s.slots[i] === null ? "border-dashed border-[#334155] bg-white/75" : "border-[#78350f] bg-[#fde68a]";
  };

  return (
    <div className="relative h-44 overflow-hidden rounded-2xl border border-line bg-[linear-gradient(#bae6fd,#fef9c3)] select-none">
      <div ref={stage} className="absolute inset-0">
        <Station go={right} />
        <div aria-hidden className="absolute bottom-10 left-[6%] w-14"><RunnerArt id={racer} pose="catch" className={`race-outline w-full ${right ? "race-cheer" : "race-paused"}`} /></div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-9 bg-[#a8a29e]">
          <div className="absolute inset-x-0 top-1 h-3" style={{ backgroundImage: "repeating-linear-gradient(90deg, #78350f 0 8px, transparent 8px 20px)" }} />
          <div className="absolute inset-x-0 top-1 h-1 bg-[#475569]" />
        </div>
        <div className={`absolute inset-x-1 bottom-7 flex items-end justify-center ${calm ? "" : right ? "train-go" : "train-in"}`}>
          <div aria-hidden className="relative">
            {[0, 1, 2].map((i) => <span key={i} className="train-puff absolute -top-2 left-2 size-3 rounded-full bg-white/90" style={{ animationDelay: `${i * 0.5}s` }} />)}
            <Engine />
          </div>
          <ol aria-label="Từ đang xếp" className="flex min-w-0 max-w-md flex-1">
            {s.slots.map((tile, i) => (
              <li key={i} className="relative min-w-0 max-w-12 flex-1 px-px pb-2">
                <span aria-hidden className="absolute bottom-0.5 left-[14%] size-2.5 rounded-full border-2 border-[#1f2433] bg-[#6b7280]" />
                <span aria-hidden className="absolute right-[14%] bottom-0.5 size-2.5 rounded-full border-2 border-[#1f2433] bg-[#6b7280]" />
                <button
                  type="button"
                  lang="en"
                  disabled={over || tile === null || s.locked[i]}
                  onClick={() => onRemove(i)}
                  aria-label={tile === null ? `Ô ${i + 1}, trống` : s.locked[i] ? `Ô ${i + 1}, chữ ${s.tiles[tile]}, gợi ý` : `Ô ${i + 1}, chữ ${s.tiles[tile]}, bấm để bỏ`}
                  className={`relative grid h-12 w-full place-items-center rounded-t-lg rounded-b-sm border-2 text-xl font-bold text-[#1c1207] ${tone(i)}`}
                >
                  {tile === null ? "" : <span key={tile} className="tile-land">{s.tiles[tile]}</span>}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <FxCanvas ref={fx} />
      <Banner banner={banner} className="top-3" />
    </div>
  );
}
