/**
 * Tiến độ theo lộ trình: mục tiêu từng chặng, điểm dự đoán, cảnh báo bỏ bê kỹ năng, kế hoạch học theo ngày
 * và huy hiệu. Tất cả là hàm thuần trên nhật ký câu trả lời, thẻ từ và kết quả thi.
 */
import type { IconName } from "@/lib/icons";
import type { GrammarTopic, Word } from "@/lib/content/schema";
import { dayKey } from "@/lib/date";
import { LISTENING_TABLE, READING_TABLE, scaled } from "@/lib/exam/score";
import { topicStats, topicStatus } from "@/lib/grammar/stats";
import { masteryOf, type StoredCard } from "@/lib/srs/card";
import type { Skill } from "@/lib/skills";

export interface AnswerLike {
  at: number;
  day: string;
  source: string;
  itemId: string;
  correct: boolean;
}

/** Kỹ năng của mỗi nguồn câu trả lời (đề thi thử và bài kiểm tra không tính vào kỹ năng nào). */
export const SKILL_OF_SOURCE: Record<string, Skill> = {
  vocab: "vocab",
  grammar: "grammar",
  part5: "grammar",
  part6: "grammar",
  part1: "listening",
  part2: "listening",
  part3: "listening",
  part4: "listening",
  dictation: "listening",
  part7: "reading",
};

const LISTENING_PARTS = new Set(["part1", "part2", "part3", "part4"]);
const READING_PARTS = new Set(["part5", "part6", "part7"]);
const MS_DAY = 86_400_000;

// ===== Mục tiêu chặng =====

export interface Goal {
  skill: Skill;
  /** 0-1. */
  value: number;
  detail: string;
}

/** Tỉ lệ đúng cần đạt ở Nghe/Đọc (30 câu gần nhất) theo chặng. */
export const ACCURACY_TARGET: Record<number, number> = { 1: 0.6, 2: 0.65, 3: 0.7, 4: 0.75 };
const MIN_ANSWERS = 20;
const VOCAB_TARGET = 0.8;

function recentAccuracy(answers: readonly AnswerLike[], parts: Set<string>, n = 30) {
  const rows = answers.filter((a) => parts.has(a.source)).sort((a, b) => a.at - b.at).slice(-n);
  return { count: rows.length, acc: rows.length ? rows.filter((a) => a.correct).length / rows.length : 0 };
}

/** Bốn mục tiêu của chặng `stage`: từ của chặng đã biết, chủ điểm của chặng đã vững, độ chính xác Nghe và Đọc. */
export function stageGoals(stage: number, o: { words: readonly Word[]; cards: readonly StoredCard[]; topics: readonly GrammarTopic[]; answers: readonly AnswerLike[] }): Goal[] {
  const byId = new Map(o.cards.map((c) => [c.wordId, c]));
  const words = o.words.filter((w) => w.stage === stage);
  const known = words.filter((w) => {
    const m = masteryOf(byId.get(w.id));
    return m === "known" || m === "mastered";
  }).length;
  const vocabShare = words.length ? known / words.length : 1;

  // Chặng chưa có chủ điểm riêng thì xét các chủ điểm của chặng thấp hơn gần nhất.
  const topicStage = Math.max(0, ...o.topics.filter((t) => t.stage <= stage).map((t) => t.stage));
  const topics = o.topics.filter((t) => t.stage === topicStage);
  const stats = topicStats(o.answers);
  const solid = topics.filter((t) => topicStatus(stats.get(t.id)) === "solid").length;

  const target = ACCURACY_TARGET[stage] ?? 0.7;
  const skillGoal = (parts: Set<string>, skill: Skill): Goal => {
    const r = recentAccuracy(o.answers, parts);
    const value = Math.min(1, r.count / MIN_ANSWERS) * Math.min(1, r.acc / target);
    const detail = r.count < MIN_ANSWERS ? `Mới làm ${r.count}/${MIN_ANSWERS} câu` : `Đúng ${Math.round(r.acc * 100)}% trong 30 câu gần nhất (cần ${Math.round(target * 100)}%)`;
    return { skill, value, detail };
  };

  return [
    { skill: "vocab", value: Math.min(1, vocabShare / VOCAB_TARGET), detail: `Biết ${known}/${words.length} từ của chặng (cần ${Math.round(VOCAB_TARGET * 100)}%)` },
    { skill: "grammar", value: topics.length ? solid / topics.length : 1, detail: `${solid}/${topics.length} chủ điểm${topicStage === stage ? "" : ` chặng ${topicStage}`} đã vững` },
    skillGoal(LISTENING_PARTS, "listening"),
    skillGoal(READING_PARTS, "reading"),
  ];
}

