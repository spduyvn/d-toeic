"use client";

import Link from "next/link";
import { useMemo } from "react";
import { TOPICS } from "@/lib/grammar/data";
import { nextTopic, topicStats } from "@/lib/grammar/stats";
import { nextListening, PART_LABELS, partStats } from "@/lib/listening/stats";
import { NAV } from "@/lib/nav";
import { SKILL_NAMES, type Skill } from "@/lib/placement/bank";
import { dailyTasks, DONE_ANSWERS, SKILL_OF_SOURCE } from "@/lib/plan/progress";
import { stageInfo } from "@/lib/plan/stages";
import { hardWords, planDay } from "@/lib/srs/plan";
import { MODE_OF } from "./listening/listening-home";
import { ScoreCard } from "./plan/score-card";
import { useProgress } from "./plan/use-progress";
import { useSettings } from "./settings-provider";
import { DailyPanel } from "./vocab/daily-panel";
import { useWordPool } from "./vocab/use-word-pool";

const ICONS: Record<Skill, string> = { vocab: "📚", grammar: "🧩", listening: "🎧", reading: "📖" };
const NEGLECT_LINK: Record<Skill, string> = { vocab: "/tu-vung/", grammar: "/ngu-phap/", listening: "/nghe/", reading: "/doc/" };

