"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface ChoiceViewProps {
  label: string;
  prompt: ReactNode;
  /** Câu hỏi là tiếng Anh thì đặt "en" để trình đọc màn hình đọc đúng giọng. */
  promptLang?: string;
  /** Ngôn ngữ của các phương án (nếu khác giọng mặc định của trang). */
  optionsLang?: string;
  options: string[];
  correctIndex: number;
  explanation: ReactNode;
  /** Nội dung chèn giữa câu hỏi và phương án (vd nút nghe lại). */
  children?: ReactNode;
  /** Nội dung hiện sau lời giải (vd liên kết bài học). Nhận kết quả đúng/sai. */
  after?: (correct: boolean) => ReactNode;
  onDone: (correct: boolean, ms: number) => void;
}

/** Một câu trắc nghiệm: chọn bằng chuột hoặc phím 1-4; trả lời xong hiện lời giải và nút Tiếp (Enter). Đổi `key` để sang câu mới. */
export function ChoiceView({ label, prompt, promptLang, optionsLang, options, correctIndex, explanation, children, after, onDone }: ChoiceViewProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const started = useRef(Date.now());
  const elapsed = useRef(0);
  const nextRef = useRef<HTMLButtonElement>(null);

  const choose = (i: number) => {
    if (picked !== null) return;
    elapsed.current = Date.now() - started.current;
    setPicked(i);
    setTimeout(() => nextRef.current?.focus(), 0);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
      const n = Number(e.key);
      if (picked === null && n >= 1 && n <= options.length) {
        e.preventDefault();
        choose(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answered = picked !== null;
  const correct = picked === correctIndex;

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <h2 className="text-xl font-semibold" lang={promptLang}>{prompt}</h2>
      {children}
      <ul className="grid gap-2" role="list">
        {options.map((opt, i) => {
          const state = !answered ? "" : i === correctIndex ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950" : i === picked ? "border-red-500 bg-red-50 dark:bg-red-950" : "opacity-60";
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
                <span lang={optionsLang}>{opt}</span>
                {answered && i === correctIndex && <span className="ml-auto" aria-label="đáp án đúng">✓</span>}
                {answered && i === picked && i !== correctIndex && <span className="ml-auto" aria-label="bạn chọn, sai">✗</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div role="status" className={`rounded-xl px-4 py-3 text-sm ${correct ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
          <p className="font-semibold">{correct ? "Đúng rồi!" : `Chưa đúng. Đáp án: ${options[correctIndex]}`}</p>
          <div className="mt-1">{explanation}</div>
          {after?.(correct)}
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
