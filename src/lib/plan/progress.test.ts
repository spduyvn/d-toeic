import { describe, expect, it } from "vitest";
import { dayKey } from "@/lib/date";
import { TOPICS } from "@/lib/grammar/data";
import { WORDS } from "@/lib/vocab/data";
import { badges, dailyTasks, goalsAverage, neglectedSkills, predictScore, readyForStageTest, splitBadges, stageGoals, studyCalendar, todayFocus, weakestGoal, type AnswerLike } from "./progress";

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
  it("câu sai đến hạn được ôn trước việc khác", () => {
    expect(todayFocus({ placed: true, hasAnswers: true, tasks: [open], ready: true, mistakes: 3 })).toEqual({ kind: "mistakes" });
    expect(todayFocus({ placed: true, hasAnswers: true, tasks: [open], ready: true, mistakes: 0 })).toEqual({ kind: "task", task: open });
  });
  it("xong hết việc: kiểm tra cuối chặng khi đủ mục tiêu", () => {
    expect(todayFocus({ placed: true, hasAnswers: true, tasks: [done], ready: true })).toEqual({ kind: "stage-test" });
    expect(todayFocus({ placed: true, hasAnswers: true, tasks: [done], ready: false })).toEqual({ kind: "done" });
  });
});

describe("trang Tiến độ", () => {
  it("trung bình mục tiêu và mục tiêu còn xa nhất", () => {
    const g = [{ skill: "vocab", value: 0.5, detail: "" }, { skill: "grammar", value: 0.1, detail: "" }, { skill: "listening", value: 0.1, detail: "" }] as const;
    expect(goalsAverage([...g])).toBeCloseTo(0.7 / 3);
    expect(weakestGoal([...g])?.skill).toBe("grammar");
    expect(goalsAverage([])).toBe(0);
    expect(weakestGoal([])).toBeUndefined();
  });

  it("chia huy hiệu: đã đạt, gần đạt nhất, còn lại, không thiếu không trùng", () => {
    const all = badges({ streak: 6, knownWords: 100, placementDone: true, stagesPassed: [], examTotals: [], solidTopics: 0 });
    const s = splitBadges(all);
    expect(s.earned.map((b) => b.id)).toEqual(["xep-lop", "chuoi-3", "tu-100"]);
    expect(s.next.map((b) => b.id)).toEqual(["chuoi-7", "tu-300", "chuoi-30"]);
    expect(new Set([...s.earned, ...s.next, ...s.rest]).size).toBe(all.length);
  });

  it("lịch học: tuần từ thứ Hai, hôm nay ở dòng cuối, đúng mức từng ngày", () => {
    // 23/12/2026 là thứ Tư; tuần đầu của lịch 5 tuần bắt đầu 23/11
    const now = new Date(2026, 11, 23, 23, 50).getTime();
    const answers = [...Array(3).fill({ day: "2026-12-22" }), { day: "2026-12-21" }];
    const cal = studyCalendar({ answers, activeDays: ["2026-11-30"], goal: 3, now });
    expect(cal).toHaveLength(5);
    expect(cal[0][0].day).toBe("2026-11-23");
    expect(cal[4].map((d) => d.level)).toEqual(["some", "goal", "none", "future", "future", "future", "future"]);
    expect(cal[4][2].day).toBe("2026-12-23");
    expect(cal[1][0].level).toBe("some"); // có hoạt động nhưng không có câu nào
    // Chủ nhật là ngày cuối tuần, không phải đầu tuần sau
    expect(studyCalendar({ answers: [], activeDays: [], goal: 3, now: new Date(2026, 11, 27, 8).getTime() })[4][6].day).toBe("2026-12-27");
  });
});
