"use client";

import Link from "next/link";
import { TOPICS } from "@/lib/grammar/data";
import { STATUS_LABELS, topicStats, topicStatus } from "@/lib/grammar/stats";
import { SKILL_NAMES, type Skill } from "@/lib/skills";
import type { StageTestResult } from "@/lib/placement/stage-test";
import { goalsAverage, splitBadges, studyCalendar, weakestGoal, type Badge, type CalendarDay } from "@/lib/plan/progress";
import { stageInfo, STAGES } from "@/lib/plan/stages";
import { hardWords } from "@/lib/srs/plan";
import { getWord } from "@/lib/vocab/data";
import { HeroCard, PageLayout, SectionTitle } from "../page-layout";
import { TapText } from "../english/english-text";
import { useSettings } from "../settings-provider";
import { ScoreCard } from "./score-card";
import { useProgress, type Progress } from "./use-progress";
import { Icon } from "../icon";
import { EmptyState, Loading, ProgressBar, Tag } from "../ui";

const PARTS = [
  ["part1", "Part 1", "/nghe/luyen/?che-do=part1"],
  ["part2", "Part 2", "/nghe/luyen/?che-do=part2"],
  ["part3", "Part 3", "/nghe/luyen/?che-do=part3"],
  ["part4", "Part 4", "/nghe/luyen/?che-do=part4"],
  ["part5", "Part 5", "/ngu-phap/luyen/?che-do=part5"],
  ["part6", "Part 6", "/ngu-phap/luyen/?che-do=part6"],
  ["part7", "Part 7", "/doc/luyen/?loai=don"],
] as const;
const SKILL_HREF: Record<Skill, string> = { vocab: "/tu-vung/", grammar: "/ngu-phap/", listening: "/nghe/", reading: "/doc/" };
const viDate = (t: number) => new Date(t).toLocaleDateString("vi-VN");

/** /tien-do/ : lộ trình 4 chặng dạng đường đi, điểm dự đoán, lịch học, độ chính xác theo part, chủ điểm, từ khó, huy hiệu. */
export function ProgressPage() {
  const { settings } = useSettings();
  const p = useProgress();
  const intro = p ? `Biết ${p.knownWords} từ · mục tiêu ${settings.targetScore} điểm` : "Lộ trình bốn chặng tới mục tiêu của bạn.";
  if (!p) return <PageLayout title="Tiến độ" intro={intro} aside={<Loading rows={2} />}><Loading /></PageLayout>;
  return (
    <PageLayout
      title="Tiến độ"
      intro={intro}
      aside={
        <>
          <ScoreCard p={p.prediction} target={settings.targetScore} />
          <StudyCalendar p={p} goal={settings.dailyGoal} />
          <HardWords p={p} />
          <Tests p={p} />
        </>
      }
    >
      <Hero p={p} stage={settings.stage} />
      <Roadmap p={p} stage={settings.stage} />
      <PartAccuracy p={p} />
      <Topics p={p} />
      <Badges all={p.badges} />
    </PageLayout>
  );
}

function Hero({ p, stage }: { p: Progress; stage: number }) {
  const secondary = p.placement ? undefined : { href: "/tien-do/xep-lop/", label: "Làm bài xếp lớp" };
  if (!p.placement && !p.answers.length)
    return <HeroCard eyebrow="Khoảng 15 phút" title="Tìm chặng bắt đầu của bạn" text="24 câu, câu sau khó hay dễ tùy câu trước, để app chọn đúng chỗ cho bạn." action={{ href: "/tien-do/xep-lop/", label: "Làm bài xếp lớp" }} />;
  const name = stageInfo(stage)?.name ?? "";
  if (p.ready)
    return <HeroCard eyebrow={name} title="Bạn đã sẵn sàng kiểm tra cuối chặng" text="30 câu, đúng từ 70% là đạt." action={{ href: `/tien-do/kiem-tra/?chang=${stage}`, label: "Làm bài kiểm tra" }} secondary={secondary} />;
  const weak = weakestGoal(p.goals)!;
  return (
    <HeroCard
      eyebrow={name}
      title={`Đã đi ${Math.round(goalsAverage(p.goals) * 100)}% chặng này`}
      text={`Còn xa nhất: ${SKILL_NAMES[weak.skill].toLowerCase()}. ${weak.detail}.`}
      action={{ href: SKILL_HREF[weak.skill], label: `Luyện ${SKILL_NAMES[weak.skill].toLowerCase()}` }}
      secondary={secondary}
    />
  );
}

