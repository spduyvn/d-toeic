/**
 * Đề thi thử 200 câu theo cấu trúc chuẩn TOEIC L&R. Đề được chọn từ ngân hàng câu (ưu tiên câu ít gặp),
 * lưu bằng danh sách mã bài và hạt giống; từ đó dựng lại đúng đề, đúng thứ tự phương án.
 */
import type { Part1Item, Part2Item, Part5Item, Part6Item, Part7Item } from "@/lib/content/schema";
import { blankId, PART5, PART6 } from "@/lib/grammar/data";
import { shuffleOptions } from "@/lib/grammar/practice";
import { PART1, PART2, TALKS, talkQuestionId, type Talk } from "@/lib/listening/data";
import { hashString, seeded, shuffle } from "@/lib/random";
import { isMulti, p7QuestionId, PART7, readingOptions } from "@/lib/reading/data";

export type ExamPart = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Số câu mỗi part của đề chuẩn. */
export const PART_QUESTIONS: Record<ExamPart, number> = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
export const EXAM_MINUTES = 120;
/** Phần Nghe của đề thật kéo dài khoảng 45 phút; Đọc 75 phút. */
export const LISTENING_MINUTES = 45;
export const isListening = (part: ExamPart) => part <= 4;

export type ExamUnit =
  | { kind: "p1"; part: 1; id: string; item: Part1Item; first: number }
  | { kind: "p2"; part: 2; id: string; item: Part2Item; first: number }
  | { kind: "talk"; part: 3 | 4; id: string; talk: Talk; first: number }
  | { kind: "p5"; part: 5; id: string; item: Part5Item; first: number }
  | { kind: "p6"; part: 6; id: string; item: Part6Item; first: number }
  | { kind: "p7"; part: 7; id: string; item: Part7Item; first: number };

export interface ExamQuestion {
  /** Số câu 1-200. */
  n: number;
  part: ExamPart;
  /** Mã câu trong ngân hàng (giống mã dùng khi luyện). */
  qid: string;
  unitId: string;
  /** Câu hỏi in ra (Part 1/2 không in). */
  prompt?: string;
  /** Lời nói cần hiện khi xem lại (câu hỏi Part 2). */
  script?: string;
  options: string[];
  correctIndex: number;
  why: string;
  /** Chủ điểm ngữ pháp (Part 5/6). */
  topics: string[];
  /** Chủ đề từ vựng (nhóm) nếu biết. */
  group?: string;
  skill?: string;
}

export interface ExamPaper {
  units: ExamUnit[];
  questions: ExamQuestion[];
}

const unitSize = (u: ExamUnit): number =>
  u.kind === "p1" || u.kind === "p2" || u.kind === "p5" ? 1 : u.kind === "talk" ? u.talk.questions.length : u.kind === "p6" ? u.item.blanks.length : u.item.questions.length;

/** Tìm mã bài trong ngân hàng. */
type UnitData = ExamUnit extends infer U ? (U extends ExamUnit ? Omit<U, "first"> : never) : never;

function findUnit(id: string): UnitData | null {
  if (id.startsWith("p1-")) {
    const item = PART1.find((p) => p.id === id);
    return item ? { kind: "p1", part: 1, id, item } : null;
  }
  if (id.startsWith("p2-")) {
    const item = PART2.find((p) => p.id === id);
    return item ? { kind: "p2", part: 2, id, item } : null;
  }
  if (id.startsWith("p3-") || id.startsWith("p4-")) {
    const talk = TALKS.find((t) => t.id === id);
    return talk ? { kind: "talk", part: talk.part, id, talk } : null;
  }
  if (id.startsWith("p5-")) {
    const item = PART5.find((p) => p.id === id);
    return item ? { kind: "p5", part: 5, id, item } : null;
  }
  if (id.startsWith("p6-")) {
    const item = PART6.find((p) => p.id === id);
    return item ? { kind: "p6", part: 6, id, item } : null;
  }
  const item = PART7.find((p) => p.id === id);
  return item ? { kind: "p7", part: 7, id, item } : null;
}

