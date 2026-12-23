"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useSpeech } from "@/hooks/use-speech";
import { tokenize } from "@/lib/dictionary/lookup";
import { loadTranslations, type Bundle, type Translations } from "@/lib/translate/load";
import { viParts } from "@/lib/translate/mask";
import { Icon } from "../icon";
import { useSettings } from "../settings-provider";
import { choiceClass, type ChoiceState } from "../ui";
import { useWordLookup } from "./word-lookup";

/** Hàm tra bản dịch của một câu trong bộ `bundle`; trả về undefined khi đang tải hoặc câu chưa dịch. */
export function useTranslations(bundle: Bundle = "listening"): (text: string) => string | undefined {
  const [all, setAll] = useState<Translations>({});
  useEffect(() => {
    let alive = true;
    loadTranslations(bundle).then((t) => alive && setAll(t), () => {});
    return () => {
      alive = false;
    };
  }, [bundle]);
  return (text) => (Object.hasOwn(all, text) ? all[text] : undefined);
}

const ALL_OPEN = () => true;

/** Bản dịch có thể chứa nghĩa của đáp án trong ngoặc vuông: `open(n)` false thì hiện thành chỗ trống. */
export function ViText({ vi, open = ALL_OPEN }: { vi: string; open?: (n: number) => boolean }) {
  return viParts(vi, open).map((p, i) => (p.answer ? <strong key={i}>{p.text}</strong> : <Fragment key={i}>{p.text}</Fragment>));
}

/** Lời đọc của câu có chỗ trống: điền đáp án khi đã biết, chưa thì đọc "blank" như đề thật. */
export const spoken = (text: string, answer?: string) => text.replace(/_{3,}/g, answer ?? "blank");

/**
 * Câu tiếng Anh chạm được từng từ để tra. Cả câu là một điểm dừng Tab: mũi tên trái phải đi từng từ,
 * Enter mở bảng tra. Trình đọc màn hình nghe trọn câu khi vào nhóm.
 * `vi`: bản dịch cả câu để hiện trong bảng tra (dùng ở bài đọc dài, nơi không có nút Dịch cạnh từng câu).
 * `slot(n)`: vẽ chỗ trống [n] nằm trong câu.
 */
export function TapText({ text, vi, speech, slot }: { text: string; vi?: ReactNode; speech?: string; slot?: (n: number) => ReactNode }) {
  const tokens = useMemo(() => tokenize(text), [text]);
  const firstWord = tokens.findIndex((t) => t.word);
  const [stop, setStop] = useState(firstWord);
  const id = useId();
  const { active, open } = useWordLookup();
  const box = useRef<HTMLSpanElement>(null);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    let i = stop + dir;
    while (tokens[i] && !tokens[i].word) i += dir;
    if (!tokens[i]) return;
    e.preventDefault();
    setStop(i);
    box.current?.querySelector<HTMLElement>(`[data-i="${id}:${i}"]`)?.focus();
  };

  const raw = (s: string) => (slot ? s.split(/(\[\d\])/).map((x, i) => (/^\[\d\]$/.test(x) ? <Fragment key={i}>{slot(Number(x[1]))}</Fragment> : x)) : s);

  return (
    <span ref={box} lang="en" role="group" aria-label={text} onKeyDown={onKeyDown}>
      {tokens.map((t, i) => {
        // Dấu câu dính liền với từ trước nó: gom vào một khối để không bị rớt xuống dòng dưới.
        if (!t.word) return <span key={i}>{raw(tokens[i - 1]?.word ? t.text.replace(/^\S+/, "") : t.text)}</span>;
        const tail = tokens[i + 1]?.word === false ? /^\S+/.exec(tokens[i + 1].text)?.[0] : undefined;
        const word = (
          <button
            key={i}
            type="button"
            data-i={`${id}:${i}`}
            tabIndex={i === stop ? 0 : -1}
            className={`inline cursor-pointer rounded-sm text-left hover:underline hover:decoration-dotted hover:underline-offset-4 ${active === `${id}:${i}` ? "bg-brand-600 text-white" : ""}`}
            onClick={(e) => {
              setStop(i);
              open({ key: `${id}:${i}`, sentence: text, index: i, el: e.currentTarget, vi, speech });
            }}
          >
            {t.text}
          </button>
        );
        return tail ? <span key={i} className="whitespace-nowrap">{word}{tail}</span> : word;
      })}
    </span>
  );
}

/** Đang hiện bản dịch không: người học bấm ở câu này, rồi tới `initial` (nút dịch cả bài), rồi tới cài đặt. */
export function useShowVi(initial?: boolean) {
  const { settings } = useSettings();
  const [mine, setMine] = useState<boolean | null>(null);
  const shown = settings.translation !== "off" && (mine ?? initial ?? settings.translation === "always");
  return { shown, toggle: () => setMine(!shown), allowed: settings.translation !== "off" };
}

/** Nút bật/tắt bản dịch. */
export function ViButton({ shown, onClick, label = "Dịch", what }: { shown: boolean; onClick: () => void; label?: string; /** Câu được dịch, cho trình đọc màn hình. */ what?: string }) {
  return (
    <button
      type="button"
      aria-pressed={shown}
      aria-label={what ? `Bản dịch của: ${what}` : undefined}
      onClick={onClick}
      className={`inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border px-2.5 text-xs font-semibold ${shown ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-100" : "border-line bg-surface text-soft hover:bg-track"}`}
    >
      {label}
    </button>
  );
}

