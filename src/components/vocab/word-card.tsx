"use client";

import type { ReactNode } from "react";
import type { Word } from "@/lib/content/schema";
import { pronunciationTips, splitStress } from "@/lib/pronunciation/ipa";
import { MASTERY_LABELS, masteryOf, type StoredCard } from "@/lib/srs/card";
import { topicOf } from "@/lib/vocab/data";
import { EnglishLine, LookupChip, useTranslations } from "../english/english-text";
import { SpeakButton } from "./speak-button";
import { Icon } from "../icon";
import { Tag } from "../ui";

export const POS_VI: Record<string, string> = { n: "danh từ", v: "động từ", adj: "tính từ", adv: "trạng từ", prep: "giới từ", conj: "liên từ", pron: "đại từ", phr: "cụm từ" };

export function MasteryBadge({ card }: { card?: StoredCard }) {
  const m = masteryOf(card);
  return <Tag tone={({ new: "neutral", learning: "warn", known: "info", mastered: "ok" } as const)[m]}>{MASTERY_LABELS[m]}</Tag>;
}

export function Ipa({ ipa }: { ipa: string }) {
  const { before, stressed, after } = splitStress(ipa);
  return (
    <span className="font-ipa text-soft" aria-label={`phiên âm ${ipa}`}>
      /{before}
      {before || after ? <strong className="text-brand-700 underline decoration-2 underline-offset-4 dark:text-brand-100">{stressed}</strong> : stressed}
      {after}/
    </span>
  );
}

function Row({ label, items }: { label: string; items?: { text: string; note?: string }[] }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
      <span className="w-24 shrink-0 text-muted">{label}</span>
      {items.map((t) => <LookupChip key={t.text} {...t} />)}
    </div>
  );
}

const chips = (list?: string[]) => list?.map((text) => ({ text }));

/** Phần họ từ, đồng nghĩa...: hiện luôn, hoặc thu gọn khi thẻ nằm trong phiên học (`brief`). */
function Extra({ brief, children }: { brief: boolean; children: ReactNode }) {
  if (!brief) return <div className="space-y-2">{children}</div>;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-1.5 font-medium">Từ liên quan và cụm đi kèm</summary>
      <div className="mt-2 space-y-2">{children}</div>
    </details>
  );
}

/** Thẻ từ đầy đủ: phát âm, nghĩa, ví dụ, họ từ, đồng/trái nghĩa, cụm đi kèm, cảnh báo dễ nhầm, mẹo phát âm. */
export function WordCard({ word, card, compact = false, brief = false, heading: Heading = "h3" }: { word: Word; card?: StoredCard; compact?: boolean; brief?: boolean; /** Cấp tiêu đề theo vị trí của thẻ trong trang. */ heading?: "h2" | "h3" }) {
  const t = topicOf(word.topic);
  const vi = useTranslations("vocab");
  const tips = pronunciationTips(word.word, word.ipa);
  const hasMore = [word.family, word.syn, word.ant, word.coll].some((x) => x?.length);
  return (
    <article className="card space-y-3" aria-label={`Thẻ từ ${word.word}`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Heading className="text-2xl font-bold" lang="en">{word.word}</Heading>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            {word.ipa && <Ipa ipa={word.ipa} />}
            <span className="text-muted">{POS_VI[word.pos] ?? word.pos}</span>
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
          <Icon name="warning" className="mr-1 inline size-4" />
          <strong>Dễ nhầm:</strong> {word.confusable}
        </p>
      )}
      <div className="space-y-1.5">
        {[word.example, word.example2].filter((x): x is string => !!x).map((ex) => (
          <EnglishLine key={ex} text={ex} vi={vi(ex)} />
        ))}
      </div>
      {!compact && (
        <>
          {hasMore && <Extra brief={brief}>
            <Row label="Họ từ" items={word.family?.map((f) => ({ text: f.form, note: `(${f.pos})` }))} />
            <Row label="Đồng nghĩa" items={chips(word.syn)} />
            <Row label="Trái nghĩa" items={chips(word.ant)} />
            {!!word.coll?.length && (
              <div className="text-sm">
                <p className="text-muted">Cụm đi kèm</p>
                {word.coll.map((c) => <EnglishLine key={c} text={c} vi={vi(c)} />)}
              </div>
            )}
          </Extra>}
          {word.mnemonic && <p className="text-sm"><strong>Mẹo nhớ:</strong> {word.mnemonic}</p>}
          {tips.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer py-1.5 font-medium">Mẹo phát âm</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-soft">
                {tips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </details>
          )}
        </>
      )}
      <footer className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <MasteryBadge card={card} />
        <span>Chặng {word.stage}</span>
        {t && <span>· {t.group.name} › {t.topic.name}</span>}
        {card && card.right + card.wrong > 0 && <span>· đúng {card.right}/{card.right + card.wrong}</span>}
      </footer>
    </article>
  );
}
