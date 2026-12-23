import type { ReactNode } from "react";
import type { IconName } from "@/lib/icons";
import type { Skill } from "@/lib/placement/bank";
import { Icon } from "./icon";

const BAR_TONES = { brand: "bg-brand-600 dark:bg-brand-500", ok: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500" } as const;

/** Thanh tiến độ. Không có `label` thì chỉ là hình minh họa cho con số ghi bên cạnh (ẩn với trình đọc màn hình). */
export function ProgressBar({ value, max = 100, label, tone = "brand", className = "" }: { value: number; max?: number; label?: string; tone?: keyof typeof BAR_TONES; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const a11y = label ? { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": value } : { "aria-hidden": true };
  return (
    <span className={`block h-2 overflow-hidden rounded-full bg-track ${className}`} {...a11y}>
      <span className={`block h-full rounded-full transition-[width] duration-300 ${BAR_TONES[tone]}`} style={{ width: `${pct}%` }} />
    </span>
  );
}

/** Khung chờ: giữ chỗ cho nội dung sắp hiện, trình đọc màn hình nghe "Đang tải…". */
export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Đang tải…</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden className="h-24 animate-pulse rounded-2xl bg-track/60" />
      ))}
    </div>
  );
}

/** Trạng thái trống: nói vì sao chưa có gì và việc nên làm để có. */
export function EmptyState({ icon, children, action }: { icon: IconName; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-3 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-track text-muted">
        <Icon name={icon} className="size-6" />
      </span>
      <p className="max-w-prose text-soft text-balance">{children}</p>
      {action}
    </div>
  );
}

const TAG_TONES = {
  neutral: "bg-track text-soft",
  ok: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  warn: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  bad: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  info: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
} as const;
export type TagTone = keyof typeof TAG_TONES;

/** Nhãn nhỏ dạng viên thuốc. */
export function Tag({ tone = "neutral", children }: { tone?: TagTone; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TAG_TONES[tone]}`}>{children}</span>;
}

export const SKILL_TILE: Record<Skill, string> = {
  vocab: "bg-vocab/12 text-vocab",
  grammar: "bg-grammar/12 text-grammar",
  listening: "bg-listening/12 text-listening",
  reading: "bg-reading/12 text-reading",
};

/** Ô icon mang màu nhận diện của kỹ năng; `done` đổi sang dấu hoàn thành. */
export function SkillIcon({ skill, done = false }: { skill: Skill; done?: boolean }) {
  return (
    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${done ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : SKILL_TILE[skill]}`}>
      <Icon name={done ? "check" : skill} className="size-6" />
    </span>
  );
}

export type ChoiceState = "idle" | "selected" | "correct" | "wrong" | "dimmed";
/** Màu viền/nền loại trừ nhau theo trạng thái: hai lớp cùng thuộc tính sẽ đè nhau theo thứ tự trong CSS chứ không theo thứ tự viết. */
const CHOICE: Record<ChoiceState, string> = {
  idle: "border-edge bg-surface hover:border-brand-500",
  selected: "border-brand-600 bg-brand-50 ring-2 ring-brand-500 dark:border-brand-500 dark:bg-brand-900/40",
  correct: "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950",
  wrong: "border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950",
  dimmed: "border-line bg-surface text-muted",
};

/** Trạng thái một phương án sau khi chấm. */
export const gradedState = (i: number, correctIndex: number, picked: number | null | undefined): ChoiceState =>
  i === correctIndex ? "correct" : i === picked ? "wrong" : "dimmed";

/** Lớp của nút phương án trắc nghiệm, dùng chung cho mọi màn làm bài. */
export const choiceClass = (state: ChoiceState) =>
  `flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left transition-colors disabled:cursor-default ${CHOICE[state]}`;
