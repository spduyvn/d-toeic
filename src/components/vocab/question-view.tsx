"use client";

import { useEffect, useRef, useState } from "react";
import { useSpeech } from "@/hooks/use-speech";
import { KIND_LABELS, type VocabQuestion } from "@/lib/vocab/questions";
import { useSettings } from "../settings-provider";

/** Một câu trắc nghiệm: chọn bằng chuột hoặc phím 1-4; trả lời xong hiện lời giải và nút Tiếp (Enter). */
export function QuestionView({ q, onDone }: { q: VocabQuestion; onDone: (correct: boolean, ms: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const started = useRef(Date.now());
  const elapsed = useRef(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const { available, say } = useSpeech();
  const { settings } = useSettings();

  useEffect(() => {
    setPicked(null);
    started.current = Date.now();
    if (q.speak && settings.autoSpeak) say(q.speak);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id]);

  const choose = (i: number) => {
    if (picked !== null) return;
    elapsed.current = Date.now() - started.current;
    setPicked(i);
    setTimeout(() => nextRef.current?.focus(), 0);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const n = Number(e.key);
      if (picked === null && n >= 1 && n <= q.options.length) {
        e.preventDefault();
        choose(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answered = picked !== null;
  const correct = picked === q.correctIndex;

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{KIND_LABELS[q.kind]}</p>
      <h2 className="text-xl font-semibold" lang={q.kind === "meaning" || q.kind === "listen" ? undefined : "en"}>{q.prompt}</h2>
      {q.speak && (
        <button type="button" className="btn-ghost" onClick={() => say(q.speak!)} disabled={!available}>
          <span aria-hidden>🔊</span> Nghe lại
        </button>
      )}
      <ul className="grid gap-2" role="list">
        {q.options.map((opt, i) => {
          const state = !answered ? "" : i === q.correctIndex ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950" : i === picked ? "border-red-500 bg-red-50 dark:bg-red-950" : "opacity-60";
          return (
            <li key={opt}>
              <button
                type="button"
                onClick={() => choose(i)}
                disabled={answered}
                aria-pressed={picked === i}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-left hover:border-brand-500 disabled:cursor-default dark:border-slate-700 dark:bg-slate-900 ${state}`}
              >
                <kbd className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-xs dark:bg-slate-800">{i + 1}</kbd>
                <span>{opt}</span>
                {answered && i === q.correctIndex && <span className="ml-auto" aria-label="đáp án đúng">✓</span>}
                {answered && i === picked && i !== q.correctIndex && <span className="ml-auto" aria-label="bạn chọn, sai">✗</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm ${correct ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
          <p className="font-semibold">{correct ? "Đúng rồi!" : `Chưa đúng. Đáp án: ${q.options[q.correctIndex]}`}</p>
          <p className="mt-1">{q.explanation}</p>
        </div>
      )}
      {answered && (
        <button ref={nextRef} type="button" className="btn-primary w-full" onClick={() => onDone(correct, elapsed.current)}>
          Tiếp <kbd className="text-xs opacity-70">Enter</kbd>
        </button>
      )}
    </div>
  );
}
