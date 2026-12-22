"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { listeningAnswers, recordPracticeAnswer } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import type { AnswerRow } from "@/db/schema";
import { PART1, PART2, SKILL_LABELS, talkQuestionId, type DictationItem, type ListeningSource, type Talk } from "@/lib/listening/data";
import { historyOf, pickDictation, pickItems, pickTalk, skillSummary } from "@/lib/listening/practice";
import { PART_LABELS } from "@/lib/listening/stats";
import type { Part1Item, Part2Item } from "@/lib/content/schema";
import { useSettings } from "../settings-provider";
import { DictationView } from "./dictation-view";
import { Part1Question, Part2Question, TalkView } from "./questions";
import { usePlayer } from "./use-player";

const MODES: Record<string, ListeningSource> = { part1: "part1", part2: "part2", part3: "part3", part4: "part4", "chinh-ta": "dictation" };
const COUNT: Partial<Record<ListeningSource, number>> = { part1: 6, part2: 10, dictation: 10 };

export function ListeningPage() {
  const params = useSearchParams();
  const raw = params?.get("che-do") ?? "part1";
  const source = MODES[raw] ?? "part1";
  const answers = useLive(() => listeningAnswers(getDb()));
  const [round, setRound] = useState(0);
  if (!answers) return <p className="text-slate-500">Đang tải…</p>;
  return <Round key={`${source}:${round}`} source={source} answers={answers} onAgain={() => setRound((n) => n + 1)} />;
}

type Result = { skill?: string; correct: boolean; text?: string; score?: number };

/** Một lượt luyện; hàng đợi chốt lúc bắt đầu lượt để câu trả lời mới không làm đổi câu đang làm. */
function Round({ source, answers, onAgain }: { source: ListeningSource; answers: AnswerRow[]; onAgain: () => void }) {
  const { settings } = useSettings();
  const player = usePlayer();
  const [rng] = useState(() => Math.random);
  const [queue] = useState(() => {
    const h = historyOf(answers, source);
    const o = { count: COUNT[source] ?? 1, stage: settings.stage, rng };
    if (source === "part1") return pickItems(PART1, h, o);
    if (source === "part2") return pickItems(PART2, h, o);
    if (source === "dictation") return pickDictation(h, o);
    return [pickTalk(source === "part3" ? 3 : 4, h, { stage: settings.stage, rng })];
  });
  const [results, setResults] = useState<Result[]>([]);
  const step = results.length;

  const header = (
    <div className="flex items-center justify-between gap-2">
      <h1 className="text-2xl font-bold">{PART_LABELS[source]}</h1>
      <Link href="/nghe/" className="text-sm underline">Về trang Nghe</Link>
    </div>
  );

  const save = (itemId: string, correct: boolean, ms: number) => void recordPracticeAnswer(getDb(), { source, itemId, correct, ms });

  if (source === "part3" || source === "part4") {
    const talk = queue[0] as Talk;
    return (
      <section className="space-y-4">
        {header}
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Đọc trước ba câu hỏi, rồi nghe {source === "part3" ? "hội thoại" : "bài nói"} và chọn đáp án. Như đề thật, bài chỉ phát một lần, nhưng bạn có thể bấm nghe lại.
        </p>
        <TalkView
          talk={talk}
          rng={rng}
          player={player}
          onAnswer={(n, _q, correct, ms) => save(talkQuestionId(talk.id, n), correct, ms)}
          footer={
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={onAgain}>Bài khác</button>
              <Link href="/nghe/" className="btn-ghost">Về trang Nghe</Link>
            </div>
          }
        />
      </section>
    );
  }

  if (step >= queue.length) return <Summary source={source} results={results} onAgain={onAgain} header={header} />;

  const progress = (
    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="Tiến độ lượt luyện" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={step}>
      <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${(step / queue.length) * 100}%` }} />
    </div>
  );
  const label = `Câu ${step + 1}/${queue.length}`;

  if (source === "dictation") {
    const item = queue[step] as DictationItem;
    return (
      <section className="space-y-4">
        {header}
        {progress}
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
    setResults((prev) => [...prev, { correct, skill: item.skill }]);
  };
  return (
    <section className="space-y-4">
      {header}
      {progress}
      {source === "part1" ? (
        <Part1Question key={item.id} item={item as Part1Item} label={`Part 1 · ${label}`} rng={rng} player={player} onDone={done} />
      ) : (
        <Part2Question key={item.id} item={item as Part2Item} label={`Part 2 · ${label}`} rng={rng} player={player} onDone={done} />
      )}
    </section>
  );
}

function Summary({ source, results, onAgain, header }: { source: ListeningSource; results: Result[]; onAgain: () => void; header: React.ReactNode }) {
  const right = results.filter((r) => r.correct).length;
  const weak = skillSummary(results).filter((s) => s.wrong > 0);
  const avg = source === "dictation" ? Math.round((results.reduce((s, r) => s + (r.score ?? 0), 0) / Math.max(1, results.length)) * 100) : null;
  return (
    <section className="space-y-4">
      {header}
      <div className="card space-y-3" role="status">
        <h2 className="text-xl font-semibold">Xong lượt luyện</h2>
        <p>
          Đúng {right}/{results.length} câu{avg !== null ? ` · trung bình ${avg}% số từ` : ""}.
        </p>
        {weak.length > 0 && (
          <div>
            <h3 className="font-semibold">Dạng câu còn sai</h3>
            <ul className="mt-1 space-y-1 text-sm">
              {weak.map((w) => (
                <li key={w.skill}>
                  {SKILL_LABELS[w.skill] ?? w.skill}
                  <span className="text-slate-500 dark:text-slate-400"> · sai {w.wrong}/{w.total}</span>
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
                  {r.text} <span className="text-slate-500 dark:text-slate-400" lang="vi">({Math.round((r.score ?? 0) * 100)}%)</span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Lượt sau sẽ ưu tiên những câu này.</p>
          </div>
        )}
        {right === results.length && <p className="text-sm">Không sai câu nào. Tuyệt!</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={onAgain}>Lượt khác</button>
          <Link href="/nghe/" className="btn-ghost">Về trang Nghe</Link>
        </div>
      </div>
    </section>
  );
}
