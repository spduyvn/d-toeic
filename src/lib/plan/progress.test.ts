import { describe, expect, it } from "vitest";
import { dayKey } from "@/lib/date";
import { TOPICS } from "@/lib/grammar/data";
import { WORDS } from "@/lib/vocab/data";
import { badges, dailyTasks, neglectedSkills, predictScore, readyForStageTest, stageGoals, todayFocus, type AnswerLike } from "./progress";

const NOW = new Date(2026, 11, 22, 20).getTime();
const DAY = 86_400_000;
function rows(source: string, n: number, acc: number, daysBack = 0): AnswerLike[] {
  return Array.from({ length: n }, (_, i) => {
    const at = NOW - daysBack * DAY - (n - i) * 60_000;
    return { at, day: dayKey(new Date(at)), source, itemId: `${source}-${i}`, correct: i < Math.round(n * acc) };
  });
}

describe("mục tiêu chặng", () => {
  it("chưa học gì thì các mục tiêu gần 0, chưa nên kiểm tra", () => {
    const g = stageGoals(1, { words: WORDS, cards: [], topics: TOPICS, answers: [] });
    expect(g.map((x) => x.skill)).toEqual(["vocab", "grammar", "listening", "reading"]);
    expect(g.every((x) => x.value === 0)).toBe(true);
    expect(readyForStageTest(g)).toBe(false);
  });

  it("nghe đủ câu và đủ độ chính xác thì đạt mục tiêu nghe", () => {
    const g = stageGoals(1, { words: WORDS, cards: [], topics: TOPICS, answers: rows("part2", 30, 0.7) });
    expect(g.find((x) => x.skill === "listening")?.value).toBe(1);
    expect(g.find((x) => x.skill === "reading")?.value).toBe(0);
  });

  it("mỗi chặng xét chủ điểm của chính nó", () => {
    for (const stage of [1, 2, 3, 4]) {
      const g = stageGoals(stage, { words: WORDS, cards: [], topics: TOPICS, answers: [] });
      expect(g[1].detail).toBe(`0/${TOPICS.filter((t) => t.stage === stage).length} chủ điểm đã vững`);
    }
  });

  it("chặng chưa có chủ điểm riêng thì xét chủ điểm chặng thấp hơn", () => {
    const g = stageGoals(4, { words: WORDS, cards: [], topics: TOPICS.filter((t) => t.stage < 4), answers: [] });
    expect(g[1].detail).toMatch(/chặng 3/);
  });
});

describe("điểm dự đoán", () => {
  it("ưu tiên đề thi thử gần đây, rồi luyện tập, rồi xếp lớp", () => {
    const practice = [...rows("part2", 30, 0.5), ...rows("part5", 30, 0.5)];
    const exam = { at: NOW - 2 * DAY, listening: 300, reading: 250 };
    expect(predictScore({ answers: [], exams: [exam], stage: 2, now: NOW })).toMatchObject({ listening: 300, reading: 250, total: 550, basis: "exam" });
    const p = predictScore({ answers: practice, exams: [], stage: 4, now: NOW });
    expect(p.basis).toBe("practice");
    expect(p.listening).toBe(235);
    expect(predictScore({ answers: practice, exams: [], stage: 1, now: NOW }).listening).toBeLessThan(p.listening);
    expect(predictScore({ answers: [], exams: [{ ...exam, at: NOW - 40 * DAY }], stage: 2, placementScore: 400, now: NOW }).basis).toBe("placement");
    expect(predictScore({ answers: [], exams: [], stage: 3, now: NOW }).basis).toBe("none");
  });
});

describe("cảnh báo bỏ bê", () => {
  it("báo kỹ năng 3 ngày chưa luyện khi vẫn đang học", () => {
    const a = [...rows("vocab", 5, 1, 0), ...rows("part2", 5, 1, 4), ...rows("part5", 5, 1, 1), ...rows("vocab", 1, 1, 2)];
    const n = neglectedSkills(a, NOW);
    expect(n[0]).toEqual({ skill: "reading", days: null });
    expect(n.find((x) => x.skill === "listening")?.days).toBe(4);
    expect(n.some((x) => x.skill === "grammar")).toBe(false);
  });

  it("nghỉ học hẳn thì không cảnh báo", () => {
    expect(neglectedSkills(rows("vocab", 5, 1, 10), NOW)).toEqual([]);
  });
});

describe("kế hoạch ngày", () => {
  it("đủ giờ thì có cả bốn việc; ít giờ thì giữ kỹ năng lâu chưa luyện", () => {
    expect(dailyTasks({ minutes: 45, vocabReview: 20, vocabNew: 10, answers: [], now: NOW }).map((t) => t.skill)).toEqual(["vocab", "grammar", "listening", "reading"]);
    const short = dailyTasks({ minutes: 15, vocabReview: 20, vocabNew: 10, answers: [...rows("part5", 3, 1, 1), ...rows("part7", 3, 1, 2)], now: NOW });
    expect(short.map((t) => t.skill)).toEqual(["vocab", "listening"]);
    expect(short[0].minutes).toBe(8);
  });

  it("đánh dấu xong khi làm đủ câu trong ngày", () => {
    const t = dailyTasks({ minutes: 60, vocabReview: 0, vocabNew: 0, answers: rows("part2", 6, 1), now: NOW });
    expect(t.find((x) => x.skill === "vocab")?.done).toBe(true);
    expect(t.find((x) => x.skill === "listening")?.done).toBe(true);
    expect(t.find((x) => x.skill === "reading")?.done).toBe(false);
  });
});

describe("huy hiệu", () => {
  it("tính đạt và tiến độ", () => {
    const b = badges({ streak: 5, knownWords: 150, placementDone: true, stagesPassed: [1], examTotals: [480], solidTopics: 2 });
    const get = (id: string) => b.find((x) => x.id === id)!;
    expect(get("chuoi-3").earned).toBe(true);
    expect(get("chuoi-7").progress).toBeCloseTo(5 / 7);
    expect(get("chang-1").earned).toBe(true);
    expect(get("chang-2").earned).toBe(false);
    expect(get("diem-450").earned).toBe(true);
    expect(get("diem-550").earned).toBe(false);
  });
});

describe("việc nổi bật hôm nay", () => {
  const open = { skill: "grammar", minutes: 10, done: false } as const;
  const done = { skill: "vocab", minutes: 0, done: true } as const;
  it("người mới xếp lớp trước; đã học rồi thì đi thẳng vào việc chưa xong", () => {
    expect(todayFocus({ placed: false, hasAnswers: false, tasks: [open], ready: false })).toEqual({ kind: "placement" });
    expect(todayFocus({ placed: false, hasAnswers: true, tasks: [done, open], ready: true })).toEqual({ kind: "task", task: open });
  });
  it("xong hết việc: kiểm tra cuối chặng khi đủ mục tiêu", () => {
    expect(todayFocus({ placed: true, hasAnswers: true, tasks: [done], ready: true })).toEqual({ kind: "stage-test" });
    expect(todayFocus({ placed: true, hasAnswers: true, tasks: [done], ready: false })).toEqual({ kind: "done" });
  });
});
