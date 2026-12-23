"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { topicOf, wordsOfTopic } from "@/lib/vocab/data";
import { useWordPool } from "./use-word-pool";
import { WordCard } from "./word-card";

export function TopicPage() {
  const id = useSearchParams()?.get("id") ?? "";
  const t = topicOf(id);
  const cards = useLive(() => getDb().cards.toArray());
  const pool = useWordPool();
  if (!t) {
    return (
      <div className="card">
        <h1 className="text-lg font-bold">Không tìm thấy chủ đề</h1>
        <Link href="/tu-vung/" className="btn-primary mt-3">Về trang Từ vựng</Link>
      </div>
    );
  }
  const words = wordsOfTopic(id, pool.words);
  const byId = new Map((cards ?? []).map((c) => [c.wordId, c]));
  return (
    <section aria-labelledby="tieu-de" className="space-y-4">
      <nav className="text-sm text-muted"><Link href="/tu-vung/" className="underline">Từ vựng</Link> › {t.group.name}</nav>
      <h1 id="tieu-de" className="text-2xl font-bold">{t.topic.name} <span className="text-base font-normal text-muted" lang="en">{t.topic.en}</span></h1>
      <Link href={`/tu-vung/hoc/?che-do=chu-de&chu-de=${id}`} className="btn-primary">Học chủ đề này ({words.length} từ)</Link>
      <div className="space-y-3">
        {words.map((w) => <WordCard key={w.id} word={w} card={byId.get(w.id)} heading="h2" />)}
      </div>
    </section>
  );
}
