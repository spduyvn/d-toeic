"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NAV, isActive, isFocusPage, type NavItem } from "@/lib/nav";
import { Icon } from "./icon";
import { OfflineBadge, UpdateBanner } from "./pwa-provider";

const LEARN = NAV.filter((n) => n.mobile);
const MORE = NAV.filter((n) => !n.mobile);

function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`flex min-h-11 items-center gap-2.5 text-lg font-bold ${className}`}>
      <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-600 text-base text-white">D</span>
      d-toeic
    </Link>
  );
}

function SideLinks({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <ul className="space-y-1">
      {items.map((n) => {
        const active = isActive(pathname, n.href);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                active ? "bg-brand-50 font-semibold text-brand-700 dark:bg-brand-900/50 dark:text-brand-100" : "font-medium text-soft hover:bg-track hover:text-ink"
              }`}
            >
              <Icon name={n.icon} />
              {n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  // Màn học: chỉ còn nội dung. Thông báo bản mới cũng ẩn vì cập nhật sẽ tải lại trang giữa lượt làm bài.
  if (isFocusPage(pathname)) {
    return (
      <main id="noi-dung" className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-32 has-[.page-wide]:max-w-6xl md:px-8 md:pb-8">
        {children}
      </main>
    );
  }
  return (
    <div className="min-h-dvh md:flex">
      <a href="#noi-dung" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Bỏ qua tới nội dung
      </a>

      {/* Thanh bên ở màn hình rộng: đứng yên khi cuộn, trạng thái offline ở cuối. */}
      <nav aria-label="Điều hướng chính" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-surface p-4 md:flex print:!hidden">
        <Logo className="px-2" />
        <SideLinks items={LEARN} pathname={pathname} />
        <div className="border-t border-line pt-4">
          <SideLinks items={MORE} pathname={pathname} />
        </div>
        <div className="mt-auto px-2">
          <OfflineBadge />
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-line bg-canvas/90 pl-4 pr-2 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden print:hidden">
          <Logo />
          <div className="flex items-center">
            <OfflineBadge compact />
            {/* Trang phụ trên màn hình hẹp */}
            {MORE.filter((n) => n.header !== false).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-label={n.label}
                title={n.label}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}
                className="my-1 grid size-11 place-items-center rounded-xl text-soft hover:bg-track aria-[current=page]:bg-brand-50 aria-[current=page]:text-brand-700 dark:aria-[current=page]:bg-brand-900/50 dark:aria-[current=page]:text-brand-100"
              >
                <Icon name={n.icon} className="size-5.5" />
              </Link>
            ))}
          </div>
        </header>

        <main id="noi-dung" className="mx-auto w-full max-w-3xl flex-1 px-4 has-[.page-wide]:max-w-6xl pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      {/* Thanh dưới ở màn hình hẹp */}
      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden">
        <ul className="grid grid-cols-5">
          {LEARN.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 whitespace-nowrap text-xs ${active ? "font-semibold text-brand-700 dark:text-brand-100" : "text-muted"}`}
                >
                  <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? "bg-brand-100 dark:bg-brand-900" : ""}`}>
                    <Icon name={n.icon} />
                  </span>
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <UpdateBanner />
    </div>
  );
}
