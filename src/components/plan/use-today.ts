"use client";

import { useMemo } from "react";
import { MODE_OF } from "@/components/listening/listening-home";
import { useMistakes } from "@/components/mistakes/use-mistakes";
import { useWordPool } from "@/components/vocab/use-word-pool";
import { TOPICS } from "@/lib/grammar/data";
import { nextTopic, topicStats } from "@/lib/grammar/stats";
import { nextListening, PART_LABELS, partStats } from "@/lib/listening/stats";
import { mistakePlan, reviewMinutes } from "@/lib/mistakes/schedule";
import { examPlan, newWordLimit } from "@/lib/plan/exam-date";
import type { Step } from "@/lib/plan/flow";
import { dailyTasks, DONE_ANSWERS, SKILL_OF_SOURCE } from "@/lib/plan/progress";
import { SKILL_NAMES, type Skill } from "@/lib/skills";
import { planDay } from "@/lib/srs/plan";
import { useSettings } from "../settings-provider";
import { useProgress } from "./use-progress";

/** Các việc của hôm nay theo thứ tự nên làm, dùng cho trang Hôm nay và mạch "Học hôm nay". `null` khi đang tải. */
export function useToday() {
  const { settings } = useSettings();
  const p = useProgress();
  const pool = useWordPool();
  const mistakes = useMistakes();

  const view = useMemo(() => {
    if (!p || !mistakes || !pool.ready) return null;
    // Câu sai đến hạn lấy trước một phần giờ, còn lại mới chia cho bốn kỹ năng
    const fix = mistakePlan(mistakes, p.now);
    const fixMinutes = reviewMinutes(fix.today);
    // Trừ cả phần đã ôn, để ôn xong sổ lỗi thì danh sách việc không dài thêm
    const budget = Math.max(5, settings.dailyMinutes - reviewMinutes([...fix.today, ...fix.reviewed]));
    const exam = examPlan(settings, pool.words, p.cards, p.now);
    const plan = planDay({ cards: p.cards, words: pool.words, now: p.now, newPerDay: newWordLimit(settings, pool.words, p.cards, p.now), stage: settings.stage });
    const tasks = dailyTasks({ minutes: budget, vocabReview: plan.review.length, vocabNew: plan.fresh.length, answers: p.answers, now: p.now });
    const lesson = nextTopic(TOPICS, topicStats(p.answers), settings.stage);
    const listen = nextListening(partStats(p.answers.filter((a) => a.source in MODE_OF)), settings.stage);
    const count = (s: Skill) => p.answers.filter((a) => a.day === p.today && SKILL_OF_SOURCE[a.source] === s).length;
    const detail: Record<Skill, { text: string; href: string }> = {
      vocab: plan.review.length + plan.fresh.length ? { text: [plan.review.length > 0 && `${plan.review.length} thẻ cần ôn`, plan.fresh.length > 0 && `${plan.fresh.length} từ mới`].filter(Boolean).join(", "), href: "/tu-vung/hoc/?che-do=on" } : { text: "Đã xong thẻ hôm nay", href: "/tu-vung/" },
      grammar: lesson
        ? { text: `${lesson.reason === "weak" ? "Ôn lại" : lesson.reason === "new" ? "Bài mới" : "Luyện lại"}: ${lesson.topic.title}`, href: `/ngu-phap/bai/?id=${lesson.topic.id}` }
        : { text: "Luyện 10 câu Part 5", href: "/ngu-phap/luyen/?che-do=part5" },
      listening: { text: `Một bài ${PART_LABELS[listen]}`, href: `/nghe/luyen/?che-do=${MODE_OF[listen]}` },
      reading: { text: "Một bài đọc Part 7", href: "/doc/luyen/?loai=don" },
    };
    const steps: Step[] = tasks.map((t) => {
      const n = t.skill === "vocab" || t.done ? 0 : count(t.skill);
      const text = detail[t.skill].text + (t.skill !== "vocab" && n > 0 ? ` · đã làm ${n}/${DONE_ANSWERS[t.skill]} câu` : "");
      return { id: t.skill, name: SKILL_NAMES[t.skill], text, href: detail[t.skill].href, minutes: t.minutes, done: t.done };
    });
    // Dòng sổ lỗi chỉ hiện khi hôm nay có câu phải ôn hoặc vừa ôn xong
    const fixDone = fix.today.length === 0;
    if (!fixDone || fix.reviewed.length > 0)
      steps.unshift({ id: "mistakes", name: "Sổ lỗi sai", text: fixDone ? `Đã ôn ${fix.reviewed.length} câu` : `${fix.today.length} câu đến hạn`, href: fixDone ? "/so-loi/" : "/so-loi/on/", minutes: fixMinutes, done: fixDone });
    return { steps, tasks, exam, mistakes: fix.today.length, listenHref: detail.listening.href };
  }, [p, mistakes, pool.words, pool.ready, settings]);

  return p && view ? { p, pool, ...view } : null;
}
