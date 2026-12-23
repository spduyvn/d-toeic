"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getDb } from "@/db/schema";
import { recordVocabAnswer } from "@/db/vocab-repo";
import { useSpeech } from "@/hooks/use-speech";
import type { Word } from "@/lib/content/schema";
import type { StoredCard } from "@/lib/srs/card";
import { chooseKind } from "@/lib/srs/kinds";
import { newWordLimit } from "@/lib/plan/exam-date";
import { hardWords, planDay } from "@/lib/srs/plan";
import { advance, startSession, type SessionStep } from "@/lib/srs/session";
import { wordsOfTopic } from "@/lib/vocab/data";
import { availableKinds, buildQuestion, type VocabQuestion } from "@/lib/vocab/questions";
import { FlowActions, useFlow } from "../plan/flow";
import { useSettings } from "../settings-provider";
import { QuestionView } from "./question-view";
import { useWordPool } from "./use-word-pool";
import { WordCard } from "./word-card";
import { ActionBar, FocusHeader, FocusLoading, KeyHint, SessionSummary, useScrollTop } from "../focus";
import { EmptyState } from "../ui";
import { SpeakButton } from "./speak-button";

export type SessionMode = "on" | "moi" | "kho" | "chu-de";

const TITLES: Record<SessionMode, string> = { on: "Ôn tập hôm nay", moi: "Học từ mới", kho: "Luyện từ khó", "chu-de": "Học theo chủ đề" };

const NO_STATS = { right: 0, wrong: 0, words: new Set<string>(), missed: new Set<string>() };

