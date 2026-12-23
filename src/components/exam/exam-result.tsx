"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { isListening, paperFromUnits, PART_QUESTIONS, type ExamPart, type ExamQuestion, type ExamUnit } from "@/lib/exam/paper";
import { scoreExam, type ExamResult, type Tally } from "@/lib/exam/score";
import { getTopic } from "@/lib/grammar/data";
import { clip } from "@/lib/listening/clip";
import { SKILL_LABELS } from "@/lib/listening/data";
import { P7_SKILL_LABELS } from "@/lib/reading/data";
import { formatClock } from "@/lib/reading/timing";
import { GROUPS } from "@/lib/vocab/data";
import { EnglishLine, spoken, useTranslations } from "../english/english-text";
import { Passage } from "../grammar/passage";
import { Passages } from "../reading/passages";
import { Icon } from "../icon";
import { ClipLine, Transcript } from "../listening/player-ui";
import { usePlayer, type Player } from "../listening/use-player";
import { Loading, ProgressBar } from "../ui";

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
    <ProgressBar className="w-full" value={value} tone={value < 50 ? "bad" : value < 70 ? "warn" : "ok"} />
  );
}

function TallyList({ items, name, href, limit = 5 }: { items: Tally[]; name: (k: string) => string; href?: (k: string) => string; limit?: number }) {
  return (
    <ul className="mt-2 space-y-2 text-sm">
      {items.slice(0, limit).map((t) => (
        <li key={t.key}>
          <div className="flex items-center justify-between gap-2">
            {href ? <Link href={href(t.key)} className="inline-flex min-h-9 items-center font-medium underline">{name(t.key)}</Link> : <span className="font-medium">{name(t.key)}</span>}
            <span className="tabular-nums text-muted">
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
          <dt className="text-xs text-muted">{k}</dt>
          <dd className="text-2xl font-bold tabular-nums">~{v}</dd>
          <dd className="text-xs text-muted">{sub}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Xem lại một câu Nghe: nghe lại, dịch và tra từ từng câu. Đã nộp bài nên không còn gì phải giấu. */
function ListeningReview({ q, picked, unit, player }: { q: ExamQuestion; picked?: number; unit: ExamUnit; player: Player }) {
  const vi = useTranslations();
  const voice = unit.kind === "p1" ? unit.item.voice : unit.kind === "p2" ? unit.item.voiceA : null;
  return (
    <>
      {unit.kind === "p2" ? (
        <ClipLine clip={clip(unit.item.voiceQ, unit.item.question)} player={player} prefix={`${q.n}.`} vi={vi(unit.item.question)} />
      ) : q.prompt ? (
        <EnglishLine text={q.prompt} vi={vi(q.prompt)} prefix={<span className="mr-1 font-semibold">{q.n}.</span>} />
      ) : (
        <p className="font-medium">{q.n}. Mô tả ảnh</p>
      )}
      <ul>
        {q.options.map((o, i) => {
          const right = i === q.correctIndex;
          const line = { prefix: `(${LETTERS[i]})`, vi: vi(o) };
          return (
            <li key={i} className={right ? "font-semibold text-emerald-700 dark:text-emerald-300" : i === picked ? "text-red-700 dark:text-red-300" : ""}>
              {voice ? <ClipLine clip={clip(voice, o)} player={player} correct={right} {...line} /> : (
                <EnglishLine text={o} vi={line.vi} prefix={<span className="mr-1 font-semibold">{line.prefix}{right && <Icon name="check" label="đáp án đúng" className="ml-1 inline size-4" />}</span>} />
              )}
            </li>
          );
        })}
      </ul>
      {unit.kind === "talk" && (
        <details>
          <summary className="min-h-9 cursor-pointer py-1.5 font-medium">Lời thoại của bài</summary>
          <Transcript turns={unit.talk.turns} player={player} />
        </details>
      )}
    </>
  );
}

/** Xem lại một câu Đọc: dịch, nghe, tra từ; mở được cả bài đọc của câu. */
function ReadingReview({ q, picked, unit }: { q: ExamQuestion; picked?: number; unit: ExamUnit }) {
  const vi = useTranslations("reading");
  const number = <span className="mr-1 font-semibold">{q.n}.</span>;
  const prompt = q.prompt ?? "";
  // Chỉ dịch phương án là cụm từ hay câu; phương án một từ thì chạm vào để xem nghĩa.
  return (
    <>
      {unit.kind === "p6" ? <p className="font-medium">{number}{prompt}</p> : <EnglishLine className="font-medium" text={prompt} vi={vi(prompt)} prefix={number} speech={spoken(prompt, q.options[q.correctIndex])} />}
      <ul>
        {q.options.map((o, i) => {
          const right = i === q.correctIndex;
          return (
            <li key={i} className={right ? "font-semibold text-emerald-700 dark:text-emerald-300" : i === picked ? "text-red-700 dark:text-red-300" : ""}>
              <EnglishLine text={o} vi={unit.kind === "p5" ? undefined : vi(o)} prefix={<span className="mr-1 font-semibold">({LETTERS[i]}){right && <Icon name="check" label="đáp án đúng" className="ml-1 inline size-4" />}{i === picked && !right && <Icon name="x" label="bạn chọn, sai" className="ml-1 inline size-4" />}</span>} />
            </li>
          );
        })}
      </ul>
      {(unit.kind === "p6" || unit.kind === "p7") && (
        <details>
          <summary className="min-h-9 cursor-pointer py-1.5 font-medium">Xem lại bài đọc</summary>
          <div className="mt-2">{unit.kind === "p6" ? <Passage p={unit.item} filled={ALL_BLANKS} tools /> : <Passages item={unit.item} tools />}</div>
        </details>
      )}
    </>
  );
}

const ALL_BLANKS = new Map([1, 2, 3, 4].map((n) => [n, true]));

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
  const player = usePlayer();
  const [only, setOnly] = useState<"sai" | "tat-ca">("sai");
  const [part, setPart] = useState<ExamPart>(1);

  if (row === undefined) return <Loading />;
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
        <h1 className="text-2xl font-bold sm:text-3xl">Kết quả thi thử</h1>
        <Link href="/thi-thu/" className="inline-flex min-h-11 items-center text-sm text-muted underline">Về Thi thử</Link>
      </div>
      <p className="text-sm text-soft">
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
                <span className="tabular-nums text-muted">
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
          <h2 className="font-semibold">Nhóm từ vựng yếu nhất</h2>
          <TallyList items={r.groups} name={groupName} href={(k) => `/tu-vung/#nhom-${k}`} />
        </div>
        <div className="card sm:col-span-2">
          <h2 className="font-semibold">Dạng câu hỏi yếu nhất</h2>
          <TallyList items={r.skills.filter((s) => s.total >= 2)} name={skillName} limit={6} />
        </div>
      </div>

      {paper && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Xem lại</h2>
          <p className="text-sm text-soft">Các câu chọn sai đã vào <Link href="/so-loi/" className="underline">Sổ lỗi sai</Link> để hỏi lại từ ngày mai.</p>
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3, 4, 5, 6, 7] as ExamPart[]).map((p) => (
              <button key={p} type="button" aria-pressed={part === p} onClick={() => setPart(p)} className={part === p ? "btn-primary" : "btn-ghost"}>
                Part {p}
              </button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-brand-600" checked={only === "tat-ca"} onChange={(e) => setOnly(e.target.checked ? "tat-ca" : "sai")} />
            Hiện cả câu đúng ({PART_QUESTIONS[part]} câu)
          </label>
          {shown.length === 0 && <p className="text-sm">Không sai câu nào ở part này.</p>}
          <ol className="space-y-3">
            {shown.map((q) => {
              const a = row.answers[q.n];
              const ok = a === q.correctIndex;
              return (
                <li key={q.n} className={`card space-y-1 text-sm ${ok ? "" : "border-red-300 dark:border-red-900"}`}>
                  {isListening(q.part) ? <ListeningReview q={q} picked={a} unit={paper!.units.find((u) => u.id === q.unitId)!} player={player} /> : <ReadingReview q={q} picked={a} unit={paper!.units.find((u) => u.id === q.unitId)!} />}
                  {a === undefined && <p className="text-red-700 dark:text-red-300">Bỏ trống.</p>}
                  <p className="text-soft">{q.why}</p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
