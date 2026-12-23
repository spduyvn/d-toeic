"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { listeningAnswers, recordPracticeAnswer } from "@/db/practice-repo";
import { openMistakeIds } from "@/db/mistake-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import type { AnswerRow } from "@/db/schema";
import { PART1, PART2, SKILL_LABELS, talkQuestionId, type DictationItem, type ListeningSource, type Talk } from "@/lib/listening/data";
import { historyOf, pickDictation, pickItems, pickTalk, skillSummary } from "@/lib/listening/practice";
import { PART_LABELS } from "@/lib/listening/stats";
import type { Part1Item, Part2Item } from "@/lib/content/schema";
import type { Reason } from "@/lib/mistakes/schedule";
import { PendingReason, SavedReason } from "../mistakes/reason-picker";
import { FlowActions, useFlow } from "../plan/flow";
import { useSettings } from "../settings-provider";
import { DictationView } from "./dictation-view";
import { Part1Question, Part2Question, TalkView } from "./questions";
import { usePlayer } from "./use-player";
import { ActionBar, FocusHeader, FocusLoading, SessionSummary } from "../focus";

const MODES: Record<string, ListeningSource> = { part1: "part1", part2: "part2", part3: "part3", part4: "part4", "chinh-ta": "dictation" };
const COUNT: Partial<Record<ListeningSource, number>> = { part1: 6, part2: 10, dictation: 10 };

export function ListeningPage() {
  const params = useSearchParams();
  const raw = params?.get("che-do") ?? "part1";
  const source = MODES[raw] ?? "part1";
  const flow = useFlow();
  const answers = useLive(() => listeningAnswers(getDb()));
  const waiting = useLive(() => openMistakeIds(getDb()));
  const [round, setRound] = useState(0);
  if (!answers || !waiting) return <FocusLoading title={flow.title(PART_LABELS[source])} exit={flow.exit("/nghe/")} />;
  return <Round key={`${source}:${round}`} source={source} answers={answers} waiting={waiting} onAgain={() => setRound((n) => n + 1)} />;
}

type Result = { skill?: string; correct: boolean; text?: string; score?: number };

