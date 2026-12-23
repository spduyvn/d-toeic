import { withBase } from "@/lib/base-path";
import type { RacerId } from "@/lib/games/racers";

/** Bảng 6×2 ô, dựng bằng tools/characters/build.mjs (thứ tự ô phải khớp POSES ở đó). */
export const SHEET = { cols: 6, rows: 2, w: 192, h: 256 };
const CELL = { idle: 0, run: 1, jump: 4, down: 5, cheer: 6, pull: 8, catch: 9, crouch: 10, shock: 11 } as const;
export type HeroPose = keyof typeof CELL;

export const heroSheet = (id: RacerId) => withBase(`/game/${id}.webp`);
export const cellOf = (pose: HeroPose) => ({ col: CELL[pose] % SHEET.cols, row: Math.floor(CELL[pose] / SHEET.cols) });

/** Nhân vật toàn thân. Khung tỉ lệ 3:4, chân chạm mép dưới; `run` và `cheer` tự đổi khung hình. */
export function Hero({ id, pose, className = "" }: { id: RacerId; pose: HeroPose; className?: string }) {
  const { col, row } = cellOf(pose);
  return (
    <div
      aria-hidden
      className={`aspect-3/4 bg-no-repeat ${pose === "run" ? "hero-run" : pose === "cheer" ? "hero-cheer" : ""} ${className}`}
      style={{ backgroundImage: `url(${heroSheet(id)})`, backgroundSize: "600% 200%", backgroundPosition: `${col * 20}% ${row * 100}%` }}
    />
  );
}

/** Số người cổ vũ khác nhau trong crowd.webp (mỗi người một cột: đứng, reo, reo). */
const FANS = 6;
export function Fan({ n, cheer, className = "" }: { n: number; cheer: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={`aspect-3/4 bg-no-repeat ${className}`}
      style={{ backgroundImage: `url(${withBase("/game/crowd.webp")})`, backgroundSize: "600% 300%", backgroundPosition: `${(n % FANS) * 20}% ${cheer ? (n % 2 ? 50 : 100) : 0}%` }}
    />
  );
}
