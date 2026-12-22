/** Thống kê phần Đọc theo bốn kiểu bài luyện và gợi ý bài nên luyện tiếp. */
import type { AnswerRow } from "@/db/schema";
import { PART5, PART6 } from "@/lib/grammar/data";
import { isMulti, PART7 } from "./data";

export type ReadingMode = "part5" | "part6" | "don" | "ghep";
const RECENT = 20;
const MULTI = new Set(PART7.filter(isMulti).map((p) => p.id));

export const READING_TOTALS: Record<ReadingMode, number> = { part5: PART5.length, part6: PART6.length, don: PART7.length - MULTI.size, ghep: MULTI.size };

export interface ReadingStat {
  /** Số câu Part 5, đoạn Part 6 hoặc bộ Part 7 khác nhau đã làm. */
  done: number;
  total: number;
  /** Tỉ lệ đúng của tối đa 20 câu gần nhất; null nếu chưa làm. */
  accuracy: number | null;
  answered: number;
}

const setOf = (a: AnswerRow) => a.itemId.replace(/-\d+$/, "");

function modeOf(a: AnswerRow): ReadingMode | null {
  if (a.source === "part5" || a.source === "part6") return a.source;
  if (a.source === "part7") return MULTI.has(setOf(a)) ? "ghep" : "don";
  return null;
}

export function readingStats(answers: readonly AnswerRow[]): Record<ReadingMode, ReadingStat> {
  const out = {} as Record<ReadingMode, ReadingStat>;
  for (const mode of Object.keys(READING_TOTALS) as ReadingMode[]) {
    const rows = answers.filter((a) => modeOf(a) === mode).sort((a, b) => b.at - a.at);
    const recent = rows.slice(0, RECENT);
    out[mode] = {
      done: new Set(rows.map((a) => (mode === "part5" ? a.itemId : setOf(a)))).size,
      total: READING_TOTALS[mode],
      accuracy: recent.length ? recent.filter((r) => r.correct).length / recent.length : null,
      answered: rows.length,
    };
  }
  return out;
}

/** Kiểu bài yếu (đúng dưới 60% khi đã làm từ 5 câu): cần luyện thêm trước. */
export const isWeakMode = (s: ReadingStat) => s.answered >= 5 && (s.accuracy ?? 1) < 0.6;

/** Bài đọc nên luyện tiếp: kiểu yếu trước, rồi kiểu còn nhiều bài chưa làm nhất. Bài ghép chỉ gợi ý từ chặng 3. */
export function nextReading(stats: Record<ReadingMode, ReadingStat>, stage: number): ReadingMode {
  const modes: ReadingMode[] = stage >= 3 ? ["part5", "part6", "don", "ghep"] : ["part5", "part6", "don"];
  const weak = modes.find((m) => isWeakMode(stats[m]));
  if (weak) return weak;
  return modes.map((m) => ({ m, left: 1 - stats[m].done / stats[m].total })).sort((a, b) => b.left - a.left)[0].m;
}
