import { LIVES } from "@/lib/games/survival";
import { Icon } from "../icon";

export function Lives({ lives, score, unit = "từ" }: { lives: number; score: number; unit?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex gap-1" role="img" aria-label={`Còn ${lives} trên ${LIVES} mạng`}>
        {Array.from({ length: LIVES }, (_, i) => <Icon key={i} name="heart" className={`size-6 ${i < lives ? "fill-current text-red-600 dark:text-red-400" : "text-edge"}`} />)}
      </span>
      <span className="font-bold tabular-nums">{score} {unit}</span>
    </div>
  );
}
