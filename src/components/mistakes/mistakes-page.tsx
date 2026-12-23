"use client";

import { useState } from "react";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { KIND_LABELS, mistakeItem } from "@/lib/mistakes/items";
import { dayStart, INTERVALS, MISTAKE_KINDS, mistakePlan, reasonCounts, REASON_LABELS, reviewMinutes, type MistakeKind, type MistakeRow, type Reason } from "@/lib/mistakes/schedule";
import { EnglishLine, spoken, useTranslations } from "../english/english-text";
import { Icon } from "../icon";
import { HeroCard, PageLayout, SectionTitle } from "../page-layout";
import { EmptyState, Loading, ProgressBar, Tag } from "../ui";
import { SavedReason } from "./reason-picker";
import { useMistakes } from "./use-mistakes";

const PAGE = 20;
const ADVICE: Record<Reason, string> = {
  tu: "Xem lại từ lạ trong lời giải rồi học thêm từ của chủ đề đó.",
  "ngu-phap": "Mở bài ngữ pháp của câu sai trước khi luyện tiếp.",
  nghe: "Luyện chép chính tả mỗi ngày vài câu để quen tốc độ.",
  au: "Đọc hết câu và loại từng phương án trước khi chọn.",
};

/** "hôm nay", "ngày mai", "sau 5 ngày". */
function whenText(due: number, now: number): string {
  const days = Math.round((dayStart(due) - dayStart(now)) / 86_400_000);
  return days <= 0 ? "hôm nay" : days === 1 ? "ngày mai" : `sau ${days} ngày`;
}

