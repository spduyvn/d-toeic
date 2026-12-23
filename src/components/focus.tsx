"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icon";
import { Loading, ProgressBar } from "./ui";

interface HeaderProps {
  title: string;
  /** Trang quay về khi bấm dấu X. */
  exit: string;
  value?: number;
  max?: number;
  progressLabel?: string;
  /** Góc phải: đồng hồ, hoặc số câu (mặc định hiện `value/max`). */
  right?: ReactNode;
  /** Có câu này thì bấm X phải xác nhận (bài mất khi thoát, hoặc đồng hồ vẫn chạy). */
  confirm?: string;
}

/** Thanh trên của màn học (điều hướng chính đã ẩn): nút thoát, tiến độ, số câu hoặc đồng hồ. */
export function FocusHeader({ title, exit, value, max, progressLabel = "Tiến độ", right, confirm }: HeaderProps) {
  const [asking, setAsking] = useState(false);
  const stayRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asking) stayRef.current?.focus();
  }, [asking]);
  const xClass = "-ml-2.5 grid size-11 shrink-0 place-items-center rounded-xl text-soft hover:bg-track hover:text-ink";
  const hasBar = value !== undefined && max !== undefined && max > 0;
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-4 bg-canvas/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:-mx-8 md:px-8">
      <div className="flex min-h-14 items-center gap-3">
        {confirm ? (
          <button type="button" className={xClass} aria-label="Thoát" title="Thoát" aria-expanded={asking} onClick={() => setAsking((a) => !a)}><Icon name="x" /></button>
        ) : (
          <Link href={exit} className={xClass} aria-label="Thoát" title="Thoát"><Icon name="x" /></Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold">{title}</h1>
          {hasBar && <ProgressBar className="mt-1.5" label={progressLabel} value={value} max={max} />}
        </div>
        {right ?? (hasBar && <span className="shrink-0 text-sm tabular-nums text-muted" aria-hidden>{Math.min(value, max)}/{max}</span>)}
      </div>
      {asking && confirm && (
        <div role="alertdialog" aria-label="Xác nhận thoát" className="mb-3 rounded-2xl border border-line bg-surface p-4 shadow-lg" onKeyDown={(e) => e.key === "Escape" && setAsking(false)}>
          <p>{confirm}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button ref={stayRef} type="button" className="btn-primary" onClick={() => setAsking(false)}>Làm tiếp</button>
            <Link href={exit} className="btn-ghost">Thoát</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/**
 * Thanh nút chính của màn học: dính đáy màn hình ở điện thoại, dính đáy khung ở màn rộng.
 * `<main>` của màn học chừa sẵn khoảng trống bên dưới cho thanh này.
 */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:sticky md:inset-x-auto md:border-t-0 md:px-0">
      <div className="flex items-center gap-3">{children}</div>
    </div>
  );
}

/** Mỗi câu hoặc thẻ mới bắt đầu từ đầu trang (câu trước có thể đã cuộn xuống phần lời giải). Đổi `key` hoặc `dep` là câu mới. */
export function useScrollTop(dep?: unknown) {
  // Phải có ngoặc nhọn: Chrome mới cho scrollTo trả về Promise, trả nó ra khỏi useEffect là React báo lỗi.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [dep]);
}

/** Nhãn phím tắt trong nút, chỉ hiện ở màn rộng (điện thoại không có bàn phím). */
export function KeyHint({ children }: { children: ReactNode }) {
  return <kbd className="text-xs opacity-70 max-md:hidden">{children}</kbd>;
}

function Ring({ pct }: { pct: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const tone = pct >= 80 ? "stroke-emerald-500" : pct >= 50 ? "stroke-amber-500" : "stroke-red-500";
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-track" />
        {pct > 0 && <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} className={tone} />}
      </svg>
      <span className="absolute inset-0 grid place-items-center text-2xl font-bold tabular-nums">{pct}%</span>
    </div>
  );
}

/** Màn cuối lượt: vòng tỉ lệ đúng, lời nhận xét, phần chi tiết riêng của từng màn (`children`) và nút đi tiếp. */
export function SessionSummary({ title, right, total, unit = "câu", extra, actions, children }: { title?: string; right: number; total: number; unit?: string; extra?: ReactNode; actions: ReactNode; children?: ReactNode }) {
  const pct = total ? Math.round((right / total) * 100) : 0;
  const ref = useRef<HTMLHeadingElement>(null);
  // Đưa tiêu điểm về tiêu đề, không phải nút: người đang bấm Enter liên tục sẽ không lỡ tay sang lượt mới.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  return (
    <>
      <div className="card space-y-5">
        <div className="flex items-center gap-5" role="status">
          <Ring pct={pct} />
          <div className="min-w-0">
            <h2 ref={ref} tabIndex={-1} className="text-xl font-bold outline-none!">{title ?? (pct === 100 ? "Không sai câu nào!" : pct >= 80 ? "Làm tốt lắm!" : pct >= 50 ? "Khá ổn, ôn thêm chút nữa" : "Phần này cần ôn thêm")}</h2>
            <p className="mt-1 text-soft">Đúng {right}/{total} {unit}</p>
            {extra && <p className="mt-0.5 text-sm text-muted">{extra}</p>}
          </div>
        </div>
        {children}
      </div>
      <ActionBar>{actions}</ActionBar>
    </>
  );
}

/** Màn chờ khi đang lập lượt học: vẫn có nút thoát. */
export function FocusLoading({ title, exit }: { title: string; exit: string }) {
  return (
    <section>
      <FocusHeader title={title} exit={exit} />
      <Loading rows={2} />
    </section>
  );
}
