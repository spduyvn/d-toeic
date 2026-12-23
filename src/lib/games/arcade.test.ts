import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/content/schema";
import { seeded } from "@/lib/random";
import { WORDS } from "@/lib/vocab/data";
import { choose, fallMs, MAX_DROPS, release, SLIP, spawnMs, startFall, stepFall, tapTile, targetOf, typeFall, typedText, type FallState } from "./falling";
import { conflicts } from "./match";
import { canSpell } from "./spell";
import { FULL_LIFE, hit, limitMs, LIVES, survivalOptions } from "./survival";

const W = (word: string): Word => ({ ...WORDS[0], id: word, word, vi: `nghĩa ${word}`, syn: undefined });
const type = (s: FallState, text: string) => [...text].reduce(typeFall, s);

describe("Sinh tồn", () => {
  it("thời gian ngắn dần rồi dừng ở mức tối thiểu", () => {
    expect(limitMs(0)).toBe(8000);
    for (let n = 0; n < 60; n += 1) expect(limitMs(n + 1)).toBeLessThanOrEqual(limitMs(n));
    expect(limitMs(500)).toBe(2500);
  });
  it("sai mất mạng và mất chuỗi, đúng 10 câu liền thêm mạng nhưng không quá 3", () => {
    let l = hit(FULL_LIFE, false);
    expect(l).toEqual({ lives: 2, streak: 0 });
    for (let i = 0; i < 9; i += 1) l = hit(l, true);
    expect(l.lives).toBe(2);
    l = hit(l, true);
    expect(l.lives).toBe(3);
    for (let i = 0; i < 10; i += 1) l = hit(l, true);
    expect(l.lives).toBe(LIVES);
    expect(hit({ lives: 0, streak: 0 }, false).lives).toBe(0);
  });
  it("bốn lựa chọn khác nhau, có đáp án, không gần nghĩa", () => {
    const deck = WORDS.slice(200, 240);
    deck.forEach((w, i) => {
      const o = survivalOptions(w, deck, seeded(i));
      expect(o).toHaveLength(4);
      expect(o).toContain(w);
      o.forEach((a, x) => o.slice(x + 1).forEach((b) => expect(conflicts(a, b)).toBe(false)));
    });
  });
});

describe("Chữ rơi", () => {
  const words = ["contract", "consult", "invoice", "retire"].map(W);
  const rng = seeded(1);
  const fill = (n: number) => {
    let s = startFall(words);
    while (s.drops.length < n) s = stepFall(s, 1000, words, rng);
    return s;
  };
  it("có từ ngay từ đầu, gõ xong thì mất và tính điểm", () => {
    let s = stepFall(startFall(words), 16, words, rng);
    expect(s.drops).toHaveLength(1);
    s = type(s, "Contract");
    expect(s).toMatchObject({ drops: [], cleared: 1, streak: 1, active: null, last: { ok: true } });
    expect(stepFall(s, 16, words, rng).drops).toHaveLength(1);
  });
  it("gõ sai thì tụt xuống, không mất phần đã gõ", () => {
    const s = type(fill(1), "co");
    const before = s.drops[0].y;
    const bad = typeFall(s, "z");
    expect(bad.drops[0].y).toBeCloseTo(before + SLIP);
    expect(typedText(bad.drops[0])).toBe("co");
    expect(bad.lives).toBe(3);
  });
  it("hai từ cùng phần đầu: gõ lệch thì chuyển sang từ kia, không bị phạt", () => {
    const s = type(fill(2), "cons");
    expect(targetOf(s)!.word.word).toBe("consult");
    expect(typedText(targetOf(s)!)).toBe("cons");
    expect(typedText(s.drops.find((d) => d.word.word === "contract")!)).toBe("");
    expect(type(s, "ult").cleared).toBe(1);
  });
  it("chọn từ khác và bỏ phần gõ dở", () => {
    const s = choose(fill(3), 2);
    expect(targetOf(s)!.word.word).toBe("invoice");
    expect(release(type(s, "inv"))).toMatchObject({ active: null });
    expect(choose(s, 99)).toBe(s);
  });
  it("bấm chữ rời: đúng thì tiến, sai thì tụt, chữ đã dùng thì bỏ qua", () => {
    let s = fill(1);
    const d = s.drops[0];
    s = tapTile(s, d.tiles.indexOf("c"));
    expect(typedText(s.drops[0])).toBe("c");
    expect(tapTile(s, d.tiles.indexOf("c"))).toBe(s);
    expect(tapTile(s, d.tiles.indexOf("r")).drops[0].y).toBeGreaterThan(s.drops[0].y);
    expect(tapTile(s, 99)).toBe(s);
  });
  it("chạm đáy mất mạng, hết ba mạng thì dừng; mỗi từ sai ghi một lần", () => {
    let s = startFall(words);
    for (let i = 0; i < 4000 && s.lives > 0; i += 1) s = stepFall(s, 50, words, rng);
    expect(s.lives).toBe(0);
    expect(new Set(s.missed.map((w) => w.id)).size).toBe(s.missed.length);
    expect(stepFall(s, 50, words, rng)).toBe(s);
    expect(typeFall(s, "c")).toBe(s);
  });
  it("chơi lâu với từ thật: không quá số từ cho phép, không hai từ gần nghĩa cùng lúc, càng lâu càng nhanh", () => {
    const deck = WORDS.filter(canSpell).slice(0, 40);
    let s = startFall(deck);
    for (let i = 0; i < 3000; i += 1) {
      s = stepFall(s, 100, deck, rng);
      expect(s.drops.length).toBeLessThanOrEqual(MAX_DROPS);
      s.drops.forEach((a, x) => s.drops.slice(x + 1).forEach((b) => expect(conflicts(a.word, b.word)).toBe(false)));
      const low = targetOf(s);
      if (low && low.y > 0.6) s = type(s, low.letters);
    }
    expect(s.cleared).toBeGreaterThan(40);
    expect(fallMs(50, 4)).toBeLessThan(fallMs(0, 4));
    expect(spawnMs(500)).toBe(2800);
  });
});
