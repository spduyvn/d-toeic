"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActionBar, KeyHint, useScrollTop } from "./focus";
import { choiceClass, gradedState } from "./ui";
import { Icon } from "./icon";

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
  /** Trả về Promise nếu còn phải ghi dữ liệu; trong lúc chờ, nút Tiếp không nhận thêm lần bấm nào. */
  onDone: (correct: boolean, ms: number) => void | Promise<void>;
}

/** Một câu trắc nghiệm: chọn bằng chuột hoặc phím 1-4; trả lời xong hiện lời giải và nút Tiếp (Enter). Đổi `key` để sang câu mới. */
export function ChoiceView({ label, prompt, promptLang, optionsLang, options, correctIndex, explanation, children, after, onDone }: ChoiceViewProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const started = useRef(Date.now());
  const elapsed = useRef(0);
  const sent = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useScrollTop();
  // Nút Tiếp vừa biến mất cùng câu trước: đưa tiêu điểm vào câu mới để bàn phím và trình đọc màn hình đi tiếp từ đây.
  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) promptRef.current?.focus({ preventScroll: true });
  }, []);

  const choose = (i: number) => {
    if (picked !== null) return;
    elapsed.current = Date.now() - started.current;
    setPicked(i);
    setTimeout(() => {
      nextRef.current?.focus({ preventScroll: true });
      feedbackRef.current?.scrollIntoView({ block: "nearest" });
    }, 0);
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

  // Bấm Tiếp hai lần liền nhau chỉ tính một: nếu không, câu này bị ghi hai lần và câu sau bị nhảy qua.
  const next = async () => {
    if (sent.current) return;
    sent.current = true;
    try {
      await onDone(correct, elapsed.current);
    } catch (e) {
      sent.current = false; // ghi hỏng thì cho bấm lại
      throw e;
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <h2 ref={promptRef} tabIndex={-1} className="text-xl font-semibold outline-none!" lang={promptLang}>{prompt}</h2>
      {children}
      <ul className="grid gap-2" role="list">
        {options.map((opt, i) => {
          const state = answered ? gradedState(i, correctIndex, picked) : "idle";
          return (
            <li key={opt}>
              <button
                type="button"
                onClick={() => choose(i)}
                disabled={answered}
                aria-pressed={picked === i}
                className={choiceClass(state)}
              >
                <kbd className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-track text-xs">{i + 1}</kbd>
                <span lang={optionsLang}>{opt}</span>
                {answered && i === correctIndex && <Icon name="check" label="đáp án đúng" className="ml-auto size-5 text-emerald-700 dark:text-emerald-300" />}
                {answered && i === picked && i !== correctIndex && <Icon name="x" label="bạn chọn, sai" className="ml-auto size-5 text-red-700 dark:text-red-300" />}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div ref={feedbackRef} role="status" className={`rounded-xl px-4 py-3 ${correct ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
          <p className="font-semibold">{correct ? "Đúng rồi!" : `Chưa đúng. Đáp án: ${options[correctIndex]}`}</p>
          <div className="mt-1">{explanation}</div>
          {after?.(correct)}
        </div>
      )}
      {answered && (
        <ActionBar>
          <Verdict ok={correct} />
          <button ref={nextRef} type="button" className="btn-primary min-h-12 flex-1" onClick={next}>
            Tiếp <KeyHint>Enter</KeyHint>
          </button>
        </ActionBar>
      )}
    </div>
  );
}

/** Kết quả ngắn cạnh nút Tiếp, để thấy ngay cả khi lời giải còn nằm dưới. Ẩn với trình đọc màn hình vì khung lời giải đã đọc. */
export function Verdict({ ok }: { ok: boolean }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center gap-1.5 font-semibold ${ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}>
      <Icon name={ok ? "check" : "x"} /> {ok ? "Đúng" : "Sai"}
    </span>
  );
}
