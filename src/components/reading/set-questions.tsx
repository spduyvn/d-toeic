"use client";

import { useState, type ReactNode } from "react";
import { ChoiceOption, QuestionHead } from "../english/english-text";
import { gradedState } from "../ui";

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
export function SetQuestions({ questions, picked, onPick, reveal, numberFrom = 1, vi, after }: { /** Tra bản dịch: truyền vào thì câu hỏi có dịch, nghe, tra từ (không truyền khi đang thi). */ vi?: (text: string) => string | undefined; questions: SetQuestion[]; picked: (number | undefined)[]; onPick: (qi: number, oi: number) => void; reveal: boolean; numberFrom?: number; /** Hiện dưới lời giải khi luyện. */ after?: (qi: number, correct: boolean) => ReactNode }) {
  return (
    <ol className="space-y-4">
      {questions.map((s, qi) => {
        const a = picked[qi];
        const locked = reveal && a !== undefined;
        const list = (show: boolean) => (
          <ul className="grid gap-2" role="list">
            {s.options.map((opt, oi) => (
              <li key={opt}>
                <ChoiceOption
                  text={opt}
                  lang="en"
                  vi={show ? vi?.(opt) : undefined}
                  mark={<span className="font-semibold">({LETTERS[oi]})</span>}
                  state={locked ? gradedState(oi, s.correctIndex, a) : a === oi ? "selected" : "idle"}
                  answered={locked}
                  chosen={a === oi}
                  onPick={() => onPick(qi, oi)}
                  tap={!!vi}
                />
              </li>
            ))}
          </ul>
        );
        return (
          <li key={qi} className="card space-y-2">
            {vi ? <QuestionHead n={numberFrom + qi} q={s.q} options={s.options} vi={vi}>{(show) => list(show)}</QuestionHead> : (
              <>
                <p className="font-medium" lang="en">
                  {numberFrom + qi}. {s.q}
                </p>
                {list(false)}
              </>
            )}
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
