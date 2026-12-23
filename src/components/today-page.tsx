"use client";

import Link from "next/link";
import { useMemo } from "react";
import { TOPICS } from "@/lib/grammar/data";
import { nextTopic, topicStats } from "@/lib/grammar/stats";
import { nextListening, PART_LABELS, partStats } from "@/lib/listening/stats";
import { SKILL_NAMES, type Skill } from "@/lib/skills";
import { dailyTasks, DONE_ANSWERS, SKILL_OF_SOURCE, todayFocus } from "@/lib/plan/progress";
import { stageInfo } from "@/lib/plan/stages";
import { mistakePlan, reviewMinutes } from "@/lib/mistakes/schedule";
import { hardWords, planDay } from "@/lib/srs/plan";
import { BackupReminder } from "./data-guard";
import { MODE_OF } from "./listening/listening-home";
import { useMistakes } from "./mistakes/use-mistakes";
import { ScoreCard } from "./plan/score-card";
import { useProgress } from "./plan/use-progress";
import { useSettings } from "./settings-provider";
import { DailyStats, useDaily, WordOfDay } from "./vocab/daily-panel";
import { useWordPool } from "./vocab/use-word-pool";
import { Icon } from "./icon";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "./page-layout";
import { Loading, ProgressBar, SkillIcon } from "./ui";

const NEGLECT_LINK: Record<Skill, string> = { vocab: "/tu-vung/", grammar: "/ngu-phap/", listening: "/nghe/", reading: "/doc/" };

