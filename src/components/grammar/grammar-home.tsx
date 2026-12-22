"use client";

import Link from "next/link";
import { PART5, PART6, TOPICS } from "@/lib/grammar/data";
import { nextTopic, topicStatus, weakTopics } from "@/lib/grammar/stats";
import { Icon } from "../icon";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "../page-layout";
import { useSettings } from "../settings-provider";
import { Loading, ProgressBar } from "../ui";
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

  const solid = (list: readonly { id: string }[]) => list.filter((t) => topicStatus(data?.stats.get(t.id)) === "solid").length;

  const aside = (
    <>
      <div className="card">
        <h2 className="font-semibold">Chủ điểm đã vững</h2>
        <p className="mt-1 text-2xl font-bold tabular-nums">{solid(TOPICS)}<span className="text-sm font-medium">/{TOPICS.length}</span></p>
        <ProgressBar className="mt-2" value={solid(TOPICS)} max={TOPICS.length} tone="ok" />
        <p className="mt-2 text-sm text-muted">Vững khi đúng đều trong các câu gần đây, kể cả câu Part 5 và Part 6 cùng chủ điểm.</p>
      </div>
      <div className="card">
        <h2 className="font-semibold">Chủ điểm yếu</h2>
        {weak.length ? (
          <>
            <ul className="mt-2 text-sm">
              {weak.slice(0, 4).map((id) => (
                <li key={id}>
                  <Link href={`/ngu-phap/bai/?id=${id}`} className="flex min-h-11 items-center underline decoration-line underline-offset-4 hover:decoration-current">{TOPICS.find((t) => t.id === id)?.title}</Link>
                </li>
              ))}
            </ul>
            <Link href="/ngu-phap/luyen/?che-do=yeu" className="btn-ghost mt-2">Ôn {weak.length} chủ điểm yếu</Link>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">Chưa có. Chủ điểm đúng dưới 60% trong các câu gần đây sẽ hiện ở đây.</p>
        )}
      </div>
    </>
  );

  return (
    <PageLayout title="Ngữ pháp" intro={`${TOPICS.length} chủ điểm, ${PART5.length} câu Part 5 và ${PART6.length} đoạn Part 6. Làm sai câu nào, app chỉ đúng bài cần học lại.`} aside={aside}>
      {!data ? (
        <Loading rows={1} />
      ) : (
        next && (
          <HeroCard
            eyebrow="Nên học tiếp"
            title={next.topic.title}
            text={REASONS[next.reason]}
            action={{ href: `/ngu-phap/bai/?id=${next.topic.id}`, label: "Mở bài học" }}
            secondary={{ href: `/ngu-phap/luyen/?che-do=bai-tap&id=${next.topic.id}`, label: "Làm bài tập luôn" }}
          />
        )
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <LinkCard href="/ngu-phap/luyen/?che-do=part5" icon="grammar" skill="grammar" title="Luyện Part 5">10 câu, ưu tiên câu từng sai và chủ điểm yếu.</LinkCard>
        <LinkCard href="/ngu-phap/luyen/?che-do=part6" icon="reading" skill="grammar" title="Luyện Part 6">Một đoạn văn 4 chỗ trống, ưu tiên đoạn chưa làm.</LinkCard>
      </div>

      <div>
        <SectionTitle>Bài học theo chặng</SectionTitle>
        <div className="space-y-3">
          {stages.map((st) => {
            const list = TOPICS.filter((t) => t.stage === st);
            return (
              <details key={st} open={st === settings.stage} className="group overflow-hidden rounded-2xl border border-line bg-surface">
                <summary className="plain flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                  <span className="min-w-0 flex-1 font-semibold">{STAGE_NAMES[st]}</span>
                  <span className="shrink-0 text-sm tabular-nums text-muted">vững {solid(list)}/{list.length}</span>
                  <Icon name="chevronDown" className="size-5 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <ul className="border-t border-line">
                  {list.map((t) => (
                    <li key={t.id} className="border-b border-line last:border-b-0">
                      <Link href={`/ngu-phap/bai/?id=${t.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                        <span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted">{t.order}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{t.title}</span>
                          <span className="hidden text-sm text-muted sm:block">{t.summary}</span>
                        </span>
                        <StatusBadge stat={data?.stats.get(t.id)} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </div>
    </PageLayout>
  );
}
