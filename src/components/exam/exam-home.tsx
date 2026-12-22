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

  return (
    <section aria-labelledby="tieu-de" className="space-y-6">
      <div>
        <h1 id="tieu-de" className="text-2xl font-bold">Thi thử</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Đề 200 câu theo cấu trúc chuẩn, {EXAM_MINUTES} phút: Nghe khoảng {LISTENING_MINUTES} phút (Part 1-4, mỗi bài phát một lần), Đọc làm trong thời gian còn lại. Đề lấy từ ngân hàng câu của app, ưu tiên câu bạn chưa gặp.
        </p>
      </div>

      {doing === undefined ? (
        <p role="status">Đang tải…</p>
      ) : current ? (
        <div className="card space-y-3">
          <h2 className="font-semibold">Lượt đang làm dở</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Bắt đầu {new Date(current.startedAt).toLocaleString("vi-VN")} · đã trả lời {Object.keys(current.answers).length}/200 · còn {formatClock(Math.max(0, current.deadline - Date.now()))}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Đồng hồ vẫn chạy khi bạn rời trang, như đề thật. Hết giờ thì bài tự nộp khi mở lại.</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/thi-thu/lam/" className="btn-primary">Làm tiếp</Link>
            {confirmDrop ? (
              <>
                <button type="button" className="btn-ghost text-red-700 dark:text-red-300" onClick={() => void deleteExam(getDb(), current.id!).then(() => setConfirmDrop(false))}>
                  Xác nhận bỏ lượt (không lưu điểm)
                </button>
                <button type="button" className="btn-ghost" onClick={() => setConfirmDrop(false)}>Thôi</button>
              </>
            ) : (
              <button type="button" className="btn-ghost" onClick={() => setConfirmDrop(true)}>Bỏ lượt này</button>
            )}
          </div>
        </div>
      ) : (
        <div className="card space-y-3">
          <h2 className="font-semibold">Làm một đề mới</h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
            {([1, 2, 3, 4, 5, 6, 7] as ExamPart[]).map((p) => (
              <li key={p}>
                Part {p}: {PART_QUESTIONS[p]} câu
              </li>
            ))}
          </ul>
          <p className="text-sm text-slate-600 dark:text-slate-300">Cần khoảng 2 tiếng liền, tai nghe, và nên tải gói âm thanh (Cài đặt → Dùng offline) để nghe bằng giọng dựng sẵn.</p>
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void start()}>
            {busy ? "Đang tạo đề…" : "Bắt đầu thi (120 phút)"}
          </button>
        </div>
      )}

      {results.length > 0 && (
        <div className="card space-y-3">
          <h2 className="font-semibold">Tiến bộ</h2>
          <ScoreChart points={results.map(({ row, r }) => ({ at: row.startedAt, listening: r.listening, reading: r.reading }))} />
          <p className="text-xs text-slate-500 dark:text-slate-400">{ESTIMATE_NOTE}</p>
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
        </div>
      )}

      {results.length > 0 && (
        <div className="card">
          <h2 className="font-semibold">Lịch sử</h2>
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-xs text-slate-500 dark:text-slate-400">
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
                <tr key={row.id} className="border-t border-slate-200 dark:border-slate-800">
                  <td className="py-2">
                    <Link href={`/thi-thu/ket-qua/?id=${row.id}`} className="underline">Lượt {results.findIndex((x) => x.row.id === row.id) + 1}</Link>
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
    </section>
  );
}
