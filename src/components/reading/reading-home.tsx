"use client";

import { useState } from "react";
import { practiceAnswers, readingAnswers } from "@/db/practice-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import type { IconName } from "@/lib/icons";
import { p7SkillOf, P7_SKILL_LABELS } from "@/lib/reading/data";
import { isWeakMode, nextReading, readingStats, type ReadingMode } from "@/lib/reading/stats";
import { SECONDS_PER_QUESTION, TIPS } from "@/lib/reading/timing";
import { Icon } from "../icon";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "../page-layout";
import { useSettings } from "../settings-provider";
import { Loading } from "../ui";

const MODES: Record<ReadingMode, { href: string; icon: IconName; title: string; blurb: string; unit: string }> = {
  part5: { href: "/ngu-phap/luyen/?che-do=part5", icon: "letters", title: "Part 5: Điền câu", blurb: `10 câu, khoảng ${SECONDS_PER_QUESTION.part5} giây mỗi câu.`, unit: "câu" },
  part6: { href: "/ngu-phap/luyen/?che-do=part6", icon: "note", title: "Part 6: Điền đoạn văn", blurb: `Một đoạn 3-4 chỗ trống, khoảng ${SECONDS_PER_QUESTION.part6} giây mỗi chỗ.`, unit: "đoạn" },
  don: { href: "/doc/luyen/?loai=don", icon: "file", title: "Part 7: Bài đơn", blurb: "Email, thông báo, quảng cáo, hóa đơn, chuỗi tin nhắn; 2-4 câu hỏi.", unit: "bộ" },
  ghep: { href: "/doc/luyen/?loai=ghep", icon: "files", title: "Part 7: Bài ghép", blurb: "Hai hoặc ba bài liên quan, 5 câu hỏi, có câu phải nối thông tin.", unit: "bộ" },
};

const pct = (x: number | null) => (x === null ? "chưa làm" : `đúng ${Math.round(x * 100)}% gần đây`);

/** Trang Đọc: chọn part, bật đếm giờ theo chuẩn, xem mẹo làm bài và dạng câu Part 7 còn yếu. */
export function ReadingHome() {
  const [timed, setTimed] = useState(false);
  const p7 = useLive(() => readingAnswers(getDb()));
  const grammar = useLive(() => practiceAnswers(getDb()));
  const { settings } = useSettings();
  const stats = p7 && grammar ? readingStats([...p7, ...grammar]) : null;
  const next = stats ? nextReading(stats, settings.stage) : null;
  const t = timed ? "&gio=1" : "";

  const skills = new Map<string, { right: number; total: number }>();
  for (const a of p7 ?? []) {
    const s = p7SkillOf(a.itemId);
    if (!s) continue;
    const v = skills.get(s) ?? { right: 0, total: 0 };
    v.total += 1;
    if (a.correct) v.right += 1;
    skills.set(s, v);
  }
  const weak = [...skills.entries()].filter(([, v]) => v.total >= 3 && v.right / v.total < 0.7).sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total);

  const aside = (
    <>
      {weak.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Dạng câu Part 7 còn yếu</h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {weak.slice(0, 4).map(([s, v]) => (
              <li key={s} className="flex justify-between gap-3">
                {P7_SKILL_LABELS[s] ?? s}
                <span className="shrink-0 tabular-nums text-muted">đúng {v.right}/{v.total} câu</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h2 className="mb-2 font-semibold">Mẹo làm bài</h2>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {(
            [
              ["part5", "Part 5"],
              ["part6", "Part 6"],
              ["part7", "Part 7"],
            ] as const
          ).map(([k, label]) => (
            <details key={k} className="group border-b border-line last:border-b-0">
              <summary className="plain flex min-h-12 cursor-pointer items-center justify-between px-4 font-medium transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
                {label}
                <Icon name="chevronDown" className="size-5 text-muted transition-transform group-open:rotate-180" />
              </summary>
              <ul className="list-disc space-y-1.5 pb-4 pl-9 pr-4 text-sm">
                {TIPS[k].map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
      <LinkCard href="/thi-thu/" icon="timer" skill="reading" title="Thi thử">Làm cả 100 câu Đọc liền một lượt trong 75 phút, như đề thật.</LinkCard>
    </>
  );

  return (
    <PageLayout title="Đọc" intro="Phần Đọc của đề thật có 100 câu trong 75 phút. Luyện từng part, khi đã quen thì bật đếm giờ." aside={aside}>
      {next && stats ? (
        <HeroCard
          eyebrow="Nên luyện tiếp"
          title={MODES[next].title}
          text={isWeakMode(stats[next]) ? "Phần này đang đúng dưới 60%, nên luyện thêm." : MODES[next].blurb}
          action={{ href: MODES[next].href + t, label: "Bắt đầu đọc" }}
        />
      ) : (
        <Loading rows={1} />
      )}

      <div>
        <SectionTitle>Chọn phần luyện</SectionTitle>
        <label className="card mb-3 flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
          <span>
            <span className="font-semibold">Đếm giờ theo chuẩn</span>
            <span className="block text-sm text-muted">Áp dụng cho mọi phần trên trang này. Hết giờ app chỉ nhắc, không khóa bài.</span>
          </span>
        </label>
        <ul className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(MODES) as ReadingMode[]).map((m) => (
            <li key={m}>
              <LinkCard
                href={MODES[m].href + t}
                icon={MODES[m].icon}
                skill="reading"
                title={MODES[m].title}
                progress={stats ? { value: stats[m].done, max: stats[m].total } : undefined}
                meta={stats && `Đã làm ${stats[m].done}/${stats[m].total} ${MODES[m].unit} · ${pct(stats[m].accuracy)}`}
              >
                {MODES[m].blurb}
              </LinkCard>
            </li>
          ))}
        </ul>
      </div>
    </PageLayout>
  );
}
