"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Part1Item, Part2Item, TalkQuestion } from "@/lib/content/schema";
import { shuffleOptions } from "@/lib/grammar/practice";
import { clip } from "@/lib/listening/clip";
import type { Talk } from "@/lib/listening/data";
import { SCENES } from "@/lib/listening/scenes";
import { ChoiceView } from "../choice-view";
import { useSettings } from "../settings-provider";
import { ClipLine, PlayerBar, Transcript } from "./player-ui";
import { Scene } from "./scenes";
import type { Player } from "./use-player";
import { choiceClass, gradedState } from "../ui";
import { Icon } from "../icon";

const LETTERS = ["A", "B", "C", "D"];

/**
 * Tự phát một lần khi câu mới hiện ra (nếu bật trong cài đặt). Hẹn giờ 0 ms và hủy trong cleanup để
 * lần chạy thử hai lần của React (StrictMode) không làm mất lần phát.
 */
export function useAutoPlay(play: () => void) {
  const { settings, loaded } = useSettings();
  const done = useRef(false);
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    if (!loaded || done.current || !settings.autoSpeak) return;
    const t = setTimeout(() => {
      done.current = true;
      playRef.current();
    }, 0);
    return () => clearTimeout(t);
  }, [loaded, settings.autoSpeak]);
}

interface QuestionProps<T> {
  item: T;
  label: string;
  rng: () => number;
  player: Player;
  /** Nội dung hiện sau lời giải. */
  after?: (correct: boolean) => ReactNode;
  onDone: (correct: boolean, ms: number) => void | Promise<void>;
}

/** Part 1: xem ảnh, nghe bốn câu (A)-(D), chọn câu mô tả đúng. Chữ của các câu chỉ hiện sau khi trả lời. */
export function Part1Question({ item, label, rng, player, after, onDone }: QuestionProps<Part1Item>) {
  const [order] = useState(() => shuffleOptions(item.statements, item.answer, rng));
  const clips = useMemo(() => order.options.map((s) => clip(item.voice, s)), [order, item.voice]);
  const playAll = useMemo(() => () => void player.play(clips, { gapBefore: (i) => (i ? 900 : 200) }), [player, clips]);
  useAutoPlay(playAll);
  const reading = clips.findIndex((c) => c.key === player.current);

  return (
    <ChoiceView
      label={label}
      prompt="Chọn câu mô tả đúng nhất bức ảnh."
      options={LETTERS.map((l) => `(${l})`)}
      correctIndex={order.correctIndex}
      explanation={
        <div className="space-y-2">
          <ul className="space-y-1">
            {clips.map((c, i) => (
              <li key={c.key}>
                <ClipLine clip={c} player={player} prefix={`(${LETTERS[i]})`} correct={i === order.correctIndex} />
              </li>
            ))}
          </ul>
          <p>{item.why}</p>
          <p className="text-xs opacity-80">Ảnh: {SCENES[item.scene]}</p>
        </div>
      }
      after={after}
      onDone={onDone}
    >
      <Scene id={item.scene} label="Ảnh của câu Part 1. Nghe bốn câu mô tả rồi chọn câu đúng." />
      <PlayerBar player={player} onPlay={playAll} />
      <p className="h-5 text-sm text-muted" aria-live="polite">
        {reading >= 0 ? `Đang đọc câu (${LETTERS[reading]})` : ""}
      </p>
    </ChoiceView>
  );
}

/** Part 2: nghe một câu hỏi và ba lời đáp, chọn lời đáp phù hợp. */
export function Part2Question({ item, label, rng, player, after, onDone }: QuestionProps<Part2Item>) {
  const [order] = useState(() => shuffleOptions(item.responses, item.answer, rng));
  const q = useMemo(() => clip(item.voiceQ, item.question), [item]);
  const rs = useMemo(() => order.options.map((s) => clip(item.voiceA, s)), [order, item.voiceA]);
  const playAll = useMemo(() => () => void player.play([q, ...rs], { gapBefore: (i) => (i === 0 ? 200 : i === 1 ? 1100 : 900) }), [player, q, rs]);
  useAutoPlay(playAll);
  const reading = player.current === q.key ? "câu hỏi" : rs.findIndex((c) => c.key === player.current) >= 0 ? `lời đáp (${LETTERS[rs.findIndex((c) => c.key === player.current)]})` : "";

  return (
    <ChoiceView
      label={label}
      prompt="Nghe câu hỏi và chọn lời đáp phù hợp nhất."
      options={LETTERS.slice(0, 3).map((l) => `(${l})`)}
      correctIndex={order.correctIndex}
      explanation={
        <div className="space-y-2">
          <p>
            <ClipLine clip={q} player={player} prefix="Hỏi:" />
          </p>
          <ul className="space-y-1">
            {rs.map((c, i) => (
              <li key={c.key}>
                <ClipLine clip={c} player={player} prefix={`(${LETTERS[i]})`} correct={i === order.correctIndex} />
              </li>
            ))}
          </ul>
          <p>{item.why}</p>
        </div>
      }
      after={after}
      onDone={onDone}
    >
      <PlayerBar player={player} onPlay={playAll} />
      <p className="h-5 text-sm text-muted" aria-live="polite">
        {reading ? `Đang đọc ${reading}` : ""}
      </p>
    </ChoiceView>
  );
}