/** Trang Hôm nay: một việc nổi bật nên bấm trước, danh sách việc trong ngày, cột phụ là số liệu và từ của ngày. */
export function TodayPage() {
  const { settings } = useSettings();
  const p = useProgress();
  const pool = useWordPool();
  const daily = useDaily();
  const mistakes = useMistakes();

  const view = useMemo(() => {
    if (!p || !mistakes) return null;
    // Câu sai đến hạn lấy trước một phần giờ, còn lại mới chia cho bốn kỹ năng
    const fix = mistakePlan(mistakes, p.now);
    const fixMinutes = reviewMinutes(fix.today);
    // Trừ cả phần đã ôn, để ôn xong sổ lỗi thì danh sách việc không dài thêm
    const budget = Math.max(5, settings.dailyMinutes - reviewMinutes([...fix.today, ...fix.reviewed]));
    const plan = planDay({ cards: p.cards, words: pool.words, now: p.now, newPerDay: settings.newPerDay, stage: settings.stage });
    const tasks = dailyTasks({ minutes: budget, vocabReview: plan.review.length, vocabNew: plan.fresh.length, answers: p.answers, now: p.now });
    const lesson = nextTopic(TOPICS, topicStats(p.answers), settings.stage);
    const listen = nextListening(partStats(p.answers.filter((a) => a.source in MODE_OF)), settings.stage);
    const todayCount = (s: Skill) => p.answers.filter((a) => a.day === p.today && SKILL_OF_SOURCE[a.source] === s).length;
    const detail: Record<Skill, { text: string; href: string }> = {
      vocab: plan.review.length + plan.fresh.length ? { text: [plan.review.length > 0 && `${plan.review.length} thẻ cần ôn`, plan.fresh.length > 0 && `${plan.fresh.length} từ mới`].filter(Boolean).join(", "), href: "/tu-vung/hoc/?che-do=on" } : { text: "Đã xong thẻ hôm nay", href: "/tu-vung/" },
      grammar: lesson
        ? { text: `${lesson.reason === "weak" ? "Ôn lại" : lesson.reason === "new" ? "Bài mới" : "Luyện lại"}: ${lesson.topic.title}`, href: `/ngu-phap/bai/?id=${lesson.topic.id}` }
        : { text: "Luyện 10 câu Part 5", href: "/ngu-phap/luyen/?che-do=part5" },
      listening: { text: `Một bài ${PART_LABELS[listen]}`, href: `/nghe/luyen/?che-do=${MODE_OF[listen]}` },
      reading: { text: "Một bài đọc Part 7", href: "/doc/luyen/?loai=don" },
    };
    return { plan, tasks, detail, todayCount, fix, fixMinutes };
  }, [p, mistakes, pool.words, settings.dailyMinutes, settings.newPerDay, settings.stage]);

  const stage = stageInfo(settings.stage);
  const intro = `${stage?.name} · mục tiêu ${settings.targetScore} điểm · ${settings.dailyMinutes} phút mỗi ngày`;
  if (!p || !view) return <PageLayout title="Hôm nay" intro={intro} aside={<Loading rows={2} />}><Loading /></PageLayout>;

  const focus = todayFocus({ placed: !!p.placement, hasAnswers: p.answers.length > 0, tasks: view.tasks, ready: p.ready, mistakes: view.fix.today.length });
  // Dòng sổ lỗi chỉ hiện khi hôm nay có câu phải ôn hoặc vừa ôn xong
  const fixDone = view.fix.today.length === 0;
  const showFix = !fixDone || view.fix.reviewed.length > 0;
  const total = view.tasks.reduce((s, t) => s + (t.done ? 0 : t.minutes), view.fixMinutes);
  const finished = view.tasks.filter((t) => t.done).length + Number(showFix && fixDone);
  const count = view.tasks.length + Number(showFix);
  const hard = hardWords(p.cards, 5);

  const aside = (
    <>
      <DailyStats d={daily} />
      <ScoreCard p={p.prediction} target={settings.targetScore} />
      <div className="card">
        <h2 className="font-semibold">Mục tiêu chặng</h2>
        <ul className="mt-3 space-y-2.5 text-sm">
          {p.goals.map((g) => (
            <li key={g.skill} className="flex items-center gap-2">
              <span className="w-20 shrink-0">{SKILL_NAMES[g.skill]}</span>
              <ProgressBar className="flex-1" value={g.value * 100} tone={g.value >= 1 ? "ok" : "brand"} />
              <span className="w-10 text-right tabular-nums">{Math.round(g.value * 100)}%</span>
            </li>
          ))}
        </ul>
        <Link href="/tien-do/" className="mt-1 inline-flex min-h-11 items-center text-sm underline">{p.ready ? "Sẵn sàng kiểm tra cuối chặng" : "Xem lộ trình"}</Link>
      </div>
      {hard.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Từ khó</h2>
          <p className="mt-1 text-sm" lang="en">{hard.map((c) => pool.getWord(c.wordId)?.word ?? c.wordId).join(", ")}</p>
          <Link href="/tu-vung/hoc/?che-do=kho" className="btn-ghost mt-3">Luyện từ khó</Link>
        </div>
      )}
      <WordOfDay d={daily} />
    </>
  );

  return (
    <PageLayout title="Hôm nay" intro={intro} aside={aside}>
      {focus.kind === "placement" && (
        <HeroCard eyebrow="Bắt đầu" title="Làm bài xếp lớp" text="24 câu, khoảng 15 phút. App sẽ chọn chặng học phù hợp với trình độ của bạn." action={{ href: "/tien-do/xep-lop/", label: "Làm bài xếp lớp" }} />
      )}
      {focus.kind === "mistakes" && (
        <HeroCard eyebrow={`Ôn trước khi học mới · khoảng ${view.fixMinutes} phút`} title={`Làm lại ${view.fix.today.length} câu từng sai`} action={{ href: "/so-loi/on/", label: "Ôn ngay" }} secondary={{ href: "/so-loi/", label: "Xem sổ lỗi" }} />
      )}
      {focus.kind === "task" && (
        <HeroCard
          eyebrow={`${finished ? "Học tiếp" : "Bắt đầu học"} · ${SKILL_NAMES[focus.task.skill]} · khoảng ${focus.task.minutes} phút`}
          title={view.detail[focus.task.skill].text}
          action={{ href: view.detail[focus.task.skill].href, label: finished ? "Học tiếp" : "Bắt đầu" }}
          secondary={p.placement ? undefined : { href: "/tien-do/xep-lop/", label: "Làm bài xếp lớp" }}
        />
      )}
      {focus.kind === "stage-test" && (
        <HeroCard eyebrow="Xong việc hôm nay" title="Bạn đã đủ mục tiêu của chặng" text="Làm bài kiểm tra cuối chặng để sang chặng tiếp theo." action={{ href: `/tien-do/kiem-tra/?chang=${settings.stage}`, label: "Kiểm tra cuối chặng" }} secondary={{ href: view.detail.listening.href, label: "Luyện nghe thêm" }} />
      )}
      {focus.kind === "done" && (
        <HeroCard eyebrow="Xong việc hôm nay" title="Bạn đã học đủ phần của hôm nay" text="Mai quay lại để giữ chuỗi ngày. Còn sức thì luyện thêm một bài nghe." action={{ href: view.detail.listening.href, label: "Luyện nghe thêm" }} />
      )}

      <div>
        <SectionTitle right={total ? `${finished}/${count} xong · còn ${total} phút` : "xong hết"}>Việc hôm nay</SectionTitle>
        <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
          {showFix && (
            <li className="border-b border-line last:border-b-0">
              <Link href={fixDone ? "/so-loi/" : "/so-loi/on/"} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${fixDone ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-track text-soft"}`}>
                  <Icon name={fixDone ? "check" : "mistakes"} className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    Sổ lỗi sai
                    {fixDone && <span className="sr-only"> (đã xong)</span>}
                  </span>
                  <span className="block text-sm text-soft">{fixDone ? `Đã ôn ${view.fix.reviewed.length} câu` : `${view.fix.today.length} câu đến hạn`}</span>
                </span>
                <span className="shrink-0 text-sm text-muted">{fixDone ? "Xong" : `${view.fixMinutes} phút`}</span>
                <Icon name="chevronRight" className="size-4 text-muted" />
              </Link>
            </li>
          )}
          {view.tasks.map((t) => {
            const d = view.detail[t.skill];
            const count = view.todayCount(t.skill);
            return (
              <li key={t.skill} className="border-b border-line last:border-b-0">
                <Link href={d.href} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                  <SkillIcon skill={t.skill} done={t.done} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">
                      {SKILL_NAMES[t.skill]}
                      {t.done && <span className="sr-only"> (đã xong)</span>}
                    </span>
                    <span className="block text-sm text-soft">
                      {d.text}
                      {t.skill !== "vocab" && !t.done && count > 0 && ` · đã làm ${count}/${DONE_ANSWERS[t.skill]} câu`}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-muted">{t.done ? "Xong" : `${t.minutes} phút`}</span>
                  <Icon name="chevronRight" className="size-4 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
        {view.tasks.length < 4 && <p className="mt-2 text-sm text-muted">Thời gian mỗi ngày còn ít nên app chọn kỹ năng lâu chưa luyện. Đổi số phút ở <Link href="/cai-dat/" className="underline">Cài đặt</Link>.</p>}
      </div>

      <BackupReminder />

      {p.neglect.length > 0 && (
        <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          {p.neglect.map((n) => (
            <p key={n.skill} className="flex flex-wrap items-center gap-x-2">
              {n.days === null ? `Bạn chưa luyện ${SKILL_NAMES[n.skill]} lần nào.` : `Đã ${n.days} ngày bạn chưa luyện ${SKILL_NAMES[n.skill]}.`}
              <Link href={NEGLECT_LINK[n.skill]} className="inline-flex min-h-11 items-center font-semibold underline">Luyện ngay</Link>
            </p>
          ))}
        </div>
      )}

      {!showFix && (
        <LinkCard href="/so-loi/" icon="mistakes" skill="grammar" title="Sổ lỗi sai">Câu làm sai ở mọi phần, được hỏi lại đúng lúc sắp quên.</LinkCard>
      )}
      <LinkCard href="/thi-thu/" icon="timer" skill="reading" title="Thi thử 200 câu">Đề đủ 7 part trong 2 tiếng, ước lượng điểm Nghe và Đọc.</LinkCard>
    </PageLayout>
  );
}
