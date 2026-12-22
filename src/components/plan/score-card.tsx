import Link from "next/link";
import type { Prediction } from "@/lib/plan/progress";

const BASIS: Record<Prediction["basis"], string> = {
  exam: "Dựa trên đề thi thử gần nhất (trong 30 ngày) và các câu luyện gần đây.",
  practice: "Dựa trên 60 câu luyện Nghe và Đọc gần nhất. Làm một đề thi thử để ước lượng sát hơn.",
  placement: "Dựa trên bài xếp lớp. Luyện thêm vài ngày để app ước lượng theo kết quả thật.",
  none: "Chưa có dữ liệu: đây là điểm giữa của chặng đang học. Làm bài xếp lớp để bắt đầu đúng chặng.",
};

/** Ô điểm dự đoán (ước lượng) Nghe + Đọc. */
export function ScoreCard({ p, target }: { p: Prediction; target: number }) {
  const pct = Math.min(100, Math.round((p.total / target) * 100));
  return (
    <div className="card space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">Điểm dự đoán</h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">ước lượng</span>
      </div>
      <p className="text-3xl font-bold tabular-nums">
        ~{p.total}
        <span className="text-base font-medium text-slate-500 dark:text-slate-400"> / mục tiêu {target}</span>
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="Điểm dự đoán so với mục tiêu" aria-valuemin={0} aria-valuemax={target} aria-valuenow={p.total}>
        <div className="h-full bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-sm tabular-nums">
        Nghe ~{p.listening} · Đọc ~{p.reading}
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {BASIS[p.basis]}
        {p.basis === "none" && (
          <>
            {" "}
            <Link href="/tien-do/xep-lop/" className="underline">Làm bài xếp lớp</Link>
          </>
        )}
      </p>
    </div>
  );
}
