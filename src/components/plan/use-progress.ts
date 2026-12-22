"use client";

import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { dayKey, streak } from "@/lib/date";
import type { ExamResult } from "@/lib/exam/score";
import { TOPICS } from "@/lib/grammar/data";
import { topicStats, topicStatus } from "@/lib/grammar/stats";
import type { PlacementResult } from "@/lib/placement/adaptive";
import type { StageTestResult } from "@/lib/placement/stage-test";
import { badges, neglectedSkills, predictScore, readyForStageTest, stageGoals } from "@/lib/plan/progress";
import { masteryOf } from "@/lib/srs/card";
import { WORDS } from "@/lib/vocab/data";
import { useSettings } from "../settings-provider";

/** Gom dữ liệu người học và tính tiến độ cho trang Hôm nay và Tiến độ. `null` khi đang tải. */
export function useProgress() {
  const { settings, loaded } = useSettings();
  const data = useLive(async () => {
    const db = getDb();
    const [answers, cards, exams, tests, days] = await Promise.all([db.answers.toArray(), db.cards.toArray(), db.exams.where("status").equals("done").toArray(), db.tests.toArray(), db.activity.toArray()]);
    return { answers, cards, exams, tests, activityDays: days.map((d) => d.day) };
  });
  if (!data || !loaded) return null;
  const now = Date.now();
  const placements = data.tests.filter((t) => t.kind === "placement").sort((a, b) => b.at - a.at);
  const placement = placements[0] ? (placements[0].result as PlacementResult) : undefined;
  const stageTests = data.tests.filter((t) => t.kind === "stage").sort((a, b) => a.at - b.at);
  const stagesPassed = [...new Set(stageTests.filter((t) => (t.result as StageTestResult).passed).map((t) => t.stage))];
  const examScores = data.exams.filter((e) => e.result).map((e) => ({ at: e.startedAt, ...(e.result as ExamResult) }));
  const goals = stageGoals(settings.stage, { words: WORDS, cards: data.cards, topics: TOPICS, answers: data.answers });
  const prediction = predictScore({ answers: data.answers, exams: examScores, stage: settings.stage, placementScore: placement?.score, now });
  const days = new Set([...data.activityDays, ...data.answers.map((a) => a.day)]);
  const streakDays = streak(days, new Date(now));
  const knownWords = data.cards.filter((c) => {
    const m = masteryOf(c);
    return m === "known" || m === "mastered";
  }).length;
  const stats = topicStats(data.answers);
  const solidTopics = TOPICS.filter((t) => topicStatus(stats.get(t.id)) === "solid").length;
  return {
    ...data,
    now,
    today: dayKey(new Date(now)),
    placement,
    placementAt: placements[0]?.at,
    stageTests,
    stagesPassed,
    examScores,
    goals,
    ready: readyForStageTest(goals),
    prediction,
    neglect: neglectedSkills(data.answers, now),
    streak: streakDays,
    knownWords,
    badges: badges({ streak: streakDays, knownWords, placementDone: !!placement, stagesPassed, examTotals: examScores.map((e) => e.total), solidTopics }),
  };
}

export type Progress = NonNullable<ReturnType<typeof useProgress>>;
