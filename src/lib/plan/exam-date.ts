/** Chia việc học theo ngày thi: còn bao nhiêu ngày, mỗi ngày bao nhiêu từ mới. Hàm thuần. */
import type { Word } from "@/lib/content/schema";
import { dayKey } from "@/lib/date";
import { State, type StoredCard } from "@/lib/srs/card";
import { newToday } from "@/lib/srs/plan";

/** Tuần cuối chỉ ôn và thi thử, không học từ mới. */
export const FINAL_DAYS = 7;
/** Từ mới chiếm tối đa 40% giờ học, mỗi từ khoảng 45 giây, để còn giờ ôn và luyện đề. */
const NEW_SHARE = 0.4;
const NEW_SECONDS = 45;
const MIN_NEW = 5;
const MAX_NEW = 30;
const DAY = 86_400_000;

/** Số ngày theo lịch từ hôm nay tới ngày thi: 0 là hôm nay, âm là đã qua, `null` là chưa đặt. */
export function daysUntil(examDate: string, now: number): number | null {
  return examDate ? Math.round((Date.parse(examDate) - Date.parse(dayKey(new Date(now)))) / DAY) : null;
}

export const stageOfScore = (score: number) => (score <= 250 ? 1 : score <= 400 ? 2 : score <= 550 ? 3 : 4);

export interface ExamPlan {
  days: number;
  /** Từ chưa học của các chặng cần cho điểm mục tiêu (tính cả từ mới của hôm nay). */
  wordsLeft: number;
  perDay: number;
  /** Số từ học kịp trước tuần cuối theo nhịp `perDay`. */
  reach: number;
  /** Số phút mỗi ngày cần để học kịp hết; `null` khi đã kịp hoặc tăng giờ cũng không kịp. */
  minutesNeeded: number | null;
}

interface Settings {
  examDate: string;
  targetScore: number;
  dailyMinutes: number;
  newPerDay: number;
  stage: number;
}

/** `null` khi chưa đặt ngày thi hoặc ngày thi đã qua. */
export function examPlan(s: Settings, words: readonly Word[], cards: StoredCard[], now: number): ExamPlan | null {
  const days = daysUntil(s.examDate, now);
  if (days === null || days < 0) return null;
  const top = Math.max(s.stage, stageOfScore(s.targetScore));
  const started = new Set(cards.filter((c) => c.state !== State.New).map((c) => c.wordId));
  // Cộng lại từ đã học hôm nay để con số không nhỏ dần trong lúc đang học
  const wordsLeft = words.filter((w) => w.stage >= s.stage && w.stage <= top && !started.has(w.id)).length + newToday(cards, now);
  const learnDays = Math.max(0, days - FINAL_DAYS);
  const cap = Math.min(MAX_NEW, Math.max(MIN_NEW, Math.floor((s.dailyMinutes * 60 * NEW_SHARE) / NEW_SECONDS)));
  const need = learnDays ? Math.ceil(wordsLeft / learnDays) : 0;
  const perDay = learnDays ? Math.min(cap, Math.max(MIN_NEW, need)) : 0;
  return {
    days,
    wordsLeft,
    perDay,
    reach: Math.min(wordsLeft, perDay * learnDays),
    minutesNeeded: need > cap && need <= MAX_NEW ? Math.ceil((need * NEW_SECONDS) / 60 / NEW_SHARE / 5) * 5 : null,
  };
}

/** Số từ mới của hôm nay: chia theo ngày thi nếu đã đặt, không thì theo Cài đặt. */
export const newWordLimit = (s: Settings, words: readonly Word[], cards: StoredCard[], now: number) => examPlan(s, words, cards, now)?.perDay ?? s.newPerDay;

/** Trong 4 tuần cuối, mỗi tuần nên làm một đề thi thử; sát ngày thi thì nghỉ. */
export function shouldMockExam(days: number, lastExamAt: number | undefined, now: number): boolean {
  return days >= 2 && days <= 28 && (lastExamAt === undefined || now - lastExamAt >= 7 * DAY);
}
