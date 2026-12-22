import { describe, expect, it } from "vitest";
import { GROUPS, WORDS } from "@/lib/vocab/data";
import { GroupsSchema, WordsSchema, type Word } from "./schema";
import { exampleHasWord, vocabIssues } from "./vocab-checks";

const base: Word = { id: "contract", word: "contract", pos: "n", ipa: "/ˈkɑːntrækt/", vi: "hợp đồng", topic: "contracts", stage: 2, freq: 3, example: "Please sign the contract today." };

describe("kiểm tra kho từ", () => {
  it("kho từ đóng gói hợp lệ, không có lỗi chất lượng", () => {
    expect(GroupsSchema.safeParse(GROUPS).success).toBe(true);
    expect(WordsSchema.safeParse(WORDS).success).toBe(true);
    expect(vocabIssues(GROUPS, WORDS, () => "x")).toEqual([]);
    expect(WORDS.length).toBeGreaterThanOrEqual(600);
  });

  it("bắt lỗi IPA, trùng nghĩa, ví dụ không chứa từ, cụm sai", () => {
    const bad: Word[] = [
      { ...base },
      { ...base, id: "deal", word: "deal", ipa: "/diːl/", example: "That was a good offer for us.", coll: ["make an offer"] },
      { ...base, id: "agreement", word: "agreement", ipa: "/əgriːmənt/", vi: "thỏa thuận", example: "agreement reached" },
    ];
    const msgs = vocabIssues(GROUPS, bad, () => "x").map((i) => `${i.where}: ${i.message}`).join("\n");
    expect(msgs).toMatch(/deal: trùng nghĩa/);
    expect(msgs).toMatch(/deal: ví dụ không chứa từ/);
    expect(msgs).toMatch(/deal: cụm đi kèm không chứa từ/);
    expect(msgs).toMatch(/agreement: IPA thiếu dấu trọng âm/);
    expect(msgs).toMatch(/agreement: ví dụ phải viết hoa/);
    expect(msgs).toMatch(/agreement: ví dụ dài 2 từ/);
  });

  it("exampleHasWord nhận dạng chia", () => {
    expect(exampleHasWord("approve", "The plan was approved.")).toBe(true);
    expect(exampleHasWord("approve", "The plan was rejected.")).toBe(false);
  });
});
