import { STATUS_LABELS, topicStatus, type TopicStat } from "@/lib/grammar/stats";
import type { IconName } from "@/lib/icons";
import { Icon } from "../icon";
import { Tag, type TagTone } from "../ui";

const TONES: Record<keyof typeof STATUS_LABELS, TagTone> = { new: "neutral", weak: "bad", learning: "warn", solid: "ok" };
const ICONS: Record<keyof typeof STATUS_LABELS, IconName> = { new: "circle", weak: "alert", learning: "half", solid: "check" };

/** Nhãn trạng thái chủ điểm: có biểu tượng và chữ, không chỉ dựa vào màu. */
export function StatusBadge({ stat }: { stat?: TopicStat }) {
  const s = topicStatus(stat);
  return (
    <Tag tone={TONES[s]}>
      <Icon name={ICONS[s]} className="size-3.5" />
      {STATUS_LABELS[s]}
      {stat && stat.recentCount > 0 && <span className="tabular-nums">· {Math.round(stat.recentAccuracy * 100)}%</span>}
    </Tag>
  );
}
