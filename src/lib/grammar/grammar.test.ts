import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { choiceIssues, grammarIssues, part6BlankIssues } from "@/lib/content/grammar-checks";
import type { GrammarTopic, Part6Item } from "@/lib/content/schema";
import { seeded } from "@/lib/random";
import { GROUPS } from "@/lib/vocab/data";
import { blankId, getTopic, linkedItems, PART5, PART6, TOPICS, topicsOfItem } from "./data";
import { passageQuestions, pickPart5, pickPassage, reviewSuggestions, shuffleOptions, topicDrill, weakReview } from "./practice";
import { itemHistory, nextTopic, topicStats, topicStatus, weakTopics, type AnswerLike } from "./stats";

describe("dữ liệu ngữ pháp", () => {
  it("app nạp đủ mọi tệp trong content/grammar", () => {
    const files = readdirSync(join(process.cwd(), "content/grammar")).filter((f) => f.endsWith(".json"));
    expect(TOPICS.map((t) => `${t.id}.json`).sort()).toEqual(files.sort());
  });

  it("nội dung hợp lệ và mỗi chủ điểm có câu Part 5/6 gắn nhãn", () => {
    expect(grammarIssues(TOPICS, PART5, PART6, GROUPS, (t) => `grammar/${t.id}.json`)).toEqual([]);
    for (const t of TOPICS) {
      const l = linkedItems(t.id);
      expect(l.part5.length + l.part6.reduce((n, p) => n + p.blanks.length, 0)).toBeGreaterThanOrEqual(3);
    }
  });

  it("tra chủ điểm theo mã mục", () => {
    expect(topicsOfItem(TOPICS[0].exercises[0].id)).toEqual([TOPICS[0].id]);
    expect(topicsOfItem(PART5[0].id)).toEqual(PART5[0].topics);
    expect(topicsOfItem(blankId(PART6[0].id, 1))).toEqual(PART6[0].blanks[0].topics);
    expect(topicsOfItem("khong-co")).toEqual([]);
  });

  it("câu so ... that đã được sửa đáp án", () => {
    const soup = PART5.find((p) => p.q.startsWith("The soup was"))!;
    expect(soup.options[soup.answer]).toBe("so");
  });
});

describe("kiểm tra nội dung bắt được lỗi", () => {
  it("câu trắc nghiệm", () => {
    expect(choiceIssues({ q: "No blank here.", options: ["a", "b", "c", "d"], answer: 0, why: "giải thích đủ dài" })[0]).toMatch(/đúng một chỗ trống/);
    expect(choiceIssues({ q: "Two _____ and _____.", options: ["a", "b", "c", "d"], answer: 0, why: "giải thích đủ dài" })[0]).toMatch(/đang có 2/);
    expect(choiceIssues({ q: "It is _____.", options: ["a", "A", "c", "d"], answer: 0, why: "giải thích đủ dài" })).toContain("có phương án trùng nhau");
    expect(choiceIssues({ q: "_____ it rains, stay home.", options: ["if", "If", "When", "As"], answer: 1, why: "giải thích đủ dài" }).join()).toMatch(/viết hoa/);
  });

  it("chỗ trống Part 6 phải khớp số câu", () => {
    const p = { ...PART6[0], text: "A [1] B [3]" } as Part6Item;
    expect(part6BlankIssues(p)[0]).toMatch(/cần \[1, 2, 3, 4\]/);
  });

  it("nhãn chủ điểm sai và chủ điểm không có câu gắn nhãn", () => {
    const bad = [{ ...PART5[0], topics: ["khong-ton-tai"] }];
    const issues = grammarIssues(TOPICS, bad, [], GROUPS, (t: GrammarTopic) => t.id).map((i) => i.message);
    expect(issues.some((m) => m.includes('"khong-ton-tai" không tồn tại'))).toBe(true);
    expect(issues.some((m) => m.includes("câu Part 5/6 gắn chủ điểm này"))).toBe(true);
  });
});

