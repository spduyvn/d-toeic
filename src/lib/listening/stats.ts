/** Thống kê kỹ năng nghe từ nhật ký câu trả lời. */
import type { AnswerRow } from "@/db/schema";
import { DICTATION, PART1, PART2, SKILL_OF, TALKS, type ListeningSource } from "./data";

const RECENT = 20;

export interface PartStat {
  source: ListeningSource;
  /** Số mục khác nhau đã làm (Part 3/4 tính theo bài). */
  done: number;
  total: number;
  /** Tỉ lệ đúng của tối đa 20 câu gần nhất; null nếu chưa làm. */
  accuracy: number | null;
  answered: number;
}

export const TOTALS: Record<ListeningSource, number> = {
  part1: PART1.length,
  part2: PART2.length,
  part3: TALKS.filter((t) => t.part === 3).length,
  part4: TALKS.filter((t) => t.part === 4).length,
  dictation: DICTATION.length,
};

const itemKey = (a: AnswerRow) => (a.source === "part3" || a.source === "part4" ? a.itemId.replace(/-\d+$/, "") : a.itemId);

export function partStats(answers: readonly AnswerRow[]): Record<ListeningSource, PartStat> {
  const out = {} as Record<ListeningSource, PartStat>;
  for (const source of Object.keys(TOTALS) as ListeningSource[]) {
    const rows = answers.filter((a) => a.source === source).sort((a, b) => b.at - a.at);
    const recent = rows.slice(0, RECENT);
    out[source] = {
      source,
      done: new Set(rows.map(itemKey)).size,
      total: TOTALS[source],
      accuracy: recent.length ? recent.filter((r) => r.correct).length / recent.length : null,
      answered: rows.length,
    };
  }
  return out;
}

export interface SkillStat {
  skill: string;
  total: number;
  accuracy: number;
}

/** Tỉ lệ đúng theo dạng câu hỏi (10 câu gần nhất mỗi dạng), dạng yếu nhất trước; cần ít nhất 3 câu. */
export function skillStats(answers: readonly AnswerRow[]): SkillStat[] {
  const by = new Map<string, AnswerRow[]>();
  for (const a of [...answers].sort((x, y) => y.at - x.at)) {
    const skill = SKILL_OF.get(a.itemId);
    if (!skill) continue;
    const list = by.get(skill) ?? [];
    if (list.length < 10) list.push(a);
    by.set(skill, list);
  }
  return [...by.entries()]
    .filter(([, rows]) => rows.length >= 3)
    .map(([skill, rows]) => ({ skill, total: rows.length, accuracy: rows.filter((r) => r.correct).length / rows.length }))
    .sort((a, b) => a.accuracy - b.accuracy);
}

const ORDER: ListeningSource[] = ["part1", "part2", "part3", "part4"];
export const PART_LABELS: Record<ListeningSource, string> = {
  part1: "Part 1: Mô tả ảnh",
  part2: "Part 2: Hỏi đáp",
  part3: "Part 3: Hội thoại",
  part4: "Part 4: Bài nói",
  dictation: "Chép chính tả",
};

/**
 * Bài nghe gợi ý cho hôm nay: part có tỉ lệ đúng dưới 60% trước, rồi part còn nhiều bài chưa làm
 * (chặng 1 chỉ gợi ý Part 1-2, Part 3-4 từ chặng 2).
 */
export function nextListening(stats: Record<ListeningSource, PartStat>, stage: number): ListeningSource {
  const parts = stage <= 1 ? ORDER.slice(0, 2) : ORDER;
  const weak = parts.find((p) => stats[p].answered >= 5 && (stats[p].accuracy ?? 1) < 0.6);
  if (weak) return weak;
  const fresh = parts.map((p) => ({ p, left: 1 - stats[p].done / stats[p].total })).sort((a, b) => b.left - a.left);
  return fresh[0].left > 0 ? fresh[0].p : "dictation";
}
