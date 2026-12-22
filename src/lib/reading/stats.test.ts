import { describe, expect, it } from "vitest";
import type { AnswerRow } from "@/db/schema";
import { PART5, PART6 } from "@/lib/grammar/data";
import { isMulti, p7QuestionId, PART7 } from "./data";
import { nextReading, READING_TOTALS, readingStats } from "./stats";

const row = (source: string, itemId: string, correct = true, at = 1) => ({ source, itemId, correct, at, day: "2026-01-01" }) as unknown as AnswerRow;
const single = PART7.find((p) => !isMulti(p))!;
const multi = PART7.find(isMulti)!;

describe("thống kê đọc", () => {
  it("đếm theo câu Part 5, đoạn Part 6 và bộ Part 7 (tách bài đơn, bài ghép)", () => {
    const s = readingStats([
      row("part5", PART5[0].id),
      row("part5", PART5[0].id, false),
      row("part6", `${PART6[0].id}-1`),
      row("part6", `${PART6[0].id}-2`),
      row("part7", p7QuestionId(single.id, 1)),
      row("part7", p7QuestionId(multi.id, 1), false),
      row("vocab", "because"),
    ]);
    expect([s.part5.done, s.part6.done, s.don.done, s.ghep.done]).toEqual([1, 1, 1, 1]);
    expect(s.part5.accuracy).toBe(0.5);
    expect(s.ghep.accuracy).toBe(0);
    expect(s.don.total + s.ghep.total).toBe(PART7.length);
  });
  it("gợi ý kiểu yếu trước, rồi kiểu còn nhiều bài nhất", () => {
    const weak = Array.from({ length: 5 }, (_, i) => row("part6", `${PART6[i].id}-1`, false));
    expect(nextReading(readingStats(weak), 1)).toBe("part6");
    const some = [row("part5", PART5[0].id), row("part6", `${PART6[0].id}-1`)];
    expect(nextReading(readingStats(some), 1)).toBe("don");
  });
  it("chưa tới chặng 3 thì không gợi ý bài ghép", () => {
    const all = [...PART5.map((q) => row("part5", q.id)), ...PART6.map((p) => row("part6", `${p.id}-1`)), ...PART7.filter((p) => !isMulti(p)).map((p) => row("part7", p7QuestionId(p.id, 1)))];
    const s = readingStats(all);
    expect(s.don.done).toBe(READING_TOTALS.don);
    expect(nextReading(s, 2)).not.toBe("ghep");
    expect(nextReading(s, 3)).toBe("ghep");
  });
});
