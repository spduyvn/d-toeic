"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getDb } from "@/db/schema";
import { recordVocabAnswer } from "@/db/vocab-repo";
import { useSpeech } from "@/hooks/use-speech";
import type { Word } from "@/lib/content/schema";
import type { StoredCard } from "@/lib/srs/card";
import { chooseKind } from "@/lib/srs/kinds";
import { hardWords, planDay } from "@/lib/srs/plan";
import { advance, startSession, type SessionStep } from "@/lib/srs/session";
import { wordsOfTopic } from "@/lib/vocab/data";
import { availableKinds, buildQuestion, type VocabQuestion } from "@/lib/vocab/questions";
import { useSettings } from "../settings-provider";
import { QuestionView } from "./question-view";
import { useWordPool } from "./use-word-pool";
import { WordCard } from "./word-card";

export type SessionMode = "on" | "moi" | "kho" | "chu-de";

const TITLES: Record<SessionMode, string> = { on: "Ôn tập hôm nay", moi: "Học từ mới", kho: "Luyện từ khó", "chu-de": "Học theo chủ đề" };

/** Lập hàng đợi một lần khi mở phiên (từ dữ liệu lúc đó), rồi chạy từng bước. */
export function SessionRunner({ mode, topic }: { mode: SessionMode; topic?: string }) {
  const { settings, loaded } = useSettings();
  const { available: canSpeak, say } = useSpeech();
  const pool = useWordPool();
  const WORDS = pool.words;
  const [queue, setQueue] = useState<SessionStep[] | null>(null);
  const [cards, setCards] = useState<Map<string, StoredCard>>(new Map());
  const [stats, setStats] = useState({ right: 0, wrong: 0, words: new Set<string>() });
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
        const p = planDay({ cards: all, words: WORDS, now, newPerDay: settings.newPerDay, stage: settings.stage });
        steps = mode === "moi" ? startSession([], p.fresh) : startSession(p.review, settings.newPerDay ? p.fresh : []);
      }
      total.current = steps.filter((s) => s.type === "ask").length;
      setQueue(steps);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, pool.ready, queue, mode, topic, settings.newPerDay, settings.stage]);

  const step = queue?.[0];
  const word: Word | undefined = step ? pool.getWord(step.wordId) : undefined;

  // Sinh câu hỏi một lần cho mỗi bước (không sinh lại khi giao diện vẽ lại)
  const question: VocabQuestion | null = useMemo(() => {
    if (!step || step.type !== "ask" || !word) return null;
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
    setStats((s) => ({ right: s.right + (correct ? 1 : 0), wrong: s.wrong + (correct ? 0 : 1), words: new Set(s.words).add(word.id) }));
    setQueue((q) => (q ? advance(q, correct) : q));
  }

  if (!queue) return <p role="status">Đang chuẩn bị phiên học…</p>;

  const done = stats.right + stats.wrong;
  const header = (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h1 className="text-lg font-bold">{TITLES[mode]}</h1>
      <Link href="/tu-vung/" className="text-sm text-slate-500 underline dark:text-slate-400">Thoát</Link>
    </div>
  );

  if (!step) {
    if (total.current === 0) {
      return (
        <section>
          {header}
          <div className="card space-y-3">
            <p>{mode === "kho" ? "Sổ từ khó đang trống. Tuyệt!" : mode === "moi" ? "Hôm nay đã học đủ số từ mới. Có thể tăng giới hạn trong Cài đặt." : "Không có thẻ nào đến hạn. Quay lại sau nhé!"}</p>
            <Link href="/tu-vung/" className="btn-primary">Về trang Từ vựng</Link>
          </div>
        </section>
      );
    }
    const pct = done ? Math.round((stats.right / done) * 100) : 0;
    return (
      <section>
        {header}
        <div className="card space-y-3" role="status">
          <h2 className="text-xl font-semibold">Xong phiên học 🎉</h2>
          <p>
            {stats.words.size} từ · {done} câu · đúng {stats.right} ({pct}%)
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/tu-vung/" className="btn-primary">Về trang Từ vựng</Link>
            <button type="button" className="btn-ghost" onClick={() => { setQueue(null); setStats({ right: 0, wrong: 0, words: new Set() }); }}>
              Phiên khác
            </button>
          </div>
        </div>
      </section>
    );
  }

  const remaining = queue.filter((s) => s.type === "ask").length;
  return (
    <section>
      {header}
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="Tiến độ phiên" aria-valuemin={0} aria-valuemax={done + remaining} aria-valuenow={done}>
        <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${(done / Math.max(1, done + remaining)) * 100}%` }} />
      </div>
      {step.type === "intro" && word ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">Từ mới: đọc kỹ thẻ, nghe phát âm rồi bấm Tiếp để làm câu hỏi.</p>
          <WordCard word={word} card={cards.get(word.id)} />
          <button type="button" className="btn-primary w-full" autoFocus onClick={() => setQueue((q) => (q ? advance(q) : q))}>
            Tiếp <kbd className="text-xs opacity-70">Enter</kbd>
          </button>
        </div>
      ) : question ? (
        <QuestionView key={`${question.id}:${done}`} q={question} onDone={answered} />
      ) : null}
    </section>
  );
}
