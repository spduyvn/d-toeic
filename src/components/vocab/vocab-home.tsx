"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { masteryOf, MASTERY_LABELS } from "@/lib/srs/card";
import { hardWords, masteryCounts, planDay } from "@/lib/srs/plan";
import { GROUPS } from "@/lib/vocab/data";
import { useSettings } from "../settings-provider";
import { DailyPanel } from "./daily-panel";
import { useWordPool } from "./use-word-pool";
import { WordCard } from "./word-card";

export function VocabHome() {
  const { settings } = useSettings();
  const cards = useLive(() => getDb().cards.toArray());
  const [query, setQuery] = useState("");
  const pool = useWordPool();
  const WORDS = pool.words;
  const byId = useMemo(() => new Map((cards ?? []).map((c) => [c.wordId, c])), [cards]);

  const plan = cards ? planDay({ cards, words: WORDS, now: Date.now(), newPerDay: settings.newPerDay, stage: settings.stage }) : null;
  const counts = cards ? masteryCounts(cards, WORDS) : null;
  const hard = cards ? hardWords(cards) : [];

  const q = query.trim().toLowerCase();
  const results = q.length >= 2 ? WORDS.filter((w) => w.word.toLowerCase().includes(q) || w.vi.toLowerCase().includes(q)).slice(0, 20) : [];

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Từ vựng</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">{WORDS.length - pool.custom.length} từ TOEIC theo {GROUPS.length} nhóm chủ đề{pool.custom.length ? `, cộng ${pool.custom.length} từ của bạn` : ""}. Ôn ngắt quãng theo FSRS, mục tiêu nhớ {Math.round(settings.retention * 100)}%.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/tu-vung/hoc/?che-do=on" className="card block hover:border-brand-500">
          <p className="text-sm text-slate-500 dark:text-slate-400">Ôn tập hôm nay</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{plan ? plan.dueCount : "…"} <span className="text-sm font-medium">thẻ đến hạn</span></p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">kèm {plan?.fresh.length ?? 0} từ mới</p>
        </Link>
        <Link href="/tu-vung/hoc/?che-do=moi" className="card block hover:border-brand-500">
          <p className="text-sm text-slate-500 dark:text-slate-400">Học từ mới</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{plan ? plan.newLeft : "…"} <span className="text-sm font-medium">từ còn lại hôm nay</span></p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">giới hạn {settings.newPerDay} từ/ngày</p>
        </Link>
        <Link href="/tu-vung/hoc/?che-do=kho" className="card block hover:border-brand-500" aria-disabled={hard.length === 0}>
          <p className="text-sm text-slate-500 dark:text-slate-400">Sổ từ khó</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{hard.length} <span className="text-sm font-medium">từ</span></p>
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{hard.slice(0, 4).map((c) => c.wordId).join(", ") || "chưa có"}</p>
        </Link>
      </div>

      {counts && (
        <div className="card">
          <h2 className="mb-3 font-semibold">Mức thuộc</h2>
          <dl className="grid grid-cols-4 gap-2 text-center">
            {(["new", "learning", "known", "mastered"] as const).map((m) => (
              <div key={m}>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{MASTERY_LABELS[m]}</dt>
                <dd className="text-xl font-bold tabular-nums">{counts[m]}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <DailyPanel />

      <div>
        <label htmlFor="tim" className="mb-2 block font-semibold">Tra từ</label>
        <input id="tim" type="search" className="field w-full" placeholder="Gõ từ tiếng Anh hoặc nghĩa tiếng Việt…" value={query} onChange={(e) => setQuery(e.target.value)} />
        {q.length >= 2 && (
          <div className="mt-3 space-y-3" aria-live="polite">
            {results.length === 0 ? <p className="text-sm text-slate-500">Không tìm thấy.</p> : results.map((w) => <WordCard key={w.id} word={w} card={byId.get(w.id)} />)}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/tu-vung/tu-rieng/" className="card block hover:border-brand-500">
          <p className="font-semibold"><span aria-hidden>📝</span> Từ của tôi</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {pool.custom.length ? `${pool.custom.length} từ bạn đã nhập, ôn chung với kho từ.` : "Nhập danh sách từ riêng từ tệp CSV hoặc JSON (vd xuất từ Excel) để ôn cùng FSRS."}
          </p>
        </Link>
        <Link href="/phat-am/" className="card block hover:border-brand-500">
          <p className="font-semibold"><span aria-hidden>🗣️</span> Phát âm</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Cặp âm dễ nhầm (ship/sheep, light/right), trọng âm, đọc to câu ví dụ có chấm.</p>
        </Link>
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Chủ đề</h2>
        <div className="space-y-3">
          {GROUPS.map((g) => (
            <details key={g.id} className="card">
              <summary className="cursor-pointer list-none">
                <span className="flex items-center gap-2 font-medium">
                  <span aria-hidden>{g.icon}</span> {g.name}
                  <span className="ml-auto text-xs font-normal text-slate-500 dark:text-slate-400">{g.topics.length} chủ đề</span>
                </span>
                <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{g.blurb}</span>
              </summary>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {g.topics.map((t) => {
                  const ws = WORDS.filter((w) => w.topic === t.id);
                  const done = ws.filter((w) => masteryOf(byId.get(w.id)) === "mastered").length;
                  const seen = ws.filter((w) => masteryOf(byId.get(w.id)) !== "new").length;
                  return (
                    <li key={t.id}>
                      <Link href={`/tu-vung/chu-de/?id=${t.id}`} className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm hover:border-brand-500 dark:border-slate-800">
                        <span>{t.name} <span className="text-slate-500 dark:text-slate-400" lang="en">· {t.en}</span></span>
                        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{seen}/{ws.length} · thuộc {done}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
