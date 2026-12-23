/**
 * Mọi câu tiếng Anh hiện cho người học ở phần Từ vựng, Ngữ pháp và Đọc: danh sách mà bản dịch và từ điển phải phủ.
 * (Phần Nghe có `listeningTexts` riêng.) Hàm thuần, `validate-content` dùng.
 */
import type { GrammarTopic, Part5Item, Part6Item, Part7Item, Word } from "@/lib/content/schema";
import { chatMessages, isChat, passageLines } from "./segments";

export const vocabTexts = (words: Word[]) => words.flatMap((w) => [w.example, w.example2, ...(w.coll ?? [])]).filter((x): x is string => !!x);

export const grammarTexts = (topics: GrammarTopic[]) =>
  topics.flatMap((g) => [...g.patterns.map((p) => p.example), ...g.mistakes.map((m) => m.right), ...g.exercises.map((e) => e.q)]);

const sentences = (text: string, part: 6 | 7) => passageLines(text, part).flatMap((line) => line.filter((s) => s.kind === "text").map((s) => s.text));

export function readingTexts(p5: Part5Item[], p6: Part6Item[], p7: Part7Item[]): string[] {
  return [
    ...p5.map((q) => q.q),
    ...p6.flatMap((p) => [
      ...sentences(p.text, 6),
      ...passageLines(p.text, 6).flatMap((line) => line.flatMap((s) => (s.n === undefined ? [] : p.blanks[s.n - 1].options))),
    ]),
    ...p7.flatMap((p) => [
      ...p.passages.flatMap((a) => (isChat(p, a) ? chatMessages(a.text).flatMap((m) => sentences(m.body, 7)) : sentences(a.text, 7))),
      ...p.questions.flatMap((q) => [q.q, ...q.options]),
    ]),
  ];
}

/** Phương án của câu trắc nghiệm ngữ pháp, Part 5, Part 6: không cần câu dịch nhưng từ nào cũng phải tra được. */
export const optionTexts = (topics: GrammarTopic[], p5: Part5Item[], p6: Part6Item[]) => [
  ...topics.flatMap((g) => g.exercises.flatMap((e) => e.options)),
  ...p5.flatMap((q) => q.options),
  ...p6.flatMap((p) => p.blanks.flatMap((b) => b.options)),
];