/** Một lượt luyện; hàng đợi chốt lúc bắt đầu lượt để câu trả lời mới không làm đổi câu đang làm. */
function Round({ source, answers, waiting, onAgain }: { source: ListeningSource; answers: AnswerRow[]; waiting: Set<string>; onAgain: () => void }) {
  const { settings } = useSettings();
  const player = usePlayer();
  const flow = useFlow();
  const [rng] = useState(() => Math.random);
  const [queue] = useState(() => {
    const h = { ...historyOf(answers, source), waiting };
    const o = { count: COUNT[source] ?? 1, stage: settings.stage, rng };
    if (source === "part1") return pickItems(PART1, h, o);
    if (source === "part2") return pickItems(PART2, h, o);
    if (source === "dictation") return pickDictation(h, o);
    return [pickTalk(source === "part3" ? 3 : 4, h, { stage: settings.stage, rng })];
  });
  const [results, setResults] = useState<Result[]>([]);
  const step = results.length;

  // Part 3/4 là một bài ba câu; các phần khác mỗi câu một bước.
  const isTalk = source === "part3" || source === "part4";
  const [talkDone, setTalkDone] = useState(0);
  const max = isTalk ? 3 : queue.length;
  const header = <FocusHeader title={flow.title(PART_LABELS[source])} exit={flow.exit("/nghe/")} value={isTalk ? talkDone : step} max={max} progressLabel="Tiến độ lượt luyện" />;
  const again = (
    <FlowActions current="listening" onAgain={onAgain}>
      <Link href="/nghe/" className="btn-ghost min-h-12">Xong</Link>
      <button type="button" className="btn-primary min-h-12 flex-1" onClick={onAgain}>{isTalk ? "Bài khác" : "Lượt khác"}</button>
    </FlowActions>
  );

  const reason = useRef<Reason | undefined>(undefined);
  const save = (itemId: string, correct: boolean, ms: number) => void recordPracticeAnswer(getDb(), { source, itemId, correct, ms, reason: correct ? undefined : reason.current });

  if (isTalk) {
    const talk = queue[0] as Talk;
    return (
      <section className="space-y-4">
        {header}
        <p className="text-sm text-soft">
          Đọc trước ba câu hỏi, rồi nghe {source === "part3" ? "hội thoại" : "bài nói"} và chọn đáp án. Như đề thật, bài chỉ phát một lần, nhưng bạn có thể bấm nghe lại.
        </p>
        <TalkView
          talk={talk}
          rng={rng}
          player={player}
          after={(n, ok) => !ok && <SavedReason kind={talk.part === 3 ? "part3" : "part4"} itemId={talkQuestionId(talk.id, n)} />}
          onAnswer={(n, _q, correct, ms) => {
            save(talkQuestionId(talk.id, n), correct, ms);
            setTalkDone((d) => d + 1);
          }}
        />
        {talkDone >= 3 && <ActionBar>{again}</ActionBar>}
      </section>
    );
  }

  if (step >= queue.length) return <Summary source={source} results={results} actions={again} header={header} />;

  const label = `Câu ${step + 1}/${queue.length}`;

  if (source === "dictation") {
    const item = queue[step] as DictationItem;
    return (
      <section className="space-y-4">
        {header}
        <DictationView
          key={item.id}
          item={item}
          label={label}
          player={player}
          onDone={(r, ms) => {
            save(item.id, r.correct, ms);
            setResults((prev) => [...prev, { correct: r.correct, score: r.score, text: item.clip.text }]);
          }}
        />
      </section>
    );
  }

  const item = queue[step] as Part1Item | Part2Item;
  const done = (correct: boolean, ms: number) => {
    player.stop();
    save(item.id, correct, ms);
    reason.current = undefined;
    setResults((prev) => [...prev, { correct, skill: item.skill }]);
  };
  const after = (ok: boolean) => !ok && <PendingReason kind={source === "part1" ? "part1" : "part2"} onPick={(r) => (reason.current = r)} />;
  return (
    <section className="space-y-4">
      {header}
      {source === "part1" ? (
        <Part1Question key={item.id} item={item as Part1Item} label={`Part 1 · ${label}`} rng={rng} player={player} after={after} onDone={done} />
      ) : (
        <Part2Question key={item.id} item={item as Part2Item} label={`Part 2 · ${label}`} rng={rng} player={player} after={after} onDone={done} />
      )}
    </section>
  );
}

function Summary({ source, results, actions, header }: { source: ListeningSource; results: Result[]; actions: React.ReactNode; header: React.ReactNode }) {
  const right = results.filter((r) => r.correct).length;
  const weak = skillSummary(results).filter((s) => s.wrong > 0);
  const avg = source === "dictation" ? Math.round((results.reduce((s, r) => s + (r.score ?? 0), 0) / Math.max(1, results.length)) * 100) : null;
  return (
    <section className="space-y-4">
      {header}
      <SessionSummary right={right} total={results.length} extra={avg !== null ? `Trung bình đúng ${avg}% số từ` : undefined} actions={actions}>
        {weak.length > 0 && (
          <div>
            <h3 className="font-semibold">Dạng câu còn sai</h3>
            <ul className="mt-1 space-y-1 text-sm">
              {weak.map((w) => (
                <li key={w.skill}>
                  {SKILL_LABELS[w.skill] ?? w.skill}
                  <span className="text-muted"> · sai {w.wrong}/{w.total}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {source === "dictation" && results.some((r) => !r.correct) && (
          <div>
            <h3 className="font-semibold">Câu cần nghe lại</h3>
            <ul className="mt-1 space-y-1 text-sm" lang="en">
              {results.filter((r) => !r.correct).map((r) => (
                <li key={r.text}>
                  {r.text} <span className="text-muted" lang="vi">({Math.round((r.score ?? 0) * 100)}%)</span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-muted">Lượt sau sẽ ưu tiên những câu này.</p>
          </div>
        )}
      </SessionSummary>
    </section>
  );
}
