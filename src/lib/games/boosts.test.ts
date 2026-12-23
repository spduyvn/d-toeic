import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/content/schema";
import { seeded } from "@/lib/random";
import { WORDS } from "@/lib/vocab/data";
import { boostAt, BOOST_MS, boostRival, chaseHit, chaseLimit, hintOut, multAt, nextChase, planDuel, shieldAt, SWING, type ChaseBoost, type TimedBoost } from "./boosts";
import { DUEL_MS, NO_TALLY, scoreAt, tally } from "./duel";
import { startFall, stepFall, surprise, targetOf, type FallState } from "./falling";
import { FULL_LIFE, limitMs } from "./survival";

describe("Bất ngờ khi đấu", () => {
  it("năm lần, không chồng nhau, đều hết tác dụng trước khi hết giờ", () => {
    for (let i = 0; i < 100; i += 1) {
      for (const rival of [true, false]) {
        const plan = planDuel(rival, seeded(i));
        expect(plan).toHaveLength(5);
        plan.slice(1).forEach((b, k) => expect(b.at - plan[k].at).toBeGreaterThanOrEqual(BOOST_MS));
        expect(plan[4].at + BOOST_MS).toBeLessThanOrEqual(DUEL_MS);
        if (!rival) expect(plan.some((b) => b.kind === "trap" || b.kind === "rivalUp")).toBe(false);
      }
    }
  });
  it("hệ số điểm chỉ có tác dụng trong 7 giây", () => {
    const plan: TimedBoost[] = [{ at: 1000, kind: "x2" }, { at: 20_000, kind: "half" }];
    expect([999, 1000, 7999, 8000, 20_000].map((t) => multAt(plan, t))).toEqual([1, 2, 2, 1, 0.5]);
    expect(boostAt(plan, 0)).toBeNull();
    expect(tally(NO_TALLY, true, { mult: 2, shield: false }).score).toBe(20);
    expect(tally(NO_TALLY, true, { mult: 0.5, shield: false }).score).toBe(5);
  });
  it("khiên giữ điểm và chuỗi, dùng một lần", () => {
    const plan: TimedBoost[] = [{ at: 1000, kind: "shield" }];
    expect(shieldAt(plan, 500, -1)).toBe(false);
    expect(shieldAt(plan, 1500, -1)).toBe(true);
    expect(shieldAt(plan, 1700, 1500)).toBe(false);
    const t = { score: 50, streak: 4, right: 4, wrong: 0 };
    expect(tally(t, false, { mult: 1, shield: true })).toEqual({ ...t, wrong: 1 });
  });
  it("điểm đối thủ bị trừ hoặc cộng từ lúc đó trở đi, không âm", () => {
    const marks = [{ t: 1000, score: 10 }, { t: 5000, score: 20 }, { t: 9000, score: 30 }];
    const trap = boostRival(marks, [{ at: 6000, kind: "trap" }]);
    expect([5000, 6000, 9000].map((t) => scoreAt(trap, t))).toEqual([20, 20 - SWING, 30 - SWING]);
    expect(scoreAt(boostRival(marks, [{ at: 2000, kind: "trap" }]), 2000)).toBe(0);
    expect(scoreAt(boostRival(marks, [{ at: 6000, kind: "rivalUp" }, { at: 7000, kind: "x2" }]), 9000)).toBe(30 + SWING);
    trap.slice(1).forEach((m, i) => expect(m.t).toBeGreaterThanOrEqual(trap[i].t));
  });
});

describe("Bất ngờ khi chạy trốn", () => {
  it("cách 3 đến 5 câu và không lặp loại", () => {
    const rng = seeded(3);
    let last: ChaseBoost | null = null;
    let at = 0;
    for (let i = 0; i < 200; i += 1) {
      const s = nextChase(at, last, rng);
      expect(s.at - at).toBeGreaterThanOrEqual(3);
      expect(s.at - at).toBeLessThanOrEqual(5);
      expect(s.kind).not.toBe(last);
      ({ at, kind: last } = s);
    }
  });
  it("đổi thời gian, giáp giữ mạng, bớt hai đáp án sai", () => {
    expect(chaseLimit(5000, "bone")).toBe(8000);
    expect(chaseLimit(limitMs(500), "turbo")).toBe(2000);
    expect(chaseHit({ lives: 1, streak: 5 }, false, "armor")).toEqual({ lives: 1, streak: 0 });
    expect(chaseHit(FULL_LIFE, false, "fog").lives).toBe(FULL_LIFE.lives - 1);
    const out = hintOut(["a", "b", "c", "d"].map((id) => ({ id })), "c", seeded(1));
    expect(out).toHaveLength(2);
    expect(out).not.toContain("c");
  });
});

describe("Bất ngờ ở kho hàng", () => {
  const words: Word[] = WORDS.filter((w) => /^[a-z]{6,8}$/.test(w.word)).slice(0, 30);
  const run = (s: FallState, ms: number, rng: () => number) => {
    let x = s;
    for (let t = 0; t < ms; t += 50) x = stepFall(x, 50, words, rng);
    return x;
  };
  it("ra lần đầu sau 12 giây", () => {
    const rng = seeded(5);
    const before = run(startFall(words), 11_900, rng);
    expect(before.boost).toBeNull();
    expect(run(before, 200, rng).boost?.n).toBe(1);
  });
  it("mỗi loại làm đúng việc của nó", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 120; i += 1) {
      const rng = seeded(i);
      const s = run(startFall(words), 8000, rng);
      const n = surprise(s, words, rng);
      const kind = n.boost!.kind;
      seen.add(kind);
      const y = (x: FallState) => x.drops[0].y;
      const step = (x: FallState) => y(stepFall({ ...x, wait: 9999 }, 100, words, rng)) - y(x);
      if (kind === "slow") expect(step(n)).toBeCloseTo(step(s) * 0.5);
      if (kind === "gust") expect(step(n)).toBeCloseTo(step(s) * 1.6);
      if (kind === "extra") expect(n.drops).toHaveLength(s.drops.length + 1);
      if (kind === "gift") {
        const [a, b] = [targetOf(s)!, targetOf(n)!];
        expect(b.used.map((k) => b.tiles[k]).join("")).toBe(b.letters.slice(0, a.used.length + 2));
        expect(new Set(b.used).size).toBe(b.used.length);
      }
      if (kind === "lift") n.drops.forEach((d, k) => { expect(d.y).toBeGreaterThanOrEqual(0); expect(d.y).toBeLessThanOrEqual(s.drops[k].y); });
      expect(surprise(n, words, rng).boost!.kind).not.toBe(kind);
    }
    expect([...seen].sort()).toEqual(["extra", "gift", "gust", "lift", "slow"]);
  });
});
