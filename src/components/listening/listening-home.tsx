"use client";

import { listeningAnswers } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { SKILL_LABELS, type ListeningSource } from "@/lib/listening/data";
import { nextListening, PART_LABELS, partStats, skillStats } from "@/lib/listening/stats";
import type { IconName } from "@/lib/icons";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "../page-layout";
import { useSettings } from "../settings-provider";
import { Loading } from "../ui";
import { AudioPackPanel } from "./audio-pack-panel";

export const MODE_OF: Record<ListeningSource, string> = { part1: "part1", part2: "part2", part3: "part3", part4: "part4", dictation: "chinh-ta" };

const ICONS: Record<ListeningSource, IconName> = { part1: "image", part2: "speech", part3: "users", part4: "megaphone", dictation: "note" };

const BLURBS: Record<ListeningSource, string> = {
  part1: "Nhìn ảnh, nghe bốn câu mô tả, chọn câu đúng. Mỗi lượt 6 ảnh.",
  part2: "Nghe câu hỏi và ba lời đáp, chọn lời đáp hợp lý. Mỗi lượt 10 câu.",
  part3: "Hội thoại hai hoặc ba người, ba câu hỏi in sẵn. Mỗi lượt một bài.",
  part4: "Thông báo, quảng cáo, bản tin một người nói, ba câu hỏi.",
  dictation: "Nghe từng câu rồi gõ lại; app chỉ ra từ thiếu, sai, thừa. Mỗi lượt 10 câu.",
};

const pct = (x: number | null) => (x === null ? "chưa làm" : `đúng ${Math.round(x * 100)}% gần đây`);

export function ListeningHome() {
  const { settings } = useSettings();
  const answers = useLive(() => listeningAnswers(getDb()));
  const stats = answers ? partStats(answers) : null;
  const next = stats ? nextListening(stats, settings.stage) : null;
  const weak = answers ? skillStats(answers).filter((s) => s.accuracy < 0.7).slice(0, 3) : [];

  const aside = (
    <>
      {weak.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Dạng câu hỏi còn yếu</h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {weak.map((w) => (
              <li key={w.skill} className="flex justify-between gap-3">
                {SKILL_LABELS[w.skill] ?? w.skill}
                <span className="shrink-0 tabular-nums text-muted">đúng {Math.round(w.accuracy * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <LinkCard href="/phat-am/" icon="speech" skill="listening" title="Phát âm">Phân biệt cặp âm dễ nhầm (ship/sheep, rice/rise) để tránh bẫy âm gần giống ở Part 1-2.</LinkCard>
      <AudioPackPanel />
    </>
  );

  return (
    <PageLayout title="Nghe" intro="Giọng Mỹ và Anh. Trả lời xong mới hiện lời thoại; bấm vào câu nào để nghe lại câu đó." aside={aside}>
      {next && stats ? (
        <HeroCard
          eyebrow="Nên luyện tiếp"
          title={PART_LABELS[next]}
          text={stats[next].answered >= 5 && (stats[next].accuracy ?? 1) < 0.6 ? "Phần này đang đúng dưới 60%, nên luyện thêm." : BLURBS[next]}
          action={{ href: `/nghe/luyen/?che-do=${MODE_OF[next]}`, label: "Bắt đầu nghe" }}
        />
      ) : (
        <Loading rows={1} />
      )}

      <div>
        <SectionTitle>Chọn phần luyện</SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(MODE_OF) as ListeningSource[]).map((s) => (
            <li key={s}>
              <LinkCard
                href={`/nghe/luyen/?che-do=${MODE_OF[s]}`}
                icon={ICONS[s]}
                skill="listening"
                title={PART_LABELS[s]}
                progress={stats ? { value: stats[s].done, max: stats[s].total } : undefined}
                meta={stats && `Đã làm ${stats[s].done}/${stats[s].total} · ${pct(stats[s].accuracy)}`}
              >
                {BLURBS[s]}
              </LinkCard>
            </li>
          ))}
        </ul>
      </div>
    </PageLayout>
  );
}
