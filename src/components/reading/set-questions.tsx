"use client";

import { useState } from "react";

const LETTERS = ["A", "B", "C", "D"];

export interface SetQuestion {
  q: string;
  options: string[];
  correctIndex: number;
  why?: string;
}

/**
 * Nhóm câu hỏi của một bài đọc. Chế độ luyện (`reveal`): bấm chọn là chốt và hiện lời giải.
 * Chế độ thi: đổi đáp án thoải mái, không hiện đúng sai. Phím 1-4 không dùng ở đây vì có nhiều câu một lúc.
 */
export function SetQuestions({ questions, picked, onPick, reveal, numberFrom = 1 }: { questions: SetQuestion[]; picked: (number | undefined)[]; onPick: (qi: number, oi: number) => void; reveal: boolean; numberFrom?: number }) {
  return (
    <ol className="space-y-4">
      {questions.map((s, qi) => {
        const a = picked[qi];
        const locked = reveal && a !== undefined;
        return (
          <li key={qi} className="card space-y-2">
            <p className="font-medium" lang="en">
              {numberFrom + qi}. {s.q}
            </p>
            <ul className="grid gap-2" role="list">
              {s.options.map((opt, oi) => {
                const state = locked ? (oi === s.correctIndex ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950" : oi === a ? "border-red-500 bg-red-50 dark:bg-red-950" : "opacity-60") : a === oi ? "border-brand-600 bg-brand-50 ring-2 ring-brand-500 dark:bg-slate-800" : "";
                return (
                  <li key={opt}>
                    <button
                      type="button"
                      disabled={locked}
                      aria-pressed={a === oi}
                      onClick={() => onPick(qi, oi)}
                      className={`flex min-h-11 w-full items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-left hover:border-brand-500 disabled:cursor-default dark:border-slate-700 dark:bg-slate-900 ${state}`}
                    >
                      <span className="font-semibold">({LETTERS[oi]})</span>
                      <span lang="en">{opt}</span>
                      {locked && oi === s.correctIndex && <span className="ml-auto" aria-label="đáp án đúng">✓</span>}
                      {locked && oi === a && oi !== s.correctIndex && <span className="ml-auto" aria-label="bạn chọn, sai">✗</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            {locked && s.why && (
              <p role="status" className={`rounded-lg px-3 py-2 text-sm ${a === s.correctIndex ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
                {a === s.correctIndex ? "Đúng. " : `Chưa đúng, đáp án (${LETTERS[s.correctIndex]}). `}
                {s.why}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Trạng thái chọn của một nhóm câu: mảng chỉ số phương án (undefined là chưa chọn). */
export function usePicks(n: number) {
  return useState<(number | undefined)[]>(() => new Array(n).fill(undefined));
}