describe("sinh câu luyện", () => {
  it("xáo phương án nhưng giữ đúng đáp án", () => {
    const rng = seeded(1);
    for (let i = 0; i < 50; i += 1) {
      const r = shuffleOptions(["a", "b", "c", "d"], 2, rng);
      expect(r.options[r.correctIndex]).toBe("c");
    }
  });

  it("bài tập chủ điểm có đủ câu và đáp án đúng", () => {
    const t = getTopic("bi-dong")!;
    const qs = topicDrill(t.id, seeded(3));
    expect(qs).toHaveLength(t.exercises.length);
    for (const q of qs) {
      const e = t.exercises.find((x) => x.id === q.id)!;
      expect(q.options[q.correctIndex]).toBe(e.options[e.answer]);
    }
  });

  it("Part 5 ưu tiên câu thuộc chủ điểm yếu và câu chưa làm, để dành câu đang ở sổ lỗi", () => {
    const waiting = PART5.find((p) => p.topics.includes("quan-he"))!;
    const weakAnswers: AnswerLike[] = PART5.filter((p) => p.topics.includes("quan-he")).map((p, i) => ({ itemId: p.id, correct: false, at: i }));
    const stats = topicStats(weakAnswers);
    const qs = pickPart5(seeded(5), { count: 8, stats, waiting: new Set([waiting.id]), seen: new Map(weakAnswers.map((a) => [a.itemId, 1])) });
    expect(qs.map((q) => q.id)).not.toContain(waiting.id);
    expect(qs.filter((q) => q.topics.includes("quan-he")).length).toBeGreaterThanOrEqual(4);
  });

  it("Part 5 theo chủ điểm chỉ lấy câu của chủ điểm đó", () => {
    const qs = pickPart5(seeded(2), { count: 20, topic: "so-sanh" });
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.every((q) => q.topics.includes("so-sanh"))).toBe(true);
  });

  it("Part 6: mỗi chỗ trống một câu, ưu tiên đoạn chưa làm", () => {
    const seen = new Map(PART6.slice(1).flatMap((p) => p.blanks.map((_, i) => [blankId(p.id, i + 1), 1] as [string, number])));
    const p = pickPassage(seeded(9), { seen });
    expect(p.id).toBe(PART6[0].id);
    const qs = passageQuestions(p, seeded(9));
    expect(qs.map((q) => q.blank)).toEqual([1, 2, 3, 4]);
    qs.forEach((q, i) => expect(q.options[q.correctIndex]).toBe(p.blanks[i].options[p.blanks[i].answer]));
  });

  it("gợi ý học lại theo số câu sai", () => {
    const s = reviewSuggestions([
      { topics: ["bi-dong"], correct: false },
      { topics: ["bi-dong", "phan-tu"], correct: false },
      { topics: ["phan-tu"], correct: true },
      { topics: [], correct: false },
      { topics: ["gioi-tu"], correct: true },
    ]);
    expect(s).toEqual([
      { topic: "bi-dong", wrong: 2, total: 2 },
      { topic: "phan-tu", wrong: 1, total: 2 },
    ]);
  });
});

describe("thống kê chủ điểm", () => {
  const ex = (topic: string) => getTopic(topic)!.exercises.map((e) => e.id);
  const answers = (topic: string, pattern: boolean[], start = 0): AnswerLike[] => pattern.map((c, i) => ({ itemId: ex(topic)[i % ex(topic).length], correct: c, at: start + i }));

  it("trạng thái theo tỉ lệ đúng gần đây", () => {
    const st = topicStats([...answers("bi-dong", [false, false, true, false]), ...answers("so-sanh", Array(9).fill(true)), ...answers("gioi-tu", [true, false])]);
    expect(topicStatus(st.get("bi-dong"))).toBe("weak");
    expect(topicStatus(st.get("so-sanh"))).toBe("solid");
    expect(topicStatus(st.get("gioi-tu"))).toBe("learning");
    expect(topicStatus(st.get("quan-he"))).toBe("new");
    expect(weakTopics(st)).toEqual(["bi-dong"]);
  });

  it("chỉ tính 10 câu gần nhất: làm đúng liên tục thì hết yếu", () => {
    const st = topicStats([...answers("bi-dong", Array(10).fill(false)), ...answers("bi-dong", Array(10).fill(true), 100)]);
    expect(st.get("bi-dong")!.recentAccuracy).toBe(1);
    expect(st.get("bi-dong")!.attempts).toBe(20);
  });

  it("bài nên học tiếp: yếu trước, rồi chưa học trong chặng", () => {
    expect(nextTopic(TOPICS, new Map(), 1)).toMatchObject({ topic: { id: TOPICS[0].id }, reason: "new" });
    const st = topicStats(answers("phan-tu", [false, false, false]));
    expect(nextTopic(TOPICS, st, 1)).toMatchObject({ topic: { id: "phan-tu" }, reason: "weak" });
    const all = topicStats(TOPICS.flatMap((t, k) => answers(t.id, [true, true], k * 10)));
    expect(nextTopic(TOPICS, all, 4)).toMatchObject({ topic: { id: TOPICS[0].id }, reason: "practice" });
  });

  it("lịch sử mục: số lần làm và câu sai lần gần nhất", () => {
    const h = itemHistory([
      { itemId: "a", correct: false, at: 1 },
      { itemId: "a", correct: true, at: 2 },
      { itemId: "b", correct: true, at: 1 },
      { itemId: "b", correct: false, at: 3 },
    ]);
    expect(h.seen.get("a")).toBe(2);
    expect([...h.missed]).toEqual(["b"]);
  });
});

describe("ôn chủ điểm yếu", () => {
  it("lấy bài tập và câu Part 5 của tối đa 3 chủ điểm, không trùng", () => {
    const qs = weakReview(["bi-dong", "so-sanh", "quan-he", "gioi-tu"], seeded(4));
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
    expect(qs.length).toBeGreaterThanOrEqual(12);
    expect(qs.every((q) => q.topics.some((t) => ["bi-dong", "so-sanh", "quan-he"].includes(t)))).toBe(true);
    expect(weakReview([], seeded(1))).toEqual([]);
  });
});
