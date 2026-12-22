import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/content/schema";
import { seeded } from "@/lib/random";
import { answerCard, gradeOf, masteryOf, newCard, Rating, retrievability, State } from "./card";
import { chooseKind } from "./kinds";
import { hardWords, masteryCounts, planDay, reviewPriority } from "./plan";
import { advance, startSession } from "./session";

const DAY = 86_400_000;
const T0 = new Date(2026, 11, 22, 9).getTime();

function w(id: string, stage = 1, freq = 2): Word {
  return { id, word: id, pos: "n", ipa: "/x/", vi: id, topic: "t", stage, freq, example: `The ${id} is here now.` };
}

describe("thẻ FSRS", () => {
  it("đúng liên tiếp thì khoảng ôn dài dần, sai thì học lại", () => {
    let c = newCard("a", T0);
    expect(masteryOf(c)).toBe("new");
    let now = T0;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      c = answerCard(c, { kind: "meaning", correct: true, now });
      intervals.push(c.due - now);
      now = c.due;
    }
    expect(intervals[3]).toBeGreaterThan(intervals[1]);
    expect(c.right).toBe(4);
    expect(c.kinds.meaning).toEqual({ right: 4, wrong: 0 });
    const lapsed = answerCard(c, { kind: "cloze", correct: false, now });
    expect(lapsed.state).toBe(State.Relearning);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.due - now).toBeLessThan(DAY);
    expect(masteryOf(lapsed)).toBe("learning");
  });

  it("tỉ lệ nhớ mục tiêu cao hơn thì hẹn ôn sớm hơn", () => {
    const run = (retention: number) => {
      let c = newCard("a", T0);
      let now = T0;
      for (let i = 0; i < 4; i++) {
        c = answerCard(c, { kind: "meaning", correct: true, now, retention });
        now = c.due;
      }
      return c.scheduled_days;
    };
    expect(run(0.95)).toBeLessThan(run(0.8));
  });

  it("quy câu trả lời ra mức đánh giá", () => {
    expect(gradeOf(false)).toBe(Rating.Again);
    expect(gradeOf(true, 20_000)).toBe(Rating.Hard);
    expect(gradeOf(true, 3_000)).toBe(Rating.Good);
  });

  it("độ nhớ giảm dần theo thời gian", () => {
    let c = answerCard(newCard("a", T0), { kind: "meaning", correct: true, now: T0 });
    c = answerCard(c, { kind: "meaning", correct: true, now: c.due });
    expect(retrievability(c, c.due + DAY)).toBeGreaterThan(retrievability(c, c.due + 30 * DAY));
    expect(retrievability(newCard("b", T0), T0)).toBe(0);
  });
});

describe("chọn kiểu câu", () => {
  it("từ mới hỏi nghĩa trước, kiểu chưa đúng được ưu tiên", () => {
    expect(chooseKind(undefined, ["meaning", "reverse", "cloze", "listen"])).toBe("meaning");
    const c = { ...newCard("a", T0), state: State.Learning, kinds: { meaning: { right: 1, wrong: 0 } } };
    expect(chooseKind(c, ["meaning", "reverse", "cloze"])).toBe("reverse");
    expect(chooseKind(c, ["meaning", "listen", "reverse"])).toBe("listen");
  });
  it("chỉ chọn trong các kiểu sinh được", () => {
    const strong = { ...newCard("a", T0), state: State.Review, stability: 40, kinds: { cloze: { right: 3, wrong: 0 }, reverse: { right: 2, wrong: 0 } } };
    const rng = seeded(1);
    for (let i = 0; i < 20; i++) expect(["cloze", "reverse"]).toContain(chooseKind(strong, ["meaning", "reverse", "cloze"], rng));
  });
});

describe("lập kế hoạch ngày", () => {
  const words = [w("a", 1, 1), w("b", 2, 3), w("c", 1, 3), w("d", 3), w("e", 1)];
  it("giới hạn từ mới mỗi ngày, chặng hiện tại trước, hay gặp trước", () => {
    const p = planDay({ cards: [], words, now: T0, newPerDay: 3 });
    expect(p.fresh).toEqual(["c", "e", "a"]);
    const p2 = planDay({ cards: [], words, now: T0, newPerDay: 2, stage: 2 });
    expect(p2.fresh).toEqual(["b", "d"]);
  });
  it("từ đã học hôm nay trừ vào giới hạn; thẻ đến hạn xếp theo ưu tiên", () => {
    const learnedToday = answerCard(newCard("a", T0 - 1000), { kind: "meaning", correct: true, now: T0 - 1000 });
    const old = (id: string, wrong: number) => ({ ...answerCard(newCard(id, T0 - 30 * DAY), { kind: "meaning", correct: true, now: T0 - 30 * DAY }), wrong, right: 3 });
    const cards = [learnedToday, old("b", 0), old("c", 5)];
    const p = planDay({ cards, words, now: T0, newPerDay: 2 });
    expect(p.newLeft).toBe(1);
    expect(p.fresh).toHaveLength(1);
    expect(p.review.slice(0, 2)).toEqual(["c", "b"]);
    expect(reviewPriority(cards[2], T0)).toBeGreaterThan(reviewPriority(cards[1], T0));
  });
  it("thống kê mức thuộc và sổ từ khó", () => {
    const hard = { ...answerCard(newCard("a", T0), { kind: "meaning", correct: false, now: T0 }), wrong: 3, right: 1 };
    const easy = { ...answerCard(newCard("b", T0), { kind: "meaning", correct: true, now: T0 }), wrong: 1, right: 9 };
    expect(hardWords([hard, easy]).map((c) => c.wordId)).toEqual(["a"]);
    const counts = masteryCounts([hard, easy], words);
    expect(counts.new).toBe(3);
    expect(counts.learning).toBe(2);
  });
});

describe("phiên học", () => {
  it("xen kẽ ôn và từ mới, từ mới có thẻ giới thiệu", () => {
    const s = startSession(["r1", "r2", "r3"], ["n1"]);
    expect(s.map((x) => `${x.type}:${x.wordId}`)).toEqual(["ask:r1", "ask:r2", "intro:n1", "ask:n1", "ask:r3"]);
  });
  it("sai thì hỏi lại sau vài câu, tối đa 2 lần", () => {
    let q = startSession(["a", "b", "c", "d", "e"], []);
    q = advance(q, false);
    expect(q.map((x) => x.wordId)).toEqual(["b", "c", "d", "a", "e"]);
    let last = [{ type: "ask" as const, wordId: "x", retry: 2 }];
    expect(advance(last, false)).toEqual([]);
    last = [{ type: "ask" as const, wordId: "x", retry: 0 }];
    expect(advance(last, false)).toEqual([{ type: "ask", wordId: "x", retry: 1 }]);
  });
});
