"use client";

import { useState, type ReactNode } from "react";
import { choiceClass, gradedState } from "../ui";
import { Icon } from "../icon";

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
export function SetQuestions({ questions, picked, onPick, reveal, numberFrom = 1, after }: { questions: SetQuestion[]; picked: (number | undefined)[]; onPick: (qi: number, oi: number) => void; reveal: boolean; numberFrom?: number; /** Hiện dưới lời giải khi luyện. */ after?: (qi: number, correct: boolean) => ReactNode }) {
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
                const state = locked ? gradedState(oi, s.correctIndex, a) : a === oi ? "selected" : "idle";
                return (
                  <li key={opt}>
                    <button
                      type="button"
                      disabled={locked}
                      aria-pressed={a === oi}
                      onClick={() => onPick(qi, oi)}
                      className={choiceClass(state)}
                    >
                      <span className="font-semibold">({LETTERS[oi]})</span>
                      <span lang="en">{opt}</span>
                      {locked && oi === s.correctIndex && <Icon name="check" label="đáp án đúng" className="ml-auto size-5 text-emerald-700 dark:text-emerald-300" />}
                      {locked && oi === a && oi !== s.correctIndex && <Icon name="x" label="bạn chọn, sai" className="ml-auto size-5 text-red-700 dark:text-red-300" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {locked && s.why && (
              <p role="status" className={`rounded-lg px-3 py-2 ${a === s.correctIndex ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
                {a === s.correctIndex ? "Đúng. " : `Chưa đúng, đáp án (${LETTERS[s.correctIndex]}). `}
                {s.why}
              </p>
            )}
            {locked && after?.(qi, a === s.correctIndex)}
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