/** Lập hàng đợi một lần khi mở phiên (từ dữ liệu lúc đó), rồi chạy từng bước. */
export function SessionRunner({ mode, topic }: { mode: SessionMode; topic?: string }) {
  const { settings, loaded } = useSettings();
  const flow = useFlow();
  const { canSay, say } = useSpeech();
  const pool = useWordPool();
  const WORDS = pool.words;
  const [queue, setQueue] = useState<SessionStep[] | null>(null);
  const [cards, setCards] = useState<Map<string, StoredCard>>(new Map());
  const [stats, setStats] = useState(NO_STATS);
  const total = useRef(0);

  useEffect(() => {
    if (!loaded || !pool.ready || queue) return;
    void (async () => {
      const all = await getDb().cards.toArray();
      setCards(new Map(all.map((c) => [c.wordId, c])));
      const now = Date.now();
      let steps: SessionStep[];
      if (mode === "kho") {
        steps = startSession(hardWords(all, 10).map((c) => c.wordId), []);
      } else if (mode === "chu-de" && topic) {
        const ids = new Set(wordsOfTopic(topic, WORDS).map((w) => w.id));
        const p = planDay({ cards: all, words: WORDS, now, newPerDay: 99, only: ids, maxReviews: 30 });
        // Theo chủ đề: ôn các từ đến hạn, học từ chưa học, rồi luyện thêm các từ còn lại của chủ đề
        const rest = [...ids].filter((id) => !p.review.includes(id) && !p.fresh.includes(id));
        steps = startSession([...p.review, ...rest].slice(0, 20), p.fresh.slice(0, 12));
      } else {
        const p = planDay({ cards: all, words: WORDS, now, newPerDay: newWordLimit(settings, WORDS, all, now), stage: settings.stage });
        steps = mode === "moi" ? startSession([], p.fresh) : startSession(p.review, p.fresh);
      }
      total.current = steps.filter((s) => s.type === "ask").length;
      setQueue(steps);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, pool.ready, queue, mode, topic, settings]);

  const step = queue?.[0];
  const word: Word | undefined = step ? pool.getWord(step.wordId) : undefined;

  useScrollTop(queue);

  // Sinh câu hỏi một lần cho mỗi bước (không sinh lại khi giao diện vẽ lại)
  const question: VocabQuestion | null = useMemo(() => {
    if (!step || step.type !== "ask" || !word) return null;
    const canSpeak = canSay(word.word);
    const avail = availableKinds(word, { canSpeak });
    const card = cards.get(word.id);
    // Hỏi lại sau khi sai thì dùng kiểu dễ nhất có thể
    const kind = step.retry > 0 ? (avail.includes("meaning") ? "meaning" : avail[0]) : chooseKind(card, avail);
    return buildQuestion(word, kind, WORDS, Math.random, { canSpeak }) ?? buildQuestion(word, "meaning", WORDS, Math.random);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue]);

  useEffect(() => {
    if (step?.type === "intro" && word && settings.autoSpeak) say(word.word);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.type, step?.wordId]);

  async function answered(correct: boolean, ms: number) {
    if (!word || !question) return;
    const next = await recordVocabAnswer(getDb(), WORDS, { wordId: word.id, kind: question.kind, correct, ms, retention: settings.retention });
    setCards((m) => new Map(m).set(word.id, next));
    setStats((s) => ({ right: s.right + (correct ? 1 : 0), wrong: s.wrong + (correct ? 0 : 1), words: new Set(s.words).add(word.id), missed: correct ? s.missed : new Set(s.missed).add(word.id) }));
    setQueue((q) => (q ? advance(q, correct) : q));
  }

  const title = flow.title(TITLES[mode]);
  const exit = flow.exit("/tu-vung/");
  if (!queue) return <FocusLoading title={title} exit={exit} />;

  const done = stats.right + stats.wrong;
  const remaining = queue.filter((s) => s.type === "ask").length;
  const header = <FocusHeader title={title} exit={exit} value={done} max={done + remaining} progressLabel="Tiến độ phiên" />;

  if (!step) {
    if (total.current === 0) {
      return (
        <section>
          {header}
          <div className="card">
            <EmptyState icon="checkCircle" action={<FlowActions current="vocab"><Link href="/tu-vung/" className="btn-primary">Về trang Từ vựng</Link></FlowActions>}>
              {mode === "kho" ? "Sổ từ khó đang trống. Tuyệt!" : mode === "moi" ? "Hôm nay đã học đủ số từ mới. Có thể tăng giới hạn trong Cài đặt." : "Không có thẻ nào đến hạn. Quay lại sau nhé!"}
            </EmptyState>
          </div>
        </section>
      );
    }
    const missed = [...stats.missed].map((id) => pool.getWord(id)).filter((w): w is Word => !!w);
    return (
      <section>
        {header}
        <SessionSummary
          right={stats.right}
          total={done}
          extra={`${stats.words.size} từ đã gặp`}
          actions={
            <FlowActions current="vocab">
              <button type="button" className="btn-ghost min-h-12" onClick={() => { setQueue(null); setStats(NO_STATS); }}>Phiên khác</button>
              <Link href="/tu-vung/" className="btn-primary min-h-12 flex-1">Xong</Link>
            </FlowActions>
          }
        >
          {missed.length > 0 && (
            <div>
              <h3 className="font-semibold">Từ cần để ý</h3>
              <ul className="mt-2 divide-y divide-line">
                {missed.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1"><span className="font-semibold" lang="en">{w.word}</span> <span className="text-soft">{w.vi}</span></span>
                    <SpeakButton text={w.word} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SessionSummary>
      </section>
    );
  }

  return (
    <section>
      {header}
      {step.type === "intro" && word ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">Từ mới: đọc kỹ thẻ, nghe phát âm rồi làm câu hỏi.</p>
          <WordCard word={word} card={cards.get(word.id)} brief heading="h2" />
          <ActionBar>
            <button key={word.id} type="button" className="btn-primary min-h-12 w-full" autoFocus onClick={() => setQueue((q) => (q ? advance(q) : q))}>
              Tiếp <KeyHint>Enter</KeyHint>
            </button>
          </ActionBar>
        </div>
      ) : question && word ? (
        <QuestionView key={`${question.id}:${done}`} q={question} word={word} onDone={answered} />
      ) : null}
    </section>
  );
}
