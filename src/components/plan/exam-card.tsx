"use client";

import Link from "next/link";
import { daysUntil, FINAL_DAYS, shouldMockExam, type ExamPlan } from "@/lib/plan/exam-date";
import { useSettings } from "../settings-provider";

/** Ô ngày thi ở trang Hôm nay: còn bao nhiêu ngày, nhịp từ mới, có kịp không. Chưa đặt thì mời đặt. */
export function ExamCard({ plan, lastExamAt, now }: { plan: ExamPlan | null; lastExamAt?: number; now: number }) {
  const { settings } = useSettings();
  const link = "mt-1 inline-flex min-h-11 items-center text-sm underline";
  if (!plan) {
    const passed = daysUntil(settings.examDate, now) !== null;
    return (
      <div className="card">
        <h2 className="font-semibold">Ngày thi</h2>
        <p className="mt-1 text-sm text-soft">{passed ? "Ngày thi đã qua. Đặt ngày mới nếu bạn thi tiếp." : "Đặt ngày thi để app chia số từ mới mỗi ngày cho kịp."}</p>
        <Link href="/cai-dat/#ngay-thi" className={link}>Đặt ngày thi</Link>
      </div>
    );
  }
  const { days, wordsLeft, perDay, reach, minutesNeeded } = plan;
  return (
    <div className="card">
      <h2 className="font-semibold">Ngày thi</h2>
      <p className="mt-1 text-2xl font-bold tabular-nums">{days === 0 ? "Hôm nay" : <>{days} <span className="text-sm font-medium">ngày nữa</span></>}</p>
      <p className="mt-1 text-sm text-soft">
        {days === 0
          ? "Chúc bạn làm bài thật tốt!"
          : days <= FINAL_DAYS
            ? "Tuần cuối: chỉ ôn lại, không học từ mới."
            : wordsLeft === 0
              ? "Bạn đã học hết từ cần cho điểm mục tiêu."
              : reach >= wordsLeft
                ? `${perDay} từ mới mỗi ngày là kịp học hết ${wordsLeft} từ trước tuần cuối.`
                : `Với ${settings.dailyMinutes} phút mỗi ngày, bạn học được khoảng ${reach}/${wordsLeft} từ còn lại.${minutesNeeded ? ` Muốn kịp hết, cần khoảng ${minutesNeeded} phút.` : " App chọn từ hay gặp trước."}`}
      </p>
      {shouldMockExam(days, lastExamAt, now) ? <Link href="/thi-thu/" className={link}>Tuần này nên làm một đề thi thử</Link> : <Link href="/cai-dat/#ngay-thi" className={link}>Đổi ngày thi</Link>}
    </div>
  );
}
