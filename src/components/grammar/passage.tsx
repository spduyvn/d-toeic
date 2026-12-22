import type { Part6Item } from "@/lib/content/schema";

/** Đoạn Part 6: chỗ đã trả lời hiện đáp án đúng, chỗ đang hỏi được tô nổi. */
export function Passage({ p, current, filled }: { p: Part6Item; current?: number; filled: Map<number, boolean> }) {
  const parts = p.text.split(/(\[\d+\])/g);
  return (
    <div className="card">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{p.kind} · {p.title}</p>
      <p lang="en" className="whitespace-pre-line leading-relaxed">
        {parts.map((part, i) => {
          const m = /^\[(\d+)\]$/.exec(part);
          if (!m) return <span key={i}>{part}</span>;
          const n = Number(m[1]);
          const b = p.blanks[n - 1];
          if (filled.has(n)) {
            const ok = filled.get(n);
            return (
              <mark key={i} className={`rounded px-1 font-semibold ${ok ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100" : "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100"}`}>
                {b.options[b.answer]} <span className="sr-only">{ok ? "(bạn làm đúng)" : "(bạn làm sai)"}</span>
              </mark>
            );
          }
          return (
            <span key={i} className={`rounded px-1 font-mono ${n === current ? "bg-brand-100 font-bold text-brand-900 ring-2 ring-brand-500 dark:bg-slate-800 dark:text-brand-100" : "bg-slate-100 dark:bg-slate-800"}`}>
              [{n}] _____
            </span>
          );
        })}
      </p>
    </div>
  );
}
