"use client";

import { practiceAnswers } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { itemHistory, topicStats } from "@/lib/grammar/stats";

/** Câu trả lời ngữ pháp và Part 5/6 cùng thống kê theo chủ điểm; `undefined` khi đang tải. */
export function useGrammarStats() {
  const answers = useLive(() => practiceAnswers(getDb()));
  if (!answers) return undefined;
  return { answers, stats: topicStats(answers), ...itemHistory(answers) };
}
