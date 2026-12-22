"use client";

import { useSpeech } from "@/hooks/use-speech";
import { Icon } from "../icon";

export function SpeakButton({ text, slow = false, label, className = "" }: { text: string; slow?: boolean; label?: string; className?: string }) {
  const { available, say } = useSpeech();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={() => say(text, slow)}
      aria-label={label ?? `Nghe "${text}"${slow ? " chậm" : ""}`}
      title={slow ? "Nghe chậm" : "Nghe"}
      className={`inline-grid h-11 min-w-11 place-items-center rounded-lg border border-line px-2 text-sm text-soft hover:bg-track ${className}`}
    >
      <Icon name={slow ? "slow" : "volume"} className="size-4.5" />
    </button>
  );
}

/** Một từ hoặc cụm bấm vào để nghe; máy không có giọng đọc thì chỉ là chữ. */
export function SpeakChip({ text, say: spoken }: { text: string; say: string }) {
  const { available, say } = useSpeech();
  const cls = "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line px-2.5";
  if (!available) return <span className={cls} lang="en">{text}</span>;
  return (
    <button type="button" className={`${cls} hover:bg-track`} onClick={() => say(spoken)} aria-label={`Nghe "${spoken}"`}>
      <span lang="en">{text}</span>
      <Icon name="volume" className="size-4 text-muted" />
    </button>
  );
}
