"use client";

import { useEffect } from "react";
import type { Clip } from "@/lib/listening/clip";
import type { Turn } from "@/lib/listening/data";
import type { Player } from "./use-player";
import { KeyHint } from "../focus";
import { EnglishLine, TapText, useShowVi, useTranslations, ViButton } from "../english/english-text";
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
          {keyboard && <KeyHint>R</KeyHint>}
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

/** Một câu trong bài nghe: nghe lại bằng âm thanh dựng sẵn, xem bản dịch, chạm từ để tra. Đang phát thì tô nổi. */
export function ClipLine({ clip, player, prefix, correct = false, vi, showVi }: { clip: Clip; player: Player; prefix?: string; correct?: boolean; vi?: string; showVi?: boolean }) {
  return (
    <EnglishLine
      text={clip.text}
      vi={vi}
      showVi={showVi}
      playing={player.current === clip.key}
      onPlay={() => void player.play([clip])}
      prefix={
        <>
          {prefix && <span className="mr-1 font-semibold">{prefix}</span>}
          {correct && <Icon name="check" label="đáp án đúng" className="mr-1 inline size-4 text-emerald-700 dark:text-emerald-300" />}
        </>
      }
    />
  );
}

/** Lời thoại Part 3/4: mỗi câu một dòng có nút nghe và dịch, cùng nút dịch cả bài. */
export function Transcript({ turns, player }: { turns: Turn[]; player: Player }) {
  const vi = useTranslations();
  const all = useShowVi();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">Chạm vào từ bất kỳ để tra nghĩa.</p>
        {all.allowed && <ViButton shown={all.shown} onClick={all.toggle} label="Dịch cả bài" />}
      </div>
      <ol className="divide-y divide-line">
        {turns.map((t, i) => (
          <li key={i} className="py-1.5">
            {t.speaker && <p className="pt-1 text-sm font-semibold"><TapText text={t.speaker} /></p>}
            {t.clips.map((c) => (
              // Đổi key khi bấm "Dịch cả bài" để mọi câu theo nút này, kể cả câu đã bấm riêng.
              <ClipLine key={`${c.key}:${all.shown}`} clip={c} player={player} vi={vi(c.text)} showVi={all.shown} />
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
