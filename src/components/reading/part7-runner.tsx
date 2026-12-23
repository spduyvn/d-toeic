"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { readingAnswers, recordPracticeAnswer } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import type { Part7Item } from "@/lib/content/schema";
import { isMulti, p7QuestionId, P7_SKILL_LABELS, pickPart7, readingOptions } from "@/lib/reading/data";
import { formatClock, timeLimitMs } from "@/lib/reading/timing";
import { ActionBar, FocusHeader, FocusLoading } from "../focus";
import { SavedReason } from "../mistakes/reason-picker";
import { useTranslations } from "../english/english-text";
import { FlowActions, useFlow } from "../plan/flow";
import { useSettings } from "../settings-provider";
import { Clock, useRemaining } from "./countdown";
import { Passages } from "./passages";
import { SetQuestions } from "./set-questions";

type Kind = "don" | "ghep";

/** /doc/luyen/?loai=don|ghep&gio=1 : luyện từng bộ Part 7, có thể đếm giờ theo chuẩn. */
export function Part7Page() {
  const params = useSearchParams();
  const kind: Kind = params?.get("loai") === "ghep" ? "ghep" : "don";
  const timed = params?.get("gio") === "1";
  return <Part7Runner key={`${kind}:${timed}`} kind={kind} timed={timed} />;
}

function Part7Runner({ kind, timed }: { kind: Kind; timed: boolean }) {
  const { settings, loaded } = useSettings();
  const [item, setItem] = useState<Part7Item | null>(null);
  const [round, setRound] = useState(0);
  const last = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!loaded) return;
    void (async () => {
      const seen = new Map<string, number>();
      for (const a of await readingAnswers(getDb())) {
        const id = a.itemId.replace(/-\d+$/, "");
        seen.set(id, (seen.get(id) ?? 0) + 1);
      }
      const next = pickPart7(kind, seen, { stage: settings.stage, rng: Math.random, exclude: last.current });
      last.current = next.id;
      setItem(next);
    })();
  }, [kind, round, loaded, settings.stage]);

  const flow = useFlow();
  const title = flow.title(kind === "ghep" ? "Part 7 · Bài ghép" : "Part 7 · Bài đơn");
  if (!item) return <FocusLoading title={title} exit={flow.exit("/doc/")} />;
  return <SetRun key={`${round}:${item.id}`} item={item} title={title} timed={timed} onNext={() => setRound((n) => n + 1)} />;
}

function SetRun({ item, title, timed, onNext }: { item: Part7Item; title: string; timed: boolean; onNext: () => void }) {
  const vi = useTranslations("reading");
  const flow = useFlow();
  const qs = useMemo(() => item.questions.map((q) => ({ q: q.q, why: q.why, skill: q.skill, ...readingOptions(q, Math.random) })), [item]);
  const [picked, setPicked] = useState<(number | undefined)[]>(() => qs.map(() => undefined));
  const limit = timeLimitMs(isMulti(item) ? "part7multi" : "part7", qs.length);
  const [started] = useState(() => Date.now());
  const [deadline] = useState(() => (timed ? started + limit : null));
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const remaining = useRemaining(finishedAt ? null : deadline);
  const done = picked.every((p) => p !== undefined);
  const right = picked.filter((p, i) => p === qs[i].correctIndex).length;

  const pick = (qi: number, oi: number) => {
    if (picked[qi] !== undefined) return;
    const next = picked.map((p, i) => (i === qi ? oi : p));
    setPicked(next);
    void recordPracticeAnswer(getDb(), { source: "part7", itemId: p7QuestionId(item.id, qi + 1), correct: oi === qs[qi].correctIndex, ms: Date.now() - started });
    if (next.every((p) => p !== undefined)) setFinishedAt(Date.now());
  };

  const used = (finishedAt ?? Date.now()) - started;
  const wrongSkills = [...new Set(qs.filter((q, i) => picked[i] !== undefined && picked[i] !== q.correctIndex).map((q) => q.skill))];

  return (
    <section className="page-wide space-y-4">
      <FocusHeader title={title} exit={flow.exit("/doc/")} value={picked.filter((p) => p !== undefined).length} max={qs.length} progressLabel="Số câu đã trả lời" right={remaining !== null ? <Clock remaining={remaining} /> : undefined} />
      {remaining !== null && remaining < 0 && !done && (
        <p role="alert" className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Đã quá thời gian gợi ý ({formatClock(limit)}). Trong đề thật, nên chọn nhanh một đáp án rồi sang bài khác.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="lg:sticky lg:top-18 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
          <Passages item={item} tools />
        </div>
        <div className="space-y-4">
          <SetQuestions questions={qs} picked={picked} onPick={pick} reveal vi={vi} after={(qi, ok) => !ok && <SavedReason kind="part7" itemId={p7QuestionId(item.id, qi + 1)} />} />
          {done && (
            <div className="card space-y-2" role="status">
              <h2 className="text-lg font-semibold">
                Đúng {right}/{qs.length} câu
              </h2>
              <p className="text-soft">
                Thời gian: {formatClock(used)} · chuẩn khoảng {formatClock(limit)} ({isMulti(item) ? "70" : "60"} giây mỗi câu).
              </p>
              {wrongSkills.length > 0 && <p>Dạng câu sai: {wrongSkills.map((s) => P7_SKILL_LABELS[s] ?? s).join(", ")}.</p>}
            </div>
          )}
          {done && (
            <ActionBar>
              <FlowActions current="reading" onAgain={onNext}>
                <Link href="/doc/" className="btn-ghost min-h-12">Xong</Link>
                <button type="button" className="btn-primary min-h-12 flex-1" onClick={onNext}>Bộ khác</button>
              </FlowActions>
            </ActionBar>
          )}
        </div>
      </div>
    </section>
  );
}
