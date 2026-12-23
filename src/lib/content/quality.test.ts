import { describe, expect, it } from "vitest";
import { correctIsLongest, hasVietnamese, qualityIssues, type QualityItem } from "./quality";

const item = (i: number, over: Partial<QualityItem> = {}): QualityItem => ({ set: "s", file: "f.json", where: `q${i}`, q: `Question ${i} _____.`, options: ["aa", "bb", "cc", "dd"], answer: 0, why: "Vì câu cần danh từ.", ...over });

describe("kiểm tra chất lượng", () => {
  it("nhận ra lời giải không có tiếng Việt", () => {
    expect(hasVietnamese('"Please confirm by May 28."')).toBe(false);
    expect(hasVietnamese('"Send your résumé by April 30."')).toBe(false);
    expect(hasVietnamese('Dòng 2: "Please confirm by May 28."')).toBe(true);
    const issues = qualityIssues([item(1, { why: '"quote only"' })]);
    expect(issues).toHaveLength(1);
    expect(issues[0].level).toBeUndefined();
    expect(qualityIssues([item(1, { why: '"quote only"' })], { lenient: new Set(["s"]) })[0].level).toBe("warning");
  });

  it("đáp án dài nhất hẳn quá 35% số câu thì báo; hòa độ dài không tính", () => {
    expect(correctIsLongest(["long one", "a", "b"], 0)).toBe(true);
    expect(correctIsLongest(["same", "same", "x"], 0)).toBe(false);
    const biased = Array.from({ length: 20 }, (_, i) => item(i, { options: i < 8 ? ["the longest option", "a", "b", "c"] : ["a", "b", "c", "d"] }));
    expect(qualityIssues(biased).map((x) => x.message)).toEqual([expect.stringMatching(/dài nhất ở 40%/)]);
    expect(qualityIssues(biased.slice(0, 19))).toEqual([]);
  });

  it("câu hỏi trùng giữa hai bộ, ký tự lỗi mã hóa", () => {
    expect(qualityIssues([item(1), item(2, { set: "t", q: "question 1 _____." })])[0].message).toMatch(/trùng với s › q1/);
    expect(qualityIssues([item(1, { why: "Vì â€™ lỗi." })])[0].message).toMatch(/mã hóa/);
  });
});
