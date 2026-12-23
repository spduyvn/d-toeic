"use client";

import type { ReactNode } from "react";
import type { Part6Item } from "@/lib/content/schema";
import { TapText, useShowVi, useTranslations } from "../english/english-text";
import { PassageText, PassageTools } from "../english/passage-text";

/**
 * Đoạn Part 6: chỗ đã trả lời hiện đáp án đúng, chỗ đang hỏi được tô nổi.
 * `tools`: có dịch, nghe, tra từ (tắt trong lúc thi). Chỗ chưa trả lời thì bản dịch cũng để trống.
 */
export function Passage({ p, current, filled, tools = false }: { p: Part6Item; current?: number; filled: Map<number, boolean>; tools?: boolean }) {
  const vi = useTranslations("reading");
  const { shown, toggle, allowed } = useShowVi();
  const answer = (n: number) => (filled.has(n) ? p.blanks[n - 1].options[p.blanks[n - 1].answer] : undefined);
  const slot = (n: number) => {
    const text = answer(n);
    if (text !== undefined) {
      const ok = filled.get(n);
      return (
        <mark className={`rounded px-1 font-semibold ${ok ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
          {tools ? <TapText text={text} /> : text} <span className="sr-only">{ok ? "(bạn làm đúng)" : "(bạn làm sai)"}</span>
        </mark>
      );
    }
    return <span className={`whitespace-nowrap rounded px-1 font-mono ${n === current ? "bg-brand-100 font-bold text-brand-900 ring-2 ring-brand-500 dark:bg-brand-900 dark:text-brand-100" : "bg-track"}`}>[{n}] _____</span>;
  };
  return (
    <div className="card">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">{p.kind} · {p.title}</p>
      {tools ? (
        <>
          <PassageTools speech={p.text.replace(/\[(\d)\]/g, (_, n: string) => answer(Number(n)) ?? "blank")} showVi={shown} onToggle={allowed ? toggle : undefined} />
          <PassageText text={p.text} part={6} vi={vi} showVi={shown} slot={slot} open={(n) => filled.has(n)} fill={answer} />
        </>
      ) : (
        <PlainPassage text={p.text} slot={slot} />
      )}
    </div>
  );
}

function PlainPassage({ text, slot }: { text: string; slot: (n: number) => ReactNode }) {
  return (
    <p lang="en" className="whitespace-pre-line leading-relaxed">
      {text.split(/(\[\d\])/).map((s, i) => <span key={i}>{/^\[\d\]$/.test(s) ? slot(Number(s[1])) : s}</span>)}
    </p>
  );
}
