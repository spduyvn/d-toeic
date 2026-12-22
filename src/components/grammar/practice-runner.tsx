"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { practiceAnswers, recordPracticeAnswer } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import type { Part6Item } from "@/lib/content/schema";
import { getTopic } from "@/lib/grammar/data";
import { passageQuestions, pickPart5, pickPassage, reviewSuggestions, topicDrill, weakReview, type PracticeQuestion } from "@/lib/grammar/practice";
import { itemHistory, topicStats, weakTopics } from "@/lib/grammar/stats";
import { formatClock, timeLimitMs } from "@/lib/reading/timing";
import { ChoiceView } from "../choice-view";
import { Clock, useRemaining } from "../reading/countdown";
import { Passage } from "./passage";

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
      const answers = await practiceAnswers(getDb());
      const { seen, missed } = itemHistory(answers);
      const stats = topicStats(answers);
      const rng = Math.random;
      let qs: PracticeQuestion[] = [];
      let p: Part6Item | null = null;
      if (mode === "bai-tap" && topic) qs = topicDrill(topic, rng);
      else if (mode === "part5") qs = pickPart5(rng, { count: PART5_COUNT, topic, stats, seen, missed });
      else if (mode === "part6") {
        p = pickPassage(rng, { topic, seen });
        qs = passageQuestions(p, rng);
      } else if (mode === "yeu") qs = weakReview(weakTopics(stats), rng, { stats, seen, missed });
      setPassage(p);
      setResults([]);
      setQueue(qs);
      setClock(timed && (mode === "part5" || mode === "part6") ? { start: Date.now(), limit: timeLimitMs(mode, qs.length), end: null } : null);
    })();
  }, [mode, topic, round, timed]);

  const step = results.length;
  const q = queue?.[step];
  const filled = useMemo(() => new Map(results.filter((r) => r.q.blank).map((r) => [r.q.blank!, r.correct])), [results]);

  async function done(correct: boolean, ms: number) {
    if (!q) return;
    await recordPracticeAnswer(getDb(), { source: q.source, itemId: q.id, correct, ms });
    setResults((r) => [...r, { q, correct }]);
    if (clock && step + 1 === queue?.length) setClock({ ...clock, end: Date.now() });
  }

  const title = `${LABELS[mode]}${topicInfo ? `: ${topicInfo.title}` : ""}`;
  const back = topicInfo ? `/ngu-phap/bai/?id=${topicInfo.id}` : "/ngu-phap/";
  const header = (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h1 className="text-lg font-bold">{title}</h1>
      <div className="flex items-center gap-3">
        {remaining !== null && <Clock remaining={remaining} />}
        <Link href={back} className="text-sm text-slate-500 underline dark:text-slate-400">Thoát</Link>
      </div>
    </div>
  );

  if (!queue) return <p role="status">Đang chuẩn bị bài luyện…</p>;

  if (queue.length === 0) {
    return (
      <section>
        {header}
        <div className="card space-y-3">
          <p>{mode === "yeu" ? "Chưa có chủ điểm yếu nào. Làm thêm Part 5 để app biết bạn hay sai ở đâu." : "Không có câu nào cho lựa chọn này."}</p>
          <Link href="/ngu-phap/" className="btn-primary">Về trang Ngữ pháp</Link>
        </div>
      </section>
    );
  }

  if (!q) {
    const right = results.filter((r) => r.correct).length;
    const pct = Math.round((right / results.length) * 100);
    const review = reviewSuggestions(results.map((r) => ({ topics: r.q.topics, correct: r.correct })));
    return (
      <section className="space-y-4">
        {header}
        {passage && <Passage p={passage} filled={filled} />}
        <div className="card space-y-3" role="status">
          <h2 className="text-xl font-semibold">Xong lượt luyện</h2>
          <p>
            Đúng {right}/{results.length} câu ({pct}%).
          </p>
          {clock?.end && (
            <p className="text-sm text-slate-600 dark:text-slate-300">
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
                    <span className="text-slate-500 dark:text-slate-400"> · sai {r.wrong}/{r.total} câu</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : results.some((r) => !r.correct) ? (
            <p className="text-sm">Các câu sai là câu chọn từ theo nghĩa: ôn thêm ở trang Từ vựng.</p>
          ) : (
            <p className="text-sm">Không sai câu nào. Tuyệt!</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => setRound((n) => n + 1)}>Lượt khác</button>
            <Link href={back} className="btn-ghost">{topicInfo ? "Về bài học" : "Về trang Ngữ pháp"}</Link>
          </div>
        </div>
      </section>
    );
  }

  const label = q.source === "grammar" ? `Bài tập · câu ${step + 1}/${queue.length}` : q.source === "part5" ? `Part 5 · câu ${step + 1}/${queue.length}` : `Part 6 · chỗ trống ${q.blank}/${queue.length}`;
  return (
    <section className="space-y-4">
      {header}
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="Tiến độ lượt luyện" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={step}>
        <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${(step / queue.length) * 100}%` }} />
      </div>
      {passage && <Passage p={passage} current={q.blank} filled={filled} />}
      <ChoiceView
        key={`${round}:${q.id}`}
        label={label}
        prompt={q.prompt}
        promptLang={q.source === "part6" ? undefined : "en"}
        optionsLang="en"
        options={q.options}
        correctIndex={q.correctIndex}
        explanation={q.why}
        after={(correct) => <TopicLinks topics={q.topics} strong={!correct} />}
        onDone={done}
      />
    </section>
  );
}
