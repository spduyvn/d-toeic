"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addCustomWords } from "@/db/custom-words-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { useSpeech } from "@/hooks/use-speech";
import { DICTIONARY } from "@/lib/dictionary/data";
import { tokenize, type Entry } from "@/lib/dictionary/lookup";
import { entryToWord } from "@/lib/dictionary/save";
import { customId } from "@/lib/vocab/import";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import { Tag } from "../ui";
import { SpeakButton } from "../vocab/speak-button";
import { Ipa, POS_VI } from "../vocab/word-card";
import type { Target } from "./word-lookup";

/** Bảng tra từ ở đáy màn hình. Kéo theo cả kho từ nên chỉ nhập động từ `word-lookup.tsx`. */
export function WordSheet({ target, close }: { target: Target; close: () => void }) {
  const { sentence, index, el } = target;
  const { settings } = useSettings();
  const { say } = useSpeech();
  const panel = useRef<HTMLDivElement>(null);
  const found = useMemo(() => DICTIONARY.lookup(tokenize(sentence), index), [sentence, index]);
  const text = found.text;

  // Đọc to ngay khi chạm (nếu bật). Hẹn giờ 0 ms để lần chạy thử hai lần của StrictMode không đọc lặp.
  const speakNow = useRef(() => {});
  speakNow.current = () => settings.autoSpeak && void say(text);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    const t = setTimeout(() => speakNow.current(), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
      el.focus({ preventScroll: true });
    };
    const onDown = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node)) close();
    };
    // Từ vừa chạm bị gỡ khỏi trang (sang câu mới) thì bảng cũng đóng.
    const gone = new MutationObserver(() => !el.isConnected && close());
    gone.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      gone.disconnect();
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [close, el]);

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={`Tra từ ${text}`}
      tabIndex={-1}
      className="fixed inset-x-0 bottom-0 z-50 max-h-[60dvh] overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink shadow-2xl outline-none! md:inset-x-auto md:bottom-6 md:left-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:rounded-2xl"
    >
      <button
        type="button"
        aria-label="Đóng"
        className="float-right -mr-2 -mt-2 grid size-11 place-items-center rounded-xl text-soft hover:bg-track"
        onClick={() => {
          close();
          el.focus({ preventScroll: true });
        }}
      >
        <Icon name="x" />
      </button>
      <div aria-live="polite" className="space-y-4">
        {found.phrase && <EntryView entry={found.phrase} sentence={sentence} note="Cụm từ trong câu" />}
        {found.word && <EntryView entry={found.word} sentence={sentence} note={found.phrase ? "Riêng từ này" : undefined} from={text} />}
        {!found.word && !found.phrase && (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold" lang="en">{text}</p>
              <p className="text-soft">{found.name ? "Tên riêng (người, nơi chốn hoặc công ty)." : "Từ này chưa có trong từ điển của app."}</p>
            </div>
            <SpeakButton text={text} />
          </div>
        )}
        {target.vi && settings.translation !== "off" && (
          <section className="flex items-start gap-2 border-t border-line pt-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">Cả câu</p>
              <p>{target.vi}</p>
            </div>
            <SpeakButton text={target.speech ?? sentence} label="Nghe cả câu" />
          </section>
        )}
      </div>
    </div>
  );
}

function EntryView({ entry, sentence, note, from }: { entry: Entry; sentence: string; note?: string; from?: string }) {
  const changed = from && from.toLowerCase() !== entry.head.toLowerCase();
  return (
    <section className="space-y-1">
      {note && <p className="text-xs text-muted">{note}</p>}
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold" lang="en">{entry.head}</h2>
          <p className="flex flex-wrap items-center gap-x-2 text-sm">
            {entry.ipa && <Ipa ipa={entry.ipa} />}
            {entry.pos !== "x" && <span className="text-muted">{POS_VI[entry.pos]}</span>}
          </p>
        </div>
        <SpeakButton text={entry.head} />
        <SpeakButton text={entry.head} slow />
      </div>
      <p>{entry.vi}</p>
      {changed && <p className="text-sm text-muted"><span lang="en">{from}</span> là một dạng của <span lang="en">{entry.head}</span>.</p>}
      {entry.vocabId ? <p className="pt-1"><Tag tone="info">Có trong kho từ của app</Tag></p> : <SaveWord entry={entry} sentence={sentence} />}
    </section>
  );
}

function SaveWord({ entry, sentence }: { entry: Entry; sentence: string }) {
  // null: chưa lưu; undefined: đang đọc
  const row = useLive(async () => (await getDb().customWords.get(customId(entry.head))) ?? null, [entry.head]);
  const [failed, setFailed] = useState(false);
  if (row === undefined) return <div className="h-11" />;
  if (row) return <p role="status" className="flex min-h-11 items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300"><Icon name="check" className="size-4" /> Đã lưu vào Từ của tôi</p>;
  return (
    <>
      <button type="button" className="btn-ghost" onClick={() => void addCustomWords(getDb(), [entryToWord(entry, sentence)]).catch(() => setFailed(true))}>
        <Icon name="note" /> Lưu vào Từ của tôi
      </button>
      {failed && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Chưa lưu được, hãy thử lại.</p>}
    </>
  );
}
