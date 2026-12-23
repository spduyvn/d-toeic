import { describe, expect, it } from "vitest";
import { PART7 } from "@/lib/reading/data";
import { buildExamUnits, EXAM_MINUTES, paperFromUnits, PART_QUESTIONS, pickExactQuestions, seenUnits, unitOf, type ExamPart } from "./paper";
import { LISTENING_TABLE, READING_TABLE, scaled, scoreExam } from "./score";
import { formatClock, timeLimitMs } from "@/lib/reading/timing";

describe("dựng đề thi thử", () => {
  const units = buildExamUnits(42);
  const paper = paperFromUnits(units, 42);

  it("đủ 200 câu, đúng số câu từng part, đánh số 1-200 liên tục", () => {
    expect(paper.questions).toHaveLength(200);
    expect(paper.questions.map((q) => q.n)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1));
    for (const part of [1, 2, 3, 4, 5, 6, 7] as ExamPart[]) {
      expect(paper.questions.filter((q) => q.part === part)).toHaveLength(PART_QUESTIONS[part]);
    }
    expect(paper.questions.every((q, i) => i === 0 || q.part >= paper.questions[i - 1].part)).toBe(true);
    expect(new Set(units).size).toBe(units.length);
    expect(EXAM_MINUTES).toBe(120);
  });

  it("Part 7 có 2 bộ ghép đôi, 3 bộ ghép ba, bài đơn đứng trước", () => {
    const p7 = paper.units.filter((u) => u.kind === "p7").map((u) => (u.kind === "p7" ? u.item.format : ""));
    expect(p7.filter((f) => f === "kep")).toHaveLength(2);
    expect(p7.filter((f) => f === "ba")).toHaveLength(3);
    expect(p7.slice(-5)).toEqual(["kep", "kep", "ba", "ba", "ba"]);
  });

  it("dựng lại từ mã bài và hạt giống ra đúng đề cũ (thứ tự phương án giữ nguyên)", () => {
    const again = paperFromUnits(units, 42);
    expect(again.questions.map((q) => [q.qid, q.options.join("|"), q.correctIndex])).toEqual(paper.questions.map((q) => [q.qid, q.options.join("|"), q.correctIndex]));
    for (const q of paper.questions) expect(q.options[q.correctIndex]).toBeTruthy();
  });

  it("câu chèn câu giữ thứ tự [1]-[4]", () => {
    const u = buildExamUnits(1, new Map(PART7.filter((p) => p.id !== "p7-business-4").map((p) => [p.id, 5])));
    const q = paperFromUnits(u, 1).questions.find((x) => x.skill === "chen-cau");
    expect(q?.options).toEqual(["[1]", "[2]", "[3]", "[4]"]);
    expect(q?.correctIndex).toBe(PART7.flatMap((p) => p.questions.map((x, i) => ({ id: `${p.id}-${i + 1}`, x }))).find((y) => y.id === q?.qid)?.x.answer);
  });

  it("đề sau ưu tiên bài chưa gặp", () => {
    const seen = new Map(units.map((id) => [id, 1]));
    const next = buildExamUnits(43, seen);
    const p5Old = units.filter((id) => id.startsWith("p5-"));
    const p5New = next.filter((id) => id.startsWith("p5-"));
    expect(p5New.some((id) => p5Old.includes(id))).toBe(false);
  });

  it("ngân hàng đủ hai đề liên tiếp không trùng bài nào", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const first = buildExamUnits(seed);
      const seen = seenUnits(paperFromUnits(first, seed).questions.map((q) => q.qid));
      const second = buildExamUnits(seed + 100, seen);
      expect(second.filter((id) => first.includes(id))).toEqual([]);
    }
  });

  it("chọn bộ bài đơn có tổng số câu đúng bằng mục tiêu", () => {
    const sets = [3, 3, 2, 3, 4].map((k, i) => ({ id: `s${i}`, questions: new Array(k) }));
    expect(pickExactQuestions(sets, 8)?.map((s) => s.id)).toEqual(["s0", "s1", "s2"]);
    expect(pickExactQuestions(sets, 11)?.reduce((n, s) => n + s.questions.length, 0)).toBe(11);
    expect(pickExactQuestions(sets, 100)).toBeNull();
  });

  it("đổi mã câu ra mã bài", () => {
    expect(unitOf("p5-office-05")).toBe("p5-office-05");
    expect(unitOf("p7-office-1-2")).toBe("p7-office-1");
    // "p3-office-2" là câu 2 của bài p3-office, không phải bài p3-office-2
    expect(unitOf("p3-office-2")).toBe("p3-office");
    expect(unitOf("p3-office-2-1")).toBe("p3-office-2");
    expect(unitOf("bi-dong-01")).toBeUndefined();
    expect(unitOf("p2-01:q")).toBeUndefined();
    const seen = seenUnits(paper.questions.map((q) => q.qid));
    expect(seen.size).toBe(units.length);
  });

  it("báo lỗi khi mã bài không còn trong ngân hàng", () => {
    expect(() => paperFromUnits(["p5-khong-co"], 1)).toThrow(/p5-khong-co/);
  });
});

describe("chấm và quy đổi điểm", () => {
  const paper = paperFromUnits(buildExamUnits(5), 5);
  const all = Object.fromEntries(paper.questions.map((q) => [q.n, q.correctIndex]));

  it("đúng hết được 990, bỏ trống được 10", () => {
    const full = scoreExam(paper, all);
    expect([full.listeningRaw, full.readingRaw, full.total, full.answered]).toEqual([100, 100, 990, 200]);
    const empty = scoreExam(paper, {});
    expect([empty.listening, empty.reading, empty.total, empty.answered]).toEqual([5, 5, 10, 0]);
  });

  it("bảng quy đổi tăng dần, làm tròn đến 5, nằm trong 5-495", () => {
    for (const table of [LISTENING_TABLE, READING_TABLE]) {
      let prev = 0;
      for (let raw = 0; raw <= 100; raw += 1) {
        const s = scaled(raw, table);
        expect(s % 5).toBe(0);
        expect(s).toBeGreaterThanOrEqual(Math.max(5, prev));
        expect(s).toBeLessThanOrEqual(495);
        prev = s;
      }
    }
    expect(scaled(50, LISTENING_TABLE)).toBeGreaterThan(scaled(50, READING_TABLE));
  });

  it("phân tích theo part, chủ điểm ngữ pháp và chủ đề", () => {
    const answers = { ...all };
    const wrongP5 = paper.questions.filter((q) => q.part === 5 && q.topics.length).slice(0, 3);
    for (const q of wrongP5) answers[q.n] = (q.correctIndex + 1) % 4;
    const r = scoreExam(paper, answers);
    expect(r.byPart.find((p) => p.part === 5)).toEqual({ part: 5, correct: 27, total: 30 });
    expect(r.topics.length).toBeGreaterThan(0);
    expect(wrongP5[0].topics).toContain(r.topics.find((t) => wrongP5[0].topics.includes(t.key))?.key);
    expect(r.groups[0].correct).toBeLessThan(r.groups[0].total);
  });
});

describe("đếm giờ", () => {
  it("giới hạn theo part và định dạng đồng hồ", () => {
    expect(timeLimitMs("part5", 10)).toBe(200_000);
    expect(formatClock(65_000)).toBe("1:05");
    expect(formatClock(3_725_000)).toBe("1:02:05");
    expect(formatClock(-5_000)).toBe("-0:05");
  });
});
