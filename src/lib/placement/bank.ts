/**
 * Ngân hàng câu cho bài xếp lớp và bài kiểm tra cuối chặng: mỗi câu là một tham chiếu tới nội dung sẵn có
 * (từ, câu Part 5, câu nghe, câu đọc) kèm kỹ năng và mức 1-4 (theo chặng).
 */
import { getTopic, PART5 } from "@/lib/grammar/data";
import { PART1, PART2, TALKS } from "@/lib/listening/data";
import { PART7 } from "@/lib/reading/data";
import { WORDS } from "@/lib/vocab/data";

export const SKILLS = ["vocab", "grammar", "listening", "reading"] as const;
export type Skill = (typeof SKILLS)[number];
export const SKILL_NAMES: Record<Skill, string> = { vocab: "Từ vựng", grammar: "Ngữ pháp", listening: "Nghe", reading: "Đọc" };

/**
 * Mã câu: `w:<từ>`, `p5:<câu>`, `p1:<ảnh>`, `p2:<câu>`, `t:<bài nghe>:<n>` (câu n của Part 3/4),
 * `p7:<bộ>:<n>` (câu n của bài đọc đơn).
 */
export interface BankItem {
  id: string;
  skill: Skill;
  level: number;
}

/** Mức của câu Part 5: chặng cao nhất trong các chủ điểm của câu; câu chọn từ theo nghĩa tính mức 2. */
export function part5Level(topics: readonly string[]): number {
  const stages = topics.map((t) => getTopic(t)?.stage ?? 2);
  return stages.length ? Math.max(...stages) : 2;
}

export const BANK: BankItem[] = [
  ...WORDS.map((w) => ({ id: `w:${w.id}`, skill: "vocab" as const, level: w.stage })),
  ...PART5.map((p) => ({ id: `p5:${p.id}`, skill: "grammar" as const, level: part5Level(p.topics) })),
  ...PART1.map((p) => ({ id: `p1:${p.id}`, skill: "listening" as const, level: p.stage })),
  ...PART2.map((p) => ({ id: `p2:${p.id}`, skill: "listening" as const, level: p.stage })),
  // Câu nghe hội thoại/bài nói khó hơn câu Part 1/2 cùng chặng: cộng một mức.
  ...TALKS.flatMap((t) => t.questions.map((_, i) => ({ id: `t:${t.id}:${i + 1}`, skill: "listening" as const, level: Math.min(4, t.stage + 1) }))),
  ...PART7.filter((p) => p.format === "don" || p.format === "chuoi").flatMap((p) => p.questions.map((_, i) => ({ id: `p7:${p.id}:${i + 1}`, skill: "reading" as const, level: p.stage }))),
];

const BY_ID = new Map(BANK.map((b) => [b.id, b]));
export const bankItem = (id: string) => BY_ID.get(id);

/** Mã câu trong nhật ký trả lời (giống khi luyện) của một câu trong ngân hàng. */
export function answerItemId(id: string): string {
  const [kind, ref, n] = id.split(":");
  if (kind === "t" || kind === "p7") return `${ref}-${n}`;
  return ref;
}
