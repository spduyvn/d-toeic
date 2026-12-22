import type { Part7Item } from "@/lib/content/schema";
import { FORMAT_LABELS } from "@/lib/reading/data";

/** Các bài đọc của một bộ Part 7. Chuỗi tin nhắn tách từng tin; các vị trí [1]-[4] được tô nổi. */
export function Passages({ item }: { item: Part7Item }) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {FORMAT_LABELS[item.format]} · {item.title}
      </p>
      {item.passages.map((p, i) => (
        <article key={i} className="card" aria-label={`Bài ${i + 1}: ${p.kind}`}>
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            {item.passages.length > 1 ? `Bài ${i + 1} · ` : ""}
            {p.kind}
          </p>
          {item.format === "chuoi" || p.kind === "Tin nhắn" ? <Chat text={p.text} /> : <Body text={p.text} />}
        </article>
      ))}
    </div>
  );
}

function Body({ text }: { text: string }) {
  const parts = text.split(/(\[[1-4]\])/g);
  return (
    <p lang="en" className="whitespace-pre-line leading-relaxed">
      {parts.map((s, i) =>
        /^\[[1-4]\]$/.test(s) ? (
          <span key={i} className="rounded bg-slate-100 px-1 font-mono text-sm font-semibold dark:bg-slate-800">{s}</span>
        ) : (
          <span key={i}>{s}</span>
        ),
      )}
    </p>
  );
}

/** Tin nhắn dạng "Tên [giờ]\nnội dung", các tin cách nhau một dòng trống. */
function Chat({ text }: { text: string }) {
  const msgs = text.split(/\n\s*\n/).map((m) => {
    const [head, ...rest] = m.split("\n");
    const at = /^(.*?) \[(.+)\]$/.exec(head);
    return at ? { who: at[1], time: at[2], body: rest.join("\n") } : { who: "", time: "", body: m };
  });
  const first = msgs[0]?.who;
  return (
    <ol className="space-y-2" lang="en">
      {msgs.map((m, i) => (
        <li key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.who === first ? "bg-slate-100 dark:bg-slate-800" : "ml-auto bg-brand-50 dark:bg-slate-700"}`}>
          {m.who && (
            <p className="text-xs font-semibold">
              {m.who} <span className="font-normal text-slate-500 dark:text-slate-400">{m.time}</span>
            </p>
          )}
          <p className="whitespace-pre-line">{m.body}</p>
        </li>
      ))}
    </ol>
  );
}
