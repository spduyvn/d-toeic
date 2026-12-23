import type { ReactNode } from "react";
import type { RacerId } from "@/lib/games/racers";
import { cellOf, heroSheet, SHEET } from "../arcade/hero";

export const INK = "#33263a";
/** Nét viền các mảng chính, cùng kiểu với nhân vật. */
export const OUT = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: "round", strokeLinecap: "round" } as const;
/** Hông của nhân vật ở dáng cầm lái (đơn vị ô 96×128), do tools/characters/build.mjs in ra. */
const HIP: Record<RacerId, number> = { ti: 75, thay: 86, coba: 86, sep: 81 };

function Wheel({ x, y = 84, r = 12, hub = "#cbd5e1" }: { x: number; y?: number; r?: number; hub?: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x} cy={y} r={r * 0.78} fill="#434656" />
      <g className="race-wheel">
        <circle cx={x} cy={y} r={r * 0.55} fill={hub} />
        <path d={`M${x - r * 0.5} ${y}h${r}M${x} ${y - r * 0.5}v${r}`} stroke="#64748b" strokeWidth={r * 0.14} />
      </g>
    </g>
  );
}

/** Nửa người trên của nhân vật, tay đưa ra trước cầm lái; hông nằm ở (x, y). */
function Rider({ id, x, y, s }: { id: RacerId; x: number; y: number; s: number }) {
  const { col, row } = cellOf("pull");
  const hip = HIP[id] + 2;
  return (
    <svg x={x - 48 * s} y={y - hip * s} width={96 * s} height={hip * s} viewBox={`${col * SHEET.w} ${row * SHEET.h} ${SHEET.w} ${(hip * SHEET.w) / 96}`}>
      <image href={heroSheet(id)} width={SHEET.cols * SHEET.w} height={SHEET.rows * SHEET.h} />
    </svg>
  );
}
const Leg = ({ d, color, shoe }: { d: string; color: string; shoe: string }) => (
  <>
    <path d={d} fill="none" stroke={INK} strokeWidth="12.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={color} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d={shoe} fill="#f8fafc" {...OUT} />
  </>
);

