"use client";

import { useState } from "react";
import type { HistoryPoint } from "@/lib/daily";

/**
 * Cột chồng 14 ngày: số từ Thuộc (xanh) và Biết (cam). Màu theo bảng màu đã kiểm tra mù màu
 * (slot 1, 2); cam dưới 3:1 so với nền sáng nên luôn có chú giải và bảng số liệu.
 */
export function HistoryChart({ data }: { data: HistoryPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.mastered + d.known));
  const W = 560;
  const H = 120;
  const gap = 8;
  const bw = (W - gap * (data.length - 1)) / data.length;
  const y = (v: number) => (v / max) * (H - 4);
  const label = (d: HistoryPoint) => `${d.date.slice(8)}/${d.date.slice(5, 7)}: Thuộc ${d.mastered}, Biết ${d.known}, ${d.answers} câu`;
  const h = hover !== null ? data[hover] : data[data.length - 1];

  return (
    <figure className="viz-root">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--series-1)" }} aria-hidden />Thuộc</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--series-2)" }} aria-hidden />Biết</span>
        <span className="ml-auto tabular-nums" aria-live="polite">{label(h)}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full" role="img" aria-label="Biểu đồ số từ Thuộc và Biết trong 14 ngày gần nhất" onMouseLeave={() => setHover(null)}>
        <line x1={0} x2={W} y1={H} y2={H} className="stroke-slate-300 dark:stroke-slate-700" strokeWidth={1} />
        {data.map((d, i) => {
          const x = i * (bw + gap);
          const hm = y(d.mastered);
          const hk = y(d.known);
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={label(d)}>
              <rect x={x - gap / 2} y={0} width={bw + gap} height={H + 16} fill="transparent" />
              {hm > 0 && <rect x={x} y={H - hm} width={bw} height={hm} rx={hk > 0 ? 0 : 4} fill="var(--series-1)" />}
              {hk > 0 && <rect x={x} y={H - hm - hk} width={bw} height={Math.max(0, hk - (hm > 0 ? 2 : 0))} rx={4} fill="var(--series-2)" />}
              {(i === 0 || i === data.length - 1 || i === hover) && (
                <text x={i === 0 ? x : i === data.length - 1 ? x + bw : x + bw / 2} y={H + 13} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-slate-500 text-[11px] dark:fill-slate-400">{d.date.slice(8)}/{d.date.slice(5, 7)}</text>
              )}
              {i === hover && <rect x={x - 1} y={0} width={bw + 2} height={H} fill="none" className="stroke-slate-400" strokeWidth={1} rx={3} />}
            </g>
          );
        })}
      </svg>
      {max <= 1 && data.every((d) => d.mastered + d.known === 0) && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Chưa có từ ở mức Biết. Từ lên mức Biết khi được ôn đúng qua vài ngày (trí nhớ giữ được từ 3 ngày).</p>
      )}
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-slate-500 dark:text-slate-400">Xem bảng số liệu</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead><tr><th className="font-medium">Ngày</th><th className="font-medium">Thuộc</th><th className="font-medium">Biết</th><th className="font-medium">Số câu</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.mastered}</td><td>{d.known}</td><td>{d.answers}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
