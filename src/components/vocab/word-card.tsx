"use client";

import type { Word } from "@/lib/content/schema";
import { pronunciationTips, splitStress } from "@/lib/pronunciation/ipa";
import { MASTERY_LABELS, masteryOf, type StoredCard } from "@/lib/srs/card";
import { topicOf } from "@/lib/vocab/data";
import { SpeakButton } from "./speak-button";

const POS_VI: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ", prep: "giới từ", conj: "liên từ", pron: "đại từ", phr: "cụm từ" };

export function MasteryBadge({ card }: { card?: StoredCard }) {
  const m = masteryOf(card);
  const cls = {
    new: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    learning: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
    known: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
    mastered: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  }[m];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{MASTERY_LABELS[m]}</span>;
}

export function Ipa({ ipa }: { ipa: string }) {
  const { before, stressed, after } = splitStress(ipa);
  return (
    <span className="font-mono text-slate-600 dark:text-slate-300" aria-label={`phiên âm ${ipa}`}>
      /{before}
      {before || after ? <strong className="text-brand-700 underline decoration-2 underline-offset-4 dark:text-brand-100">{stressed}</strong> : stressed}
      {after}/
    </span>
  );
}

function Row({ label, items }: { label: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
      <span className="w-24 shrink-0 text-slate-500 dark:text-slate-400">{label}</span>
      {items.map((t) => (
        <span key={t} className="inline-flex items-center gap-1">
          {t}
          <SpeakButton text={t.replace(/ \(.+\)$/, "")} className="h-7 min-w-7 text-xs" />
        </span>
      ))}
    </div>
  );
}

/** Thẻ từ đầy đủ: phát âm, nghĩa, ví dụ, họ từ, đồng/trái nghĩa, cụm đi kèm, cảnh báo dễ nhầm, mẹo phát âm. */
export function WordCard({ word, card, compact = false }: { word: Word; card?: StoredCard; compact?: boolean }) {
  const t = topicOf(word.topic);
  const tips = pronunciationTips(word.word, word.ipa);
  return (
    <article className="card space-y-3" aria-label={`Thẻ từ ${word.word}`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-2xl font-bold" lang="en">{word.word}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            {word.ipa && <Ipa ipa={word.ipa} />}
            <span className="text-slate-500 dark:text-slate-400">{POS_VI[word.pos] ?? word.pos}</span>
          </p>
        </div>
        <div className="flex items-center gap-1">
          <SpeakButton text={word.word} />
          <SpeakButton text={word.word} slow />
        </div>
      </header>
      <p className="text-lg">{word.vi}</p>
      {word.confusable && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <span aria-hidden>⚠️ </span>
          <strong>Dễ nhầm:</strong> {word.confusable}
        </p>
      )}
      <div className="space-y-1.5">
        {[word.example, word.example2].filter((x): x is string => !!x).map((ex) => (
          <p key={ex} className="flex items-start gap-2 text-sm" lang="en">
            <span className="flex-1 italic">{ex}</span>
            <SpeakButton text={ex} className="h-7 min-w-7 text-xs" />
          </p>
        ))}
      </div>
      {!compact && (
        <>
          <div className="space-y-1">
            <Row label="Họ từ" items={word.family?.map((f) => `${f.form} (${f.pos})`)} />
            <Row label="Đồng nghĩa" items={word.syn} />
            <Row label="Trái nghĩa" items={word.ant} />
            <Row label="Cụm đi kèm" items={word.coll} />
          </div>
          {word.mnemonic && <p className="text-sm"><strong>Mẹo nhớ:</strong> {word.mnemonic}</p>}
          {tips.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">Mẹo phát âm</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                {tips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </details>
          )}
        </>
      )}
      <footer className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <MasteryBadge card={card} />
        <span>Chặng {word.stage}</span>
        {t && <span>· {t.group.name} › {t.topic.name}</span>}
        {card && card.right + card.wrong > 0 && <span>· đúng {card.right}/{card.right + card.wrong}</span>}
      </footer>
    </article>
  );
}