/** Xe tô bóng một mảng, viền sẫm như nhân vật. */
const ART: Record<RacerId, ReactNode> = {
  ti: (
    <>
      <path d="M84 46l14 38" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
      <Wheel x={24} r={14} />
      <Wheel x={98} r={14} />
      <path {...OUT} d="M8 46l24 6 14 14-24 2z" fill="#22b35e" /><path d="M14 57l25 1 7 8-24 2z" fill="#16894a" />
      <path {...OUT} d="M4 46l9 2-2 8-9-2z" fill="#ef4444" />
      <path {...OUT} d="M2 57l11 1v10l-11-1z" fill="#f8fafc" /><text x="7.5" y="65" textAnchor="middle" fontSize="5.5" fontWeight="800" fill={INK}>650</text>
      <path {...OUT} d="M36 66h38l-6 18H44z" fill="#4b5563" /><path d="M44 72h22M46 78h19" stroke="#6b7280" strokeWidth="3" />
      <path {...OUT} d="M16 78l34-4v8l-34 4z" fill="#cbd5e1" /><path d="M16 82l34-4v4l-34 4z" fill="#94a3b8" />
      <path {...OUT} d="M26 52h30q4 0 4 7H32z" fill="#30343f" />
      <Rider id="ti" x={46} y={57} s={0.86} />
      <path {...OUT} d="M58 62q8-16 24-20l12 2 8 14-18 20-22 2z" fill="#22b35e" /><path d="M60 72q20-2 42-14L84 78l-22 2z" fill="#16894a" />
      <path d="M68 60l16-12 8 1-16 14z" fill="#d1fae5" /><path {...OUT} d="M80 43q2-10 10-10l6 11z" fill="#bae6fd" opacity=".85" />
      <ellipse cx="98" cy="52" rx="4" ry="5" fill="#fef9c3" />
      <Leg d="M44 58l18 5-4 15" color="#39508f" shoe="M51 78h12q8 1 8 7H51z" />
    </>
  ),
  thay: (
    <>
      <path {...OUT} d="M26 44q10-4 13 4l3 14H24z" fill="#f3e3c3" /><path d="M24 62l1-9h15l2 9z" fill="#dcc596" />
      <Rider id="thay" x={52} y={64} s={0.86} />
      <path d="M76 60l5-14" stroke="#30343f" strokeWidth="4" strokeLinecap="round" />
      <path {...OUT} d="M84 60l11-20 5 1-5 19z" fill="#bae6fd" opacity=".85" />
      <path {...OUT} d="M2 64q1-6 8-6h24l5 3h50l23 4q9 2 9 11v6q0 4-4 4H7q-5 0-5-5z" fill="#ffffff" />
      <path d="M2 72h119v10q0 4-4 4H7q-5 0-5-5z" fill="#2c3a63" /><path d="M2 71h119v3H2z" fill="#facc15" />
      <path d="M40 62h38v22H40z" fill="#fff" opacity=".12" /><path d="M66 67h8" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M57 82l-7 2 3-5zM60 82l7 2-3-5z" fill="#22b35e" /><circle cx="58.5" cy="77" r="6" fill="#e11d48" /><path d="M55.5 77q3-5 6 0-3 4-5 1" fill="none" stroke="#881337" strokeWidth="1.5" />
      <ellipse cx="115" cy="69" rx="4.5" ry="4" fill="#fef9c3" /><path d="M2 66h5v5H2z" fill="#ef4444" />
      <Wheel x={24} y={86} r={11.5} />
      <Wheel x={97} y={86} r={11.5} />
    </>
  ),
  coba: (
    <>
      <path d="M0 74h16M2 81h14" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
      <path {...OUT} d="M10 66h52v14H14z" fill="#64748b" /><path d="M10 73h52v7H14z" fill="#475569" />
      <Rider id="coba" x={34} y={66} s={0.78} />
      <Leg d="M34 66l16 3 1 8" color="#3d3552" shoe="M46 76h10q7 1 7 6H46z" />
      <path {...OUT} d="M78 38h28l-3 16H81z" fill="#cbd5e1" /><path d="M92 38h14l-3 16H92z" fill="#94a3b8" /><path {...OUT} d="M75 36h34v5H75z" fill="#64748b" />
      <g className="race-puff" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".9"><path d="M85 31q-4-5 0-9t0-9" /><path d="M97 31q-4-5 0-9t0-9" /></g>
      <path {...OUT} d="M60 54h56v28H60z" fill="#38bdf8" /><path d="M60 70h56v12H60z" fill="#0e93d1" /><path {...OUT} d="M58 51h60v7H58z" fill="#f0f9ff" />
      <text x="88" y="74" textAnchor="middle" fontSize="14" fontWeight="800" fill="#fff">BÚN</text>
      <Wheel x={26} y={85} hub="#fda4af" />
      <Wheel x={96} y={85} hub="#fda4af" />
    </>
  ),
  sep: (
    <>
      <path {...OUT} d="M12 56l-8-10h16l8 10M12 74l-8 9h16l8-9" fill="#dc2626" />
      <path {...OUT} d="M4 56h30q12 2 16 9-4 7-16 9H4z" fill="#f8fafc" /><path d="M4 65h46q-4 7-16 9H4z" fill="#cbd5e1" /><path d="M4 56h9v18H4z" fill="#ef4444" /><path d="M4 65h9v9H4z" fill="#b91c1c" />
      <path {...OUT} d="M60 68h6v14h-6z" fill="#64748b" /><path d="M40 90l22-10 24 10" fill="none" stroke="#64748b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Wheel x={41} y={91} r={5} /><Wheel x={63} y={91} r={5} /><Wheel x={85} y={91} r={5} />
      <path {...OUT} d="M30 26q8-2 9 6l4 30H33z" fill="#475569" />
      <Rider id="sep" x={57} y={64} s={0.84} />
      <path {...OUT} d="M34 61h48q6 0 6 5t-6 5H38z" fill="#475569" /><path d="M36 66h52q0 5-6 5H38z" fill="#334155" />
      <Leg d="M56 62h22l8 17" color="#3a4468" shoe="M81 78h10q8 1 8 7H81z" />
      <path {...OUT} d="M82 40h14l-2 16H84z" fill="#fef3c7" /><path d="M82.5 46h13l-1 10H84z" fill="#b7793f" /><path {...OUT} d="M80 37h18v4H80z" fill="#fb7185" /><path d="M90 37l3-9" stroke="#fb7185" strokeWidth="2.5" /><circle cx="87" cy="53" r="1.5" fill={INK} /><circle cx="91" cy="52" r="1.5" fill={INK} />
    </>
  ),
};

/** Nhân vật ngồi trên xe, quay mặt sang phải. */
export function RacerArt({ id, className = "" }: { id: RacerId; className?: string }) {
  return <svg viewBox="-4 -18 128 116" className={className} aria-hidden focusable="false">{ART[id]}</svg>;
}
