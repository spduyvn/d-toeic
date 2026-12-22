"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { currentExam, deleteExam, finishExam, markPlayed, saveExamAnswer } from "@/db/exam-repo";
import { getDb, type ExamRow } from "@/db/schema";
import { isListening, paperFromUnits, type ExamPaper, type ExamQuestion, type ExamUnit } from "@/lib/exam/paper";
import { scoreExam } from "@/lib/exam/score";
import { clip, type Clip } from "@/lib/listening/clip";
import { formatClock } from "@/lib/reading/timing";
import { Passage } from "../grammar/passage";
import { Scene } from "../listening/scenes";
import { ActionBar, FocusHeader, FocusLoading, useScrollTop } from "../focus";
import { usePlayer } from "../listening/use-player";
import { Clock, useRemaining } from "../reading/countdown";
import { Passages } from "../reading/passages";
import { SetQuestions } from "../reading/set-questions";
import { Icon } from "../icon";

const LETTERS = ["A", "B", "C", "D"];
/** Thời gian trả lời sau khi nghe xong, như đề thật: Part 1-2 khoảng 5 giây, Part 3-4 khoảng 8 giây mỗi câu. */
const ANSWER_WINDOW_MS = { short: 5_000, talk: 8_000 } as const;

type Answers = Record<number, number>;

const questionsOf = (paper: ExamPaper, u: ExamUnit) => paper.questions.filter((q) => q.unitId === u.id);

function unitClips(u: ExamUnit, qs: ExamQuestion[]): { clips: Clip[]; gap: (i: number) => number } {
  if (u.kind === "p1") return { clips: qs[0].options.map((s) => clip(u.item.voice, s)), gap: (i) => (i ? 900 : 300) };
  if (u.kind === "p2") return { clips: [clip(u.item.voiceQ, u.item.question), ...qs[0].options.map((s) => clip(u.item.voiceA, s))], gap: (i) => (i === 0 ? 300 : i === 1 ? 1100 : 900) };
  if (u.kind === "talk") {
    const clips = u.talk.turns.flatMap((t) => t.clips);
    const firsts = new Set(u.talk.turns.map((t) => t.clips[0].key));
    return { clips, gap: (i) => (i === 0 ? 300 : firsts.has(clips[i].key) ? 650 : 300) };
  }
  return { clips: [], gap: () => 0 };
}

/** /thi-thu/lam/ : làm lượt thi đang dở. Nghe đi một chiều (mỗi bài phát một lần), Đọc đi lại tự do. */
export function ExamRunner() {
  const [row, setRow] = useState<ExamRow | null | undefined>(undefined);
  useEffect(() => {
    void currentExam(getDb()).then((r) => setRow(r ?? null));
  }, []);

  if (row === undefined) return <FocusLoading title="Thi thử" exit="/thi-thu/" />;
  if (row === null) {
    return (
      <section className="card mt-6 space-y-3">
        <h1 className="text-lg font-bold">Không có lượt thi nào đang làm</h1>
        <Link href="/thi-thu/" className="btn-primary">Về trang Thi thử</Link>
      </section>
    );
  }
  return <ExamSession row={row} />;
}

