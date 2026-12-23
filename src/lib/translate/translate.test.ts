import { describe, expect, it } from "vitest";
import { translationIssues } from "@/lib/content/translation-checks";
import { PART5, PART6, TOPICS } from "@/lib/grammar/data";
import { PART7 } from "@/lib/reading/data";
import { exampleClip, vocabClips, wordClip } from "@/lib/vocab/audio";
import { WORDS } from "@/lib/vocab/data";
import dictionary from "@content/dictionary.json";
import grammarVi from "@content/translations/grammar.json";
import readingVi from "@content/translations/reading.json";
import vocabVi from "@content/translations/vocab.json";
import { slotNumbers, viParts } from "./mask";
import { chatMessages, passageLines } from "./segments";
import { grammarTexts, readingTexts, vocabTexts } from "./texts";

const texts = (s: string, part: 6 | 7) => passageLines(s, part).map((l) => l.map((x) => `${x.kind === "mark" ? "#" : ""}${x.text}`));

describe("chia bài đọc thành câu", () => {
  it("câu kết thúc bằng số vẫn tách, số thứ tự đầu dòng và tên viết tắt thì không", () => {
    expect(texts("Call extension 215. We thank you.", 7)).toEqual([["Call extension 215.", "We thank you."]]);
    expect(texts("1. The board met.\n\nUnit 2A — K. Obi", 7)).toEqual([["1. The board met."], [], ["Unit 2A — K. Obi"]]);
  });

  it("Part 7 tách mọi vị trí chèn, Part 6 chỉ tách khi chỗ trống là cả câu", () => {
    expect(texts("We open today. [1] Come in.", 7)).toEqual([["We open today.", "#[1]", "Come in."]]);
    expect(texts("It will be [1] soon. [2]. Thank you.", 6)).toEqual([["It will be [1] soon.", "#[2].", "Thank you."]]);
  });

  it("tách tin nhắn theo người gửi", () => {
    expect(chatMessages("Ana [9:01]\nHi.\n\nTom [9:02]\nHello.")).toEqual([
      { who: "Ana", time: "9:01", body: "Hi." },
      { who: "Tom", time: "9:02", body: "Hello." },
    ]);
  });
});

describe("che nghĩa của đáp án", () => {
  it("chưa trả lời thì thành chỗ trống, trả lời rồi thì hiện", () => {
    expect(viParts("Hãy thử [cái khác].", () => false)).toEqual([{ text: "Hãy thử " }, { text: "_____", gap: true }, { text: "." }]);
    expect(viParts("Hãy thử [cái khác].", () => true)[1]).toEqual({ text: "cái khác", answer: true });
  });

  it("Part 6 mở từng chỗ theo số, và không nhầm vị trí chèn [1] với chỗ trống", () => {
    expect(viParts("[1:A] và [2:B]", (n) => n === 2)).toEqual([{ text: "_____", gap: true }, { text: " và " }, { text: "B", answer: true }]);
    expect(viParts("Ở vị trí [1] hay [2]?", () => false)).toEqual([{ text: "Ở vị trí [1] hay [2]?" }]);
    expect(slotNumbers("[2:x] a [1:y]")).toEqual([1, 2]);
  });
});

describe("bản dịch của kho từ, ngữ pháp và bài đọc", () => {
  const names = new Set(dictionary.names);
  it.each([
    ["vocab", vocabTexts(WORDS), vocabVi],
    ["grammar", grammarTexts(TOPICS), grammarVi],
    ["reading", readingTexts(PART5, PART6, PART7), readingVi],
  ] as [string, string[], Record<string, string>][])("%s: đủ và không thừa", (file, need, vi) => {
    expect(translationIssues(file, need, vi, names)).toEqual([]);
  });

  it("báo khi thiếu bản dịch, khi chỗ trống không khớp; bỏ qua dòng chỉ có tên", () => {
    const check = (en: string, vi?: string) => translationIssues("f", [en], vi === undefined ? {} : { [en]: vi }, new Set(["helen", "osaka"])).map((x) => x.message);
    expect(check("We are open.")).toEqual(["chưa có bản dịch"]);
    expect(check("Helen Park")).toEqual([]);
    expect(check("Osaka, 9:30")).toEqual([]);
    expect(check("It is [1] now.", "Giờ nó đã mở.")).toHaveLength(1);
    expect(check("It is [1] now.", "Giờ nó đã [1:mở].")).toEqual([]);
    expect(check("It is open.", "Nó đang [mở].")).toHaveLength(1);
  });
});

describe("âm thanh dựng sẵn của kho từ", () => {
  it("mỗi từ và câu ví dụ đầu có một tệp, giọng cố định theo chữ", () => {
    const keys = new Set(vocabClips(WORDS).map((c) => c.key));
    for (const w of WORDS) expect(keys.has(wordClip(w.word).key) && keys.has(exampleClip(w.example).key), w.id).toBe(true);
    expect(new Set(WORDS.slice(0, 40).map((w) => exampleClip(w.example).voice)).size).toBe(2);
  });
});
