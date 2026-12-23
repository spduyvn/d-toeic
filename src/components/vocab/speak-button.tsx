"use client";

import { useSpeech } from "@/hooks/use-speech";
import { Icon } from "../icon";

export function SpeakButton({ text, slow = false, label, className = "" }: { text: string; slow?: boolean; label?: string; className?: string }) {
  const { canSay, say } = useSpeech();
  if (!canSay(text)) return null;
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