export function PlayButton({ text, speech = text, onPlay, playing }: { text: string; /** Lời cho giọng thiết bị đọc, mặc định là `text`. */ speech?: string; onPlay?: () => void; playing: boolean }) {
  const { canSay, say } = useSpeech();
  if (!onPlay && !canSay(speech)) return null;
  return (
    <button
      type="button"
      aria-label={`Nghe: ${text}`}
      onClick={onPlay ?? (() => say(speech))}
      className={`grid size-10 shrink-0 place-items-center rounded-lg border ${playing ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-surface text-soft hover:bg-track"}`}
    >
      <Icon name="volume" className="size-4.5" />
    </button>
  );
}

/**
 * Một câu tiếng Anh đầy đủ công cụ: chạm từ để tra, nút nghe, nút dịch.
 * `onPlay` phát âm thanh dựng sẵn; không có thì đọc bằng giọng thiết bị.
 */
export function EnglishLine({ text, vi, onPlay, playing = false, prefix, showVi, speech, className = "" }: { text: string; vi?: string; speech?: string; onPlay?: () => void; playing?: boolean; prefix?: ReactNode; /** Hiện sẵn bản dịch (vd đã bấm "Dịch cả bài"). */ showVi?: boolean; className?: string }) {
  const { shown, toggle, allowed } = useShowVi(showVi);
  return (
    <div className={className}>
      <div className="flex items-start gap-1.5">
        <div className={`min-w-0 flex-1 rounded-lg py-2 leading-relaxed ${playing ? "bg-amber-100 px-2 text-amber-950 dark:bg-amber-900 dark:text-amber-50" : ""}`}>
          {prefix}
          <TapText text={text} />
        </div>
        <PlayButton text={text} speech={speech} onPlay={onPlay} playing={playing} />
        {allowed && vi && <ViButton shown={shown} onClick={toggle} what={text} />}
      </div>
      {shown && vi && <p className="mb-1.5 border-l-2 border-current pl-2 text-sm italic"><ViText vi={vi} /></p>}
    </div>
  );
}

/**
 * Một phương án trắc nghiệm. Chưa trả lời: nút để chọn. Trả lời xong và `tap`: thành khung chữ chạm từ để tra được,
 * vì nút đã khóa thì không nhận chạm.
 */
export function ChoiceOption({ text, lang, vi, mark, state, answered, chosen, onPick, tap = false }: { text: string; lang?: string; vi?: string; /** Ô chữ cái hoặc số đứng đầu. */ mark: ReactNode; state: ChoiceState; answered: boolean; chosen: boolean; onPick: () => void; tap?: boolean }) {
  const body = (
    <>
      {mark}
      <span className="min-w-0">
        {answered && tap ? <TapText text={text} /> : <span lang={lang}>{text}</span>}
        {vi && <span className="block text-sm italic"><ViText vi={vi} /></span>}
      </span>
      {answered && state === "correct" && <Icon name="check" label="đáp án đúng" className="ml-auto size-5 shrink-0 text-emerald-700 dark:text-emerald-300" />}
      {answered && state === "wrong" && <Icon name="x" label="bạn chọn, sai" className="ml-auto size-5 shrink-0 text-red-700 dark:text-red-300" />}
    </>
  );
  if (answered && tap) return <div className={choiceClass(state)}>{body}</div>;
  return (
    <button type="button" onClick={onPick} disabled={answered} aria-pressed={chosen} className={choiceClass(state)}>
      {body}
    </button>
  );
}

/** Đầu câu hỏi trắc nghiệm tiếng Anh: câu hỏi chạm từ được, nút nghe (đọc cả phương án) và nút dịch cả câu. */
export function QuestionHead({ n, q, options, vi, children }: { n: number; q: string; options: string[]; vi: (text: string) => string | undefined; /** Vẽ các phương án, biết bản dịch đang hiện hay ẩn. */ children: (showVi: boolean) => ReactNode }) {
  const { shown, toggle, allowed } = useShowVi();
  const meaning = vi(q);
  return (
    <>
      <div className="flex items-start gap-1.5">
        <p className="min-w-0 flex-1 py-2 font-medium">{n}. <TapText text={q} /></p>
        <PlayButton text={q} speech={[q, ...options].join(" \n ")} playing={false} />
        {allowed && meaning && <ViButton shown={shown} onClick={toggle} what={q} />}
      </div>
      {shown && meaning && <p className="text-sm italic text-soft"><ViText vi={meaning} /></p>}
      {children(shown)}
    </>
  );
}

/** Một từ liên quan (họ từ, đồng nghĩa...): bấm để xem nghĩa, nghe và lưu. */
export function LookupChip({ text, note }: { text: string; note?: string }) {
  const id = useId();
  const { active, open } = useWordLookup();
  const index = tokenize(text).findIndex((t) => t.word);
  return (
    <button
      type="button"
      lang="en"
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 ${active === id ? "border-brand-600 bg-brand-600 text-white" : "border-line hover:bg-track"}`}
      onClick={(e) => open({ key: id, sentence: text, index, el: e.currentTarget })}
    >
      {text}
      {note && <span className="text-xs opacity-75">{note}</span>}
    </button>
  );
}
