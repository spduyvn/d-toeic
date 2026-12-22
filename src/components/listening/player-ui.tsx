"use client";

import { useEffect } from "react";
import type { Clip } from "@/lib/listening/clip";
import type { Turn } from "@/lib/listening/data";
import type { Player } from "./use-player";
import { Icon } from "../icon";

const isTyping = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;

/** Nút Nghe/Dừng (phím R), nút chậm, và thông báo khi phải dùng giọng của thiết bị. */
export function PlayerBar({ player, onPlay, label = "Nghe", keyboard = true }: { player: Player; onPlay: () => void; label?: string; keyboard?: boolean }) {
  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        if (player.playing) player.stop();
        else onPlay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={() => (player.playing ? player.stop() : onPlay())} aria-keyshortcuts={keyboard ? "r" : undefined}>
          <Icon name={player.playing ? "stop" : "play"} /> {player.playing ? "Dừng" : label}
          {keyboard && <kbd className="ml-1 text-xs opacity-70">R</kbd>}
        </button>
        <button type="button" className="btn-ghost" aria-pressed={player.slow} onClick={player.toggleSlow}>
          <Icon name="slow" /> {player.slow ? "Đang nghe chậm" : "Nghe chậm"}
        </button>
        {player.state === "blocked" && (
          <span role="status" className="text-sm text-soft">
            Bấm Nghe để bắt đầu.
          </span>
        )}
      </div>
      {player.fallback && (
        <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Chưa có tệp âm thanh cho câu này (có thể đang offline mà chưa tải gói âm thanh), nên đang dùng giọng đọc của thiết bị.
        </p>
      )}
    </div>
  );
}

/** Một câu bấm vào để nghe lại; đang phát thì tô nổi. */
export function ClipLine({ clip, player, prefix, correct = false }: { clip: Clip; player: Player; prefix?: string; correct?: boolean }) {
  const on = player.current === clip.key;
  return (
    <button
      type="button"
      onClick={() => player.play([clip])}
      aria-label={`Nghe lại: ${clip.text}${correct ? " (đáp án đúng)" : ""}`}
      className={`group inline rounded px-0.5 text-left hover:bg-brand-50 dark:hover:bg-track ${on ? "bg-amber-100 dark:bg-amber-900" : ""}`}
    >
      {prefix && <span className="mr-1 font-semibold">{prefix}</span>}
      {correct && <Icon name="check" className="mr-1 inline size-4 text-emerald-700 dark:text-emerald-300" />}
      <span lang="en">{clip.text}</span>
      <Icon name="repeat" className="ml-1 inline size-3.5 text-muted group-hover:text-brand-600" />
    </button>
  );
}

/** Lời thoại Part 3/4: mỗi lượt một dòng, mỗi câu nghe lại được. */
export function Transcript({ turns, player }: { turns: Turn[]; player: Player }) {
  return (
    <ol className="space-y-2 text-sm">
      {turns.map((t, i) => (
        <li key={i} className="leading-relaxed">
          {t.speaker && <span className="mr-1 font-semibold">{t.speaker}:</span>}
          {t.clips.map((c) => (
            <span key={c.key}>
              <ClipLine clip={c} player={player} />{" "}
            </span>
          ))}
        </li>
      ))}
    </ol>
  );
}
