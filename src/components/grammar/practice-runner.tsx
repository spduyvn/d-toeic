"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { openMistakeIds } from "@/db/mistake-repo";
import { practiceAnswers, recordPracticeAnswer } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import type { Part6Item } from "@/lib/content/schema";
import { getTopic } from "@/lib/grammar/data";
import { passageQuestions, pickPart5, pickPassage, reviewSuggestions, topicDrill, weakReview, type PracticeQuestion } from "@/lib/grammar/practice";
import { itemHistory, topicStats, weakTopics } from "@/lib/grammar/stats";
import { formatClock, timeLimitMs } from "@/lib/reading/timing";
import type { Reason } from "@/lib/mistakes/schedule";
import { PendingReason } from "../mistakes/reason-picker";
import { ChoiceView } from "../choice-view";
import { useTranslations } from "../english/english-text";
import { Clock, useRemaining } from "../reading/countdown";
import { Passage } from "./passage";
import { FocusHeader, FocusLoading, SessionSummary } from "../focus";
import { FlowActions, useFlow } from "../plan/flow";
import { EmptyState } from "../ui";

export type PracticeMode = "bai-tap" | "part5" | "part6" | "yeu";

const LABELS: Record<PracticeMode, string> = { "bai-tap": "Bài tập", part5: "Part 5", part6: "Part 6", yeu: "Ôn chủ điểm yếu" };
const PART5_COUNT = 10;

interface Result {
  q: PracticeQuestion;
  correct: boolean;
}

/** Liên kết từ một câu về bài học của chủ điểm (chiều "đề → bài học"). */
function TopicLinks({ topics, strong }: { topics: string[]; strong: boolean }) {
  if (!topics.length) return <p className="mt-2 text-xs opacity-80">Câu chọn từ theo nghĩa (từ vựng), không thuộc chủ điểm ngữ pháp nào.</p>;
  return (
    <p className="mt-2 text-xs">
      {strong ? "Nên xem lại: " : "Chủ điểm: "}
      {topics.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <Link href={`/ngu-phap/bai/?id=${id}`} className="font-semibold underline">{getTopic(id)?.title ?? id}</Link>
        </span>
      ))}
    </p>
  );
}