/** Nên làm bài kiểm tra cuối chặng khi trung bình các mục tiêu từ 70%. */
export const readyForStageTest = (goals: readonly Goal[]) => goalsAverage(goals) >= 0.7;

/** Đã đi được bao nhiêu phần chặng (0-1): trung bình bốn mục tiêu. */
export const goalsAverage = (goals: readonly Goal[]) => (goals.length ? goals.reduce((s, g) => s + g.value, 0) / goals.length : 0);

/** Mục tiêu còn xa nhất (bằng nhau thì lấy mục đứng trước). */
export const weakestGoal = (goals: readonly Goal[]): Goal | undefined => goals.reduce<Goal | undefined>((w, g) => (!w || g.value < w.value ? g : w), undefined);

// ===== Điểm dự đoán =====

export interface Prediction {
  listening: number;
  reading: number;
  total: number;
  basis: "exam" | "practice" | "placement" | "none";
}

export interface ExamScore {
  at: number;
  listening: number;
  reading: number;
}

/** Điểm giữa của chặng, dùng khi chưa có dữ liệu luyện. */
const STAGE_MID: Record<number, number> = { 1: 150, 2: 325, 3: 475, 4: 600 };

/**
 * Ước lượng điểm hiện tại. Đề thi thử trong 30 ngày gần nhất nặng nhất (60%); phần còn lại từ độ chính xác
 * 60 câu luyện gần nhất mỗi kỹ năng, quy đổi bằng bảng của đề thi thử rồi nhân hệ số theo chặng (câu luyện
 * ở chặng thấp dễ hơn đề thật). Chưa có gì thì dùng điểm xếp lớp hoặc điểm giữa của chặng.
 */
export function predictScore(o: { answers: readonly AnswerLike[]; exams: readonly ExamScore[]; stage: number; placementScore?: number; now: number }): Prediction {
  const ease = { 1: 0.7, 2: 0.8, 3: 0.9, 4: 1 }[o.stage] ?? 1;
  const l = recentAccuracy(o.answers, LISTENING_PARTS, 60);
  const r = recentAccuracy(o.answers, READING_PARTS, 60);
  const enough = l.count >= MIN_ANSWERS && r.count >= MIN_ANSWERS;
  const practice = enough ? { listening: scaled(l.acc * 100 * ease, LISTENING_TABLE), reading: scaled(r.acc * 100 * ease, READING_TABLE) } : null;
  const exam = [...o.exams].filter((e) => o.now - e.at <= 30 * MS_DAY).sort((a, b) => b.at - a.at)[0];
  const round5 = (x: number) => Math.max(5, Math.min(495, Math.round(x / 5) * 5));
  const pack = (listening: number, reading: number, basis: Prediction["basis"]): Prediction => ({ listening: round5(listening), reading: round5(reading), total: round5(listening) + round5(reading), basis });
  if (exam && practice) return pack(0.6 * exam.listening + 0.4 * practice.listening, 0.6 * exam.reading + 0.4 * practice.reading, "exam");
  if (exam) return pack(exam.listening, exam.reading, "exam");
  if (practice) return pack(practice.listening, practice.reading, "practice");
  const base = o.placementScore ?? null;
  if (base !== null) return pack(base * 0.55, base * 0.45, "placement");
  const mid = STAGE_MID[o.stage] ?? 150;
  return { ...pack(mid * 0.55, mid * 0.45, "none") };
}

// ===== Cảnh báo bỏ bê =====

export interface Neglect {
  skill: Skill;
  /** Số ngày chưa luyện; null là chưa luyện bao giờ. */
  days: number | null;
}

export const NEGLECT_DAYS = 3;

/**
 * Kỹ năng bị bỏ quên: người học vẫn học trong 3 ngày qua nhưng kỹ năng này 3 ngày trở lên chưa đụng tới
 * (hoặc chưa bao giờ, khi đã học ít nhất 3 ngày). Lâu nhất trước.
 */
