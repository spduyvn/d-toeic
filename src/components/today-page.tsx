"use client";

import Link from "next/link";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { NAV } from "@/lib/nav";
import { planDay } from "@/lib/srs/plan";
import { WORDS } from "@/lib/vocab/data";
import { useSettings } from "./settings-provider";
import { DailyPanel } from "./vocab/daily-panel";

export function TodayPage() {
  const { settings } = useSettings();
  const cards = useLive(() => getDb().cards.toArray());
  const plan = cards ? planDay({ cards, words: WORDS, now: Date.now(), newPerDay: settings.newPerDay, stage: settings.stage }) : null;
  const todo = plan ? plan.review.length + plan.fresh.length : 0;

  return (
    <section aria-labelledby="tieu-de" className="space-y-5">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Hôm nay</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Mục tiêu {settings.targetScore} điểm · {settings.dailyMinutes} phút mỗi ngày
        </p>
      </div>

      <div className="card">
        <h2 className="font-semibold">Từ vựng</h2>
        {plan === null ? (
          <p className="mt-1 text-sm text-slate-500">Đang tải…</p>
        ) : todo === 0 ? (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Đã xong phần từ vựng hôm nay. Có thể luyện thêm theo chủ đề.</p>
        ) : (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {plan.review.length} thẻ cần ôn và {plan.fresh.length} từ mới.
          </p>
        )}
        <Link href={todo ? "/tu-vung/hoc/?che-do=on" : "/tu-vung/"} className="btn-primary mt-3">
          {todo ? "Bắt đầu học" : "Mở trang Từ vựng"}
        </Link>
      </div>

      <DailyPanel />

      <div>
        <h2 className="mb-2 font-semibold">Sắp có</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {NAV.filter((n) => n.milestone > 2).map((n) => (
            <li key={n.href}>
              <Link href={n.href} className="card flex items-start gap-3 hover:border-brand-500">
                <span aria-hidden className="text-xl">{n.icon}</span>
                <span>
                  <span className="block font-medium">{n.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">Mốc {n.milestone}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
