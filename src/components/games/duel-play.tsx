"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Word } from "@/lib/content/schema";
import { matchDone, pickTile, splitBoards, startMatch, type Side } from "@/lib/games/match";
import { askTrueFalse } from "@/lib/games/true-false";
import { shuffle } from "@/lib/random";
import { Icon } from "../icon";
import { MatchBoard } from "./match-board";

export interface DuelPlayProps {
  words: Word[];
  onAnswer: (word: Word, ok: boolean) => void;
}

/** Bấm nhanh hơn mức này là chạm đúp, chưa kịp đọc câu mới. */
const MIN_GAP = 250;

/** Đúng hay sai: phím mũi tên trái hoặc S là Sai, mũi tên phải hoặc D là Đúng. */
export function TrueFalsePlay({ words, onAnswer }: DuelPlayProps) {
  const [deck, setDeck] = useState(words);
  const [at, setAt] = useState(0);
  const [q, setQ] = useState(() => askTrueFalse(words[0], words, Math.random));
  const [last, setLast] = useState<{ word: Word; ok: boolean } | null>(null);
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, [q]);

  const answer = (yes: boolean) => {
    if (Date.now() - shownAt.current < MIN_GAP) return;
    const ok = yes === q.truth;
    onAnswer(q.word, ok);
    setLast({ word: q.word, ok });
    let next = at + 1;
    let cards = deck;
    if (next >= deck.length) {
      // Hết lượt từ: xáo lại, không để từ vừa hỏi đứng đầu
      cards = shuffle(words);
      if (cards[0] === q.word) cards = [...cards.slice(1), cards[0]];
      next = 0;
      setDeck(cards);
    }
    setAt(next);
    setQ(askTrueFalse(cards[next], words, Math.random));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "s") answer(false);
      else if (k === "arrowright" || k === "d") answer(true);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const btn = "flex min-h-16 items-center justify-center gap-2 rounded-2xl border-2 bg-surface text-lg font-bold";
  return (
    <div className="space-y-4">
      <div className="card grid min-h-40 place-items-center text-center" aria-live="polite">
        <div>
          <p className="text-2xl font-bold [overflow-wrap:anywhere]" lang="en">{q.word.word}</p>
          <p className="mt-2 text-lg text-soft">{q.shown}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => answer(false)} className={`${btn} border-red-600 text-red-700 dark:border-red-500 dark:text-red-300`}>
          <Icon name="x" /> Sai <kbd className="text-xs font-normal opacity-70 max-md:hidden">←</kbd>
        </button>
        <button type="button" onClick={() => answer(true)} className={`${btn} border-emerald-600 text-emerald-700 dark:border-emerald-500 dark:text-emerald-300`}>
          <Icon name="check" /> Đúng <kbd className="text-xs font-normal opacity-70 max-md:hidden">→</kbd>
        </button>
      </div>
      <p className="min-h-12 text-center text-sm">
        {last && (
          <span className={last.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>
            {last.ok ? "Chính xác: " : "Nhầm rồi: "}<strong lang="en">{last.word.word}</strong> là {last.word.vi}
          </span>
        )}
      </p>
    </div>
  );
}

/** Ghép cặp liên tục: xong bảng nào sang ngay bảng khác. */
export function MatchPlay({ words, onAnswer }: DuelPlayProps) {
  const [boards, setBoards] = useState(() => splitBoards(words));
  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const [at, setAt] = useState(0);
  const [s, setS] = useState(() => startMatch(boards[0], Math.random));

  const pick = (side: Side, id: string) => {
    const next = pickTile(s, side, id);
    if (next === s) return;
    if (next.matched.length > s.matched.length) onAnswer(byId.get(id)!, true);
    else if (next.bad) onAnswer(byId.get(next.bad.word)!, false);
    if (!matchDone(next)) return setS(next);
    const fresh = (at + 1) % boards.length === 0 ? splitBoards(shuffle(words)) : boards;
    setBoards(fresh);
    setAt(at + 1);
    setS(startMatch(fresh[(at + 1) % fresh.length], Math.random));
  };
  return <MatchBoard s={s} byId={byId} boardKey={at} onPick={pick} />;
}
