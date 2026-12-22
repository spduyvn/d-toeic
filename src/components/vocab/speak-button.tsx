"use client";

import { useSpeech } from "@/hooks/use-speech";

export function SpeakButton({ text, slow = false, label, className = "" }: { text: string; slow?: boolean; label?: string; className?: string }) {
  const { available, say } = useSpeech();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={() => say(text, slow)}
      aria-label={label ?? `Nghe "${text}"${slow ? " chậm" : ""}`}
      title={slow ? "Nghe chậm" : "Nghe"}
      className={`inline-grid h-9 min-w-9 place-items-center rounded-lg border border-slate-300 px-2 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800 ${className}`}
    >
      <span aria-hidden>{slow ? "🐢" : "🔊"}</span>
    </button>
  );
}
