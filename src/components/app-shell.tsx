"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NAV, isActive } from "@/lib/nav";
import { OfflineBadge, UpdateBanner } from "./pwa-provider";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const secondary = NAV.filter((n) => !n.mobile);
  return (
    <div className="min-h-dvh md:flex">
      <a href="#noi-dung" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 dark:focus:bg-slate-900">
        Bỏ qua tới nội dung
      </a>

      {/* Thanh bên ở màn hình rộng */}
      <nav aria-label="Điều hướng chính" className="hidden w-60 shrink-0 border-r print:!hidden border-slate-200 p-4 md:block dark:border-slate-800">
        <Link href="/" className="mb-6 flex items-center gap-2 px-2 text-lg font-bold">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">D</span>
          d-toeic
        </Link>
        <ul className="space-y-1">
          {NAV.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${
                    active ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-100" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <span aria-hidden>{n.icon}</span>
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex print:hidden items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
          <Link href="/" className="flex items-center gap-2 font-bold md:hidden">
            <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-brand-600 text-sm text-white">D</span>
            d-toeic
          </Link>
          <span className="hidden md:block" />
          <div className="flex items-center gap-1">
            <OfflineBadge />
            {/* Trang phụ trên màn hình hẹp */}
            {secondary.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-label={n.label}
                title={n.label}
                aria-current={isActive(pathname, n.href) ? "page" : undefined}
                className="grid h-11 w-11 place-items-center rounded-xl text-lg hover:bg-slate-100 aria-[current=page]:bg-brand-50 md:hidden dark:hover:bg-slate-800 dark:aria-[current=page]:bg-brand-900/40"
              >
                <span aria-hidden>{n.icon}</span>
              </Link>
            ))}
          </div>
        </header>

        <main id="noi-dung" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 md:pb-10">
          {children}
        </main>
      </div>

      {/* Thanh dưới ở màn hình hẹp */}
      <nav aria-label="Điều hướng nhanh" className="fixed inset-x-0 bottom-0 z-40 border-t print:hidden border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <ul className="grid grid-cols-5">
          {NAV.filter((n) => n.mobile).map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                    active ? "text-brand-700 dark:text-brand-100" : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span aria-hidden className="text-lg leading-none">{n.icon}</span>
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