function ExamSession({ row }: { row: ExamRow }) {
  const router = useRouter();
  const id = row.id!;
  const built = useMemo(() => {
    try {
      return { paper: paperFromUnits(row.units, row.seed) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  }, [row.units, row.seed]);
  const [answers, setAnswers] = useState<Answers>(row.answers);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const remaining = useRemaining(row.deadline);
  const submitting = useRef(false);

  const submit = useCallback(async () => {
    if (!built.paper || submitting.current) return;
    submitting.current = true;
    const result = scoreExam(built.paper, answersRef.current);
    await finishExam(getDb(), id, built.paper, result);
    router.push(`/thi-thu/ket-qua/?id=${id}`);
  }, [built.paper, id, router]);

  useEffect(() => {
    if (remaining !== null && remaining <= 0) void submit();
  }, [remaining, submit]);

  const pick = useCallback(
    (n: number, oi: number) => {
      setAnswers((a) => ({ ...a, [n]: oi }));
      void saveExamAnswer(getDb(), id, n, oi);
    },
    [id],
  );

  if (!built.paper) {
    return (
      <section className="card mt-6 space-y-3">
        <h1 className="text-lg font-bold">Không dựng lại được đề này</h1>
        <p className="text-sm">Nội dung app đã thay đổi so với lúc tạo đề ({built.error}). Hãy bỏ lượt này và tạo đề mới.</p>
        <button type="button" className="btn-primary" onClick={() => void deleteExam(getDb(), id).then(() => router.push("/thi-thu/"))}>
          Bỏ lượt này
        </button>
      </section>
    );
  }

  const paper = built.paper;
  const listenUnits = paper.units.filter((u) => isListening(u.part));
  const readUnits = paper.units.filter((u) => !isListening(u.part));
  return (
    <ExamBody
      paper={paper}
      listenUnits={listenUnits}
      readUnits={readUnits}
      played={row.played}
      answers={answers}
      remaining={remaining ?? 0}
      onPick={pick}
      onPlayed={(unitId) => void markPlayed(getDb(), id, unitId)}
      onSubmit={() => void submit()}
    />
  );
}

interface BodyProps {
  paper: ExamPaper;
  listenUnits: ExamUnit[];
  readUnits: ExamUnit[];
  played: string[];
  answers: Answers;
  remaining: number;
  onPick: (n: number, oi: number) => void;
  onPlayed: (unitId: string) => void;
  onSubmit: () => void;
}

function ExamBody({ paper, listenUnits, readUnits, played, answers, remaining, onPick, onPlayed, onSubmit }: BodyProps) {
  const [li, setLi] = useState(() => {
    const i = listenUnits.findIndex((u) => !played.includes(u.id));
    return i < 0 ? listenUnits.length : i;
  });
  const [ri, setRi] = useState(0);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const inListening = li < listenUnits.length;
  const answered = Object.keys(answers).length;

  const skipListening = () => {
    for (const u of listenUnits.slice(li)) onPlayed(u.id);
    setLi(listenUnits.length);
    setConfirmSkip(false);
  };

  const header = (
    <FocusHeader
      title={`${inListening ? "Nghe" : "Đọc"} · đã làm ${answered}/200`}
      exit="/thi-thu/"
      value={answered}
      max={200}
      progressLabel="Số câu đã làm"
      right={<Clock remaining={remaining} />}
      confirm="Bài được lưu nhưng đồng hồ vẫn chạy khi bạn rời đi. Vào lại Thi thử để làm tiếp."
    />
  );

  if (inListening) {
    const u = listenUnits[li];
    return (
      <section className="space-y-4">
        {header}
        <ListenUnit
          key={u.id}
          unit={u}
          qs={questionsOf(paper, u)}
          answers={answers}
          onPick={onPick}
          onPlayed={() => onPlayed(u.id)}
          autoStart={li > 0 || played.length > 0}
          onNext={() => setLi((i) => i + 1)}
        />
        <div className="border-t border-line pt-3 text-sm">
          {confirmSkip ? (
            <div className="space-y-2" role="alertdialog" aria-label="Xác nhận bỏ qua phần Nghe">
              <p>Bỏ qua {listenUnits.length - li} bài nghe còn lại và sang phần Đọc? Các câu chưa làm tính là sai, không quay lại được.</p>
              <div className="flex gap-2">
                <button type="button" className="btn-primary" onClick={skipListening}>Sang phần Đọc</button>
                <button type="button" className="btn-ghost" onClick={() => setConfirmSkip(false)}>Ở lại</button>
              </div>
            </div>
          ) : (
            <button type="button" className="text-muted underline" onClick={() => setConfirmSkip(true)}>
              Bỏ qua phần Nghe còn lại
            </button>
          )}
        </div>
      </section>
    );
  }

  const u = readUnits[ri];
  const qs = questionsOf(paper, u);
  const readQs = paper.questions.filter((q) => !isListening(q.part));
  const blank = readQs.filter((q) => answers[q.n] === undefined).length;
  // Sang bài khác thì về đầu trang và bỏ câu hỏi nộp bài đang mở.
  const go = (i: number) => {
    setRi(i);
    setConfirmSubmit(false);
    window.scrollTo(0, 0);
  };
  const unitOfQ = (n: number) => readUnits.findIndex((x) => paper.questions[n - 1].unitId === x.id);

  return (
    <section className="page-wide space-y-4">
      {header}
      <ReadUnit key={u.id} unit={u} qs={qs} answers={answers} onPick={onPick} />

      <details className="card">
        <summary className="cursor-pointer font-semibold">Bảng câu 101-200 (còn {blank} câu trống)</summary>
        <ol className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-10" aria-label="Chuyển đến câu">
          {readQs.map((q) => (
            <li key={q.n}>
              <button
                type="button"
                onClick={() => go(unitOfQ(q.n))}
                aria-label={`Câu ${q.n}${answers[q.n] === undefined ? ", chưa làm" : ", đã làm"}`}
                className={`h-11 w-full rounded-lg border text-sm tabular-nums ${q.unitId === u.id ? "border-brand-600 ring-2 ring-brand-500" : "border-slate-300 dark:border-slate-600"} ${answers[q.n] === undefined ? "" : "bg-brand-600 text-white"}`}
              >
                {q.n}
              </button>
            </li>
          ))}
        </ol>
      </details>

      {!confirmSubmit && ri < readUnits.length - 1 && <button type="button" className="text-sm text-muted underline" onClick={() => setConfirmSubmit(true)}>Nộp bài sớm</button>}
      <ActionBar>
        {confirmSubmit ? (
          <div className="flex-1 space-y-3" role="alertdialog" aria-label="Xác nhận nộp bài">
            <p>{blank ? `Còn ${blank} câu Đọc chưa làm (tính là sai). ` : ""}Nộp bài và xem điểm? Còn {formatClock(Math.max(0, remaining))}.</p>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost min-h-12" autoFocus onClick={() => setConfirmSubmit(false)}>Làm tiếp</button>
              <button type="button" className="btn-primary min-h-12 flex-1" onClick={onSubmit}>Nộp bài</button>
            </div>
          </div>
        ) : (
          <>
            <button type="button" className="btn-ghost min-h-12" disabled={ri === 0} onClick={() => go(ri - 1)}><Icon name="arrowLeft" /> Trước</button>
            <span className="flex-1 text-center text-sm text-muted">
              Câu {qs[0].n}{qs.length > 1 ? `-${qs[qs.length - 1].n}` : ""} · Part {u.part}
            </span>
            {ri < readUnits.length - 1 ? (
              <button type="button" className="btn-primary min-h-12" onClick={() => go(ri + 1)}>Tiếp <Icon name="arrowRight" /></button>
            ) : (
              <button type="button" className="btn-primary min-h-12" onClick={() => setConfirmSubmit(true)}>Nộp bài</button>
            )}
          </>
        )}
      </ActionBar>
    </section>
  );
}

type ListenPhase = "ready" | "playing" | "blocked" | "answering";

/** Một bài nghe trong đề: phát đúng một lần, sau đó có vài giây để chọn rồi tự sang bài sau. */
function ListenUnit({ unit, qs, answers, onPick, onPlayed, autoStart, onNext }: { unit: ExamUnit; qs: ExamQuestion[]; answers: Answers; onPick: (n: number, oi: number) => void; onPlayed: () => void; autoStart: boolean; onNext: () => void }) {
  const player = usePlayer({ normal: true });
  const [phase, setPhase] = useState<ListenPhase>("ready");
  const [windowEnd, setWindowEnd] = useState<number | null>(null);
  const left = useRemaining(windowEnd);
  useScrollTop();
  const { clips, gap } = useMemo(() => unitClips(unit, qs), [unit, qs]);
  const started = useRef(false);

  const start = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    setPhase("playing");
    onPlayed();
    const ok = await player.play(clips, { gapBefore: gap });
    if (!ok) {
      // Bị chặn tự phát (hoặc đã rời bài): cho bấm Nghe để phát.
      started.current = false;
      setPhase("blocked");
      return;
    }
    setPhase("answering");
    setWindowEnd(Date.now() + (unit.kind === "talk" ? ANSWER_WINDOW_MS.talk * qs.length : ANSWER_WINDOW_MS.short));
  }, [clips, gap, onPlayed, player, qs.length, unit.kind]);

  useEffect(() => {
    if (!autoStart) return;
    const t = setTimeout(() => void start(), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (left !== null && left <= 0) onNext();
  }, [left, onNext]);

  const single = unit.kind === "p1" || unit.kind === "p2";
  useEffect(() => {
    if (!single) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= qs[0].options.length) onPick(qs[0].n, n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [single, qs, onPick]);

  const status =
    phase === "ready" ? "Bấm Nghe để bắt đầu. Bài chỉ phát một lần." : phase === "blocked" ? "Trình duyệt chặn tự phát. Bấm Nghe để phát." : phase === "playing" ? "Đang phát…" : `Chọn đáp án · tự sang bài sau ${left !== null ? Math.max(0, Math.ceil(left / 1000)) : ""} giây`;

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        Part {unit.part} · câu {qs[0].n}
        {qs.length > 1 ? `-${qs[qs.length - 1].n}` : ""}
      </p>
      {unit.kind === "p1" && <Scene id={unit.item.scene} label="Ảnh của câu Part 1. Nghe bốn câu mô tả rồi chọn câu đúng." />}
      {unit.kind === "p2" && <p className="font-medium">Nghe câu hỏi và ba lời đáp, chọn lời đáp phù hợp nhất.</p>}
      {player.fallback && <p className="text-xs text-amber-700 dark:text-amber-300">Chưa có tệp âm thanh (chưa tải gói nghe), đang đọc bằng giọng của thiết bị.</p>}
      {single ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="list">
          {qs[0].options.map((_, oi) => (
            <li key={oi}>
              <button
                type="button"
                aria-pressed={answers[qs[0].n] === oi}
                onClick={() => onPick(qs[0].n, oi)}
                className={`min-h-12 w-full rounded-xl border px-4 font-semibold ${answers[qs[0].n] === oi ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-surface hover:border-brand-500 dark:border-slate-600"}`}
              >
                ({LETTERS[oi]}) <kbd className="ml-1 text-xs opacity-70">{oi + 1}</kbd>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <SetQuestions questions={qs.map((q) => ({ q: q.prompt ?? "", options: q.options, correctIndex: q.correctIndex }))} picked={qs.map((q) => answers[q.n])} onPick={(qi, oi) => onPick(qs[qi].n, oi)} reveal={false} numberFrom={qs[0].n} />
      )}
      <ActionBar>
        <p className="min-w-0 flex-1 text-sm text-soft" aria-live="polite">{status}</p>
        {(phase === "ready" || phase === "blocked") && (
          <button type="button" className="btn-primary min-h-12" onClick={() => void start()}><Icon name="play" /> Nghe</button>
        )}
        {phase === "answering" && (
          <button type="button" className="btn-primary min-h-12" onClick={onNext}>Bài tiếp <Icon name="arrowRight" /></button>
        )}
      </ActionBar>
    </div>
  );
}

/** Một bài Đọc trong đề: Part 5 một câu, Part 6 đoạn văn bốn chỗ trống, Part 7 một bộ bài đọc. */
function ReadUnit({ unit, qs, answers, onPick }: { unit: ExamUnit; qs: ExamQuestion[]; answers: Answers; onPick: (n: number, oi: number) => void }) {
  const questions = qs.map((q) => ({ q: q.prompt ?? "", options: q.options, correctIndex: q.correctIndex }));
  const picked = qs.map((q) => answers[q.n]);
  const pick = (qi: number, oi: number) => onPick(qs[qi].n, oi);
  if (unit.kind === "p6") {
    return (
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Passage p={unit.item} filled={new Map()} />
        <SetQuestions questions={questions.map((q, i) => ({ ...q, q: `Chỗ trống [${i + 1}]` }))} picked={picked} onPick={pick} reveal={false} numberFrom={qs[0].n} />
      </div>
    );
  }
  if (unit.kind === "p7") {
    return (
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="lg:sticky lg:top-18 lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto">
          <Passages item={unit.item} />
        </div>
        <SetQuestions questions={questions} picked={picked} onPick={pick} reveal={false} numberFrom={qs[0].n} />
      </div>
    );
  }
  return <SetQuestions questions={questions} picked={picked} onPick={pick} reveal={false} numberFrom={qs[0].n} />;
}