export function neglectedSkills(answers: readonly AnswerLike[], now: number): Neglect[] {
  const last = new Map<Skill, number>();
  const days = new Set<string>();
  for (const a of answers) {
    days.add(a.day);
    const s = SKILL_OF_SOURCE[a.source];
    if (s) last.set(s, Math.max(last.get(s) ?? 0, a.at));
  }
  const latest = Math.max(0, ...last.values());
  if (!latest || now - latest > NEGLECT_DAYS * MS_DAY) return [];
  const out: Neglect[] = [];
  for (const skill of ["vocab", "grammar", "listening", "reading"] as Skill[]) {
    const at = last.get(skill);
    if (at === undefined) {
      if (days.size >= NEGLECT_DAYS) out.push({ skill, days: null });
      continue;
    }
    const d = Math.floor((startOfDay(now) - startOfDay(at)) / MS_DAY);
    if (d >= NEGLECT_DAYS) out.push({ skill, days: d });
  }
  return out.sort((a, b) => (b.days ?? 999) - (a.days ?? 999));
}

function startOfDay(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// ===== Kế hoạch theo ngày =====

export interface Task {
  skill: Skill;
  minutes: number;
  done: boolean;
}

export interface PlanInput {
  minutes: number;
  /** Số thẻ ôn và từ mới cần làm hôm nay. */
  vocabReview: number;
  vocabNew: number;
  answers: readonly AnswerLike[];
  now: number;
}

/** Câu cần làm trong ngày để coi là xong việc của kỹ năng (từ vựng xong khi hết thẻ). */
export const DONE_ANSWERS: Record<Exclude<Skill, "vocab">, number> = { grammar: 8, listening: 6, reading: 3 };
const TASK_MINUTES: Record<Exclude<Skill, "vocab">, number> = { grammar: 10, listening: 8, reading: 8 };

/**
 * Việc hôm nay theo thời gian có: từ vựng (khoảng 20 giây một thẻ ôn, 45 giây một từ mới, tối đa nửa quỹ giờ),
 * rồi ngữ pháp, nghe, đọc mỗi việc 8-10 phút. Không đủ giờ thì bỏ kỹ năng vừa luyện gần đây nhất,
 * giữ kỹ năng lâu chưa luyện. Luôn có ít nhất một việc. Danh sách tính từ tình trạng đầu ngày (thứ tự theo các ngày
 * trước, giờ từ vựng gồm cả phần đã làm), nên làm xong một việc không làm việc khác mọc thêm.
 */
export function dailyTasks(p: PlanInput): Task[] {
  const today = dayKey(new Date(p.now));
  const todayCount = (skill: Skill) => p.answers.filter((a) => a.day === today && SKILL_OF_SOURCE[a.source] === skill).length;
  const lastAt = (skill: Skill) => Math.max(0, ...p.answers.filter((a) => a.day !== today && SKILL_OF_SOURCE[a.source] === skill).map((a) => a.at));

  const vocabLeft = p.vocabReview * 20 + p.vocabNew * 45;
  const capped = (seconds: number) => Math.min(Math.ceil(seconds / 60), Math.ceil(p.minutes / 2));
  const vocabMin = capped(vocabLeft);
  const tasks: Task[] = [];
  let left = p.minutes - capped(vocabLeft + todayCount("vocab") * 20);
  if (vocabMin > 0) {
    tasks.push({ skill: "vocab", minutes: vocabMin, done: false });
  } else {
    tasks.push({ skill: "vocab", minutes: 0, done: true });
  }
  const others = (["grammar", "listening", "reading"] as const).slice().sort((a, b) => lastAt(a) - lastAt(b));
  for (const skill of others) {
    const m = TASK_MINUTES[skill];
    const done = todayCount(skill) >= DONE_ANSWERS[skill];
    if (left >= m || done || tasks.filter((t) => t.skill !== "vocab").length === 0) {
      tasks.push({ skill, minutes: m, done });
      left -= m;
    }
  }
  const order: Skill[] = ["vocab", "grammar", "listening", "reading"];
  return tasks.sort((a, b) => order.indexOf(a.skill) - order.indexOf(b.skill));
}

// ===== Huy hiệu =====

export interface Badge {
  id: string;
  icon: IconName;
  name: string;
  desc: string;
  earned: boolean;
  /** Tiến độ 0-1 tới huy hiệu (khi chưa đạt). */
  progress: number;
}

export interface BadgeInput {
  streak: number;
  knownWords: number;
  placementDone: boolean;
  stagesPassed: readonly number[];
  examTotals: readonly number[];
  solidTopics: number;
}

export function badges(i: BadgeInput): Badge[] {
  const bestExam = Math.max(0, ...i.examTotals);
  const n = (id: string, icon: IconName, name: string, desc: string, value: number, goal: number): Badge => ({ id, icon, name, desc, earned: value >= goal, progress: Math.min(1, value / goal) });
  return [
    n("xep-lop", "compass", "Bắt đầu", "Làm bài xếp lớp", i.placementDone ? 1 : 0, 1),
    n("chuoi-3", "flame", "Ba ngày", "Học 3 ngày liên tiếp", i.streak, 3),
    n("chuoi-7", "flame", "Một tuần", "Học 7 ngày liên tiếp", i.streak, 7),
    n("chuoi-30", "medal", "Một tháng", "Học 30 ngày liên tiếp", i.streak, 30),
    n("tu-100", "vocab", "100 từ", "Biết 100 từ", i.knownWords, 100),
    n("tu-300", "vocab", "300 từ", "Biết 300 từ", i.knownWords, 300),
    n("tu-600", "vocab", "600 từ", "Biết 600 từ", i.knownWords, 600),
    n("ngu-phap-5", "grammar", "Năm chủ điểm", "Vững 5 chủ điểm ngữ pháp", i.solidTopics, 5),
    n("thi-thu", "timer", "Thi thử", "Làm xong một đề thi thử", i.examTotals.length, 1),
    ...[1, 2, 3, 4].map((s) => n(`chang-${s}`, "graduation", `Qua chặng ${s}`, `Đạt bài kiểm tra cuối chặng ${s}`, i.stagesPassed.includes(s) ? 1 : 0, 1)),
    ...[300, 450, 550, 650].map((m) => n(`diem-${m}`, "target", `Mốc ${m}`, `Đạt ${m} điểm (ước lượng) ở một đề thi thử`, bestExam, m)),
  ];
}

/** Chia huy hiệu để hiện: đã đạt, ba cái gần đạt nhất, và phần còn lại (giữ thứ tự gốc). */
export function splitBadges(all: readonly Badge[], near = 3) {
  const open = all.filter((b) => !b.earned);
  const next = open.slice().sort((a, b) => b.progress - a.progress).slice(0, near);
  return { earned: all.filter((b) => b.earned), next, rest: open.filter((b) => !next.includes(b)) };
}

// ===== Lịch học =====

export interface CalendarDay {
  day: string;
  answers: number;
  /** none: không học; some: có học; goal: đạt mục tiêu câu của ngày; future: ngày chưa tới. */
  level: "none" | "some" | "goal" | "future";
}

/** Lịch `weeks` tuần gần nhất, mỗi tuần từ thứ Hai, tuần cuối là tuần này. Ngày có hoạt động nhưng không có câu nào vẫn là "some". */
export function studyCalendar(o: { answers: readonly { day: string }[]; activeDays: readonly string[]; goal: number; now: number; weeks?: number }): CalendarDay[][] {
  const count = new Map<string, number>();
  for (const a of o.answers) count.set(a.day, (count.get(a.day) ?? 0) + 1);
  const active = new Set(o.activeDays);
  const weeks = o.weeks ?? 5;
  const today = new Date(o.now);
  const fromMonday = (today.getDay() + 6) % 7;
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const offset = (w - weeks + 1) * 7 + d - fromMonday;
      const day = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12));
      const answers = count.get(day) ?? 0;
      const level = offset > 0 ? "future" : answers >= Math.max(1, o.goal) ? "goal" : answers > 0 || active.has(day) ? "some" : "none";
      return { day, answers, level } as CalendarDay;
    }),
  );
}

// ===== Việc nổi bật của trang Hôm nay =====

export type Focus = { kind: "placement" } | { kind: "mistakes" } | { kind: "task"; task: Task } | { kind: "stage-test" } | { kind: "done" };

/**
 * Một việc duy nhất nên bấm trước: người mới toanh thì xếp lớp; có câu sai đến hạn trong phần hôm nay thì ôn
 * trước khi học mới; còn lại là việc đầu tiên chưa xong trong ngày;
 * xong hết thì kiểm tra cuối chặng nếu đã đủ mục tiêu.
 */
export function todayFocus(i: { placed: boolean; hasAnswers: boolean; tasks: readonly Task[]; ready: boolean; mistakes?: number }): Focus {
  if (!i.placed && !i.hasAnswers) return { kind: "placement" };
  if (i.mistakes) return { kind: "mistakes" };
  const task = i.tasks.find((t) => !t.done);
  if (task) return { kind: "task", task };
  return i.ready ? { kind: "stage-test" } : { kind: "done" };
}
