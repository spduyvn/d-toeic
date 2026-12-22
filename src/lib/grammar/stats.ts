/**
 * Thống kê theo chủ điểm ngữ pháp, tính từ nhật ký câu trả lời (bảng answers). Nhãn chủ điểm
 * được tra theo mã mục lúc tính, nên sửa nhãn trong nội dung sẽ áp dụng cho cả câu đã làm.
 */
import type { GrammarTopic } from "@/lib/content/schema";
import { topicsOfItem } from "./data";

export interface AnswerLike {
  itemId: string;
  correct: boolean;
  at: number;
}

export interface TopicStat {
  attempts: number;
  correct: number;
  /** Tỉ lệ đúng của tối đa RECENT câu gần nhất. */
  recentAccuracy: number;
  recentCount: number;
  lastAt: number;
}

export const RECENT = 10;

export type TopicStatus = "new" | "weak" | "learning" | "solid";

export const STATUS_LABELS: Record<TopicStatus, string> = { new: "Chưa học", weak: "Cần ôn", learning: "Đang luyện", solid: "Vững" };

/** Gom câu trả lời (mọi nguồn) theo chủ điểm. Câu không gắn chủ điểm thì bỏ qua. */
export function topicStats(answers: readonly AnswerLike[]): Map<string, TopicStat> {
  const sorted = [...answers].sort((a, b) => a.at - b.at);
  const recent = new Map<string, boolean[]>();
  const out = new Map<string, TopicStat>();
  for (const a of sorted)
    for (const t of topicsOfItem(a.itemId)) {
      const s = out.get(t) ?? { attempts: 0, correct: 0, recentAccuracy: 0, recentCount: 0, lastAt: 0 };
      s.attempts += 1;
      if (a.correct) s.correct += 1;
      s.lastAt = Math.max(s.lastAt, a.at);
      out.set(t, s);
      const r = recent.get(t) ?? [];
      r.push(a.correct);
      if (r.length > RECENT) r.shift();
      recent.set(t, r);
    }
  for (const [t, s] of out) {
    const r = recent.get(t)!;
    s.recentCount = r.length;
    s.recentAccuracy = r.filter(Boolean).length / r.length;
  }
  return out;
}

/** Cần ôn: đã làm ít nhất 3 câu và đúng dưới 60% trong các câu gần nhất. */
export const isWeak = (s?: TopicStat) => !!s && s.recentCount >= 3 && s.recentAccuracy < 0.6;

export function topicStatus(s?: TopicStat): TopicStatus {
  if (!s || s.attempts === 0) return "new";
  if (isWeak(s)) return "weak";
  if (s.recentCount >= 8 && s.recentAccuracy >= 0.85) return "solid";
  return "learning";
}

/** Chủ điểm cần ôn, yếu nhất trước. */
export function weakTopics(stats: Map<string, TopicStat>): string[] {
  return [...stats]
    .filter(([, s]) => isWeak(s))
    .sort((a, b) => a[1].recentAccuracy - b[1].recentAccuracy || b[1].attempts - a[1].attempts)
    .map(([t]) => t);
}

/**
 * Bài nên học tiếp: chủ điểm yếu nhất nếu có; nếu không, chủ điểm chưa học đầu tiên của chặng
 * hiện tại hoặc thấp hơn; nếu không còn, chủ điểm đang luyện lâu chưa đụng tới nhất.
 */
export function nextTopic(topics: readonly GrammarTopic[], stats: Map<string, TopicStat>, stage: number): { topic: GrammarTopic; reason: "weak" | "new" | "practice" } | null {
  const weak = weakTopics(stats)[0];
  const w = weak ? topics.find((t) => t.id === weak) : undefined;
  if (w) return { topic: w, reason: "weak" };
  const fresh = topics.find((t) => t.stage <= stage && !stats.get(t.id)) ?? topics.find((t) => !stats.get(t.id));
  if (fresh) return { topic: fresh, reason: "new" };
  const learning = topics.filter((t) => topicStatus(stats.get(t.id)) === "learning").sort((a, b) => stats.get(a.id)!.lastAt - stats.get(b.id)!.lastAt)[0];
  return learning ? { topic: learning, reason: "practice" } : null;
}

/** Số lần đã trả lời mỗi mục, và tập mục mà lần trả lời gần nhất là sai. */
export function itemHistory(answers: readonly AnswerLike[]): { seen: Map<string, number>; missed: Set<string> } {
  const seen = new Map<string, number>();
  const last = new Map<string, AnswerLike>();
  for (const a of answers) {
    seen.set(a.itemId, (seen.get(a.itemId) ?? 0) + 1);
    const prev = last.get(a.itemId);
    if (!prev || prev.at <= a.at) last.set(a.itemId, a);
  }
  return { seen, missed: new Set([...last].filter(([, a]) => !a.correct).map(([id]) => id)) };
}