type StepState = "passed" | "current" | "skipped" | "ahead";
const STEP_DOT: Record<StepState, string> = {
  passed: "bg-emerald-600 text-white dark:bg-emerald-700",
  current: "bg-brand-600 text-white ring-4 ring-brand-500/25",
  skipped: "border-2 border-edge bg-surface text-soft",
  ahead: "border-2 border-edge bg-surface text-muted",
};
const STEP_TAG: Record<StepState, string> = { passed: "Đã qua", current: "Đang học", skipped: "Chưa kiểm tra", ahead: "Phía trước" };

/** Bốn chặng nối nhau bằng một đường dọc; đoạn đã đi tô đậm, chặng đang học mở sẵn mục tiêu. */
function Roadmap({ p, stage }: { p: Progress; stage: number }) {
  const { update } = useSettings();
  return (
    <div>
      <SectionTitle>Lộ trình</SectionTitle>
      <ol>
        {STAGES.map((s, i) => {
          const passed = p.stagesPassed.includes(s.order);
          const state: StepState = s.order === stage ? "current" : passed ? "passed" : s.order < stage ? "skipped" : "ahead";
          const isLast = i === STAGES.length - 1;
          return (
            <li key={s.id} className="flex gap-3 sm:gap-4" aria-current={state === "current" ? "step" : undefined}>
              <div className="flex flex-col items-center" aria-hidden>
                <span className={`z-1 grid size-10 shrink-0 place-items-center rounded-full font-bold ${STEP_DOT[state]}`}>
                  {passed ? <Icon name="check" /> : s.order}
                </span>
                {!isLast && <span className={`-my-0.5 w-1 flex-1 ${s.order < stage ? "bg-emerald-600 dark:bg-emerald-700" : "bg-track"}`} />}
              </div>
              <div className={`min-w-0 flex-1 ${isLast ? "" : "pb-6"}`}>
                <div className={state === "current" ? "card border-brand-500" : "pt-1.5"}>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className="font-semibold">{s.name}</h3>
                    <Tag tone={passed ? "ok" : state === "current" ? "info" : "neutral"}>{passed && state === "current" ? "Đã đạt" : STEP_TAG[state]}</Tag>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{s.scoreFrom}-{s.scoreTo} điểm</p>
                  <p className="mt-1 text-soft">{s.summary}</p>

                  {state === "current" && (
                    <ul className="mt-4 space-y-3">
                      {p.goals.map((g) => (
                        <li key={g.skill}>
                          <div className="flex justify-between gap-2 text-sm">
                            <span className="font-medium">{SKILL_NAMES[g.skill]}</span>
                            <span className="tabular-nums">{Math.round(g.value * 100)}%</span>
                          </div>
                          <ProgressBar className="mt-1" value={Math.round(g.value * 100)} label={`Mục tiêu ${SKILL_NAMES[g.skill]}`} tone={g.value >= 1 ? "ok" : "brand"} />
                          <p className="mt-1 text-xs text-muted">{g.detail}</p>
                        </li>
                      ))}
                    </ul>
                  )}

                  <details className={`text-sm ${state === "current" ? "mt-3" : "mt-0.5"}`}>
                    <summary className="cursor-pointer py-2 text-soft">Nội dung của chặng</summary>
                    <dl className="mt-1 space-y-1.5">
                      {(Object.keys(s.goals) as Skill[]).map((k) => (
                        <div key={k}>
                          <dt className="inline font-medium">{SKILL_NAMES[k]}: </dt>
                          <dd className="inline text-soft">{s.goals[k]}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>

                  {state === "current" &&
                    (passed && s.order < STAGES.length ? (
                      <button type="button" className="btn-primary mt-2" onClick={() => void update({ stage: s.order + 1 })}>Sang chặng {s.order + 1}</button>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Link href={`/tien-do/kiem-tra/?chang=${s.order}`} className="btn-ghost">Kiểm tra cuối chặng</Link>
                        <span className="text-xs text-muted">{p.ready ? "Bạn đã sẵn sàng." : "Nên làm khi các mục tiêu đạt khoảng 70%."}</span>
                      </div>
                    ))}
                  {state === "skipped" && <Link href={`/tien-do/kiem-tra/?chang=${s.order}`} className="inline-flex min-h-11 items-center text-sm underline">Làm bài kiểm tra chặng này</Link>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const DAY_CLASS: Record<CalendarDay["level"], string> = {
  none: "bg-track text-muted",
  some: "bg-brand-100 text-brand-900 dark:bg-brand-900 dark:text-brand-100",
  goal: "bg-brand-600 font-semibold text-white",
  future: "text-muted",
};
const DAY_TEXT: Record<CalendarDay["level"], string> = { none: "không học", some: "có học", goal: "đạt mục tiêu", future: "chưa tới" };

/** Lịch học năm tuần gần nhất. */
function StudyCalendar({ p, goal }: { p: Progress; goal: number }) {
  const weeks = studyCalendar({ answers: p.answers, activeDays: p.activityDays, goal, now: p.now });
  return (
    <div className="card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">Lịch học</h2>
        <span className="flex items-center gap-1 text-sm"><Icon name="flame" className={`size-4 ${p.streak ? "text-amber-600 dark:text-amber-300" : "text-muted"}`} /> Chuỗi {p.streak} ngày</span>
      </div>
      <table className="mt-3 w-full table-fixed border-separate border-spacing-1 text-center text-xs tabular-nums">
        <caption className="sr-only">Năm tuần gần nhất, tuần này ở dòng cuối</caption>
        <thead>
          <tr className="text-muted">
            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => <th key={d} scope="col" className="font-medium">{d}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w[0].day}>
              {w.map((d) => (
                <td key={d.day} title={`${viDate(new Date(`${d.day}T12:00`).getTime())}: ${d.answers} câu`} className={`h-9 rounded-lg ${DAY_CLASS[d.level]} ${d.day === p.today ? "outline-2 outline-ink" : ""}`}>
                  {Number(d.day.slice(8))}
                  <span className="sr-only">{d.day === p.today ? ", hôm nay" : ""}, {DAY_TEXT[d.level]}{d.answers ? `, ${d.answers} câu` : ""}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-soft" aria-hidden>
        <span className="flex items-center gap-1.5"><span className={`size-3 rounded ${DAY_CLASS.some}`} />Có học</span>
        <span className="flex items-center gap-1.5"><span className={`size-3 rounded ${DAY_CLASS.goal}`} />Đủ {goal} câu</span>
      </p>
    </div>
  );
}

function PartAccuracy({ p }: { p: Progress }) {
  const rows = PARTS.map(([source, label, href]) => {
    const a = p.answers.filter((x) => x.source === source).sort((x, y) => x.at - y.at).slice(-30);
    return { label, href, n: a.length, pct: a.length ? Math.round((a.filter((x) => x.correct).length / a.length) * 100) : null };
  });
  return (
    <div className="card">
      <h2 className="text-lg font-semibold">Độ chính xác theo part</h2>
      <p className="text-sm text-muted">30 câu luyện gần nhất mỗi part, không tính đề thi thử. Bấm một dòng để luyện part đó.</p>
      <ul className="mt-2">
        {rows.map((r) => (
          <li key={r.label}>
            <Link href={r.href} className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 hover:bg-track/60">
              <span className="w-13 shrink-0 text-sm font-medium">{r.label}</span>
              <ProgressBar className="flex-1" value={r.pct ?? 0} />
              <span className="w-24 shrink-0 text-right text-sm tabular-nums">
                {r.pct === null ? <span className="text-muted">chưa làm</span> : <><span className="font-semibold">{r.pct}%</span> <span className="text-muted">· {r.n} câu</span></>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TOPIC_TONE = { solid: "bg-emerald-500", learning: "bg-brand-500", weak: "bg-amber-500", new: "bg-track" } as const;

function Topics({ p }: { p: Progress }) {
  const stats = topicStats(p.answers);
  const by = { solid: [] as string[], learning: [] as string[], weak: [] as string[], new: [] as string[] };
  for (const t of TOPICS) by[topicStatus(stats.get(t.id))].push(t.id);
  const keys = Object.keys(by) as (keyof typeof by)[];
  return (
    <div className="card">
      <h2 className="text-lg font-semibold">Chủ điểm ngữ pháp</h2>
      <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {keys.map((k) => by[k].length > 0 && <span key={k} className={TOPIC_TONE[k]} style={{ flexGrow: by[k].length }} />)}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {keys.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-3 rounded ${TOPIC_TONE[k]} ${k === "new" ? "border border-edge" : ""}`} />
            {STATUS_LABELS[k]} <span className="font-semibold tabular-nums">{by[k].length}</span>
          </li>
        ))}
      </ul>
      {by.weak.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 text-sm" aria-label="Chủ điểm cần ôn">
          {by.weak.map((id) => (
            <li key={id}><Link href={`/ngu-phap/bai/?id=${id}`} className="inline-flex min-h-11 items-center underline">{TOPICS.find((t) => t.id === id)?.title}</Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BadgeItem({ b }: { b: Badge }) {
  return (
    <li className="flex flex-col items-center text-center">
      <span className={`grid size-14 place-items-center rounded-full ${b.earned ? "bg-amber-100 text-amber-800 ring-2 ring-amber-500 dark:bg-amber-950 dark:text-amber-200" : "border-2 border-dashed border-edge text-muted"}`}>
        <Icon name={b.icon} className="size-7" />
      </span>
      <span className="mt-2 text-sm font-semibold">
        {b.name}
        <span className="sr-only">{b.earned ? " (đã đạt)" : " (chưa đạt)"}</span>
      </span>
      <span className="text-xs text-muted">{b.desc}</span>
      {!b.earned && b.progress > 0 && <ProgressBar className="mt-1.5 w-20" value={Math.round(b.progress * 100)} label={`Tiến độ huy hiệu ${b.name}`} />}
    </li>
  );
}

function Badges({ all }: { all: Badge[] }) {
  const { earned, next, rest } = splitBadges(all);
  const grid = "grid grid-cols-2 gap-x-3 gap-y-5 min-[420px]:grid-cols-3 sm:grid-cols-4";
  return (
    <div className="card">
      <SectionTitle right={`${earned.length}/${all.length}`}>Huy hiệu</SectionTitle>
      {earned.length > 0 && <ul className={grid}>{earned.map((b) => <BadgeItem key={b.id} b={b} />)}</ul>}
      {next.length > 0 && (
        <>
          <h3 className={`mb-3 text-sm font-medium text-soft ${earned.length ? "mt-6" : ""}`}>{earned.length ? "Sắp đạt" : "Những huy hiệu đầu tiên"}</h3>
          <ul className={grid}>{next.map((b) => <BadgeItem key={b.id} b={b} />)}</ul>
        </>
      )}
      {rest.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer py-2 text-soft">Xem {rest.length} huy hiệu còn lại</summary>
          <ul className={`mt-3 ${grid}`}>{rest.map((b) => <BadgeItem key={b.id} b={b} />)}</ul>
        </details>
      )}
    </div>
  );
}

function HardWords({ p }: { p: Progress }) {
  const hard = hardWords(p.cards, 8);
  return (
    <div className="card">
      <h2 className="font-semibold">Từ khó</h2>
      {hard.length ? (
        <>
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {hard.map((c) => (
              <li key={c.wordId} className="rounded-lg bg-track px-2 py-1">
                <TapText text={getWord(c.wordId)?.word ?? c.wordId.replace(/^u-/, "")} /> <span className="text-xs text-soft">sai {c.wrong}</span>
              </li>
            ))}
          </ul>
          <Link href="/tu-vung/hoc/?che-do=kho" className="btn-ghost mt-3">Luyện từ khó</Link>
        </>
      ) : (
        <EmptyState icon="target">Từ nào bạn sai nhiều lần sẽ nằm ở đây để luyện riêng.</EmptyState>
      )}
    </div>
  );
}

function Tests({ p }: { p: Progress }) {
  const row = "flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-1.5";
  return (
    <div className="card">
      <h2 className="font-semibold">Bài kiểm tra</h2>
      <ul className="mt-1 divide-y divide-line text-sm">
        <li className={row}>
          <span>{p.placement ? `Xếp lớp ${viDate(p.placementAt!)}: chặng ${p.placement.stage}, ~${p.placement.score} điểm` : "Xếp lớp: chưa làm"}</span>
          <Link href="/tien-do/xep-lop/" className="inline-flex min-h-11 items-center underline">{p.placement ? "Làm lại" : "Làm bài"}</Link>
        </li>
        {[...p.stageTests].reverse().map((t) => {
          const r = t.result as StageTestResult;
          return (
            <li key={t.id} className={row}>
              <span>{viDate(t.at)} · chặng {t.stage}: {r.right}/{r.total} {r.passed ? "đạt" : "chưa đạt"}</span>
              {r.passed && <Link href={`/tien-do/chung-nhan/?id=${t.id}`} className="inline-flex min-h-11 items-center underline">Giấy chứng nhận</Link>}
            </li>
          );
        })}
        <li className={row}>
          <span>Thi thử: {p.examScores.length ? `${p.examScores.length} lượt` : "chưa làm"}</span>
          <Link href="/thi-thu/" className="inline-flex min-h-11 items-center underline">{p.examScores.length ? "Xem biểu đồ" : "Thi thử"}</Link>
        </li>
      </ul>
    </div>
  );
}