const groupOfId = (id: string) => id.match(/^p[3-7]-([a-z]+)/)?.[1];

/** Dựng đề từ danh sách mã bài (theo thứ tự) và hạt giống. Báo lỗi nếu mã không còn trong ngân hàng. */
export function paperFromUnits(unitIds: readonly string[], seed: number): ExamPaper {
  const units: ExamUnit[] = [];
  const questions: ExamQuestion[] = [];
  let n = 1;
  for (const id of unitIds) {
    const found = findUnit(id);
    if (!found) throw new Error(`Không tìm thấy bài ${id} trong ngân hàng câu`);
    const u = { ...found, first: n } as ExamUnit;
    units.push(u);
    const rngFor = (qid: string) => seeded(seed ^ hashString(qid));
    const push = (q: Omit<ExamQuestion, "n" | "part" | "unitId">) => questions.push({ n: n++, part: u.part, unitId: id, ...q });
    switch (u.kind) {
      case "p1": {
        const s = shuffleOptions(u.item.statements, u.item.answer, rngFor(id));
        push({ qid: id, options: s.options, correctIndex: s.correctIndex, why: u.item.why, topics: [], skill: u.item.skill });
        break;
      }
      case "p2": {
        const s = shuffleOptions(u.item.responses, u.item.answer, rngFor(id));
        push({ qid: id, script: u.item.question, options: s.options, correctIndex: s.correctIndex, why: u.item.why, topics: [], skill: u.item.skill });
        break;
      }
      case "talk":
        u.talk.questions.forEach((q, i) => {
          const qid = talkQuestionId(id, i + 1);
          const s = shuffleOptions(q.options, q.answer, rngFor(qid));
          push({ qid, prompt: q.q, options: s.options, correctIndex: s.correctIndex, why: q.why, topics: [], group: groupOfId(id), skill: q.skill });
        });
        break;
      case "p5": {
        const s = shuffleOptions(u.item.options, u.item.answer, rngFor(id));
        push({ qid: id, prompt: u.item.q, options: s.options, correctIndex: s.correctIndex, why: u.item.why, topics: u.item.topics, group: u.item.group });
        break;
      }
      case "p6":
        u.item.blanks.forEach((b, i) => {
          const qid = blankId(id, i + 1);
          const s = shuffleOptions(b.options, b.answer, rngFor(qid));
          push({ qid, prompt: `Chỗ trống [${i + 1}]`, options: s.options, correctIndex: s.correctIndex, why: b.why, topics: b.topics, group: u.item.group });
        });
        break;
      case "p7":
        u.item.questions.forEach((q, i) => {
          const qid = p7QuestionId(id, i + 1);
          const s = readingOptions(q, rngFor(qid));
          push({ qid, prompt: q.q, options: s.options, correctIndex: s.correctIndex, why: q.why, topics: [], group: u.item.group, skill: q.skill });
        });
        break;
    }
    if (unitSize(u) === 0) throw new Error(`Bài ${id} không có câu hỏi`);
  }
  return { units, questions };
}

/** Chọn k bài theo thứ tự ưu tiên: ít gặp trước, cùng mức thì ngẫu nhiên. */
function leastSeen<T extends { id: string }>(pool: readonly T[], seen: Map<string, number>, k: number, rng: () => number): T[] {
  return shuffle(pool, rng)
    .sort((a, b) => (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0))
    .slice(0, k);
}

/** Chọn các bộ Part 7 đơn có tổng số câu đúng bằng `target`, ưu tiên bộ đứng trước trong danh sách. */
export function pickExactQuestions<T extends { id: string; questions: unknown[] }>(ordered: readonly T[], target: number): T[] | null {
  const picked: T[] = [];
  const dfs = (start: number, left: number): boolean => {
    if (left === 0) return true;
    for (let i = start; i < ordered.length; i += 1) {
      const size = ordered[i].questions.length;
      if (size > left) continue;
      picked.push(ordered[i]);
      if (dfs(i + 1, left - size)) return true;
      picked.pop();
    }
    return false;
  };
  return dfs(0, target) ? picked : null;
}

