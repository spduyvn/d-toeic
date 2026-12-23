/** Hạt hiệu ứng của game: tia lửa, khói, pháo hoa, giấy màu. Hàm thuần; màn hình vẽ bằng một canvas. */
export interface Particle {
  x: number;
  y: number;
  /** px mỗi giây */
  vx: number;
  vy: number;
  gravity: number;
  /** Phần vận tốc còn lại sau một giây. */
  drag: number;
  life: number;
  max: number;
  size: number;
  /** Phình ra theo thời gian (khói). */
  grow: number;
  color: string;
  shape: "dot" | "streak" | "paper";
  spin: number;
}

/** Nhiều hơn nữa thì điện thoại yếu bắt đầu giật. */
export const MAX_PARTICLES = 260;

type Rng = () => number;
const between = (rng: Rng, a: number, b: number) => a + (b - a) * rng();
const pick = <T,>(rng: Rng, list: readonly T[]) => list[Math.floor(rng() * list.length) % list.length];
const make = (n: number, f: (i: number) => Particle) => Array.from({ length: n }, (_, i) => f(i));

/** Tia lửa phụt về phía sau xe; `power` 1 là câu đúng thường, 2 là nitro. */
export function exhaust(x: number, y: number, power: 1 | 2, rng: Rng): Particle[] {
  const colors = power === 2 ? ["#38bdf8", "#e0f2fe", "#818cf8", "#fff"] : ["#fb923c", "#fde047", "#f97316"];
  return make(power === 2 ? 46 : 16, () => {
    const max = between(rng, 0.25, power === 2 ? 0.8 : 0.5);
    return { x: x + between(rng, -6, 4), y: y + between(rng, -6, 6), vx: -between(rng, 80, 170 * power), vy: between(rng, -45, 25), gravity: 60, drag: 0.35, life: max, max, size: between(rng, 1.5, 3.5), grow: 0, color: pick(rng, colors), shape: "streak", spin: 0 };
  });
}

const SOOT = ["#1f2937", "#374151", "#6b7280"];
export const DUST = ["#f5deb3", "#e0b878", "#c99a55"];
export function smoke(x: number, y: number, rng: Rng, colors: readonly string[] = SOOT): Particle[] {
  return make(16, () => {
    const max = between(rng, 0.5, 1.1);
    return { x: x + between(rng, -10, 10), y: y + between(rng, -6, 6), vx: -between(rng, 10, 70), vy: -between(rng, 10, 55), gravity: -12, drag: 0.4, life: max, max, size: between(rng, 4, 8), grow: 14, color: pick(rng, colors), shape: "dot", spin: 0 };
  });
}

/** Vòng tia sáng tỏa tròn, dùng khi vượt mặt. */
export function ring(x: number, y: number, rng: Rng): Particle[] {
  return make(30, (i) => {
    const a = (i / 30) * Math.PI * 2;
    const max = between(rng, 0.35, 0.6);
    return { x, y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, gravity: 0, drag: 0.08, life: max, max, size: 2.5, grow: 0, color: pick(rng, ["#fde047", "#fff", "#facc15"]), shape: "streak", spin: 0 };
  });
}

/** Mảnh gỗ văng ra khi thùng hàng vỡ. */
export function splinters(x: number, y: number, rng: Rng): Particle[] {
  return make(26, () => {
    const max = between(rng, 0.5, 1);
    return { x: x + between(rng, -40, 40), y, vx: between(rng, -160, 160), vy: -between(rng, 80, 260), gravity: 620, drag: 0.6, life: max, max, size: between(rng, 3, 7), grow: 0, color: pick(rng, ["#b45309", "#d97706", "#78350f", "#fcd34d"]), shape: "paper", spin: between(rng, -12, 12) };
  });
}

/** Bùn bắn tung khi ngã. */
export function mud(x: number, y: number, rng: Rng): Particle[] {
  return make(60, () => {
    const max = between(rng, 0.6, 1.2);
    return { x: x + between(rng, -30, 30), y, vx: between(rng, -190, 190), vy: -between(rng, 90, 330), gravity: 560, drag: 0.6, life: max, max, size: between(rng, 2.5, 7), grow: 0, color: pick(rng, ["#5b3413", "#7c4a1e", "#3f230c"]), shape: "dot", spin: 0 };
  });
}

/** Sao bật lên khi nhảy qua hoặc bắt trúng. */
export function stars(x: number, y: number, rng: Rng): Particle[] {
  return make(20, () => {
    const max = between(rng, 0.4, 0.8);
    return { x: x + between(rng, -14, 14), y, vx: between(rng, -130, 130), vy: -between(rng, 60, 200), gravity: 320, drag: 0.4, life: max, max, size: between(rng, 2, 4), grow: 0, color: pick(rng, ["#fde047", "#fff", "#34d399"]), shape: "streak", spin: 0 };
  });
}

const FIRE = [["#f43f5e", "#fecdd3"], ["#fde047", "#fff7cc"], ["#34d399", "#d1fae5"], ["#60a5fa", "#dbeafe"], ["#e879f9", "#fae8ff"]] as const;
export function firework(x: number, y: number, rng: Rng): Particle[] {
  const colors = pick(rng, FIRE);
  return make(44, (i) => {
    const a = (i / 44) * Math.PI * 2 + between(rng, -0.05, 0.05);
    const v = i % 3 === 0 ? between(rng, 40, 80) : between(rng, 110, 150);
    const max = between(rng, 0.7, 1.3);
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gravity: 60, drag: 0.18, life: max, max, size: between(rng, 1.8, 3), grow: 0, color: pick(rng, colors), shape: "streak", spin: 0 };
  });
}

/** Giấy màu rơi từ trên xuống, trải đều chiều ngang. */
export function confetti(width: number, rng: Rng): Particle[] {
  return make(40, () => {
    const max = between(rng, 2, 3.4);
    return { x: between(rng, 0, width), y: between(rng, -50, -5), vx: between(rng, -25, 25), vy: between(rng, 30, 80), gravity: 30, drag: 0.7, life: max, max, size: between(rng, 3, 5.5), grow: 0, color: pick(rng, FIRE)[0], shape: "paper", spin: between(rng, -7, 7) };
  });
}

/** Thêm hạt, bỏ hạt cũ nhất khi quá nhiều. */
export const addParticles = (all: readonly Particle[], more: readonly Particle[]) => [...all, ...more].slice(-MAX_PARTICLES);

/** Trôi thêm `dt` giây, bỏ hạt đã tắt. */
export function stepParticles(all: readonly Particle[], dt: number): Particle[] {
  const out: Particle[] = [];
  for (const p of all) {
    if (p.life <= dt) continue;
    const k = p.drag ** dt;
    out.push({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vx: p.vx * k, vy: p.vy * k + p.gravity * dt, size: p.size + p.grow * dt, life: p.life - dt });
  }
  return out;
}
