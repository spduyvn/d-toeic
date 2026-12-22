"use client";

import { useMemo, useState } from "react";
import { PART5 } from "@/lib/grammar/data";
import { shuffleOptions } from "@/lib/grammar/practice";
import { PART1, PART2, TALKS } from "@/lib/listening/data";
import { PART7, readingOptions } from "@/lib/reading/data";
import { buildQuestion } from "@/lib/vocab/questions";
import { getWord, WORDS } from "@/lib/vocab/data";
import { ChoiceView } from "../choice-view";
import { PlayerBar } from "../listening/player-ui";
import { Part1Question, Part2Question, useAutoPlay } from "../listening/questions";
import { usePlayer } from "../listening/use-player";
import { Passages } from "../reading/passages";

/** Một câu trong ngân hàng xếp lớp/kiểm tra (mã dạng `w:`, `p5:`, `p1:`, `p2:`, `t:`, `p7:`), dùng lại giao diện luyện tập. */
export function BankQuestion({ id, label, onDone }: { id: string; label: string; onDone: (correct: boolean) => void | Promise<void> }) {
  const [kind, ref, n] = id.split(":");
  const done = (correct: boolean) => onDone(correct);
  if (kind === "p1" || kind === "p2" || kind === "t") return <ListenQuestion kind={kind} refId={ref} n={Number(n)} label={label} onDone={done} />;
  return <TextQuestion kind={kind} refId={ref} n={Number(n)} label={label} onDone={done} />;
}

function TextQuestion({ kind, refId, n, label, onDone }: { kind: string; refId: string; n: number; label: string; onDone: (c: boolean) => void | Promise<void> }) {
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
    const set = PART7.find((x) => x.id === refId);
    const item = set?.questions[n - 1];
    if (!set || !item) return null;
    return { prompt: item.q, lang: "en", ...readingOptions(item, Math.random), why: item.why, set };
  }, [kind, refId, n]);
  if (!q) return <p role="alert">Không tìm thấy câu {refId}.</p>;
  return (
    <div className="space-y-4">
      {q.set && <Passages item={q.set} />}
      <ChoiceView label={label} prompt={q.prompt} promptLang={q.lang} optionsLang={kind === "w" ? undefined : "en"} options={q.options} correctIndex={q.correctIndex} explanation={q.why} onDone={(c) => onDone(c)} />
    </div>
  );
}

function ListenQuestion({ kind, refId, n, label, onDone }: { kind: string; refId: string; n: number; label: string; onDone: (c: boolean) => void | Promise<void> }) {
  const player = usePlayer();
  const [rng] = useState(() => Math.random);
  if (kind === "p1") {
    const item = PART1.find((x) => x.id === refId);
    return item ? <Part1Question item={item} label={label} rng={rng} player={player} onDone={(c) => onDone(c)} /> : null;
  }
  if (kind === "p2") {
    const item = PART2.find((x) => x.id === refId);
    return item ? <Part2Question item={item} label={label} rng={rng} player={player} onDone={(c) => onDone(c)} /> : null;
  }
  const talk = TALKS.find((t) => t.id === refId);
  return talk ? <TalkQuestionView talkId={talk.id} n={n} label={label} player={player} onDone={onDone} /> : null;
}

/** Một câu của bài Part 3/4: nghe cả bài, trả lời câu được chọn. */
function TalkQuestionView({ talkId, n, label, player, onDone }: { talkId: string; n: number; label: string; player: ReturnType<typeof usePlayer>; onDone: (c: boolean) => void | Promise<void> }) {
  const talk = TALKS.find((t) => t.id === talkId)!;
  const q = talk.questions[n - 1];
  const [order] = useState(() => shuffleOptions(q.options, q.answer, Math.random));
  const clips = useMemo(() => talk.turns.flatMap((t) => t.clips), [talk]);
  const playAll = useMemo(() => () => void player.play(clips, { gapBefore: (i) => (i ? 450 : 200) }), [player, clips]);
  useAutoPlay(playAll);
  return (
    <ChoiceView label={label} prompt={q.q} promptLang="en" optionsLang="en" options={order.options} correctIndex={order.correctIndex} explanation={q.why} onDone={(c) => onDone(c)}>
      <PlayerBar player={player} onPlay={playAll} label={talk.part === 3 ? "Nghe hội thoại" : "Nghe bài nói"} />
    </ChoiceView>
  );
}
