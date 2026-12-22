import { describe, expect, it } from "vitest";
import type { Word } from "@/lib/content/schema";
import { answerCard, newCard, State } from "@/lib/srs/card";
import { daysAgo, historyOf, wordOfDay } from "./daily";

const NOW = new Date(2026, 11, 22, 20).getTime();
const w = (id: string, stage = 1): Word => ({ id, word: id, pos: "n", ipa: "/x/", vi: id, topic: "t", stage, freq: 2, example: `A ${id} here now.` });

describe("nhật ký ngày", () => {
  it("daysAgo qua ranh giới tháng", () => {
    expect(daysAgo(new Date(2027, 0, 2, 1).getTime(), 3)).toBe("2026-12-30");
  });

  it("biểu đồ 14 ngày lấp ngày trống bằng giá trị trước đó", () => {
    const h = historyOf(
      [
        { day: "2026-12-01", mastered: 1, known: 2, learning: 3 },
        { day: "2026-12-20", mastered: 5, known: 9, learning: 4 },
      ],
      { "2026-12-20": 12, "2026-12-22": 3 },
      NOW,
    );
    expect(h).toHaveLength(14);
    expect(h[0]).toMatchObject({ date: "2026-12-09", mastered: 1, answers: 0 });
    expect(h[11]).toMatchObject({ date: "2026-12-20", mastered: 5, answers: 12 });
    expect(h[13]).toMatchObject({ date: "2026-12-22", known: 9, answers: 3 });
  });

  it("từ của ngày cố định trong ngày, bỏ qua từ đã thuộc, ưu tiên chặng hiện tại", () => {
    const words = [w("a"), w("b"), w("c", 2)];
    const mastered = { ...answerCard(newCard("a", NOW), { kind: "meaning", correct: true, now: NOW }), state: State.Review, stability: 50 };
    const x = wordOfDay(words, [mastered], NOW);
    expect(x?.id).toBe("b");
    expect(wordOfDay(words, [mastered], NOW + 3600_000)?.id).toBe("b");
    expect(wordOfDay(words, [], NOW, 2)?.id).toBe("c");
    expect(wordOfDay([], [], NOW)).toBeNull();
  });
});
