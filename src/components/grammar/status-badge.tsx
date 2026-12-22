import { STATUS_LABELS, topicStatus, type TopicStat } from "@/lib/grammar/stats";

const STYLES = {
  new: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  weak: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  learning: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  solid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
} as const;
const ICONS = { new: "○", weak: "!", learning: "◐", solid: "●" } as const;

/** Nhãn trạng thái chủ điểm: có biểu tượng và chữ, không chỉ dựa vào màu. */
export function StatusBadge({ stat }: { stat?: TopicStat }) {
  const s = topicStatus(stat);
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[s]}`}>
      <span aria-hidden>{ICONS[s]}</span>
      {STATUS_LABELS[s]}
      {stat && stat.recentCount > 0 && <span className="tabular-nums opacity-80">· {Math.round(stat.recentAccuracy * 100)}%</span>}
    </span>
  );
}
