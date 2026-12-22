/**
 * Chấm đề thi thử và ƯỚC LƯỢNG điểm. Bảng quy đổi do dự án tự lập (nội suy tuyến tính giữa các mốc),
 * không phải bảng của ETS; điểm thật còn phụ thuộc độ khó từng đề. Chỉ dùng để theo dõi tiến bộ.
 */
import type { ExamPaper, ExamPart } from "./paper";

/** Mốc (số câu đúng / 100 → điểm thang 5-495). Nghe thường được điểm cao hơn Đọc với cùng số câu đúng. */
export const LISTENING_TABLE: [number, number][] = [
  [0, 5],
  [10, 35],
  [20, 85],
  [30, 135],
  [40, 185],
  [50, 235],
  [60, 290],
  [70, 345],
  [80, 400],
  [90, 455],
  [96, 495],
];
export const READING_TABLE: [number, number][] = [
  [0, 5],
  [10, 20],
  [20, 60],
  [30, 105],
  [40, 155],
  [50, 205],
  [60, 260],
  [70, 315],
  [80, 375],
  [90, 435],
  [97, 495],
];

/** Quy đổi số câu đúng (0-100) ra điểm ước lượng, làm tròn đến 5 như thang thật. */
export function scaled(raw: number, table: [number, number][]): number {
  const r = Math.max(0, Math.min(100, raw));
  let score = table[table.length - 1][1];
  for (let i = 1; i < table.length; i += 1) {
    const [x0, y0] = table[i - 1];
    const [x1, y1] = table[i];
    if (r <= x1) {
      score = y0 + ((y1 - y0) * (r - x0)) / (x1 - x0);
      break;
    }
  }
  return Math.max(5, Math.min(495, Math.round(score / 5) * 5));
}

export interface Tally {
  key: string;
  correct: number;
  total: number;
}

export interface ExamResult {
  listeningRaw: number;
  readingRaw: number;
  listening: number;
  reading: number;
  total: number;
  answered: number;
  byPart: { part: ExamPart; correct: number; total: number }[];
  /** Chủ điểm ngữ pháp có câu sai (Part 5/6), sai nhiều trước. */
  topics: Tally[];
  /** Chủ đề từ vựng, tỉ lệ đúng thấp trước. */
  groups: Tally[];
  /** Dạng câu hỏi (Nghe và Part 7), tỉ lệ đúng thấp trước. */
  skills: Tally[];
}

function tally(map: Map<string, Tally>, key: string, ok: boolean) {
  const t = map.get(key) ?? { key, correct: 0, total: 0 };
  t.total += 1;
  if (ok) t.correct += 1;
  map.set(key, t);
}

const byWeakness = (a: Tally, b: Tally) => a.correct / a.total - b.correct / b.total || b.total - a.total;

/** Chấm: `answers` là số câu → chỉ số phương án đã chọn (câu bỏ trống tính sai). */
export function scoreExam(paper: ExamPaper, answers: Record<number, number>): ExamResult {
  let listeningRaw = 0;
  let readingRaw = 0;
  let answered = 0;
  const parts = new Map<ExamPart, { correct: number; total: number }>();
  const topics = new Map<string, Tally>();
  const groups = new Map<string, Tally>();
  const skills = new Map<string, Tally>();
  for (const q of paper.questions) {
    const picked = answers[q.n];
    if (picked !== undefined) answered += 1;
    const ok = picked === q.correctIndex;
    if (ok) {
      if (q.part <= 4) listeningRaw += 1;
      else readingRaw += 1;
    }
    const p = parts.get(q.part) ?? { correct: 0, total: 0 };
    p.total += 1;
    if (ok) p.correct += 1;
    parts.set(q.part, p);
    for (const t of q.topics) tally(topics, t, ok);
    if (q.group) tally(groups, q.group, ok);
    if (q.skill) tally(skills, q.skill, ok);
  }
  const listening = scaled(listeningRaw, LISTENING_TABLE);
  const reading = scaled(readingRaw, READING_TABLE);
  return {
    listeningRaw,
    readingRaw,
    listening,
    reading,
    total: listening + reading,
    answered,
    byPart: ([1, 2, 3, 4, 5, 6, 7] as ExamPart[]).map((part) => ({ part, ...(parts.get(part) ?? { correct: 0, total: 0 }) })),
    topics: [...topics.values()].filter((t) => t.correct < t.total).sort((a, b) => b.total - b.correct - (a.total - a.correct) || byWeakness(a, b)),
    groups: [...groups.values()].sort(byWeakness),
    skills: [...skills.values()].sort(byWeakness),
  };
}
