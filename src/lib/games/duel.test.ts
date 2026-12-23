import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { exportBackup, importBackup } from "@/db/backup";
import { finishDuel, loadDuel } from "@/db/game-repo";
import { ToeicDB } from "@/db/schema";
import { seeded } from "@/lib/random";
import { WORDS } from "@/lib/vocab/data";
import { DUEL_MS, ghostScore, isDuelGame, makeRival, NEW_DUEL, NO_TALLY, RANKS, scoreAt, settleDuel, tally, targetFor, type DuelState, type Mark } from "./duel";
import { conflicts } from "./match";
import { askTrueFalse } from "./true-false";

const run = (score: number): Mark[] => [{ t: 1000, score }];
const vs = (s: DuelState, mine: number, theirs: number, versus: "may" | "bong" = "may") => settleDuel(s, { game: "dung-sai", versus, marks: run(mine), rival: run(theirs) });

describe("tính điểm", () => {
  it("thưởng từ câu đúng thứ ba liên tiếp, sai thì mất chuỗi và trừ nặng hơn", () => {
    const seq = (s: string) => [...s].reduce((t, c) => tally(t, c === "1"), NO_TALLY);
    expect(seq("11").score).toBe(20);
    expect(seq("111").score).toBe(35);
    expect(seq("1110").score).toBe(20);
    expect(seq("11101")).toEqual({ score: 30, streak: 1, right: 4, wrong: 1 });
    expect(seq("0").score).toBe(0);
  });
  it("trả lời chậm mà đúng hơn đoán bừa thật nhanh", () => {
    const rng = seeded(5);
    let sum = 0;
    for (let g = 0; g < 200; g += 1) {
      let t = NO_TALLY;
      for (let i = 0; i < 60; i += 1) t = tally(t, rng() < 0.5);
      sum += t.score;
    }
    let slow = NO_TALLY;
    for (let i = 0; i < 12; i += 1) slow = tally(slow, true);
    expect(slow.score).toBeGreaterThan(sum / 200);
  });
});

describe("máy", () => {
  it("diễn biến tăng dần theo thời gian, xong trong 60 giây, đạt điểm nhắm", () => {
    for (let i = 0; i < 100; i += 1) {
      const m = makeRival(150, 0.8, seeded(i));
      m.slice(1).forEach((x, j) => expect(x.t).toBeGreaterThan(m[j].t));
      expect(m[0].t).toBeGreaterThan(0);
      expect(m.at(-1)!.t).toBeLessThanOrEqual(DUEL_MS);
      expect(ghostScore(m)).toBeGreaterThanOrEqual(150);
      expect(ghostScore(m)).toBeLessThan(165);
      expect(scoreAt(m, 0)).toBe(0);
      expect(scoreAt(m, DUEL_MS)).toBe(ghostScore(m));
    }
  });
  it("người chơi đều tay thắng khoảng 55-85% ở ba hạng đầu, hạng cao khó hơn", () => {
    const rate = (rank: number) => {
      const rng = seeded(rank + 1);
      let wins = 0;
      for (let i = 0; i < 4000; i += 1) {
        // Điểm mỗi ván dao động quanh 200, lệch chuẩn khoảng 15%
        const me = 200 * (1 + 0.15 * 1.73 * (rng() + rng() + rng() + rng() - 2));
        const target = targetFor({ ...NEW_DUEL, rank, recent: { "dung-sai": [200, 200, 200] } }, "dung-sai", rng);
        if (me > ghostScore(makeRival(target, RANKS[rank].accuracy, rng))) wins += 1;
      }
      return wins / 4000;
    };
    const r = RANKS.map((_, i) => rate(i));
    for (const x of r.slice(0, 3)) {
      expect(x).toBeGreaterThan(0.55);
      expect(x).toBeLessThan(0.85);
    }
    expect(r[4]).toBeGreaterThan(0.25);
    r.slice(1).forEach((x, i) => expect(x).toBeLessThan(r[i]));
  });
});

