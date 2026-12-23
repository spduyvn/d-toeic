/**
 * Sinh lượt luyện ngữ pháp và Part 5/6: bài tập của một chủ điểm, bộ câu Part 5, một đoạn Part 6.
 * Hàm thuần, nhận rng để tái lập được. Phương án luôn được xáo (trong nội dung đáp án đúng có thể đứng đầu).
 */
import type { Part6Item } from "@/lib/content/schema";
import { shuffle } from "@/lib/random";
import { blankId, getTopic, PART5, PART6 } from "./data";
import type { TopicStat } from "./stats";
import { isWeak } from "./stats";

export type PracticeSource = "grammar" | "part5" | "part6";

export interface PracticeQuestion {
  /** Mã mục: mã bài tập, mã câu Part 5 hoặc mã chỗ trống Part 6 (p6-...-n). */
  id: string;
  source: PracticeSource;
  /** Câu có "_____" (bài tập, Part 5) hoặc "Chỗ trống [n]" (Part 6). */
  prompt: string;
  options: string[];
  correctIndex: number;
  why: string;
  topics: string[];
  /** Part 6: mã đoạn và số thứ tự chỗ trống. */
  passageId?: string;
  blank?: number;
}

/** Xáo phương án, trả về vị trí mới của đáp án. */
export function shuffleOptions(options: readonly string[], answer: number, rng: () => number): { options: string[]; correctIndex: number } {
  const order = shuffle(options.map((_, i) => i), rng);
  return { options: order.map((i) => options[i]), correctIndex: order.indexOf(answer) };
}

/** Toàn bộ bài tập của một chủ điểm, thứ tự và phương án được xáo. */
export function topicDrill(topicId: string, rng: () => number): PracticeQuestion[] {
  const t = getTopic(topicId);
  if (!t) return [];
  return shuffle(t.exercises, rng).map((e) => ({ id: e.id, source: "grammar", prompt: e.q, ...shuffleOptions(e.options, e.answer, rng), why: e.why, topics: [t.id] }));
}

export interface Part5Options {
  count: number;
  /** Chỉ lấy câu của chủ điểm này. */
  topic?: string;
  /** Thống kê theo chủ điểm: có thì ưu tiên câu thuộc chủ điểm yếu. */
  stats?: Map<string, TopicStat>;
  /** Số lần đã trả lời từng câu (mã → số lần): ưu tiên câu chưa làm. */
  seen?: Map<string, number>;
  /** Mã các câu đang ở sổ lỗi: để dành, vì sổ lỗi sẽ hỏi lại đúng ngày. */
  waiting?: Set<string>;
}

/**
 * Chọn câu Part 5. Điểm ưu tiên: câu thuộc chủ điểm yếu, câu chưa làm; cùng điểm thì ngẫu nhiên.
 * Câu đang ở sổ lỗi xếp cuối (chỉ dùng khi thiếu câu): gặp lại quá sớm thì nhớ đáp án chứ không nhớ bài.
 */
export function pickPart5(rng: () => number, o: Part5Options): PracticeQuestion[] {
  const pool = o.topic ? PART5.filter((p) => p.topics.includes(o.topic!)) : PART5;
  const score = (id: string, topics: string[]) => {
    let s = 0;
    if (o.waiting?.has(id)) s -= 4;
    if (o.stats && topics.some((t) => isWeak(o.stats!.get(t)))) s += 2;
    if (!o.seen?.get(id)) s += 1;
    return s;
  };
  const ranked = shuffle(pool, rng)
    .map((p) => ({ p, s: score(p.id, p.topics) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, o.count);
  return shuffle(ranked, rng).map(({ p }) => ({ id: p.id, source: "part5", prompt: p.q, ...shuffleOptions(p.options, p.answer, rng), why: p.why, topics: p.topics }));
}

/** Câu hỏi của một đoạn Part 6, theo thứ tự chỗ trống. */
export function passageQuestions(p: Part6Item, rng: () => number): PracticeQuestion[] {
  return p.blanks.map((b, i) => ({
    id: blankId(p.id, i + 1),
    source: "part6",
    prompt: `Chỗ trống [${i + 1}]`,
    ...shuffleOptions(b.options, b.answer, rng),
    why: b.why,
    topics: b.topics,
    passageId: p.id,
    blank: i + 1,
  }));
}

/** Chọn một đoạn Part 6: ưu tiên đoạn chưa làm, rồi đoạn có chỗ trống thuộc chủ điểm đang luyện. */
export function pickPassage(rng: () => number, o: { topic?: string; seen?: Map<string, number> } = {}): Part6Item {
  const pool = o.topic ? PART6.filter((p) => p.blanks.some((b) => b.topics.includes(o.topic!))) : PART6;
  const timesSeen = (p: Part6Item) => p.blanks.reduce((n, _, i) => n + (o.seen?.get(blankId(p.id, i + 1)) ?? 0), 0);
  const ranked = shuffle(pool.length ? pool : PART6, rng).sort((a, b) => timesSeen(a) - timesSeen(b));
  return ranked[0];
}

/**
 * Gợi ý học lại sau một lượt: các chủ điểm của câu làm sai, nhiều câu sai trước.
 * Câu không có nhãn (chọn từ theo nghĩa) không tạo gợi ý.
 */
export function reviewSuggestions(results: { topics: string[]; correct: boolean }[]): { topic: string; wrong: number; total: number }[] {
  const m = new Map<string, { wrong: number; total: number }>();
  for (const r of results)
    for (const t of r.topics) {
      const s = m.get(t) ?? { wrong: 0, total: 0 };
      s.total += 1;
      if (!r.correct) s.wrong += 1;
      m.set(t, s);
    }
  return [...m]
    .filter(([, s]) => s.wrong > 0)
    .map(([topic, s]) => ({ topic, ...s }))
    .sort((a, b) => b.wrong - a.wrong || b.wrong / b.total - a.wrong / a.total);
}

/**
 * Lượt ôn chủ điểm yếu: với tối đa 3 chủ điểm yếu nhất, lấy 2 bài tập và 3 câu Part 5 mỗi chủ điểm
 * (tránh câu đang ở sổ lỗi), bỏ câu trùng, xáo thứ tự.
 */
export function weakReview(weak: readonly string[], rng: () => number, o: Omit<Part5Options, "count" | "topic"> = {}): PracticeQuestion[] {
  const out = new Map<string, PracticeQuestion>();
  for (const t of weak.slice(0, 3)) {
    for (const q of topicDrill(t, rng).slice(0, 2)) out.set(q.id, q);
    for (const q of pickPart5(rng, { ...o, count: 3, topic: t })) out.set(q.id, q);
  }
  return shuffle([...out.values()], rng);
}