/** Số bộ ghép đôi / ghép ba của Part 7 trong đề chuẩn (5 câu mỗi bộ), phần còn lại là bài đơn. */
export const P7_MULTI = { kep: 2, ba: 3 } as const;

/**
 * Chọn mã bài cho một đề mới. `seen`: mã bài → số lần đã gặp (khi luyện và ở các đề trước).
 * Ngân hàng không đủ thì báo lỗi (validate-content và test đảm bảo luôn đủ).
 */
export function buildExamUnits(seed: number, seen: Map<string, number> = new Map()): string[] {
  const rng = seeded(seed);
  const need = (ok: boolean, what: string) => {
    if (!ok) throw new Error(`Ngân hàng câu không đủ cho ${what}`);
  };
  const p1 = leastSeen(PART1, seen, PART_QUESTIONS[1], rng);
  const p2 = leastSeen(PART2, seen, PART_QUESTIONS[2], rng);
  const p3 = leastSeen(TALKS.filter((t) => t.part === 3), seen, PART_QUESTIONS[3] / 3, rng);
  const p4 = leastSeen(TALKS.filter((t) => t.part === 4), seen, PART_QUESTIONS[4] / 3, rng);
  const p5 = leastSeen(PART5, seen, PART_QUESTIONS[5], rng);
  const p6 = leastSeen(PART6.filter((p) => p.blanks.length === 4), seen, PART_QUESTIONS[6] / 4, rng);
  const kep = leastSeen(PART7.filter((p) => p.format === "kep"), seen, P7_MULTI.kep, rng);
  const ba = leastSeen(PART7.filter((p) => p.format === "ba"), seen, P7_MULTI.ba, rng);
  const singleTarget = PART_QUESTIONS[7] - 5 * (P7_MULTI.kep + P7_MULTI.ba);
  // Thử ghép đủ số câu chỉ bằng bài ít gặp nhất, không được mới nới dần sang bài gặp nhiều hơn.
  const pool = leastSeen(PART7.filter((p) => !isMulti(p)), seen, Infinity, rng);
  const times = (p: { id: string }) => seen.get(p.id) ?? 0;
  let singles: Part7Item[] | null = null;
  for (const limit of new Set(pool.map(times))) {
    singles = pickExactQuestions(pool.filter((p) => times(p) <= limit), singleTarget);
    if (singles) break;
  }
  need(p1.length === 6 && p2.length === 25, "Part 1-2");
  need(p3.length === 13 && p4.length === 10, "Part 3-4");
  need(p5.length === 30 && p6.length === 4, "Part 5-6");
  need(kep.length === P7_MULTI.kep && ba.length === P7_MULTI.ba && singles !== null, "Part 7");
  // Thứ tự trong đề: các part liên tiếp; Part 7 bài đơn trước, rồi ghép đôi, ghép ba.
  return [...p1, ...p2, ...p3, ...p4, ...p5, ...p6, ...singles!, ...kep, ...ba].map((u) => u.id);
}

const UNIT_IDS = new Set<string>([...PART1, ...PART2, ...TALKS, ...PART5, ...PART6, ...PART7].map((u) => u.id));

/** Mã câu (khi luyện hoặc trong đề) → mã bài chứa nó, hoặc undefined nếu không thuộc ngân hàng đề. */
export function unitOf(qid: string): string | undefined {
  // Thử bỏ số câu trước: "p3-office-2" là câu 2 của bài "p3-office", dù cũng có bài mã "p3-office-2".
  const base = qid.replace(/-\d+$/, "");
  if (base !== qid && UNIT_IDS.has(base)) return base;
  return UNIT_IDS.has(qid) ? qid : undefined;
}

/** Số lần đã gặp mỗi bài (mỗi lần trả lời một câu tính một), để đề mới ưu tiên bài lạ. */
export function seenUnits(itemIds: Iterable<string>): Map<string, number> {
  const seen = new Map<string, number>();
  for (const id of itemIds) {
    const u = unitOf(id);
    if (u) seen.set(u, (seen.get(u) ?? 0) + 1);
  }
  return seen;
}
