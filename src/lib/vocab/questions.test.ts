import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { getWord, WORDS } from "./data";
import { availableKinds, buildQuestion, makeCloze, QUESTION_KINDS } from "./questions";

describe("sinh câu hỏi từ vựng", () => {
  it("mọi kiểu báo là sinh được thì sinh ra câu hợp lệ: 3-4 phương án khác nhau, đáp án đúng chỗ", () => {
    const rng = seeded(7);
    let total = 0;
    for (const word of WORDS) {
      for (const kind of availableKinds(word)) {
        const q = buildQuestion(word, kind, WORDS, rng);
        if (!q) {
          // Câu nâng cao có thể thiếu nhiễu hợp lệ; câu cơ bản thì phải luôn sinh được
          expect(["family", "synonym", "collocation"], `${word.id}:${kind}`).toContain(kind);
          continue;
        }
        total++;
        expect(q.options.length, q.id).toBeGreaterThanOrEqual(3);
        expect(new Set(q.options.map((o) => o.toLowerCase())).size, q.id).toBe(q.options.length);
        expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
        expect(q.explanation.length, q.id).toBeGreaterThan(10);
        if (kind === "reverse" || kind === "cloze" || kind === "listen") expect(q.options[q.correctIndex]).toBe(word.word);
        if (kind === "meaning") expect(q.options[q.correctIndex]).toBe(word.vi);
        if (kind === "cloze") expect(q.prompt).toContain("_____");
      }
    }
    expect(total).toBeGreaterThan(3000);
  });

  it("đề không lộ đáp án", () => {
    const rng = seeded(3);
    for (const word of WORDS) {
      const q = buildQuestion(word, "cloze", WORDS, rng);
      if (q) expect(q.prompt.toLowerCase().includes(word.word.toLowerCase()), q.id).toBe(false);
    }
  });

  it("có đủ 7 kiểu trên toàn kho; không phát âm được thì không có câu nghe", () => {
    const kinds = new Set(WORDS.flatMap((w) => availableKinds(w)));
    expect([...kinds].sort()).toEqual([...QUESTION_KINDS].sort());
    const word = getWord("contract")!;
    expect(availableKinds(word, { canSpeak: false })).not.toContain("listen");
    expect(buildQuestion(word, "listen", WORDS, seeded(1), { canSpeak: false })).toBeNull();
  });

  it("makeCloze thay cả dạng chia", () => {
    expect(makeCloze("approve", "The board approved the plan.")).toBe("The board _____ the plan.");
    expect(makeCloze("approve", "Nothing here.")).toBeNull();
  });
});