interface TalkAnswer {
  picked: number;
  correct: boolean;
}

/**
 * Part 3/4: đọc trước ba câu hỏi, nghe hội thoại hoặc bài nói rồi trả lời (bấm chọn là chốt).
 * Trả lời đủ ba câu thì hiện lời thoại, câu nào cũng nghe lại được.
 */
export function TalkView({ talk, rng, player, after, onAnswer }: { talk: Talk; rng: () => number; player: Player; /** Hiện dưới lời giải của câu thứ n. */ after?: (n: number, correct: boolean) => ReactNode; onAnswer: (n: number, q: TalkQuestion, correct: boolean, ms: number) => void }) {
  const [shuffled] = useState(() => talk.questions.map((q) => ({ q, ...shuffleOptions(q.options, q.answer, rng) })));
  const [answers, setAnswers] = useState<(TalkAnswer | null)[]>(() => talk.questions.map(() => null));
  const started = useRef(Date.now());
  const clips = useMemo(() => talk.turns.flatMap((t) => t.clips), [talk]);
  const firsts = useMemo(() => new Set(talk.turns.map((t) => t.clips[0].key)), [talk]);
  const playAll = useMemo(() => () => void player.play(clips, { gapBefore: (i) => (i === 0 ? 200 : firsts.has(clips[i].key) ? 650 : 300) }), [player, clips, firsts]);
  useAutoPlay(playAll);
  const finished = answers.every(Boolean);
  const right = answers.filter((a) => a?.correct).length;

  const pick = (qi: number, oi: number) => {
    if (answers[qi]) return;
    const s = shuffled[qi];
    const correct = oi === s.correctIndex;
    setAnswers((prev) => prev.map((a, i) => (i === qi ? { picked: oi, correct } : a)));
    onAnswer(qi + 1, s.q, correct, Date.now() - started.current);
  };

  return (
    <div className="space-y-4">
      {/* Dính dưới thanh trên để nghe lại được khi đang ở câu 2, câu 3. */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-4 bg-canvas/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8">
        <PlayerBar player={player} onPlay={playAll} label={talk.part === 3 ? "Nghe hội thoại" : "Nghe bài nói"} />
      </div>
      <ol className="space-y-4">
        {shuffled.map((s, qi) => {
          const a = answers[qi];
          return (
            <li key={qi} className="card space-y-2">
              <p className="font-medium" lang="en">
                {qi + 1}. {s.q.q}
              </p>
              <ul className="grid gap-2" role="list">
                {s.options.map((opt, oi) => {
                  const state = a ? gradedState(oi, s.correctIndex, a.picked) : "idle";
                  return (
                    <li key={opt}>
                      <button
                        type="button"
                        disabled={!!a}
                        aria-pressed={a?.picked === oi}
                        onClick={() => pick(qi, oi)}
                        className={choiceClass(state)}
                      >
                        <span className="font-semibold">({LETTERS[oi]})</span>
                        <span lang="en">{opt}</span>
                        {a && oi === s.correctIndex && <Icon name="check" label="đáp án đúng" className="ml-auto size-5 text-emerald-700 dark:text-emerald-300" />}
                        {a && oi === a.picked && oi !== s.correctIndex && <Icon name="x" label="bạn chọn, sai" className="ml-auto size-5 text-red-700 dark:text-red-300" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {a && (
                <p role="status" className={`rounded-lg px-3 py-2 ${a.correct ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
                  {a.correct ? "Đúng. " : `Chưa đúng, đáp án (${LETTERS[s.correctIndex]}). `}
                  {s.q.why}
                </p>
              )}
              {a && after?.(qi + 1, a.correct)}
            </li>
          );
        })}
      </ol>
      {finished && (
        <div className="card space-y-3">
          <h3 className="font-semibold">
            Đúng {right}/3 câu · {talk.title}
          </h3>
          <p className="text-sm text-muted">Lời thoại: bấm vào câu bất kỳ để nghe lại câu đó.</p>
          <Transcript turns={talk.turns} player={player} />
        </div>
      )}
    </div>
  );
}
