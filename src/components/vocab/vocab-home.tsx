"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { masteryOf, MASTERY_LABELS } from "@/lib/srs/card";
import { hardWords, masteryCounts, planDay } from "@/lib/srs/plan";
import { GROUPS } from "@/lib/vocab/data";
import { newWordLimit } from "@/lib/plan/exam-date";
import { useSettings } from "../settings-provider";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "../page-layout";
import { Loading, ProgressBar } from "../ui";
import { DailyStats, HistoryPanel, useDaily, WordOfDay } from "./daily-panel";
import { useWordPool } from "./use-word-pool";
import { WordCard } from "./word-card";
import { Icon } from "../icon";

/** Mở sẵn nhóm được trỏ tới bằng `#nhom-<id>` (vd từ phần "chủ đề yếu nhất" của kết quả thi thử). */
function openIfLinked(el: HTMLDetailsElement | null) {
  if (!el || window.location.hash !== `#${el.id}` || el.open) return;
  el.open = true;
  el.scrollIntoView();
}

export function VocabHome() {
  const { settings } = useSettings();
  const cards = useLive(() => getDb().cards.toArray());
  const [query, setQuery] = useState("");
  const pool = useWordPool();
  const WORDS = pool.words;
  const daily = useDaily();
  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.wordId, c])), [cards]);

  const plan = cards ? planDay({ cards, words: WORDS, now: Date.now(), newPerDay: newWordLimit(settings, WORDS, cards, Date.now()), stage: settings.stage }) : null;
  const counts = cards ? masteryCounts(cards, WORDS) : null;
  const hard = cards ? hardWords(cards) : [];

  const q = query.trim().toLowerCase();
  const results = q.length >= 2 ? WORDS.filter((w) => w.word.toLowerCase().includes(q) || w.vi.toLowerCase().includes(q)).slice(0, 20) : [];

  const topicRows = useMemo(() => {
    const m = new Map<string, { total: number; seen: number; mastered: number }>();
    for (const w of WORDS) {
      const r = m.get(w.topic) ?? { total: 0, seen: 0, mastered: 0 };
      const level = masteryOf(byId.get(w.id));
      r.total += 1;
      if (level !== "new") r.seen += 1;
      if (level === "mastered") r.mastered += 1;
      m.set(w.topic, r);
    }
    return m;
  }, [WORDS, byId]);
  const row = (id: string) => topicRows.get(id) ?? { total: 0, seen: 0, mastered: 0 };

  const review = plan?.review.length ?? 0;
  const fresh = plan?.fresh.length ?? 0;
  const custom = pool.custom.length;

  const aside = (
    <>
      <DailyStats d={daily} />
      {counts && (
        <div className="card">
          <h2 className="mb-3 font-semibold">Mức thuộc</h2>
          <dl className="grid grid-cols-4 gap-2 text-center">
            {(["new", "learning", "known", "mastered"] as const).map((m) => (
              <div key={m}>
                <dt className="text-xs text-muted">{MASTERY_LABELS[m]}</dt>
                <dd className="text-xl font-bold tabular-nums">{counts[m]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <HistoryPanel d={daily} />
      <LinkCard href="/tu-vung/tu-rieng/" icon="note" skill="vocab" title="Từ của tôi">
        {custom ? `${custom} từ bạn đã nhập, ôn chung với kho từ.` : "Nhập danh sách từ riêng từ tệp CSV hoặc JSON (vd xuất từ Excel)."}
      </LinkCard>
      <LinkCard href="/phat-am/" icon="speech" skill="listening" title="Phát âm">Cặp âm dễ nhầm (ship/sheep), trọng âm, đọc to có chấm.</LinkCard>
      <WordOfDay d={daily} />
    </>
  );

  return (
    <PageLayout title="Từ vựng" intro={`${WORDS.length - custom} từ TOEIC theo ${GROUPS.length} nhóm${custom ? `, cộng ${custom} từ của bạn` : ""}. App tự nhắc ôn đúng lúc sắp quên.`} aside={aside}>
      {!plan ? (
        <Loading rows={1} />
      ) : review + fresh > 0 ? (
        <HeroCard
          eyebrow="Học hôm nay"
          title={[review > 0 && `${review} thẻ cần ôn`, fresh > 0 && `${fresh} từ mới`].filter(Boolean).join(", ")}
          action={{ href: "/tu-vung/hoc/?che-do=on", label: "Học ngay" }}
          secondary={review > 0 && fresh > 0 ? { href: "/tu-vung/hoc/?che-do=moi", label: "Chỉ học từ mới" } : undefined}
        />
      ) : (
        <HeroCard eyebrow="Học hôm nay" title="Đã xong thẻ của hôm nay" text="Muốn học thêm thì chọn một chủ đề bên dưới, hoặc luyện lại từ khó." action={hard.length ? { href: "/tu-vung/hoc/?che-do=kho", label: "Luyện từ khó" } : { href: "/phat-am/", label: "Luyện phát âm" }} />
      )}

      {hard.length > 0 && review + fresh > 0 && (
        <LinkCard href="/tu-vung/hoc/?che-do=kho" icon="target" skill="vocab" title={`Sổ từ khó · ${hard.length} từ`}>
          <span lang="en">{hard.slice(0, 5).map((c) => pool.getWord(c.wordId)?.word ?? c.wordId).join(", ")}</span>
        </LinkCard>
      )}

      <LinkCard href="/tu-vung/tro-choi/" icon="game" skill="vocab" title="Trò chơi">Đua xe, kéo co, chạy trốn chó: ván ngắn 1-3 phút để ôn từ đã học.</LinkCard>

      <div>
        <label htmlFor="tim" className="mb-2 block text-lg font-semibold">Tra từ</label>
        <input id="tim" type="search" className="field w-full" placeholder="Gõ tiếng Anh hoặc nghĩa tiếng Việt" value={query} onChange={(e) => setQuery(e.target.value)} />
        {q.length >= 2 && (
          <div className="mt-3 space-y-3" aria-live="polite">
            {results.length === 0 ? <p className="text-sm text-muted">Không tìm thấy.</p> : results.map((w) => <WordCard key={w.id} word={w} card={byId.get(w.id)} />)}
          </div>
        )}
      </div>

      <div>
        <SectionTitle right="đã học / tổng số từ">Chủ đề</SectionTitle>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {GROUPS.map((g) => {
            const sum = g.topics.map((t) => row(t.id)).reduce((x, r) => ({ total: x.total + r.total, seen: x.seen + r.seen }), { total: 0, seen: 0 });
            return (
              <details key={g.id} id={`nhom-${g.id}`} ref={openIfLinked} className="group border-b border-line last:border-b-0">
                <summary className="plain flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-vocab/12 text-vocab"><Icon name={g.icon} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{g.name}</span>
                      <span className="shrink-0 text-sm tabular-nums text-muted">{sum.seen}/{sum.total}</span>
                    </span>
                    <ProgressBar className="mt-1.5" value={sum.seen} max={sum.total} />
                  </span>
                  <Icon name="chevronDown" className="size-5 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-4 pb-4">
                  <p className="text-sm text-soft">{g.blurb}</p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {g.topics.map((t) => {
                      const r = row(t.id);
                      return (
                        <li key={t.id}>
                          <Link href={`/tu-vung/chu-de/?id=${t.id}`} className="flex h-full min-h-12 items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-sm hover:border-brand-500">
                            <span>{t.name} <span className="block text-xs text-muted" lang="en">{t.en}</span></span>
                            <span className="shrink-0 text-right text-xs tabular-nums text-muted">{r.seen}/{r.total}{r.mastered > 0 && <span className="block">thuộc {r.mastered}</span>}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </PageLayout>
  );
}
