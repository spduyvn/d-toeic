"use client";

import Link from "next/link";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { TOPICS } from "@/lib/grammar/data";
import { nextTopic } from "@/lib/grammar/stats";
import { nextListening, PART_LABELS, partStats } from "@/lib/listening/stats";
import { listeningAnswers } from "@/db/practice-repo";
import { NAV } from "@/lib/nav";
import { planDay } from "@/lib/srs/plan";
import { WORDS } from "@/lib/vocab/data";
import { useSettings } from "./settings-provider";
import { useGrammarStats } from "./grammar/use-grammar-stats";
import { DailyPanel } from "./vocab/daily-panel";
import { MODE_OF } from "./listening/listening-home";
import { readingAnswers } from "@/db/practice-repo";

export function TodayPage() {
  const { settings } = useSettings();
  const cards = useLive(() => getDb().cards.toArray());
  const plan = cards ? planDay({ cards, words: WORDS, now: Date.now(), newPerDay: settings.newPerDay, stage: settings.stage }) : null;
  const todo = plan ? plan.review.length + plan.fresh.length : 0;
  const grammar = useGrammarStats();
  const lesson = grammar ? nextTopic(TOPICS, grammar.stats, settings.stage) : null;
  const heard = useLive(() => listeningAnswers(getDb()));
  const lstats = heard ? partStats(heard) : null;
  const listen = lstats ? nextListening(lstats, settings.stage) : null;
  const read = useLive(() => readingAnswers(getDb()));
  const readToday = read?.filter((a) => a.at >= new Date().setHours(0, 0, 0, 0)).length ?? 0;
  const exam = useLive(() => getDb().exams.where("status").equals("doing").count());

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

      <div className="card">
        <h2 className="font-semibold">Ngữ pháp</h2>
        {!grammar ? (
          <p className="mt-1 text-sm text-slate-500">Đang tải…</p>
        ) : lesson ? (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {lesson.reason === "weak" ? "Cần ôn lại" : lesson.reason === "new" ? "Bài tiếp theo" : "Luyện lại"}: <strong>{lesson.topic.title}</strong>
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Đã học hết các chủ điểm hiện có. Luyện Part 5 để giữ phong độ.</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {lesson && <Link href={`/ngu-phap/bai/?id=${lesson.topic.id}`} className="btn-primary">Mở bài học</Link>}
          <Link href="/ngu-phap/luyen/?che-do=part5" className={lesson ? "btn-ghost" : "btn-primary"}>Luyện 10 câu Part 5</Link>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold">Nghe</h2>
        {!lstats || !listen ? (
          <p className="mt-1 text-sm text-slate-500">Đang tải…</p>
        ) : (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Một bài nghe: <strong>{PART_LABELS[listen]}</strong> · đã làm {lstats[listen].done}/{lstats[listen].total}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {listen && <Link href={`/nghe/luyen/?che-do=${MODE_OF[listen]}`} className="btn-primary">Bắt đầu nghe</Link>}
          <Link href="/nghe/luyen/?che-do=chinh-ta" className="btn-ghost">Chép chính tả 10 câu</Link>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold">Đọc</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {readToday ? `Hôm nay đã làm ${readToday} câu Part 7.` : "Một bài đọc Part 7: email, thông báo hoặc chuỗi tin nhắn."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/doc/luyen/?loai=don" className="btn-primary">Đọc một bài</Link>
          <Link href={exam ? "/thi-thu/lam/" : "/thi-thu/"} className="btn-ghost">{exam ? "Làm tiếp đề thi thử" : "Thi thử 200 câu"}</Link>
        </div>
      </div>

      <DailyPanel />

      <div>
        <h2 className="mb-2 font-semibold">Sắp có</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {NAV.filter((n) => n.milestone > 5).map((n) => (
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
