"use client";

import { useMemo, useState, type ReactNode } from "react";
import { getPassage, getTopic, PART5 } from "@/lib/grammar/data";
import { shuffleOptions } from "@/lib/grammar/practice";
import { PART1, PART2, TALKS } from "@/lib/listening/data";
import { PART7, readingOptions } from "@/lib/reading/data";
import { buildQuestion } from "@/lib/vocab/questions";
import { getWord, WORDS } from "@/lib/vocab/data";
import { ChoiceView } from "../choice-view";
import { useTranslations } from "../english/english-text";
import { Passage } from "../grammar/passage";
import { PlayerBar, Transcript } from "../listening/player-ui";
import { Part1Question, Part2Question, useAutoPlay } from "../listening/questions";
import { usePlayer } from "../listening/use-player";
import { WordExample } from "../vocab/question-view";
import { Passages } from "../reading/passages";

interface CommonProps {
  label: string;
  /** Ôn câu sai: dịch và tra từ mở sẵn, trả lời xong thì hiện cả lời thoại của bài Part 3/4 để nghe lại. */
  review?: boolean;
  /** Nội dung hiện sau lời giải. */
  after?: (correct: boolean) => ReactNode;
  onDone: (correct: boolean, ms: number) => void | Promise<void>;
}
type RefProps = CommonProps & { kind: string; refId: string; n: string };

/**
 * Một câu trong ngân hàng xếp lớp/kiểm tra (mã dạng `w:`, `p5:`, `p1:`, `p2:`, `t:`, `p7:`), dùng lại giao diện luyện tập.
 * Sổ lỗi dùng thêm `g:<chủ điểm>:<bài tập>` và `p6:<đoạn>:<chỗ trống>`.
 */
export function BankQuestion({ id, ...common }: CommonProps & { id: string }) {
  const [kind, refId, n] = id.split(":");
  const props = { ...common, kind, refId, n };
  return kind === "p1" || kind === "p2" || kind === "t" ? <ListenQuestion {...props} /> : <TextQuestion {...props} />;
}

function TextQuestion({ kind, refId, n, label, review, after, onDone }: RefProps) {
  const q = useMemo(() => {
    if (kind === "w") {
      const w = getWord(refId);
      const vq = w ? buildQuestion(w, "meaning", WORDS, Math.random) : null;
      return vq ? { prompt: vq.prompt, lang: undefined, options: vq.options, correctIndex: vq.correctIndex, why: vq.explanation, set: null } : null;
    }
    if (kind === "p5") {
      const p = PART5.find((x) => x.id === refId);
      if (!p) return null;
      const s = shuffleOptions(p.options, p.answer, Math.random);
      return { prompt: p.q, lang: "en", ...s, why: p.why, set: null };
    }
    if (kind === "g") {
      const e = getTopic(refId)?.exercises.find((x) => x.id === n);
      return e ? { prompt: e.q, lang: "en", ...shuffleOptions(e.options, e.answer, Math.random), why: e.why, set: null } : null;
    }
    if (kind === "p6") {
      const b = getPassage(refId)?.blanks[Number(n) - 1];
      return b ? { prompt: `Chỗ trống [${n}]`, lang: undefined, ...shuffleOptions(b.options, b.answer, Math.random), why: b.why, set: null } : null;
    }
    const set = PART7.find((x) => x.id === refId);
    const item = set?.questions[Number(n) - 1];
    if (!set || !item) return null;
    return { prompt: item.q, lang: "en", ...readingOptions(item, Math.random), why: item.why, set };
  }, [kind, refId, n]);
  const vi = useTranslations(kind === "g" ? "grammar" : "reading");
  // Bài kiểm tra: dịch và tra từ chỉ mở sau khi trả lời. Ôn câu sai thì mở ngay.
  const [answered, setAnswered] = useState(false);
  const tools = answered || !!review;
  if (!q) return <p role="alert">Không tìm thấy câu {refId}.</p>;
  const word = kind === "w" ? getWord(refId) : undefined;
  const passage = kind === "p6" ? getPassage(refId) : undefined;
  return (
    <div className="space-y-4">
      {passage && <Passage p={passage} current={Number(n)} filled={answered ? new Map([[Number(n), true]]) : NONE_FILLED} tools={tools} />}
      {q.set && <Passages item={q.set} tools={tools} />}
      <ChoiceView label={label} prompt={q.prompt} promptLang={q.lang} optionsLang={kind === "w" ? undefined : "en"} options={q.options} correctIndex={q.correctIndex} explanation={word ? <><p>{q.why}</p><WordExample word={word} /></> : q.why} english={kind === "w" ? undefined : { prompt: vi(q.prompt), options: kind === "p6" || kind === "p7" ? q.options.map(vi) : undefined, locked: !review }} onAnswered={() => setAnswered(true)} after={after} onDone={onDone} />
    </div>
  );
}

const NONE_FILLED = new Map<number, boolean>();

function ListenQuestion({ kind, refId, n, label, review, after, onDone }: RefProps) {
  const player = usePlayer();
  const [rng] = useState(() => Math.random);
  if (kind === "p1") {
    const item = PART1.find((x) => x.id === refId);
    return item ? <Part1Question item={item} label={label} rng={rng} player={player} after={after} onDone={onDone} /> : null;
  }
  if (kind === "p2") {
    const item = PART2.find((x) => x.id === refId);
    return item ? <Part2Question item={item} label={label} rng={rng} player={player} after={after} onDone={onDone} /> : null;
  }
  const talk = TALKS.find((t) => t.id === refId);
  return talk ? <TalkQuestionView talkId={talk.id} n={Number(n)} label={label} player={player} review={review} after={after} onDone={onDone} /> : null;
}

/** Một câu của bài Part 3/4: nghe cả bài, trả lời câu được chọn. */
function TalkQuestionView({ talkId, n, label, player, review, after, onDone }: CommonProps & { talkId: string; n: number; player: ReturnType<typeof usePlayer> }) {
  const talk = TALKS.find((t) => t.id === talkId)!;
  const q = talk.questions[n - 1];
  const [order] = useState(() => shuffleOptions(q.options, q.answer, Math.random));
  const clips = useMemo(() => talk.turns.flatMap((t) => t.clips), [talk]);
  const playAll = useMemo(() => () => void player.play(clips, { gapBefore: (i) => (i ? 450 : 200) }), [player, clips]);
  useAutoPlay(playAll);
  const vi = useTranslations();
  const explanation = review ? (
    <>
      <p>{q.why}</p>
      <details className="mt-2">
        <summary className="min-h-9 cursor-pointer font-medium">Xem và nghe lại lời thoại</summary>
        <div className="mt-2 rounded-lg bg-surface p-3 text-ink">
          <Transcript turns={talk.turns} player={player} />
        </div>
      </details>
    </>
  ) : (
    q.why
  );
  return (
    <ChoiceView label={label} prompt={q.q} promptLang="en" optionsLang="en" options={order.options} correctIndex={order.correctIndex} explanation={explanation} english={{ prompt: vi(q.q), options: order.options.map(vi), locked: !review }} after={after} onDone={onDone}>
      <PlayerBar player={player} onPlay={playAll} label={talk.part === 3 ? "Nghe hội thoại" : "Nghe bài nói"} />
    </ChoiceView>
  );
}
