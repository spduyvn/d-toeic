"use client";

import Link from "next/link";
import { getDb } from "@/db/schema";
import { activeDays, logActivity } from "@/db/repo";
import { useLive } from "@/hooks/use-live";
import { dayKey, streak } from "@/lib/date";
import { NAV } from "@/lib/nav";
import { useSettings } from "./settings-provider";

export function TodayPage() {
  const { settings } = useSettings();
  const days = useLive(() => activeDays(getDb()));
  const today = dayKey();
  const studiedToday = days?.includes(today) ?? false;
  const s = days ? streak(days) : 0;

  return (
    <section aria-labelledby="tieu-de" className="space-y-5">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Hôm nay</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Mục tiêu {settings.targetScore} điểm · {settings.dailyMinutes} phút mỗi ngày
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-sm text-slate-500 dark:text-slate-400">Chuỗi ngày học</p>
          <p className="mt-1 text-3xl font-bold" aria-live="polite">
            {days === undefined ? "…" : s} <span className="text-base font-medium">ngày</span>
          </p>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500 dark:text-slate-400">Số ngày đã học</p>
          <p className="mt-1 text-3xl font-bold">{days === undefined ? "…" : days.length}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold">Điểm danh thử</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Bản khung chưa có bài học. Nút này ghi một lượt học vào máy (IndexedDB) để thử chuỗi ngày, sao lưu và offline.
        </p>
        <button
          type="button"
          className="btn-primary mt-3"
          onClick={() => void logActivity(getDb(), "checkin")}
        >
          {studiedToday ? "Ghi thêm một lượt" : "Điểm danh hôm nay"}
        </button>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Sắp có</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {NAV.filter((n) => n.href !== "/" && n.href !== "/cai-dat/").map((n) => (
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
