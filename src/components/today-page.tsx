"use client";

import Link from "next/link";
import { withFlow } from "@/lib/plan/flow";
import { todayFocus } from "@/lib/plan/progress";
import { stageInfo } from "@/lib/plan/stages";
import { SKILL_NAMES, type Skill } from "@/lib/skills";
import { hardWords } from "@/lib/srs/plan";
import { BackupReminder } from "./data-guard";
import { ExamCard } from "./plan/exam-card";
import { ScoreCard } from "./plan/score-card";
import { useToday } from "./plan/use-today";
import { useSettings } from "./settings-provider";
import { DailyStats, useDaily, WordOfDay } from "./vocab/daily-panel";
import { TapText } from "./english/english-text";
import { Icon } from "./icon";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "./page-layout";
import { Loading, ProgressBar, SkillIcon } from "./ui";

const NEGLECT_LINK: Record<Skill, string> = { vocab: "/tu-vung/", grammar: "/ngu-phap/", listening: "/nghe/", reading: "/doc/" };

/** Trang Hôm nay: một việc nổi bật nên bấm trước, danh sách việc trong ngày, cột phụ là số liệu và từ của ngày. */
export function TodayPage() {
  const { settings } = useSettings();
  const today = useToday();
  const daily = useDaily();

  const stage = stageInfo(settings.stage);
  const intro = `${stage?.name} · mục tiêu ${settings.targetScore} điểm · ${settings.dailyMinutes} phút mỗi ngày`;
  if (!today) return <PageLayout title="Hôm nay" intro={intro} aside={<Loading rows={2} />}><Loading /></PageLayout>;
  const { p, pool, steps, tasks, exam } = today;

  const focus = todayFocus({ placed: !!p.placement, hasAnswers: p.answers.length > 0, tasks, ready: p.ready, mistakes: today.mistakes });
  const open = steps.filter((t) => !t.done);
  const total = open.reduce((n, t) => n + t.minutes, 0);
  const finished = steps.length - open.length;
  // Việc từ vựng không có thẻ nào thì tính sẵn là xong: chưa trả lời câu nào hôm nay thì vẫn là "bắt đầu"
  const started = p.answers.some((a) => a.day === p.today);
  const hard = hardWords(p.cards, 5);

  const aside = (
    <>
      <DailyStats d={daily} />
      <ExamCard plan={exam} lastExamAt={p.examScores.length ? Math.max(...p.examScores.map((e) => e.at)) : undefined} now={p.now} />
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
          <p className="mt-1 text-sm"><TapText text={hard.map((c) => pool.getWord(c.wordId)?.word ?? c.wordId).join(", ")} /></p>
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
      {(focus.kind === "mistakes" || focus.kind === "task") && open[0] && (
        <HeroCard
          eyebrow={`${open[0].name} · ${open[0].text}`}
          title={`${started ? "Còn" : "Hôm nay có"} ${open.length} việc, khoảng ${total} phút`}
          text={open.length > 1 ? `Xong việc này, app dẫn tiếp sang ${open.slice(1).map((t) => t.name).join(", ")}.` : undefined}
          action={{ href: withFlow(open[0].href), label: started ? "Học tiếp" : "Học hôm nay" }}
          secondary={p.placement ? undefined : { href: "/tien-do/xep-lop/", label: "Làm bài xếp lớp" }}
        />
      )}
      {focus.kind === "stage-test" && (
        <HeroCard eyebrow="Xong việc hôm nay" title="Bạn đã đủ mục tiêu của chặng" text="Làm bài kiểm tra cuối chặng để sang chặng tiếp theo." action={{ href: `/tien-do/kiem-tra/?chang=${settings.stage}`, label: "Kiểm tra cuối chặng" }} secondary={{ href: today.listenHref, label: "Luyện nghe thêm" }} />
      )}
      {focus.kind === "done" && (
        <HeroCard eyebrow="Xong việc hôm nay" title="Bạn đã học đủ phần của hôm nay" text="Mai quay lại để giữ chuỗi ngày. Còn sức thì luyện thêm một bài nghe." action={{ href: today.listenHref, label: "Luyện nghe thêm" }} />
      )}

      <div>
        <SectionTitle right={total ? `${finished}/${steps.length} xong · còn ${total} phút` : "xong hết"}>Việc hôm nay</SectionTitle>
        <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
          {steps.map((t) => (
            <li key={t.id} className="border-b border-line last:border-b-0">
              <Link href={t.href} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                {t.id === "mistakes" ? (
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${t.done ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-track text-soft"}`}>
                    <Icon name={t.done ? "check" : "mistakes"} className="size-6" />
                  </span>
                ) : (
                  <SkillIcon skill={t.id} done={t.done} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {t.name}
                    {t.done && <span className="sr-only"> (đã xong)</span>}
                  </span>
                  <span className="block text-sm text-soft">{t.text}</span>
                </span>
                <span className="shrink-0 text-sm text-muted">{t.done ? "Xong" : `${t.minutes} phút`}</span>
                <Icon name="chevronRight" className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
        {tasks.length < 4 && <p className="mt-2 text-sm text-muted">Thời gian mỗi ngày còn ít nên app chọn kỹ năng lâu chưa luyện. Đổi số phút ở <Link href="/cai-dat/" className="underline">Cài đặt</Link>.</p>}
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

      {steps[0]?.id !== "mistakes" && (
        <LinkCard href="/so-loi/" icon="mistakes" skill="grammar" title="Sổ lỗi sai">Câu làm sai ở mọi phần, được hỏi lại đúng lúc sắp quên.</LinkCard>
      )}
      <LinkCard href="/thi-thu/" icon="timer" skill="reading" title="Thi thử 200 câu">Đề đủ 7 part trong 2 tiếng, ước lượng điểm Nghe và Đọc.</LinkCard>
    </PageLayout>
  );
}
