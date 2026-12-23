"use client";

import { useEffect, useRef, useState } from "react";
import { recordSpelling } from "@/db/game-repo";
import { getDb } from "@/db/schema";
import { useSpeech } from "@/hooks/use-speech";
import type { Word } from "@/lib/content/schema";
import { backspace, checkSpelling, giveUp, hint, isBad, MAX_HINTS, place, removeAt, startSpell, typedOf, typeLetter, wasHard, type SpellState } from "@/lib/games/spell";
import { Verdict } from "../choice-view";
import { ActionBar, KeyHint, useScrollTop } from "../focus";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import { SpeakButton } from "../vocab/speak-button";
import { useWordPool } from "../vocab/use-word-pool";
import { POS_VI } from "../vocab/word-card";
import type { GameProps } from "./game-page";

/** Xếp chữ: lần lượt từng từ. Từ đến hạn được ghi vào lịch ôn. */
export function SpellGame({ words, onProgress, onRunning, onFinish }: GameProps) {
  const { settings } = useSettings();
  const pool = useWordPool();
  const [at, setAt] = useState(0);
  const [missed, setMissed] = useState<Word[]>([]);
  useEffect(() => onProgress(at, words.length), [at, words.length, onProgress]);

  async function done(s: SpellState, ms: number) {
    const word = words[at];
    const correct = s.status === "right";
    await recordSpelling(getDb(), pool.words, { wordId: word.id, correct, hard: wasHard(s), ms, retention: settings.retention });
    const wrong = correct ? missed : [...missed, word];
    setMissed(wrong);
    if (at + 1 < words.length) setAt(at + 1);
    else onFinish({ right: words.length - wrong.length, total: words.length, missed: wrong });
  }

  return <SpellWord key={at} word={words[at]} label={`Từ ${at + 1}/${words.length}`} onRunning={onRunning} onDone={done} />;
}

function SpellWord({ word, label, onRunning, onDone }: { word: Word; label: string; onRunning: (on: boolean) => void; onDone: (s: SpellState, ms: number) => Promise<void> }) {
  const { settings } = useSettings();
  const { say } = useSpeech();
  const [s, setS] = useState(() => startSpell(word.word, Math.random));
  const [started] = useState(() => Date.now());
  const ms = useRef(0);
  const sent = useRef(false);
  const headRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const over = s.status !== "playing";
  const bad = isBad(s);
  const marks = checkSpelling(s.word, typedOf(s)).marks;

  useScrollTop();
  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
    if (settings.autoSpeak) say(word.word);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    onRunning(!over);
    if (!over) return;
    ms.current = Date.now() - started;
    nextRef.current?.focus({ preventScroll: true });
  }, [over, onRunning, started]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || over) return;
      if (e.key === "Backspace") {
        e.preventDefault();
        setS(backspace);
      } else if (/^[a-z]$/i.test(e.key)) setS((x) => typeLetter(x, e.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over]);

  const next = async () => {
    if (sent.current) return;
    sent.current = true;
    try {
      await onDone(s, ms.current);
    } catch (e) {
      sent.current = false; // ghi hỏng thì cho bấm lại
      throw e;
    }
  };

  const slotTone = (i: number) => {
    if (s.status === "right") return "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950";
    if ((bad || s.status === "wrong") && s.slots[i] !== null && !marks[i]) return "border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950";
    if (s.locked[i]) return "border-line bg-track";
    return s.slots[i] === null ? "border-dashed border-edge" : "border-edge bg-surface hover:border-brand-500";
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label} · {POS_VI[word.pos] ?? word.pos} · {s.word.length} chữ cái</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h2 ref={headRef} tabIndex={-1} className="text-xl font-semibold outline-none!">{word.vi}</h2>
          <SpeakButton text={word.word} label="Nghe từ cần xếp" />
        </div>
      </div>

      <ol aria-label="Từ đang xếp" className="flex justify-center gap-1 sm:gap-2">
        {s.slots.map((tile, i) => (
          <li key={i} className="min-w-0 max-w-12 flex-1">
            <button
              type="button"
              lang="en"
              disabled={over || tile === null || s.locked[i]}
              onClick={() => setS((x) => removeAt(x, i))}
              aria-label={tile === null ? `Ô ${i + 1}, trống` : s.locked[i] ? `Ô ${i + 1}, chữ ${s.tiles[tile]}, gợi ý` : `Ô ${i + 1}, chữ ${s.tiles[tile]}, bấm để bỏ`}
              className={`grid h-13 w-full place-items-center rounded-lg border-2 text-xl font-bold transition-colors ${slotTone(i)}`}
            >
              {tile === null ? "" : s.tiles[tile]}
            </button>
          </li>
        ))}
      </ol>

      {!over && (
        <>
          <ul aria-label="Chữ cái" className="flex flex-wrap justify-center gap-2">
            {s.tiles.map((ch, i) => {
              const used = s.slots.includes(i);
              return (
                <li key={i}>
                  <button type="button" lang="en" disabled={used} onClick={() => setS((x) => place(x, i))} className={`grid size-13 place-items-center rounded-xl border text-xl font-semibold transition-colors ${used ? "border-line bg-track text-transparent" : "border-edge bg-surface hover:border-brand-500"}`}>
                    {ch}
                  </button>
                </li>
              );
            })}
          </ul>
          <p role="status" className="min-h-6 text-center text-sm text-soft">
            {bad ? "Chưa đúng. Bỏ các chữ màu đỏ rồi xếp lại, bạn còn một lần." : <span className="max-md:hidden">Gõ bàn phím cũng được, phím Xóa để bỏ chữ cuối.</span>}
          </p>
        </>
      )}

      {over && (
        <div role="status" className={`space-y-1 rounded-xl px-4 py-3 ${s.status === "right" ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
          <p>
            <span className="text-lg font-bold" lang="en">{word.word}</span> <span className="font-ipa">{word.ipa}</span>
          </p>
          <p lang="en">{word.example}</p>
        </div>
      )}

      <ActionBar>
        {over ? (
          <>
            <Verdict ok={s.status === "right"} />
            <button ref={nextRef} type="button" className="btn-primary min-h-12 flex-1" onClick={next}>
              Tiếp <KeyHint>Enter</KeyHint>
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn-ghost min-h-12 flex-1" onClick={() => setS(giveUp)}>Bỏ qua</button>
            <button type="button" className="btn-ghost min-h-12 flex-1" disabled={s.hints >= MAX_HINTS} onClick={() => setS(hint)}>
              <Icon name="target" /> Gợi ý ({MAX_HINTS - s.hints})
            </button>
          </>
        )}
      </ActionBar>
    </div>
  );
}
