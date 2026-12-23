"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { blankId, getTopic, linkedItems, PART5, PART6 } from "@/lib/grammar/data";
import { Rich } from "./rich";
import { StatusBadge } from "./status-badge";
import { useGrammarStats } from "./use-grammar-stats";
import { useFlow } from "../plan/flow";
import { withFlow } from "@/lib/plan/flow";
import { EnglishLine, spoken, TapText, useTranslations } from "../english/english-text";
import { Icon } from "../icon";

/** Câu Part 5/6 thuộc chủ điểm mà lần gần nhất làm sai (chiều "đề → bài học" thấy được ngay trong bài). */
function missedOfTopic(topicId: string, missed: Set<string>) {
  const out: { id: string; text: string; answer: string; why: string; /** Câu tiếng Anh có bản dịch (Part 5). */ vi?: boolean }[] = [];
  for (const p of PART5) if (p.topics.includes(topicId) && missed.has(p.id)) out.push({ id: p.id, text: p.q, answer: p.options[p.answer], why: p.why, vi: true });
  for (const p of PART6)
    p.blanks.forEach((b, i) => {
      if (b.topics.includes(topicId) && missed.has(blankId(p.id, i + 1))) out.push({ id: blankId(p.id, i + 1), text: `${p.title} (Part 6), chỗ trống [${i + 1}]`, answer: b.options[b.answer], why: b.why });
    });
  return out;
}

export function LessonPage() {
  const id = useSearchParams()?.get("id") ?? "";
  const t = getTopic(id);
  const flow = useFlow();
  const data = useGrammarStats();
  const vi = useTranslations("grammar");
  const readingVi = useTranslations("reading");

  if (!t) {
    return (
      <section className="card space-y-3">
        <p>Không tìm thấy chủ điểm này.</p>
        <Link href="/ngu-phap/" className="btn-primary">Về trang Ngữ pháp</Link>
      </section>
    );
  }

  const linked = linkedItems(t.id);
  const blanks = linked.part6.reduce((n, p) => n + p.blanks.length, 0);
  const missed = data ? missedOfTopic(t.id, data.missed) : [];

  return (
    <article aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <nav className="text-sm text-muted">
          <Link href="/ngu-phap/" className="underline">Ngữ pháp</Link> › Chặng {t.stage}
        </nav>
        <h1 id="tieu-de" className="mt-1 text-2xl font-bold">{t.title}</h1>
        <p className="mt-1 text-soft">{t.summary}</p>
        <div className="mt-2"><StatusBadge stat={data?.stats.get(t.id)} /></div>
      </div>

      <div className="space-y-3 leading-relaxed">
        {t.explain.map((p, i) => <p key={i}><Rich text={p} /></p>)}
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Công thức</h2>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {t.patterns.map((p) => (
            <li key={p.form} className="px-4 py-2.5 sm:grid sm:grid-cols-2 sm:items-center sm:gap-4">
              <div>
                <p className="font-mono text-sm font-semibold" lang="en">{p.form}</p>
                <p className="text-sm text-soft">{p.use}</p>
              </div>
              <EnglishLine text={p.example} vi={vi(p.example)} />
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Ví dụ</h2>
        <ul className="space-y-2">
          {t.examples.map((e) => (
            <li key={e.en} className="card py-3">
              <EnglishLine text={e.en} />
              <p className="text-sm text-muted">{e.vi}</p>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Lỗi hay gặp trong TOEIC</h2>
        <ul className="space-y-2">
          {t.mistakes.map((m) => (
            <li key={m.wrong} className="card space-y-1 py-3 text-sm">
              <p><span className="font-semibold text-red-700 dark:text-red-300"><Icon name="x" className="inline size-4" /> Sai:</span> <span lang="en" className="line-through decoration-red-400">{m.wrong}</span></p>
              <EnglishLine text={m.right} vi={vi(m.right)} prefix={<span className="mr-1 font-semibold text-emerald-700 dark:text-emerald-300"><Icon name="check" className="inline size-4" /> Đúng:</span>} />
              <p className="text-soft">{m.why}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="card bg-brand-50 dark:bg-brand-900/30">
        <h2 className="mb-2 font-semibold">Mẹo làm Part 5/6</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {t.tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold">Luyện tập</h2>
        {flow.on && <p className="text-sm text-soft">Làm xong bài tập, app dẫn bạn sang việc kế tiếp của hôm nay.</p>}
        <div className="flex flex-wrap gap-2">
          <Link href={flow.on ? withFlow(`/ngu-phap/luyen/?che-do=bai-tap&id=${t.id}`) : `/ngu-phap/luyen/?che-do=bai-tap&id=${t.id}`} className="btn-primary">Làm bài tập ({t.exercises.length} câu)</Link>
          {linked.part5.length > 0 && <Link href={`/ngu-phap/luyen/?che-do=part5&id=${t.id}`} className="btn-ghost">Câu Part 5 của chủ điểm ({linked.part5.length})</Link>}
          {blanks > 0 && <Link href={`/ngu-phap/luyen/?che-do=part6&id=${t.id}`} className="btn-ghost">Đoạn Part 6 có chủ điểm này</Link>}
        </div>
        <p className="text-xs text-muted">Chủ điểm này có trong {linked.part5.length} câu Part 5 và {blanks} chỗ trống Part 6.</p>
      </div>

      {missed.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold">Câu bạn làm sai lần gần nhất</h2>
          <ul className="space-y-2">
            {missed.map((m) => (
              <li key={m.id} className="card py-3 text-sm">
                {m.vi ? <EnglishLine text={m.text} vi={readingVi(m.text)} speech={spoken(m.text, m.answer)} /> : <p>{m.text}</p>}
                <p className="mt-1"><span className="font-semibold">Đáp án:</span> <TapText text={m.answer} />. {m.why}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
