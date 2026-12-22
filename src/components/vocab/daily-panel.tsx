"use client";

import Link from "next/link";
import { getDb } from "@/db/schema";
import { activeDays } from "@/db/repo";
import { answersByDay } from "@/db/vocab-repo";
import { useLive } from "@/hooks/use-live";
import { daysAgo, historyOf, wordOfDay } from "@/lib/daily";
import { dayKey, streak } from "@/lib/date";
import { WORDS } from "@/lib/vocab/data";
import { useSettings } from "../settings-provider";
import { HistoryChart } from "./history-chart";
import { WordCard } from "./word-card";
import { Loading, ProgressBar } from "../ui";

/** Bảng "Học hôm nay": mục tiêu câu, chuỗi ngày, biểu đồ 14 ngày, từ của ngày. */
export function DailyPanel() {
  const { settings } = useSettings();
  const data = useLive(async () => {
    const db = getDb();
    const now = Date.now();
    const [days, answers, snapshots, cards] = await Promise.all([activeDays(db), answersByDay(db, daysAgo(now, 13)), db.snapshots.toArray(), db.cards.toArray()]);
    return { days, answers, snapshots, cards, now };
  });
  if (!data) return <Loading />;
  const today = data.answers[dayKey(new Date(data.now))] ?? 0;
  const pct = Math.min(100, Math.round((today / settings.dailyGoal) * 100));
  const wod = wordOfDay(WORDS, data.cards, data.now, settings.stage);
  const s = streak(data.days, new Date(data.now));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-sm text-muted">Chuỗi ngày học</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{s} <span className="text-base font-medium">ngày</span></p>
        </div>
        <div className="card">
          <p className="text-sm text-muted">Mục tiêu hôm nay</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{today}<span className="text-base font-medium">/{settings.dailyGoal} câu</span></p>
          <ProgressBar className="mt-2" label="Tiến độ mục tiêu ngày" value={today} max={settings.dailyGoal} tone={pct >= 100 ? "ok" : "brand"} />
        </div>
      </div>
      <div className="card">
        <h2 className="mb-2 font-semibold">Mức thuộc 14 ngày</h2>
        <HistoryChart data={historyOf(data.snapshots, data.answers, data.now)} />
      </div>
      {wod && (
        <div>
          <h2 className="mb-2 font-semibold">Từ của ngày</h2>
          <WordCard word={wod} card={data.cards.find((c) => c.wordId === wod.id)} compact />
          <Link href={`/tu-vung/chu-de/?id=${wod.topic}`} className="mt-2 inline-block text-sm text-brand-700 underline dark:text-brand-100">Xem chủ đề của từ này</Link>
        </div>
      )}
    </div>
  );
}
