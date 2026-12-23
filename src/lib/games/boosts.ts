/**
 * Buff và debuff bất ngờ giữa ván. Chỉ đổi điểm, thời gian và tốc độ trong ván, không đụng tới lịch ôn từ. Hàm thuần.
 */
import type { IconName } from "@/lib/icons";
import { shuffle } from "@/lib/random";
import { scoreAt, type DuelGame, type Mark } from "./duel";
import { hit, type Life } from "./survival";

export interface BoostInfo {
  title: string;
  /** Tác dụng, nói bằng một câu ngắn. */
  text: string;
  icon: IconName;
  good: boolean;
}

type Rng = () => number;
const pick = <T,>(list: readonly T[], rng: Rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

/* ---------- Đấu 60 giây ---------- */

export type DuelBoost = "x2" | "shield" | "trap" | "half" | "rivalUp";
export interface TimedBoost {
  at: number;
  kind: DuelBoost;
}
/** Nhân đôi và chia đôi điểm kéo dài bấy lâu. */
export const BOOST_MS = 7000;
/** Điểm đối thủ được cộng hoặc bị trừ; hai chiều bằng nhau nên cả ván không lệch về bên nào. */
export const SWING = 15;

const DUEL_TEXT: Record<DuelBoost, Omit<BoostInfo, "title">> = {
  x2: { text: "Điểm nhân đôi trong 7 giây", icon: "bolt", good: true },
  shield: { text: "Câu sai tới không bị trừ điểm", icon: "shield", good: true },
  trap: { text: `Đối thủ mất ${SWING} điểm`, icon: "target", good: true },
  half: { text: "Điểm chỉ còn một nửa trong 7 giây", icon: "warning", good: false },
  rivalUp: { text: `Đối thủ được thêm ${SWING} điểm`, icon: "flame", good: false },
};
const DUEL_NAMES: Record<DuelGame, Record<DuelBoost, string>> = {
  "dung-sai": { x2: "XĂNG X2!", shield: "KHIÊN CHẮN!", trap: "ĐỐI THỦ TRƯỢT DẦU!", half: "THỦNG LỐP!", rivalUp: "ĐỐI THỦ BẬT NITRO!" },
  "ghep-cap": { x2: "SỨC TRÂU X2!", shield: "BÁM CHẮC CHÂN!", trap: "ĐỐI THỦ TRƯỢT CHÂN!", half: "TAY DÍNH MỠ!", rivalUp: "ĐỐI THỦ ĂN PHỞ!" },
};
export const duelBoostInfo = (game: DuelGame, kind: DuelBoost): BoostInfo => ({ title: DUEL_NAMES[game][kind], ...DUEL_TEXT[kind] });

/** Năm lần bất ngờ, cách nhau ít nhất 7 giây nên hai hiệu ứng điểm không chồng nhau. Không có đối thủ thì chỉ dùng loại của mình. */
export function planDuel(hasRival: boolean, rng: Rng): TimedBoost[] {
  const kinds: DuelBoost[] = hasRival ? ["x2", "shield", "trap", "half", "rivalUp"] : ["x2", "shield", "half", "x2", "half"];
  return shuffle(kinds, rng).map((kind, i) => ({ kind, at: 7000 + i * 10_000 + Math.round(rng() * 3000) }));
}

/** Lần bất ngờ gần nhất tính tới lúc `t`. */
export const boostAt = (plan: readonly TimedBoost[], t: number) => plan.findLast((b) => b.at <= t) ?? null;
export function multAt(plan: readonly TimedBoost[], t: number): number {
  const b = boostAt(plan, t);
  if (!b || t >= b.at + BOOST_MS) return 1;
  return b.kind === "x2" ? 2 : b.kind === "half" ? 0.5 : 1;
}
/** Còn khiên không: đã nhận một khiên sau lần dùng trước (`usedAt`, −1 là chưa dùng). */
export const shieldAt = (plan: readonly TimedBoost[], t: number, usedAt: number) => plan.some((b) => b.kind === "shield" && b.at <= t && b.at > usedAt);

/** Diễn biến của đối thủ sau khi tính các lần trượt dầu và bật nitro. */
export function boostRival(marks: readonly Mark[], plan: readonly TimedBoost[]): Mark[] {
  let out = [...marks];
  for (const b of plan) {
    if (b.kind !== "trap" && b.kind !== "rivalUp") continue;
    const now = scoreAt(out, b.at);
    const delta = b.kind === "rivalUp" ? SWING : -Math.min(SWING, now);
    out = [...out.filter((m) => m.t <= b.at), { t: b.at, score: now + delta }, ...out.filter((m) => m.t > b.at).map((m) => ({ ...m, score: Math.max(0, m.score + delta) }))];
  }
  return out;
}

/* ---------- Chạy trốn chó dữ ---------- */

export type ChaseBoost = "bone" | "hint" | "armor" | "turbo" | "fog";
export const CHASE_BOOSTS: Record<ChaseBoost, BoostInfo> = {
  bone: { title: "NÉM XƯƠNG!", text: "Chó dừng gặm xương, thêm nhiều thời gian", icon: "timer", good: true },
  hint: { title: "MẮT THẦN!", text: "Bớt hai đáp án sai", icon: "target", good: true },
  armor: { title: "GIÁP CỨNG!", text: "Câu này sai cũng không mất mạng", icon: "shield", good: true },
  turbo: { title: "CHÓ TĂNG TỐC!", text: "Câu này ít thời gian hơn", icon: "bolt", good: false },
  fog: { title: "SƯƠNG MÙ!", text: "Đáp án hiện ra từng câu một", icon: "cloud", good: false },
};
/** Sương mù: mỗi đáp án hiện sau đáp án trước bấy lâu. */
export const FOG_MS = 350;

export interface ChaseSurprise {
  /** Số thứ tự câu có bất ngờ. */
  at: number;
  kind: ChaseBoost;
}
/** Lần bất ngờ tiếp theo: sau 3 đến 5 câu, không lặp loại vừa ra. */
export function nextChase(after: number, last: ChaseBoost | null, rng: Rng): ChaseSurprise {
  const kinds = (Object.keys(CHASE_BOOSTS) as ChaseBoost[]).filter((k) => k !== last);
  return { at: after + 3 + Math.min(2, Math.floor(rng() * 3)), kind: pick(kinds, rng) };
}
export const chaseLimit = (ms: number, kind: ChaseBoost | null) => (kind === "bone" ? Math.round(ms * 1.6) : kind === "turbo" ? Math.max(2000, Math.round(ms * 0.7)) : ms);
export const chaseHit = (l: Life, ok: boolean, kind: ChaseBoost | null): Life => (!ok && kind === "armor" ? { ...l, streak: 0 } : hit(l, ok));
/** Hai đáp án sai được bỏ đi khi có Mắt thần. */
export const hintOut = (options: readonly { id: string }[], answer: string, rng: Rng) => shuffle(options.map((o) => o.id).filter((id) => id !== answer), rng).slice(0, 2);

/* ---------- Kho hàng nhảy dù ---------- */

export type FallBoost = "slow" | "lift" | "gift" | "gust" | "extra";
export const FALL_BOOSTS: Record<FallBoost, BoostInfo> = {
  slow: { title: "DÙ KHỔNG LỒ!", text: "Thùng rơi chậm một nửa trong 6 giây", icon: "cloud", good: true },
  lift: { title: "TRỰC THĂNG CỨU HỘ!", text: "Mọi thùng được kéo lên cao", icon: "plane", good: true },
  gift: { title: "TẶNG CHỮ!", text: "Hai chữ tiếp theo được điền sẵn", icon: "gift", good: true },
  gust: { title: "GIÓ GIẬT!", text: "Thùng rơi nhanh hơn trong 5 giây", icon: "wind", good: false },
  extra: { title: "GIAO HÀNG GẤP!", text: "Thêm một thùng rơi xuống", icon: "bolt", good: false },
};
export const FALL_MS: Partial<Record<FallBoost, number>> = { slow: 6000, gust: 5000 };
export const fallSpeed = (kind: FallBoost | null) => (kind === "slow" ? 0.5 : kind === "gust" ? 1.6 : 1);
export const FIRST_SURPRISE_MS = 12_000;
export const surpriseMs = (rng: Rng) => 11_000 + rng() * 5000;
