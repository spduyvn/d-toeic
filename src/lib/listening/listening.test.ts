import { describe, expect, it } from "vitest";
import type { AnswerRow } from "@/db/schema";
import { listeningIssues } from "@/lib/content/listening-checks";
import { seeded } from "@/lib/random";
import { clipKey, cyrb53, splitSentences } from "./clip";
import { allClips, DICTATION, PART1, PART2, PART3, PART4, SKILL_LABELS, SKILL_OF, TALKS, talkQuestionId } from "./data";
import { gradeDictation, normalizeWords, numberWords } from "./dictation";
import { historyOf, pickDictation, pickItems, pickTalk, skillSummary } from "./practice";
import { nextListening, partStats, skillStats } from "./stats";
import { SCENE_IDS } from "./scenes";

const row = (source: string, itemId: string, correct: boolean, at: number): AnswerRow => ({ at, day: "2026-12-22", source, itemId, kind: source, correct });

describe("mã tệp âm thanh", () => {
  it("ổn định và đổi khi đổi giọng hoặc chữ", () => {
    expect(cyrb53("abc")).toBe(cyrb53("abc"));
    expect(clipKey("us-f1", "Hello there.")).not.toBe(clipKey("uk-f1", "Hello there."));
    expect(clipKey("us-f1", "Hello there.")).not.toBe(clipKey("us-f1", "Hello there!"));
    expect(clipKey("us-f1", "Hello there.")).toMatch(/^[0-9a-z]+$/);
  });

  it("mọi câu có mã khác nhau", () => {
    const clips = allClips();
    expect(new Set(clips.map((c) => c.key)).size).toBe(clips.length);
  });
});

describe("tách câu", () => {
  it("không tách sau Mr. Dr. và a.m.", () => {
    expect(splitSentences("Good morning, Mr. Evans. Dr. Chen is here at 9 a.m. today. Thanks!")).toEqual([
      "Good morning, Mr. Evans.",
      "Dr. Chen is here at 9 a.m. today.",
      "Thanks!",
    ]);
  });

  it("bài Part 4 chia thành nhiều câu nghe lại được", () => {
    const talk = TALKS.find((t) => t.part === 4)!;
    expect(talk.turns.flatMap((t) => t.clips).length).toBeGreaterThan(talk.turns.length);
  });
});

describe("nội dung nghe", () => {
  it("đủ lượng mẫu của mốc 4 và không có lỗi chất lượng", () => {
    expect(PART1.length).toBeGreaterThanOrEqual(10);
    expect(PART2.length).toBeGreaterThanOrEqual(25);
    expect(PART3.length).toBeGreaterThanOrEqual(10);
    expect(PART4.length).toBeGreaterThanOrEqual(10);
    expect(listeningIssues({ part1: PART1, part2: PART2, part3: PART3, part4: PART4 })).toEqual([]);
  });

  it("mỗi ảnh Part 1 dùng một cảnh có trong thư viện", () => {
    for (const p of PART1) expect(SCENE_IDS).toContain(p.scene);
  });

  it("mỗi câu hỏi có dạng kỹ năng và nhãn tiếng Việt", () => {
    expect(SKILL_OF.get(talkQuestionId(TALKS[0].id, 2))).toBe(TALKS[0].questions[1].skill);
    for (const skill of SKILL_OF.values()) expect(SKILL_LABELS[skill]).toBeTruthy();
  });

  it("phát hiện người nói chưa có giọng và giọng trùng", () => {
    const bad = { ...PART3[0], speakers: { Anna: "us-f1" as const, Tom: "us-f1" as const }, turns: [...PART3[0].turns, { speaker: "Ben", text: "Hi." }] };
    const issues = listeningIssues({ part1: [], part2: [], part3: [bad], part4: [] }).map((i) => i.message);
    expect(issues.some((m) => m.includes("chung một giọng"))).toBe(true);
    expect(issues.some((m) => m.includes('"Ben"'))).toBe(true);
  });

  it("câu chép chính tả không có chữ số, dài 4-16 từ, mã không trùng", () => {
    expect(DICTATION.length).toBeGreaterThan(100);
    expect(new Set(DICTATION.map((d) => d.id)).size).toBe(DICTATION.length);
    for (const d of DICTATION) {
      expect(d.clip.text).not.toMatch(/\d/);
      expect(d.words).toBeGreaterThanOrEqual(4);
      expect(d.words).toBeLessThanOrEqual(16);
    }
  });
});

