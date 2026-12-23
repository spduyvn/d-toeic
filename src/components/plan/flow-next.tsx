"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { nextStep, withFlow, type StepId } from "@/lib/plan/flow";
import { Icon } from "../icon";
import { useToday } from "./use-today";

export default function FlowNext({ current, onAgain }: { current: StepId; onAgain?: () => void }) {
  const today = useToday();
  const path = usePathname() ?? "/";
  const here = `${path.endsWith("/") ? path : `${path}/`}?${useSearchParams()?.toString() ?? ""}`;
  const main = "btn-primary min-h-12 min-w-0 flex-1";
  if (!today) return <button type="button" disabled className={main}>Đang xem việc kế tiếp…</button>;
  const next = nextStep(today.steps, current);
  if (!next) return <Link href="/" className={main}>Xong việc hôm nay <Icon name="check" /></Link>;
  const label = next.id === current ? `Làm thêm một lượt ${next.name}` : `Tiếp: ${next.name}`;
  const href = withFlow(next.href);
  return (
    <>
      <Link href="/" className="btn-ghost min-h-12">Nghỉ</Link>
      {href === here && onAgain ? (
        // Cùng đường dẫn thì liên kết không tải lại màn: gọi lượt mới của chính màn đó
        <button type="button" className={main} onClick={onAgain}>{label} <Icon name="arrowRight" /></button>
      ) : (
        <Link href={href} className={main}>{label} <Icon name="arrowRight" /></Link>
      )}
    </>
  );
}
