/** Tra nội dung của một câu trong sổ lỗi theo mã (kéo theo cả ngân hàng câu: chỉ nhập ở trang cần hiện câu). */
import { blankId, PART5, PART6, TOPICS } from "@/lib/grammar/data";
import { PART1, PART2, SKILL_LABELS, TALKS, talkQuestionId } from "@/lib/listening/data";
import { SCENES } from "@/lib/listening/scenes";
import { P7_SKILL_LABELS, p7QuestionId, PART7 } from "@/lib/reading/data";
import type { MistakeKind } from "./schedule";

export const KIND_LABELS: Record<MistakeKind, string> = {
  grammar: "Ngữ pháp",
  part1: "Part 1",
  part2: "Part 2",
  part3: "Part 3",
  part4: "Part 4",
  part5: "Part 5",
  part6: "Part 6",
  part7: "Part 7",
};

export interface MistakeItem {
  /** Mã để hiện câu bằng `BankQuestion`. */
  bankId: string;
  /** Tên hiện trong sổ; không để lộ lời thoại của câu nghe. */
  title: string;
  titleLang?: "en";
  /** Bài chứa câu hoặc dạng câu. */
  context: string;
  answer: string;
  why: string;
}

const ITEMS = new Map<string, MistakeItem>();
for (const t of TOPICS) for (const e of t.exercises) ITEMS.set(e.id, { bankId: `g:${t.id}:${e.id}`, title: e.q, titleLang: "en", context: t.title, answer: e.options[e.answer], why: e.why });
for (const p of PART1) ITEMS.set(p.id, { bankId: `p1:${p.id}`, title: `Ảnh: ${SCENES[p.scene]}`, context: SKILL_LABELS[p.skill], answer: p.statements[p.answer], why: p.why });
for (const p of PART2) ITEMS.set(p.id, { bankId: `p2:${p.id}`, title: `Câu hỏi đáp dạng ${SKILL_LABELS[p.skill]}`, context: `Câu ${p.id.replace("p2-", "")}`, answer: `${p.question} → ${p.responses[p.answer]}`, why: p.why });
for (const t of TALKS) t.questions.forEach((q, i) => ITEMS.set(talkQuestionId(t.id, i + 1), { bankId: `t:${t.id}:${i + 1}`, title: q.q, titleLang: "en", context: t.title, answer: q.options[q.answer], why: q.why }));
for (const p of PART5) ITEMS.set(p.id, { bankId: `p5:${p.id}`, title: p.q, titleLang: "en", context: TOPICS.find((t) => t.id === p.topics[0])?.title ?? "Chọn từ theo nghĩa", answer: p.options[p.answer], why: p.why });
for (const p of PART6) p.blanks.forEach((b, i) => ITEMS.set(blankId(p.id, i + 1), { bankId: `p6:${p.id}:${i + 1}`, title: `${p.title}: chỗ trống [${i + 1}]`, context: p.kind, answer: b.options[b.answer], why: b.why }));
for (const p of PART7) p.questions.forEach((q, i) => ITEMS.set(p7QuestionId(p.id, i + 1), { bankId: `p7:${p.id}:${i + 1}`, title: q.q, titleLang: "en", context: `${p.title} · ${P7_SKILL_LABELS[q.skill] ?? q.skill}`, answer: q.options[q.answer], why: q.why }));

/** Câu theo mã, hoặc undefined nếu câu đã bị gỡ khỏi nội dung. */
export const mistakeItem = (itemId: string) => ITEMS.get(itemId);
