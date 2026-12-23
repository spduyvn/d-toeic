"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteExam, finishedExams, startExam } from "@/db/exam-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { buildExamUnits, EXAM_MINUTES, LISTENING_MINUTES, PART_QUESTIONS, seenUnits, type ExamPart } from "@/lib/exam/paper";
import type { ExamResult } from "@/lib/exam/score";
import { formatClock } from "@/lib/reading/timing";
import { ESTIMATE_NOTE, PART_NAMES } from "./exam-result";
import { ScoreChart } from "./score-chart";
import { HeroCard, PageLayout } from "../page-layout";
import { EmptyState, Loading } from "../ui";

/** Trang Thi thử: bắt đầu hoặc làm tiếp đề, lịch sử, biểu đồ tiến bộ, part yếu qua các lượt. */
export function ExamHome() {
  const router = useRouter();
  const doing = useLive(() => getDb().exams.where("status").equals("doing").toArray());
  const done = useLive(() => finishedExams(getDb()));
  const [busy, setBusy] = useState(false);
  const [confirmDrop, setConfirmDrop] = useState(false);
  const current = doing?.sort((a, b) => b.startedAt - a.startedAt)[0];
  const results = (done ?? []).filter((e) => e.result).map((e) => ({ row: e, r: e.result as ExamResult }));

  async function start() {
    setBusy(true);
    const db = getDb();
    const seen = seenUnits((await db.answers.toArray()).map((a) => a.itemId));
    const seed = Math.floor(Math.random() * 2 ** 31);
    await startExam(db, { seed, units: buildExamUnits(seed, seen) });
    router.push("/thi-thu/lam/");
  }

  // Tỉ lệ đúng mỗi part qua tối đa 3 lượt gần nhất.
  const recent = results.slice(-3);
  const partRates = ([1, 2, 3, 4, 5, 6, 7] as ExamPart[]).map((part) => {
    let c = 0;
    let t = 0;
    for (const { r } of recent) {
      const p = r.byPart.find((x) => x.part === part);
      if (p) {
        c += p.correct;
        t += p.total;
      }
    }
    return { part, rate: t ? c / t : null };
  });
  const weakest = partRates.filter((p) => p.rate !== null).sort((a, b) => a.rate! - b.rate!).slice(0, 2);

  const hero = current ? (
    <div className="space-y-3">
      <HeroCard
        eyebrow="Lượt đang làm dở"
        title={`Đã trả lời ${Object.keys(current.answers).length}/200 câu, còn ${formatClock(Math.max(0, current.deadline - Date.now()))}`}
        text="Đồng hồ vẫn chạy khi bạn rời trang, như đề thật. Hết giờ thì bài tự nộp khi mở lại."
        action={{ href: "/thi-thu/lam/", label: "Làm tiếp" }}
      />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {confirmDrop ? (
          <>
            <span className="text-soft">Bỏ lượt này thì không lưu điểm.</span>
            <button type="button" className="btn-danger" onClick={() => void deleteExam(getDb(), current.id!).then(() => setConfirmDrop(false))}>Bỏ lượt</button>
            <button type="button" className="btn-ghost" autoFocus onClick={() => setConfirmDrop(false)}>Giữ lại</button>
          </>
        ) : (
          <button type="button" className="min-h-11 text-muted underline" onClick={() => setConfirmDrop(true)}>Bỏ lượt này để làm đề khác</button>
        )}
      </div>
    </div>
  ) : (
    <HeroCard
      eyebrow={`${EXAM_MINUTES} phút · 200 câu`}
      title={results.length ? "Làm một đề mới" : "Làm đề thi thử đầu tiên"}
      text="Cần khoảng 2 tiếng liền và tai nghe. Nên tải gói âm thanh trước (Cài đặt, mục Dùng offline) để nghe giọng dựng sẵn."
      action={{ onClick: () => void start(), label: busy ? "Đang tạo đề…" : "Bắt đầu thi", disabled: busy }}
    />
  );

  return (
    <PageLayout
      title="Thi thử"
      intro="Đề theo cấu trúc chuẩn, lấy từ ngân hàng câu của app, ưu tiên câu bạn chưa gặp."
      aside={
        <div className="card">
          <h2 className="font-semibold">Cấu trúc đề</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {([1, 2, 3, 4, 5, 6, 7] as ExamPart[]).map((p) => (
              <li key={p} className="flex justify-between gap-2 py-2">
                <span>{PART_NAMES[p]}</span>
                <span className="tabular-nums text-muted">{PART_QUESTIONS[p]} câu</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-muted">Nghe khoảng {LISTENING_MINUTES} phút, mỗi bài phát một lần. Đọc làm trong thời gian còn lại.</p>
        </div>
      }
    >
      {doing === undefined || done === undefined ? <Loading /> : hero}

      {done !== undefined && (
        <div className="card space-y-3">
          <h2 className="text-lg font-semibold">Tiến bộ</h2>
          {results.length === 0 ? (
            <EmptyState icon="progress">Làm xong một đề, điểm ước lượng Nghe và Đọc của bạn sẽ hiện thành biểu đồ ở đây.</EmptyState>
          ) : (
            <>
              <ScoreChart points={results.map(({ row, r }) => ({ at: row.startedAt, listening: r.listening, reading: r.reading }))} />
              <p className="text-xs text-muted">{ESTIMATE_NOTE}</p>
              {weakest.length > 0 && (
                <p className="text-sm">
                  Part yếu nhất ({recent.length} lượt gần nhất):{" "}
                  {weakest.map((w, i) => (
                    <span key={w.part}>
                      {i > 0 && ", "}
                      <strong>{PART_NAMES[w.part]}</strong> {Math.round(w.rate! * 100)}%
                    </span>
                  ))}
                  . Luyện thêm ở trang {weakest[0].part <= 4 ? <Link href="/nghe/" className="underline">Nghe</Link> : <Link href="/doc/" className="underline">Đọc</Link>}.
                </p>
              )}
            </>
          )}
        </div>
      )}

      {results.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold">Lịch sử</h2>
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-1 font-medium">Lượt</th>
                <th className="py-1 font-medium">Ngày</th>
                <th className="py-1 text-right font-medium">Nghe</th>
                <th className="py-1 text-right font-medium">Đọc</th>
                <th className="py-1 text-right font-medium">Tổng</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...results].reverse().map(({ row, r }) => (
                <tr key={row.id} className="border-t border-line">
                  <td className="py-2">
                    <Link href={`/thi-thu/ket-qua/?id=${row.id}`} className="inline-flex min-h-9 items-center underline">Lượt {results.findIndex((x) => x.row.id === row.id) + 1}</Link>
                  </td>
                  <td className="py-2">{new Date(row.startedAt).toLocaleDateString("vi-VN")}</td>
                  <td className="py-2 text-right">~{r.listening}</td>
                  <td className="py-2 text-right">~{r.reading}</td>
                  <td className="py-2 text-right font-semibold">~{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageLayout>
  );
}
