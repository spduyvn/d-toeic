/**
 * Thẻ ôn tập của một từ: trạng thái FSRS (thư viện ts-fsrs) cộng thống kê đúng/sai theo kiểu câu.
 * Hàm thuần: nhận thẻ cũ, trả thẻ mới; thời gian là số mili giây để lưu thẳng vào IndexedDB.
 */
import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from "ts-fsrs";
import type { QuestionKind } from "@/lib/vocab/questions";

export interface KindStat {
  right: number;
  wrong: number;
}

/** Kiểu câu ghi trên thẻ: bảy kiểu trắc nghiệm và game Xếp chữ. */
export type CardKind = QuestionKind | "spell";

export interface StoredCard {
  wordId: string;
  // Trường FSRS (ts-fsrs Card), ngày đổi thành ms
  due: number;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review?: number;
  // Thống kê riêng của app
  right: number;
  wrong: number;
  kinds: Partial<Record<CardKind, KindStat>>;
  /** Lần đầu học từ này (ms), dùng đếm số từ mới mỗi ngày. */
  addedAt: number;
}

export { Rating, State };

export const DEFAULT_RETENTION = 0.9;
const MS_DAY = 86_400_000;

const schedulers = new Map<number, ReturnType<typeof fsrs>>();
function scheduler(retention: number) {
  const key = Math.round(retention * 1000);
  let f = schedulers.get(key);
  if (!f) {
    f = fsrs(generatorParameters({ request_retention: retention, enable_fuzz: false, enable_short_term: true, maximum_interval: 365 }));
    schedulers.set(key, f);
  }
  return f;
}

export function newCard(wordId: string, now: number): StoredCard {
  const c = createEmptyCard(new Date(now));
  return { ...fromFsrs(c), wordId, right: 0, wrong: 0, kinds: {}, addedAt: now };
}

function toFsrs(c: StoredCard): Card {
  return {
    due: new Date(c.due),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review ? new Date(c.last_review) : undefined,
  };
}

function fromFsrs(c: Card) {
  return {
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review?.getTime(),
  };
}

/** Quy câu trả lời ra mức đánh giá FSRS: sai → Again; đúng nhưng chậm → Hard; đúng → Good. `hard` có giá trị thì thay cho thời gian. */
export function gradeOf(correct: boolean, ms?: number, hard?: boolean): Grade {
  if (!correct) return Rating.Again;
  if (hard !== undefined) return hard ? Rating.Hard : Rating.Good;
  if (ms !== undefined && ms > 15_000) return Rating.Hard;
  return Rating.Good;
}

export interface AnswerInput {
  kind: CardKind;
  correct: boolean;
  /** Thời gian trả lời (ms), không bắt buộc. */
  ms?: number;
  /** Đúng nhưng vất vả (xếp chữ có gợi ý); không đặt thì suy từ thời gian. */
  hard?: boolean;
  now: number;
  retention?: number;
}

export function answerCard(card: StoredCard, a: AnswerInput): StoredCard {
  const f = scheduler(a.retention ?? DEFAULT_RETENTION);
  const { card: next } = f.next(toFsrs(card), new Date(a.now), gradeOf(a.correct, a.ms, a.hard));
  const k = card.kinds[a.kind] ?? { right: 0, wrong: 0 };
  return {
    ...card,
    ...fromFsrs(next),
    right: card.right + (a.correct ? 1 : 0),
    wrong: card.wrong + (a.correct ? 0 : 1),
    kinds: { ...card.kinds, [a.kind]: { right: k.right + (a.correct ? 1 : 0), wrong: k.wrong + (a.correct ? 0 : 1) } },
  };
}

/** Xác suất còn nhớ lúc `now` (0..1); thẻ chưa ôn lần nào trả 0. */
export function retrievability(card: StoredCard, now: number, retention = DEFAULT_RETENTION): number {
  if (card.state === State.New) return 0;
  return scheduler(retention).get_retrievability(toFsrs(card), new Date(now), false);
}

export type Mastery = "new" | "learning" | "known" | "mastered";

export const MASTERY_LABELS: Record<Mastery, string> = { new: "Chưa học", learning: "Đang học", known: "Biết", mastered: "Thuộc" };

/** Mức thuộc theo độ ổn định trí nhớ (stability, tính bằng ngày). */
export function masteryOf(card: StoredCard | undefined): Mastery {
  if (!card || card.state === State.New) return "new";
  if (card.state === State.Learning || card.state === State.Relearning || card.stability < 3) return "learning";
  if (card.stability < 21) return "known";
  return "mastered";
}

export const isDue = (card: StoredCard, now: number) => card.due <= now;
export const overdueDays = (card: StoredCard, now: number) => Math.max(0, (now - card.due) / MS_DAY);
