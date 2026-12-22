"use client";

import Link from "next/link";
import { TOPICS } from "@/lib/grammar/data";
import { STATUS_LABELS, topicStats, topicStatus } from "@/lib/grammar/stats";
import { SKILL_NAMES } from "@/lib/placement/bank";
import type { StageTestResult } from "@/lib/placement/stage-test";
import { STAGES } from "@/lib/plan/stages";
import { hardWords } from "@/lib/srs/plan";
import { getWord } from "@/lib/vocab/data";
import { useSettings } from "../settings-provider";
import { ScoreCard } from "./score-card";
import { useProgress, type Progress } from "./use-progress";

const PARTS = [
  ["part1", "Part 1"],
  ["part2", "Part 2"],
  ["part3", "Part 3"],
  ["part4", "Part 4"],
  ["part5", "Part 5"],
  ["part6", "Part 6"],
  ["part7", "Part 7"],
] as const;

function Bar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <div className={`h-full ${pct >= 100 ? "bg-emerald-500" : "bg-brand-600"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** /tien-do/ : lộ trình 4 chặng, mục tiêu chặng, điểm dự đoán, độ chính xác theo part, chủ điểm, từ khó, huy hiệu. */
export function ProgressPage() {
  const { settings } = useSettings();
  const p = useProgress();
  if (!p) return <p role="status">Đang tải…</p>;
  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Tiến độ</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Chuỗi {p.streak} ngày · biết {p.knownWords} từ · đang học chặng {settings.stage}
        </p>
      </div>

      {!p.placement && (
        <div className="card space-y-2 border-brand-500">
          <h2 className="font-semibold">Chưa làm bài xếp lớp</h2>
          <p className="text-sm">24 câu, khoảng 15 phút, để app chọn chặng bắt đầu phù hợp.</p>
          <Link href="/tien-do/xep-lop/" className="btn-primary">Làm bài xếp lớp</Link>
        </div>
      )}

      <ScoreCard p={p.prediction} target={settings.targetScore} />

      <Roadmap p={p} stage={settings.stage} />

      <PartAccuracy p={p} />

      <Topics p={p} />

      <HardWords p={p} />

      <div>
        <h2 className="mb-2 text-lg font-semibold">Huy hiệu</h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {p.badges.map((b) => (
            <li key={b.id} className={`card flex items-start gap-2 p-3 ${b.earned ? "" : "opacity-60"}`}>
              <span aria-hidden className={`text-2xl ${b.earned ? "" : "grayscale"}`}>{b.icon}</span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold">
                  {b.name}
                  <span className="sr-only">{b.earned ? " (đã đạt)" : " (chưa đạt)"}</span>
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">{b.desc}</span>
                {!b.earned && b.progress > 0 && <span className="mt-1 block"><Bar value={b.progress} label={`Tiến độ huy hiệu ${b.name}`} /></span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card space-y-2">
        <h2 className="font-semibold">Bài xếp lớp và kiểm tra</h2>
        {p.placement ? (
          <p className="text-sm">
            Xếp lớp ngày {new Date(p.placementAt!).toLocaleDateString("vi-VN")}: chặng {p.placement.stage}, khoảng {p.placement.score} điểm.{" "}
            <Link href="/tien-do/xep-lop/" className="underline">Làm lại</Link>
          </p>
        ) : (
          <p className="text-sm">Chưa làm bài xếp lớp.</p>
        )}
        {p.stageTests.length > 0 && (
          <ul className="space-y-1 text-sm">
            {[...p.stageTests].reverse().map((t) => {
              const r = t.result as StageTestResult;
              return (
                <li key={t.id}>
                  {new Date(t.at).toLocaleDateString("vi-VN")} · chặng {t.stage}: {r.right}/{r.total} {r.passed ? "✓ đạt" : "chưa đạt"}
                  {r.passed && (
                    <>
                      {" · "}
                      <Link href={`/tien-do/chung-nhan/?id=${t.id}`} className="underline">Giấy chứng nhận</Link>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-sm">
          Đề thi thử: <Link href="/thi-thu/" className="underline">{p.examScores.length ? `${p.examScores.length} lượt, xem biểu đồ` : "chưa làm"}</Link>
        </p>
      </div>
    </section>
  );
}

function Roadmap({ p, stage }: { p: Progress; stage: number }) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Lộ trình</h2>
      <ol className="space-y-3">
        {STAGES.map((s) => {
          const passed = p.stagesPassed.includes(s.order);
          const current = s.order === stage;
          return (
            <li key={s.id} className={`card space-y-2 ${current ? "border-brand-500 ring-1 ring-brand-500" : ""}`} aria-current={current ? "step" : undefined}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold">{s.name}</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {s.scoreFrom}-{s.scoreTo} điểm{passed ? " · ✓ đã qua" : current ? " · đang học" : ""}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{s.summary}</p>
              {current ? (
                <>
                  <ul className="space-y-2 text-sm">
                    {p.goals.map((g) => (
                      <li key={g.skill}>
                        <div className="flex justify-between gap-2">
                          <span className="font-medium">{SKILL_NAMES[g.skill]}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">{g.detail}</span>
                        </div>
                        <Bar value={g.value} label={`Mục tiêu ${SKILL_NAMES[g.skill]}`} />
                      </li>
                    ))}
                  </ul>
                  <details className="text-sm">
                    <summary className="cursor-pointer text-slate-600 dark:text-slate-300">Nội dung của chặng</summary>
                    <dl className="mt-2 space-y-1">
                      {(Object.keys(s.goals) as (keyof typeof s.goals)[]).map((k) => (
                        <div key={k}>
                          <dt className="inline font-medium">{SKILL_NAMES[k]}: </dt>
                          <dd className="inline">{s.goals[k]}</dd>
                        </div>
                      ))}
                    </dl>
                  </details>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/tien-do/kiem-tra/?chang=${s.order}`} className={p.ready ? "btn-primary" : "btn-ghost"}>Kiểm tra cuối chặng</Link>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{p.ready ? "Bạn đã sẵn sàng." : "Nên làm khi các mục tiêu đạt khoảng 70%."}</span>
                  </div>
                </>
              ) : (
                s.order < stage &&
                !passed && (
                  <Link href={`/tien-do/kiem-tra/?chang=${s.order}`} className="text-sm underline">Làm bài kiểm tra chặng này</Link>
                )
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PartAccuracy({ p }: { p: Progress }) {
  const rows = PARTS.map(([source, label]) => {
    const a = p.answers.filter((x) => x.source === source).sort((x, y) => x.at - y.at).slice(-30);
    return { label, n: a.length, acc: a.length ? a.filter((x) => x.correct).length / a.length : null };
  });
  return (
    <div className="card">
      <h2 className="font-semibold">Độ chính xác theo part</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">30 câu luyện gần nhất mỗi part (không tính đề thi thử).</p>
      <ul className="mt-2 space-y-2 text-sm">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex justify-between gap-2">
              <span>{r.label}</span>
              <span className="tabular-nums text-slate-500 dark:text-slate-400">{r.acc === null ? "chưa làm" : `${Math.round(r.acc * 100)}% · ${r.n} câu`}</span>
            </div>
            <Bar value={r.acc ?? 0} label={`Độ chính xác ${r.label}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Topics({ p }: { p: Progress }) {
  const stats = topicStats(p.answers);
  const counts = { new: 0, weak: 0, learning: 0, solid: 0 };
  const weak: string[] = [];
  for (const t of TOPICS) {
    const st = topicStatus(stats.get(t.id));
    counts[st] += 1;
    if (st === "weak") weak.push(t.id);
  }
  return (
    <div className="card">
      <h2 className="font-semibold">Chủ điểm ngữ pháp</h2>
      <p className="mt-1 text-sm">
        {(Object.keys(counts) as (keyof typeof counts)[]).map((k, i) => (
          <span key={k}>
            {i > 0 && " · "}
            {STATUS_LABELS[k]} {counts[k]}
          </span>
        ))}
      </p>
      {weak.length > 0 && (
        <p className="mt-2 text-sm">
          Cần ôn:{" "}
          {weak.map((id, i) => (
            <span key={id}>
              {i > 0 && ", "}
              <Link href={`/ngu-phap/bai/?id=${id}`} className="underline">{TOPICS.find((t) => t.id === id)?.title}</Link>
            </span>
          ))}
        </p>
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
          <ul className="mt-2 flex flex-wrap gap-2 text-sm" lang="en">
            {hard.map((c) => (
              <li key={c.wordId} className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                {getWord(c.wordId)?.word ?? c.wordId.replace(/^u-/, "")} <span className="text-xs text-red-700 dark:text-red-300">sai {c.wrong}</span>
              </li>
            ))}
          </ul>
          <Link href="/tu-vung/hoc/?che-do=kho" className="btn-ghost mt-3">Luyện từ khó</Link>
        </>
      ) : (
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Chưa có từ nào sai nhiều.</p>
      )}
    </div>
  );
}
