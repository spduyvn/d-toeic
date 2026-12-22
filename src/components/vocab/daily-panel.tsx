"use client";

import Link from "next/link";
import { getDb } from "@/db/schema";
import { activeDays } from "@/db/repo";
import { answersByDay } from "@/db/vocab-repo";
import { useLive } from "@/hooks/use-live";
import { daysAgo, historyOf, wordOfDay } from "@/lib/daily";
import { dayKey, streak } from "@/lib/date";
import { WORDS } from "@/lib/vocab/data";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import { Loading, ProgressBar } from "../ui";
import { HistoryChart } from "./history-chart";
import { WordCard } from "./word-card";

/** Dữ liệu 14 ngày gần nhất cho các ô bên dưới. `undefined` khi đang tải. */
export function useDaily() {
  const { settings } = useSettings();
  const data = useLive(async () => {
    const db = getDb();
    const now = Date.now();
    const [days, answers, snapshots, cards] = await Promise.all([activeDays(db), answersByDay(db, daysAgo(now, 13)), db.snapshots.toArray(), db.cards.toArray()]);
    return { days, answers, snapshots, cards, now };
  });
  if (!data) return undefined;
  const wod = wordOfDay(WORDS, data.cards, data.now, settings.stage);
  return {
    streak: streak(data.days, new Date(data.now)),
    today: data.answers[dayKey(new Date(data.now))] ?? 0,
    goal: settings.dailyGoal,
    history: historyOf(data.snapshots, data.answers, data.now),
    wordOfDay: wod,
    wordCard: data.cards.find((c) => c.wordId === wod?.id),
  };
}
export type Daily = ReturnType<typeof useDaily>;

/** Chuỗi ngày học và mục tiêu câu trong ngày, gộp một thẻ. */
export function DailyStats({ d }: { d: Daily }) {
  if (!d) return <Loading rows={1} />;
  return (
    <div className="card grid grid-cols-2 gap-4">
      <div>
        <p className="flex items-center gap-1.5 text-sm text-muted">
          <Icon name="flame" className={`size-4 ${d.streak > 0 ? "text-amber-600 dark:text-amber-300" : ""}`} /> Chuỗi ngày
        </p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{d.streak} <span className="text-sm font-medium">ngày</span></p>
      </div>
      <div>
        <p className="flex items-center gap-1.5 text-sm text-muted"><Icon name="target" className="size-4" /> Hôm nay</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{d.today}<span className="text-sm font-medium">/{d.goal} câu</span></p>
        <ProgressBar className="mt-2" label="Tiến độ mục tiêu ngày" value={d.today} max={d.goal} tone={d.today >= d.goal ? "ok" : "brand"} />
      </div>
    </div>
  );
}

/** Biểu đồ 14 ngày, thu gọn sẵn. */
export function HistoryPanel({ d }: { d: Daily }) {
  if (!d) return null;
  return (
    <details className="card group">
      <summary className="plain flex min-h-6 cursor-pointer items-center justify-between font-semibold">
        Mức thuộc 14 ngày
        <Icon name="chevronDown" className="size-5 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">
        <HistoryChart data={d.history} />
      </div>
    </details>
  );
}

export function WordOfDay({ d }: { d: Daily }) {
  if (!d?.wordOfDay) return null;
  return (
    <div>
      <h2 className="mb-2 font-semibold">Từ của ngày</h2>
      <WordCard word={d.wordOfDay} card={d.wordCard} compact />
      <Link href={`/tu-vung/chu-de/?id=${d.wordOfDay.topic}`} className="mt-1 inline-flex min-h-11 items-center text-sm text-brand-700 underline dark:text-brand-100">Xem chủ đề của từ này</Link>
    </div>
  );
}
