"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { paperFromUnits, PART_QUESTIONS, type ExamPart } from "@/lib/exam/paper";
import { scoreExam, type ExamResult, type Tally } from "@/lib/exam/score";
import { getTopic } from "@/lib/grammar/data";
import { SKILL_LABELS } from "@/lib/listening/data";
import { P7_SKILL_LABELS } from "@/lib/reading/data";
import { formatClock } from "@/lib/reading/timing";
import { GROUPS } from "@/lib/vocab/data";

export const PART_NAMES: Record<ExamPart, string> = {
  1: "Part 1 · Mô tả ảnh",
  2: "Part 2 · Hỏi đáp",
  3: "Part 3 · Hội thoại",
  4: "Part 4 · Bài nói",
  5: "Part 5 · Điền câu",
  6: "Part 6 · Điền đoạn",
  7: "Part 7 · Đọc hiểu",
};
const LETTERS = ["A", "B", "C", "D"];
const groupName = (id: string) => GROUPS.find((g) => g.id === id)?.name ?? id;
const skillName = (id: string) => P7_SKILL_LABELS[id] ?? SKILL_LABELS[id] ?? id;
const pct = (t: { correct: number; total: number }) => (t.total ? Math.round((t.correct / t.total) * 100) : 0);

export const ESTIMATE_NOTE =
  "Điểm là ước lượng theo bảng quy đổi do d-toeic tự lập, không phải bảng của ETS. Đề thật còn tính độ khó từng đề, nên điểm thật có thể lệch vài chục điểm.";