/** Bảng điều khiển: việc hôm nay theo thời gian có, điểm dự đoán, chuỗi ngày, cảnh báo bỏ bê, từ khó. */
export function TodayPage() {
  const { settings } = useSettings();
  const p = useProgress();
  const pool = useWordPool();

  const view = useMemo(() => {
    if (!p) return null;
    const plan = planDay({ cards: p.cards, words: pool.words, now: p.now, newPerDay: settings.newPerDay, stage: settings.stage });
    const tasks = dailyTasks({ minutes: settings.dailyMinutes, vocabReview: plan.review.length, vocabNew: plan.fresh.length, answers: p.answers, now: p.now });
    const lesson = nextTopic(TOPICS, topicStats(p.answers), settings.stage);
    const listen = nextListening(partStats(p.answers.filter((a) => a.source in MODE_OF)), settings.stage);
    const todayCount = (s: Skill) => p.answers.filter((a) => a.day === p.today && SKILL_OF_SOURCE[a.source] === s).length;
    const detail: Record<Skill, { text: string; href: string; cta: string }> = {
      vocab: plan.review.length + plan.fresh.length ? { text: `${plan.review.length} thẻ cần ôn, ${plan.fresh.length} từ mới`, href: "/tu-vung/hoc/?che-do=on", cta: "Học từ" } : { text: "Đã xong thẻ hôm nay", href: "/tu-vung/", cta: "Xem chủ đề" },
      grammar: lesson
        ? { text: `${lesson.reason === "weak" ? "Ôn lại" : lesson.reason === "new" ? "Bài mới" : "Luyện lại"}: ${lesson.topic.title}`, href: `/ngu-phap/bai/?id=${lesson.topic.id}`, cta: "Mở bài" }
        : { text: "Luyện 10 câu Part 5", href: "/ngu-phap/luyen/?che-do=part5", cta: "Luyện" },
      listening: { text: `Một bài ${PART_LABELS[listen]}`, href: `/nghe/luyen/?che-do=${MODE_OF[listen]}`, cta: "Nghe" },
      reading: { text: "Một bài đọc Part 7", href: "/doc/luyen/?loai=don", cta: "Đọc" },
    };
    return { plan, tasks, detail, todayCount };
  }, [p, pool.words, settings.dailyMinutes, settings.newPerDay, settings.stage]);

  if (!p || !view) return <p role="status">Đang tải…</p>;
  const total = view.tasks.reduce((s, t) => s + (t.done ? 0 : t.minutes), 0);
  const hard = hardWords(p.cards, 5);
  const stage = stageInfo(settings.stage);

  return (
    <section aria-labelledby="tieu-de" className="space-y-5">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Hôm nay</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          {stage?.name} · mục tiêu {settings.targetScore} điểm · {settings.dailyMinutes} phút mỗi ngày
        </p>
      </div>

      {!p.placement && (
        <div className="card space-y-2 border-brand-500">
          <h2 className="font-semibold">Bắt đầu bằng bài xếp lớp</h2>
          <p className="text-sm">24 câu, khoảng 15 phút. App sẽ chọn chặng học phù hợp với trình độ của bạn.</p>
          <Link href="/tien-do/xep-lop/" className="btn-primary">Làm bài xếp lớp</Link>
        </div>
      )}

      {p.neglect.length > 0 && (
        <div role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          {p.neglect.map((n) => (
            <p key={n.skill}>
              {n.days === null ? `Bạn chưa luyện ${SKILL_NAMES[n.skill]} lần nào.` : `Đã ${n.days} ngày bạn chưa luyện ${SKILL_NAMES[n.skill]}.`}{" "}
              <Link href={NEGLECT_LINK[n.skill]} className="font-semibold underline">Luyện ngay</Link>
            </p>
          ))}
        </div>
      )}

      <div className="card">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">Việc hôm nay</h2>
          <span className="text-sm text-slate-500 dark:text-slate-400">{total ? `còn khoảng ${total} phút` : "xong hết!"}</span>
        </div>
        <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
          {view.tasks.map((t) => {
            const d = view.detail[t.skill];
            const count = view.todayCount(t.skill);
            return (
              <li key={t.skill} className="flex items-center gap-3 py-3">
                <span aria-hidden className="text-2xl">{t.done ? "✅" : ICONS[t.skill]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {SKILL_NAMES[t.skill]}
                    {t.minutes > 0 && !t.done && <span className="text-sm font-normal text-slate-500 dark:text-slate-400"> · {t.minutes} phút</span>}
                    {t.done && <span className="sr-only"> (đã xong)</span>}
                  </span>
                  <span className="block text-sm text-slate-600 dark:text-slate-300">
                    {d.text}
                    {t.skill !== "vocab" && !t.done && count > 0 && ` · đã làm ${count}/${DONE_ANSWERS[t.skill]} câu`}
                  </span>
                </span>
                <Link href={d.href} className={t.done ? "btn-ghost" : "btn-primary"}>{t.done ? "Thêm" : d.cta}</Link>
              </li>
            );
          })}
        </ul>
        {view.tasks.length < 4 && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Thời gian học mỗi ngày còn ít nên app chọn kỹ năng lâu chưa luyện. Đổi số phút ở Cài đặt.</p>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ScoreCard p={p.prediction} target={settings.targetScore} />
        <div className="card space-y-2">
          <h2 className="font-semibold">Lộ trình</h2>
          <ul className="space-y-1 text-sm">
            {p.goals.map((g) => (
              <li key={g.skill} className="flex items-center gap-2">
                <span className="w-20 shrink-0">{SKILL_NAMES[g.skill]}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden>
                  <span className="block h-full bg-brand-600" style={{ width: `${Math.round(g.value * 100)}%` }} />
                </span>
                <span className="w-10 text-right tabular-nums">{Math.round(g.value * 100)}%</span>
              </li>
            ))}
          </ul>
          <Link href="/tien-do/" className="text-sm underline">{p.ready ? "Sẵn sàng kiểm tra cuối chặng" : "Xem mục tiêu chặng"}</Link>
        </div>
      </div>

      {hard.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Từ khó</h2>
          <p className="mt-1 text-sm" lang="en">
            {hard.map((c) => pool.getWord(c.wordId)?.word ?? c.wordId).join(", ")}
          </p>
          <Link href="/tu-vung/hoc/?che-do=kho" className="btn-ghost mt-3">Luyện từ khó</Link>
        </div>
      )}

      <DailyPanel />

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/thi-thu/" className="btn-ghost">⏱️ Thi thử 200 câu</Link>
        {NAV.filter((n) => n.milestone > 6).map((n) => (
          <span key={n.href} className="text-slate-500">{n.label} (mốc {n.milestone})</span>
        ))}
      </div>
    </section>
  );
}