/** Lập lượt luyện một lần khi mở (theo lịch sử lúc đó), rồi hỏi từng câu và ghi mỗi câu trả lời. */
export function PracticeRunner({ mode, topic, timed = false }: { mode: PracticeMode; topic?: string; timed?: boolean }) {
  const flow = useFlow();
  const [queue, setQueue] = useState<PracticeQuestion[] | null>(null);
  const [passage, setPassage] = useState<Part6Item | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [round, setRound] = useState(0);
  const topicInfo = topic ? getTopic(topic) : undefined;
  // Đếm giờ theo chuẩn (chỉ Part 5/6): đặt mốc khi lượt luyện sẵn sàng.
  const [clock, setClock] = useState<{ start: number; limit: number; end: number | null } | null>(null);
  const remaining = useRemaining(clock && clock.end === null ? clock.start + clock.limit : null);

  useEffect(() => {
    void (async () => {
      const [answers, waiting] = await Promise.all([practiceAnswers(getDb()), openMistakeIds(getDb())]);
      const { seen } = itemHistory(answers);
      const stats = topicStats(answers);
      const rng = Math.random;
      let qs: PracticeQuestion[] = [];
      let p: Part6Item | null = null;
      if (mode === "bai-tap" && topic) qs = topicDrill(topic, rng);
      else if (mode === "part5") qs = pickPart5(rng, { count: PART5_COUNT, topic, stats, seen, waiting });
      else if (mode === "part6") {
        p = pickPassage(rng, { topic, seen });
        qs = passageQuestions(p, rng);
      } else if (mode === "yeu") qs = weakReview(weakTopics(stats), rng, { stats, seen, waiting });
      setPassage(p);
      setResults([]);
      setQueue(qs);
      setClock(timed && (mode === "part5" || mode === "part6") ? { start: Date.now(), limit: timeLimitMs(mode, qs.length), end: null } : null);
    })();
  }, [mode, topic, round, timed]);

  const reason = useRef<Reason | undefined>(undefined);
  const step = results.length;
  const vi = useTranslations(mode === "bai-tap" ? "grammar" : "reading");
  const q = queue?.[step];
  const filled = useMemo(() => new Map(results.filter((r) => r.q.blank).map((r) => [r.q.blank!, r.correct])), [results]);

  async function done(correct: boolean, ms: number) {
    if (!q) return;
    await recordPracticeAnswer(getDb(), { source: q.source, itemId: q.id, correct, ms, reason: correct ? undefined : reason.current });
    reason.current = undefined;
    setResults((r) => [...r, { q, correct }]);
    if (clock && step + 1 === queue?.length) setClock({ ...clock, end: Date.now() });
  }

  const title = flow.title(`${LABELS[mode]}${topicInfo ? `: ${topicInfo.title}` : ""}`);
  const back = flow.exit(topicInfo ? `/ngu-phap/bai/?id=${topicInfo.id}` : "/ngu-phap/");
  const header = (
    <FocusHeader title={title} exit={back} value={queue ? step : undefined} max={queue?.length} progressLabel="Tiến độ lượt luyện" right={remaining !== null ? <Clock remaining={remaining} /> : undefined} />
  );

  if (!queue) return <FocusLoading title={title} exit={back} />;

  if (queue.length === 0) {
    return (
      <section>
        {header}
        <div className="card">
          <EmptyState icon="grammar" action={<Link href="/ngu-phap/luyen/?che-do=part5" className="btn-primary">Luyện 10 câu Part 5</Link>}>
            {mode === "yeu" ? "Chưa có chủ điểm yếu nào. Làm thêm Part 5 để app biết bạn hay sai ở đâu." : "Không có câu nào cho lựa chọn này."}
          </EmptyState>
        </div>
      </section>
    );
  }

  if (!q) {
    const right = results.filter((r) => r.correct).length;
    const review = reviewSuggestions(results.map((r) => ({ topics: r.q.topics, correct: r.correct })));
    return (
      <section className="space-y-4">
        {header}
        <SessionSummary
          right={right}
          total={results.length}
          actions={
            <FlowActions current="grammar" onAgain={() => setRound((n) => n + 1)}>
              <Link href={back} className="btn-ghost min-h-12">{topicInfo ? "Về bài học" : "Xong"}</Link>
              <button type="button" className="btn-primary min-h-12 flex-1" onClick={() => setRound((n) => n + 1)}>Lượt khác</button>
            </FlowActions>
          }
        >
          {clock?.end && (
            <p className="text-sm text-soft">
              Thời gian: {formatClock(clock.end - clock.start)} · chuẩn khoảng {formatClock(clock.limit)}
              {clock.end - clock.start > clock.limit ? ". Chậm hơn chuẩn: tập chọn nhanh câu từ loại để dành giờ cho Part 7." : ". Kịp giờ!"}
            </p>
          )}
          {review.length > 0 ? (
            <div>
              <h3 className="font-semibold">Nên học lại</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {review.map((r) => (
                  <li key={r.topic}>
                    <Link href={`/ngu-phap/bai/?id=${r.topic}`} className="font-medium underline">{getTopic(r.topic)?.title ?? r.topic}</Link>
                    <span className="text-muted"> · sai {r.wrong}/{r.total} câu</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : results.some((r) => !r.correct) ? (
            <p className="text-sm">Các câu sai là câu chọn từ theo nghĩa: ôn thêm ở trang Từ vựng.</p>
          ) : null}
        </SessionSummary>
        {passage && <Passage p={passage} filled={filled} tools />}
      </section>
    );
  }

  const label = q.source === "grammar" ? `Bài tập · câu ${step + 1}/${queue.length}` : q.source === "part5" ? `Part 5 · câu ${step + 1}/${queue.length}` : `Part 6 · chỗ trống ${q.blank}/${queue.length}`;
  return (
    <section className="space-y-4">
      {header}
      {passage && <Passage p={passage} current={q.blank} filled={filled} tools />}
      <ChoiceView
        key={`${round}:${q.id}`}
        label={label}
        prompt={q.prompt}
        promptLang={q.source === "part6" ? undefined : "en"}
        optionsLang="en"
        options={q.options}
        correctIndex={q.correctIndex}
        explanation={q.why}
        english={{ prompt: vi(q.prompt), options: q.source === "part6" ? q.options.map(vi) : undefined }}
        after={(correct) => (
          <>
            <TopicLinks topics={q.topics} strong={!correct} />
            {!correct && <PendingReason kind={q.source} onPick={(r) => (reason.current = r)} />}
          </>
        )}
        onDone={done}
      />
    </section>
  );
}
