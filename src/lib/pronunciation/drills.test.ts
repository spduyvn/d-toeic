import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { WORDS } from "@/lib/vocab/data";
import { allPairs, buildPairQuiz, buildStressQuiz, judgePair, pairItemId, practiceSentences, scoreSentence, stressWords } from "./drills";
import { PAIR_GROUPS, pairClips } from "./pairs";
import { countSyllables, stressedSyllable } from "./ipa";

describe("cặp âm", () => {
  it("mã nhóm duy nhất, hai từ trong cặp khác nhau, mã câu duy nhất", () => {
    expect(new Set(PAIR_GROUPS.map((g) => g.id)).size).toBe(PAIR_GROUPS.length);
    for (const { pair } of allPairs()) expect(pair[0].word).not.toBe(pair[1].word);
    const ids = allPairs().map(({ group, index }) => pairItemId(group.id, index));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("đề nghe-chọn: đáp án đúng trỏ vào từ được đọc, tái lập theo hạt giống", () => {
    const a = buildPairQuiz("all", 10, seeded(1));
    expect(a).toHaveLength(10);
    for (const q of a) expect(q.options[q.correctIndex]).toBe(q.heard);
    expect(buildPairQuiz("all", 10, seeded(1))).toEqual(a);
    expect(buildPairQuiz("l-r", 99, seeded(2)).every((q) => q.groupId === "l-r")).toBe(true);
  });

  it("mỗi từ có âm thanh cho cả hai giọng", () => {
    const words = new Set(allPairs().flatMap(({ pair }) => pair.map((w) => w.word)));
    expect(pairClips()).toHaveLength(words.size * 2);
  });

  it("chấm đọc: nhận ra khi máy nghe thành từ còn lại", () => {
    expect(judgePair("ship", "sheep", ["sheep"]).verdict).toBe("confused");
    expect(judgePair("ship", "sheep", ["ship"]).verdict).toBe("good");
    expect(judgePair("light", "right", ["the light"]).verdict).toBe("good");
  });
});

describe("trọng âm", () => {
  it("chỉ lấy từ đơn 2-5 âm tiết có dấu trọng âm, đáp án nằm trong số âm tiết", () => {
    const qs = buildStressQuiz(WORDS, 20, { stage: 2, rng: seeded(3) });
    expect(qs).toHaveLength(20);
    for (const q of qs) {
      expect(q.answer).toBeGreaterThanOrEqual(1);
      expect(q.answer).toBeLessThanOrEqual(q.syllables);
      expect(q.plainIpa).not.toMatch(/[ˈˌ]/);
      expect(WORDS.find((w) => w.id === q.wordId)!.stage).toBeLessThanOrEqual(2);
    }
    for (const w of stressWords(WORDS)) {
      expect(countSyllables(w.ipa)).toBeGreaterThanOrEqual(2);
      expect(stressedSyllable(w.ipa)).not.toBeNull();
    }
  });
});

describe("đọc cả câu", () => {
  it("đọc đúng được điểm tối đa; bỏ từ hay đọc sai từ bị đánh dấu đúng từ đó", () => {
    expect(scoreSentence("The meeting starts at nine.", "the meeting starts at nine").score).toBe(1);
    const r = scoreSentence("The meeting starts at nine.", "the meeting start nine");
    expect(r.tokens.map((t) => t.grade)).toEqual(["good", "good", "close", "retry", "good"]);
    expect(r.grade).toBe("close");
    expect(scoreSentence("Please sign the contract.", ["bliss sign", "please sign the contract"]).grade).toBe("good");
    expect(scoreSentence("Hello there.", []).grade).toBe("retry");
  });

  it("câu luyện đọc dài 5-12 từ, mã duy nhất", () => {
    const list = practiceSentences(WORDS, 1);
    expect(list.length).toBeGreaterThan(100);
    expect(new Set(list.map((s) => s.id)).size).toBe(list.length);
  });
});
