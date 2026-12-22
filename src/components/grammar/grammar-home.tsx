"use client";

import Link from "next/link";
import { PART5, PART6, TOPICS } from "@/lib/grammar/data";
import { nextTopic, weakTopics } from "@/lib/grammar/stats";
import { useSettings } from "../settings-provider";
import { StatusBadge } from "./status-badge";
import { useGrammarStats } from "./use-grammar-stats";

const STAGE_NAMES = ["", "Chặng 1 (0-250)", "Chặng 2 (250-400)", "Chặng 3 (400-550)", "Chặng 4 (550-650+)"];
const REASONS = { weak: "Chủ điểm này đang yếu, nên học lại.", new: "Chủ điểm tiếp theo của chặng.", practice: "Lâu rồi chưa luyện chủ điểm này." };

export function GrammarHome() {
  const { settings } = useSettings();
  const data = useGrammarStats();
  const next = data ? nextTopic(TOPICS, data.stats, settings.stage) : null;
  const weak = data ? weakTopics(data.stats) : [];
  const stages = [...new Set(TOPICS.map((t) => t.stage))];

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Ngữ pháp</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          {TOPICS.length} chủ điểm có bài học và bài tập, gắn với {PART5.length} câu Part 5 và {PART6.length} đoạn Part 6. Câu làm sai sẽ gợi ý đúng bài cần học lại.
        </p>
      </div>

      {next && (
        <div className="card">
          <p className="text-sm text-slate-500 dark:text-slate-400">Nên học tiếp</p>
          <h2 className="mt-1 text-lg font-semibold">{next.topic.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{REASONS[next.reason]} {next.topic.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/ngu-phap/bai/?id=${next.topic.id}`} className="btn-primary">Mở bài học</Link>
            <Link href={`/ngu-phap/luyen/?che-do=bai-tap&id=${next.topic.id}`} className="btn-ghost">Làm bài tập</Link>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/ngu-phap/luyen/?che-do=part5" className="card block hover:border-brand-500">
          <p className="font-semibold">Luyện Part 5</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">10 câu hoàn thành câu, ưu tiên câu từng sai và chủ điểm yếu.</p>
        </Link>
        <Link href="/ngu-phap/luyen/?che-do=part6" className="card block hover:border-brand-500">
          <p className="font-semibold">Luyện Part 6</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Một đoạn văn 4 chỗ trống, ưu tiên đoạn chưa làm.</p>
        </Link>
        {weak.length ? (
          <Link href="/ngu-phap/luyen/?che-do=yeu" className="card block border-red-300 hover:border-brand-500 dark:border-red-900">
            <p className="font-semibold">Ôn chủ điểm yếu</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{weak.length} chủ điểm cần ôn: {weak.slice(0, 3).map((id) => TOPICS.find((t) => t.id === id)?.title).join("; ")}.</p>
          </Link>
        ) : (
          <div className="card text-sm text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-slate-800 dark:text-slate-100">Ôn chủ điểm yếu</p>
            <p className="mt-1">Chưa có chủ điểm yếu. Chủ điểm nào đúng dưới 60% trong các câu gần đây sẽ hiện ở đây.</p>
          </div>
        )}
      </div>

      {stages.map((st) => (
        <div key={st}>
          <h2 className="mb-2 font-semibold">{STAGE_NAMES[st]}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {TOPICS.filter((t) => t.stage === st).map((t) => (
              <li key={t.id}>
                <Link href={`/ngu-phap/bai/?id=${t.id}`} className="card flex h-full flex-col gap-2 hover:border-brand-500">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-medium">
                      <span className="text-slate-400">{t.order}.</span> {t.title}
                    </span>
                    <StatusBadge stat={data?.stats.get(t.id)} />
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{t.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
