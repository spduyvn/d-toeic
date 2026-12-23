"use client";

import type { ReactNode } from "react";
import type { Part7Item } from "@/lib/content/schema";
import { FORMAT_LABELS } from "@/lib/reading/data";
import { chatMessages, isChat } from "@/lib/translate/segments";
import { useShowVi, useTranslations } from "../english/english-text";
import { PassageText, PassageTools } from "../english/passage-text";

const Mark = ({ n }: { n: number }) => <span className="rounded bg-track px-1 font-mono text-sm font-semibold">[{n}]</span>;
const slot = (n: number) => <Mark n={n} />;

/**
 * Các bài đọc của một bộ Part 7. Chuỗi tin nhắn tách từng tin; các vị trí [1]-[4] được tô nổi.
 * `tools`: có dịch, nghe, tra từ (tắt trong lúc thi).
 */
export function Passages({ item, tools = false }: { item: Part7Item; tools?: boolean }) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {FORMAT_LABELS[item.format]} · {item.title}
      </p>
      {item.passages.map((p, i) => (
        <article key={i} className="card" aria-label={`Bài ${i + 1}: ${p.kind}`}>
          <p className="mb-2 text-xs font-medium text-muted">
            {item.passages.length > 1 ? `Bài ${i + 1} · ` : ""}
            {p.kind}
          </p>
          {tools ? <Tapped text={p.text} chat={isChat(item, p)} /> : isChat(item, p) ? <Chat text={p.text} body={(b) => <p className="whitespace-pre-line">{b}</p>} /> : <Body text={p.text} />}
        </article>
      ))}
    </div>
  );
}

function Tapped({ text, chat }: { text: string; chat: boolean }) {
  const vi = useTranslations("reading");
  const { shown, toggle, allowed } = useShowVi();
  const body = (t: string) => <PassageText text={t} part={7} vi={vi} showVi={shown} slot={slot} />;
  const speech = (chat ? chatMessages(text).map((m) => m.body).join("\n") : text).replace(/\[\d\]/g, "");
  return (
    <>
      <PassageTools speech={speech} showVi={shown} onToggle={allowed ? toggle : undefined} />
      {chat ? <Chat text={text} body={body} /> : body(text)}
    </>
  );
}

function Body({ text }: { text: string }) {
  return (
    <p lang="en" className="whitespace-pre-line leading-relaxed">
      {text.split(/(\[[1-4]\])/g).map((s, i) => (/^\[[1-4]\]$/.test(s) ? <Mark key={i} n={Number(s[1])} /> : <span key={i}>{s}</span>))}
    </p>
  );
}

function Chat({ text, body }: { text: string; body: (text: string) => ReactNode }) {
  const msgs = chatMessages(text);
  const first = msgs[0]?.who;
  return (
    <ol className="space-y-2" lang="en">
      {msgs.map((m, i) => (
        <li key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.who === first ? "bg-track" : "ml-auto bg-brand-50 dark:bg-brand-900/50"}`}>
          {m.who && (
            <p className="text-xs font-semibold">
              {m.who} <span className="font-normal text-muted">{m.time}</span>
            </p>
          )}
          {body(m.body)}
        </li>
      ))}
    </ol>
  );
}
