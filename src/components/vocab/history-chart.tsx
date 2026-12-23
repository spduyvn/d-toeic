"use client";

import type { HistoryPoint } from "@/lib/daily";
import { useCursor, useWidth } from "../chart";

const H = 120;
const GAP = 6;
const shortDate = (d: HistoryPoint) => `${d.date.slice(8)}/${d.date.slice(5, 7)}`;
const label = (d: HistoryPoint) => `${shortDate(d)}: Thuộc ${d.mastered}, Biết ${d.known}, ${d.answers} câu`;

/**
 * Cột chồng 14 ngày: số từ Thuộc (xanh) và Biết (cam). Màu theo bảng màu đã kiểm tra mù màu
 * (slot 1, 2); cam dưới 3:1 so với nền sáng nên luôn có chú giải và bảng số liệu.
 */
export function HistoryChart({ data }: { data: HistoryPoint[] }) {
  const { ref, width: W } = useWidth(300);
  const { at, active, pick, svgProps } = useCursor(data.length, "Số từ Thuộc và Biết trong 14 ngày gần nhất", (i) => label(data[i]));
  const max = Math.max(1, ...data.map((d) => d.mastered + d.known));
  const bw = (W - GAP * (data.length - 1)) / data.length;
  const y = (v: number) => (v / max) * (H - 4);

  if (data.every((d) => d.mastered + d.known === 0)) {
    return <p className="text-sm text-soft">Chưa có từ ở mức Biết. Từ lên mức Biết khi được ôn đúng qua vài ngày (trí nhớ giữ được từ 3 ngày).</p>;
  }
  return (
    <figure className="viz-root">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-soft">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--series-1)" }} aria-hidden />Thuộc</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--series-2)" }} aria-hidden />Biết</span>
        <span className="tabular-nums">{label(data[at])}</span>
      </div>
      <div ref={ref}>
        <svg width={W} height={H + 20} className="block max-w-full touch-pan-y rounded-lg" {...svgProps}>
          <line x1={0} x2={W} y1={H} y2={H} className="stroke-line" />
          {data.map((d, i) => {
            const x = i * (bw + GAP);
            const hm = y(d.mastered);
            const hk = y(d.known);
            return (
              <g key={d.date}>
                {active && i === at && <rect x={x - GAP / 2} y={0} width={bw + GAP} height={H} className="fill-track" rx={4} />}
                {hm > 0 && <rect x={x} y={H - hm} width={bw} height={hm} rx={hk > 0 ? 0 : 4} fill="var(--series-1)" />}
                {hk > 0 && <rect x={x} y={H - hm - hk} width={bw} height={Math.max(0, hk - (hm > 0 ? 2 : 0))} rx={4} fill="var(--series-2)" />}
                <rect x={x - GAP / 2} y={0} width={bw + GAP} height={H + 20} fill="transparent" onPointerEnter={() => pick(i)} onPointerDown={() => pick(i)} />
              </g>
            );
          })}
          <text x={0} y={H + 15} className="pointer-events-none fill-muted text-xs tabular-nums">{shortDate(data[0])}</text>
          <text x={W} y={H + 15} textAnchor="end" className="pointer-events-none fill-muted text-xs tabular-nums">{shortDate(data[data.length - 1])}</text>
        </svg>
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer py-1.5 text-muted">Xem bảng số liệu</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead><tr><th className="font-medium">Ngày</th><th className="font-medium">Thuộc</th><th className="font-medium">Biết</th><th className="font-medium">Số câu</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.mastered}</td><td>{d.known}</td><td>{d.answers}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
