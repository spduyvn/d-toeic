import Link from "next/link";
import type { ReactNode } from "react";
import type { IconName } from "@/lib/icons";
import type { Skill } from "@/lib/placement/bank";
import { Icon } from "./icon";
import { ProgressBar, SKILL_TILE } from "./ui";

/** Khung các trang chính: tiêu đề, một cột ở màn hẹp; từ 1280px có cột phụ bên phải (`aside`), ở màn hẹp cột phụ xuống dưới. */
export function PageLayout({ title, intro, aside, children }: { title: string; intro: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby="tieu-de" className="page-wide">
      <header className="mb-5">
        <h1 id="tieu-de" className="text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-prose text-soft">{intro}</p>
      </header>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">{children}</div>
        {aside && <div className="min-w-0 space-y-4">{aside}</div>}
      </div>
    </section>
  );
}

/** Việc chính: liên kết, hoặc nút khi phải làm gì đó trước rồi mới sang trang (tạo đề thi). */
type HeroAction = { href: string; label: string } | { onClick: () => void; label: string; disabled?: boolean };

/** Thẻ nổi bật: mỗi trang chính có đúng một thẻ, chứa việc nên bấm trước. */
export function HeroCard({ eyebrow, title, text, action, secondary }: { eyebrow: string; title: string; text?: ReactNode; action: HeroAction; secondary?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl bg-brand-600 p-5 text-white dark:bg-brand-700 [&_:focus-visible]:outline-white">
      <p className="text-sm font-medium text-brand-100">{eyebrow}</p>
      <h2 className="mt-1 text-xl font-bold text-balance sm:text-2xl">{title}</h2>
      {text && <p className="mt-1.5 max-w-prose text-brand-50">{text}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {"href" in action ? (
          <Link href={action.href} className="btn-hero min-h-12 px-6 text-base max-sm:w-full">
            {action.label} <Icon name="arrowRight" />
          </Link>
        ) : (
          <button type="button" disabled={action.disabled} onClick={action.onClick} className="btn-hero min-h-12 px-6 text-base max-sm:w-full">
            {action.label} <Icon name="arrowRight" />
          </button>
        )}
        {secondary && (
          <Link href={secondary.href} className="inline-flex min-h-11 items-center text-sm font-medium text-white underline underline-offset-4 max-sm:mx-auto">
            {secondary.label}
          </Link>
        )}
      </div>
    </div>
  );
}

/** Thẻ hoặc dòng dẫn sang trang khác: icon màu kỹ năng, tiêu đề, mô tả, tiến độ tùy chọn. */
export function LinkCard({ href, icon, skill, title, children, progress, meta }: { href: string; icon: IconName; skill: Skill; title: string; children?: ReactNode; progress?: { value: number; max: number }; meta?: ReactNode }) {
  return (
    <Link href={href} className="card group flex h-full items-start gap-3 transition-colors hover:border-brand-500">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${SKILL_TILE[skill]}`}>
        <Icon name={icon} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col self-stretch">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold">{title}</span>
          <Icon name="chevronRight" className="size-4 text-muted transition-transform group-hover:translate-x-0.5" />
        </span>
        {children && <span className="mt-0.5 block text-sm text-soft">{children}</span>}
        {(progress || meta) && (
          <span className="mt-auto block pt-2 text-xs text-muted">
            {progress && <ProgressBar value={progress.value} max={progress.max} className="mb-1.5" />}
            {meta}
          </span>
        )}
      </span>
    </Link>
  );
}

/** Tiêu đề một phần trong trang. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
      <h2 className="text-lg font-semibold">{children}</h2>
      {right && <span className="shrink-0 text-sm text-muted">{right}</span>}
    </div>
  );
}
