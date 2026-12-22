import { describe, expect, it } from "vitest";
import stages from "@content/stages.json";
import { duplicates, schemaIssues, stageIssues } from "./checks";
import { StagesSchema, type Stage } from "./schema";

const base: Stage = {
  id: "s1", order: 1, name: "A", scoreFrom: 0, scoreTo: 250, summary: "x",
  goals: { vocab: "v", grammar: "g", listening: "l", reading: "r" },
};

describe("kiểm tra nội dung", () => {
  it("duplicates so sánh không phân biệt hoa thường", () => {
    expect(duplicates(["Apply", "apply ", "file"], (s) => s)).toEqual(["apply"]);
  });

  it("schemaIssues báo vị trí lỗi", () => {
    const { issues } = schemaIssues("x.json", StagesSchema, [{ ...base, name: "  A" }]);
    expect(issues[0].where).toBe("0.name");
  });

  it("bắt chặng hở điểm, sai thứ tự, trùng mã", () => {
    const bad: Stage[] = [base, { ...base, order: 3, scoreFrom: 300, scoreTo: 400 }];
    const msgs = stageIssues("x", bad).map((i) => i.message).join("|");
    expect(msgs).toMatch(/trùng/);
    expect(msgs).toMatch(/thứ tự phải là 2/);
    expect(msgs).toMatch(/điểm đầu phải bằng/);
  });

  it("content/stages.json hợp lệ: 4 chặng từ 0 tới ít nhất 650", () => {
    const { value, issues } = schemaIssues("stages.json", StagesSchema, stages);
    expect(issues).toEqual([]);
    expect(stageIssues("stages.json", value!)).toEqual([]);
    expect(value).toHaveLength(4);
    expect(value![3].scoreTo).toBeGreaterThanOrEqual(650);
  });
});
