import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { addParticles, confetti, exhaust, firework, MAX_PARTICLES, mud, ring, smoke, splinters, stars, stepParticles } from "./particles";

describe("hạt hiệu ứng", () => {
  const rng = seeded(1);
  it("nitro mạnh hơn câu đúng thường, lửa phụt về phía sau", () => {
    const [small, big] = [exhaust(100, 50, 1, rng), exhaust(100, 50, 2, rng)];
    expect(big.length).toBeGreaterThan(small.length);
    expect([...small, ...big].every((p) => p.vx < 0)).toBe(true);
  });
  it("mọi hiệu ứng tự tắt hết trong 4 giây", () => {
    let all = [...exhaust(0, 0, 2, rng), ...smoke(0, 0, rng), ...ring(0, 0, rng), ...firework(0, 0, rng), ...confetti(300, rng), ...splinters(0, 0, rng), ...stars(0, 0, rng), ...mud(0, 0, rng)];
    for (let i = 0; i < 80; i += 1) all = stepParticles(all, 0.05);
    expect(all).toEqual([]);
  });
  it("số hạt có trần, giữ hạt mới", () => {
    let all = firework(0, 0, rng);
    for (let i = 0; i < 20; i += 1) all = addParticles(all, firework(i, 0, rng));
    expect(all).toHaveLength(MAX_PARTICLES);
    expect(all.at(-1)!.x).toBe(19);
  });
});
