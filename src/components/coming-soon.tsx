import { NAV } from "@/lib/nav";

/** Trang tạm cho phần chưa làm: nói rõ phần này đến ở mốc nào. */
export function ComingSoon({ href }: { href: string }) {
  const item = NAV.find((n) => n.href === href);
  if (!item) return null;
  return (
    <section aria-labelledby="tieu-de">
      <h1 id="tieu-de" className="flex items-center gap-2 text-2xl font-bold">
        <span aria-hidden>{item.icon}</span>
        {item.label}
      </h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">{item.blurb}</p>
      <div className="card mt-5 text-sm text-slate-600 dark:text-slate-300">
        Phần này sẽ có ở <strong>mốc {item.milestone}</strong> của lộ trình xây dựng.
      </div>
    </section>
  );
}
