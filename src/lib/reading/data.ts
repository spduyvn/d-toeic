/** Bộ đọc Part 7 đóng gói cùng bản build (content/reading/part7.json) và cách chọn bài luyện. */
import part7Json from "@content/reading/part7.json";
import type { Part7Item, ReadingQuestion } from "@/lib/content/schema";
import { shuffleOptions } from "@/lib/grammar/practice";
import { shuffle } from "@/lib/random";

// Dữ liệu đã được validate-content kiểm tra trong CI, nên ở đây chỉ ép kiểu.
export const PART7 = part7Json as unknown as Part7Item[];

/** Mã câu hỏi thứ n (tính từ 1) của bộ Part 7: khóa của câu trả lời đã lưu. */
export const p7QuestionId = (setId: string, n: number) => `${setId}-${n}`;
export const isMulti = (p: Part7Item) => p.format === "kep" || p.format === "ba";

export const FORMAT_LABELS: Record<Part7Item["format"], string> = { don: "Bài đơn", chuoi: "Chuỗi tin nhắn", kep: "Hai bài ghép", ba: "Ba bài ghép" };

export const P7_SKILL_LABELS: Record<string, string> = {
  "chu-de": "Chủ đề, mục đích",
  "chi-tiet": "Chi tiết",
  "suy-luan": "Suy luận",
  "khong-dung": "Câu hỏi NOT",
  "tu-dong-nghia": "Từ đồng nghĩa",
  "chen-cau": "Chèn câu",
  "lien-ket": "Nối thông tin giữa các bài",
  "y-dinh": "Ý người viết (tin nhắn)",
  "tiep-theo": "Việc tiếp theo",
};

/** Xáo phương án, trừ câu cần giữ thứ tự ([1]-[4]). */
export function readingOptions(q: ReadingQuestion, rng: () => number): { options: string[]; correctIndex: number } {
  return q.ordered ? { options: [...q.options], correctIndex: q.answer } : shuffleOptions(q.options, q.answer, rng);
}

const SKILL_OF = new Map<string, string>();
for (const p of PART7) p.questions.forEach((q, i) => SKILL_OF.set(p7QuestionId(p.id, i + 1), q.skill));
export const p7SkillOf = (itemId: string) => SKILL_OF.get(itemId);

/**
 * Bộ Part 7 tiếp theo để luyện: `don` gồm bài đơn và chuỗi tin nhắn, `ghep` gồm bài ghép.
 * Ưu tiên bộ làm ít lần nhất, rồi bộ thuộc chặng hiện tại trở xuống.
 */
export function pickPart7(kind: "don" | "ghep", seen: Map<string, number>, o: { stage: number; rng: () => number; exclude?: string }): Part7Item {
  const pool = PART7.filter((p) => (kind === "ghep" ? isMulti(p) : !isMulti(p)) && p.id !== o.exclude);
  return shuffle(pool, o.rng).sort((a, b) => (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0) || Number(a.stage > o.stage) - Number(b.stage > o.stage))[0];
}