describe("hạng và bóng", () => {
  it("thắng ba trận lên hạng, thua ba trận liền xuống hạng, hòa không đổi", () => {
    let s = vs(vs(NEW_DUEL, 9, 1).state, 9, 1).state;
    expect(s).toMatchObject({ rank: 0, stars: 2 });
    s = vs(s, 5, 5).state;
    expect(s.stars).toBe(2);
    const up = vs(vs(s, 1, 9).state, 9, 1);
    expect(up).toMatchObject({ move: "up", result: "win", state: { rank: 1, stars: 0, losses: 0 } });
    s = vs(vs(up.state, 1, 9).state, 1, 9).state;
    expect(s).toMatchObject({ rank: 1, losses: 2 });
    expect(vs(s, 1, 9)).toMatchObject({ move: "down", state: { rank: 0, losses: 0 } });
  });
  it("không rơi dưới Đồng, không vượt Kim cương", () => {
    expect(vs({ ...NEW_DUEL, losses: 2 }, 1, 9)).toMatchObject({ move: null, state: { rank: 0, losses: 0 } });
    expect(vs({ ...NEW_DUEL, rank: 4, stars: 3 }, 9, 1)).toMatchObject({ move: null, state: { rank: 4, stars: 3 } });
  });
  it("đấu bóng không đổi hạng; ván tốt hơn thành bóng mới; chỉ giữ năm điểm gần nhất", () => {
    let s = vs(NEW_DUEL, 50, 10, "bong").state;
    expect(s).toMatchObject({ rank: 0, stars: 0, ghosts: { "dung-sai": run(50) } });
    expect(vs(s, 40, 50, "bong")).toMatchObject({ result: "lose", newGhost: false });
    for (let i = 1; i <= 6; i += 1) s = vs(s, i, 10).state;
    expect(s.recent["dung-sai"]).toEqual([2, 3, 4, 5, 6]);
  });
  it("ván đầu chưa có bóng thì không có thắng thua; không trả lời câu nào thì không tính điểm gần đây", () => {
    const first = settleDuel(NEW_DUEL, { game: "ghep-cap", versus: "bong", marks: run(30), rival: null });
    expect(first.result).toBeUndefined();
    expect(first.newGhost).toBe(true);
    expect(settleDuel(NEW_DUEL, { game: "ghep-cap", versus: "may", marks: [], rival: run(5) })).toMatchObject({ result: "lose", newGhost: false, state: { recent: {}, ghosts: {} } });
  });
  it("mã game lạ bị từ chối", () => {
    expect(isDuelGame("dung-sai")).toBe(true);
    expect(isDuelGame("toString")).toBe(false);
  });
  it("lưu và sao lưu được", async () => {
    const [a, b] = [new ToeicDB("duel-1"), new ToeicDB("duel-2")];
    expect(await loadDuel(a)).toEqual(NEW_DUEL);
    await finishDuel(a, { game: "dung-sai", versus: "may", marks: run(90), rival: run(10) });
    await importBackup(b, await exportBackup(a));
    expect(await loadDuel(b)).toMatchObject({ stars: 1, recent: { "dung-sai": [90] }, ghosts: { "dung-sai": run(90) } });
    await Promise.all([a.delete(), b.delete()]);
  });
});

describe("Đúng hay sai", () => {
  it("khoảng một nửa đúng; nghĩa sai không gần nghĩa với từ đang hỏi", () => {
    const rng = seeded(9);
    const deck = WORDS.slice(100, 140);
    let yes = 0;
    for (let i = 0; i < 1000; i += 1) {
      const w = deck[i % deck.length];
      const q = askTrueFalse(w, deck, rng);
      if (q.truth) yes += 1;
      expect(q.shown === w.vi).toBe(q.truth);
      if (!q.truth) expect(conflicts(w, deck.find((x) => x.vi === q.shown)!)).toBe(false);
    }
    expect(yes).toBeGreaterThan(430);
    expect(yes).toBeLessThan(570);
  });
});