/** /so-loi/ : câu đến hạn, lý do sai hay gặp, danh sách câu còn trong sổ. */
export function MistakesPage() {
  const rows = useMistakes();
  const hasAnswers = useLive(async () => (await getDb().answers.count()) > 0);
  const [kind, setKind] = useState<MistakeKind | "tat-ca">("tat-ca");
  const [limit, setLimit] = useState(PAGE);
  const intro = "Câu làm sai khi luyện, thi thử và kiểm tra được hỏi lại sau 1, 3, 7 rồi 21 ngày. Đúng cả bốn lần thì ra khỏi sổ.";
  if (!rows) return <PageLayout title="Sổ lỗi sai" intro={intro}><Loading /></PageLayout>;

  const now = Date.now();
  const plan = mistakePlan(rows, now);
  const open = rows.filter((r) => r.status === "open").sort((a, b) => a.due - b.due || b.lastWrongAt - a.lastWrongAt);
  const cleared = rows.length - open.length;
  const batch = plan.today.length ? plan.today : plan.due.slice(0, 15);
  const kinds = MISTAKE_KINDS.filter((k) => open.some((r) => r.kind === k));
  // Câu cuối cùng của phần đang lọc vừa ra khỏi sổ thì quay về "Tất cả"
  const active = kind !== "tat-ca" && kinds.includes(kind) ? kind : "tat-ca";
  const shown = active === "tat-ca" ? open : open.filter((r) => r.kind === active);
  const reasons = reasonCounts(rows);

  const aside = (
    <>
      <div className="card">
        <h2 className="font-semibold">Tình hình sổ lỗi</h2>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ["Đến hạn", plan.due.length],
            ["Còn trong sổ", open.length],
            ["Đã sửa xong", cleared],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse justify-end">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="text-2xl font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      {reasons.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Vì sao hay sai</h2>
          <ul className="mt-3 space-y-2.5 text-sm">
            {reasons.map((r) => (
              <li key={r.reason}>
                <span className="flex justify-between gap-2">
                  {REASON_LABELS[r.reason]} <span className="tabular-nums text-muted">{r.count} câu</span>
                </span>
                <ProgressBar className="mt-1" value={r.count} max={reasons[0].count} />
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-soft">{ADVICE[reasons[0].reason]}</p>
        </div>
      )}
    </>
  );

  return (
    <PageLayout title="Sổ lỗi sai" intro={intro} aside={rows.length > 0 && aside}>
      {batch.length > 0 ? (
        <HeroCard
          eyebrow={`Đến hạn ${plan.due.length} câu · khoảng ${reviewMinutes(batch)} phút`}
          title={plan.today.length ? `Ôn ${batch.length} câu sai hôm nay` : `Ôn thêm ${batch.length} câu`}
          text={plan.today.length ? undefined : "Bạn đã ôn đủ phần của hôm nay. Phần còn lại có thể để mai."}
          action={{ href: "/so-loi/on/", label: "Ôn ngay" }}
        />
      ) : open.length > 0 ? (
        <HeroCard eyebrow="Không có câu đến hạn" title={`Lần ôn tới: ${whenText(open[0].due, now)}`} text="Luyện thêm câu mới trong lúc chờ. Ôn quá sớm thì chỉ nhớ đáp án chứ không nhớ bài." action={{ href: "/ngu-phap/luyen/?che-do=part5", label: "Luyện 10 câu Part 5" }} />
      ) : (
        <HeroCard
          eyebrow={cleared ? `Đã sửa xong ${cleared} câu` : "Sổ đang trống"}
          title={cleared ? "Không còn lỗi nào trong sổ" : "Chưa có câu sai nào"}
          text="Khi bạn chọn sai ở bất kỳ phần nào, câu đó sẽ tự vào đây."
          action={{ href: "/ngu-phap/luyen/?che-do=part5", label: hasAnswers ? "Luyện tiếp Part 5" : "Làm thử 10 câu Part 5" }}
        />
      )}

      {open.length > 0 ? (
        <div>
          <SectionTitle right={`${shown.length} câu`}>Câu còn trong sổ</SectionTitle>
          {kinds.length > 1 && (
            <div role="group" aria-label="Lọc theo phần" className="mb-3 flex flex-wrap gap-2">
              {(["tat-ca", ...kinds] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active === k}
                  onClick={() => {
                    setKind(k);
                    setLimit(PAGE);
                  }}
                  className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${active === k ? "border-brand-600 bg-brand-600 text-white dark:border-brand-700 dark:bg-brand-700" : "border-edge bg-surface hover:border-brand-500"}`}
                >
                  {k === "tat-ca" ? "Tất cả" : KIND_LABELS[k]}
                </button>
              ))}
            </div>
          )}
          <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
            {shown.slice(0, limit).map((r) => (
              <Row key={r.itemId} r={r} now={now} />
            ))}
          </ul>
          {shown.length > limit && (
            <button type="button" className="btn-ghost mt-3 w-full" onClick={() => setLimit((n) => n + PAGE)}>
              Xem thêm {Math.min(PAGE, shown.length - limit)} câu
            </button>
          )}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon="checkCircle">Từ vựng sai không nằm ở đây vì thẻ từ đã có lịch ôn riêng.</EmptyState>
        </div>
      )}
    </PageLayout>
  );
}

function Row({ r, now }: { r: MistakeRow; now: number }) {
  const it = mistakeItem(r.itemId);
  const vi = useTranslations(r.kind === "grammar" ? "grammar" : ["part5", "part6", "part7"].includes(r.kind) ? "reading" : "listening");
  if (!it) return null;
  const due = r.due <= now;
  return (
    <li className="border-b border-line last:border-b-0">
      <details className="group">
        <summary className="plain flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-track/50 focus-visible:-outline-offset-2">
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-medium" lang={it.titleLang}>{it.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <Tag>{KIND_LABELS[r.kind]}</Tag>
              <Tag tone={due ? "warn" : "neutral"}>{due ? "Đến hạn" : `Ôn ${whenText(r.due, now)}`}</Tag>
              <span>sai {r.wrong} lần · đã qua {r.step}/{INTERVALS.length} mốc</span>
            </span>
          </span>
          <Icon name="chevronDown" className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-1.5 px-4 pb-4 text-sm">
          <p className="text-muted">{it.context}</p>
          {it.titleLang && <EnglishLine text={it.title} vi={vi(it.title)} speech={spoken(it.title, it.answer)} />}
          <p className="font-semibold">Đáp án:</p>
          {it.answer.split(" → ").map((a) => <EnglishLine key={a} text={a} vi={vi(a)} />)}
          <p className="text-soft">{it.why}</p>
          <SavedReason kind={r.kind} itemId={r.itemId} value={r.reason} />
        </div>
      </details>
    </li>
  );
}
