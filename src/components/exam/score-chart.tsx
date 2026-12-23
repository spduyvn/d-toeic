"use client";

import { useCursor, useWidth } from "../chart";

export interface ScorePoint {
  at: number;
  listening: number;
  reading: number;
}

const H = 210;
const PAD = { l: 34, t: 12, b: 26 };
const SERIES = [
  { key: "listening", name: "Nghe", color: "var(--series-1)" },
  { key: "reading", name: "Đọc", color: "var(--series-2)" },
] as const;

/** Biểu đồ đường điểm Nghe và Đọc qua các lượt thi (thang 5-495). Rê, chạm hoặc dùng mũi tên để xem số từng lượt. */
export function ScoreChart({ points }: { points: ScorePoint[] }) {
  const { ref, width: W } = useWidth(320);
  const n = points.length;
  const describe = (i: number) => {
    const p = points[i];
    return `Lượt ${i + 1} · ${new Date(p.at).toLocaleDateString("vi-VN")} · Nghe ~${p.listening} · Đọc ~${p.reading} · Tổng ~${p.listening + p.reading}`;
  };
  const { at, active, pick, svgProps } = useCursor(n, `Điểm ước lượng qua ${n} lượt thi`, describe);
  const last = points[n - 1];
  const y = (v: number) => PAD.t + (1 - v / 495) * (H - PAD.t - PAD.b);
  // Nhãn ở cuối đường chỉ hiện khi hai điểm cuối cách nhau đủ xa (không thì đã có chú thích phía trên).
  const endLabels = Math.abs(y(last.listening) - y(last.reading)) >= 15;
  const right = W - (endLabels ? 46 : 12);
  const span = right - PAD.l;
  const x = (i: number) => PAD.l + (n === 1 ? span / 2 : (i * span) / (n - 1));
  // Nhiều lượt thì bớt số dưới trục cho khỏi chồng chữ.
  const every = Math.ceil(n / Math.max(1, Math.floor(span / 24)));
  const slot = n === 1 ? span : span / (n - 1);

  return (
    <figure className="viz-root space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
        <span className="tabular-nums text-soft sm:ml-auto">{describe(at)}</span>
      </div>
      <div ref={ref}>
        <svg width={W} height={H} className="block max-w-full touch-pan-y rounded-lg" {...svgProps}>
          {[0, 100, 200, 300, 400, 495].map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={right} y1={y(v)} y2={y(v)} className="stroke-line" />
              <text x={PAD.l - 7} y={y(v) + 4} textAnchor="end" className="fill-muted text-xs tabular-nums">{v}</text>
            </g>
          ))}
          {points.map((pt, i) => ((n - 1 - i) % every === 0 ? <text key={pt.at} x={x(i)} y={H - 7} textAnchor="middle" className="fill-muted text-xs tabular-nums">{i + 1}</text> : null))}
          {active && <line x1={x(at)} x2={x(at)} y1={PAD.t} y2={H - PAD.b} className="stroke-edge" strokeDasharray="3 3" />}
          {SERIES.map((s) => (
            <g key={s.key}>
              {n > 1 && <polyline points={points.map((pt, i) => `${x(i)},${y(pt[s.key])}`).join(" ")} stroke={s.color} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
              {points.map((pt, i) => (
                <circle key={pt.at} cx={x(i)} cy={y(pt[s.key])} r={i === at ? 6 : 4.5} fill={s.color} className="stroke-surface" strokeWidth="2" />
              ))}
              {endLabels && <text x={x(n - 1) + 11} y={y(last[s.key]) + 4} className="fill-ink text-xs font-semibold">{s.name}</text>}
            </g>
          ))}
          {points.map((pt, i) => (
            <rect key={pt.at} x={x(i) - slot / 2} width={slot} y={0} height={H} fill="transparent" onPointerEnter={() => pick(i)} onPointerDown={() => pick(i)} />
          ))}
        </svg>
      </div>
    </figure>
  );
}