function Bar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden>
      <div className={`h-full ${value < 50 ? "bg-red-500" : value < 70 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function TallyList({ items, name, href, limit = 5 }: { items: Tally[]; name: (k: string) => string; href?: (k: string) => string; limit?: number }) {
  return (
    <ul className="mt-2 space-y-2 text-sm">
      {items.slice(0, limit).map((t) => (
        <li key={t.key}>
          <div className="flex justify-between gap-2">
            {href ? <Link href={href(t.key)} className="font-medium underline">{name(t.key)}</Link> : <span className="font-medium">{name(t.key)}</span>}
            <span className="tabular-nums text-slate-500 dark:text-slate-400">
              {t.correct}/{t.total}
            </span>
          </div>
          <Bar value={pct(t)} />
        </li>
      ))}
    </ul>
  );
}

/** Ô điểm: Nghe, Đọc, Tổng. */
export function ScoreTiles({ r }: { r: ExamResult }) {
  return (
    <dl className="grid grid-cols-3 gap-2 text-center">
      {[
        ["Nghe", r.listening, `${r.listeningRaw}/100 câu`],
        ["Đọc", r.reading, `${r.readingRaw}/100 câu`],
        ["Tổng", r.total, "ước lượng"],
      ].map(([k, v, sub]) => (
        <div key={k} className="card px-2">
          <dt className="text-xs text-slate-500 dark:text-slate-400">{k}</dt>
          <dd className="text-2xl font-bold tabular-nums">~{v}</dd>
          <dd className="text-xs text-slate-500 dark:text-slate-400">{sub}</dd>
        </div>
      ))}
    </dl>
  );
}

/** /thi-thu/ket-qua/?id= : điểm ước lượng, phân tích điểm yếu, xem lại câu sai. */
export function ExamResultPage() {
  const id = Number(useSearchParams()?.get("id"));
  const row = useLive(() => getDb().exams.get(id), [id]);
  const paper = useMemo(() => {
    if (!row) return null;
    try {
      return paperFromUnits(row.units, row.seed);
    } catch {
      return null;
    }
  }, [row]);
  const [only, setOnly] = useState<"sai" | "tat-ca">("sai");
  const [part, setPart] = useState<ExamPart>(1);

  if (row === undefined) return <p role="status">Đang tải…</p>;
  if (!row || row.status !== "done") {
    return (
      <section className="card space-y-3">
        <h1 className="text-lg font-bold">Không tìm thấy kết quả</h1>
        <Link href="/thi-thu/" className="btn-primary">Về trang Thi thử</Link>
      </section>
    );
  }
  // Ưu tiên chấm lại từ đề (để có phân tích đầy đủ); đề không dựng lại được thì dùng kết quả đã lưu.
  const r = paper ? scoreExam(paper, row.answers) : (row.result as ExamResult);
  const used = (row.finishedAt ?? row.startedAt) - row.startedAt;
  const shown = paper?.questions.filter((q) => q.part === part && (only === "tat-ca" || row.answers[q.n] !== q.correctIndex)) ?? [];

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Kết quả thi thử</h1>
        <Link href="/thi-thu/" className="text-sm text-slate-500 underline dark:text-slate-400">Về Thi thử</Link>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {new Date(row.startedAt).toLocaleString("vi-VN")} · làm trong {formatClock(used)} · trả lời {r.answered}/200 câu
      </p>
      <ScoreTiles r={r} />
      <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">{ESTIMATE_NOTE}</p>

      <div className="card">
        <h2 className="font-semibold">Theo part</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {r.byPart.map((p) => (
            <li key={p.part}>
              <div className="flex justify-between gap-2">
                <span>{PART_NAMES[p.part]}</span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {p.correct}/{p.total} · {pct(p)}%
                </span>
              </div>
              <Bar value={pct(p)} />
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">Chủ điểm ngữ pháp sai nhiều</h2>
          {r.topics.length ? (
            <TallyList items={r.topics} name={(k) => getTopic(k)?.title ?? k} href={(k) => `/ngu-phap/bai/?id=${k}`} />
          ) : (
            <p className="mt-2 text-sm">Không sai câu ngữ pháp nào ở Part 5/6.</p>
          )}
        </div>
        <div className="card">
          <h2 className="font-semibold">Chủ đề từ vựng yếu nhất</h2>
          <TallyList items={r.groups} name={groupName} href={(k) => `/tu-vung/chu-de/?id=${k}`} />
        </div>
        <div className="card sm:col-span-2">
          <h2 className="font-semibold">Dạng câu hỏi yếu nhất</h2>
          <TallyList items={r.skills.filter((s) => s.total >= 2)} name={skillName} limit={6} />
        </div>
      </div>

      {paper && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Xem lại</h2>
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3, 4, 5, 6, 7] as ExamPart[]).map((p) => (
              <button key={p} type="button" aria-pressed={part === p} onClick={() => setPart(p)} className={part === p ? "btn-primary" : "btn-ghost"}>
                Part {p}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={only === "tat-ca"} onChange={(e) => setOnly(e.target.checked ? "tat-ca" : "sai")} />
            Hiện cả câu đúng ({PART_QUESTIONS[part]} câu)
          </label>
          {shown.length === 0 && <p className="text-sm">Không sai câu nào ở part này.</p>}
          <ol className="space-y-3">
            {shown.map((q) => {
              const a = row.answers[q.n];
              const ok = a === q.correctIndex;
              return (
                <li key={q.n} className={`card space-y-1 text-sm ${ok ? "" : "border-red-300 dark:border-red-900"}`}>
                  <p className="font-medium" lang="en">
                    {q.n}. {q.prompt ?? q.script ?? "Mô tả ảnh"}
                  </p>
                  <ul className="space-y-0.5" lang="en">
                    {q.options.map((o, i) => (
                      <li key={i} className={i === q.correctIndex ? "font-semibold text-emerald-700 dark:text-emerald-300" : i === a ? "text-red-700 line-through dark:text-red-300" : ""}>
                        ({LETTERS[i]}) {o}
                        {i === q.correctIndex ? " ✓" : ""}
                      </li>
                    ))}
                  </ul>
                  {a === undefined && <p className="text-red-700 dark:text-red-300">Bỏ trống.</p>}
                  <p className="text-slate-600 dark:text-slate-300">{q.why}</p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