describe("chấm chép chính tả", () => {
  it("bỏ qua hoa thường, dấu câu, dạng viết tắt và số", () => {
    expect(normalizeWords("It's 50 dollars, isn't it?")).toEqual(["it", "is", "fifty", "dollars", "is", "not", "it"]);
    expect(normalizeWords("I can't go. I cannot go. I can not go.")).toEqual(["i", "cannot", "go", "i", "cannot", "go", "i", "cannot", "go"]);
    expect(numberWords(950)).toEqual(["nine", "hundred", "and", "fifty"]);
    expect(gradeDictation("The café car is open until noon.", "the cafe car is open until noon").correct).toBe(true);
    expect(gradeDictation("Thank you, Tom.", "thank you tom").correct).toBe(true);
  });

  it("đánh dấu từ thiếu, từ thừa và lỗi gõ nhỏ", () => {
    const r = gradeDictation("Please bring your insurance card.", "please bring the insurence card");
    expect(r.marks.map((m) => m.status)).toEqual(["ok", "ok", "missing", "typo", "ok"]);
    expect(r.extra).toEqual(["the"]);
    expect(r.score).toBeCloseTo(4 / 5);
    expect(r.correct).toBe(false);
    const typoOnly = gradeDictation("Please bring your insurance card.", "Please bring your insurence card.");
    expect(typoOnly.correct).toBe(true);
  });

  it("từ ngắn phải gõ đúng hẳn", () => {
    expect(gradeDictation("Is it on sale?", "Is it in sale?").marks[2].status).toBe("missing");
  });

  it("câu trống thì điểm 0", () => {
    const r = gradeDictation("A man is reading.", "");
    expect(r.score).toBe(0);
    expect(r.marks.every((m) => m.status === "missing")).toBe(true);
  });
});

describe("chọn bài nghe", () => {
  it("ưu tiên câu sai lần gần nhất rồi câu chưa làm", () => {
    const answers = [row("part2", "p2-01", true, 1), row("part2", "p2-02", false, 2), row("part2", "p2-03", true, 3)];
    const h = historyOf(answers, "part2");
    const picked = pickItems(PART2, h, { count: 5, stage: 4, rng: seeded(1) });
    expect(picked[0].id).toBe("p2-02");
    expect(picked.slice(1).every((p) => !h.seen.has(p.id))).toBe(true);
  });

  it("câu đang ở sổ lỗi để dành cho lần ôn đúng hạn", () => {
    const h = { ...historyOf([row("part2", "p2-02", false, 2)], "part2"), waiting: new Set(["p2-02"]) };
    expect(pickItems(PART2, h, { count: PART2.length - 1, stage: 4, rng: seeded(1) }).map((p) => p.id)).not.toContain("p2-02");
  });

  it("Part 3/4 chọn bài nghe ít nhất, đếm lịch sử theo bài", () => {
    const first = TALKS.filter((t) => t.part === 3)[0];
    const answers = [1, 2, 3].map((n) => row("part3", talkQuestionId(first.id, n), true, n));
    const h = historyOf(answers, "part3");
    expect(h.seen.get(first.id)).toBe(3);
    for (let s = 0; s < 5; s += 1) expect(pickTalk(3, h, { stage: 4, rng: seeded(s) }).id).not.toBe(first.id);
  });

  it("chép chính tả trả đủ số câu, không trùng", () => {
    const list = pickDictation(historyOf([], "dictation"), { count: 10, stage: 1, rng: seeded(3) });
    expect(list).toHaveLength(10);
    expect(new Set(list.map((d) => d.id)).size).toBe(10);
    expect(list.every((d) => d.stage <= 1)).toBe(true);
  });

  it("tóm tắt cuối lượt xếp dạng sai nhiều trước", () => {
    expect(skillSummary([{ skill: "why", correct: false }, { skill: "who", correct: true }, { skill: "why", correct: false }, { correct: false }])).toEqual([
      { skill: "why", wrong: 2, total: 2 },
      { skill: "who", wrong: 0, total: 1 },
    ]);
  });
});

describe("thống kê nghe", () => {
  it("đếm bài đã làm và tỉ lệ đúng theo part", () => {
    const t = TALKS.find((x) => x.part === 4)!;
    const answers = [row("part1", "p1-bicycles", true, 1), row("part1", "p1-bicycles", false, 2), row("part4", talkQuestionId(t.id, 1), true, 3), row("part4", talkQuestionId(t.id, 2), true, 4)];
    const s = partStats(answers);
    expect(s.part1.done).toBe(1);
    expect(s.part1.accuracy).toBe(0.5);
    expect(s.part4.done).toBe(1);
    expect(s.part3.accuracy).toBeNull();
  });

  it("dạng câu hỏi yếu xếp trước, cần ít nhất 3 câu", () => {
    const why = PART2.filter((p) => p.skill === "why").map((p) => p.id);
    const who = PART2.filter((p) => p.skill === "who").map((p) => p.id);
    const answers = [
      ...[0, 1, 2].map((i) => row("part2", why[i % why.length], false, i)),
      ...[0, 1, 2].map((i) => row("part2", who[i % who.length], true, 10 + i)),
      row("part2", "p2-14", false, 20),
    ];
    const s = skillStats(answers);
    expect(s.map((x) => x.skill)).toEqual(["why", "who"]);
    expect(s[0].accuracy).toBe(0);
  });

  it("gợi ý part yếu trước, chặng 1 chỉ gợi ý Part 1-2", () => {
    const empty = partStats([]);
    expect(["part1", "part2"]).toContain(nextListening(empty, 1));
    const weak = partStats(PART2.slice(0, 6).map((p, i) => row("part2", p.id, i === 0, i)));
    expect(nextListening(weak, 2)).toBe("part2");
  });
});

describe("thư viện ảnh Part 1", () => {
  it("mỗi mã ảnh có hình vẽ và ngược lại", async () => {
    const { SCENE_COMPONENT_IDS } = await import("@/components/listening/scenes");
    expect([...SCENE_COMPONENT_IDS].sort()).toEqual([...SCENE_IDS].sort());
  });
});
