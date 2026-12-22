import { describe, expect, it } from "vitest";
import { part7Issues } from "@/lib/content/reading-checks";
import { GROUPS } from "@/lib/vocab/data";
import { seeded } from "@/lib/random";
import { isMulti, p7SkillOf, PART7, pickPart7, readingOptions } from "./data";

describe("Part 7", () => {
  it("nội dung hợp lệ, đủ dạng cho đề thi", () => {
    expect(part7Issues(PART7, GROUPS)).toEqual([]);
    expect(PART7.filter((p) => p.format === "kep").length).toBeGreaterThanOrEqual(2);
    expect(PART7.filter((p) => p.format === "ba").length).toBeGreaterThanOrEqual(3);
    expect(PART7.filter((p) => !isMulti(p)).reduce((n, p) => n + p.questions.length, 0)).toBeGreaterThanOrEqual(29);
  });

  it("phát hiện bài ghép thiếu bài đọc và câu liên kết đặt sai chỗ", () => {
    const bad = { ...PART7.find((p) => p.format === "kep")!, format: "don" as const };
    const msgs = part7Issues([bad], GROUPS).map((i) => i.message);
    expect(msgs.some((m) => m.includes("cần 1 bài đọc"))).toBe(true);
    expect(msgs.some((m) => m.includes("câu liên kết"))).toBe(true);
  });

  it("chọn bộ ít làm nhất theo loại", () => {
    const first = pickPart7("ghep", new Map(), { stage: 4, rng: seeded(1) });
    expect(isMulti(first)).toBe(true);
    const seen = new Map(PART7.filter((p) => !isMulti(p)).map((p) => [p.id, 1]));
    seen.set("p7-office-1", 0);
    expect(pickPart7("don", seen, { stage: 4, rng: seeded(2) }).id).toBe("p7-office-1");
  });

  it("giữ thứ tự phương án cho câu chèn câu, xáo các câu khác", () => {
    const q = PART7.flatMap((p) => p.questions).find((x) => x.ordered)!;
    expect(readingOptions(q, seeded(9)).options).toEqual(q.options);
    const other = PART7[0].questions[0];
    const r = readingOptions(other, seeded(9));
    expect(r.options[r.correctIndex]).toBe(other.options[other.answer]);
    expect(p7SkillOf("p7-office-1-1")).toBe("chu-de");
  });
});
