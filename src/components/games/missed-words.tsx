"use client";

import type { Word } from "@/lib/content/schema";
import { Icon } from "../icon";
import { SpeakButton } from "../vocab/speak-button";

/** Danh sách từ sai cuối ván và nút luyện lại. */
export function MissedWords({ words, onRetry }: { words: Word[]; onRetry: () => void }) {
  if (!words.length) return null;
  return (
    <div>
      <h3 className="font-semibold">Từ cần để ý</h3>
      <ul className="mt-2 divide-y divide-line">
        {words.map((w) => (
          <li key={w.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1"><span className="font-semibold" lang="en">{w.word}</span> <span className="text-soft">{w.vi}</span></span>
            <SpeakButton text={w.word} />
          </li>
        ))}
      </ul>
      <button type="button" className="btn-ghost mt-3 w-full" onClick={onRetry}>
        <Icon name="repeat" /> Luyện lại từ sai
      </button>
    </div>
  );
}
