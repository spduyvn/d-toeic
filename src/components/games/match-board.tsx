"use client";

import { useEffect } from "react";
import type { Word } from "@/lib/content/schema";
import type { MatchState, Side } from "@/lib/games/match";
import { Icon } from "../icon";

const TILE = "flex min-h-14 w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors [overflow-wrap:anywhere]";
const TONE = {
  idle: "border-edge bg-surface hover:border-brand-500",
  picked: "border-brand-600 bg-brand-50 ring-2 ring-brand-500 dark:border-brand-500 dark:bg-brand-900/40",
  bad: "border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950",
  done: "border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-100",
} as const;

/** Hai cột từ và nghĩa. Phím 1-6 chọn cột từ, A-F chọn cột nghĩa. Đổi `boardKey` khi sang bảng mới. */
export function MatchBoard({ s, byId, boardKey, listen = false, luggage = false, onPick }: { s: MatchState; byId: Map<string, Word>; boardKey: number; listen?: boolean; /** Vẽ cột từ thành thẻ hành lý, cột nghĩa thành vali. */ luggage?: boolean; onPick: (side: Side, id: string) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const n = Number(e.key) - 1;
      const m = "abcdef".indexOf(e.key.toLowerCase());
      if (s.left[n]) onPick("word", s.left[n]);
      else if (e.key.length === 1 && s.right[m]) onPick("meaning", s.right[m]);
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
        <button type="button" aria-pressed={picked} aria-disabled={done} onClick={() => onPick(side, id)} className={`${TILE} ${luggage ? (side === "word" ? "rounded-l-3xl" : "border-l-8") : ""} ${done ? "tile-pop" : bad ? "tile-shake" : ""} ${TONE[done ? "done" : picked ? "picked" : bad ? "bad" : "idle"]}`}>
          {luggage && side === "word" && !done && <span aria-hidden className="size-3 shrink-0 rounded-full border-2 border-edge bg-canvas" />}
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
    <div className="grid grid-cols-2 gap-2 sm:gap-4">
      <ul key={`w${boardKey}`} aria-label="Từ" className="space-y-2">{s.left.map((id, i) => tile("word", id, i))}</ul>
      <ul key={`m${boardKey}`} aria-label="Nghĩa" className="space-y-2">{s.right.map((id, i) => tile("meaning", id, i))}</ul>
    </div>
  );
}
