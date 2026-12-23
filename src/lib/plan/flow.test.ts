import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/content/schema";
import { dayKey } from "@/lib/date";
import { State, type StoredCard } from "@/lib/srs/card";
import { daysUntil, examPlan, newWordLimit, shouldMockExam, stageOfScore } from "./exam-date";
import { firstStep, nextStep, withFlow, type Step, type StepId } from "./flow";
import { dailyTasks, type AnswerLike } from "./progress";

const NOW = new Date(2026, 11, 23, 20).getTime();
const DAY = 86_400_000;
const steps = (done: Partial<Record<StepId, boolean>>, ids: StepId[] = ["mistakes", "vocab", "grammar", "listening", "reading"]): Step[] =>
  ids.map((id) => ({ id, name: id, text: "", href: "/", minutes: 5, done: !!done[id] }));

describe("mạch Học hôm nay", () => {
  it("bắt đầu ở việc đầu tiên chưa xong, xong thì sang việc sau", () => {
    expect(firstStep(steps({ mistakes: true }))?.id).toBe("vocab");
    expect(nextStep(steps({ mistakes: true, vocab: true, grammar: true }), "grammar")?.id).toBe("listening");
  });
  it("chưa đủ câu thì làm thêm một lượt cùng kỹ năng", () => {
    expect(nextStep(steps({ mistakes: true, vocab: true }), "grammar")?.id).toBe("grammar");
  });
  it("thẻ từ đến hạn lại không giữ chân, chỉ hỏi lại một lần ở cuối rồi hết", () => {
    expect(nextStep(steps({ mistakes: true }), "vocab")?.id).toBe("grammar");
    const rest = steps({ mistakes: true, grammar: true, listening: true, reading: true });
    expect(nextStep(rest, "reading")?.id).toBe("vocab");
    expect(nextStep(rest, "vocab")).toBeUndefined();
  });
  it("việc không nằm trong kế hoạch thì sang việc chưa xong đầu tiên", () => {
    expect(nextStep(steps({}, ["vocab", "grammar"]), "reading")?.id).toBe("vocab");
  });
  it("gắn dấu vào đường dẫn có và không có tham số", () => {
    expect([withFlow("/so-loi/on/"), withFlow("/doc/luyen/?loai=don")]).toEqual(["/so-loi/on/?hom-nay=1", "/doc/luyen/?loai=don&hom-nay=1"]);
  });
});

describe("danh sách việc giữ nguyên trong ngày", () => {
  const rows = (source: string, n: number, back: number): AnswerLike[] =>
    Array.from({ length: n }, (_, i) => ({ at: NOW - back * DAY - i * 1000, day: dayKey(new Date(NOW - back * DAY - i * 1000)), source, itemId: `${source}-${i}`, correct: true }));
  const old = [...rows("part5", 3, 1), ...rows("part7", 3, 2), ...rows("part2", 3, 5)];
  const skills = (review: number, answers: AnswerLike[]) => dailyTasks({ minutes: 15, vocabReview: review, vocabNew: 0, answers, now: NOW }).map((t) => t.skill);
  it("làm xong việc nào cũng không mọc thêm việc khác", () => {
    expect(skills(24, old)).toEqual(["vocab", "listening"]);
    const words = [...old, ...rows("vocab", 24, 0)];
    expect(skills(0, words)).toEqual(["vocab", "listening"]);
    const all = dailyTasks({ minutes: 15, vocabReview: 0, vocabNew: 0, answers: [...words, ...rows("part2", 6, 0)], now: NOW });
    expect(all.map((t) => [t.skill, t.done])).toEqual([["vocab", true], ["listening", true]]);
  });
});

describe("ngày thi", () => {
  const words = [1, 2, 3, 4].flatMap((stage) => Array.from({ length: 100 }, (_, i) => ({ id: `w${stage}-${i}`, stage }) as Word));
  const s = { examDate: "", targetScore: 650, dailyMinutes: 30, newPerDay: 10, stage: 1 };
  const on = (days: number) => dayKey(new Date(2026, 11, 23 + days));
  const learned = (n: number, at: number) => Array.from({ length: n }, (_, i) => ({ wordId: `w1-${i}`, state: State.Review, addedAt: at }) as StoredCard);

  it("đếm theo ngày lịch", () => {
    expect([daysUntil("", NOW), daysUntil(on(0), NOW), daysUntil(on(1), NOW), daysUntil(on(-2), NOW)]).toEqual([null, 0, 1, -2]);
    expect([250, 400, 550, 650].map(stageOfScore)).toEqual([1, 2, 3, 4]);
  });
  it("chưa đặt hoặc đã qua thì dùng số trong Cài đặt", () => {
    expect(newWordLimit(s, words, [], NOW)).toBe(10);
    expect(newWordLimit({ ...s, examDate: on(-1) }, words, [], NOW)).toBe(10);
  });
  it("chia đều số từ còn lại cho các ngày trước tuần cuối", () => {
    expect(examPlan({ ...s, examDate: on(47) }, words, [], NOW)).toEqual({ days: 47, wordsLeft: 400, perDay: 10, reach: 400, minutesNeeded: null });
    expect(examPlan({ ...s, examDate: on(47), targetScore: 400 }, words, [], NOW)?.wordsLeft).toBe(200);
    expect(newWordLimit({ ...s, examDate: on(300) }, words, [], NOW)).toBe(5);
  });
  it("không kịp thì giới hạn theo giờ học và báo số phút cần", () => {
    expect(examPlan({ ...s, examDate: on(27) }, words, [], NOW)).toMatchObject({ perDay: 16, reach: 320, minutesNeeded: 40 });
    expect(examPlan({ ...s, examDate: on(12) }, words, [], NOW)).toMatchObject({ perDay: 16, reach: 80, minutesNeeded: null });
  });
  it("tuần cuối không học từ mới", () => {
    expect(newWordLimit({ ...s, examDate: on(7) }, words, [], NOW)).toBe(0);
    expect(newWordLimit({ ...s, examDate: on(8) }, words, [], NOW)).toBe(16);
  });
  it("số từ của hôm nay không đổi khi đang học dở", () => {
    const e = { ...s, examDate: on(47) };
    expect(newWordLimit(e, words, learned(9, NOW - 60_000), NOW)).toBe(newWordLimit(e, words, [], NOW));
    expect(examPlan(e, words, learned(80, NOW - 3 * DAY), NOW)?.perDay).toBe(8);
  });
  it("nhắc thi thử mỗi tuần trong 4 tuần cuối", () => {
    expect([shouldMockExam(29, undefined, NOW), shouldMockExam(28, undefined, NOW), shouldMockExam(1, undefined, NOW)]).toEqual([false, true, false]);
    expect([shouldMockExam(20, NOW - 6 * DAY, NOW), shouldMockExam(20, NOW - 7 * DAY, NOW)]).toEqual([false, true]);
  });
});
