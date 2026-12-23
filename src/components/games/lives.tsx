import { LIVES } from "@/lib/games/survival";
import { Icon } from "../icon";

/** Mạng còn lại và số từ, đặt trên cảnh game. */
export function Lives({ lives, score, className = "" }: { lives: number; score: number; className?: string }) {
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <span className="flex gap-1 rounded-full bg-black/65 px-2 py-1" role="img" aria-label={`Còn ${lives} trên ${LIVES} mạng`}>
        {Array.from({ length: LIVES }, (_, i) => <Icon key={`${i}${i < lives}`} name="heart" className={`fx-pop size-5 ${i < lives ? "fill-current text-red-500" : "text-white/50"}`} />)}
      </span>
      <span className="rounded-full bg-black/65 px-3 py-0.5 text-sm font-bold text-white tabular-nums"><span key={score} className="fx-pop inline-block">{score}</span> từ</span>
    </div>
  );
}
