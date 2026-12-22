"use client";

import { useState } from "react";

export interface ScorePoint {
  at: number;
  listening: number;
  reading: number;
}

const W = 320;
const H = 180;
const PAD = { l: 34, r: 44, t: 12, b: 24 };
const SERIES = [
  { key: "listening", name: "Nghe", stroke: "stroke-[#257de0] dark:stroke-[#338ced]", fill: "fill-[#257de0] dark:fill-[#338ced]" },
  { key: "reading", name: "Đọc", stroke: "stroke-[#f47230] dark:stroke-[#e76624]", fill: "fill-[#f47230] dark:fill-[#e76624]" },
] as const;

/** Biểu đồ đường điểm Nghe và Đọc qua các lượt thi (thang 5-495). Rê hoặc chạm vào lượt để xem số. */
export function ScoreChart({ points }: { points: ScorePoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = points.length;
  const x = (i: number) => PAD.l + (n === 1 ? (W - PAD.l - PAD.r) / 2 : (i * (W - PAD.l - PAD.r)) / (n - 1));
  const y = (v: number) => PAD.t + (1 - v / 495) * (H - PAD.t - PAD.b);
  const h = hover ?? n - 1;
  const p = points[h];
  const last = points[n - 1];
  // Nhãn ở cuối đường chỉ hiện khi hai điểm cuối cách nhau đủ xa (không thì đã có chú thích phía trên).
  const endLabels = Math.abs(y(last.listening) - y(last.reading)) >= 12;

  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <svg width="16" height="8" aria-hidden>
              <line x1="0" y1="4" x2="16" y2="4" className={s.stroke} strokeWidth="2" />
            </svg>
            {s.name}
          </span>
        ))}
        <span className="ml-auto tabular-nums text-slate-600 dark:text-slate-300" aria-live="polite">
          Lượt {h + 1} · {new Date(p.at).toLocaleDateString("vi-VN")} · Nghe ~{p.listening} · Đọc ~{p.reading} · Tổng ~{p.listening + p.reading}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="max-h-72 w-full" role="img" aria-label={`Điểm ước lượng qua ${n} lượt thi`} onMouseLeave={() => setHover(null)}>
        {[0, 100, 200, 300, 400, 495].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
            <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-slate-500 text-[9px] dark:fill-slate-400">
              {v}
            </text>
          </g>
        ))}
        {points.map((pt, i) => (
          <text key={pt.at} x={x(i)} y={H - 8} textAnchor="middle" className="fill-slate-500 text-[9px] dark:fill-slate-400">
            {i + 1}
          </text>
        ))}
        {hover !== null && <line x1={x(h)} x2={x(h)} y1={PAD.t} y2={H - PAD.b} className="stroke-slate-400" strokeWidth="1" strokeDasharray="2 2" />}
        {SERIES.map((s) => (
          <g key={s.key}>
            {n > 1 && <polyline points={points.map((pt, i) => `${x(i)},${y(pt[s.key])}`).join(" ")} className={s.stroke} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
            {points.map((pt, i) => (
              <circle key={pt.at} cx={x(i)} cy={y(pt[s.key])} r={i === h ? 4.5 : 3.5} className={`${s.fill} stroke-white dark:stroke-slate-900`} strokeWidth="2" />
            ))}
            {endLabels && <text x={x(n - 1) + 8} y={y(points[n - 1][s.key]) + 3} className="fill-slate-700 text-[10px] font-semibold dark:fill-slate-200">
              {s.name}
            </text>}
          </g>
        ))}
        {points.map((pt, i) => (
          <rect
            key={pt.at}
            x={x(i) - (W - PAD.l - PAD.r) / Math.max(1, n - 1) / 2}
            width={(W - PAD.l - PAD.r) / Math.max(1, n - 1)}
            y={0}
            height={H}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
          >
            <title>{`Lượt ${i + 1}: Nghe ~${pt.listening}, Đọc ~${pt.reading}`}</title>
          </rect>
        ))}
      </svg>
    </figure>
  );
}
