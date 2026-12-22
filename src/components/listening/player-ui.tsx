"use client";

import { useEffect } from "react";
import type { Clip } from "@/lib/listening/clip";
import type { Turn } from "@/lib/listening/data";
import type { Player } from "./use-player";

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
          {player.playing ? "⏹ Dừng" : `▶ ${label}`}
          {keyboard && <kbd className="ml-1 text-xs opacity-70">R</kbd>}
        </button>
        <button type="button" className="btn-ghost" aria-pressed={player.slow} onClick={player.toggleSlow}>
          {player.slow ? "🐢 Đang nghe chậm" : "Nghe chậm"}
        </button>
        {player.state === "blocked" && (
          <span role="status" className="text-sm text-slate-600 dark:text-slate-300">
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
export function ClipLine({ clip, player, prefix }: { clip: Clip; player: Player; prefix?: string }) {
  const on = player.current === clip.key;
  return (
    <button
      type="button"
      onClick={() => player.play([clip])}
      aria-label={`Nghe lại: ${clip.text}`}
      className={`group inline rounded px-0.5 text-left hover:bg-brand-50 dark:hover:bg-slate-800 ${on ? "bg-amber-100 dark:bg-amber-900" : ""}`}
    >
      {prefix && <span className="mr-1 font-semibold">{prefix}</span>}
      <span lang="en">{clip.text}</span>
      <span aria-hidden className="ml-1 text-xs text-slate-400 group-hover:text-brand-600">🔁</span>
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
