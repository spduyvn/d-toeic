"use client";

import { useEffect, useRef, useState } from "react";
import type { Word } from "@/lib/content/schema";
import { FULL_LIFE, HEAL_EVERY, hit, limitMs, survivalOptions } from "@/lib/games/survival";
import { shuffle } from "@/lib/random";
import { useScrollTop } from "../focus";
import type { GameProps } from "./game-page";
import { Lives } from "./lives";
import { useStopwatch, useVisible } from "./use-stopwatch";

/** Nghỉ sau mỗi câu: đúng thì qua nhanh, sai thì đủ lâu để đọc đáp án. */
const PAUSE = { right: 450, wrong: 2000 };

/** Sinh tồn: chọn nghĩa đúng trước khi hết giờ, ba mạng. */
export function SurvivalGame({ words, onFinish }: GameProps) {
  const [life, setLife] = useState(FULL_LIFE);
  const [n, setN] = useState(0);
  const [deck, setDeck] = useState(words);
  const [right, setRight] = useState(0);
  const missed = useRef<Word[]>([]);
  useScrollTop();
  const word = deck[n % deck.length];

  const settle = (ok: boolean) => {
    setLife(hit(life, ok));
    if (ok) setRight(right + 1);
    else if (!missed.current.includes(word)) missed.current.push(word);
  };
  const next = () => {
    if (life.lives <= 0) return onFinish({ right, total: n + 1, missed: missed.current });
    if ((n + 1) % deck.length === 0) {
      const again = shuffle(words);
      setDeck(again[0] === word ? [...again.slice(1), again[0]] : again);
    }
    setN(n + 1);
  };

  return (
    <div className="space-y-4">
      <Lives lives={life.lives} score={right} />
      <Question key={n} word={word} words={words} limit={limitMs(n)} onSettle={settle} onNext={next} />
      <p className="text-center text-sm text-muted">Đúng liền {HEAL_EVERY} câu được thêm một mạng. Chuỗi hiện tại: {life.streak}</p>
    </div>
  );
}

function Question({ word, words, limit, onSettle, onNext }: { word: Word; words: Word[]; limit: number; onSettle: (ok: boolean) => void; onNext: () => void }) {
  const [options] = useState(() => survivalOptions(word, words, Math.random));
  const [picked, setPicked] = useState<string | null>(null);
  const over = picked !== null;
  const visible = useVisible();
  const clock = useStopwatch(visible && !over, 100);
  const ok = picked === word.id;

  // Chuỗi rỗng nghĩa là hết giờ
  const pick = (id: string) => {
    if (over) return;
    setPicked(id);
    onSettle(id === word.id);
  };
  const latest = useRef({ pick, onNext });
  useEffect(() => {
    latest.current = { pick, onNext };
  });
  const timeUp = clock.shown >= limit;
  useEffect(() => {
    if (timeUp) latest.current.pick("");
  }, [timeUp]);
  useEffect(() => {
    if (!over) return;
    const t = setTimeout(() => latest.current.onNext(), ok ? PAUSE.right : PAUSE.wrong);
    return () => clearTimeout(t);
  }, [over, ok]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const i = "1234".indexOf(e.key) >= 0 ? Number(e.key) - 1 : e.key.length === 1 ? "abcd".indexOf(e.key.toLowerCase()) : -1;
      if (options[i]) latest.current.pick(options[i].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options]);

  const left = Math.max(0, 1 - clock.shown / limit);
  const tone = (id: string) => {
    if (!over) return "border-edge bg-surface hover:border-brand-500";
    if (id === word.id) return "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950";
    return id === picked ? "border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950" : "border-line bg-surface text-muted";
  };
  return (
    <>
      <div className="h-2.5 overflow-hidden rounded-full bg-track" role="timer" aria-label={`Mỗi câu ${(limit / 1000).toFixed(1).replace(".", ",")} giây`}>
        <div className={`h-full origin-left rounded-full ${left < 0.3 ? "bg-red-600 dark:bg-red-500" : "bg-brand-600 dark:bg-brand-500"}`} style={{ transform: `scaleX(${left})` }} />
      </div>
      <h2 className="card grid min-h-28 place-items-center text-center text-2xl font-bold [overflow-wrap:anywhere]" lang="en">{word.word}</h2>
      <ul className="space-y-2" aria-label="Chọn nghĩa">
        {options.map((o, i) => (
          <li key={o.id}>
            <button type="button" aria-disabled={over} onClick={() => pick(o.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left transition-colors ${tone(o.id)}`}>
              <kbd className="grid size-6 shrink-0 place-items-center rounded-md bg-track text-xs text-ink max-md:hidden">{i + 1}</kbd>
              {o.vi}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="min-h-6 text-center text-sm font-semibold">
        {over && (ok ? <span className="text-emerald-700 dark:text-emerald-300">Đúng!</span> : <span className="text-red-700 dark:text-red-300">{picked ? "Sai rồi" : "Hết giờ"}, mất một mạng. Đáp án: {word.vi}</span>)}
      </p>
    </>
  );
}
