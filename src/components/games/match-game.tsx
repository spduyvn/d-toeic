"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSpeech } from "@/hooks/use-speech";
import { matchDone, pickTile, splitBoards, startMatch, type MatchState, type Side } from "@/lib/games/match";
import { ActionBar, KeyHint, useScrollTop } from "../focus";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import type { GameProps } from "./game-page";

const TILE = "flex min-h-14 w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors [overflow-wrap:anywhere]";
const TONE = {
  idle: "border-edge bg-surface hover:border-brand-500",
  picked: "border-brand-600 bg-brand-50 ring-2 ring-brand-500 dark:border-brand-500 dark:bg-brand-900/40",
  bad: "border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950",
  done: "border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100",
} as const;

/** Ghép cặp: mỗi bảng tối đa 6 từ. Phím 1-6 chọn cột từ, A-F chọn cột nghĩa. */
export function MatchGame({ words, listen, onProgress, onRunning, onFinish }: GameProps & { listen: boolean }) {
  const { settings } = useSettings();
  const { say } = useSpeech();
  const [boards] = useState(() => splitBoards(words));
  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const [at, setAt] = useState(0);
  const [s, setS] = useState<MatchState>(() => startMatch(boards[0], Math.random));
  const missed = useRef<string[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);
  const complete = matchDone(s);
  const total = boards.reduce((n, b) => n + b.length, 0);
  const before = boards.slice(0, at).reduce((n, b) => n + b.length, 0);

  useScrollTop(at);
  useEffect(() => onProgress(before + s.matched.length, total), [before, s.matched.length, total, onProgress]);
  useEffect(() => {
    onRunning(!complete);
    if (complete) nextRef.current?.focus({ preventScroll: true });
  }, [complete, onRunning]);

  const pick = (side: Side, id: string) => {
    if (s.matched.includes(id)) return;
    const next = pickTile(s, side, id);
    setS(next);
    // Bản nghe: chọn ô là nghe. Bản thường: ghép đúng thì đọc từ lên để nhớ luôn âm.
    if (listen ? side === "word" : settings.autoSpeak && next.matched.length > s.matched.length) say(byId.get(id)!.word);
  };

  const goOn = () => {
    if (finished.current) return;
    missed.current.push(...s.missed);
    if (at + 1 < boards.length) {
      setAt(at + 1);
      setS(startMatch(boards[at + 1], Math.random));
      return;
    }
    finished.current = true;
    const wrong = new Set(missed.current);
    const played = boards.flat();
    onFinish({ right: played.length - wrong.size, total: played.length, missed: played.filter((w) => wrong.has(w.id)) });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || complete) return;
      const n = Number(e.key) - 1;
      const m = "abcdef".indexOf(e.key.toLowerCase());
      if (s.left[n]) pick("word", s.left[n]);
      else if (e.key.length === 1 && s.right[m]) pick("meaning", s.right[m]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const tile = (side: Side, id: string, i: number) => {
    const w = byId.get(id)!;
    const done = s.matched.includes(id);
    const picked = s.picked?.side === side && s.picked.id === id;
    const bad = s.bad?.[side] === id;
    const hidden = side === "word" && listen && !done;
    return (
      <li key={id}>
        <button type="button" aria-pressed={picked} aria-disabled={done} onClick={() => pick(side, id)} className={`${TILE} ${TONE[done ? "done" : picked ? "picked" : bad ? "bad" : "idle"]}`}>
          <kbd className="grid size-6 shrink-0 place-items-center rounded-md bg-track text-xs text-ink max-md:hidden">{side === "word" ? i + 1 : "ABCDEF"[i]}</kbd>
          {hidden ? (
            <span className="flex items-center gap-2"><Icon name="volume" /> Từ {i + 1}</span>
          ) : (
            <span lang={side === "word" ? "en" : undefined} className={side === "word" ? "font-semibold" : "text-sm"}>{side === "word" ? w.word : w.vi}</span>
          )}
          {done && <Icon name="check" label="đã ghép" className="ml-auto size-4 shrink-0" />}
          {bad && <Icon name="x" label="ghép sai" className="ml-auto size-4 shrink-0 text-red-700 dark:text-red-300" />}
        </button>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <h2 className="font-semibold">
        {listen ? "Chạm để nghe từ, rồi chọn nghĩa đúng." : "Chọn một từ và nghĩa của nó."}
        {boards.length > 1 && <span className="font-normal text-muted"> Bảng {at + 1}/{boards.length}</span>}
      </h2>
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <ul key={`w${at}`} aria-label="Từ" className="space-y-2">{s.left.map((id, i) => tile("word", id, i))}</ul>
        <ul key={`m${at}`} aria-label="Nghĩa" className="space-y-2">{s.right.map((id, i) => tile("meaning", id, i))}</ul>
      </div>
      <p role="status" className="min-h-6 text-sm text-soft">
        {complete ? `Xong bảng này${s.missed.length ? `, ghép nhầm ${s.missed.length} từ` : ", không nhầm từ nào"}.` : s.bad ? "Chưa đúng, thử lại nhé." : ""}
      </p>
      {complete && (
        <ActionBar>
          <button ref={nextRef} type="button" className="btn-primary min-h-12 w-full" onClick={goOn}>
            {at + 1 < boards.length ? "Bảng tiếp theo" : "Xem kết quả"} <KeyHint>Enter</KeyHint>
          </button>
        </ActionBar>
      )}
    </div>
  );
}
